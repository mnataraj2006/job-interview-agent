import { resumeService } from '../../src/services/resume.service';
import { resumeRepository, resumeAnalysisRepository } from '../../src/repositories/resume.repository';
import { resumeParserService } from '../../src/services/resumeParser.service';
import { aiResumeAnalysisService } from '../../src/ai/resumeAnalysis.ai';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../../src/config/cloudinary.config';
import { AppError } from '../../src/types/errors.types';
import { IResumeDocument } from '../../src/models/resume.model';
import { IResumeAnalysisDocument } from '../../src/models/resumeAnalysis.model';

// ─── Mocks ─────────────────────────────────────────────────────────────────────
jest.mock('../../src/config/cloudinary.config', () => ({
  uploadBufferToCloudinary: jest.fn(),
  deleteFromCloudinary: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../src/repositories/resume.repository', () => ({
  resumeRepository: {
    create: jest.fn(),
    findById: jest.fn(),
    findByIdAndUser: jest.fn(),
    findByUserId: jest.fn(),
    updateStatus: jest.fn(),
    findWithCloudinaryId: jest.fn(),
    delete: jest.fn(),
  },
  resumeAnalysisRepository: {
    upsert: jest.fn(),
    findByResumeId: jest.fn(),
    existsByResumeId: jest.fn(),
    deleteByResumeId: jest.fn(),
  },
}));

jest.mock('../../src/services/resumeParser.service', () => ({
  resumeParserService: {
    parseResume: jest.fn(),
  },
}));

jest.mock('../../src/ai/resumeAnalysis.ai', () => ({
  aiResumeAnalysisService: {
    analyzeResume: jest.fn(),
  },
}));

