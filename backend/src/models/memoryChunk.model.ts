import mongoose, { Document, Schema, Model } from 'mongoose';
import { IMemoryChunk } from '../types/memory.types';

export interface IMemoryChunkDocument extends IMemoryChunk, Document {
  _id: mongoose.Types.ObjectId;
}

const MemoryChunkSchema = new Schema<IMemoryChunkDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },

    chunkType: {
      type: String,
      enum: ['resume', 'interview', 'learning', 'career'],
      required: [true, 'Chunk type is required'],
      index: true,
    },

    source: {
      type: String,
      required: [true, 'Source identifier is required'],
      trim: true,
      index: true,
    },

    text: {
      type: String,
      required: [true, 'Chunk text is required'],
      trim: true,
    },

    embedding: {
      type: [Number],
      required: [true, 'Embedding vector is required'],
      validate: {
        validator: function (val: number[]) {
          return val.length === 3072; // text-embedding-3-large dimension
        },
        message: 'Embedding vector must be exactly 3072 dimensions',
      },
    },

    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret['id'] = (ret['_id'] as mongoose.Types.ObjectId).toString();
        delete ret['_id'];
        delete ret['embedding']; // Don't expose large embedding vectors over standard APIs
        return ret;
      },
    },
  },
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
// Optimize filtering by user + memory type
MemoryChunkSchema.index({ userId: 1, chunkType: 1 });
// Optimize checking updates / deletes by source
MemoryChunkSchema.index({ userId: 1, source: 1 });

export const MemoryChunkModel: Model<IMemoryChunkDocument> =
  mongoose.model<IMemoryChunkDocument>('MemoryChunk', MemoryChunkSchema);
