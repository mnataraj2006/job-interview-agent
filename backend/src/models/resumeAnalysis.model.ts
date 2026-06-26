import mongoose, { Document, Schema, Model } from 'mongoose';
import {
  ParsedEducation,
  ParsedExperience,
  ParsedProject,
  ParsedCertification,
  AIStrength,
  AIWeakness,
  AIRecommendation,
} from '../types/resume.types';

// ─── Interface ─────────────────────────────────────────────────────────────────
export interface IResumeAnalysis {
  userId: mongoose.Types.ObjectId;
  resumeId: mongoose.Types.ObjectId;

  parsedData: {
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
  };

  aiAnalysis: {
    readinessScore: number;
    scoreSummary: string;
    strengths: AIStrength[];
    weaknesses: AIWeakness[];
    recommendations: AIRecommendation[];
    targetRoles: string[];
    missingSkills: string[];
    analysisVersion: string;
    model: string;
  };

  processingTimeMs: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IResumeAnalysisDocument extends IResumeAnalysis, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Sub-Schemas ───────────────────────────────────────────────────────────────
const EducationSchema = new Schema({
  institution: { type: String, default: '' },
  degree: { type: String, default: '' },
  fieldOfStudy: { type: String, default: '' },
  startYear: { type: String, default: '' },
  endYear: { type: String, default: '' },
  gpa: { type: String },
}, { _id: false });

const ExperienceSchema = new Schema({
  company: { type: String, default: '' },
  role: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  description: { type: [String], default: [] },
  technologies: { type: [String], default: [] },
}, { _id: false });

const ProjectSchema = new Schema({
  name: { type: String, default: '' },
  description: { type: String, default: '' },
  technologies: { type: [String], default: [] },
  githubUrl: { type: String, default: null },
  liveUrl: { type: String, default: null },
}, { _id: false });

const CertificationSchema = new Schema({
  name: { type: String, default: '' },
  issuer: { type: String, default: '' },
  year: { type: String, default: '' },
}, { _id: false });

const StrengthSchema = new Schema({
  category: { type: String, required: true },
  detail: { type: String, required: true },
}, { _id: false });

const WeaknessSchema = new Schema({
  category: { type: String, required: true },
  detail: { type: String, required: true },
  impact: { type: String, required: true },
}, { _id: false });

const RecommendationSchema = new Schema({
  type: {
    type: String,
    enum: ['skill', 'project', 'certification', 'improvement'],
    required: true,
  },
  title: { type: String, required: true },
  description: { type: String, required: true },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true,
  },
}, { _id: false });

// ─── Main Schema ───────────────────────────────────────────────────────────────
const ResumeAnalysisSchema = new Schema<IResumeAnalysisDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    resumeId: {
      type: Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true,
    },

    parsedData: {
      name: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      location: { type: String, default: '' },
      linkedinUrl: { type: String, default: null },
      githubUrl: { type: String, default: null },
      skills: { type: [String], default: [] },
      education: { type: [EducationSchema], default: [] },
      experience: { type: [ExperienceSchema], default: [] },
      projects: { type: [ProjectSchema], default: [] },
      certifications: { type: [CertificationSchema], default: [] },
    },

    aiAnalysis: {
      readinessScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
        index: true, // For analytics queries
      },
      scoreSummary: { type: String, default: '' },
      strengths: { type: [StrengthSchema], default: [] },
      weaknesses: { type: [WeaknessSchema], default: [] },
      recommendations: { type: [RecommendationSchema], default: [] },
      targetRoles: { type: [String], default: [] },
      missingSkills: { type: [String], default: [] },
      analysisVersion: { type: String, default: '1.0' },
      model: { type: String, default: 'gpt-4o' },
    },

    processingTimeMs: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret['id'] = (ret['_id'] as mongoose.Types.ObjectId).toString();
        delete ret['_id'];
        return ret;
      },
    },
  },
);

// ─── Compound Indexes ──────────────────────────────────────────────────────────
ResumeAnalysisSchema.index({ userId: 1, createdAt: -1 });
ResumeAnalysisSchema.index({ resumeId: 1 }, { unique: true }); // One analysis per resume

export const ResumeAnalysisModel: Model<IResumeAnalysisDocument> =
  mongoose.model<IResumeAnalysisDocument>('ResumeAnalysis', ResumeAnalysisSchema);
