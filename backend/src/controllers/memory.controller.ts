import { Request, Response, NextFunction } from 'express';
import { memoryService } from '../services/memory.service';
import { retrievalService } from '../services/retrieval.service';
import { resumeAnalysisRepository } from '../repositories/resume.repository';
import { sendSuccess } from '../utils/response.util';
import { AuthenticatedRequest } from '../types/global.types';
import { AppError } from '../types/errors.types';
import mongoose from 'mongoose';

export class MemoryController {
  /**
   * @swagger
   * /api/memory/embed-resume:
   *   post:
   *     summary: Chunk and generate embeddings for an already parsed resume
   *     tags: [Memory]
   */
  async embedResume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { resumeId } = req.body;

      const analysis = await resumeAnalysisRepository.findByResumeId(resumeId);
      if (!analysis || analysis.userId.toString() !== userId) {
        throw new AppError(
          'Resume analysis not found or access denied. Parse the resume first.',
          404,
          'ANALYSIS_NOT_FOUND'
        );
      }

      await memoryService.embedAndStoreResume(userId, resumeId, analysis.parsedData);

      sendSuccess(res, 'Resume processed and embedded into memory successfully', {
        resumeId,
        embeddedAt: new Date(),
      }, 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /api/memory/store:
   *   post:
   *     summary: Explicitly store vectorized memory details (e.g. career goals, target companies)
   *     tags: [Memory]
   */
  async storeDirect(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { chunkType, source, text, metadata } = req.body;

      let resultMsg = 'Memory stored successfully';

      if (chunkType === 'career') {
        const role = metadata?.role || 'Software Engineer';
        const company = metadata?.company || 'Target Company';
        const experienceLevel = metadata?.experienceLevel || 'Fresher';
        const goals = metadata?.goals || text;

        await memoryService.storeCareerMemory({
          userId,
          role,
          company,
          experienceLevel: experienceLevel,
          goals,
        });
        resultMsg = 'Career memory settings stored successfully';
      } else if (chunkType === 'learning') {
        const topic = metadata?.topic || source;
        const score = Number(metadata?.score) || 70;
        const strengths = Array.isArray(metadata?.strengths) ? metadata.strengths : [];
        const weaknesses = Array.isArray(metadata?.weaknesses) ? metadata.weaknesses : [];

        await memoryService.updateLearningMemory({
          userId,
          category: topic,
          score,
          strengths,
          weaknesses,
        });
        resultMsg = 'Learning progress memory updated successfully';
      } else {
        // Fallback for general custom memory blocks
        const embeddingService = (await import('../services/embedding.service')).embeddingService;
        const embedding = await embeddingService.generateEmbedding(text);
        
        const MemoryChunkModel = (await import('../models/memoryChunk.model')).MemoryChunkModel;
        const doc = new MemoryChunkModel({
          userId: new mongoose.Types.ObjectId(userId),
          chunkType,
          source,
          text,
          embedding,
          metadata: metadata || {},
        });
        await doc.save();
      }

      sendSuccess(res, resultMsg, {
        chunkType,
        source,
        storedAt: new Date(),
      }, 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /api/memory/retrieve:
   *   post:
   *     summary: Retrieve contextual user memory across all categories (RAG input preparation)
   *     tags: [Memory]
   */
  async retrieve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { query } = req.body;

      const context = await retrievalService.retrieveMergedContext(userId, query);

      sendSuccess(res, 'Memory context retrieved successfully', context);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /api/memory/search:
   *   post:
   *     summary: Perform raw vector search similarity matching
   *     tags: [Memory]
   */
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { query, chunkType, limit, minScore } = req.body;

      const results = await retrievalService.search({
        userId,
        query,
        chunkType,
        limit,
        minScore,
      });

      sendSuccess(res, 'Vector search completed successfully', results);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /api/memory/user:
   *   get:
   *     summary: Fetch high-level statistics of the user's vector memories
   *     tags: [Memory]
   */
  async getUserSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;

      const stats = await memoryService.getUserMemoryStats(userId);

      sendSuccess(res, 'User memory statistics retrieved successfully', stats);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /api/memory/{id}:
   *   delete:
   *     summary: Delete a specific memory chunk
   *     tags: [Memory]
   */
  async deleteChunk(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: chunkId } = req.params;

      const deleted = await memoryService.deleteMemoryChunk(chunkId, userId);
      if (!deleted) {
        throw new AppError('Memory chunk not found or access denied', 404, 'MEMORY_NOT_FOUND');
      }

      sendSuccess(res, 'Memory chunk deleted successfully', { chunkId });
    } catch (error) {
      next(error);
    }
  }
}

export const memoryController = new MemoryController();
