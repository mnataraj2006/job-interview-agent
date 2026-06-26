import mongoose, { Document, Model, Schema } from 'mongoose';

// ─── Message Role ──────────────────────────────────────────────────────────────
export type MessageRole = 'user' | 'assistant';

// ─── UI Block Sub-document ─────────────────────────────────────────────────────
export interface IUiBlock {
  component: string;
  data: Record<string, unknown>;
}

// ─── Chat Message Sub-document ────────────────────────────────────────────────
export interface IChatMessage {
  role: MessageRole;
  content: string;           // Plain text content (message field from AI response)
  ui: IUiBlock[];            // Rendered UI blocks for this message
  timestamp: Date;
}

// ─── Chat Session Document Interface ──────────────────────────────────────────
export interface IChatSession {
  userId: mongoose.Types.ObjectId;
  title: string;             // Auto-generated from first user message
  messages: IChatMessage[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IChatSessionDocument extends IChatSession, Document {
  _id: mongoose.Types.ObjectId;
}

// ─── Sub-schemas ───────────────────────────────────────────────────────────────
const uiBlockSchema = new Schema<IUiBlock>(
  {
    component: { type: String, required: true, maxlength: 100 },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false },
);

const chatMessageSchema = new Schema<IChatMessage>(
  {
    role:      { type: String, enum: ['user', 'assistant'], required: true },
    content:   { type: String, required: true, maxlength: 8000 },
    ui:        { type: [uiBlockSchema], default: [] },
    timestamp: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

// ─── Chat Session Schema ───────────────────────────────────────────────────────
const chatSessionSchema = new Schema<IChatSessionDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 200,
      default: 'New Chat',
    },
    messages: {
      type: [chatMessageSchema],
      default: [],
      validate: {
        validator: (msgs: IChatMessage[]) => msgs.length <= 200,
        message: 'Chat session cannot exceed 200 messages.',
      },
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
chatSessionSchema.index({ userId: 1, createdAt: -1 }); // List sessions by user, newest first
chatSessionSchema.index({ userId: 1, isActive: 1 });

// ─── Model ─────────────────────────────────────────────────────────────────────
export const ChatSessionModel: Model<IChatSessionDocument> =
  mongoose.models.ChatSession ||
  mongoose.model<IChatSessionDocument>('ChatSession', chatSessionSchema);
