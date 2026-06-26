import OpenAI from 'openai';
import { config } from './env.config';

// ─── OpenAI Client Singleton ───────────────────────────────────────────────────
// A single shared client instance — OpenAI SDK handles connection pooling internally.
export const openaiClient = new OpenAI({
  apiKey: config.OPENAI_API_KEY,
  baseURL: config.OPENAI_BASE_URL,
  maxRetries: 3,         // Auto-retry on rate limits and transient errors
  timeout: 60_000,       // 60 second timeout for long AI responses
});
