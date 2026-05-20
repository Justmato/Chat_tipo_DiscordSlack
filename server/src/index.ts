import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { config } from './config/index.js';
import { connectRedis, redisPub, redisSub } from './redis/index.js';
import { pool } from './db/index.js';
import { setupSocketHandlers } from './socket/handlers.js';

import authRoutes from './routes/auth.js';
import serverRoutes from './routes/servers.js';
import messageRoutes from './routes/messages.js';
import notificationRoutes from './routes/notifications.js';
import uploadRoutes from './routes/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const app = express();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: config.clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  try {
    await connectRedis();
    io.adapter(createAdapter(redisPub, redisSub));
    console.log('Socket.io Redis adapter enabled');
  } catch (err) {
    console.warn('Redis adapter failed, running without horizontal scaling:', err);
  }

  setupSocketHandlers(io);

  app.use(cors({ origin: config.clientUrl, credentials: true }));
  app.use(express.json());
  app.use('/uploads', express.static(path.resolve(config.uploadDir)));

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'degraded' });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/servers', serverRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/upload', uploadRoutes);

  server.listen(config.port, () => {
    console.log(`Nexus Chat API running on http://localhost:${config.port}`);
  });
}

main().catch(console.error);
