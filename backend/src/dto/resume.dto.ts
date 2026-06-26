import {
  ParsedEducation,
  ParsedExperience,
  ParsedProject,
  ParsedCertification,
  AIStrength,
  AIWeakness,
  AIRecommendation,
} from '../types/resume.types';
import { ResumeFileType } from '../types/resume.types';
import { ResumeStatus } from '../models/resume.model';

// ─── Upload Response DTO ───────────────────────────────────────────────────────
export interface ResumeUploadResponseDto {
  resumeId: string;
  originalFileName: string;
  fileType: ResumeFileType;
  fileSizeBytes: number;
  fileUrl: string;
  status: ResumeStatus;
  uploadedAt: Date;
}

// ─── Resume List Item DTO ──────────────────────────────────────────────────────
export interface ResumeListItemDto {
  id: string;
  originalFileName: string;
  fileType: ResumeFileType;
  fileSizeBytes: number;
  fileUrl: string;
  status: ResumeStatus;
  hasAnalysis: boolean;
  uploadedAt: Date;
}

// ─── Parsed Data DTO ──────────────────────────────────────────────────────────
export interface ParsedDataDto {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string | null;
  githubUrl: string | null;
  skills: string[];
  education: ParsedEducation[];
  experience: ParsedExperience[];
  projects: ParsedProject[];
  certifications: ParsedCertification[];
}

// ─── AI Analysis DTO ──────────────────────────────────────────────────────────
export interface AIAnalysisDto {
  readinessScore: number;
  scoreSummary: string;
  strengths: AIStrength[];
  weaknesses: AIWeakness[];
  recommendations: AIRecommendation[];
  targetRoles: string[];
  missingSkills: string[];
}

// ─── Full Analysis Response DTO ────────────────────────────────────────────────
export interface ResumeAnalysisResponseDto {
  analysisId: string;
  resumeId: string;
  parsedData: ParsedDataDto;
  aiAnalysis: AIAnalysisDto;
  processingTimeMs: number;
  createdAt: Date;
}

// ─── Resume Details DTO ────────────────────────────────────────────────────────
export interface ResumeDetailsDto {
  resume: ResumeUploadResponseDto;
  analysis: ResumeAnalysisResponseDto | null;
}

// ─── Delete Response DTO ──────────────────────────────────────────────────────
export interface ResumeDeleteResponseDto {
  resumeId: string;
  deletedAt: Date;
}
