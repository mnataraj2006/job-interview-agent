import { Job } from 'bullmq';
import { logger } from '../utils/logger';
import { sseService } from '../services/sse.service';
import fs from 'fs';
import path from 'path';

export interface ReportJobPayload {
  userId: string;
  sessionId?: string;
  type: 'html' | 'pdf';
}

export const reportProcessor = async (job: Job<ReportJobPayload>) => {
  const { userId, sessionId, type } = job.data;
  logger.info(`Processor: Starting report generation for job ${job.id} (user=${userId}, session=${sessionId})`);

  try {
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Processing',
      progress: 30,
      message: 'Fetching report metrics and initializing template...',
    });

    // Simulate database query/data aggregation delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Processing',
      progress: 70,
      message: `Compiling layout and rendering ${type.toUpperCase()} file...`,
    });

    // Create the public/reports folder if it doesn't exist
    const publicDir = path.join(__dirname, '../../public');
    const reportsDir = path.join(publicDir, 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const fileName = `report_${userId}_${sessionId || 'overall'}_${Date.now()}.${type}`;
    const filePath = path.join(reportsDir, fileName);

    // Write a mock report content
    let content = '';
    if (type === 'html') {
      content = `
<!DOCTYPE html>
<html>
<head>
  <title>CareerPilot - Performance Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; background-color: #f9fafb; color: #111827; }
    .card { background: white; padding: 24px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    h1 { color: #2563eb; }
    .meta { color: #6b7280; font-size: 0.875rem; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>CareerPilot Performance Report</h1>
    <div class="meta">Generated on ${new Date().toLocaleString()} for User ID: ${userId}</div>
    <p>This report summarizes your interview readiness, weak and strong areas, and general roadmap progress.</p>
    <h3>Status: Ready</h3>
    <p>Good luck on your upcoming interviews!</p>
  </div>
</body>
</html>
      `.trim();
    } else {
      // Mock PDF (binary representation or simple text)
      content = `%PDF-1.4\n% MOCK PDF FILE FOR USER ${userId}\nGenerated on ${new Date().toISOString()}`;
    }

    fs.writeFileSync(filePath, content, 'utf8');

    const downloadUrl = `/public/reports/${fileName}`;

    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Completed',
      progress: 100,
      message: 'Report generated successfully!',
      result: { downloadUrl, fileName },
    });

    logger.info(`Processor: Report job ${job.id} completed. File path: ${filePath}`);

    return { downloadUrl, fileName };
  } catch (err: any) {
    logger.error(`Processor: Report job ${job.id} failed:`, err);

    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Failed',
      progress: 100,
      message: `Report generation failed: ${err.message}`,
      error: err.message,
    });

    throw err;
  }
};
