import { Redis } from 'ioredis';
import { config } from '../config/index.js';

export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

export const redisPub = new Redis(config.redisUrl, { lazyConnect: true });
export const redisSub = new Redis(config.redisUrl, { lazyConnect: true });

export async function connectRedis() {
  await Promise.all([redis.connect(), redisPub.connect(), redisSub.connect()]);
  console.log('Redis connected');
}

// Presence keys
export const PRESENCE_KEY = 'presence:users';
export const CHANNEL_USERS_PREFIX = 'presence:channel:';

export async function setUserOnline(userId: string, socketId: string, data: Record<string, string>) {
  await redis.hset(PRESENCE_KEY, userId, JSON.stringify({ socketId, ...data, lastSeen: Date.now() }));
  await redis.sadd(`socket:${socketId}`, userId);
}

export async function setUserOffline(userId: string) {
  await redis.hdel(PRESENCE_KEY, userId);
}

export async function getOnlineUsers(): Promise<string[]> {
  return redis.hkeys(PRESENCE_KEY);
}

export async function getOnlineUserData(userId: string) {
  const data = await redis.hget(PRESENCE_KEY, userId);
  return data ? JSON.parse(data) : null;
}

export async function joinChannelPresence(channelId: string, userId: string) {
  await redis.sadd(`${CHANNEL_USERS_PREFIX}${channelId}`, userId);
}

export async function leaveChannelPresence(channelId: string, userId: string) {
  await redis.srem(`${CHANNEL_USERS_PREFIX}${channelId}`, userId);
}

export async function getChannelOnlineUsers(channelId: string): Promise<string[]> {
  return redis.smembers(`${CHANNEL_USERS_PREFIX}${channelId}`);
}
