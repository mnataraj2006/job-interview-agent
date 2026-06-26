import mongoose, { Document, Schema, Model } from 'mongoose';
import { ResumeFileType } from '../types/resume.types';

// ─── Resume Status ─────────────────────────────────────────────────────────────
export type ResumeStatus = 'uploaded' | 'parsing' | 'parsed' | 'analyzing' | 'analyzed' | 'failed';

// ─── Interface ─────────────────────────────────────────────────────────────────
export interface IResume {
  userId: mongoose.Types.ObjectId;
  originalFileName: string;
  fileUrl: string;
  cloudinaryPublicId: string;
  fileType: ResumeFileType;
  fileSizeBytes: number;
  status: ResumeStatus;
  errorMessage: string | null;
  version: number;
  uploadedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IResumeDocument extends IResume, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Mongoose Schema ───────────────────────────────────────────────────────────
const ResumeSchema = new Schema<IResumeDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },

    originalFileName: {
      type: String,
      required: [true, 'Original file name is required'],
      trim: true,
      maxlength: [255, 'File name cannot exceed 255 characters'],
    },

    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
    },

    cloudinaryPublicId: {
      type: String,
      required: [true, 'Cloudinary public ID is required'],
    },

    fileType: {
      type: String,
      enum: ['pdf', 'docx'],
      required: [true, 'File type is required'],
    },

    fileSizeBytes: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ['uploaded', 'parsing', 'parsed', 'analyzing', 'analyzed', 'failed'],
      default: 'uploaded',
      index: true,
    },

    errorMessage: {
      type: String,
      default: null,
    },

    version: {
      type: Number,
      default: 1,
      min: 1,
    },

    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret['id'] = (ret['_id'] as mongoose.Types.ObjectId).toString();
        delete ret['_id'];
        delete ret['cloudinaryPublicId']; // Never expose internal storage keys to client
        return ret;
      },
    },
  },
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
ResumeSchema.index({ userId: 1, uploadedAt: -1 });
ResumeSchema.index({ userId: 1, status: 1 });

export const ResumeModel: Model<IResumeDocument> =
  mongoose.model<IResumeDocument>('Resume', ResumeSchema);
