import { z } from 'zod';
import { AgentTool, AgentToolContext, toolRegistry } from '../toolRegistry';
import { interviewService } from '../../services/interview.service';
import { interviewSessionRepository } from '../../repositories/interview.repository';

export const interviewTool: AgentTool = {
  name: 'interviewTool',
  description: "Manages mock interview operations: starting sessions, loading the next question, submitting answers for grading/feedback, and fetching details.",
  parameters: z.object({
    action: z.enum(['start', 'nextQuestion', 'submitAnswer', 'getStatus']),
    role: z.string().optional(),
    company: z.string().optional(),
    difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
    experienceLevel: z.enum(['Fresher', 'Junior', 'Mid', 'Senior']).optional(),
    interviewType: z.enum(['HR', 'Technical', 'Behavioral']).optional(),
    sessionId: z.string().optional(),
    questionId: z.string().optional(),
    answerText: z.string().optional(),
  }),
  async execute(args: any, context: AgentToolContext): Promise<any> {
    const { action } = args;

    if (action === 'start') {
      const role = args.role || 'Software Engineer';
      const company = args.company || 'Tech Company';
      const difficulty = args.difficulty || 'Medium';
      const experienceLevel = args.experienceLevel || 'Fresher';
      const interviewType = args.interviewType || 'Technical';

      return interviewService.startInterview(context.userId, {
        role,
        company,
        difficulty,
        experienceLevel,
        interviewType,
      });
    }

    // For other actions, we need a sessionId. If not provided, resolve to the user's latest active session
    let sessionId = args.sessionId;
    if (!sessionId) {
      const activeSession = await interviewSessionRepository.findActiveSession(context.userId);
      if (activeSession) {
        sessionId = activeSession._id.toString();
      }
    }

    if (action === 'nextQuestion') {
      if (!sessionId) {
        return { success: false, message: 'No active interview session found. Please start one first.' };
      }
      return interviewService.getNextQuestion(context.userId, sessionId);
    }

    if (action === 'submitAnswer') {
      if (!sessionId) {
        return { success: false, message: 'No active interview session found.' };
      }
      const { questionId, answerText } = args;
      if (!questionId || !answerText) {
        return { success: false, message: 'Missing questionId or answerText for submitting answer.' };
      }
      return interviewService.submitAnswer(context.userId, {
        sessionId,
        questionId,
        answerText,
      });
    }

    if (action === 'getStatus') {
      if (!sessionId) {
        // Fallback: look up latest session overall
        const latest = await interviewSessionRepository.findUserSessions(context.userId, { page: 1, limit: 1 });
        if (latest.items.length === 0) {
          return { success: false, message: 'No interview sessions found.' };
        }
        sessionId = latest.items[0]._id.toString();
      }
      return interviewService.getSessionDetails(context.userId, sessionId);
    }

    return { success: false, message: `Unsupported action: ${action}` };
  },
};

// Auto-register tool
toolRegistry.register(interviewTool);
