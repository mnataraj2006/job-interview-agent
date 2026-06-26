import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Interfaces ────────────────────────────────────────────────────────────────
export interface IAnswer {
  sessionId: mongoose.Types.ObjectId;
  questionId: mongoose.Types.ObjectId;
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
  createdAt: Date;
  updatedAt: Date;
}

export interface IAnswerDocument extends IAnswer, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Schema ───────────────────────────────────────────────────────────────────
const AnswerSchema = new Schema<IAnswerDocument>(
  {
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: [true, 'Session ID is required'],
      index: true,
    },

    questionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
      required: [true, 'Question ID is required'],
      unique: true, // One answer per question
      index: true,
    },

    answerText: {
      type: String,
      required: [true, 'Answer text is required'],
      trim: true,
    },

    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    evaluation: {
      correctness: { type: Number, required: true, min: 0, max: 100 },
      completeness: { type: Number, required: true, min: 0, max: 100 },
      clarity: { type: Number, required: true, min: 0, max: 100 },
      confidence: { type: Number, required: true, min: 0, max: 100 },
      communication: { type: Number, required: true, min: 0, max: 100 },
    },

    strengths: {
      type: [String],
      default: [],
    },

    weaknesses: {
      type: [String],
      default: [],
    },

    improvements: {
      type: [String],
      default: [],
    },

    modelAnswer: {
      type: String,
      default: '',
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

export const AnswerModel: Model<IAnswerDocument> =
  mongoose.model<IAnswerDocument>('Answer', AnswerSchema);