jest.mock('../../src/services/memory.service', () => ({
  memoryService: {
    embedAndStoreResume: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('ResumeService', () => {
  const userId = 'user_123';
  const file = {
    originalname: 'resume.pdf',
    mimetype: 'application/pdf',
    buffer: Buffer.from('dummy file content'),
    size: 1024,
  } as Express.Multer.File;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadAndAnalyze()', () => {
    it('should upload, parse, analyze, and save resume and analysis', async () => {
      (uploadBufferToCloudinary as jest.Mock).mockResolvedValue({
        secure_url: 'https://cloudinary.com/resume.pdf',
        public_id: 'cloudinary_123',
      });

      const mockResume = {
        _id: { toString: () => 'resume_123' },
        userId,
        originalFileName: 'resume.pdf',
        fileUrl: 'https://cloudinary.com/resume.pdf',
        fileType: 'pdf',
        fileSizeBytes: 1024,
        status: 'uploaded',
        uploadedAt: new Date(),
      } as unknown as IResumeDocument;

      const mockParsedData = {
        name: 'John Doe',
        email: 'john@example.com',
        skills: ['TypeScript', 'Node.js'],
        education: [],
        experience: [],
        projects: [],
        certifications: [],
        rawText: 'John Doe john@example.com...',
      };

      const mockAIResult = {
        readinessScore: 85,
        scoreSummary: 'Strong technical profile.',
        strengths: [{ category: 'Backend', detail: 'Good Node.js experience' }],
        weaknesses: [],
        recommendations: [],
        targetRoles: ['Backend Engineer'],
        missingSkills: [],
      };

      const mockAnalysis = {
        _id: { toString: () => 'analysis_123' },
        resumeId: 'resume_123',
        parsedData: mockParsedData,
        aiAnalysis: mockAIResult,
        processingTimeMs: 150,
        createdAt: new Date(),
      } as unknown as IResumeAnalysisDocument;

      (resumeRepository.create as jest.Mock).mockResolvedValue(mockResume);
      (resumeParserService.parseResume as jest.Mock).mockResolvedValue(mockParsedData);
      (aiResumeAnalysisService.analyzeResume as jest.Mock).mockResolvedValue(mockAIResult);
      (resumeAnalysisRepository.upsert as jest.Mock).mockResolvedValue(mockAnalysis);
      (resumeRepository.updateStatus as jest.Mock).mockResolvedValue(mockResume);

      const result = await resumeService.uploadAndAnalyze(userId, file);

      expect(uploadBufferToCloudinary).toHaveBeenCalledTimes(1);
      expect(resumeRepository.create).toHaveBeenCalledTimes(1);
      expect(resumeParserService.parseResume).toHaveBeenCalledTimes(1);
      expect(aiResumeAnalysisService.analyzeResume).toHaveBeenCalledTimes(1);
      expect(resumeAnalysisRepository.upsert).toHaveBeenCalledTimes(1);
      expect(resumeRepository.updateStatus).toHaveBeenCalledWith('resume_123', 'analyzed');

      expect(result.resume.resumeId).toBe('resume_123');
      expect(result.analysis.analysisId).toBe('analysis_123');
    });

    it('should rollback Cloudinary upload if DB save fails', async () => {
      (uploadBufferToCloudinary as jest.Mock).mockResolvedValue({
        secure_url: 'https://cloudinary.com/resume.pdf',
        public_id: 'cloudinary_123',
      });
      (resumeRepository.create as jest.Mock).mockRejectedValue(new Error('DB connection lost'));

      await expect(resumeService.uploadAndAnalyze(userId, file)).rejects.toThrow(AppError);
      expect(deleteFromCloudinary).toHaveBeenCalledWith('cloudinary_123');
    });
  });

  describe('getResumeDetails()', () => {
    it('should retrieve resume details and analysis', async () => {
      const mockResume = {
        _id: { toString: () => 'resume_123' },
        originalFileName: 'resume.pdf',
      } as unknown as IResumeDocument;

      const mockAnalysis = {
        _id: { toString: () => 'analysis_123' },
        resumeId: 'resume_123',
        parsedData: {},
        aiAnalysis: {},
      } as unknown as IResumeAnalysisDocument;

      (resumeRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockResume);
      (resumeAnalysisRepository.findByResumeId as jest.Mock).mockResolvedValue(mockAnalysis);

      const result = await resumeService.getResumeDetails('resume_123', userId);

      expect(resumeRepository.findByIdAndUser).toHaveBeenCalledWith('resume_123', userId);
      expect(resumeAnalysisRepository.findByResumeId).toHaveBeenCalledWith('resume_123');
      expect(result.resume.resumeId).toBe('resume_123');
      expect(result.analysis?.analysisId).toBe('analysis_123');
    });

    it('should throw AppError if resume not found or does not belong to user', async () => {
      (resumeRepository.findByIdAndUser as jest.Mock).mockResolvedValue(null);

      await expect(resumeService.getResumeDetails('resume_123', userId)).rejects.toThrow(AppError);
    });
  });

  describe('deleteResume()', () => {
    it('should delete database entries and trigger non-blocking Cloudinary deletion', async () => {
      const mockResume = {
        _id: { toString: () => 'resume_123' },
        originalFileName: 'resume.pdf',
      } as unknown as IResumeDocument;

      const mockFullDoc = {
        cloudinaryPublicId: 'cloudinary_123',
      };

      (resumeRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockResume);
      (resumeRepository.findWithCloudinaryId as jest.Mock).mockResolvedValue(mockFullDoc);
      (resumeRepository.delete as jest.Mock).mockResolvedValue(true);
      (resumeAnalysisRepository.deleteByResumeId as jest.Mock).mockResolvedValue(undefined);
      (deleteFromCloudinary as jest.Mock).mockResolvedValue(undefined);

      await resumeService.deleteResume('resume_123', userId);

      expect(resumeRepository.delete).toHaveBeenCalledWith('resume_123');
      expect(resumeAnalysisRepository.deleteByResumeId).toHaveBeenCalledWith('resume_123');
      expect(deleteFromCloudinary).toHaveBeenCalledWith('cloudinary_123');
    });
  });
});
