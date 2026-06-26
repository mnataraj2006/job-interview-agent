import { readinessScoreService } from '../../src/services/readiness.service';
import { readinessScoreRepository } from '../../src/repositories/readiness.repository';
import { IReadinessScoreDocument } from '../../src/models/readinessScore.model';

// ─── Mocks ─────────────────────────────────────────────────────────────────────
jest.mock('../../src/repositories/readiness.repository', () => ({
  readinessScoreRepository: {
    findByUserId: jest.fn(),
    upsert: jest.fn(),
  },
}));

describe('ReadinessScoreService', () => {
  const userId = 'user_123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getOrCreateProfile()', () => {
    it('should return existing profile if it exists', async () => {
      const mockProfile = {
        userId,
        dsa: 80,
        overall: 80,
      } as unknown as IReadinessScoreDocument;

      (readinessScoreRepository.findByUserId as jest.Mock).mockResolvedValue(mockProfile);

      const result = await readinessScoreService.getOrCreateProfile(userId);

      expect(readinessScoreRepository.findByUserId).toHaveBeenCalledWith(userId);
      expect(readinessScoreRepository.upsert).not.toHaveBeenCalled();
      expect(result).toBe(mockProfile);
    });

    it('should initialize and return a new profile if none exists', async () => {
      (readinessScoreRepository.findByUserId as jest.Mock).mockResolvedValue(null);
      
      const mockNewProfile = {
        userId,
        dsa: 0,
        oop: 0,
        dbms: 0,
        os: 0,
        cn: 0,
        hr: 0,
        overall: 0,
        history: [{ date: new Date(), score: 0 }],
      } as unknown as IReadinessScoreDocument;

      (readinessScoreRepository.upsert as jest.Mock).mockResolvedValue(mockNewProfile);

      const result = await readinessScoreService.getOrCreateProfile(userId);

      expect(readinessScoreRepository.findByUserId).toHaveBeenCalledWith(userId);
      expect(readinessScoreRepository.upsert).toHaveBeenCalledWith(
        userId,
        { dsa: 0, oop: 0, dbms: 0, os: 0, cn: 0, hr: 0, overall: 0 },
        expect.objectContaining({ score: 0 }),
      );
      expect(result).toBe(mockNewProfile);
    });
  });

  describe('updateReadinessAfterAnswer()', () => {
    it('should calculate new category score using EWMA and recalculate overall score', async () => {
      // Existing profile has dsa: 50, overall: 50
      const mockProfile = {
        userId,
        dsa: 50,
        oop: 0,
        dbms: 0,
        os: 0,
        cn: 0,
        hr: 0,
        overall: 50,
      } as unknown as IReadinessScoreDocument;

      // We spy on getOrCreateProfile to return our mock profile
      jest.spyOn(readinessScoreService, 'getOrCreateProfile').mockResolvedValue(mockProfile);

      (readinessScoreRepository.upsert as jest.Mock).mockResolvedValue({
        ...mockProfile,
        dsa: 65, // 0.3 * 100 + 0.7 * 50 = 30 + 35 = 65
        overall: 65,
      });

      // Question score is 100 on a DSA question
      await readinessScoreService.updateReadinessAfterAnswer(userId, 'DSA', 100);

      // EWMA checks: 0.3 * 100 + 0.7 * 50 = 65
      expect(readinessScoreRepository.upsert).toHaveBeenCalledWith(
        userId,
        { dsa: 65, overall: 65 },
        expect.objectContaining({ score: 65 }),
      );
    });
  });
});
