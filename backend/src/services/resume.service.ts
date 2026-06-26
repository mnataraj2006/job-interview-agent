import { uploadBufferToCloudinary, deleteFromCloudinary } from '../config/cloudinary.config';
import { getFileType } from '../config/multer.config';
import { resumeRepository, resumeAnalysisRepository } from '../repositories/resume.repository';
import { resumeParserService } from './resumeParser.service';
import { aiResumeAnalysisService } from '../ai/resumeAnalysis.ai';
import {
  ResumeUploadResponseDto,
  ResumeAnalysisResponseDto,
  ResumeListItemDto,
  ResumeDetailsDto,
} from '../dto/resume.dto';
import { IResumeDocument } from '../models/resume.model';
import { IResumeAnalysisDocument } from '../models/resumeAnalysis.model';
import { AppError } from '../types/errors.types';
import { ResumeErrorCode } from '../types/resume-errors.types';
import { logger } from '../utils/logger';

// ─── Resume Service ────────────────────────────────────────────────────────────
export class ResumeService {

  // ── UPLOAD + FULL PIPELINE ─────────────────────────────────────────────────────
  /**
   * Orchestrates the complete resume processing pipeline:
   * Upload → Store → Parse → AI Analyze → Save → Return
   */
  async uploadAndAnalyze(
    userId: string,
    file: Express.Multer.File,
  ): Promise<{ resume: ResumeUploadResponseDto; analysis: ResumeAnalysisResponseDto }> {
    const startTime = Date.now();
    const fileType = getFileType(file.mimetype);

    logger.info(`Starting resume pipeline: user=${userId}, file=${file.originalname}, type=${fileType}`);

    // ── Step 1: Upload to Cloudinary ─────────────────────────────────────────────
    let cloudinaryResult;
    try {
      cloudinaryResult = await uploadBufferToCloudinary(file.buffer, {
        folder: `careerpilot/resumes/${userId}`,
        resourceType: 'raw',
        tags: ['resume', userId, fileType],
      });
    } catch (error) {
      throw new AppError(
        'Failed to upload file to storage. Please try again.',
        500,
        ResumeErrorCode.UPLOAD_FAILED,
      );
    }

    // ── Step 2: Save Resume Metadata to MongoDB ────────────────────────────────────
    let resumeDoc: IResumeDocument;
    try {
      resumeDoc = await resumeRepository.create({
        userId,
        originalFileName: file.originalname,
        fileUrl: cloudinaryResult.secure_url,
        cloudinaryPublicId: cloudinaryResult.public_id,
        fileType,
        fileSizeBytes: file.size,
      });
    } catch (error) {
      // Rollback: Delete from Cloudinary if DB save fails
      await deleteFromCloudinary(cloudinaryResult.public_id).catch(() => {});
      throw new AppError(
        'Failed to save resume metadata.',
        500,
        ResumeErrorCode.UPLOAD_FAILED,
      );
    }

    const resumeId = resumeDoc._id.toString();

    // ── Step 3: Parse Document ────────────────────────────────────────────────────
    await resumeRepository.updateStatus(resumeId, 'parsing');
    let parsedData;
    try {
      parsedData = await resumeParserService.parseResume(file.buffer, fileType);
      await resumeRepository.updateStatus(resumeId, 'parsed');
    } catch (error) {
      await resumeRepository.updateStatus(resumeId, 'failed', 'Document parsing failed');
      logger.error(`Resume parsing failed for ${resumeId}:`, error);
      throw new AppError(
        'Failed to parse resume document. Please ensure the file is not corrupted.',
        422,
        ResumeErrorCode.PARSE_FAILED,
      );
    }

    // ── Step 4: AI Analysis ───────────────────────────────────────────────────────
    await resumeRepository.updateStatus(resumeId, 'analyzing');
    let aiResult;
    try {
      aiResult = await aiResumeAnalysisService.analyzeResume(parsedData);
    } catch (error) {
      await resumeRepository.updateStatus(resumeId, 'failed', 'AI analysis failed');
      logger.error(`AI analysis failed for ${resumeId}:`, error);
      throw new AppError(
        'AI analysis failed. Your resume was saved. Try again using the analyze endpoint.',
        500,
        ResumeErrorCode.AI_ANALYSIS_FAILED,
      );
    }

    // ── Step 5: Save Analysis ──────────────────────────────────────────────────────
    const processingTimeMs = Date.now() - startTime;
    let analysisDoc: IResumeAnalysisDocument;
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { rawText: _raw, ...parsedDataWithoutRaw } = parsedData;
      analysisDoc = await resumeAnalysisRepository.upsert({
        userId,
        resumeId,
        parsedData: parsedDataWithoutRaw,
        aiAnalysis: aiResult,
        processingTimeMs,
        model: process.env.OPENAI_MODEL ?? 'gpt-4o',
      });

      await resumeRepository.updateStatus(resumeId, 'analyzed');

      // Index resume in vector memory (non-blocking background task)
      const { memoryService } = await import('./memory.service');
      memoryService.embedAndStoreResume(userId, resumeId, parsedDataWithoutRaw).catch((err) => {
        logger.error(`Failed to store resume vector memory for user ${userId}:`, err);
      });
    } catch (error) {
      await resumeRepository.updateStatus(resumeId, 'failed', 'Failed to save analysis');
      throw new AppError('Failed to save analysis results.', 500, ResumeErrorCode.AI_ANALYSIS_FAILED);
    }

