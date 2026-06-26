import { UserModel, IUserDocument } from '../models/user.model';
import { CreateUserDto, UpdateUserDto } from '../dto/auth.dto';
import { IUserRepository } from './IUserRepository';

// ─── MongoDB User Repository ───────────────────────────────────────────────────
// Concrete implementation of IUserRepository using Mongoose.
// All Mongoose-specific logic is isolated here.
export class UserRepository implements IUserRepository {

  // ── Find by ID (no sensitive fields) ────────────────────────────────────────
  async findById(id: string): Promise<IUserDocument | null> {
    return UserModel.findById(id).exec();
  }

  // ── Find by Email (no sensitive fields) ─────────────────────────────────────
  async findByEmail(email: string): Promise<IUserDocument | null> {
    return UserModel.findOne({ email: email.toLowerCase(), isActive: true }).exec();
  }

  // ── Find by Email WITH password (for login) ──────────────────────────────────
  async findByEmailWithPassword(email: string): Promise<IUserDocument | null> {
    return UserModel
      .findOne({ email: email.toLowerCase(), isActive: true })
      .select('+password')
      .exec();
  }

  // ── Find by Email WITH refresh tokens (for refresh/logout) ───────────────────
  async findByEmailWithTokens(email: string): Promise<IUserDocument | null> {
    return UserModel
      .findOne({ email: email.toLowerCase(), isActive: true })
      .select('+refreshTokens')
      .exec();
  }

  // ── Find by Google ID ────────────────────────────────────────────────────────
  async findByGoogleId(googleId: string): Promise<IUserDocument | null> {
    return UserModel.findOne({ googleId, isActive: true }).exec();
  }

  // ── Find by ID WITH refresh tokens ───────────────────────────────────────────
  async findByIdWithTokens(id: string): Promise<IUserDocument | null> {
    return UserModel
      .findById(id)
      .select('+refreshTokens')
      .exec();
  }

  // ── Create New User ──────────────────────────────────────────────────────────
  async create(data: CreateUserDto): Promise<IUserDocument> {
    const user = new UserModel({
      name: data.name,
      email: data.email.toLowerCase(),
      password: data.passwordHash,
      googleId: data.googleId,
      profilePicture: data.profilePicture ?? null,
      provider: data.provider,
      refreshTokens: [],
    });

    return user.save();
  }

  // ── Update User ──────────────────────────────────────────────────────────────
  async update(id: string, data: UpdateUserDto): Promise<IUserDocument | null> {
    return UserModel
      .findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true })
      .exec();
  }

  // ── Add Refresh Token (multi-device support) ─────────────────────────────────
  async addRefreshToken(userId: string, token: string): Promise<void> {
    await UserModel.findByIdAndUpdate(
      userId,
      { $addToSet: { refreshTokens: token } }, // $addToSet prevents duplicates
    ).exec();
  }

  // ── Remove Specific Refresh Token ────────────────────────────────────────────
  async removeRefreshToken(userId: string, token: string): Promise<void> {
    await UserModel.findByIdAndUpdate(
      userId,
      { $pull: { refreshTokens: token } },
    ).exec();
  }

  // ── Remove All Refresh Tokens (full logout) ──────────────────────────────────
  async removeAllRefreshTokens(userId: string): Promise<void> {
    await UserModel.findByIdAndUpdate(
      userId,
      { $set: { refreshTokens: [] } },
    ).exec();
  }

  // ── Check if Refresh Token Exists (token validation) ─────────────────────────
  async hasRefreshToken(userId: string, token: string): Promise<boolean> {
    const user = await UserModel
      .findOne({ _id: userId, refreshTokens: token })
      .select('_id')
      .lean()
      .exec();
    return user !== null;
  }

  // ── Check Email Existence ────────────────────────────────────────────────────
  async existsByEmail(email: string): Promise<boolean> {
    const count = await UserModel
      .countDocuments({ email: email.toLowerCase() })
      .exec();
    return count > 0;
  }

  // ── Update Last Login Timestamp ───────────────────────────────────────────────
  async updateLastLogin(userId: string): Promise<void> {
    await UserModel.findByIdAndUpdate(
      userId,
      { $set: { lastLoginAt: new Date() } },
    ).exec();
  }
}

// ─── Singleton Instance ────────────────────────────────────────────────────────
export const userRepository = new UserRepository();
