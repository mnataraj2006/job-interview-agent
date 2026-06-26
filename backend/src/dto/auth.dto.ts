import { AuthProvider } from '../types/global.types';

// ─── Register DTO ──────────────────────────────────────────────────────────────
export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

// ─── Login DTO ─────────────────────────────────────────────────────────────────
export interface LoginDto {
  email: string;
  password: string;
}

// ─── Refresh Token DTO ────────────────────────────────────────────────────────
export interface RefreshTokenDto {
  refreshToken: string;
}

// ─── Logout DTO ───────────────────────────────────────────────────────────────
export interface LogoutDto {
  refreshToken: string;
}

// ─── Google OAuth DTO ─────────────────────────────────────────────────────────
export interface GoogleAuthDto {
  googleId: string;
  email: string;
  name: string;
  profilePicture?: string;
}

// ─── Response DTOs ─────────────────────────────────────────────────────────────
export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  profilePicture: string | null;
  provider: AuthProvider;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthResponseDto {
  user: UserResponseDto;
  accessToken: string;
  refreshToken: string;
}

export interface TokenResponseDto {
  accessToken: string;
  refreshToken: string;
}

// ─── Create User DTO (internal) ────────────────────────────────────────────────
export interface CreateUserDto {
  name: string;
  email: string;
  passwordHash?: string;
  googleId?: string;
  profilePicture?: string;
  provider: AuthProvider;
}

// ─── Update User DTO (internal) ────────────────────────────────────────────────
export interface UpdateUserDto {
  name?: string;
  profilePicture?: string;
  refreshTokens?: string[];
}
