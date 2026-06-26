import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { RegisterDto, LoginDto } from '../dto/auth.dto';
import { sendSuccess, getRefreshTokenCookieOptions, clearRefreshTokenCookie } from '../utils/response.util';
import { AuthenticatedRequest } from '../types/global.types';
import { UnauthorizedError, ErrorCode } from '../types/errors.types';
import { config } from '../config/env.config';

// ─── Auth Controller ───────────────────────────────────────────────────────────
// Thin controllers — all business logic lives in AuthService.
// Controllers only handle HTTP concerns: parse request, call service, send response.
export class AuthController {

  /**
   * @swagger
   * /auth/register:
   *   post:
   *     summary: Register a new user account
   *     tags: [Auth]
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/RegisterRequest'
   *     responses:
   *       201:
   *         description: User registered successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - properties:
   *                     data:
   *                       $ref: '#/components/schemas/AuthResponse'
   *       400:
   *         description: Validation error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       409:
   *         description: Email already exists
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: RegisterDto = req.body;
      const result = await authService.register(dto);

      // Set refresh token in HttpOnly cookie
      res.cookie('refreshToken', result.refreshToken, getRefreshTokenCookieOptions());

      sendSuccess(res, 'Account created successfully. Welcome to CareerPilot!', {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      }, 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /auth/login:
   *   post:
   *     summary: Login with email and password
   *     tags: [Auth]
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/LoginRequest'
   *     responses:
   *       200:
   *         description: Login successful
   *       401:
   *         description: Invalid credentials
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: LoginDto = req.body;
      const result = await authService.login(dto);

      res.cookie('refreshToken', result.refreshToken, getRefreshTokenCookieOptions());

      sendSuccess(res, 'Login successful. Welcome back!', {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /auth/refresh:
   *   post:
   *     summary: Rotate refresh token and issue new access token
   *     tags: [Auth]
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/RefreshRequest'
   *     responses:
   *       200:
   *         description: Tokens refreshed successfully
   *       401:
   *         description: Invalid or expired refresh token
   */
  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Accept from cookie (preferred) or request body (fallback)
      const token = req.cookies?.refreshToken ?? req.body?.refreshToken;

      if (!token) {
        throw new UnauthorizedError('Refresh token is required', ErrorCode.REFRESH_TOKEN_NOT_FOUND);
      }

      const tokens = await authService.refreshToken(token);

      res.cookie('refreshToken', tokens.refreshToken, getRefreshTokenCookieOptions());

      sendSuccess(res, 'Tokens refreshed successfully', tokens);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /auth/logout:
   *   post:
   *     summary: Logout and invalidate refresh token
   *     tags: [Auth]
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/LogoutRequest'
   *     responses:
   *       200:
   *         description: Logged out successfully
   *       401:
   *         description: Unauthorized
   */
  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;

      const token = req.cookies?.refreshToken ?? req.body?.refreshToken;

      if (token) {
        await authService.logout(authReq.user.userId, token);
      }

      clearRefreshTokenCookie(res);

      sendSuccess(res, 'Logged out successfully', null);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /auth/profile:
   *   get:
   *     summary: Get the currently authenticated user's profile
   *     tags: [Auth]
   *     security:
   *       - BearerAuth: []
   *     responses:
   *       200:
   *         description: Profile retrieved successfully
   *       401:
   *         description: Unauthorized
   */
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const user = await authService.getProfile(authReq.user.userId);
      sendSuccess(res, 'Profile retrieved successfully', user);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /auth/google/callback:
   *   get:
   *     summary: Google OAuth callback handler (internal, triggered by Passport)
   *     tags: [Auth]
   *     security: []
   *     responses:
   *       302:
   *         description: Redirects to frontend with tokens
   */
  async googleCallback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Passport.js attaches the Google profile to req.user
      // We receive it via the passport strategy's done() callback
      const googleUser = req.user as {
        googleId: string;
        email: string;
        name: string;
        profilePicture: string | null;
      };

      const result = await authService.googleAuth({
        googleId: googleUser.googleId,
        email: googleUser.email,
        name: googleUser.name,
        profilePicture: googleUser.profilePicture ?? undefined,
      });

      res.cookie('refreshToken', result.refreshToken, getRefreshTokenCookieOptions());

      const frontendUrl = config.FRONTEND_URL;
      res.redirect(`${frontendUrl}/auth/callback#token=${result.accessToken}`);
    } catch (error) {
      next(error);
    }
  }
}

// ─── Singleton Instance ────────────────────────────────────────────────────────
export const authController = new AuthController();
