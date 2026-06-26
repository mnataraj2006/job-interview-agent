import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const embedResumeSchema = z.object({
  body: z.object({
    resumeId: z.string().regex(objectIdRegex, 'Invalid resume ID format'),
  }),
});

export const storeMemorySchema = z.object({
  body: z.object({
    chunkType: z.enum(['resume', 'interview', 'learning', 'career'], {
      required_error: 'chunkType must be one of: resume, interview, learning, career',
    }),
    source: z.string().min(1, 'source identifier is required').max(100),
    text: z.string().min(1, 'text is required').max(5000),
    metadata: z.record(z.unknown()).optional(),
  }),
});

export const retrieveMemorySchema = z.object({
  body: z.object({
    query: z.string().min(1, 'query text is required').max(1000),
  }),
});

export const searchMemorySchema = z.object({
  body: z.object({
    query: z.string().min(1, 'query text is required').max(1000),
    chunkType: z.enum(['resume', 'interview', 'learning', 'career']).optional(),
    limit: z.number().int().min(1).max(50).default(5).optional(),
    minScore: z.number().min(0.0).max(1.0).default(0.0).optional(),
  }),
});

export const deleteMemorySchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid memory chunk ID format'),
  }),
});
