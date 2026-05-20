import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { canAccessChannel } from '../services/permissions.js';

const router = Router();
router.use(authMiddleware);

router.get('/channel/:channelId', async (req: AuthRequest, res) => {
  const { channelId } = req.params;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
  const before = req.query.before as string | undefined;

  if (!(await canAccessChannel(req.user!.userId, String(channelId)))) {
    return res.status(403).json({ error: 'Sin acceso al canal' });
  }

  let sql = `
    SELECT m.*, u.username, u.avatar_url,
           (SELECT json_agg(json_build_object('emoji', mr.emoji, 'user_id', mr.user_id, 'username', u2.username))
            FROM message_reactions mr JOIN users u2 ON u2.id = mr.user_id
            WHERE mr.message_id = m.id) as reactions
    FROM messages m
    JOIN users u ON u.id = m.user_id
    WHERE m.channel_id = $1`;
  const params: unknown[] = [channelId];

  if (before) {
    sql += ` AND m.created_at < (SELECT created_at FROM messages WHERE id = $2)`;
    params.push(before);
  }

  sql += ` ORDER BY m.created_at DESC LIMIT $${params.length + 1}`;
  params.push(limit);

  const result = await query(sql, params);
  res.json(result.rows.reverse());
});

router.get('/search', async (req: AuthRequest, res) => {
  const { q, serverId, channelId } = req.query;
  if (!q || typeof q !== 'string' || q.length < 2) {
    return res.status(400).json({ error: 'Búsqueda mínima de 2 caracteres' });
  }

  let sql = `
    SELECT m.id, m.content, m.created_at, m.channel_id, c.name as channel_name,
           c.server_id, s.name as server_name, u.username, u.avatar_url
    FROM messages m
    JOIN channels c ON c.id = m.channel_id
    JOIN servers s ON s.id = c.server_id
    JOIN users u ON u.id = m.user_id
    JOIN server_members sm ON sm.server_id = s.id AND sm.user_id = $1
    WHERE m.content ILIKE $2`;
  const params: unknown[] = [req.user!.userId, `%${q}%`];

  if (serverId) {
    sql += ` AND c.server_id = $${params.length + 1}`;
    params.push(serverId);
  }
  if (channelId) {
    sql += ` AND m.channel_id = $${params.length + 1}`;
    params.push(channelId);
  }

  sql += ' ORDER BY m.created_at DESC LIMIT 30';
  const result = await query(sql, params);
  res.json(result.rows);
});

router.patch('/:messageId', async (req: AuthRequest, res) => {
  const { content } = req.body;
  const result = await query(
    `UPDATE messages SET content = $1, edited_at = NOW()
     WHERE id = $2 AND user_id = $3
     RETURNING *`,
    [content, req.params.messageId, req.user!.userId]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Mensaje no encontrado' });
  res.json(result.rows[0]);
});

router.delete('/:messageId', async (req: AuthRequest, res) => {
  const result = await query(
    'DELETE FROM messages WHERE id = $1 AND user_id = $2 RETURNING channel_id',
    [req.params.messageId, req.user!.userId]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Mensaje no encontrado' });
  res.json({ success: true, channelId: result.rows[0].channel_id });
});

router.post('/:messageId/reactions', async (req: AuthRequest, res) => {
  const { emoji } = req.body;
  if (!emoji) return res.status(400).json({ error: 'Emoji requerido' });

  await query(
    `INSERT INTO message_reactions (message_id, user_id, emoji)
     VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [req.params.messageId, req.user!.userId, emoji]
  );

  const reactions = await query(
    `SELECT mr.emoji, mr.user_id, u.username FROM message_reactions mr
     JOIN users u ON u.id = mr.user_id WHERE mr.message_id = $1`,
    [req.params.messageId]
  );
  res.json(reactions.rows);
});

router.delete('/:messageId/reactions/:emoji', async (req: AuthRequest, res) => {
  await query(
    'DELETE FROM message_reactions WHERE message_id = $1 AND user_id = $2 AND emoji = $3',
    [req.params.messageId, req.user!.userId, decodeURIComponent(String(req.params.emoji))]
  );
  res.json({ success: true });
});

export default router;
