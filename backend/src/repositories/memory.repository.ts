import mongoose from 'mongoose';
import { MemoryChunkModel, IMemoryChunkDocument } from '../models/memoryChunk.model';
import { MemoryChunkType, MemorySearchResult } from '../types/memory.types';
import { config } from '../config/env.config';
import { logger } from '../utils/logger';

export class MemoryRepository {
  /**
   * Bulk insert memory chunks.
   */
  async createChunks(chunks: Array<Partial<IMemoryChunkDocument>>): Promise<IMemoryChunkDocument[]> {
    return MemoryChunkModel.insertMany(chunks) as unknown as Promise<IMemoryChunkDocument[]>;
  }

  /**
   * Delete memory chunks associated with a specific user and source
   */
  async deleteByUserAndSource(userId: string, source: string): Promise<number> {
    const res = await MemoryChunkModel.deleteMany({
      userId: new mongoose.Types.ObjectId(userId),
      source,
    });
    return res.deletedCount;
  }

  /**
   * Delete a specific memory chunk by ID
   */
  async deleteByIdAndUser(chunkId: string, userId: string): Promise<boolean> {
    const res = await MemoryChunkModel.deleteOne({
      _id: new mongoose.Types.ObjectId(chunkId),
      userId: new mongoose.Types.ObjectId(userId),
    });
    return res.deletedCount > 0;
  }

  /**
   * Delete all memory chunks for a user (GDPR compliance / reset)
   */
  async clearAllUserData(userId: string): Promise<number> {
    const res = await MemoryChunkModel.deleteMany({
      userId: new mongoose.Types.ObjectId(userId),
    });
    return res.deletedCount;
  }

  /**
   * Find a specific memory chunk by ID
   */
  async findByIdAndUser(chunkId: string, userId: string): Promise<IMemoryChunkDocument | null> {
    return MemoryChunkModel.findOne({
      _id: new mongoose.Types.ObjectId(chunkId),
      userId: new mongoose.Types.ObjectId(userId),
    });
  }

  /**
   * Aggregate counts of memory chunks by chunkType for a user
   */
  async getUserSummaryStats(userId: string): Promise<Record<string, number>> {
    const stats = await MemoryChunkModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      { $group: { _id: '$chunkType', count: { $sum: 1 } } },
    ]);

    const result: Record<string, number> = {
      resume: 0,
      interview: 0,
      learning: 0,
      career: 0,
    };

    stats.forEach((stat) => {
      if (stat._id in result) {
        result[stat._id] = stat.count;
      }
    });

    return result;
  }

  /**
   * Perform vector search using MongoDB Atlas Vector Search ($vectorSearch).
   * Incorporates a robust regex-based keyword search fallback for local development.
   */
  async vectorSearch(params: {
    userId: string;
    queryEmbedding: number[];
    queryText: string;
    topK: number;
    chunkType?: MemoryChunkType;
    minScore?: number;
  }): Promise<MemorySearchResult[]> {
    const { userId, queryEmbedding, queryText, topK, chunkType, minScore = 0.0 } = params;

    // Build the aggregation filter
    const filter: Record<string, any> = {
      userId: new mongoose.Types.ObjectId(userId),
    };
    if (chunkType) {
      filter.chunkType = chunkType;
    }

    try {
      // Aggregate search query
      const pipeline: any[] = [
        {
          $vectorSearch: {
            index: config.VECTOR_INDEX_NAME || 'vector_index',
            path: 'embedding',
            queryVector: queryEmbedding,
            numCandidates: Math.min(topK * 10, 200), // Safety threshold for Atlas Vector Search performance
            limit: topK,
            filter,
          },
        },
        {
          $project: {
            score: { $meta: 'searchScore' },
            chunkType: 1,
            text: 1,
            metadata: 1,
            createdAt: 1,
          },
        },
      ];

      // Filter by minScore if specified
      if (minScore > 0) {
        pipeline.push({
          $match: {
            score: { $gte: minScore },
          },
        });
      }

      const results = await MemoryChunkModel.aggregate(pipeline);
      
      return results.map((doc) => ({
        chunkId: doc._id.toString(),
        chunkType: doc.chunkType,
        text: doc.text,
        score: doc.score,
        metadata: doc.metadata,
        createdAt: doc.createdAt,
      }));
    } catch (error) {
      logger.warn(
        `⚠️ MongoDB Atlas Vector Search failed. Falling back to local regex keyword matching. Details: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );

      // --- LOCAL REGEX KEYWORD SEARCH FALLBACK ---
      // Tokenize query text for basic multi-word search
      const keywords = queryText
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
        .filter((w) => w.length > 2);

      // Query database using text regex or simple match
      const queryObj: Record<string, any> = {
        userId: new mongoose.Types.ObjectId(userId),
      };
      if (chunkType) {
        queryObj.chunkType = chunkType;
      }

      if (keywords.length > 0) {
        const regexArr = keywords.map((k) => new RegExp(k, 'i'));
        queryObj.text = { $in: regexArr };
      }

      // Fetch chunks and score them in-memory
      const chunks = await MemoryChunkModel.find(queryObj).limit(topK * 3);

      const scoredChunks: MemorySearchResult[] = chunks.map((doc) => {
        // Calculate a simple match score based on keyword overlap
        let matchCount = 0;
        const lowercaseText = doc.text.toLowerCase();
        keywords.forEach((keyword) => {
          if (lowercaseText.includes(keyword.toLowerCase())) {
            matchCount++;
          }
        });

        // Compute simulated score (default base: 0.5, keywords boost it)
        const baseScore = 0.5;
        const boost = keywords.length > 0 ? (matchCount / keywords.length) * 0.49 : 0.0;
        const score = Math.min(baseScore + boost, 1.0);

        return {
          chunkId: doc._id.toString(),
          chunkType: doc.chunkType,
          text: doc.text,
          score,
          metadata: doc.metadata,
          createdAt: doc.createdAt,
        };
      });

      // Sort and filter results
      const sortedResults = scoredChunks
        .filter((c) => c.score >= minScore)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

      return sortedResults;
    }
  }
}

export const memoryRepository = new MemoryRepository();
