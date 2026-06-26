import { interviewService } from '../../src/services/interview.service';
import {
  interviewSessionRepository,
  questionRepository,
  answerRepository,
} from '../../src/repositories/interview.repository';
import { aiInterviewService } from '../../src/ai/interview.ai';
import { readinessScoreService } from '../../src/services/readiness.service';
import { AppError } from '../../src/types/errors.types';
import { IInterviewSessionDocument } from '../../src/models/interviewSession.model';
import { IQuestionDocument } from '../../src/models/question.model';
import { IAnswerDocument } from '../../src/models/answer.model';

// ─── Mocks ─────────────────────────────────────────────────────────────────────
jest.mock('../../src/repositories/interview.repository', () => ({
  interviewSessionRepository: {
    create: jest.fn(),
    findById: jest.fn(),
    findByIdAndUser: jest.fn(),
    findActiveSession: jest.fn(),
    updateCurrentIndex: jest.fn(),
    completeSession: jest.fn(),
    updateStatus: jest.fn(),
    findUserSessions: jest.fn(),
    delete: jest.fn(),
  },
  questionRepository: {
    create: jest.fn(),
    findById: jest.fn(),
    findBySessionId: jest.fn(),
    findSessionQuestion: jest.fn(),
    countSessionQuestions: jest.fn(),
    deleteBySessionId: jest.fn(),
  },
  answerRepository: {
    create: jest.fn(),
    findByQuestionId: jest.fn(),
    findBySessionId: jest.fn(),
    countSessionAnswers: jest.fn(),
    deleteBySessionId: jest.fn(),
  },
}));

jest.mock('../../src/ai/interview.ai', () => ({
  aiInterviewService: {
    generateInterviewPlan: jest.fn(),
    generateNextQuestion: jest.fn(),
    evaluateAnswer: jest.fn(),
  },
}));

