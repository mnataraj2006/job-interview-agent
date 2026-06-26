import { MemoryContext } from '../types/memory.types';
import { logger } from '../utils/logger';

export class PromptBuilderService {
  /**
   * Approximate token count for text (approx. 4 characters per token)
   */
  estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }

  /**
   * Constructs an optimized system prompt based on retrieved memory context
   * and enforces a strict token budget.
   */
  buildSystemPrompt(params: {
    basePrompt: string;
    memoryContext: MemoryContext;
    tokenBudget?: number;
  }): string {
    const { basePrompt, memoryContext, tokenBudget = 8000 } = params;

    // Define priority order for memory categories (Career & Learning are highest priority, Resume is lowest)
    const priorityCategories = [
      { name: 'Career Goals', data: memoryContext.careerContext, prefix: '## User Career Memory & Goals:\n' },
      { name: 'Learning Progress', data: memoryContext.learningContext, prefix: '## User Learning Progress & Skill Scores:\n' },
      { name: 'Previous Mistakes & Interview History', data: memoryContext.interviewContext, prefix: '## User Previous Interview History & Mistakes:\n' },
      { name: 'Resume Context', data: memoryContext.resumeContext, prefix: '## User Resume Details:\n' },
    ];

    let systemPrompt = basePrompt;
    let currentTokens = this.estimateTokens(systemPrompt);

    // Keep appending contexts while we stay under the budget
    const memoryBlocks: string[] = [];

    for (const category of priorityCategories) {
      if (!category.data || category.data.includes('No relevant') || category.data.includes('No learning') || category.data.includes('No career')) {
        continue;
      }

      const formattedBlock = `${category.prefix}${category.data}\n\n`;
      const blockTokens = this.estimateTokens(formattedBlock);

      if (currentTokens + blockTokens < tokenBudget) {
        memoryBlocks.push(formattedBlock);
        currentTokens += blockTokens;
      } else {
        logger.warn(`PromptBuilder: Token budget exceeded. Skipping remaining memory context for category: ${category.name}`);
        break; // Budget is full, skip lower priority items
      }
    }

    if (memoryBlocks.length > 0) {
      systemPrompt += `\n\n# USER LONG-TERM MEMORY (RAG CONTEXT)\n`;
      systemPrompt += `Below is verified contextual memory from the user's career profile, previous performance, and resume.\n`;
      systemPrompt += `Use this context to personalize all responses, avoid asking questions they've already answered, and adapt difficulty/topics to their weak/strong areas.\n\n`;
      systemPrompt += memoryBlocks.join('');
    }

    return systemPrompt;
  }
}

export const promptBuilderService = new PromptBuilderService();
