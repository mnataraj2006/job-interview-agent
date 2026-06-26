import { readinessScoreRepository } from '../repositories/readiness.repository';
import { IReadinessScoreDocument } from '../models/readinessScore.model';
import { QuestionCategory } from '../models/question.model';
import { logger } from '../utils/logger';

export class ReadinessScoreService {
  
  // Get existing profile or create a clean initialized profile
  async getOrCreateProfile(userId: string): Promise<IReadinessScoreDocument> {
    let profile = await readinessScoreRepository.findByUserId(userId);
    if (!profile) {
      logger.info(`Initializing readiness score profile for user ${userId}`);
      profile = await readinessScoreRepository.upsert(userId, {
        dsa: 0,
        oop: 0,
        dbms: 0,
        os: 0,
        cn: 0,
        hr: 0,
        overall: 0,
      }, {
        date: new Date(),
        score: 0,
      });
    }
    return profile;
  }

  // Update readiness score after a question is answered
  async updateReadinessAfterAnswer(
    userId: string,
    category: QuestionCategory,
    questionScore: number,
  ): Promise<IReadinessScoreDocument> {
    const profile = await this.getOrCreateProfile(userId);
    
    // Determine target field
    let field: 'dsa' | 'oop' | 'dbms' | 'os' | 'cn' | 'hr';
    switch (category) {
      case 'DSA':
        field = 'dsa';
        break;
      case 'OOP':
        field = 'oop';
        break;
      case 'DBMS':
        field = 'dbms';
        break;
      case 'OS':
        field = 'os';
        break;
      case 'CN':
        field = 'cn';
        break;
      case 'HR':
      case 'Behavioral':
      default:
        field = 'hr';
        break;
    }

    const currentCategoryScore = profile[field] || 0;
    
    // Exponentially Weighted Moving Average (EWMA)
    // alpha = 0.3 means 30% weight to current answer, 70% weight to historical performance
    const alpha = 0.3;
    const newCategoryScore = Math.round(
      currentCategoryScore === 0
        ? questionScore
        : alpha * questionScore + (1 - alpha) * currentCategoryScore
    );

    // Prepare updated score object
    const updatedScores: {
      dsa?: number;
      oop?: number;
      dbms?: number;
      os?: number;
      cn?: number;
      hr?: number;
      overall?: number;
    } = {
      [field]: newCategoryScore,
    };

    // Calculate new overall score (average of all active subjects, i.e., scores > 0)
    const activeScores: number[] = [];
    const subjects: Array<'dsa' | 'oop' | 'dbms' | 'os' | 'cn' | 'hr'> = ['dsa', 'oop', 'dbms', 'os', 'cn', 'hr'];
    
    for (const sub of subjects) {
      const scoreVal = sub === field ? newCategoryScore : profile[sub] || 0;
      if (scoreVal > 0) {
        activeScores.push(scoreVal);
      }
    }

    const overallScore = activeScores.length > 0
      ? Math.round(activeScores.reduce((a, b) => a + b, 0) / activeScores.length)
      : Math.round(newCategoryScore);

    updatedScores.overall = overallScore;

    logger.info(`Updating user ${userId} readiness: category=${category}, field=${field}, score=${newCategoryScore}, overall=${overallScore}`);

    return readinessScoreRepository.upsert(userId, updatedScores, {
      date: new Date(),
      score: overallScore,
    });
  }
}

export const readinessScoreService = new ReadinessScoreService();