    logger.info(`Resume pipeline complete: ${resumeId} | score=${aiResult.readinessScore} | time=${processingTimeMs}ms`);

    return {
      resume: this.toResumeDto(resumeDoc),
      analysis: this.toAnalysisDto(analysisDoc),
    };
  }

  // ── RE-ANALYZE EXISTING RESUME ────────────────────────────────────────────────
  async reAnalyze(
    resumeId: string,
    userId: string,
    fileBuffer?: Buffer,
  ): Promise<ResumeAnalysisResponseDto> {
    const startTime = Date.now();

    const resumeDoc = await resumeRepository.findByIdAndUser(resumeId, userId);
    if (!resumeDoc) {
      throw new AppError('Resume not found', 404, ResumeErrorCode.RESUME_NOT_FOUND);
    }

    // For re-analysis we need the file buffer. If not provided, we can't re-parse.
    // In production, you'd download from Cloudinary. Here we require fresh upload.
    if (!fileBuffer) {
      throw new AppError(
        'File buffer required for re-analysis. Please use the upload endpoint.',
        400,
        ResumeErrorCode.PARSE_FAILED,
      );
    }

    await resumeRepository.updateStatus(resumeId, 'analyzing');

    const parsedData = await resumeParserService.parseResume(fileBuffer, resumeDoc.fileType);
    const aiResult = await aiResumeAnalysisService.analyzeResume(parsedData);

    const processingTimeMs = Date.now() - startTime;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { rawText: _raw, ...parsedDataWithoutRaw } = parsedData;
    const analysisDoc = await resumeAnalysisRepository.upsert({
      userId,
      resumeId,
      parsedData: parsedDataWithoutRaw,
      aiAnalysis: aiResult,
      processingTimeMs,
      model: process.env.OPENAI_MODEL ?? 'gpt-4o',
    });

    await resumeRepository.updateStatus(resumeId, 'analyzed');

    // Index resume in vector memory (non-blocking background task)
    const { memoryService } = await import('./memory.service');
    memoryService.embedAndStoreResume(userId, resumeId, parsedDataWithoutRaw).catch((err) => {
      logger.error(`Failed to store resume vector memory on re-analysis for user ${userId}:`, err);
    });

    return this.toAnalysisDto(analysisDoc);
  }

  // ── GET RESUME WITH ANALYSIS ───────────────────────────────────────────────────
  async getResumeDetails(resumeId: string, userId: string): Promise<ResumeDetailsDto> {
    const resumeDoc = await resumeRepository.findByIdAndUser(resumeId, userId);
    if (!resumeDoc) {
      throw new AppError('Resume not found', 404, ResumeErrorCode.RESUME_NOT_FOUND);
    }

    const analysisDoc = await resumeAnalysisRepository.findByResumeId(resumeId);

    return {
      resume: this.toResumeDto(resumeDoc),
      analysis: analysisDoc ? this.toAnalysisDto(analysisDoc) : null,
    };
  }

  // ── GET ANALYSIS ONLY ──────────────────────────────────────────────────────────
  async getAnalysis(resumeId: string, userId: string): Promise<ResumeAnalysisResponseDto> {
    // Verify ownership
    const resumeDoc = await resumeRepository.findByIdAndUser(resumeId, userId);
    if (!resumeDoc) {
      throw new AppError('Resume not found', 404, ResumeErrorCode.RESUME_NOT_FOUND);
    }

    const analysisDoc = await resumeAnalysisRepository.findByResumeId(resumeId);
    if (!analysisDoc) {
      throw new AppError(
        'Analysis not found. Please run analysis first.',
        404,
        ResumeErrorCode.ANALYSIS_NOT_FOUND,
      );
    }

    return this.toAnalysisDto(analysisDoc);
  }

  // ── LIST USER RESUMES ──────────────────────────────────────────────────────────
  async listUserResumes(
    userId: string,
    options: { page?: number; limit?: number } = {},
  ): Promise<{ items: ResumeListItemDto[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 10 } = options;
    const { items, total } = await resumeRepository.findByUserId(userId, { page, limit });

    // Batch check which resumes have analyses
    const analysisChecks = await Promise.all(
      items.map(r => resumeAnalysisRepository.existsByResumeId(r._id.toString())),
    );

    const dtoItems: ResumeListItemDto[] = items.map((doc, i) => ({
      id: doc._id.toString(),
      originalFileName: doc.originalFileName,
      fileType: doc.fileType,
      fileSizeBytes: doc.fileSizeBytes,
      fileUrl: doc.fileUrl,
      status: doc.status,
      hasAnalysis: analysisChecks[i],
      uploadedAt: doc.uploadedAt,
    }));

    return { items: dtoItems, total, page, limit };
  }

  // ── DELETE RESUME ──────────────────────────────────────────────────────────────
  async deleteResume(resumeId: string, userId: string): Promise<void> {
    const resumeDoc = await resumeRepository.findByIdAndUser(resumeId, userId);
    if (!resumeDoc) {
      throw new AppError('Resume not found', 404, ResumeErrorCode.RESUME_NOT_FOUND);
    }

    // Get cloudinary ID before deleting (it's excluded from normal queries)
    const fullDoc = await resumeRepository.findWithCloudinaryId(resumeId);
    const cloudinaryPublicId = fullDoc?.cloudinaryPublicId;

    // Delete in parallel: DB record + analysis
    await Promise.all([
      resumeRepository.delete(resumeId),
      resumeAnalysisRepository.deleteByResumeId(resumeId),
    ]);

    // Delete from Cloudinary (non-blocking — don't fail if this errors)
    if (cloudinaryPublicId) {
      deleteFromCloudinary(cloudinaryPublicId).catch(err =>
        logger.warn(`Failed to delete Cloudinary file ${cloudinaryPublicId}:`, err),
      );
    }

    logger.info(`Resume deleted: ${resumeId} by user ${userId}`);
  }

  // ── DTO Mappers ────────────────────────────────────────────────────────────────
  private toResumeDto(doc: IResumeDocument): ResumeUploadResponseDto {
    return {
      resumeId: doc._id.toString(),
      originalFileName: doc.originalFileName,
      fileType: doc.fileType,
      fileSizeBytes: doc.fileSizeBytes,
      fileUrl: doc.fileUrl,
      status: doc.status,
      uploadedAt: doc.uploadedAt,
    };
  }

  private toAnalysisDto(doc: IResumeAnalysisDocument): ResumeAnalysisResponseDto {
    return {
      analysisId: doc._id.toString(),
      resumeId: doc.resumeId.toString(),
      parsedData: {
        name: doc.parsedData.name,
        email: doc.parsedData.email,
        phone: doc.parsedData.phone,
        location: doc.parsedData.location,
        linkedinUrl: doc.parsedData.linkedinUrl,
        githubUrl: doc.parsedData.githubUrl,
        skills: doc.parsedData.skills,
        education: doc.parsedData.education,
        experience: doc.parsedData.experience,
        projects: doc.parsedData.projects,
        certifications: doc.parsedData.certifications,
      },
      aiAnalysis: {
        readinessScore: doc.aiAnalysis.readinessScore,
        scoreSummary: doc.aiAnalysis.scoreSummary,
        strengths: doc.aiAnalysis.strengths,
        weaknesses: doc.aiAnalysis.weaknesses,
        recommendations: doc.aiAnalysis.recommendations,
        targetRoles: doc.aiAnalysis.targetRoles,
        missingSkills: doc.aiAnalysis.missingSkills,
      },
      processingTimeMs: doc.processingTimeMs,
      createdAt: doc.createdAt,
    };
  }
}

export const resumeService = new ResumeService();
