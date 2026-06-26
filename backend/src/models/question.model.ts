import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Interfaces ────────────────────────────────────────────────────────────────
export type QuestionCategory = 'DSA' | 'OOP' | 'DBMS' | 'OS' | 'CN' | 'HR' | 'Behavioral';

export interface IQuestion {
  sessionId: mongoose.Types.ObjectId;
  questionText: string;
  category: QuestionCategory;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  orderIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuestionDocument extends IQuestion, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Schema ───────────────────────────────────────────────────────────────────
const QuestionSchema = new Schema<IQuestionDocument>(
  {
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: [true, 'Session ID is required'],
      index: true,
    },

    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },

    category: {
      type: String,
      enum: ['DSA', 'OOP', 'DBMS', 'OS', 'CN', 'HR', 'Behavioral'],
      required: [true, 'Category is required'],
      index: true,
    },

    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: [true, 'Difficulty is required'],
    },

    orderIndex: {
      type: Number,
      required: true,
      min: 0,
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

// ─── Compound Index ────────────────────────────────────────────────────────────
QuestionSchema.index({ sessionId: 1, orderIndex: 1 }, { unique: true });

export const QuestionModel: Model<IQuestionDocument> =
  mongoose.model<IQuestionDocument>('Question', QuestionSchema);
