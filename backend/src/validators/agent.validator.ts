import { z } from 'zod';

export const agentChatSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(4000, 'Message is too long (max 4000 characters)')
    .trim(),
  sessionId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid session ID format')
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1),
      })
    )
    .optional(),
});

export const agentPlanSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(4000, 'Message is too long (max 4000 characters)')
    .trim(),
});

export const agentExecuteSchema = z.object({
  toolName: z.string().min(1, 'Tool name is required'),
  args: z.record(z.any()).optional(),
  sessionId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid session ID format')
    .optional(),
});

export type AgentChatDto = z.infer<typeof agentChatSchema>;
export type AgentPlanDto = z.infer<typeof agentPlanSchema>;
export type AgentExecuteDto = z.infer<typeof agentExecuteSchema>;
