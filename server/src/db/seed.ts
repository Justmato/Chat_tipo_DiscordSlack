import bcrypt from 'bcryptjs';
import { pool, query } from './index.js';

const DEMO_USERS = [
  { username: 'admin', email: 'admin@nexus.chat', password: 'admin123', avatar: null },
  { username: 'alice', email: 'alice@nexus.chat', password: 'demo123', avatar: null },
  { username: 'bob', email: 'bob@nexus.chat', password: 'demo123', avatar: null },
  { username: 'charlie', email: 'charlie@nexus.chat', password: 'demo123', avatar: null },
];

async function seed() {
  console.log('Seeding database...');

  const existing = await query('SELECT COUNT(*)::int AS count FROM users');
  if (existing.rows[0].count > 0) {
    console.log('Database already seeded. Skipping.');
    await pool.end();
    return;
  }

  const userIds: string[] = [];

  for (const u of DEMO_USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    const result = await query<{ id: string }>(
      `INSERT INTO users (username, email, password_hash, avatar_url, status)
       VALUES ($1, $2, $3, $4, 'offline') RETURNING id`,
      [u.username, u.email, hash, u.avatar]
    );
    userIds.push(result.rows[0].id);
  }

  const serverResult = await query<{ id: string }>(
    `INSERT INTO servers (name, description, owner_id)
     VALUES ('Nexus HQ', 'Servidor de demostración', $1) RETURNING id`,
    [userIds[0]]
  );
  const serverId = serverResult.rows[0].id;

  await query(
    `INSERT INTO roles (server_id, name, color, permissions, position, is_default)
     VALUES ($1, 'Admin', '#e74c3c', '{"send_messages": true, "manage_channels": true, "manage_server": true, "kick_members": true, "administrator": true}', 100, false),
            ($1, 'Moderador', '#f39c12', '{"send_messages": true, "manage_channels": true, "manage_server": false, "kick_members": true, "administrator": false}', 50, false),
            ($1, 'Miembro', '#3498db', '{"send_messages": true, "manage_channels": false, "manage_server": false, "kick_members": false, "administrator": false}', 0, true)`,
    [serverId]
  );

  const roles = await query<{ id: string; name: string }>(
    'SELECT id, name FROM roles WHERE server_id = $1',
    [serverId]
  );
  const adminRoleId = roles.rows.find((r) => r.name === 'Admin')!.id;
  const memberRoleId = roles.rows.find((r) => r.name === 'Miembro')!.id;

  for (let i = 0; i < userIds.length; i++) {
    await query(
      `INSERT INTO server_members (server_id, user_id, role_id) VALUES ($1, $2, $3)`,
      [serverId, userIds[i], i === 0 ? adminRoleId : memberRoleId]
    );
  }

  const channels = ['general', 'anuncios', 'random', 'dev'];
  const channelIds: string[] = [];

  for (let i = 0; i < channels.length; i++) {
    const ch = await query<{ id: string }>(
      `INSERT INTO channels (server_id, name, position, topic)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [serverId, channels[i], i, i === 0 ? 'Canal principal de conversación' : null]
    );
    channelIds.push(ch.rows[0].id);
  }

  const welcomeMessages = [
    { channel: 0, user: 0, content: '¡Bienvenidos a Nexus Chat! 🚀 Esta es una plataforma de chat en tiempo real.' },
    { channel: 0, user: 1, content: '¡Hola a todos! 👋 Encantada de estar aquí.' },
    { channel: 0, user: 2, content: 'El stack es Node.js + Socket.io + React + PostgreSQL + Redis 💪' },
    { channel: 1, user: 0, content: '📢 Recuerden revisar las reglas del servidor.' },
    { channel: 2, user: 3, content: '¿Alguien quiere jugar algo? 🎮' },
    { channel: 3, user: 2, content: '```javascript\nconst socket = io("http://localhost:3001");\n```' },
  ];

  for (const msg of welcomeMessages) {
    await query(
      `INSERT INTO messages (channel_id, user_id, content) VALUES ($1, $2, $3)`,
      [channelIds[msg.channel], userIds[msg.user], msg.content]
    );
  }

  const secondServer = await query<{ id: string }>(
    `INSERT INTO servers (name, description, owner_id)
     VALUES ('Gaming Zone', 'Comunidad de gamers', $1) RETURNING id`,
    [userIds[1]]
  );

  const gamingRole = await query<{ id: string }>(
    `INSERT INTO roles (server_id, name, color, is_default) VALUES ($1, 'Gamer', '#9b59b6', true) RETURNING id`,
    [secondServer.rows[0].id]
  );

  for (const uid of [userIds[0], userIds[1], userIds[2]]) {
    await query(
      `INSERT INTO server_members (server_id, user_id, role_id) VALUES ($1, $2, $3)`,
      [secondServer.rows[0].id, uid, gamingRole.rows[0].id]
    );
  }

  await query(
    `INSERT INTO channels (server_id, name, position) VALUES ($1, 'lobby', 0), ($1, 'valorant', 1)`,
    [secondServer.rows[0].id]
  );

  console.log('Seed completed!');
  console.log('Demo accounts: admin@nexus.chat / admin123');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
