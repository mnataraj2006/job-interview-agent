import {
  interviewSessionRepository,
  questionRepository,
  answerRepository,
} from '../repositories/interview.repository';
import { aiInterviewService } from '../ai/interview.ai';
import { readinessScoreService } from './readiness.service';
import {
  DynamicUiResponseDto,
  NextQuestionCardDto,
  FeedbackCardDto,
  InterviewSummaryDto,
  InterviewSessionDetailsDto,
  InterviewAnalyticsDto,
} from '../dto/interview.dto';
import { AppError } from '../types/errors.types';
import { logger } from '../utils/logger';
import { ExperienceLevel, InterviewDifficulty, InterviewType } from '../models/interviewSession.model';

export class InterviewService {

  // 1. Start Interview Session
  async startInterview(
    userId: string,
    data: {
      role: string;
      company: string;
      experienceLevel: ExperienceLevel;
      interviewType: InterviewType;
      difficulty: InterviewDifficulty;
    },
  ): Promise<DynamicUiResponseDto<NextQuestionCardDto>> {
    logger.info(`Starting interview pipeline: user=${userId}, role=${data.role}, type=${data.interviewType}`);

    // If there is an active session, mark it as abandoned to prevent multiple open sessions
    const activeSession = await interviewSessionRepository.findActiveSession(userId);
    if (activeSession) {
      logger.info(`User ${userId} has an active session: ${activeSession._id}. Marking it as abandoned.`);
      await interviewSessionRepository.updateStatus(activeSession._id.toString(), 'abandoned');
    }

    // Step A: Generate Plan and First Question
    const plan = await aiInterviewService.generateInterviewPlan(data);

    // Step B: Save Session Metadata to DB
    const session = await interviewSessionRepository.create({
      userId,
      role: data.role,
      company: data.company,
      experienceLevel: data.experienceLevel,
      interviewType: data.interviewType,
      difficulty: data.difficulty,
      topics: plan.topics,
      evaluationCriteria: plan.evaluationCriteria,
      maxQuestions: 5,
    });

    const sessionId = session._id.toString();

    // Step C: Save first question to DB (orderIndex: 0)
    const question = await questionRepository.create({
      sessionId,
      questionText: plan.firstQuestion.questionText,
      category: plan.firstQuestion.category,
      difficulty: plan.firstQuestion.difficulty,
      orderIndex: 0,
    });

    // Step D: Update session question index pointer to 1
    await interviewSessionRepository.updateCurrentIndex(sessionId, 1);

    logger.info(`Interview started successfully: session=${sessionId}, firstQuestion=${question._id}`);

    return {
      message: `Welcome to your CareerPilot Mock Interview! Let's start with your first question.`,
      ui: {
        component: 'nextQuestionCard',
        data: {
          sessionId,
          questionId: question._id.toString(),
          questionText: question.questionText,
          category: question.category,
          difficulty: question.difficulty,
          currentQuestionIndex: 1,
          maxQuestions: session.maxQuestions,
        },
      },
    };
  }

