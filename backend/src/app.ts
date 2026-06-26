import 'express-async-errors'; // Must be imported before express
import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';

import { config } from './config/env.config';
import { connectDatabase } from './config/database.config';
import { swaggerSpec } from './config/swagger.config';
import './config/passport.config'; // Initialize passport strategies

import routes from './routes/index';
import { globalRateLimiter } from './middleware/rateLimit.middleware';
import { globalErrorHandler, notFoundHandler } from './middleware/errorHandler.middleware';
import { logger } from './utils/logger';
import path from 'path';

// Background Job Processing Imports
import { jobService } from './services/job.service';
import { WorkerManager } from './workers';
import { setupBullBoard } from './config/bullboard.config';
import { closeRedisConnection } from './config/redis.config';
import { QueueFactory } from './config/bullmq.config';


// ─── Express Application ───────────────────────────────────────────────────────
const app: Application = express();

// ─── Security Middleware ───────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],  // For Swagger UI
        imgSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false, // Required for Swagger UI
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  }),
);

// ─── CORS ──────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        config.FRONTEND_URL,
        'http://localhost:3000',
        'http://localhost:5173',
      ];

      // Allow requests with no origin (mobile apps, Postman, curl)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true, // Required for HttpOnly cookies
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    maxAge: 86400, // Pre-flight cache 24 hours
  }),
);

// ─── Body Parsers ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));           // Prevent large payload attacks
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser(config.COOKIE_SECRET));

// ─── Global Rate Limiter ───────────────────────────────────────────────────────
app.use(globalRateLimiter);

// ─── Trust Proxy (for accurate IP behind Render/Vercel) ───────────────────────
app.set('trust proxy', 1);

// ─── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'CareerPilot API is running',
    data: {
      status: 'healthy',
      environment: config.NODE_ENV,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    },
  });
});

// ─── Swagger Documentation ─────────────────────────────────────────────────────
if (config.NODE_ENV !== 'production') {
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'CareerPilot API Docs',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
      },
    }),
  );

  app.get('/api/docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  logger.info(`📚 Swagger docs: http://localhost:${config.PORT}/api/docs`);
}

// ─── API Routes ────────────────────────────────────────────────────────────────
app.use('/api', routes);

// Serve static files from public/ reports folder (mock pdfs/html)
app.use('/public', express.static(path.join(__dirname, '../public')));

// ─── 404 Handler ──────────────────────────────────────────────────────────────
app.use(notFoundHandler);

// ─── Global Error Handler ──────────────────────────────────────────────────────
// Must be last middleware registered
app.use(globalErrorHandler);

// ─── Database Connection + Server Start ───────────────────────────────────────
const startServer = async () => {
  await connectDatabase();

  // 1. Initialize BullMQ queues
  jobService.initializeQueues();

  // 2. Start background worker loops
  if (process.env.RUN_WORKERS_IN_APP !== 'false') {
    WorkerManager.startAll();
  } else {
    logger.info('BullMQ: Background worker loops disabled in this process (RUN_WORKERS_IN_APP=false).');
  }

  // 3. Mount admin monitoring panel
  app.use('/admin/queues', setupBullBoard());
  logger.info(`📊 Queue Dashboard: http://localhost:${config.PORT}/admin/queues`);

  const server = app.listen(config.PORT, () => {
    logger.info(`🚀 CareerPilot API running on port ${config.PORT}`);
    logger.info(`📌 Environment: ${config.NODE_ENV}`);
    logger.info(`🔗 Health check: http://localhost:${config.PORT}/health`);
  });

  // ── Graceful Shutdown ────────────────────────────────────────────────────────
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received. Starting graceful shutdown...`);
    server.close(async () => {
      logger.info('HTTP server closed.');

      // Gracefully stop background workers
      await WorkerManager.stopAll();

      // Gracefully close BullMQ queues
      await QueueFactory.closeAllQueues();

      // Close Redis client connection pool
      await closeRedisConnection();

      const { closeDatabaseConnection } = await import('./config/database.config');
      await closeDatabaseConnection();
      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // ── Unhandled Rejections ─────────────────────────────────────────────────────
  process.on('unhandledRejection', (reason: Error) => {
    logger.error('Unhandled Promise Rejection:', reason);
    shutdown('unhandledRejection');
  });

  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception:', error);
    shutdown('uncaughtException');
  });
};

startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});

export default app;
