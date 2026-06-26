import { z } from 'zod';

// ─── Send Message ──────────────────────────────────────────────────────────────
export const sendMessageSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message is too long (max 2000 characters)')
    .trim(),
  sessionId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid session ID format')
    .optional(),
  model: z.string().optional(),
  targetRole: z.string().optional(),
  targetCompany: z.string().optional(),
  prepMode: z.string().optional(),
  experienceLevel: z.string().optional(),
});

export type SendMessageDto = z.infer<typeof sendMessageSchema>;
