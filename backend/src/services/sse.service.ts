import { Response } from 'express';
import { logger } from '../utils/logger';

class SseService {
  // Store active client connections: userId -> Array of Express response objects
  private clients: Map<string, Response[]> = new Map();

  /**
   * Registers a client connection for SSE updates.
   */
  register(userId: string, res: Response): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      // Allow CORS for SSE
      'Access-Control-Allow-Origin': '*',
    });

    // Send initial heart beat / connection confirmation
    res.write(`event: connected\ndata: ${JSON.stringify({ connected: true, timestamp: new Date() })}\n\n`);

    if (!this.clients.has(userId)) {
      this.clients.set(userId, []);
    }
    this.clients.get(userId)!.push(res);

    logger.debug(`SSE: Registered connection for user ${userId}. Total user connections: ${this.clients.get(userId)!.length}`);

    // Handle client disconnect
    res.on('close', () => {
      this.unregister(userId, res);
    });
  }

  /**
   * Unregisters a client connection.
   */
  private unregister(userId: string, res: Response): void {
    const userConnections = this.clients.get(userId);
    if (userConnections) {
      const index = userConnections.indexOf(res);
      if (index !== -1) {
        userConnections.splice(index, 1);
        logger.debug(`SSE: Closed connection for user ${userId}. Remaining user connections: ${userConnections.length}`);
      }
      if (userConnections.length === 0) {
        this.clients.delete(userId);
        logger.debug(`SSE: Removed all connections for user ${userId}`);
      }
    }
  }

  /**
   * Sends an SSE message to all active connections of a specific user.
   */
  async sendToUser(userId: string, eventName: string, data: any): Promise<void> {
    const userConnections = this.clients.get(userId);
    if (!userConnections || userConnections.length === 0) {
      logger.debug(`SSE: No active connections for user ${userId}. Message "${eventName}" not sent.`);
      return;
    }

    const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;

    userConnections.forEach((res, index) => {
      try {
        res.write(payload);
      } catch (err) {
        logger.error(`SSE: Failed to write message to user ${userId} connection index ${index}`, err);
      }
    });
  }

  /**
   * Broadcasts a heartbeat signal to all connected clients to keep connections alive.
   */
  startHeartbeatInterval(intervalMs: number = 30000): NodeJS.Timeout {
    return setInterval(() => {
      const payload = `event: heartbeat\ndata: ${JSON.stringify({ ping: true })}\n\n`;
      this.clients.forEach((connections, userId) => {
        connections.forEach((res) => {
          try {
            res.write(payload);
          } catch (err) {
            logger.warn(`SSE: Heartbeat failed for user ${userId}`, err);
          }
        });
      });
    }, intervalMs);
  }
}

export const sseService = new SseService();
export default sseService;
