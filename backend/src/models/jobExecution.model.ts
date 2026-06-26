import mongoose, { Document, Schema, Model } from 'mongoose';

export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface IJobExecution {
  userId: mongoose.Types.ObjectId;
  queueName: string;
  jobId: string;
  status: JobStatus;
  startedAt: Date;
  completedAt?: Date | null;
  duration?: number | null;
  result?: any;
  error?: {
    message: string;
    stack?: string;
  } | null;
}

export interface IJobExecutionDocument extends IJobExecution, Document {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobExecutionSchema = new Schema<IJobExecutionDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    queueName: {
      type: String,
      required: [true, 'Queue name is required'],
      index: true,
    },
    jobId: {
      type: String,
      required: [true, 'Job ID is required'],
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number,
      default: null,
    },
    result: {
      type: Schema.Types.Mixed,
      default: null,
    },
    error: {
      type: {
        message: { type: String, required: true },
        stack: { type: String },
      },
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
JobExecutionSchema.index({ userId: 1, createdAt: -1 });

export const JobExecutionModel: Model<IJobExecutionDocument> =
  mongoose.model<IJobExecutionDocument>('JobExecution', JobExecutionSchema);
