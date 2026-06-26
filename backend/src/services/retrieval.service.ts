import { embeddingService } from './embedding.service';
import { memoryRepository } from '../repositories/memory.repository';
import { MemoryChunkType, MemorySearchResult, MemoryContext } from '../types/memory.types';
import { logger } from '../utils/logger';

export class RetrievalService {
  /**
   * Performs vector search for a given query and returns raw matching chunks.
   */
  async search(params: {
    userId: string;
    query: string;
    chunkType?: MemoryChunkType;
    limit?: number;
    minScore?: number;
  }): Promise<MemorySearchResult[]> {
    const { userId, query, chunkType, limit = 5, minScore = 0.0 } = params;

    // 1. Generate embedding for query text
    const queryEmbedding = await embeddingService.generateEmbedding(query);

    // 2. Query Repository
    return memoryRepository.vectorSearch({
      userId,
      queryEmbedding,
      queryText: query,
      topK: limit,
      chunkType,
      minScore,
    });
  }

  /**
   * Retrieves memory contexts across all categories (Resume, Interview, Learning, Career)
   * and compiles them.
   */
  async retrieveMergedContext(userId: string, query: string): Promise<MemoryContext> {
    logger.info(`Retrieving merged memory context for user=${userId}`);

    // Retrieve each memory scope in parallel for maximum performance
    const [resumeResults, interviewResults, learningResults, careerResults] = await Promise.all([
      this.search({ userId, query, chunkType: 'resume', limit: 4, minScore: 0.65 }),
      this.search({ userId, query, chunkType: 'interview', limit: 4, minScore: 0.60 }),
      this.search({ userId, query, chunkType: 'learning', limit: 3, minScore: 0.50 }),
      this.search({ userId, query, chunkType: 'career', limit: 2, minScore: 0.50 }),
    ]);

    // Format results to cleanly merge into LLM prompts
    const resumeContext = resumeResults.length > 0
      ? resumeResults.map((r) => r.text).join('\n---\n')
      : 'No relevant resume details found.';

    const interviewContext = interviewResults.length > 0
      ? interviewResults.map((r) => {
          const type = r.metadata.type || 'feedback';
          const score = r.metadata.score ? ` (Score: ${r.metadata.score}/100)` : '';
          return `[Interview ${type}${score}]: ${r.text}`;
        }).join('\n')
      : 'No relevant previous interview history found.';

    const learningContext = learningResults.length > 0
      ? learningResults.map((r) => r.text).join('\n')
      : 'No learning progress history found.';

    const careerContext = careerResults.length > 0
      ? careerResults.map((r) => r.text).join('\n')
      : 'No career goals or target company settings registered.';

    return {
      resumeContext,
      interviewContext,
      learningContext,
      careerContext,
    };
  }
}

export const retrievalService = new RetrievalService();
