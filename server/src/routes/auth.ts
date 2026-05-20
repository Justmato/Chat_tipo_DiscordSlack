import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db/index.js';
import { signToken } from '../utils/jwt.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3) RETURNING id, username, email, avatar_url, status, created_at`,
      [username, email, hash]
    );

    const user = result.rows[0];
    const token = signToken({ userId: user.id, username: user.username, email: user.email });
    res.status(201).json({ user, token });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === '23505') {
      return res.status(409).json({ error: 'Usuario o email ya existe' });
    }
    console.error(err);
    res.status(500).json({ error: 'Error al registrar' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await query(
      'SELECT id, username, email, password_hash, avatar_url, status, status_message FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    delete user.password_hash;
    const token = signToken({ userId: user.id, username: user.username, email: user.email });
    res.json({ user, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
  const result = await query(
    'SELECT id, username, email, avatar_url, status, status_message, created_at FROM users WHERE id = $1',
    [req.user!.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }
  res.json(result.rows[0]);
});

router.patch('/me/status', authMiddleware, async (req: AuthRequest, res) => {
  const { status, statusMessage } = req.body;
  const validStatuses = ['online', 'idle', 'dnd', 'offline'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Estado inválido' });
  }

  const result = await query(
    `UPDATE users SET
      status = COALESCE($1, status),
      status_message = COALESCE($2, status_message),
      updated_at = NOW()
     WHERE id = $3
     RETURNING id, username, email, avatar_url, status, status_message`,
    [status, statusMessage, req.user!.userId]
  );
  res.json(result.rows[0]);
});

export default router;
