import mongoose from 'mongoose';
import {
  ChatSessionModel,
  IChatSessionDocument,
  IChatMessage,
} from '../models/chatSession.model';

// ─── Chat Repository ───────────────────────────────────────────────────────────
export const chatRepository = {
  /**
   * Create a new chat session for a user.
   */
  async create(
    userId: string,
    title: string,
  ): Promise<IChatSessionDocument> {
    const session = new ChatSessionModel({
      userId: new mongoose.Types.ObjectId(userId),
      title,
      messages: [],
    });
    return session.save();
  },

  /**
   * Find a chat session by ID, ensuring it belongs to the given user.
   */
  async findByIdAndUser(
    sessionId: string,
    userId: string,
  ): Promise<IChatSessionDocument | null> {
    return ChatSessionModel.findOne({
      _id: new mongoose.Types.ObjectId(sessionId),
      userId: new mongoose.Types.ObjectId(userId),
    });
  },

  /**
   * List all chat sessions for a user, newest first. Excludes message bodies
   * for list efficiency — fetch full session separately when needed.
   */
  async findByUser(
    userId: string,
    limit = 20,
    skip = 0,
  ): Promise<IChatSessionDocument[]> {
    return ChatSessionModel.find(
      { userId: new mongoose.Types.ObjectId(userId), isActive: true },
      { messages: 0 }, // Exclude messages from list query
    )
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip) as unknown as Promise<IChatSessionDocument[]>;
  },

  /**
   * Append a new message to an existing session.
   * Uses $push for atomic array append without fetching full document.
   */
  async appendMessage(
    sessionId: string,
    message: IChatMessage,
  ): Promise<void> {
    await ChatSessionModel.updateOne(
      { _id: new mongoose.Types.ObjectId(sessionId) },
      {
        $push: { messages: message },
        $set:  { updatedAt: new Date() },
      },
    );
  },

  /**
   * Update session title (set from first user message).
   */
  async updateTitle(sessionId: string, title: string): Promise<void> {
    await ChatSessionModel.updateOne(
      { _id: new mongoose.Types.ObjectId(sessionId) },
      { $set: { title } },
    );
  },

  /**
   * Soft-delete a chat session.
   */
  async softDelete(sessionId: string, userId: string): Promise<boolean> {
    const result = await ChatSessionModel.updateOne(
      {
        _id: new mongoose.Types.ObjectId(sessionId),
        userId: new mongoose.Types.ObjectId(userId),
      },
      { $set: { isActive: false } },
    );
    return result.modifiedCount > 0;
  },

  /**
   * Get the last N messages of a session (for OpenAI context window).
   */
  async getRecentMessages(
    sessionId: string,
    userId: string,
    limit = 10,
  ): Promise<IChatMessage[]> {
    const session = await ChatSessionModel.findOne(
      {
        _id: new mongoose.Types.ObjectId(sessionId),
        userId: new mongoose.Types.ObjectId(userId),
      },
      { messages: { $slice: -limit } },
    ).lean();
    return session?.messages ?? [];
  },
};
