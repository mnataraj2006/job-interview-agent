import { Request as ExpressRequest, Response as ExpressResponse, NextFunction as ExpressNextFunction } from 'express';
import { interviewService } from '../services/interview.service';
import { sendSuccess } from '../utils/response.util';
import { AuthenticatedRequest } from '../types/global.types';

export class InterviewController {

  /**
   * @swagger
   * /interview/start:
   *   post:
   *     summary: Start a mock interview session and get the first question
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - role
   *               - company
   *               - experienceLevel
   *               - interviewType
   *               - difficulty
   *             properties:
   *               role:
   *                 type: string
   *                 example: Software Engineer
   *               company:
   *                 type: string
   *                 example: Google
   *               experienceLevel:
   *                 type: string
   *                 enum: [Fresher, Junior, Mid, Senior]
   *                 example: Fresher
   *               interviewType:
   *                 type: string
   *                 enum: [HR, Technical, Behavioral]
   *                 example: Technical
   *               difficulty:
   *                 type: string
   *                 enum: [Easy, Medium, Hard]
   *                 example: Medium
   *     responses:
   *       201:
   *         description: Interview session initialized, returns first question card
   *       400:
   *         description: Validation failed
   *       401:
   *         description: Unauthorized
   */
  async startInterview(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const result = await interviewService.startInterview(userId, req.body);
      sendSuccess(res, 'Interview session started successfully', result, 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /interview/question:
   *   post:
   *     summary: Fetch or dynamically generate the next question
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - sessionId
   *             properties:
   *               sessionId:
   *                 type: string
   *                 example: 60d5ec49f3e9b12a88e4544d
   *     responses:
   *       200:
   *         description: Returns next question card OR interview summary if complete
   *       400:
   *         description: Previous question must be answered first / Session inactive
   *       404:
   *         description: Session not found
   */
  async getNextQuestion(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { sessionId } = req.body;
      const result = await interviewService.getNextQuestion(userId, sessionId);
      sendSuccess(res, 'Question fetched successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /interview/answer:
   *   post:
   *     summary: Submit an answer for evaluation and get feedback
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - sessionId
   *               - questionId
   *               - answerText
   *             properties:
   *               sessionId:
   *                 type: string
   *                 example: 60d5ec49f3e9b12a88e4544d
   *               questionId:
   *                 type: string
   *                 example: 60d5ec4df3e9b12a88e4544e
   *               answerText:
   *                 type: string
   *                 example: I would use a Hash Map to solve this in O(1) time complexity.
   *     responses:
   *       200:
   *         description: Answer evaluated, returns multi-dimensional feedback card
   *       400:
   *         description: Question already answered / Validation failed
   */
  async submitAnswer(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const result = await interviewService.submitAnswer(userId, req.body);
      sendSuccess(res, 'Answer evaluated successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /interview/session/{id}:
   *   get:
   *     summary: Get full conversational session history details
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: Session ID
   *     responses:
   *       200:
   *         description: Full session history details
   *       404:
   *         description: Session not found
   */
  async getSessionDetails(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: sessionId } = req.params;
      const result = await interviewService.getSessionDetails(userId, sessionId);
      sendSuccess(res, 'Session details retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /interview/analytics:
   *   get:
   *     summary: Get dashboard interview analytics for the user
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     responses:
   *       200:
   *         description: Interview aggregate metrics
   */
  async getAnalytics(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const result = await interviewService.getUserAnalytics(userId);
      sendSuccess(res, 'Analytics retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /interview/report/{id}:
   *   get:
   *     summary: Export structured session performance report
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Session report
   */
  async getReport(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: sessionId } = req.params;
      const result = await interviewService.getSessionDetails(userId, sessionId);
      sendSuccess(res, 'Report details retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /interview/session/{id}:
   *   delete:
   *     summary: Delete a session and its details
   *     tags: [Interview]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Session deleted successfully
   */
  async deleteSession(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: sessionId } = req.params;
      await interviewService.deleteSession(userId, sessionId);
      sendSuccess(res, 'Interview session deleted successfully', { sessionId });
    } catch (error) {
      next(error);
    }
  }
}

export const interviewController = new InterviewController();
