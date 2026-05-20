import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res) => {
  const result = await query(
    `SELECT * FROM notifications WHERE user_id = $1
     ORDER BY created_at DESC LIMIT 50`,
    [req.user!.userId]
  );
  res.json(result.rows);
});

router.get('/unread-count', async (req: AuthRequest, res) => {
  const result = await query(
    'SELECT COUNT(*)::int as count FROM notifications WHERE user_id = $1 AND read = false',
    [req.user!.userId]
  );
  res.json({ count: result.rows[0].count });
});

router.patch('/:id/read', async (req: AuthRequest, res) => {
  await query(
    'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user!.userId]
  );
  res.json({ success: true });
});

router.patch('/read-all', async (req: AuthRequest, res) => {
  await query('UPDATE notifications SET read = true WHERE user_id = $1', [req.user!.userId]);
  res.json({ success: true });
});

export default router;
