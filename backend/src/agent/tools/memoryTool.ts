import { z } from 'zod';
import { AgentTool, AgentToolContext, toolRegistry } from '../toolRegistry';
import { retrievalService } from '../../services/retrieval.service';
import { MemoryChunkType } from '../../types/memory.types';

export const memoryTool: AgentTool = {
  name: 'memoryTool',
  description: "Queries the user's vector memory bank using semantic similarity search. Ideal for pulling up specific past resume items, interview errors, or learning state statements.",
  parameters: z.object({
    query: z.string(),
    limit: z.number().optional(),
    chunkType: z.enum(['resume', 'interview', 'learning', 'career']).optional(),
  }),
  async execute(args: any, context: AgentToolContext): Promise<any> {
    const query = args.query;
    const limit = args.limit || 5;
    const chunkType = args.chunkType as MemoryChunkType | undefined;

    const results = await retrievalService.search({
      userId: context.userId,
      query,
      chunkType,
      limit,
    });

    return {
      query,
      results: results.map(r => ({
        text: r.text,
        score: r.score,
        chunkType: r.chunkType,
        metadata: r.metadata,
      })),
    };
  },
};

// Auto-register tool
toolRegistry.register(memoryTool);
