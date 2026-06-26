import mongoose from 'mongoose';

export type MemoryChunkType = 'resume' | 'interview' | 'learning' | 'career';

export interface IMemoryChunkMetadata {
  // Resume specific
  section?: 'summary' | 'skills' | 'education' | 'experience' | 'projects' | 'certifications';
  resumeId?: string;
  projectName?: string;
  companyName?: string;
  degree?: string;
  institution?: string;

  // Interview specific
  sessionId?: string;
  questionId?: string;
  category?: string;
  difficulty?: string;
  score?: number;
  type?: 'answer' | 'feedback' | 'mistake';

  // Learning specific
  topic?: string;
  status?: 'completed' | 'failed' | 'in_progress';
  trend?: 'improving' | 'declining' | 'stable';

  // Career specific
  role?: string;
  company?: string;
  experienceLevel?: string;
  goals?: string;

  [key: string]: any;
}

export interface IMemoryChunk {
  userId: mongoose.Types.ObjectId;
  chunkType: MemoryChunkType;
  source: string; // e.g. resumeId, sessionId, or 'learning_tracker', 'career_goals'
  text: string;
  embedding: number[];
  metadata: IMemoryChunkMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryContext {
  resumeContext: string;
  interviewContext: string;
  learningContext: string;
  careerContext: string;
}

export interface RetrieveMemoryOptions {
  limit?: number;
  minScore?: number;
  chunkType?: MemoryChunkType;
}

export interface MemorySearchResult {
  chunkId: string;
  chunkType: MemoryChunkType;
  text: string;
  score: number;
  metadata: IMemoryChunkMetadata;
  createdAt: Date;
}
