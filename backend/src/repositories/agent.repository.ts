import mongoose from 'mongoose';
import {
  AgentExecutionModel,
  AgentPlanModel,
  ConversationContextModel,
  IAgentExecutionDocument,
  IAgentPlanDocument,
  IConversationContextDocument,
  IToolCall,
} from '../models/agent.model';

export class AgentRepository {
  // ── Create Agent Execution ───────────────────────────────────────────────────
  async createExecution(data: {
    userId: string;
    sessionId?: string;
    intent: string;
    userMessage: string;
  }): Promise<IAgentExecutionDocument> {
    const execution = new AgentExecutionModel({
      userId: new mongoose.Types.ObjectId(data.userId),
      sessionId: data.sessionId ? new mongoose.Types.ObjectId(data.sessionId) : undefined,
      intent: data.intent,
      userMessage: data.userMessage,
      status: 'success', // Default success, can be updated on fail
      overallLatencyMs: 0,
      totalTokens: 0,
      toolCalls: [],
    });
    return execution.save();
  }

  // ── Update Agent Execution ───────────────────────────────────────────────────
  async updateExecution(
    executionId: string,
    update: {
      status?: 'success' | 'failure';
      overallLatencyMs?: number;
      totalTokens?: number;
      errorMessage?: string;
    }
  ): Promise<IAgentExecutionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(executionId)) return null;
    return AgentExecutionModel.findByIdAndUpdate(
      executionId,
      { $set: update },
      { new: true }
    ).exec();
  }

  // ── Add Tool Call To Execution ───────────────────────────────────────────────
  async addToolCall(executionId: string, toolCall: IToolCall): Promise<IAgentExecutionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(executionId)) return null;
    return AgentExecutionModel.findByIdAndUpdate(
      executionId,
      { $push: { toolCalls: toolCall } },
      { new: true }
    ).exec();
  }

  // ── Get Execution By ID ──────────────────────────────────────────────────────
  async getExecutionById(executionId: string): Promise<IAgentExecutionDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(executionId)) return null;
    return AgentExecutionModel.findById(executionId).exec();
  }

  // ── Get Executions By User ID ────────────────────────────────────────────────
  async getExecutionsByUserId(
    userId: string,
    options: { page?: number; limit?: number } = {}
  ): Promise<{ items: IAgentExecutionDocument[]; total: number }> {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const query = { userId: new mongoose.Types.ObjectId(userId) };

    const [items, total] = await Promise.all([
      AgentExecutionModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      AgentExecutionModel.countDocuments(query).exec(),
    ]);

    return { items, total };
  }

  // ── Create Agent Plan ────────────────────────────────────────────────────────
  async createPlan(data: {
    executionId: string;
    userId: string;
    steps: { orderIndex: number; toolName: string; goal: string }[];
  }): Promise<IAgentPlanDocument> {
    const plan = new AgentPlanModel({
      executionId: new mongoose.Types.ObjectId(data.executionId),
      userId: new mongoose.Types.ObjectId(data.userId),
      steps: data.steps.map(s => ({
        ...s,
        status: 'pending' as const,
      })),
      status: 'pending',
    });
    return plan.save();
  }

  // ── Update Plan Status ───────────────────────────────────────────────────────
  async updatePlanStatus(
    planId: string,
    status: 'pending' | 'in_progress' | 'success' | 'failed'
  ): Promise<IAgentPlanDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(planId)) return null;
    return AgentPlanModel.findByIdAndUpdate(
      planId,
      { $set: { status } },
      { new: true }
    ).exec();
  }

  // ── Update Plan Step ─────────────────────────────────────────────────────────
  async updatePlanStep(
    planId: string,
    orderIndex: number,
    update: {
      status?: 'pending' | 'in_progress' | 'success' | 'failure';
      result?: any;
      error?: string;
    }
  ): Promise<IAgentPlanDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(planId)) return null;

    const updateObj: Record<string, any> = {};
    if (update.status) updateObj['steps.$.status'] = update.status;
    if (update.result !== undefined) updateObj['steps.$.result'] = update.result;
    if (update.error !== undefined) updateObj['steps.$.error'] = update.error;

    return AgentPlanModel.findOneAndUpdate(
      { _id: planId, 'steps.orderIndex': orderIndex },
      { $set: updateObj },
      { new: true }
    ).exec();
  }

  // ── Get Plan By Execution ID ─────────────────────────────────────────────────
  async getPlanByExecutionId(executionId: string): Promise<IAgentPlanDocument | null> {
    if (!mongoose.Types.ObjectId.isValid(executionId)) return null;
    return AgentPlanModel.findOne({ executionId: new mongoose.Types.ObjectId(executionId) }).exec();
  }

  // ── Get or Create Conversation Context ───────────────────────────────────────
  async getOrCreateConversationContext(
    userId: string,
    sessionId: string
  ): Promise<IConversationContextDocument> {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const sessionObjectId = new mongoose.Types.ObjectId(sessionId);

    let context = await ConversationContextModel.findOne({
      userId: userObjectId,
      sessionId: sessionObjectId,
    }).exec();

    if (!context) {
      context = new ConversationContextModel({
        userId: userObjectId,
        sessionId: sessionObjectId,
        keyVariables: {},
        lastInteractionAt: new Date(),
      });
      await context.save();
    }

    return context;
  }

  // ── Update Conversation Context ──────────────────────────────────────────────
  async updateConversationContext(
    userId: string,
    sessionId: string,
    data: {
      keyVariables?: Record<string, any>;
      summary?: string;
    }
  ): Promise<IConversationContextDocument | null> {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const sessionObjectId = new mongoose.Types.ObjectId(sessionId);

    const updateObj: Record<string, any> = {
      lastInteractionAt: new Date(),
    };

    if (data.keyVariables) {
      const context = await this.getOrCreateConversationContext(userId, sessionId);
      context.keyVariables = {
        ...context.keyVariables,
        ...data.keyVariables,
      };
      if (data.summary !== undefined) {
        context.summary = data.summary;
      }
      return context.save();
    }

    if (data.summary !== undefined) {
      updateObj.summary = data.summary;
    }

    return ConversationContextModel.findOneAndUpdate(
      { userId: userObjectId, sessionId: sessionObjectId },
      { $set: updateObj },
      { new: true, upsert: true }
    ).exec();
  }
}

export const agentRepository = new AgentRepository();
