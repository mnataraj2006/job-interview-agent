import { Request as ExpressRequest, Response as ExpressResponse, NextFunction as ExpressNextFunction } from 'express';
import { chatService } from '../services/chat.service';
import { sendMessageSchema } from '../validators/chat.validator';
import { ValidationError } from '../types/errors.types';
import { AuthenticatedRequest } from '../types/global.types';
import { sendSuccess } from '../utils/response.util';
import { logger } from '../utils/logger';

/**
 * @swagger
 * tags:
 *   name: Chat
 *   description: Dynamic AI Chat with UI component streaming
 */

export const chatController = {
  /**
   * @swagger
   * /api/chat/message:
   *   post:
   *     summary: Send a message and receive an SSE-streamed AI response
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [message]
   *             properties:
   *               message:
   *                 type: string
   *                 example: "I have a Cognizant interview in 10 days"
   *               sessionId:
   *                 type: string
   *                 example: "60c72b2f9b1d8a001f8e4b2a"
   *     responses:
   *       200:
   *         description: SSE stream of AI response tokens and UI blocks
   *         content:
   *           text/event-stream:
   *             schema:
   *               type: string
   */
  async sendMessage(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction,
  ): Promise<void> {
    try {
      const validation = sendMessageSchema.safeParse(req.body);
      if (!validation.success) {
        const fieldErrors: Record<string, string[]> = {};
        for (const [key, errs] of Object.entries(validation.error.flatten().fieldErrors)) {
          fieldErrors[key] = errs ?? [];
        }
        throw new ValidationError('Invalid request', fieldErrors);
      }

      const { message, sessionId, model, targetRole, targetCompany, prepMode, experienceLevel } = validation.data;
      const { userId } = (req as AuthenticatedRequest).user;

      await chatService.handleMessage(userId, message, sessionId, res, {
        model,
        targetRole,
        targetCompany,
        prepMode,
        experienceLevel,
      });
    } catch (error) {
      // If SSE stream already started, write error event and close
      if (res.headersSent) {
        logger.error('Error after SSE stream started:', error);
        res.write(`event: error\ndata: ${JSON.stringify({ message: 'Stream interrupted' })}\n\n`);
        res.end();
      } else {
        next(error);
      }
    }
  },

  /**
   * @swagger
   * /api/chat/sessions:
   *   get:
   *     summary: List user's chat sessions
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: List of chat sessions (without message bodies)
   */
  async listSessions(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction,
  ): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const limit = Math.min(Number(req.query.limit) || 20, 50);
      const skip = Number(req.query.skip) || 0;

      const sessions = await chatService.listSessions(userId, limit, skip);
      sendSuccess(res, 'Chat sessions retrieved', sessions);
    } catch (error) {
      next(error);
    }
  },

  /**
   * @swagger
   * /api/chat/sessions/{id}:
   *   get:
   *     summary: Get a single chat session with full message history
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   */
  async getSession(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction,
  ): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id } = req.params;
      const session = await chatService.getSession(userId, id);
      sendSuccess(res, 'Chat session retrieved', session);
    } catch (error) {
      next(error);
    }
  },

  /**
   * @swagger
   * /api/chat/sessions/{id}:
   *   delete:
   *     summary: Delete a chat session
   *     tags: [Chat]
   *     security:
   *       - bearerAuth: []
   */
  async deleteSession(
    req: ExpressRequest,
    res: ExpressResponse,
    next: ExpressNextFunction,
  ): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id } = req.params;
      await chatService.deleteSession(userId, id);
      sendSuccess(res, 'Chat session deleted', null, 200);
    } catch (error) {
      next(error);
    }
  },
};
