import { query } from '../db/index.js';
import type { Server as SocketServer } from 'socket.io';

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  body?: string,
  data?: Record<string, unknown>
) {
  const result = await query(
    `INSERT INTO notifications (user_id, type, title, body, data)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, type, title, body || null, JSON.stringify(data || {})]
  );
  return result.rows[0];
}

export function emitNotification(io: SocketServer, userId: string, notification: unknown) {
  io.to(`user:${userId}`).emit('notification:new', notification);
}
