import { Server, Socket } from 'socket.io';
import { query } from '../db/index.js';
import { verifyToken, JwtPayload } from '../utils/jwt.js';
import {
  setUserOnline,
  setUserOffline,
  joinChannelPresence,
  leaveChannelPresence,
  getChannelOnlineUsers,
  getOnlineUsers,
} from '../redis/index.js';
import { canAccessChannel, getUserPermissions } from '../services/permissions.js';
import { createNotification, emitNotification } from '../services/notifications.js';

interface AuthenticatedSocket extends Socket {
  user: JwtPayload;
}

export function setupSocketHandlers(io: Server) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string;
    if (!token) return next(new Error('Autenticación requerida'));
    try {
      (socket as AuthenticatedSocket).user = verifyToken(token);
      next();
    } catch {
      next(new Error('Token inválido'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const authSocket = socket as AuthenticatedSocket;
    const { userId, username } = authSocket.user;

    socket.join(`user:${userId}`);
    await setUserOnline(userId, socket.id, { username, status: 'online' });
    await query('UPDATE users SET status = $1 WHERE id = $2', ['online', userId]);

    const onlineUsers = await getOnlineUsers();
    io.emit('presence:global', { onlineUsers });

    socket.on('channel:join', async ({ channelId, serverId }) => {
      if (!(await canAccessChannel(userId, channelId))) return;
      socket.join(`channel:${channelId}`);
      if (serverId) socket.join(`server:${serverId}`);
      await joinChannelPresence(channelId, userId);

      const users = await getChannelOnlineUsers(channelId);
      const userDetails = await getUsersDetails(users);
      io.to(`channel:${channelId}`).emit('presence:channel', { channelId, users: userDetails });
    });

    socket.on('channel:leave', async ({ channelId }) => {
      socket.leave(`channel:${channelId}`);
      await leaveChannelPresence(channelId, userId);
      const users = await getChannelOnlineUsers(channelId);
      const userDetails = await getUsersDetails(users);
      io.to(`channel:${channelId}`).emit('presence:channel', { channelId, users: userDetails });
    });

    socket.on('message:send', async (data, callback) => {
      try {
        const { channelId, content, attachments = [], replyToId } = data;
        if (!content?.trim() && attachments.length === 0) return;

        if (!(await canAccessChannel(userId, channelId))) {
          return callback?.({ error: 'Sin acceso' });
        }

        const channelInfo = await query<{ server_id: string; name: string }>(
          'SELECT server_id, name FROM channels WHERE id = $1',
          [channelId]
        );
        const perms = await getUserPermissions(userId, channelInfo.rows[0].server_id);
        if (!perms.send_messages && !perms.administrator) {
          return callback?.({ error: 'Sin permisos para enviar mensajes' });
        }

        const result = await query(
          `INSERT INTO messages (channel_id, user_id, content, attachments, reply_to_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING *`,
          [channelId, userId, content.trim(), JSON.stringify(attachments), replyToId || null]
        );

        const userResult = await query(
          'SELECT username, avatar_url FROM users WHERE id = $1',
          [userId]
        );

        const row = result.rows[0] as { id: string; channel_id: string; user_id: string; content: string; attachments: unknown; created_at: string };
        const message = {
          ...row,
          username: userResult.rows[0].username,
          avatar_url: userResult.rows[0].avatar_url,
          reactions: [] as { emoji: string; user_id: string; username: string }[],
        };

        io.to(`channel:${channelId}`).emit('message:new', message);
        callback?.({ success: true, message });

        // Notify offline members (mention detection)
        const mentions = content.match(/@(\w+)/g);
        if (mentions) {
          for (const mention of mentions) {
            const mentionedUsername = mention.slice(1);
            const mentioned = await query(
              'SELECT id FROM users WHERE username = $1',
              [mentionedUsername]
            );
            if (mentioned.rows[0] && mentioned.rows[0].id !== userId) {
              const notif = await createNotification(
                mentioned.rows[0].id,
                'mention',
                `${username} te mencionó`,
                content.slice(0, 100),
                { channelId, messageId: message.id }
              );
              emitNotification(io, mentioned.rows[0].id, notif);
            }
          }
        }
      } catch (err) {
        console.error('message:send error:', err);
        callback?.({ error: 'Error al enviar mensaje' });
      }
    });

    socket.on('message:edit', async ({ messageId, content }) => {
      const result = await query(
        `UPDATE messages SET content = $1, edited_at = NOW()
         WHERE id = $2 AND user_id = $3 RETURNING *`,
        [content, messageId, userId]
      );
      if (result.rows[0]) {
        io.to(`channel:${result.rows[0].channel_id}`).emit('message:updated', result.rows[0]);
      }
    });

    socket.on('message:delete', async ({ messageId }) => {
      const result = await query(
        'DELETE FROM messages WHERE id = $1 AND user_id = $2 RETURNING channel_id',
        [messageId, userId]
      );
      if (result.rows[0]) {
        io.to(`channel:${result.rows[0].channel_id}`).emit('message:deleted', { messageId });
      }
    });

    socket.on('typing:start', ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit('typing:start', { channelId, userId, username });
    });

    socket.on('typing:stop', ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit('typing:stop', { channelId, userId });
    });

    socket.on('reaction:toggle', async ({ messageId, emoji, channelId }) => {
      const existing = await query(
        'SELECT 1 FROM message_reactions WHERE message_id = $1 AND user_id = $2 AND emoji = $3',
        [messageId, userId, emoji]
      );

      if (existing.rows.length > 0) {
        await query(
          'DELETE FROM message_reactions WHERE message_id = $1 AND user_id = $2 AND emoji = $3',
          [messageId, userId, emoji]
        );
      } else {
        await query(
          'INSERT INTO message_reactions (message_id, user_id, emoji) VALUES ($1, $2, $3)',
          [messageId, userId, emoji]
        );
      }

      const reactions = await query(
        `SELECT mr.emoji, mr.user_id, u.username FROM message_reactions mr
         JOIN users u ON u.id = mr.user_id WHERE mr.message_id = $1`,
        [messageId]
      );

      io.to(`channel:${channelId}`).emit('reaction:updated', { messageId, reactions: reactions.rows });
    });

    socket.on('status:update', async ({ status, statusMessage }) => {
      await query(
        'UPDATE users SET status = $1, status_message = $2 WHERE id = $3',
        [status, statusMessage, userId]
      );
      await setUserOnline(userId, socket.id, { username, status });
      io.emit('presence:status', { userId, status, statusMessage });
    });

    socket.on('disconnect', async () => {
      await setUserOffline(userId);
      await query('UPDATE users SET status = $1 WHERE id = $2', ['offline', userId]);
      const onlineUsers = await getOnlineUsers();
      io.emit('presence:global', { onlineUsers });
    });
  });
}

async function getUsersDetails(userIds: string[]) {
  if (userIds.length === 0) return [];
  const result = await query(
    `SELECT id, username, avatar_url, status, status_message FROM users WHERE id = ANY($1)`,
    [userIds]
  );
  return result.rows;
}
