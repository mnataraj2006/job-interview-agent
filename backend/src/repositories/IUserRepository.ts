import { IUserDocument } from '../models/user.model';
import { CreateUserDto, UpdateUserDto } from '../dto/auth.dto';

// ─── User Repository Interface ─────────────────────────────────────────────────
// This interface lives in the domain layer — the concrete implementation
// (MongoDB) lives in the repository file. Swap DB providers without changing
// service or controller code.
export interface IUserRepository {
  findById(id: string): Promise<IUserDocument | null>;
  findByEmail(email: string): Promise<IUserDocument | null>;
  findByEmailWithPassword(email: string): Promise<IUserDocument | null>;
  findByEmailWithTokens(email: string): Promise<IUserDocument | null>;
  findByGoogleId(googleId: string): Promise<IUserDocument | null>;
  findByIdWithTokens(id: string): Promise<IUserDocument | null>;
  create(data: CreateUserDto): Promise<IUserDocument>;
  update(id: string, data: UpdateUserDto): Promise<IUserDocument | null>;
  addRefreshToken(userId: string, token: string): Promise<void>;
  removeRefreshToken(userId: string, token: string): Promise<void>;
  removeAllRefreshTokens(userId: string): Promise<void>;
  hasRefreshToken(userId: string, token: string): Promise<boolean>;
  existsByEmail(email: string): Promise<boolean>;
  updateLastLogin(userId: string): Promise<void>;
}
