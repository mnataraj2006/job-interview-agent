import { z } from 'zod';

export const resumeJobSchema = z.object({
  body: z.object({
    resumeId: z
      .string({ required_error: 'Resume ID is required' })
      .min(1, 'Resume ID cannot be empty'),
    fileUrl: z
      .string({ required_error: 'File URL is required' })
      .url('Please provide a valid Cloudinary/file URL'),
    fileType: z.enum(['pdf', 'docx'], {
      required_error: 'File type must be pdf or docx',
    }),
  }),
});

export const interviewJobSchema = z.object({
  body: z.object({
    sessionId: z
      .string({ required_error: 'Session ID is required' })
      .min(1, 'Session ID cannot be empty'),
    questionId: z
      .string({ required_error: 'Question ID is required' })
      .min(1, 'Question ID cannot be empty'),
    answerText: z
      .string({ required_error: 'Answer text is required' })
      .min(10, 'Answer text must be at least 10 characters long'),
  }),
});

export const reportJobSchema = z.object({
  body: z.object({
    sessionId: z.string().optional(),
    type: z.enum(['html', 'pdf']).default('html'),
  }),
});

export const emailJobSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Please provide a valid email address'),
    subject: z
      .string({ required_error: 'Subject is required' })
      .min(3, 'Subject must be at least 3 characters long'),
    body: z
      .string({ required_error: 'Body is required' })
      .min(5, 'Body must be at least 5 characters long'),
  }),
});
