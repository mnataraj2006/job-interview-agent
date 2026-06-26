import crypto from 'crypto';
import { openaiClient } from '../config/openai.config';
import { config } from '../config/env.config';
import { cacheService } from '../utils/cache';
import { logger } from '../utils/logger';

export class EmbeddingService {
  private getCacheKey(text: string): string {
    const hash = crypto.createHash('md5').update(text.trim()).digest('hex');
    return `emb:${hash}`;
  }

  /**
   * Generates embedding for a single text chunk.
   * Utilizes cache to prevent redundant OpenAI calls.
   */
  async generateEmbedding(text: string): Promise<number[]> {
    const cleanedText = text.trim();
    if (!cleanedText) return new Array(3072).fill(0);

    const cacheKey = this.getCacheKey(cleanedText);
    const cached = await cacheService.get<number[]>(cacheKey);
    if (cached) {
      return cached;
    }

    logger.debug(`Generating embedding for text (length: ${cleanedText.length})`);
    try {
      const response = await openaiClient.embeddings.create({
        model: config.EMBEDDING_MODEL || 'text-embedding-3-large',
        input: cleanedText,
      });

      const embedding = response.data[0]?.embedding;
      if (!embedding || embedding.length !== 3072) {
        throw new Error(`OpenAI returned invalid embedding dimensions: ${embedding?.length}`);
      }

      // Cache it for 7 days
      await cacheService.set(cacheKey, embedding, 7 * 24 * 60 * 60);

      return embedding;
    } catch (error) {
      logger.error('Failed to generate embedding from OpenAI:', error);
      throw error;
    }
  }

  /**
   * Generates embeddings for a batch of text chunks.
   * Resolves cached entries first, and sends missing items to OpenAI in a batch request.
   */
  async generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const results: number[][] = new Array(texts.length);
    const missingIndices: number[] = [];
    const missingTexts: string[] = [];

    // 1. Resolve cached embeddings
    await Promise.all(
      texts.map(async (text, index) => {
        const cleaned = text.trim();
        if (!cleaned) {
          results[index] = new Array(3072).fill(0);
          return;
        }

        const cacheKey = this.getCacheKey(cleaned);
        const cached = await cacheService.get<number[]>(cacheKey);
        if (cached) {
          results[index] = cached;
        } else {
          missingIndices.push(index);
          missingTexts.push(cleaned);
        }
      })
    );

    // 2. Query missing embeddings in a single batch call to OpenAI
    if (missingTexts.length > 0) {
      logger.info(`Generating batch embeddings for ${missingTexts.length} missing items...`);
      try {
        const response = await openaiClient.embeddings.create({
          model: config.EMBEDDING_MODEL || 'text-embedding-3-large',
          input: missingTexts,
        });

        // 3. Store new embeddings in cache and results array
        response.data.forEach((item, i) => {
          const index = missingIndices[i];
          const embedding = item.embedding;
          results[index] = embedding;

          // Cache it (non-blocking)
          const cacheKey = this.getCacheKey(missingTexts[i]);
          cacheService.set(cacheKey, embedding, 7 * 24 * 60 * 60).catch((err) => {
            logger.warn('Failed to cache embedding:', err);
          });
        });
      } catch (error) {
        logger.error('Failed to generate batch embeddings from OpenAI:', error);
        throw error;
      }
    }

    return results;
  }
}

export const embeddingService = new EmbeddingService();
