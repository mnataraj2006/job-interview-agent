import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken, extractBearerToken } from '../../src/utils/jwt.util';

describe('JWT Utilities', () => {
  const payload = { userId: 'abc123', email: 'test@example.com', name: 'Test User' };

  describe('generateAccessToken()', () => {
    it('should generate a valid JWT access token', () => {
      const token = generateAccessToken(payload);
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });
  });

  describe('verifyAccessToken()', () => {
    it('should decode a valid access token', () => {
      const token = generateAccessToken(payload);
      const decoded = verifyAccessToken(token);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.name).toBe(payload.name);
    });

    it('should throw on tampered token', () => {
      const token = generateAccessToken(payload);
      const tampered = token.slice(0, -5) + 'XXXXX';
      expect(() => verifyAccessToken(tampered)).toThrow();
    });
  });

  describe('generateRefreshToken()', () => {
    it('should generate a valid refresh token', () => {
      const token = generateRefreshToken({ userId: payload.userId });
      expect(typeof token).toBe('string');
    });
  });

  describe('verifyRefreshToken()', () => {
    it('should decode a valid refresh token', () => {
      const token = generateRefreshToken({ userId: payload.userId });
      const decoded = verifyRefreshToken(token);
      expect(decoded.userId).toBe(payload.userId);
    });
  });

  describe('extractBearerToken()', () => {
    it('should extract token from valid Authorization header', () => {
      const token = extractBearerToken('Bearer mytoken123');
      expect(token).toBe('mytoken123');
    });

    it('should return null for missing header', () => {
      expect(extractBearerToken(undefined)).toBeNull();
    });

    it('should return null for non-Bearer scheme', () => {
      expect(extractBearerToken('Basic sometoken')).toBeNull();
    });
  });
});
