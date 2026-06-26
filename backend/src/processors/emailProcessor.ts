import { Job } from 'bullmq';
import { logger } from '../utils/logger';

export interface EmailJobPayload {
  userId: string;
  email: string;
  subject: string;
  body: string;
}

export const emailProcessor = async (job: Job<EmailJobPayload>) => {
  const { userId, email, subject, body } = job.data;
  logger.info(`Processor: Starting email dispatch for job ${job.id} (user=${userId}, email=${email})`);

  try {
    // Simulate SMTP network call delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    logger.info(`Processor: Mock Email SENT successfully to <${email}>. Subject: "${subject}". Content: "${body.substring(0, 30)}..."`);

    return {
      sent: true,
      recipient: email,
      sentAt: new Date(),
    };
  } catch (err: any) {
    logger.error(`Processor: Email job ${job.id} failed:`, err);
    throw err;
  }
};
