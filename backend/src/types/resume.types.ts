// ─── Resume File Types ─────────────────────────────────────────────────────────
export type ResumeFileType = 'pdf' | 'docx';

// ─── Parsed Education ──────────────────────────────────────────────────────────
export interface ParsedEducation {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  gpa?: string;
}

// ─── Parsed Experience ─────────────────────────────────────────────────────────
export interface ParsedExperience {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string[];
  technologies: string[];
}

// ─── Parsed Project ────────────────────────────────────────────────────────────
export interface ParsedProject {
  name: string;
  description: string;
  technologies: string[];
  githubUrl: string | null;
  liveUrl: string | null;
}

// ─── Parsed Certification ─────────────────────────────────────────────────────
export interface ParsedCertification {
  name: string;
  issuer: string;
  year: string;
}

// ─── Parsed Resume Data ────────────────────────────────────────────────────────
export interface ParsedResumeData {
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
  rawText: string;
}

// ─── AI Analysis Result ────────────────────────────────────────────────────────
export interface AIStrength {
  category: string;
  detail: string;
}

export interface AIWeakness {
  category: string;
  detail: string;
  impact: string;
}

export interface AIRecommendation {
  type: 'skill' | 'project' | 'certification' | 'improvement';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
}

export interface AIAnalysisResult {
  readinessScore: number;           // 0-100
  scoreSummary: string;             // One-line explanation of score
  strengths: AIStrength[];
  weaknesses: AIWeakness[];
  recommendations: AIRecommendation[];
  targetRoles: string[];            // Best-fit job titles based on resume
  missingSkills: string[];          // Top skills missing for target roles
}

// ─── Skill Categories ──────────────────────────────────────────────────────────
export type SkillCategory =
  | 'language'
  | 'web_frontend'
  | 'web_backend'
  | 'database'
  | 'cloud'
  | 'devops'
  | 'testing'
  | 'mobile'
  | 'other';

export interface CategorizedSkill {
  name: string;
  category: SkillCategory;
}
