import { Job } from 'bullmq';
import { logger } from '../utils/logger';
import { resumeRepository, resumeAnalysisRepository } from '../repositories/resume.repository';
import { resumeParserService } from '../services/resumeParser.service';
import { aiResumeAnalysisService } from '../ai/resumeAnalysis.ai';
import { memoryService } from '../services/memory.service';
import { sseService } from '../services/sse.service';

export interface ResumeJobPayload {
  userId: string;
  resumeId: string;
  fileUrl: string;
  fileType: 'pdf' | 'docx';
}

export const resumeProcessor = async (job: Job<ResumeJobPayload>) => {
  const { userId, resumeId, fileUrl, fileType } = job.data;
  const startTime = Date.now();

  logger.info(`Processor: Starting resume processing for job ${job.id} (user=${userId}, resume=${resumeId})`);

  try {
    // Step 1: Parsing
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Processing',
      progress: 20,
      message: 'Downloading and parsing resume file...',
    });
    await resumeRepository.updateStatus(resumeId, 'parsing');

    logger.info(`Processor: Downloading resume from ${fileUrl}`);
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error(`Failed to download resume file from ${fileUrl}. HTTP Status: ${response.status}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const parsedData = await resumeParserService.parseResume(buffer, fileType);
    await resumeRepository.updateStatus(resumeId, 'parsed');

    // Step 2: AI Analysis
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Analyzing',
      progress: 50,
      message: 'Running AI analysis on resume content...',
    });
    await resumeRepository.updateStatus(resumeId, 'analyzing');

    const aiResult = await aiResumeAnalysisService.analyzeResume(parsedData);

    // Step 3: Generating Embeddings (RAG)
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Generating Embeddings',
      progress: 80,
      message: 'Indexing resume sections into vector memory...',
    });

    const { rawText: _raw, ...parsedDataWithoutRaw } = parsedData;

    // Save Analysis to DB
    const processingTimeMs = Date.now() - startTime;
    const analysisDoc = await resumeAnalysisRepository.upsert({
      userId,
      resumeId,
      parsedData: parsedDataWithoutRaw,
      aiAnalysis: aiResult,
      processingTimeMs,
      model: process.env.OPENAI_MODEL ?? 'gpt-4o',
    });

    // Embed resume into vector DB
    await memoryService.embedAndStoreResume(userId, resumeId, parsedDataWithoutRaw);

    await resumeRepository.updateStatus(resumeId, 'analyzed');

    // Step 4: Completed
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Completed',
      progress: 100,
      message: 'Resume parsing and analysis completed successfully!',
      result: {
        analysisId: analysisDoc._id.toString(),
        readinessScore: aiResult.readinessScore,
      },
    });

    logger.info(`Processor: Resume job ${job.id} completed in ${processingTimeMs}ms`);

    return {
      analysisId: analysisDoc._id.toString(),
      readinessScore: aiResult.readinessScore,
    };

  } catch (err: any) {
    logger.error(`Processor: Resume job ${job.id} failed:`, err);
    await resumeRepository.updateStatus(resumeId, 'failed', err.message);
    
    await sseService.sendToUser(userId, 'job-status', {
      jobId: job.id,
      status: 'Failed',
      progress: 100,
      message: `Job failed: ${err.message}`,
      error: err.message,
    });

    throw err;
  }
};
