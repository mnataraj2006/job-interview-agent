import { openaiClient } from '../config/openai.config';
import { config } from '../config/env.config';
import { logger } from '../utils/logger';
import { intentClassifier, AgentIntent, ExtractedParameters } from './intentClassifier';
import { toolRegistry } from './toolRegistry';
import { resultAggregator } from './aggregator';
import { agentObservability } from './observability';
import { agentRepository } from '../repositories/agent.repository';
import { retrievalService } from '../services/retrieval.service';
import { promptBuilderService } from '../services/promptBuilder.service';
import { aiResponseSchema, AiResponse } from '../schemas/aiResponse.schema';

// Import tool files to trigger registry registration side-effects
import './tools/resumeTool';
import './tools/interviewTool';
import './tools/roadmapTool';
import './tools/analyticsTool';
import './tools/memoryTool';
import './tools/uiTool';

export interface AgentChatOptions {
  sessionId?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export class CareerPilotAgent {
  /**
   * Main agent execution entry point.
   * Runs classification, planning, tool execution, aggregation, RAG synthesis, and logs telemetry.
   */
  async chat(
    userId: string,
    userMessage: string,
    options: AgentChatOptions = {}
  ): Promise<AiResponse> {
    const startTime = Date.now();
    const sessionId = options.sessionId;
    const history = options.history || [];

    let executionId: string | undefined;
    let errorMessage: string | undefined;
    const toolResults: Array<{ toolName: string; result: any }> = [];

    try {
      // 1. Classify Intent
      const classification = await intentClassifier.classify(userMessage);
      const intent = classification.intent;
      const params = classification.extractedParameters;

      // 2. Start Observability execution trace
      executionId = await agentObservability.startExecution({
        userId,
        sessionId,
        intent,
        userMessage,
      });

      // 3. Compile Plan steps based on intent and arguments
      const planSteps = this.compilePlanSteps(intent, params);

      // Create the Plan in database
      const planDoc = await agentRepository.createPlan({
        executionId,
        userId,
        steps: planSteps,
      });

      const planId = planDoc._id.toString();
      await agentRepository.updatePlanStatus(planId, 'in_progress');

      // 4. Execute Plan Steps
      for (const step of planSteps) {
        const toolName = step.toolName;
        const tool = toolRegistry.get(toolName);

        if (!tool) {
          logger.warn(`Agent Executor: Tool ${toolName} not found in registry. Skipping.`);
          await agentRepository.updatePlanStep(planId, step.orderIndex, {
            status: 'failure',
            error: `Tool ${toolName} not found in registry.`,
          });
          continue;
        }

        // Set step to in_progress in DB
        await agentRepository.updatePlanStep(planId, step.orderIndex, { status: 'in_progress' });

        const toolStartTime = Date.now();
        let toolStatus: 'success' | 'failure' = 'success';
        let toolResult: any = null;
        let toolError: string | undefined;

        try {
          // Construct tool arguments based on parameters and classifier extractions
          const toolArgs = this.mapParamsToToolArgs(toolName, params, userMessage);
          
          logger.info(`Agent Executor: Running tool ${toolName} for step ${step.orderIndex}`);
          toolResult = await tool.execute(toolArgs, { userId, sessionId });

          // Update step with success
          await agentRepository.updatePlanStep(planId, step.orderIndex, {
            status: 'success',
            result: toolResult,
          });
        } catch (err) {
          toolStatus = 'failure';
          toolError = err instanceof Error ? err.message : String(err);
          logger.error(`Agent Executor: Tool ${toolName} failed:`, err);

          await agentRepository.updatePlanStep(planId, step.orderIndex, {
            status: 'failure',
            error: toolError,
          });
        } finally {
          const toolLatency = Date.now() - toolStartTime;

          // Record tool call trace in database
          await agentObservability.recordToolCall(executionId, {
            toolName,
            input: this.mapParamsToToolArgs(toolName, params, userMessage),
            output: toolResult,
            latencyMs: toolLatency,
            status: toolStatus,
            errorMessage: toolError,
          });

          if (toolStatus === 'success') {
            toolResults.push({ toolName, result: toolResult });
          }
        }
      }

      await agentRepository.updatePlanStatus(planId, 'success');

      // 5. Aggregate Results
      const aggregatedContext = resultAggregator.aggregate(toolResults);
      const aggregatedStr = resultAggregator.formatToPromptString(aggregatedContext);

      // 6. Retrieve long-term memories using RAG Retrieval Service
      const memoryContext = await retrievalService.retrieveMergedContext(userId, userMessage);

      // 7. Construct token-budgeted prompt
      const baseSystemPrompt = this.getBaseAgentSystemPrompt();
      let systemPrompt = promptBuilderService.buildSystemPrompt({
        basePrompt: baseSystemPrompt,
        memoryContext,
        tokenBudget: 8000,
      });

      // Append tool execution context
      if (aggregatedStr) {
        systemPrompt += `\n\n# REAL-TIME TOOL EXECUTION RESULTS\n`;
        systemPrompt += `Below are results returned from active database and system queries for this query. Use this data directly to satisfy the user request.\n\n`;
        systemPrompt += aggregatedStr;
      }

      // 8. Generate completion response from GPT-4o
      const recentHistory = history.slice(-16);
      const contextMessages = [
        ...recentHistory,
        { role: 'user' as const, content: userMessage },
      ];

      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.4,
        max_tokens: config.OPENAI_MAX_TOKENS,
        messages: [
          { role: 'system', content: systemPrompt },
          ...contextMessages,
        ],
      });

      const rawContent = completion.choices[0]?.message?.content ?? '{}';
      const promptTokens = completion.usage?.prompt_tokens || 0;
      const completionTokens = completion.usage?.completion_tokens || 0;
      const totalTokens = promptTokens + completionTokens;

      // 9. Validate final JSON matches client schema
      const finalResponse = this.parseAndValidateAgentResponse(rawContent);

      const overallLatency = Date.now() - startTime;
      await agentObservability.endExecution(executionId, {
        status: 'success',
        overallLatencyMs: overallLatency,
        totalTokens,
      });

      return finalResponse;

    } catch (err) {
      errorMessage = err instanceof Error ? err.message : String(err);
      logger.error('CareerPilotAgent orchestrator failed:', err);

      const overallLatency = Date.now() - startTime;
      if (executionId) {
        await agentObservability.endExecution(executionId, {
          status: 'failure',
          overallLatencyMs: overallLatency,
          totalTokens: 0,
          errorMessage,
        });
      }

      return {
        message: "I apologize, but I encountered an error while orchestrating your request. Please try again.",
        ui: [],
      };
    }
  }

  /**
   * Helper to compile sequential plan steps based on classified intent and parameters.
   */
  private compilePlanSteps(
    intent: AgentIntent,
    _params: ExtractedParameters
  ): Array<{ orderIndex: number; toolName: string; goal: string }> {
    const steps: Array<{ toolName: string; goal: string }> = [];

    switch (intent) {
      case 'RESUME_ANALYSIS':
        steps.push({ toolName: 'resumeTool', goal: 'Retrieve current resume text parsing and analysis findings.' });
        steps.push({ toolName: 'analyticsTool', goal: 'Fetch readiness score context and category levels.' });
        break;

      case 'ROADMAP_GENERATION':
        steps.push({ toolName: 'analyticsTool', goal: 'Retrieve current readiness scoring levels and weak areas.' });
        steps.push({ toolName: 'roadmapTool', goal: 'Generate target job prep roadmap with tailored topics.' });
        break;

      case 'INTERVIEW_PREPARATION':
      case 'MOCK_INTERVIEW':
        steps.push({ toolName: 'interviewTool', goal: 'Start or fetch details of user active mock interview session.' });
        steps.push({ toolName: 'analyticsTool', goal: 'Check historical progression rates.' });
        break;

      case 'READINESS_ANALYSIS':
        steps.push({ toolName: 'analyticsTool', goal: 'Analyze overall preparedness scores and stats.' });
        break;

      case 'COMPANY_PREPARATION':
        steps.push({ toolName: 'resumeTool', goal: 'Retrieve skill details from resume.' });
        steps.push({ toolName: 'analyticsTool', goal: 'Fetch readiness metrics.' });
        steps.push({ toolName: 'roadmapTool', goal: 'Construct preparation calendar for target company.' });
        break;

      case 'SKILL_GAP_ANALYSIS':
        steps.push({ toolName: 'resumeTool', goal: 'Inspect profile skills list.' });
        steps.push({ toolName: 'analyticsTool', goal: 'Review current scores vs company targets.' });
        break;

      case 'MEMORY_QUERY':
        steps.push({ toolName: 'memoryTool', goal: 'Vector search memory database for historical user interactions.' });
        break;

      case 'CAREER_GUIDANCE':
        steps.push({ toolName: 'resumeTool', goal: 'Examine candidate experience level and projects.' });
        steps.push({ toolName: 'analyticsTool', goal: 'Evaluate current subject readiness.' });
        break;

      case 'GENERAL_CHAT':
      default:
        // For general chats, we don't strictly require tools, but fetching analytics provides personalization
        steps.push({ toolName: 'analyticsTool', goal: 'Optionally pull readiness status for personalized conversation.' });
        break;
    }

    return steps.map((s, index) => ({
      orderIndex: index,
      toolName: s.toolName,
      goal: s.goal,
    }));
  }

  /**
   * Helper to map extracted parameters to specific tool arguments.
   */
  private mapParamsToToolArgs(toolName: string, params: ExtractedParameters, userMessage: string): any {
    switch (toolName) {
      case 'roadmapTool':
        return {
          role: params.role,
          company: params.company,
          timelineWeeks: 4, // Default, can be refined
          weakTopics: params.topics || [],
          experienceLevel: params.experienceLevel,
        };
      case 'interviewTool':
        return {
          action: this.determineInterviewAction(userMessage),
          role: params.role,
          company: params.company,
          difficulty: params.difficulty,
          experienceLevel: params.experienceLevel,
          interviewType: params.category === 'HR' ? 'HR' : 'Technical',
          // Handled dynamically in tool execution if empty
          answerText: this.extractAnswerText(userMessage),
        };
      case 'memoryTool':
        return {
          query: params.query || userMessage,
          limit: 5,
        };
      default:
        return {};
    }
  }

  private determineInterviewAction(message: string): 'start' | 'nextQuestion' | 'submitAnswer' | 'getStatus' {
    const lowercase = message.toLowerCase();
    if (lowercase.includes('start') || lowercase.includes('begin') || lowercase.includes('mock interview')) {
      return 'start';
    }
    if (lowercase.includes('next') || lowercase.includes('skip') || lowercase.includes('question')) {
      return 'nextQuestion';
    }
    if (lowercase.includes('answer') || lowercase.includes('submit') || lowercase.includes('my answer is')) {
      return 'submitAnswer';
    }
    // Default action to get status or continue active question
    return 'getStatus';
  }

  private extractAnswerText(message: string): string | undefined {
    // Basic extraction if user starts message with answer markers
    const prefixes = ['my answer is:', 'answer:', 'my response:', 'here is my answer:'];
    const lowercase = message.toLowerCase();
    for (const prefix of prefixes) {
      if (lowercase.startsWith(prefix)) {
        return message.substring(prefix.length).trim();
      }
    }
    return message; // fallback: treat full message as answer text if submitting
  }

  private getBaseAgentSystemPrompt(): string {
    return `You are CareerPilot AI — a Staff-level Agent Orchestrator and expert career coach.
You help candidates in India prepare for tech and non-tech interviews by analyzing resumes, generating roadmaps, conducting mock interviews, and tracking readiness.

## RESPONSE FORMAT (MANDATORY JSON)
You MUST always respond with valid JSON. Your entire response must be a single JSON object with this exact structure:
{
  "message": "Your conversational reply here (1-4 sentences, friendly and helpful)",
  "ui": [
    {
      "component": "componentName",
      "data": { ... }
    }
  ]
}

## ALLOWED UI COMPONENTS
- readinessScore      → score (0-100), breakdown (dsa, oop, dbms, os, cn, hr), message
- topicChecklist      → topics array (id, label, completed, priority, estimatedHours)
- feedbackCard        → score (0-100), strengths (array), weaknesses (array), improvements (array), modelAnswer (optional)
- interviewQuestionCard → question, category, difficulty, sessionId, questionId
- interviewSummary    → overallScore, totalQuestions, role, company, strengthsSummary, weaknessesSummary, recommendations
- skillGapCard        → role, company, gaps array (skill, currentLevel, requiredLevel, priority), summary
- roadmapCard         → title, company, role, totalWeeks, weeks array (week, title, topics, resources, completed)
- memoryInsightCard   → title, message
- learningTrendCard   → title, trends array (topic, score, trend)
- improvementCard     → title, message, tips (array)
- weakTopicCard       → title, topics (array)

Always align your response and UI cards to the user query and tool execution results provided.`;
  }

  private parseAndValidateAgentResponse(rawJson: string): AiResponse {
    try {
      const parsed = JSON.parse(rawJson);
      const result = aiResponseSchema.safeParse(parsed);
      if (!result.success) {
        logger.warn('Agent response failed schema validation, compiling fallback.', { errors: result.error.flatten() });
        const rawObj = parsed as Record<string, unknown>;
        return {
          message: typeof rawObj.message === 'string' ? rawObj.message : "I've processed your request. Let me know if you need anything else.",
          ui: [],
        };
      }
      return result.data;
    } catch {
      logger.warn('Agent response failed to parse as valid JSON.');
      return {
        message: "I apologize, but I encountered an error formatting my response. How else can I assist you?",
        ui: [],
      };
    }
  }
}

export const careerPilotAgent = new CareerPilotAgent();
