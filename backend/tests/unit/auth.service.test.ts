import { AuthService } from '../../src/services/auth.service';
import { IUserRepository } from '../../src/repositories/IUserRepository';
import { IUserDocument } from '../../src/models/user.model';
import { ConflictError, UnauthorizedError } from '../../src/types/errors.types';
import { hashPassword } from '../../src/utils/password.util';

// ─── Mock Repository ───────────────────────────────────────────────────────────
const createMockUserRepository = (): jest.Mocked<IUserRepository> => ({
  findById: jest.fn(),
  findByEmail: jest.fn(),
  findByEmailWithPassword: jest.fn(),
  findByEmailWithTokens: jest.fn(),
  findByGoogleId: jest.fn(),
  findByIdWithTokens: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  addRefreshToken: jest.fn(),
  removeRefreshToken: jest.fn(),
  removeAllRefreshTokens: jest.fn(),
  hasRefreshToken: jest.fn(),
  existsByEmail: jest.fn(),
  updateLastLogin: jest.fn(),
});

// ─── Helpers ───────────────────────────────────────────────────────────────────
const createMockUser = (overrides: Partial<IUserDocument> = {}): IUserDocument => ({
  _id: { toString: () => 'user_123' } as unknown as IUserDocument['_id'],
  id: 'user_123',
  name: 'John Doe',
  email: 'john@example.com',
  provider: 'local',
  profilePicture: null,
  refreshTokens: [],
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  toSafeObject: jest.fn(),
  ...overrides,
} as unknown as IUserDocument);

// ─── Tests ─────────────────────────────────────────────────────────────────────
describe('AuthService', () => {
  let authService: AuthService;
  let mockRepo: jest.Mocked<IUserRepository>;

  beforeEach(() => {
    mockRepo = createMockUserRepository();
    authService = new AuthService(mockRepo);
    jest.clearAllMocks();
  });

  // ── Register ────────────────────────────────────────────────────────────────
  describe('register()', () => {
    const registerDto = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'SecurePass123!',
    };

    it('should register a new user and return tokens', async () => {
      mockRepo.existsByEmail.mockResolvedValue(false);
      mockRepo.create.mockResolvedValue(createMockUser());
      mockRepo.addRefreshToken.mockResolvedValue(undefined);

      const result = await authService.register(registerDto);

      expect(mockRepo.existsByEmail).toHaveBeenCalledWith(registerDto.email);
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: registerDto.name,
          email: registerDto.email,
          provider: 'local',
        }),
      );
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.email).toBe(registerDto.email);
    });

    it('should throw ConflictError if email already exists', async () => {
      mockRepo.existsByEmail.mockResolvedValue(true);

      await expect(authService.register(registerDto)).rejects.toThrow(ConflictError);
      expect(mockRepo.create).not.toHaveBeenCalled();
    });
  });

  // ── Login ───────────────────────────────────────────────────────────────────
  describe('login()', () => {
    it('should login with valid credentials', async () => {
      const passwordHash = await hashPassword('SecurePass123!');
      const mockUser = createMockUser({ password: passwordHash } as Partial<IUserDocument>);

      mockRepo.findByEmailWithPassword.mockResolvedValue(mockUser);
      mockRepo.addRefreshToken.mockResolvedValue(undefined);
      mockRepo.updateLastLogin.mockResolvedValue(undefined);

      const result = await authService.login({
        email: 'john@example.com',
        password: 'SecurePass123!',
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw UnauthorizedError for non-existent user', async () => {
      mockRepo.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        authService.login({ email: 'noone@example.com', password: 'pass' }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for wrong password', async () => {
      const passwordHash = await hashPassword('CorrectPass123!');
      const mockUser = createMockUser({ password: passwordHash } as Partial<IUserDocument>);
      mockRepo.findByEmailWithPassword.mockResolvedValue(mockUser);

      await expect(
        authService.login({ email: 'john@example.com', password: 'WrongPass123!' }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for Google account trying to use password login', async () => {
      const mockUser = createMockUser({ provider: 'google' });
      mockRepo.findByEmailWithPassword.mockResolvedValue(mockUser);

      await expect(
        authService.login({ email: 'john@example.com', password: 'any' }),
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  // ── Refresh Token ────────────────────────────────────────────────────────────
  describe('refreshToken()', () => {
    it('should throw UnauthorizedError for invalid token', async () => {
      await expect(authService.refreshToken('invalid.token.here')).rejects.toThrow(
        UnauthorizedError,
      );
    });

    it('should detect token reuse and revoke all tokens', async () => {
      // Create a real refresh token
      const { generateRefreshToken } = await import('../../src/utils/jwt.util');
      const token = generateRefreshToken({ userId: 'user_123' });

      // Simulate token not found in DB (reuse attack)
      mockRepo.hasRefreshToken.mockResolvedValue(false);

      await expect(authService.refreshToken(token)).rejects.toThrow(UnauthorizedError);
      expect(mockRepo.removeAllRefreshTokens).toHaveBeenCalledWith('user_123');
    });
  });

  // ── Logout ───────────────────────────────────────────────────────────────────
  describe('logout()', () => {
    it('should remove refresh token on logout', async () => {
      mockRepo.removeRefreshToken.mockResolvedValue(undefined);

      await authService.logout('user_123', 'some-refresh-token');

      expect(mockRepo.removeRefreshToken).toHaveBeenCalledWith('user_123', 'some-refresh-token');
    });
  });

  // ── Get Profile ──────────────────────────────────────────────────────────────
  describe('getProfile()', () => {
    it('should return user profile for valid user ID', async () => {
      mockRepo.findById.mockResolvedValue(createMockUser());

      const profile = await authService.getProfile('user_123');

      expect(profile.id).toBe('user_123');
      expect(profile.email).toBe('john@example.com');
    });

    it('should throw NotFoundError for non-existent user', async () => {
      mockRepo.findById.mockResolvedValue(null);

      const { NotFoundError } = await import('../../src/types/errors.types');
      await expect(authService.getProfile('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });
});
