import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { QueueFactory } from './bullmq.config';
import { Router, Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const setupBullBoard = (): Router => {
  logger.info('BullBoard: Setting up monitoring dashboard for queues...');
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath('/admin/queues');

  const queues = QueueFactory.getAllQueues();
  const adapters = queues.map((q) => new BullMQAdapter(q));

  createBullBoard({
    queues: adapters,
    serverAdapter: serverAdapter,
  });

  const router = serverAdapter.getRouter();

  // Basic admin validation middleware
  const adminAuth = (req: Request, res: Response, next: NextFunction) => {
    // In development mode, allow direct access without key for local convenience
    if (process.env.NODE_ENV === 'development') {
      return next();
    }

    const adminKey = req.query.adminKey || req.headers['x-admin-key'];
    const expectedKey = process.env.ADMIN_DASHBOARD_KEY || 'careerpilot-secret-key';
    
    if (adminKey === expectedKey) {
      return next();
    }
    
    res.status(403).json({ 
      success: false, 
      message: 'Forbidden. Admin credentials required to access the monitoring dashboard.' 
    });
  };

  const protectedRouter = Router();
  // Mount validation check before routing to Bull Board UI
  protectedRouter.use(adminAuth, router);

  return protectedRouter;
};
export default setupBullBoard;
