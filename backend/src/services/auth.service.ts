import { OAuth2Client } from 'google-auth-library';
import { config } from '../config/env.config';
import { IUserRepository } from '../repositories/IUserRepository';
import { userRepository } from '../repositories/user.repository';
import { RegisterDto, LoginDto, AuthResponseDto, UserResponseDto, GoogleAuthDto } from '../dto/auth.dto';
import { hashPassword, comparePassword } from '../utils/password.util';
import { generateTokenPair, verifyRefreshToken } from '../utils/jwt.util';
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  AppError,
  ErrorCode,
} from '../types/errors.types';
import { logger } from '../utils/logger';
import { IUserDocument } from '../models/user.model';

// ─── Google OAuth Client ───────────────────────────────────────────────────────
const googleClient = new OAuth2Client(config.GOOGLE_CLIENT_ID);

// ─── Auth Service ──────────────────────────────────────────────────────────────
export class AuthService {
  constructor(private readonly userRepo: IUserRepository) {}

  // ── REGISTER ─────────────────────────────────────────────────────────────────
  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    logger.info(`Register attempt: ${dto.email}`);

    // 1. Check for duplicate email
    const emailExists = await this.userRepo.existsByEmail(dto.email);
    if (emailExists) {
      throw new ConflictError('An account with this email already exists', ErrorCode.EMAIL_ALREADY_EXISTS);
    }

    // 2. Hash password
    const passwordHash = await hashPassword(dto.password);

