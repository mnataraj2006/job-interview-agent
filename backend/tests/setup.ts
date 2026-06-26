// ─── Jest Test Environment Setup ──────────────────────────────────────────────
// Load test environment variables before any test runs
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.MONGODB_URI = 'mongodb://localhost:27017/careerpilot_test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_characters_long';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.GOOGLE_CLIENT_ID = 'test_google_client_id';
process.env.GOOGLE_CLIENT_SECRET = 'test_google_client_secret';
process.env.GOOGLE_CALLBACK_URL = 'http://localhost:5001/api/auth/google/callback';
process.env.FRONTEND_URL = 'http://localhost:3000';
process.env.COOKIE_SECRET = 'test_cookie_secret_key_at_least_16';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '1000'; // High for tests
process.env.AUTH_RATE_LIMIT_MAX = '1000';
process.env.BCRYPT_SALT_ROUNDS = '1'; // Minimal rounds for fast tests

// Cloudinary Mocks
process.env.CLOUDINARY_CLOUD_NAME = 'test_cloudinary_cloud_name';
process.env.CLOUDINARY_API_KEY = 'test_cloudinary_api_key';
process.env.CLOUDINARY_API_SECRET = 'test_cloudinary_api_secret';

// OpenAI Mocks (must start with sk-)
process.env.OPENAI_API_KEY = 'sk-test_openai_api_key';
