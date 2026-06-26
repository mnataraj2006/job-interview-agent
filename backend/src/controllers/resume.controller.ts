import { Request, Response, NextFunction } from 'express';
import { resumeService } from '../services/resume.service';
import { sendSuccess } from '../utils/response.util';
import { AuthenticatedRequest } from '../types/global.types';
import { AppError } from '../types/errors.types';
import { ResumeErrorCode } from '../types/resume-errors.types';

export class ResumeController {

  /**
   * @swagger
   * /resume/upload:
   *   post:
   *     summary: Upload a resume (PDF/DOCX) and run full AI analysis pipeline
   *     tags: [Resume]
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             required:
   *               - file
   *             properties:
   *               file:
   *                 type: string
   *                 format: binary
   *                 description: PDF or DOCX file (max 10MB)
   *     responses:
   *       201:
   *         description: Resume uploaded and analyzed successfully
   *       400:
   *         description: Invalid file type or missing file
   *       413:
   *         description: File too large
   *       500:
   *         description: Upload, parse, or AI analysis failed
   */
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;

      if (!req.file) {
        throw new AppError(
          'No file uploaded. Please provide a PDF or DOCX resume.',
          400,
          ResumeErrorCode.INVALID_FILE_TYPE,
        );
      }

      const result = await resumeService.uploadAndAnalyze(userId, req.file);

      sendSuccess(res, 'Resume uploaded and analyzed successfully', result, 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /resume:
   *   get:
   *     summary: List all resumes for the authenticated user
   *     tags: [Resume]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 10
   *     responses:
   *       200:
   *         description: List of resumes
   */
  async listResumes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const page = Number(req.query['page']) || 1;
      const limit = Number(req.query['limit']) || 10;

      const result = await resumeService.listUserResumes(userId, { page, limit });

      sendSuccess(res, 'Resumes retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /resume/{id}:
   *   get:
   *     summary: Get resume details with its latest analysis
   *     tags: [Resume]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: Resume MongoDB ObjectId
   *     responses:
   *       200:
   *         description: Resume details with analysis
   *       404:
   *         description: Resume not found
   */
  async getResume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: resumeId } = req.params;

      const result = await resumeService.getResumeDetails(resumeId, userId);

      sendSuccess(res, 'Resume details retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /resume/analyze/{id}:
   *   post:
   *     summary: Re-run AI analysis on an existing resume
   *     tags: [Resume]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     requestBody:
   *       required: true
   *       content:
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             properties:
   *               file:
   *                 type: string
   *                 format: binary
   *     responses:
   *       200:
   *         description: Analysis completed
   *       404:
   *         description: Resume not found
   */
  async analyzeResume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: resumeId } = req.params;

      const result = await resumeService.reAnalyze(
        resumeId,
        userId,
        req.file?.buffer,
      );

      sendSuccess(res, 'Resume analysis completed successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /resume/analysis/{id}:
   *   get:
   *     summary: Get the AI analysis for a resume
   *     tags: [Resume]
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: Resume ID
   *     responses:
   *       200:
   *         description: Analysis data
   *       404:
   *         description: Analysis not found
   */
  async getAnalysis(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: resumeId } = req.params;

      const result = await resumeService.getAnalysis(resumeId, userId);

      sendSuccess(res, 'Analysis retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /resume/{id}:
   *   delete:
   *     summary: Delete a resume and its analysis
   *     tags: [Resume]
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
   *         description: Resume deleted
   *       404:
   *         description: Resume not found
   */
  async deleteResume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthenticatedRequest).user;
      const { id: resumeId } = req.params;

      await resumeService.deleteResume(resumeId, userId);

      sendSuccess(res, 'Resume deleted successfully', {
        resumeId,
        deletedAt: new Date(),
      });
    } catch (error) {
      next(error);
    }
  }
}

export const resumeController = new ResumeController();
