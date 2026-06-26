import { Router } from 'express';
import passport from '../config/passport.config';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticateUser } from '../middleware/auth.middleware';
import { authRateLimiter } from '../middleware/rateLimit.middleware';
import { config } from '../config/env.config';
import {
  registerSchema,
  loginSchema,
  logoutSchema,
} from '../validators/auth.validator';

const router = Router();

// ─── Public Routes ─────────────────────────────────────────────────────────────

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 */
router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  authController.register.bind(authController),
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Auth]
 */
router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  authController.login.bind(authController),
);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Auth]
 */
router.post(
  '/refresh',
  authRateLimiter,
  authController.refresh.bind(authController),
);

// ─── Google OAuth Routes ───────────────────────────────────────────────────────

/**
 * @swagger
 * /auth/google:
 *   get:
 *     summary: Initiate Google OAuth flow
 *     tags: [Auth]
 */
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  }),
);

/**
 * @swagger
 * /auth/google/callback:
 *   get:
 *     summary: Google OAuth callback
 *     tags: [Auth]
 */
router.get(
  '/google/callback',
  passport.authenticate('google', {
    session: false,
    failureRedirect: `${config.FRONTEND_URL}/auth?error=oauth_failed`,
  }),
  authController.googleCallback.bind(authController),
);

// ─── Protected Routes ──────────────────────────────────────────────────────────

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Get authenticated user profile
 *     tags: [Auth]
 */
router.get(
  '/profile',
  authenticateUser,
  authController.getProfile.bind(authController),
);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout (invalidate refresh token)
 *     tags: [Auth]
 */
router.post(
  '/logout',
  authenticateUser,
  validate(logoutSchema),
  authController.logout.bind(authController),
);

export default router;
