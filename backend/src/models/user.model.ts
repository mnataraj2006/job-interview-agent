import mongoose, { Document, Schema, Model } from 'mongoose';
import { AuthProvider } from '../types/global.types';

// ─── Interface ─────────────────────────────────────────────────────────────────
export interface IUser {
  name: string;
  email: string;
  password?: string;          // Undefined for OAuth users
  profilePicture: string | null;
  provider: AuthProvider;
  googleId?: string;
  refreshTokens: string[];    // Array supports multi-device login
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  _id: mongoose.Types.ObjectId;
  toSafeObject(): SafeUser;
}

// ─── Safe User Type (no sensitive fields) ─────────────────────────────────────
export interface SafeUser {
  id: string;
  name: string;
  email: string;
  profilePicture: string | null;
  provider: AuthProvider;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Mongoose Schema ───────────────────────────────────────────────────────────
const UserSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },

    password: {
      type: String,
      minlength: [60, 'Password hash must be a valid bcrypt hash'],
      select: false, // Never returned in queries by default
    },

    profilePicture: {
      type: String,
      default: null,
    },

    provider: {
      type: String,
      enum: ['local', 'google'],
      required: true,
      default: 'local',
    },

    googleId: {
      type: String,
      sparse: true,  // Allows null but enforces uniqueness when set
      unique: true,
      index: true,
    },

    refreshTokens: {
      type: [String],
      default: [],
      select: false, // Excluded from normal queries for security
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        // Never expose sensitive fields in JSON serialization
        delete ret['password'];
        delete ret['refreshTokens'];
        delete ret['__v'];
        ret['id'] = (ret['_id'] as mongoose.Types.ObjectId).toString();
        delete ret['_id'];
        return ret;
      },
    },
  },
);

// ─── Compound Indexes ──────────────────────────────────────────────────────────
UserSchema.index({ email: 1, isActive: 1 });
UserSchema.index({ provider: 1, createdAt: -1 });

// ─── Instance Methods ──────────────────────────────────────────────────────────
UserSchema.methods.toSafeObject = function (): SafeUser {
  return {
    id: (this._id as mongoose.Types.ObjectId).toString(),
    name: this.name,
    email: this.email,
    profilePicture: this.profilePicture,
    provider: this.provider,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

// ─── Model ─────────────────────────────────────────────────────────────────────
export const UserModel: Model<IUserDocument> = mongoose.model<IUserDocument>('User', UserSchema);
