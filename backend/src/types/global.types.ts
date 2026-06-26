import { Request } from 'express';

// ─── Express Global Augmentation ──────────────────────────────────────────────
// Express.User is the base type for req.user (set by Passport and our middleware).
// We augment it to include all possible user fields across providers.
declare global {
  namespace Express {
    interface User {
      userId?: string;
      email?: string;
      name?: string;
      googleId?: string;
      profilePicture?: string | null;
    }
  }
}

// ─── Authenticated User Payload ────────────────────────────────────────────────
// Used internally in middleware/services when user is guaranteed to be present
export interface AuthenticatedUser {
  userId: string;
  email: string;
  name: string;
}

// ─── Auth Provider ─────────────────────────────────────────────────────────────
export type AuthProvider = 'local' | 'google';

// ─── Authenticated Request ─────────────────────────────────────────────────────
// Use this type for route handlers that require authentication
export interface AuthenticatedRequest extends Request {
  user: Express.User & AuthenticatedUser;
}

// ─── Google Profile ────────────────────────────────────────────────────────────
export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  profilePicture: string | null;
}

// ─── API Response Types ────────────────────────────────────────────────────────
export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errorCode: string;
  details?: Record<string, string[]>;
}

// ─── Pagination ────────────────────────────────────────────────────────────────
export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: Record<string, 1 | -1>;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
