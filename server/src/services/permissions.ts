import { query } from '../db/index.js';

export interface Permissions {
  send_messages: boolean;
  manage_channels: boolean;
  manage_server: boolean;
  kick_members: boolean;
  administrator: boolean;
}

const DEFAULT_PERMISSIONS: Permissions = {
  send_messages: true,
  manage_channels: false,
  manage_server: false,
  kick_members: false,
  administrator: false,
};

export async function getUserPermissions(userId: string, serverId: string): Promise<Permissions> {
  const result = await query<{ permissions: Permissions }>(
    `SELECT r.permissions FROM server_members sm
     JOIN roles r ON sm.role_id = r.id
     WHERE sm.user_id = $1 AND sm.server_id = $2`,
    [userId, serverId]
  );

  if (result.rows.length === 0) return DEFAULT_PERMISSIONS;
  return { ...DEFAULT_PERMISSIONS, ...result.rows[0].permissions };
}

export async function canAccessChannel(userId: string, channelId: string): Promise<boolean> {
  const result = await query(
    `SELECT 1 FROM channels c
     JOIN server_members sm ON sm.server_id = c.server_id
     WHERE c.id = $1 AND sm.user_id = $2`,
    [channelId, userId]
  );
  return result.rows.length > 0;
}

export async function isChannelMember(userId: string, channelId: string): Promise<{ serverId: string } | null> {
  const result = await query<{ server_id: string }>(
    `SELECT c.server_id FROM channels c
     JOIN server_members sm ON sm.server_id = c.server_id
     WHERE c.id = $1 AND sm.user_id = $2`,
    [channelId, userId]
  );
  return result.rows[0] ? { serverId: result.rows[0].server_id } : null;
}
