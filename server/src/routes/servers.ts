import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { getUserPermissions } from '../services/permissions.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  const result = await query(
    `SELECT s.*, sm.role_id, r.name as role_name, r.color as role_color
     FROM servers s
     JOIN server_members sm ON sm.server_id = s.id
     LEFT JOIN roles r ON r.id = sm.role_id
     WHERE sm.user_id = $1
     ORDER BY s.name`,
    [req.user!.userId]
  );
  res.json(result.rows);
});

router.post('/', async (req: AuthRequest, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre requerido' });

  const serverResult = await query(
    `INSERT INTO servers (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *`,
    [name, description || null, req.user!.userId]
  );
  const server = serverResult.rows[0];

  await query(
    `INSERT INTO roles (server_id, name, color, permissions, position, is_default)
     VALUES ($1, 'Admin', '#e74c3c', '{"send_messages": true, "manage_channels": true, "manage_server": true, "kick_members": true, "administrator": true}', 100, false),
            ($1, 'Miembro', '#3498db', '{"send_messages": true, "manage_channels": false, "manage_server": false, "kick_members": false, "administrator": false}', 0, true)`,
    [server.id]
  );

  const adminRole = await query<{ id: string }>(
    `SELECT id FROM roles WHERE server_id = $1 AND name = 'Admin'`,
    [server.id]
  );

  await query(
    `INSERT INTO server_members (server_id, user_id, role_id) VALUES ($1, $2, $3)`,
    [server.id, req.user!.userId, adminRole.rows[0].id]
  );

  await query(
    `INSERT INTO channels (server_id, name, position, topic) VALUES ($1, 'general', 0, 'Canal principal')`,
    [server.id]
  );

  res.status(201).json(server);
});

router.get('/:serverId', async (req: AuthRequest, res) => {
  const result = await query(
    `SELECT s.* FROM servers s
     JOIN server_members sm ON sm.server_id = s.id
     WHERE s.id = $1 AND sm.user_id = $2`,
    [req.params.serverId, req.user!.userId]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Servidor no encontrado' });
  res.json(result.rows[0]);
});

router.get('/:serverId/channels', async (req: AuthRequest, res) => {
  const member = await query(
    'SELECT 1 FROM server_members WHERE server_id = $1 AND user_id = $2',
    [req.params.serverId, req.user!.userId]
  );
  if (member.rows.length === 0) return res.status(403).json({ error: 'Sin acceso' });

  const channels = await query(
    'SELECT * FROM channels WHERE server_id = $1 ORDER BY position, name',
    [req.params.serverId]
  );
  res.json(channels.rows);
});

router.post('/:serverId/channels', async (req: AuthRequest, res) => {
  const perms = await getUserPermissions(req.user!.userId, String(req.params.serverId));
  if (!perms.manage_channels && !perms.administrator) {
    return res.status(403).json({ error: 'Sin permisos' });
  }

  const { name, type = 'text', topic } = req.body;
  const result = await query(
    `INSERT INTO channels (server_id, name, type, topic)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [req.params.serverId, name, type, topic || null]
  );
  res.status(201).json(result.rows[0]);
});

router.get('/:serverId/members', async (req: AuthRequest, res) => {
  const result = await query(
    `SELECT u.id, u.username, u.avatar_url, u.status, u.status_message,
            sm.nickname, r.name as role_name, r.color as role_color, r.permissions
     FROM server_members sm
     JOIN users u ON u.id = sm.user_id
     LEFT JOIN roles r ON r.id = sm.role_id
     WHERE sm.server_id = $1
     ORDER BY r.position DESC, u.username`,
    [req.params.serverId]
  );
  res.json(result.rows);
});

router.get('/:serverId/roles', async (req: AuthRequest, res) => {
  const result = await query(
    'SELECT * FROM roles WHERE server_id = $1 ORDER BY position DESC',
    [req.params.serverId]
  );
  res.json(result.rows);
});

router.patch('/:serverId/members/:userId/role', async (req: AuthRequest, res) => {
  const perms = await getUserPermissions(req.user!.userId, String(req.params.serverId));
  if (!perms.manage_server && !perms.administrator) {
    return res.status(403).json({ error: 'Sin permisos' });
  }

  const { roleId } = req.body;
  const result = await query(
    `UPDATE server_members SET role_id = $1
     WHERE server_id = $2 AND user_id = $3 RETURNING *`,
    [roleId, req.params.serverId, req.params.userId]
  );
  res.json(result.rows[0]);
});

export default router;
