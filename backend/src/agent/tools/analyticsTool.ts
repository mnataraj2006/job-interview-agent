import { z } from 'zod';
import { AgentTool, AgentToolContext, toolRegistry } from '../toolRegistry';
import { readinessScoreService } from '../../services/readiness.service';
import { interviewService } from '../../services/interview.service';

export const analyticsTool: AgentTool = {
  name: 'analyticsTool',
  description: "Retrieves user's readiness scores across subjects (DSA, OOP, DBMS, OS, CN, HR), overall mock interview analytics, average score, weak/strong topics, and score progression trends.",
  parameters: z.object({}),
  async execute(_args: any, context: AgentToolContext): Promise<any> {
    const [readinessProfile, interviewAnalytics] = await Promise.all([
      readinessScoreService.getOrCreateProfile(context.userId),
      interviewService.getUserAnalytics(context.userId),
    ]);

    return {
      readinessScore: {
        overall: readinessProfile.overall,
        breakdown: {
          dsa: readinessProfile.dsa,
          oop: readinessProfile.oop,
          dbms: readinessProfile.dbms,
          os: readinessProfile.os,
          cn: readinessProfile.cn,
          hr: readinessProfile.hr,
        },
        updatedAt: readinessProfile.updatedAt,
      },
      interviewStats: {
        totalInterviews: interviewAnalytics.totalInterviews,
        averageScore: interviewAnalytics.averageScore,
        weakAreas: interviewAnalytics.weakAreas,
        strongAreas: interviewAnalytics.strongAreas,
        improvementTrend: interviewAnalytics.improvementTrend,
      },
    };
  },
};

// Auto-register tool
toolRegistry.register(analyticsTool);
