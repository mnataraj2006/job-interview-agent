import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Interfaces ────────────────────────────────────────────────────────────────
export interface IReadinessHistory {
  date: Date;
  score: number;
}

export interface IReadinessScore {
  userId: mongoose.Types.ObjectId;
  dsa: number;
  oop: number;
  dbms: number;
  os: number;
  cn: number;
  hr: number;
  overall: number;
  history: IReadinessHistory[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IReadinessScoreDocument extends IReadinessScore, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Schema ───────────────────────────────────────────────────────────────────
const ReadinessScoreSchema = new Schema<IReadinessScoreDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true, // One readiness profile per user
      index: true,
    },

    dsa: { type: Number, default: 0, min: 0, max: 100 },
    oop: { type: Number, default: 0, min: 0, max: 100 },
    dbms: { type: Number, default: 0, min: 0, max: 100 },
    os: { type: Number, default: 0, min: 0, max: 100 },
    cn: { type: Number, default: 0, min: 0, max: 100 },
    hr: { type: Number, default: 0, min: 0, max: 100 },
    overall: { type: Number, default: 0, min: 0, max: 100, index: true },

    history: {
      type: [
        {
          date: { type: Date, default: Date.now },
          score: { type: Number, required: true, min: 0, max: 100 },
        },
      ],
      default: [],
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

export const ReadinessScoreModel: Model<IReadinessScoreDocument> =
  mongoose.model<IReadinessScoreDocument>('ReadinessScore', ReadinessScoreSchema);
