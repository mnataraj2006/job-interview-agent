import mongoose from 'mongoose';
import {
  InterviewSessionModel,
  IInterviewSessionDocument,
  InterviewStatus,
  InterviewType,
  ExperienceLevel,
  InterviewDifficulty,
} from '../models/interviewSession.model';
import { QuestionModel, IQuestionDocument, QuestionCategory } from '../models/question.model';
import { AnswerModel, IAnswerDocument } from '../models/answer.model';

// ─── Interview Session Repository ──────────────────────────────────────────────
export class InterviewSessionRepository {
  async create(data: {
    userId: string;
    role: string;
    company: string;
    experienceLevel: ExperienceLevel;
    interviewType: InterviewType;
    difficulty: InterviewDifficulty;
    topics: string[];
    evaluationCriteria: string;
    maxQuestions?: number;
  }): Promise<IInterviewSessionDocument> {
    const session = new InterviewSessionModel({
      userId: new mongoose.Types.ObjectId(data.userId),
      role: data.role,
      company: data.company,
      experienceLevel: data.experienceLevel,
      interviewType: data.interviewType,
      difficulty: data.difficulty,
      topics: data.topics,
      evaluationCriteria: data.evaluationCriteria,
      maxQuestions: data.maxQuestions ?? 5,
      status: 'in_progress',
      startedAt: new Date(),
    });
    return session.save();
  }

  async findById(sessionId: string): Promise<IInterviewSessionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(sessionId)) return null;
    return InterviewSessionModel.findById(sessionId).exec();
  }

  async findByIdAndUser(sessionId: string, userId: string): Promise<IInterviewSessionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(sessionId) || !mongoose.Types.ObjectId.isValid(userId)) {
      return null;
    }
    return InterviewSessionModel.findOne({
      _id: new mongoose.Types.ObjectId(sessionId),
      userId: new mongoose.Types.ObjectId(userId),
    }).exec();
  }

  async findActiveSession(userId: string): Promise<IInterviewSessionDocument | null> {
    return InterviewSessionModel.findOne({
      userId: new mongoose.Types.ObjectId(userId),
      status: 'in_progress',
    }).exec();
  }

  async updateCurrentIndex(sessionId: string, index: number): Promise<IInterviewSessionDocument | null> {
    return InterviewSessionModel.findByIdAndUpdate(
      sessionId,
      { $set: { currentQuestionIndex: index } },
      { new: true },
    ).exec();
  }

  async completeSession(
    sessionId: string,
    overallScore: number,
  ): Promise<IInterviewSessionDocument | null> {
    return InterviewSessionModel.findByIdAndUpdate(
      sessionId,
      {
        $set: {
          status: 'completed',
          overallScore,
          completedAt: new Date(),
        },
      },
      { new: true },
    ).exec();
  }

  async updateStatus(sessionId: string, status: InterviewStatus): Promise<IInterviewSessionDocument | null> {
    const update: Record<string, unknown> = { status };
    if (status === 'completed' || status === 'abandoned') {
      update['completedAt'] = new Date();
    }
    return InterviewSessionModel.findByIdAndUpdate(
      sessionId,
      { $set: update },
      { new: true },
    ).exec();
  }

  async findUserSessions(
    userId: string,
    options: { page?: number; limit?: number } = {},
  ): Promise<{ items: IInterviewSessionDocument[]; total: number }> {
    const page = options.page ?? 1;
    const limit = options.limit ?? 10;
    const skip = (page - 1) * limit;

    const query = { userId: new mongoose.Types.ObjectId(userId) };

    const [items, total] = await Promise.all([
      InterviewSessionModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      InterviewSessionModel.countDocuments(query).exec(),
    ]);

    return { items, total };
  }

  async delete(sessionId: string): Promise<boolean> {
    const result = await InterviewSessionModel.findByIdAndDelete(sessionId).exec();
    return result !== null;
  }
}

// ─── Question Repository ───────────────────────────────────────────────────────
export class QuestionRepository {
  async create(data: {
    sessionId: string;
    questionText: string;
    category: QuestionCategory;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    orderIndex: number;
  }): Promise<IQuestionDocument> {
    const question = new QuestionModel({
      sessionId: new mongoose.Types.ObjectId(data.sessionId),
      questionText: data.questionText,
      category: data.category,
      difficulty: data.difficulty,
      orderIndex: data.orderIndex,
    });
    return question.save();
  }

  async findById(questionId: string): Promise<IQuestionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(questionId)) return null;
    return QuestionModel.findById(questionId).exec();
  }

  async findBySessionId(sessionId: string): Promise<IQuestionDocument[]> {
    return QuestionModel.find({
      sessionId: new mongoose.Types.ObjectId(sessionId),
    })
      .sort({ orderIndex: 1 })
      .exec();
  }

  async findSessionQuestion(sessionId: string, orderIndex: number): Promise<IQuestionDocument | null> {
    return QuestionModel.findOne({
      sessionId: new mongoose.Types.ObjectId(sessionId),
      orderIndex,
    }).exec();
  }

  async countSessionQuestions(sessionId: string): Promise<number> {
    return QuestionModel.countDocuments({
      sessionId: new mongoose.Types.ObjectId(sessionId),
    }).exec();
  }

  async deleteBySessionId(sessionId: string): Promise<void> {
    await QuestionModel.deleteMany({
      sessionId: new mongoose.Types.ObjectId(sessionId),
    }).exec();
  }
}

// ─── Answer Repository ─────────────────────────────────────────────────────────
export class AnswerRepository {
  async create(data: {
    sessionId: string;
    questionId: string;
    answerText: string;
    score: number;
    evaluation: {
      correctness: number;
      completeness: number;
      clarity: number;
      confidence: number;
      communication: number;
    };
    strengths: string[];
    weaknesses: string[];
    improvements: string[];
    modelAnswer: string;
  }): Promise<IAnswerDocument> {
    const answer = new AnswerModel({
      sessionId: new mongoose.Types.ObjectId(data.sessionId),
      questionId: new mongoose.Types.ObjectId(data.questionId),
      answerText: data.answerText,
      score: data.score,
      evaluation: data.evaluation,
      strengths: data.strengths,
      weaknesses: data.weaknesses,
      improvements: data.improvements,
      modelAnswer: data.modelAnswer,
    });
    return answer.save();
  }

  async findByQuestionId(questionId: string): Promise<IAnswerDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(questionId)) return null;
    return AnswerModel.findOne({
      questionId: new mongoose.Types.ObjectId(questionId),
    }).exec();
  }

  async findBySessionId(sessionId: string): Promise<IAnswerDocument[]> {
    return AnswerModel.find({
      sessionId: new mongoose.Types.ObjectId(sessionId),
    }).exec();
  }

  async countSessionAnswers(sessionId: string): Promise<number> {
    return AnswerModel.countDocuments({
      sessionId: new mongoose.Types.ObjectId(sessionId),
    }).exec();
  }

  async deleteBySessionId(sessionId: string): Promise<void> {
    await AnswerModel.deleteMany({
      sessionId: new mongoose.Types.ObjectId(sessionId),
    }).exec();
  }
}

// ─── Singleton Instances ───────────────────────────────────────────────────────
export const interviewSessionRepository = new InterviewSessionRepository();
export const questionRepository = new QuestionRepository();
export const answerRepository = new AnswerRepository();
