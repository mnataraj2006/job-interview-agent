import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Observability Interfaces ──────────────────────────────────────────────────

export interface IToolCall {
  toolName: string;
  input: any;
  output: any;
  latencyMs: number;
  status: 'success' | 'failure';
  errorMessage?: string;
  executedAt: Date;
}

export interface IAgentExecution {
  userId: mongoose.Types.ObjectId;
  sessionId?: mongoose.Types.ObjectId;
  intent: string;
  userMessage: string;
  status: 'success' | 'failure';
  overallLatencyMs: number;
  totalTokens: number;
  toolCalls: IToolCall[];
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAgentExecutionDocument extends IAgentExecution, Document {
  _id: mongoose.Types.ObjectId;
}

export interface IAgentPlanStep {
  orderIndex: number;
  toolName: string;
  goal: string;
  status: 'pending' | 'in_progress' | 'success' | 'failure';
  result?: any;
  error?: string;
}

export interface IAgentPlan {
  executionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  steps: IAgentPlanStep[];
  status: 'pending' | 'in_progress' | 'success' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

export interface IAgentPlanDocument extends IAgentPlan, Document {
  _id: mongoose.Types.ObjectId;
}

export interface IConversationContext {
  userId: mongoose.Types.ObjectId;
  sessionId: mongoose.Types.ObjectId;
  keyVariables: {
    targetRole?: string;
    targetCompany?: string;
    experienceLevel?: string;
    weakTopics?: string[];
    strongTopics?: string[];
    targetDate?: Date;
    [key: string]: any;
  };
  summary?: string;
  lastInteractionAt: Date;
}

export interface IConversationContextDocument extends IConversationContext, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Mongoose Schemas ──────────────────────────────────────────────────────────

const ToolCallSchema = new Schema<IToolCall>({
  toolName: { type: String, required: true },
  input: { type: Schema.Types.Mixed, default: {} },
  output: { type: Schema.Types.Mixed, default: {} },
  latencyMs: { type: Number, required: true },
  status: { type: String, enum: ['success', 'failure'], required: true },
  errorMessage: { type: String },
  executedAt: { type: Date, default: Date.now },
}, { _id: false });

const AgentExecutionSchema = new Schema<IAgentExecutionDocument>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sessionId: { type: Schema.Types.ObjectId, ref: 'ChatSession', index: true },
  intent: { type: String, required: true, index: true },
  userMessage: { type: String, required: true },
  status: { type: String, enum: ['success', 'failure'], required: true, index: true },
  overallLatencyMs: { type: Number, required: true },
  totalTokens: { type: Number, default: 0 },
  toolCalls: { type: [ToolCallSchema], default: [] },
  errorMessage: { type: String },
}, {
  timestamps: true,
  versionKey: false,
});

AgentExecutionSchema.index({ userId: 1, createdAt: -1 });

const AgentPlanStepSchema = new Schema<IAgentPlanStep>({
  orderIndex: { type: Number, required: true },
  toolName: { type: String, required: true },
  goal: { type: String, required: true },
  status: { type: String, enum: ['pending', 'in_progress', 'success', 'failure'], default: 'pending' },
  result: { type: Schema.Types.Mixed },
  error: { type: String },
}, { _id: false });

const AgentPlanSchema = new Schema<IAgentPlanDocument>({
  executionId: { type: Schema.Types.ObjectId, ref: 'AgentExecution', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  steps: { type: [AgentPlanStepSchema], default: [] },
  status: { type: String, enum: ['pending', 'in_progress', 'success', 'failed'], default: 'pending' },
}, {
  timestamps: true,
  versionKey: false,
});

const ConversationContextSchema = new Schema<IConversationContextDocument>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sessionId: { type: Schema.Types.ObjectId, ref: 'ChatSession', required: true, unique: true, index: true },
  keyVariables: {
    type: Schema.Types.Mixed,
    default: {},
  },
  summary: { type: String },
  lastInteractionAt: { type: Date, default: Date.now },
}, {
  timestamps: true,
  versionKey: false,
});

// ─── Models ────────────────────────────────────────────────────────────────────

export const AgentExecutionModel: Model<IAgentExecutionDocument> =
  mongoose.model<IAgentExecutionDocument>('AgentExecution', AgentExecutionSchema);

export const AgentPlanModel: Model<IAgentPlanDocument> =
  mongoose.model<IAgentPlanDocument>('AgentPlan', AgentPlanSchema);

export const ConversationContextModel: Model<IConversationContextDocument> =
  mongoose.model<IConversationContextDocument>('ConversationContext', ConversationContextSchema);
