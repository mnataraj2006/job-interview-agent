import mongoose from 'mongoose';
import { ReadinessScoreModel, IReadinessScoreDocument, IReadinessHistory } from '../models/readinessScore.model';

export class ReadinessScoreRepository {
  
  async findByUserId(userId: string): Promise<IReadinessScoreDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(userId)) return null;
    return ReadinessScoreModel.findOne({
      userId: new mongoose.Types.ObjectId(userId),
    }).exec();
  }

  async upsert(
    userId: string,
    scores: {
      dsa?: number;
      oop?: number;
      dbms?: number;
      os?: number;
      cn?: number;
      hr?: number;
      overall?: number;
    },
    historyItem?: IReadinessHistory,
  ): Promise<IReadinessScoreDocument> {
    const setQuery: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(scores)) {
      if (val !== undefined) {
        setQuery[key] = val;
      }
    }

    const updateQuery: Record<string, unknown> = {
      $set: setQuery,
    };

    if (historyItem) {
      updateQuery['$push'] = {
        history: {
          $each: [historyItem],
          $slice: -30, // Keep last 30 snapshots to control array size growth
        },
      };
    }

    const doc = await ReadinessScoreModel.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(userId) },
      updateQuery,
      { new: true, upsert: true, runValidators: true },
    ).exec();

    if (!doc) {
      throw new Error('Failed to upsert readiness score profile');
    }

    return doc;
  }
}

export const readinessScoreRepository = new ReadinessScoreRepository();