  // 2. Fetch / Generate Next Question
  async getNextQuestion(
    userId: string,
    sessionId: string,
  ): Promise<DynamicUiResponseDto<NextQuestionCardDto | InterviewSummaryDto>> {
    logger.info(`Getting next question: user=${userId}, session=${sessionId}`);

    const session = await interviewSessionRepository.findByIdAndUser(sessionId, userId);
    if (!session) {
      throw new AppError('Interview session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }

    if (session.status !== 'in_progress') {
      throw new AppError('Interview session is not active', 400, 'SESSION_NOT_ACTIVE');
    }

    const answeredCount = await answerRepository.countSessionAnswers(sessionId);
    
    // Check if the user hasn't answered the active question yet
    if (answeredCount < session.currentQuestionIndex) {
      const activeQuestion = await questionRepository.findSessionQuestion(
        sessionId,
        session.currentQuestionIndex - 1,
      );
      if (activeQuestion) {
        return {
          message: 'Please answer the current question before moving to the next one.',
          ui: {
            component: 'nextQuestionCard',
            data: {
              sessionId,
              questionId: activeQuestion._id.toString(),
              questionText: activeQuestion.questionText,
              category: activeQuestion.category,
              difficulty: activeQuestion.difficulty,
              currentQuestionIndex: session.currentQuestionIndex,
              maxQuestions: session.maxQuestions,
            },
          },
        };
      }
    }

    // Check if session limits are reached
    if (answeredCount >= session.maxQuestions) {
      // Complete the session
      const answers = await answerRepository.findBySessionId(sessionId);
      const overallScore = answers.length > 0
        ? Math.round(answers.reduce((acc, curr) => acc + curr.score, 0) / answers.length)
        : 0;

      await interviewSessionRepository.completeSession(sessionId, overallScore);

      const strengths: string[] = [];
      const weaknesses: string[] = [];
      answers.forEach(ans => {
        strengths.push(...ans.strengths.slice(0, 1));
        weaknesses.push(...ans.weaknesses.slice(0, 1));
      });

      logger.info(`Interview session completed: session=${sessionId}, overallScore=${overallScore}`);

      return {
        message: 'Congratulations! You have completed your mock interview session.',
        ui: {
          component: 'interviewSummary',
          data: {
            sessionId,
            role: session.role,
            company: session.company,
            interviewType: session.interviewType,
            overallScore,
            completedAt: new Date(),
            totalQuestions: session.maxQuestions,
            strengthsSummary: Array.from(new Set(strengths)).slice(0, 3),
            weaknessesSummary: Array.from(new Set(weaknesses)).slice(0, 3),
          },
        },
      };
    }

    // Step A: Fetch history context for AI
    const questions = await questionRepository.findBySessionId(sessionId);
    const answers = await answerRepository.findBySessionId(sessionId);
    
    const history = questions.map((q) => {
      const ans = answers.find(a => a.questionId.toString() === q._id.toString());
      return {
        questionText: q.questionText,
        category: q.category,
        difficulty: q.difficulty,
        answerText: ans?.answerText,
        score: ans?.score,
      };
    });

    // Step B: Generate next adaptive question using AI
    const aiQuestion = await aiInterviewService.generateNextQuestion(
      {
        role: session.role,
        company: session.company,
        interviewType: session.interviewType,
        experienceLevel: session.experienceLevel,
        difficulty: session.difficulty,
      },
      history,
    );

    // Step C: Save question to DB
    const nextIndex = session.currentQuestionIndex;
    const newQuestion = await questionRepository.create({
      sessionId,
      questionText: aiQuestion.questionText,
      category: aiQuestion.category,
      difficulty: aiQuestion.difficulty,
      orderIndex: nextIndex,
    });

    // Step D: Update session pointer index
    await interviewSessionRepository.updateCurrentIndex(sessionId, nextIndex + 1);

    logger.info(`Next question generated: session=${sessionId}, questionId=${newQuestion._id}, index=${nextIndex + 1}`);

    return {
      message: `Here is your next question. Take your time to answer.`,
      ui: {
        component: 'nextQuestionCard',
        data: {
          sessionId,
          questionId: newQuestion._id.toString(),
          questionText: newQuestion.questionText,
          category: newQuestion.category,
          difficulty: newQuestion.difficulty,
          currentQuestionIndex: nextIndex + 1,
          maxQuestions: session.maxQuestions,
        },
      },
    };
  }

  // 3. Submit Answer & Evaluate
  async submitAnswer(
    userId: string,
    data: {
      sessionId: string;
      questionId: string;
      answerText: string;
    },
  ): Promise<DynamicUiResponseDto<FeedbackCardDto>> {
    const { sessionId, questionId, answerText } = data;
    logger.info(`Submitting answer: user=${userId}, session=${sessionId}, question=${questionId}`);

    const session = await interviewSessionRepository.findByIdAndUser(sessionId, userId);
    if (!session) {
      throw new AppError('Interview session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }

    if (session.status !== 'in_progress') {
      throw new AppError('Interview session is not active', 400, 'SESSION_NOT_ACTIVE');
    }

    const question = await questionRepository.findById(questionId);
    if (!question || question.sessionId.toString() !== sessionId) {
      throw new AppError('Question not found in this session', 404, 'QUESTION_NOT_FOUND');
    }

    // Check if this question was already answered
    const existingAnswer = await answerRepository.findByQuestionId(questionId);
    if (existingAnswer) {
      throw new AppError('This question has already been answered', 400, 'QUESTION_ALREADY_ANSWERED');
    }

    // Step A: Call AI to evaluate answer
    const aiEvaluation = await aiInterviewService.evaluateAnswer(
      {
        questionText: question.questionText,
        category: question.category,
        difficulty: question.difficulty,
      },
      answerText,
    );

    // Calculate aggregated score as an average of the sub-indicators
    const score = Math.round(
      (aiEvaluation.evaluation.correctness +
        aiEvaluation.evaluation.completeness +
        aiEvaluation.evaluation.clarity +
        aiEvaluation.evaluation.confidence +
        aiEvaluation.evaluation.communication) /
        5,
    );

    // Step B: Save answer & evaluation to DB
    const answerDoc = await answerRepository.create({
      sessionId,
      questionId,
      answerText,
      score,
      evaluation: aiEvaluation.evaluation,
      strengths: aiEvaluation.strengths,
      weaknesses: aiEvaluation.weaknesses,
      improvements: aiEvaluation.improvements,
      modelAnswer: aiEvaluation.modelAnswer,
    });

    // Step C: Update Readiness Score profile in background/non-blocking
    await readinessScoreService.updateReadinessAfterAnswer(userId, question.category, score).catch((err) => {
      logger.error('Failed to update user readiness score profile:', err);
    });

    // Step D: Index interview answer and evaluation in vector memory (non-blocking)
    const { memoryService } = await import('./memory.service');
    memoryService.storeInterviewMemory({
      userId,
      sessionId,
      questionId,
      questionText: question.questionText,
      category: question.category,
      difficulty: question.difficulty,
      answerText,
      score,
      strengths: aiEvaluation.strengths,
      weaknesses: aiEvaluation.weaknesses,
      improvements: aiEvaluation.improvements,
    }).catch((err) => {
      logger.error(`Failed to store interview vector memory for user ${userId}:`, err);
    });

    // Step E: Update learning memory progress trends (non-blocking)
    memoryService.updateLearningMemory({
      userId,
      category: question.category,
      score,
      strengths: aiEvaluation.strengths,
      weaknesses: aiEvaluation.weaknesses,
    }).catch((err) => {
      logger.error(`Failed to update learning progress memory for user ${userId}:`, err);
    });

    logger.info(`Answer evaluated and saved: answer=${answerDoc._id}, score=${score}`);

    return {
      message: `Answer received. Great effort! Here is your AI feedback.`,
      ui: {
        component: 'feedbackCard',
        data: {
          sessionId,
          questionId,
          score,
          evaluation: aiEvaluation.evaluation,
          strengths: aiEvaluation.strengths,
          weaknesses: aiEvaluation.weaknesses,
          improvements: aiEvaluation.improvements,
          modelAnswer: aiEvaluation.modelAnswer,
        },
      },
    };
  }

  // 4. Fetch Full Interview Details/History
  async getSessionDetails(userId: string, sessionId: string): Promise<InterviewSessionDetailsDto> {
    const session = await interviewSessionRepository.findByIdAndUser(sessionId, userId);
    if (!session) {
      throw new AppError('Interview session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }

    const [questions, answers] = await Promise.all([
      questionRepository.findBySessionId(sessionId),
      answerRepository.findBySessionId(sessionId),
    ]);

    const mappedQuestions = questions.map(q => {
      const ans = answers.find(a => a.questionId.toString() === q._id.toString());
      return {
        id: q._id.toString(),
        questionText: q.questionText,
        category: q.category,
        difficulty: q.difficulty,
        orderIndex: q.orderIndex,
        answer: ans ? {
          id: ans._id.toString(),
          answerText: ans.answerText,
          score: ans.score,
          evaluation: ans.evaluation,
          strengths: ans.strengths,
          weaknesses: ans.weaknesses,
          improvements: ans.improvements,
          modelAnswer: ans.modelAnswer,
        } : null,
      };
    });

    return {
      id: session._id.toString(),
      role: session.role,
      company: session.company,
      interviewType: session.interviewType,
      experienceLevel: session.experienceLevel,
      difficulty: session.difficulty,
      status: session.status,
      overallScore: session.overallScore,
      startedAt: session.startedAt,
      completedAt: session.completedAt,
      questions: mappedQuestions,
    };
  }

  // 5. Fetch User Interview Analytics
  async getUserAnalytics(userId: string): Promise<InterviewAnalyticsDto> {
    const sessions = await interviewSessionRepository.findUserSessions(userId, { page: 1, limit: 1000 });
    const completedSessions = sessions.items.filter(s => s.status === 'completed');

    if (completedSessions.length === 0) {
      return {
        totalInterviews: 0,
        averageScore: 0,
        weakAreas: [],
        strongAreas: [],
        improvementTrend: [],
      };
    }

    const totalScore = completedSessions.reduce((acc, curr) => acc + curr.overallScore, 0);
    const averageScore = Math.round(totalScore / completedSessions.length);

    // Aggregate category performance
    const categoryScores: Record<string, { total: number; count: number }> = {};
    for (const session of completedSessions) {
      const answers = await answerRepository.findBySessionId(session._id.toString());
      for (const ans of answers) {
        const question = await questionRepository.findById(ans.questionId.toString());
        if (question) {
          const category = question.category;
          if (!categoryScores[category]) {
            categoryScores[category] = { total: 0, count: 0 };
          }
          categoryScores[category].total += ans.score;
          categoryScores[category].count += 1;
        }
      }
    }

    const categoryAverages = Object.entries(categoryScores).map(([category, data]) => ({
      category,
      avg: Math.round(data.total / data.count),
    }));

    categoryAverages.sort((a, b) => a.avg - b.avg); // Ascending order

    const weakAreas = categoryAverages.filter(c => c.avg < 60).map(c => c.category);
    const strongAreas = categoryAverages.filter(c => c.avg >= 80).map(c => c.category);

    const improvementTrend = completedSessions
      .map(s => ({
        date: s.completedAt ? s.completedAt.toISOString().split('T')[0] : s.updatedAt.toISOString().split('T')[0],
        score: s.overallScore,
      }))
      .reverse(); // Chronological order

    return {
      totalInterviews: completedSessions.length,
      averageScore,
      weakAreas,
      strongAreas,
      improvementTrend,
    };
  }

  // 6. Delete Session and Dependent Records
  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const session = await interviewSessionRepository.findByIdAndUser(sessionId, userId);
    if (!session) {
      throw new AppError('Interview session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }

    // Run deletes in parallel
    await Promise.all([
      interviewSessionRepository.delete(sessionId),
      questionRepository.deleteBySessionId(sessionId),
      answerRepository.deleteBySessionId(sessionId),
    ]);

    logger.info(`Interview session deleted successfully: ${sessionId} by user ${userId}`);
  }
}

export const interviewService = new InterviewService();
