import { Request as ExpressRequest, Response as ExpressResponse, NextFunction as ExpressNextFunction } from 'express';
import { careerPilotAgent } from '../agent/careerPilotAgent';
import { toolRegistry } from '../agent/toolRegistry';
import { agentRepository } from '../repositories/agent.repository';
import { intentClassifier } from '../agent/intentClassifier';
import { agentChatSchema, agentPlanSchema, agentExecuteSchema } from '../validators/agent.validator';
import { ValidationError, AppError } from '../types/errors.types';
import { AuthenticatedRequest } from '../types/global.types';
import { sendSuccess } from '../utils/response.util';

export const agentController = {
  /**
   * Run the full CareerPilot AI agent RAG loop: classify intent, run plan, execute tools, synthesise message + UI.
   */
  async chat(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction
  ): Promise<void> {
    try {
      const validation = agentChatSchema.safeParse(req.body);
      if (!validation.success) {
        const fieldErrors: Record<string, string[]> = {};
        for (const [key, errs] of Object.entries(validation.error.flatten().fieldErrors)) {
          fieldErrors[key] = errs ?? [];
        }
        throw new ValidationError('Invalid request', fieldErrors);
      }

      const { message, sessionId, history } = validation.data;
      const { userId } = (req as AuthenticatedRequest).user;

      const response = await careerPilotAgent.chat(userId, message, {
        sessionId,
        history,
      });

      sendSuccess(res, 'Agent response generated successfully', response);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Formulate and return the tool execution plan for a user prompt without executing it.
   */
  async plan(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction
  ): Promise<void> {
    try {
      const validation = agentPlanSchema.safeParse(req.body);
      if (!validation.success) {
        const fieldErrors: Record<string, string[]> = {};
        for (const [key, errs] of Object.entries(validation.error.flatten().fieldErrors)) {
          fieldErrors[key] = errs ?? [];
        }
        throw new ValidationError('Invalid request', fieldErrors);
      }

      const { message } = validation.data;
      const classification = await intentClassifier.classify(message);

      // Cast to public-facing structure
      const mockAgent = (careerPilotAgent as any);
      const planSteps = mockAgent.compilePlanSteps(classification.intent, classification.extractedParameters);

      sendSuccess(res, 'Execution plan generated successfully', {
        intent: classification.intent,
        confidence: classification.confidence,
        reasoning: classification.reasoning,
        extractedParameters: classification.extractedParameters,
        planSteps,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Run a specific tool directly by name.
   */
  async execute(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction
  ): Promise<void> {
    try {
      const validation = agentExecuteSchema.safeParse(req.body);
      if (!validation.success) {
        const fieldErrors: Record<string, string[]> = {};
        for (const [key, errs] of Object.entries(validation.error.flatten().fieldErrors)) {
          fieldErrors[key] = errs ?? [];
        }
        throw new ValidationError('Invalid request', fieldErrors);
      }

      const { toolName, args, sessionId } = validation.data;
      const { userId } = (req as AuthenticatedRequest).user;

      const tool = toolRegistry.get(toolName);
      if (!tool) {
        throw new AppError(`Tool '${toolName}' not found in registry`, 404, 'TOOL_NOT_FOUND');
      }

      const result = await tool.execute(args || {}, { userId, sessionId });
      sendSuccess(res, `Tool ${toolName} executed successfully`, result);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Fetch conversation context variables / history.
   */
  async getHistory(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction
  ): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const sessionId = req.query.sessionId as string;

      if (!sessionId) {
        throw new AppError('sessionId query parameter is required', 400, 'SESSION_ID_REQUIRED');
      }

      const context = await agentRepository.getOrCreateConversationContext(userId, sessionId);
      sendSuccess(res, 'Conversation context retrieved successfully', context);
    } catch (error) {
      next(error);
    }
  },

  /**
   * Fetch a single observability execution trace log by ID.
   */
  async getExecution(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { userId } = (req as AuthenticatedRequest).user;

      const execution = await agentRepository.getExecutionById(id);
      if (!execution) {
        throw new AppError('Execution log not found', 404, 'EXECUTION_NOT_FOUND');
      }

      // Check ownership
      if (execution.userId.toString() !== userId) {
        throw new AppError('Access denied', 403, 'ACCESS_DENIED');
      }

      // Fetch corresponding plan if any
      const plan = await agentRepository.getPlanByExecutionId(id);

      sendSuccess(res, 'Execution trace retrieved successfully', {
        execution,
        plan,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * List user's execution traces for dashboard/telemetry.
   */
  async listExecutions(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction
  ): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await agentRepository.getExecutionsByUserId(userId, { page, limit });
      sendSuccess(res, 'Execution traces listed successfully', {
        items: result.items,
        total: result.total,
        page,
        limit,
      });
    } catch (error) {
      next(error);
    }
  },
};
