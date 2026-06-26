import { chatRepository } from '../repositories/chat.repository';
import { chatAiService } from '../ai/chat.ai';
import { AiResponse } from '../schemas/aiResponse.schema';
import { IChatMessage, IChatSessionDocument } from '../models/chatSession.model';
import { AppError } from '../types/errors.types';
import { logger } from '../utils/logger';
import { Response } from 'express';

// ─── SSE Event Helpers ─────────────────────────────────────────────────────────
function sendSseEvent(res: Response, event: string, data: string): void {
  res.write(`event: ${event}\ndata: ${data}\n\n`);
}

function generateSessionTitle(message: string): string {
  // Truncate first user message to create a readable session title
  const cleaned = message.trim().replace(/\s+/g, ' ');
  return cleaned.length > 60 ? `${cleaned.substring(0, 57)}...` : cleaned;
}

// ─── Chat Service ──────────────────────────────────────────────────────────────
export const chatService = {
  /**
   * Handle a chat message with SSE streaming.
   *
   * SSE Event Protocol:
   *  - event: token    → streaming JSON token chunks
   *  - event: response → complete validated AiResponse JSON
   *  - event: error    → error message string
   *  - event: done     → stream closed
   */
  async handleMessage(
    userId: string,
    userMessage: string,
    sessionId: string | undefined,
    res: Response,
    options?: {
      model?: string;
      targetRole?: string;
      targetCompany?: string;
      prepMode?: string;
      experienceLevel?: string;
    },
  ): Promise<void> {
    logger.info(`Chat message: user=${userId}, session=${sessionId ?? 'new'}, model=${options?.model ?? 'default'}`);

    // 1. Resolve or create session
    let session: IChatSessionDocument;
    if (sessionId) {
      const existing = await chatRepository.findByIdAndUser(sessionId, userId);
      if (!existing) {
        throw new AppError('Chat session not found or access denied', 404, 'SESSION_NOT_FOUND');
      }
      session = existing;
    } else {
      const title = generateSessionTitle(userMessage);
      session = await chatRepository.create(userId, title);
    }

    const resolvedSessionId = session._id.toString();

    // 2. Persist user message
    const userMsg: IChatMessage = {
      role: 'user',
      content: userMessage,
      ui: [],
      timestamp: new Date(),
    };
    await chatRepository.appendMessage(resolvedSessionId, userMsg);

    // 3. Load recent conversation history for context
    const history = await chatRepository.getRecentMessages(resolvedSessionId, userId, 10);
    const contextHistory = history
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .slice(0, -1)                    // Exclude the message we just appended
      .map(m => ({ role: m.role, content: m.content }));

    // 4. Set SSE headers (must happen before any write)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');  // Disable Nginx buffering

    // Send session ID immediately so frontend can track it
    sendSseEvent(res, 'session', JSON.stringify({ sessionId: resolvedSessionId }));

    // 5. Stream OpenAI response
    let finalResponse: AiResponse | null = null;

    await chatAiService.streamResponse(
      userId,
      userMessage,
      contextHistory,
      // onChunk — forward token to client
      (chunk: string) => {
        sendSseEvent(res, 'token', JSON.stringify({ token: chunk }));
      },
      // onComplete — send validated response, persist assistant message
      async (response: AiResponse) => {
        finalResponse = response;

        // Send the complete validated response object
        sendSseEvent(res, 'response', JSON.stringify(response));

        // Persist assistant message to DB
        const assistantMsg: IChatMessage = {
          role: 'assistant',
          content: response.message,
          ui: response.ui.map(block => ({
            component: block.component,
            data: block.data as Record<string, unknown>,
          })),
          timestamp: new Date(),
        };
        await chatRepository.appendMessage(resolvedSessionId, assistantMsg);
        logger.info(`Chat response persisted: session=${resolvedSessionId}`);
      },
      // onError
      (errorMessage: string) => {
        sendSseEvent(res, 'error', JSON.stringify({ message: errorMessage }));
      },
      options,
    );

    // 6. Close SSE stream
    sendSseEvent(res, 'done', JSON.stringify({ sessionId: resolvedSessionId }));
    res.end();

    if (!finalResponse) {
      logger.warn(`Chat stream completed without a valid response: session=${resolvedSessionId}`);
    }
  },

  /**
   * List chat sessions for a user.
   */
  async listSessions(
    userId: string,
    limit = 20,
    skip = 0,
  ) {
    return chatRepository.findByUser(userId, limit, skip);
  },

  /**
   * Get a single session with full message history.
   */
  async getSession(userId: string, sessionId: string) {
    const session = await chatRepository.findByIdAndUser(sessionId, userId);
    if (!session) {
      throw new AppError('Chat session not found', 404, 'SESSION_NOT_FOUND');
    }
    return session;
  },

  /**
   * Delete (soft) a chat session.
   */
  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const deleted = await chatRepository.softDelete(sessionId, userId);
    if (!deleted) {
      throw new AppError('Chat session not found or access denied', 404, 'SESSION_NOT_FOUND');
    }
  },
};
