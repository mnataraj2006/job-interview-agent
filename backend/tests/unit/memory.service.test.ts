import { chunkingService } from '../../src/services/chunking.service';
import { embeddingService } from '../../src/services/embedding.service';
import { promptBuilderService } from '../../src/services/promptBuilder.service';
import { memoryService } from '../../src/services/memory.service';
import { memoryRepository } from '../../src/repositories/memory.repository';
import { cacheService } from '../../src/utils/cache';
import { openaiClient } from '../../src/config/openai.config';

// ─── Mocks ─────────────────────────────────────────────────────────────────────
jest.mock('../../src/config/openai.config', () => ({
  openaiClient: {
    embeddings: {
      create: jest.fn(),
    },
  },
}));

jest.mock('../../src/utils/cache', () => ({
  cacheService: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  },
}));

jest.mock('../../src/models/memoryChunk.model', () => ({
  MemoryChunkModel: {
    insertMany: jest.fn(),
    deleteMany: jest.fn(),
    deleteOne: jest.fn(),
    countDocuments: jest.fn(),
    find: jest.fn(),
  },
}));

jest.mock('../../src/repositories/memory.repository', () => ({
  memoryRepository: {
    createChunks: jest.fn(),
    deleteByUserAndSource: jest.fn(),
    deleteByIdAndUser: jest.fn(),
    clearAllUserData: jest.fn(),
    getUserSummaryStats: jest.fn(),
    vectorSearch: jest.fn(),
  },
}));

describe('AI Memory & RAG Core Services', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── Chunking Service Tests ──────────────────────────────────────────────────
  describe('ChunkingService', () => {
    it('should chunk parsed resume data into distinct semantic sections', () => {
      const mockParsedResume = {
        name: 'Jane Smith',
        location: 'Mumbai, IN',
        skills: ['Python', 'SQL'],
        experience: [
          {
            company: 'Tech Corp',
            role: 'Dev',
            startDate: '2020',
            endDate: '2022',
            description: ['Fixed bugs', 'Wrote APIs'],
            technologies: ['Django'],
          },
        ],
        projects: [
          {
            name: 'App X',
            description: 'A mobile app',
            technologies: ['Flutter'],
          },
        ],
        education: [
          {
            institution: 'IIT',
            degree: 'B.Tech',
            fieldOfStudy: 'CS',
            startYear: '2016',
            endYear: '2020',
            gpa: '9.0',
          },
        ],
        certifications: [{ name: 'AWS Certified', issuer: 'Amazon', year: '2021' }],
      };

      const resumeChunks = chunkingService.chunkResume(mockParsedResume, 'resume_123');

      expect(resumeChunks.length).toBeGreaterThanOrEqual(5);

      // Verify profile chunk
      const profile = resumeChunks.find((c) => c.metadata.section === 'summary');
      expect(profile?.text).toContain('Jane Smith');
      expect(profile?.text).toContain('Mumbai, IN');

      // Verify experience chunk
      const exp = resumeChunks.find((c) => c.metadata.section === 'experience');
      expect(exp?.text).toContain('Tech Corp');
      expect(exp?.text).toContain('Django');

      // Verify projects chunk
      const proj = resumeChunks.find((c) => c.metadata.section === 'projects');
      expect(proj?.text).toContain('App X');
      expect(proj?.text).toContain('Flutter');
    });

    it('should chunk raw text into sliding window parts', () => {
      const text = 'This is a long sentence that is used to test the sliding window text chunker capability. It should divide this block up.';
      const pieces = chunkingService.chunkText(text, 50, 10);
      expect(pieces.length).toBeGreaterThan(1);
    });
  });

  // ─── Embedding Service Tests ─────────────────────────────────────────────────
  describe('EmbeddingService', () => {
    it('should retrieve embedding from cache if it exists', async () => {
      const mockVector = new Array(3072).fill(0.2);
      (cacheService.get as jest.Mock).mockResolvedValue(mockVector);

      const result = await embeddingService.generateEmbedding('some text');
      expect(result).toBe(mockVector);
      expect(openaiClient.embeddings.create).not.toHaveBeenCalled();
    });

    it('should call OpenAI API if embedding is not in cache', async () => {
      const mockVector = new Array(3072).fill(0.5);
      (cacheService.get as jest.Mock).mockResolvedValue(null);
      (openaiClient.embeddings.create as jest.Mock).mockResolvedValue({
        data: [{ embedding: mockVector }],
      });

      const result = await embeddingService.generateEmbedding('some text');
      expect(result).toEqual(mockVector);
      expect(openaiClient.embeddings.create).toHaveBeenCalledTimes(1);
      expect(cacheService.set).toHaveBeenCalled();
    });
  });

  // ─── Prompt Builder Tests ────────────────────────────────────────────────────
  describe('PromptBuilderService', () => {
    it('should build system prompt with memory contexts up to token budget', () => {
      const mockBase = 'You are a mock coach.';
      const mockMemory = {
        resumeContext: 'Resume info: React Expert.',
        interviewContext: 'Interview feedback: OS score 40.',
        learningContext: 'Learning info: OS Failed.',
        careerContext: 'Target Company: Amazon.',
      };

      const compiledPrompt = promptBuilderService.buildSystemPrompt({
        basePrompt: mockBase,
        memoryContext: mockMemory,
        tokenBudget: 100, // Very small token budget
      });

      // Prompt builder prioritizes Career and Learning, so those should fit,
      // and it should skip Resume context if budget is too small
      expect(compiledPrompt).toContain('Target Company: Amazon');
      expect(compiledPrompt).toContain('Learning info: OS Failed');
    });
  });

  // ─── Memory Service Tests ────────────────────────────────────────────────────
  describe('MemoryService', () => {
    const userId = '507f1f77bcf86cd799439011';

    it('should chunk and store resume data in memory repository', async () => {
      (memoryRepository.deleteByUserAndSource as jest.Mock).mockResolvedValue(1);
      (memoryRepository.createChunks as jest.Mock).mockResolvedValue([]);

      const mockParsedResume = {
        name: 'Jane Smith',
        skills: ['Node.js'],
      };

      jest.spyOn(embeddingService, 'generateEmbeddingsBatch').mockResolvedValue([
        new Array(3072).fill(0.1),
        new Array(3072).fill(0.2),
      ]);

      await memoryService.embedAndStoreResume(userId, 'resume_123', mockParsedResume);

      expect(memoryRepository.deleteByUserAndSource).toHaveBeenCalledWith(userId, 'resume_123');
      expect(memoryRepository.createChunks).toHaveBeenCalled();
    });

    it('should store interview answer and feedback metrics in vector memory', async () => {
      (memoryRepository.createChunks as jest.Mock).mockResolvedValue([]);
      jest.spyOn(embeddingService, 'generateEmbeddingsBatch').mockResolvedValue([
        new Array(3072).fill(0.1),
        new Array(3072).fill(0.2),
        new Array(3072).fill(0.3),
      ]);

      await memoryService.storeInterviewMemory({
        userId,
        sessionId: 'session_1',
        questionId: 'q_1',
        questionText: 'What is OOP?',
        category: 'OOP',
        difficulty: 'Easy',
        answerText: 'Object Oriented Programming',
        score: 80,
        strengths: ['Clear terminology'],
        weaknesses: [],
        improvements: [],
      });

      expect(memoryRepository.createChunks).toHaveBeenCalled();
    });
  });
});