jest.mock('../../src/services/readiness.service', () => ({
  readinessScoreService: {
    updateReadinessAfterAnswer: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock('../../src/services/memory.service', () => ({
  memoryService: {
    storeInterviewMemory: jest.fn().mockResolvedValue(undefined),
    updateLearningMemory: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('InterviewService', () => {
  const userId = 'user_123';
  const sessionId = 'session_123';
  const questionId = 'question_123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('startInterview()', () => {
    it('should generate plan, create session, first question, and return UI card', async () => {
      (interviewSessionRepository.findActiveSession as jest.Mock).mockResolvedValue(null);

      const mockPlan = {
        topics: ['DSA', 'System Design'],
        evaluationCriteria: 'Focus on time complexity.',
        firstQuestion: {
          questionText: 'Explain hash maps.',
          category: 'DSA',
          difficulty: 'Medium',
        },
      };
      (aiInterviewService.generateInterviewPlan as jest.Mock).mockResolvedValue(mockPlan);

      const mockSession = {
        _id: { toString: () => sessionId },
        maxQuestions: 5,
        currentQuestionIndex: 0,
      } as unknown as IInterviewSessionDocument;
      (interviewSessionRepository.create as jest.Mock).mockResolvedValue(mockSession);

      const mockQuestion = {
        _id: { toString: () => questionId },
        questionText: 'Explain hash maps.',
        category: 'DSA',
        difficulty: 'Medium',
      } as unknown as IQuestionDocument;
      (questionRepository.create as jest.Mock).mockResolvedValue(mockQuestion);

      const result = await interviewService.startInterview(userId, {
        role: 'Backend Dev',
        company: 'Zoho',
        experienceLevel: 'Fresher',
        interviewType: 'Technical',
        difficulty: 'Medium',
      });

      expect(interviewSessionRepository.findActiveSession).toHaveBeenCalledWith(userId);
      expect(aiInterviewService.generateInterviewPlan).toHaveBeenCalled();
      expect(interviewSessionRepository.create).toHaveBeenCalled();
      expect(questionRepository.create).toHaveBeenCalled();
      expect(interviewSessionRepository.updateCurrentIndex).toHaveBeenCalledWith(sessionId, 1);

      expect(result.ui.component).toBe('nextQuestionCard');
      expect(result.ui.data.questionId).toBe(questionId);
    });
  });

  describe('submitAnswer()', () => {
    it('should evaluate answer using AI, save it, and trigger readiness updates', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        status: 'in_progress',
      } as unknown as IInterviewSessionDocument;
      (interviewSessionRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockSession);

      const mockQuestion = {
        _id: { toString: () => questionId },
        sessionId,
        questionText: 'Explain hash maps.',
        category: 'DSA',
        difficulty: 'Medium',
      } as unknown as IQuestionDocument;
      (questionRepository.findById as jest.Mock).mockResolvedValue(mockQuestion);

      (answerRepository.findByQuestionId as jest.Mock).mockResolvedValue(null);

      const mockEvaluation = {
        evaluation: {
          correctness: 80,
          completeness: 80,
          clarity: 80,
          confidence: 80,
          communication: 80,
        },
        strengths: ['Clear definition'],
        weaknesses: [],
        improvements: [],
        modelAnswer: 'A hash map is...',
      };
      (aiInterviewService.evaluateAnswer as jest.Mock).mockResolvedValue(mockEvaluation);

      const mockAnswer = {
        _id: { toString: () => 'answer_123' },
        score: 80,
      } as unknown as IAnswerDocument;
      (answerRepository.create as jest.Mock).mockResolvedValue(mockAnswer);

      const result = await interviewService.submitAnswer(userId, {
        sessionId,
        questionId,
        answerText: 'A hash map resolves keys using index mappings.',
      });

      expect(aiInterviewService.evaluateAnswer).toHaveBeenCalled();
      expect(answerRepository.create).toHaveBeenCalled();
      expect(readinessScoreService.updateReadinessAfterAnswer).toHaveBeenCalledWith(userId, 'DSA', 80);

      expect(result.ui.component).toBe('feedbackCard');
      expect(result.ui.data.score).toBe(80);
    });

    it('should throw AppError if question was already answered', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        status: 'in_progress',
      } as unknown as IInterviewSessionDocument;
      (interviewSessionRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockSession);

      const mockQuestion = {
        _id: { toString: () => questionId },
        sessionId,
      } as unknown as IQuestionDocument;
      (questionRepository.findById as jest.Mock).mockResolvedValue(mockQuestion);

      (answerRepository.findByQuestionId as jest.Mock).mockResolvedValue({ _id: 'existing' } as unknown as IAnswerDocument);

      await expect(
        interviewService.submitAnswer(userId, {
          sessionId,
          questionId,
          answerText: 'Already answered.',
        }),
      ).rejects.toThrow(AppError);
    });
  });

  describe('getNextQuestion()', () => {
    it('should block generating next question if current is unanswered', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        status: 'in_progress',
        currentQuestionIndex: 1,
        maxQuestions: 5,
      } as unknown as IInterviewSessionDocument;
      (interviewSessionRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockSession);

      // Answers: 0, which is < currentQuestionIndex: 1
      (answerRepository.countSessionAnswers as jest.Mock).mockResolvedValue(0);

      const mockQuestion = {
        _id: { toString: () => questionId },
        questionText: 'Explain hash maps.',
        category: 'DSA',
        difficulty: 'Medium',
      } as unknown as IQuestionDocument;
      (questionRepository.findSessionQuestion as jest.Mock).mockResolvedValue(mockQuestion);

      const result = await interviewService.getNextQuestion(userId, sessionId);

      expect(result.message).toContain('Please answer the current question');
      expect(result.ui.component).toBe('nextQuestionCard');
    });

    it('should conclude interview and return summary if all questions are answered', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        status: 'in_progress',
        currentQuestionIndex: 5,
        maxQuestions: 5,
        role: 'Dev',
        company: 'TCS',
        interviewType: 'HR',
      } as unknown as IInterviewSessionDocument;
      (interviewSessionRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockSession);

      (answerRepository.countSessionAnswers as jest.Mock).mockResolvedValue(5);

      const mockAnswers = [
        { score: 90, strengths: ['Good'], weaknesses: ['None'] },
        { score: 80, strengths: ['Good'], weaknesses: ['None'] },
      ] as unknown as IAnswerDocument[];
      (answerRepository.findBySessionId as jest.Mock).mockResolvedValue(mockAnswers);

      const result = await interviewService.getNextQuestion(userId, sessionId);

      expect(interviewSessionRepository.completeSession).toHaveBeenCalledWith(sessionId, 85);
      expect(result.ui.component).toBe('interviewSummary');
      expect((result.ui.data as any).overallScore).toBe(85);
    });
  });
});
