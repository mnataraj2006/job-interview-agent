import mongoose from 'mongoose';
import { memoryRepository } from '../repositories/memory.repository';
import { chunkingService } from './chunking.service';
import { embeddingService } from './embedding.service';
import { MemoryChunkModel } from '../models/memoryChunk.model';
import { logger } from '../utils/logger';

export class MemoryService {
  private readonly maxChunksPerUser = 500;

  /**
   * Chunks, embeds, and saves a user's resume details.
   * Automatically clears any existing resume memory chunks for the user to prevent duplication.
   */
  async embedAndStoreResume(userId: string, resumeId: string, parsedData: any): Promise<void> {
    logger.info(`Embedding and storing resume memory: user=${userId}, resume=${resumeId}`);

    // 1. Delete existing resume memory chunks for the user (deduplication)
    await memoryRepository.deleteByUserAndSource(userId, resumeId);

    // 2. Generate semantic chunks
    const chunkResults = chunkingService.chunkResume(parsedData, resumeId);
    if (chunkResults.length === 0) return;

    // 3. Batch generate embeddings for all chunks (highly efficient!)
    const texts = chunkResults.map((c) => c.text);
    const embeddings = await embeddingService.generateEmbeddingsBatch(texts);

    // 4. Form Mongoose models
    const docs = chunkResults.map((chunk, index) => ({
      userId: new mongoose.Types.ObjectId(userId),
      chunkType: 'resume' as const,
      source: resumeId,
      text: chunk.text,
      embedding: embeddings[index],
      metadata: chunk.metadata,
    }));

    // 5. Store in DB
    await memoryRepository.createChunks(docs);
    logger.info(`Successfully stored ${docs.length} resume memory chunks: user=${userId}`);

    // 6. Perform memory pruning check
    await this.pruneUserMemory(userId);
  }

  /**
   * Chunks, embeds, and saves interview metrics (answers, feedback, weaknesses).
   */
  async storeInterviewMemory(params: {
    userId: string;
    sessionId: string;
    questionId: string;
    questionText: string;
    category: string;
    difficulty: string;
    answerText: string;
    score: number;
    strengths: string[];
    weaknesses: string[];
    improvements: string[];
  }): Promise<void> {
    const {
      userId,
      sessionId,
      questionId,
      questionText,
      category,
      difficulty,
      answerText,
      score,
      strengths,
      weaknesses,
      improvements,
    } = params;

    logger.info(`Storing interview memory: user=${userId}, session=${sessionId}`);

    // Create three specific semantic chunks for this Q&A
    const chunksToStore: Array<{ text: string; type: 'answer' | 'feedback' | 'mistake' }> = [];

    // Chunk 1: Answer summary
    chunksToStore.push({
      text: `In a ${difficulty} difficulty ${category} interview session, the user answered the question: "${questionText}". User answer was: "${answerText}"`,
      type: 'answer',
    });

    // Chunk 2: Feedback strengths
    if (strengths.length > 0) {
      chunksToStore.push({
        text: `Evaluation of answer for question "${questionText}" (Category: ${category}). Strengths: ${strengths.join('; ')}. Score: ${score}/100.`,
        type: 'feedback',
      });
    }

    // Chunk 3: Previous mistakes and weaknesses
    if (weaknesses.length > 0 || improvements.length > 0) {
      const parts = [];
      if (weaknesses.length > 0) parts.push(`Weaknesses/Mistakes made: ${weaknesses.join('; ')}`);
      if (improvements.length > 0) parts.push(`Improvement steps needed: ${improvements.join('; ')}`);
      chunksToStore.push({
        text: `In topic ${category}, the user struggled with: "${questionText}". Details: ${parts.join('. ')}`,
        type: 'mistake',
      });
    }

    // Batch generate embeddings
    const texts = chunksToStore.map((c) => c.text);
    const embeddings = await embeddingService.generateEmbeddingsBatch(texts);

    const docs = chunksToStore.map((chunk, index) => ({
      userId: new mongoose.Types.ObjectId(userId),
      chunkType: 'interview' as const,
      source: sessionId,
      text: chunk.text,
      embedding: embeddings[index],
      metadata: {
        sessionId,
        questionId,
        category,
        difficulty,
        score,
        type: chunk.type,
      },
    }));

    await memoryRepository.createChunks(docs);
    logger.info(`Stored ${docs.length} interview memory chunks: user=${userId}`);

    // Prune if over threshold
    await this.pruneUserMemory(userId);
  }

