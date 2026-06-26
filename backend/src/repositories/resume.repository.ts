import mongoose from 'mongoose';
import { ResumeModel, IResumeDocument, ResumeStatus } from '../models/resume.model';
import { ResumeAnalysisModel, IResumeAnalysisDocument } from '../models/resumeAnalysis.model';
import { ParsedResumeData, AIAnalysisResult } from '../types/resume.types';

// ─── Resume Repository ─────────────────────────────────────────────────────────
export class ResumeRepository {

  // ── Create Resume Record ─────────────────────────────────────────────────────
  async create(data: {
    userId: string;
    originalFileName: string;
    fileUrl: string;
    cloudinaryPublicId: string;
    fileType: 'pdf' | 'docx';
    fileSizeBytes: number;
  }): Promise<IResumeDocument> {
    const resume = new ResumeModel({
      userId: new mongoose.Types.ObjectId(data.userId),
      originalFileName: data.originalFileName,
      fileUrl: data.fileUrl,
      cloudinaryPublicId: data.cloudinaryPublicId,
      fileType: data.fileType,
      fileSizeBytes: data.fileSizeBytes,
      status: 'uploaded',
      version: 1,
      uploadedAt: new Date(),
    });
    return resume.save();
  }

  // ── Find Resume By ID ────────────────────────────────────────────────────────
  async findById(resumeId: string): Promise<IResumeDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(resumeId)) return null;
    return ResumeModel.findById(resumeId).exec();
  }

  // ── Find Resume By ID and User ────────────────────────────────────────────────
  async findByIdAndUser(resumeId: string, userId: string): Promise<IResumeDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(resumeId)) return null;
    return ResumeModel.findOne({
      _id: resumeId,
      userId: new mongoose.Types.ObjectId(userId),
    }).exec();
  }

  // ── Find All Resumes for User ─────────────────────────────────────────────────
  async findByUserId(
    userId: string,
    options: { page?: number; limit?: number; status?: ResumeStatus } = {},
  ): Promise<{ items: IResumeDocument[]; total: number }> {
    const { page = 1, limit = 10, status } = options;
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {
      userId: new mongoose.Types.ObjectId(userId),
    };
    if (status) query['status'] = status;

    const [items, total] = await Promise.all([
      ResumeModel.find(query)
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      ResumeModel.countDocuments(query).exec(),
    ]);

    return { items, total };
  }

  // ── Update Resume Status ──────────────────────────────────────────────────────
  async updateStatus(
    resumeId: string,
    status: ResumeStatus,
    errorMessage?: string,
  ): Promise<IResumeDocument | null> {
    const update: Record<string, unknown> = { status };
    if (errorMessage) update['errorMessage'] = errorMessage;
    if (status !== 'failed') update['errorMessage'] = null; // Clear error on success

    return ResumeModel.findByIdAndUpdate(
      resumeId,
      { $set: update },
      { new: true },
    ).exec();
  }

  // ── Find With Cloudinary Public ID (for deletion) ────────────────────────────
  async findWithCloudinaryId(resumeId: string): Promise<(IResumeDocument & { cloudinaryPublicId: string }) | null> {
    return ResumeModel.findById(resumeId).select('+cloudinaryPublicId').exec() as Promise<(IResumeDocument & { cloudinaryPublicId: string }) | null>;
  }

  // ── Delete Resume ─────────────────────────────────────────────────────────────
  async delete(resumeId: string): Promise<boolean> {
    const result = await ResumeModel.findByIdAndDelete(resumeId).exec();
    return result !== null;
  }

  // ── Get Latest Resume for User ────────────────────────────────────────────────
  async findLatestByUserId(userId: string): Promise<IResumeDocument | null> {
    return ResumeModel.findOne({ userId: new mongoose.Types.ObjectId(userId) })
      .sort({ uploadedAt: -1 })
      .exec();
  }
}

// ─── Resume Analysis Repository ────────────────────────────────────────────────
export class ResumeAnalysisRepository {

  // ── Create or Replace Analysis ────────────────────────────────────────────────
  async upsert(data: {
    userId: string;
    resumeId: string;
    parsedData: Omit<ParsedResumeData, 'rawText'>;
    aiAnalysis: AIAnalysisResult;
    processingTimeMs: number;
    model: string;
  }): Promise<IResumeAnalysisDocument> {
    const analysis = await ResumeAnalysisModel.findOneAndUpdate(
      { resumeId: new mongoose.Types.ObjectId(data.resumeId) },
      {
        $set: {
          userId: new mongoose.Types.ObjectId(data.userId),
          resumeId: new mongoose.Types.ObjectId(data.resumeId),
          parsedData: data.parsedData,
          'aiAnalysis.readinessScore': data.aiAnalysis.readinessScore,
          'aiAnalysis.scoreSummary': data.aiAnalysis.scoreSummary,
          'aiAnalysis.strengths': data.aiAnalysis.strengths,
          'aiAnalysis.weaknesses': data.aiAnalysis.weaknesses,
          'aiAnalysis.recommendations': data.aiAnalysis.recommendations,
          'aiAnalysis.targetRoles': data.aiAnalysis.targetRoles,
          'aiAnalysis.missingSkills': data.aiAnalysis.missingSkills,
          'aiAnalysis.model': data.model,
          'aiAnalysis.analysisVersion': '1.0',
          processingTimeMs: data.processingTimeMs,
        },
      },
      { new: true, upsert: true, runValidators: true },
    );

    if (!analysis) {
      throw new Error('Failed to upsert resume analysis');
    }

    return analysis;
  }

  // ── Find By Resume ID ─────────────────────────────────────────────────────────
  async findByResumeId(resumeId: string): Promise<IResumeAnalysisDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(resumeId)) return null;
    return ResumeAnalysisModel.findOne({
      resumeId: new mongoose.Types.ObjectId(resumeId),
    }).exec();
  }

  // ── Find By User ID ───────────────────────────────────────────────────────────
  async findLatestByUserId(userId: string): Promise<IResumeAnalysisDocument | null> {
    return ResumeAnalysisModel.findOne({ userId: new mongoose.Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  // ── Check if Analysis Exists ──────────────────────────────────────────────────
  async existsByResumeId(resumeId: string): Promise<boolean> {
    const count = await ResumeAnalysisModel.countDocuments({
      resumeId: new mongoose.Types.ObjectId(resumeId),
    });
    return count > 0;
  }

  // ── Delete Analysis ────────────────────────────────────────────────────────────
  async deleteByResumeId(resumeId: string): Promise<void> {
    await ResumeAnalysisModel.findOneAndDelete({
      resumeId: new mongoose.Types.ObjectId(resumeId),
    });
  }
}

// ─── Singleton Instances ───────────────────────────────────────────────────────
export const resumeRepository = new ResumeRepository();
export const resumeAnalysisRepository = new ResumeAnalysisRepository();
