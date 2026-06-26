import { agentController } from '../../src/controllers/agent.controller';
import { careerPilotAgent } from '../../src/agent/careerPilotAgent';
import { toolRegistry } from '../../src/agent/toolRegistry';
import { agentRepository } from '../../src/repositories/agent.repository';
import { intentClassifier } from '../../src/agent/intentClassifier';
import { Request, Response } from 'express';
import { ValidationError, AppError } from '../../src/types/errors.types';

// Mock dependencies
jest.mock('../../src/agent/careerPilotAgent', () => ({
  careerPilotAgent: {
    chat: jest.fn(),
  },
}));

jest.mock('../../src/agent/intentClassifier', () => ({
  intentClassifier: {
    classify: jest.fn(),
  },
}));

jest.mock('../../src/repositories/agent.repository', () => ({
  agentRepository: {
    getOrCreateConversationContext: jest.fn(),
    getExecutionById: jest.fn(),
    getPlanByExecutionId: jest.fn(),
    getExecutionsByUserId: jest.fn(),
  },
}));

describe('AgentController', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let nextFn: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    mockReq = {
      body: {},
      query: {},
      params: {},
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    nextFn = jest.fn();
  });

  describe('chat()', () => {
    it('should throw ValidationError if request body is invalid', async () => {
      mockReq.body = { message: '' }; // fails validation

      await agentController.chat(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(ValidationError));
    });

    it('should execute chat and send success response', async () => {
      mockReq.body = {
        message: 'Hello, this is a test',
        sessionId: '60c72b2f9b1d8a001f8e4b2b',
      };
      (mockReq as any).user = { userId: '60c72b2f9b1d8a001f8e4b2a' };

      const mockResponse = { message: 'Agent reply', ui: [] };
      (careerPilotAgent.chat as jest.Mock).mockResolvedValue(mockResponse);

      await agentController.chat(mockReq as Request, mockRes as Response, nextFn);

      expect(careerPilotAgent.chat).toHaveBeenCalledWith(
        '60c72b2f9b1d8a001f8e4b2a',
        'Hello, this is a test',
        expect.objectContaining({ sessionId: '60c72b2f9b1d8a001f8e4b2b' })
      );
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: mockResponse,
        })
      );
    });
  });

  describe('plan()', () => {
    it('should throw ValidationError if body is invalid', async () => {
      mockReq.body = { message: '' };

      await agentController.plan(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(ValidationError));
    });

    it('should generate plan and return successfully', async () => {
      mockReq.body = { message: 'Formulate plan' };
      (intentClassifier.classify as jest.Mock).mockResolvedValue({
        intent: 'RESUME_ANALYSIS',
        confidence: 0.9,
        reasoning: 'reasons',
        extractedParameters: {},
      });

      // Stub private method using cast
      const mockAgent = (careerPilotAgent as any);
      mockAgent.compilePlanSteps = jest.fn().mockReturnValue([{ orderIndex: 0, toolName: 'resumeTool', goal: 'Retrieve resume' }]);

      await agentController.plan(mockReq as Request, mockRes as Response, nextFn);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            intent: 'RESUME_ANALYSIS',
          }),
        })
      );
    });
  });

  describe('execute()', () => {
    it('should throw ValidationError if body validation fails', async () => {
      mockReq.body = { toolName: '' };

      await agentController.execute(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(ValidationError));
    });

    it('should throw AppError if tool is not found', async () => {
      mockReq.body = { toolName: 'nonExistentTool' };
      (mockReq as any).user = { userId: 'user1' };

      await agentController.execute(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should execute tool successfully', async () => {
      mockReq.body = { toolName: 'resumeTool', args: { dummy: 123 } };
      (mockReq as any).user = { userId: 'user1' };

      const mockTool = {
        name: 'resumeTool',
        description: 'desc',
        parameters: {} as any,
        execute: jest.fn().mockResolvedValue({ status: 'done' }),
      };

      jest.spyOn(toolRegistry, 'get').mockReturnValue(mockTool);

      await agentController.execute(mockReq as Request, mockRes as Response, nextFn);

      expect(mockTool.execute).toHaveBeenCalledWith(
        { dummy: 123 },
        expect.objectContaining({ userId: 'user1' })
      );
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: { status: 'done' },
        })
      );
    });
  });

  describe('getHistory()', () => {
    it('should throw AppError if sessionId is missing', async () => {
      mockReq.query = {};
      (mockReq as any).user = { userId: 'user1' };

      await agentController.getHistory(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should fetch conversation context history successfully', async () => {
      mockReq.query = { sessionId: '60c72b2f9b1d8a001f8e4b2b' };
      (mockReq as any).user = { userId: 'user1' };

      const mockContext = { summary: 'mocked context summary' };
      (agentRepository.getOrCreateConversationContext as jest.Mock).mockResolvedValue(mockContext);

      await agentController.getHistory(mockReq as Request, mockRes as Response, nextFn);

      expect(agentRepository.getOrCreateConversationContext).toHaveBeenCalledWith(
        'user1',
        '60c72b2f9b1d8a001f8e4b2b'
      );
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: mockContext,
        })
      );
    });
  });

  describe('getExecution()', () => {
    it('should throw AppError if execution trace is not found', async () => {
      mockReq.params = { id: '60c72b2f9b1d8a001f8e4b2c' };
      (mockReq as any).user = { userId: 'user1' };
      (agentRepository.getExecutionById as jest.Mock).mockResolvedValue(null);

      await agentController.getExecution(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should throw AppError if user does not own execution trace', async () => {
      mockReq.params = { id: '60c72b2f9b1d8a001f8e4b2c' };
      (mockReq as any).user = { userId: 'user1' };
      (agentRepository.getExecutionById as jest.Mock).mockResolvedValue({
        userId: 'different_user_id',
      });

      await agentController.getExecution(mockReq as Request, mockRes as Response, nextFn);

      expect(nextFn).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should retrieve execution trace and plan successfully', async () => {
      mockReq.params = { id: '60c72b2f9b1d8a001f8e4b2c' };
      (mockReq as any).user = { userId: 'user1' };

      const mockExecution = { userId: 'user1', intent: 'GENERAL_CHAT' };
      const mockPlan = { steps: [] };

      (agentRepository.getExecutionById as jest.Mock).mockResolvedValue(mockExecution);
      (agentRepository.getPlanByExecutionId as jest.Mock).mockResolvedValue(mockPlan);

      await agentController.getExecution(mockReq as Request, mockRes as Response, nextFn);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: {
            execution: mockExecution,
            plan: mockPlan,
          },
        })
      );
    });
  });

  describe('listExecutions()', () => {
    it('should list execution traces successfully', async () => {
      (mockReq as any).user = { userId: 'user1' };
      mockReq.query = { page: '1', limit: '5' };

      const mockResult = { items: [], total: 0 };
      (agentRepository.getExecutionsByUserId as jest.Mock).mockResolvedValue(mockResult);

      await agentController.listExecutions(mockReq as Request, mockRes as Response, nextFn);

      expect(agentRepository.getExecutionsByUserId).toHaveBeenCalledWith('user1', { page: 1, limit: 5 });
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });
});
