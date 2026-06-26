import { careerPilotAgent } from '../../src/agent/careerPilotAgent';
import { intentClassifier } from '../../src/agent/intentClassifier';
import { agentRepository } from '../../src/repositories/agent.repository';
import { retrievalService } from '../../src/services/retrieval.service';
import { toolRegistry } from '../../src/agent/toolRegistry';
import { openaiClient } from '../../src/config/openai.config';

// Mock the dependencies
jest.mock('../../src/agent/intentClassifier', () => ({
  intentClassifier: {
    classify: jest.fn(),
  },
}));

jest.mock('../../src/repositories/agent.repository', () => ({
  agentRepository: {
    createExecution: jest.fn(),
    updateExecution: jest.fn(),
    addToolCall: jest.fn(),
    createPlan: jest.fn(),
    updatePlanStatus: jest.fn(),
    updatePlanStep: jest.fn(),
    getExecutionById: jest.fn(),
    getExecutionsByUserId: jest.fn(),
    getPlanByExecutionId: jest.fn(),
    getOrCreateConversationContext: jest.fn(),
    updateConversationContext: jest.fn(),
  },
}));

jest.mock('../../src/services/retrieval.service', () => ({
  retrievalService: {
    retrieveMergedContext: jest.fn(),
    search: jest.fn(),
  },
}));

jest.mock('../../src/config/openai.config', () => ({
  openaiClient: {
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  },
}));

describe('CareerPilotAgent Orchestrator', () => {
  const userId = '60c72b2f9b1d8a001f8e4b2a';
  const sessionId = '60c72b2f9b1d8a001f8e4b2b';
  const executionId = '60c72b2f9b1d8a001f8e4b2c';
  const planId = '60c72b2f9b1d8a001f8e4b2d';

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mock returns
    (agentRepository.createExecution as jest.Mock).mockResolvedValue({
      _id: { toString: () => executionId },
    });
    (agentRepository.createPlan as jest.Mock).mockResolvedValue({
      _id: { toString: () => planId },
    });
    (agentRepository.updatePlanStatus as jest.Mock).mockResolvedValue({});
    (agentRepository.updatePlanStep as jest.Mock).mockResolvedValue({});
    (agentRepository.updateExecution as jest.Mock).mockResolvedValue({});
    (agentRepository.addToolCall as jest.Mock).mockResolvedValue({});

    (retrievalService.retrieveMergedContext as jest.Mock).mockResolvedValue({
      resumeContext: 'No relevant resume details found.',
      interviewContext: 'No relevant previous interview history found.',
      learningContext: 'No learning progress history found.',
      careerContext: 'No career goals or target company settings registered.',
    });
  });

  it('should successfully run chat, plan tools, query OpenAI, and log observability traces', async () => {
    // 1. Mock intent classification
    (intentClassifier.classify as jest.Mock).mockResolvedValue({
      intent: 'RESUME_ANALYSIS',
      confidence: 0.95,
      reasoning: 'User asked to analyze resume',
      extractedParameters: {
        role: 'Frontend Developer',
      },
    });

    // Mock resumeTool and analyticsTool executions
    const resumeTool = toolRegistry.get('resumeTool');
    const analyticsTool = toolRegistry.get('analyticsTool');

    if (resumeTool) {
      jest.spyOn(resumeTool, 'execute').mockResolvedValue({
        hasResume: true,
        fileName: 'resume.pdf',
        parsedData: { name: 'John Doe' },
      });
    }

    if (analyticsTool) {
      jest.spyOn(analyticsTool, 'execute').mockResolvedValue({
        readinessScore: { overall: 75, breakdown: {} },
      });
    }

    // 2. Mock OpenAI completion
    const mockAiResponse = {
      message: 'I have analyzed your resume. Your scores look good.',
      ui: [
        {
          component: 'readinessScore',
          data: { score: 75 },
        },
      ],
    };

    (openaiClient.chat.completions.create as jest.Mock).mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify(mockAiResponse),
          },
        },
      ],
      usage: {
        prompt_tokens: 100,
        completion_tokens: 50,
      },
    });

    // Execute agent orchestration loop
    const result = await careerPilotAgent.chat(userId, 'Analyze my resume', { sessionId });

    // Assertions
    expect(intentClassifier.classify).toHaveBeenCalledWith('Analyze my resume');
    expect(agentRepository.createExecution).toHaveBeenCalledWith({
      userId,
      sessionId,
      intent: 'RESUME_ANALYSIS',
      userMessage: 'Analyze my resume',
    });
    expect(agentRepository.createPlan).toHaveBeenCalled();
    expect(agentRepository.updatePlanStatus).toHaveBeenLastCalledWith(planId, 'success');
    expect(openaiClient.chat.completions.create).toHaveBeenCalled();
    expect(agentRepository.updateExecution).toHaveBeenCalledWith(
      executionId,
      expect.objectContaining({
        status: 'success',
      })
    );

    expect(result).toEqual(mockAiResponse);
  });

  it('should fallback gracefully if classification fails before execution trace starts', async () => {
    (intentClassifier.classify as jest.Mock).mockRejectedValue(new Error('Classification failed'));

    const result = await careerPilotAgent.chat(userId, 'Fail this please');

    expect(result.ui).toEqual([]);
    expect(result.message).toContain('apologize');
    expect(agentRepository.updateExecution).not.toHaveBeenCalled();
  });

  it('should fallback gracefully and update execution trace if error occurs after execution starts', async () => {
    (intentClassifier.classify as jest.Mock).mockResolvedValue({
      intent: 'RESUME_ANALYSIS',
      confidence: 0.9,
      reasoning: 'reasons',
      extractedParameters: {},
    });
    (agentRepository.createPlan as jest.Mock).mockRejectedValue(new Error('Pipeline failed'));

    const result = await careerPilotAgent.chat(userId, 'Fail after trace start');

    expect(result.ui).toEqual([]);
    expect(result.message).toContain('apologize');
    expect(agentRepository.updateExecution).toHaveBeenCalledWith(
      executionId,
      expect.objectContaining({
        status: 'failure',
        errorMessage: 'Pipeline failed',
      })
    );
  });
});
