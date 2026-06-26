import winston from 'winston';
import path from 'path';

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

// ─── Custom Console Format ─────────────────────────────────────────────────────
const consoleFormat = printf(({ level, message, timestamp: ts, stack }) => {
  const base = `${ts} [${level}]: ${message}`;
  return stack ? `${base}\n${stack}` : base;
});

// ─── Log Directory ─────────────────────────────────────────────────────────────
const LOG_DIR = path.join(process.cwd(), 'logs');

// ─── Winston Logger Instance ───────────────────────────────────────────────────
export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    json(),
  ),
  defaultMeta: { service: 'careerpilot-backend' },
  transports: [
    // ── Error-only file ──────────────────────────────────────────────────────
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'error.log'),
      level: 'error',
      maxsize: 5 * 1024 * 1024, // 5MB
      maxFiles: 5,
    }),
    // ── Combined file ────────────────────────────────────────────────────────
    new winston.transports.File({
      filename: path.join(LOG_DIR, 'combined.log'),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
    }),
  ],
  // Don't exit on unhandled exceptions — let process managers handle it
  exitOnError: false,
});

// ─── Console Transport (Non-production) ───────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'HH:mm:ss' }),
        errors({ stack: true }),
        consoleFormat,
      ),
    }),
  );
}

// ─── Stream for Morgan HTTP Logging ───────────────────────────────────────────
export const morganStream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};
