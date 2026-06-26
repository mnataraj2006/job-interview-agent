import { agentRepository } from '../repositories/agent.repository';
import { IToolCall } from '../models/agent.model';
import { logger } from '../utils/logger';

export class AgentObservability {
  /**
   * Starts a new agent execution trace in the database.
   */
  async startExecution(params: {
    userId: string;
    sessionId?: string;
    intent: string;
    userMessage: string;
  }): Promise<string> {
    logger.info(`Observability: Starting agent execution trace for user ${params.userId} with intent ${params.intent}`);
    const execution = await agentRepository.createExecution({
      userId: params.userId,
      sessionId: params.sessionId,
      intent: params.intent,
      userMessage: params.userMessage,
    });
    return execution._id.toString();
  }

  /**
   * Records a tool execution trace inside an active agent execution.
   */
  async recordToolCall(
    executionId: string,
    toolCall: {
      toolName: string;
      input: any;
      output: any;
      latencyMs: number;
      status: 'success' | 'failure';
      errorMessage?: string;
    }
  ): Promise<void> {
    logger.info(`Observability: Recording tool call '${toolCall.toolName}' for execution ${executionId} (${toolCall.latencyMs}ms, status: ${toolCall.status})`);
    
    const formattedToolCall: IToolCall = {
      toolName: toolCall.toolName,
      input: toolCall.input,
      output: toolCall.output,
      latencyMs: toolCall.latencyMs,
      status: toolCall.status,
      errorMessage: toolCall.errorMessage,
      executedAt: new Date(),
    };

    await agentRepository.addToolCall(executionId, formattedToolCall).catch(err => {
      logger.error(`Observability: Failed to append tool call trace to database for execution ${executionId}:`, err);
    });
  }

  /**
   * Completes an agent execution trace, saving final latency, token count, and final status.
   */
  async endExecution(
    executionId: string,
    params: {
      status: 'success' | 'failure';
      overallLatencyMs: number;
      totalTokens: number;
      errorMessage?: string;
    }
  ): Promise<void> {
    logger.info(`Observability: Ending agent execution trace ${executionId} | status: ${params.status} | latency: ${params.overallLatencyMs}ms | tokens: ${params.totalTokens}`);
    
    await agentRepository.updateExecution(executionId, {
      status: params.status,
      overallLatencyMs: params.overallLatencyMs,
      totalTokens: params.totalTokens,
      errorMessage: params.errorMessage,
    }).catch(err => {
      logger.error(`Observability: Failed to update final execution details for trace ${executionId}:`, err);
    });
  }
}

export const agentObservability = new AgentObservability();