    // 3. Create user
    const user = await this.userRepo.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      provider: 'local',
    });

    // 4. Generate tokens
    const { accessToken, refreshToken } = generateTokenPair(
      user.id.toString(),
      user.email,
      user.name,
    );

    // 5. Persist refresh token
    await this.userRepo.addRefreshToken(user.id.toString(), refreshToken);

    logger.info(`User registered successfully: ${user.email}`);

    return {
      user: this.toUserResponse(user),
      accessToken,
      refreshToken,
    };
  }

  // ── LOGIN ─────────────────────────────────────────────────────────────────────
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    logger.info(`Login attempt: ${dto.email}`);

    // 1. Find user WITH password (not selected by default)
    const user = await this.userRepo.findByEmailWithPassword(dto.email);
    if (!user) {
      // Generic message to prevent email enumeration attacks
      throw new UnauthorizedError('Invalid email or password', ErrorCode.INVALID_CREDENTIALS);
    }

    // 2. Check provider (prevent OAuth users from password login)
    if (user.provider === 'google' || !user.password) {
      throw new UnauthorizedError(
        'This account uses Google Sign-In. Please log in with Google.',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }

    // 3. Verify password
    const isPasswordValid = await comparePassword(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password', ErrorCode.INVALID_CREDENTIALS);
    }

    // 4. Generate tokens
    const { accessToken, refreshToken } = generateTokenPair(
      user.id.toString(),
      user.email,
      user.name,
    );

    // 5. Persist refresh token + update last login (parallel)
    await Promise.all([
      this.userRepo.addRefreshToken(user.id.toString(), refreshToken),
      this.userRepo.updateLastLogin(user.id.toString()),
    ]);

    logger.info(`Login successful: ${user.email}`);

    return {
      user: this.toUserResponse(user),
      accessToken,
      refreshToken,
    };
  }

  // ── REFRESH TOKEN ─────────────────────────────────────────────────────────────
  async refreshToken(token: string): Promise<{ accessToken: string; refreshToken: string }> {
    // 1. Verify JWT signature and expiry
    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token', ErrorCode.INVALID_TOKEN);
    }

    // 2. Verify token exists in DB (not revoked)
    const isStored = await this.userRepo.hasRefreshToken(payload.userId, token);
    if (!isStored) {
      // Possible token reuse — invalidate ALL tokens for this user (family detection)
      logger.warn(`Refresh token reuse detected for user: ${payload.userId}`);
      await this.userRepo.removeAllRefreshTokens(payload.userId);
      throw new UnauthorizedError('Refresh token reuse detected. Please login again.', ErrorCode.INVALID_TOKEN);
    }

    // 3. Get user
    const user = await this.userRepo.findById(payload.userId);
    if (!user) {
      throw new UnauthorizedError('User not found', ErrorCode.USER_NOT_FOUND);
    }

    // 4. Token Rotation: Remove old token, issue new pair
    const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(
      user.id.toString(),
      user.email,
      user.name,
    );

    await Promise.all([
      this.userRepo.removeRefreshToken(payload.userId, token),
      this.userRepo.addRefreshToken(payload.userId, newRefreshToken),
    ]);

    logger.info(`Tokens rotated for user: ${user.email}`);

    return { accessToken, refreshToken: newRefreshToken };
  }

  // ── LOGOUT ────────────────────────────────────────────────────────────────────
  async logout(userId: string, refreshToken: string): Promise<void> {
    // Silently succeed even if token isn't found — idempotent logout
    await this.userRepo.removeRefreshToken(userId, refreshToken);
    logger.info(`User logged out: ${userId}`);
  }

  // ── GOOGLE OAUTH ──────────────────────────────────────────────────────────────
  async googleAuth(dto: GoogleAuthDto): Promise<AuthResponseDto> {
    logger.info(`Google OAuth attempt: ${dto.email}`);

    // 1. Check if user exists by Google ID
    let user = await this.userRepo.findByGoogleId(dto.googleId);

    if (!user) {
      // 2. Check if email already registered with local provider
      const existingUser = await this.userRepo.findByEmail(dto.email);

      if (existingUser && existingUser.provider === 'local') {
        throw new ConflictError(
          'An account with this email already exists. Please login with email and password.',
          ErrorCode.EMAIL_ALREADY_EXISTS,
        );
      }

      // 3. Create new Google user
      user = await this.userRepo.create({
        name: dto.name,
        email: dto.email,
        googleId: dto.googleId,
        profilePicture: dto.profilePicture,
        provider: 'google',
      });

      logger.info(`New user created via Google OAuth: ${user.email}`);
    }

    // 4. Generate tokens
    const { accessToken, refreshToken } = generateTokenPair(
      user.id.toString(),
      user.email,
      user.name,
    );

    // 5. Persist token + update last login
    await Promise.all([
      this.userRepo.addRefreshToken(user.id.toString(), refreshToken),
      this.userRepo.updateLastLogin(user.id.toString()),
    ]);

    return {
      user: this.toUserResponse(user),
      accessToken,
      refreshToken,
    };
  }

  // ── GET PROFILE ───────────────────────────────────────────────────────────────
  async getProfile(userId: string): Promise<UserResponseDto> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found', ErrorCode.USER_NOT_FOUND);
    }
    return this.toUserResponse(user);
  }

  // ── VERIFY GOOGLE ID TOKEN ─────────────────────────────────────────────────────
  async verifyGoogleIdToken(idToken: string): Promise<GoogleAuthDto> {
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: config.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        throw new AppError('Invalid Google token payload', 400, ErrorCode.OAUTH_ERROR);
      }

      if (!payload.email_verified) {
        throw new AppError('Google email is not verified', 400, ErrorCode.OAUTH_EMAIL_NOT_VERIFIED);
      }

      return {
        googleId: payload.sub,
        email: payload.email,
        name: payload.name ?? payload.email.split('@')[0],
        profilePicture: payload.picture ?? undefined,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Google authentication failed', 401, ErrorCode.OAUTH_ERROR);
    }
  }

  // ── PRIVATE: Map Document to Response DTO ─────────────────────────────────────
  private toUserResponse(user: IUserDocument): UserResponseDto {
    return {
      id: user.id.toString(),
      name: user.name,
      email: user.email,
      profilePicture: user.profilePicture,
      provider: user.provider,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

// ─── Singleton Instance ────────────────────────────────────────────────────────
export const authService = new AuthService(userRepository);