  /**
   * Automatically updates or stores learning memory (strong/weak topics and trends).
   */
  async updateLearningMemory(params: {
    userId: string;
    category: string;
    score: number;
    strengths: string[];
    weaknesses: string[];
  }): Promise<void> {
    const { userId, category, score, strengths, weaknesses } = params;
    logger.info(`Updating learning progress memory: user=${userId}, category=${category}`);

    // Clear previous learning chunk for this category to keep data fresh (deduplication)
    await memoryRepository.deleteByUserAndSource(userId, `learning_${category}`);

    // Construct a semantic progress statement
    const status = (score >= 75 ? 'completed' : score >= 50 ? 'in_progress' : 'failed') as 'completed' | 'in_progress' | 'failed';
    const strengthStr = strengths.length > 0 ? `Strengths: ${strengths.slice(0, 3).join(', ')}` : '';
    const weaknessStr = weaknesses.length > 0 ? `Weak Areas to focus on: ${weaknesses.slice(0, 3).join(', ')}` : '';
    const text = `Learning Topic [${category}]: Current readiness level is ${score}/100. Status: ${status.toUpperCase()}. ${strengthStr}. ${weaknessStr}. Updated on ${new Date().toLocaleDateString()}`;

    const embedding = await embeddingService.generateEmbedding(text);

    const doc = {
      userId: new mongoose.Types.ObjectId(userId),
      chunkType: 'learning' as const,
      source: `learning_${category}`,
      text,
      embedding,
      metadata: {
        topic: category,
        status,
        score,
        updatedAt: new Date(),
      },
    };

    await memoryRepository.createChunks([doc]);
    await this.pruneUserMemory(userId);
  }

  /**
   * Stores career settings (target role, companies, goals) as vectorized memory.
   */
  async storeCareerMemory(params: {
    userId: string;
    role: string;
    company: string;
    experienceLevel: string;
    goals?: string;
  }): Promise<void> {
    const { userId, role, company, experienceLevel, goals } = params;
    logger.info(`Storing career profile memory: user=${userId}`);

    // Deduplicate: remove previous career goals
    await memoryRepository.deleteByUserAndSource(userId, 'career_goals');

    const text = [
      `Target Career Profile:`,
      `- Desired Role: ${role}`,
      `- Target Company: ${company}`,
      `- Experience Level: ${experienceLevel}`,
      goals ? `- Personal Career Goals: ${goals}` : '',
    ].filter(Boolean).join('\n');

    const embedding = await embeddingService.generateEmbedding(text);

    const doc = {
      userId: new mongoose.Types.ObjectId(userId),
      chunkType: 'career' as const,
      source: 'career_goals',
      text,
      embedding,
      metadata: {
        role,
        company,
        experienceLevel,
        goals,
      },
    };

    await memoryRepository.createChunks([doc]);
    logger.info(`Career memory stored: user=${userId}`);
  }

  /**
   * Deletes a specific memory chunk, verifying ownership.
   */
  async deleteMemoryChunk(chunkId: string, userId: string): Promise<boolean> {
    return memoryRepository.deleteByIdAndUser(chunkId, userId);
  }

  /**
   * Gets summary counts of memory categories for user profile dashboard.
   */
  async getUserMemoryStats(userId: string): Promise<Record<string, number>> {
    return memoryRepository.getUserSummaryStats(userId);
  }

  /**
   * Implements memory pruning policy.
   * If a user's total chunk count exceeds maxChunksPerUser, prunes the oldest chunks first.
   */
  private async pruneUserMemory(userId: string): Promise<void> {
    try {
      const count = await MemoryChunkModel.countDocuments({
        userId: new mongoose.Types.ObjectId(userId),
      });

      if (count > this.maxChunksPerUser) {
        const excess = count - this.maxChunksPerUser;
        logger.info(`Pruning user memory: user=${userId}, currentCount=${count}, excess=${excess}`);

        // Find the oldest excess chunks
        const oldestChunks = await MemoryChunkModel.find({
          userId: new mongoose.Types.ObjectId(userId),
        })
          .sort({ createdAt: 1 })
          .limit(excess)
          .select('_id');

        const oldestIds = oldestChunks.map((c) => c._id);
        await MemoryChunkModel.deleteMany({
          _id: { $in: oldestIds },
        });

        logger.info(`Pruned ${oldestIds.length} oldest memory chunks for user=${userId}`);
      }
    } catch (err) {
      logger.error(`Failed to execute memory pruning policy for user=${userId}:`, err);
    }
  }
}

export const memoryService = new MemoryService();
