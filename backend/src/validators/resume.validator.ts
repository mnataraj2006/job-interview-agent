import { z } from 'zod';

// ─── Analyze Resume Schema ─────────────────────────────────────────────────────
// The analyze endpoint takes a resume ID in the URL params
export const analyzeResumeSchema = z.object({
  params: z.object({
    id: z
      .string({ required_error: 'Resume ID is required' })
      .regex(/^[a-fA-F0-9]{24}$/, 'Invalid resume ID format'),
  }),
});

// ─── Get Resume Schema ─────────────────────────────────────────────────────────
export const getResumeSchema = z.object({
  params: z.object({
    id: z
      .string({ required_error: 'Resume ID is required' })
      .regex(/^[a-fA-F0-9]{24}$/, 'Invalid resume ID format'),
  }),
});

// ─── Delete Resume Schema ──────────────────────────────────────────────────────
export const deleteResumeSchema = z.object({
  params: z.object({
    id: z
      .string({ required_error: 'Resume ID is required' })
      .regex(/^[a-fA-F0-9]{24}$/, 'Invalid resume ID format'),
  }),
});

// ─── Get Analysis Schema ───────────────────────────────────────────────────────
export const getAnalysisSchema = z.object({
  params: z.object({
    id: z
      .string({ required_error: 'Analysis/Resume ID is required' })
      .regex(/^[a-fA-F0-9]{24}$/, 'Invalid ID format'),
  }),
});

// ─── List Resumes Query Schema ─────────────────────────────────────────────────
export const listResumesSchema = z.object({
  query: z.object({
    page: z.string().optional().default('1').transform(Number),
    limit: z.string().optional().default('10').transform(Number),
    status: z
      .enum(['uploaded', 'parsing', 'parsed', 'analyzing', 'analyzed', 'failed'])
      .optional(),
  }),
});

export type AnalyzeResumeInput = z.infer<typeof analyzeResumeSchema>;
export type ListResumesInput = z.infer<typeof listResumesSchema>;
