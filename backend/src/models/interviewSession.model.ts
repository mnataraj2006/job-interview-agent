import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Interfaces ────────────────────────────────────────────────────────────────
export type InterviewStatus = 'in_progress' | 'completed' | 'abandoned';
export type InterviewType = 'HR' | 'Technical' | 'Behavioral';
export type ExperienceLevel = 'Fresher' | 'Junior' | 'Mid' | 'Senior';
export type InterviewDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface IInterviewSession {
  userId: mongoose.Types.ObjectId;
  role: string;
  company: string;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  status: InterviewStatus;
  overallScore: number;
  currentQuestionIndex: number;
  maxQuestions: number;
  topics: string[];
  evaluationCriteria: string;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInterviewSessionDocument extends IInterviewSession, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Schema ───────────────────────────────────────────────────────────────────
const InterviewSessionSchema = new Schema<IInterviewSessionDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },

    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
    },

    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
    },

    experienceLevel: {
      type: String,
      enum: ['Fresher', 'Junior', 'Mid', 'Senior'],
      required: [true, 'Experience level is required'],
    },

    interviewType: {
      type: String,
      enum: ['HR', 'Technical', 'Behavioral'],
      required: [true, 'Interview type is required'],
    },

    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: [true, 'Difficulty is required'],
    },

    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
      index: true,
    },

    overallScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    currentQuestionIndex: {
      type: Number,
      default: 0,
      min: 0,
    },

    maxQuestions: {
      type: Number,
      default: 5,
      min: 1,
    },

    topics: {
      type: [String],
      default: [],
    },

    evaluationCriteria: {
      type: String,
      default: '',
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret['id'] = (ret['_id'] as mongoose.Types.ObjectId).toString();
        delete ret['_id'];
        return ret;
      },
    },
  },
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
InterviewSessionSchema.index({ userId: 1, createdAt: -1 });

export const InterviewSessionModel: Model<IInterviewSessionDocument> =
  mongoose.model<IInterviewSessionDocument>('InterviewSession', InterviewSessionSchema);
