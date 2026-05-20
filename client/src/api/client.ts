const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

export async function api<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || 'Error en la solicitud');
  }
  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    api<{ user: import('../types').User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (username: string, email: string, password: string) =>
    api<{ user: import('../types').User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),
  me: () => api<import('../types').User>('/auth/me'),
};

export const serversApi = {
  list: () => api<import('../types').Server[]>('/servers'),
  create: (name: string, description?: string) =>
    api<import('../types').Server>('/servers', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    }),
  channels: (serverId: string) =>
    api<import('../types').Channel[]>(`/servers/${serverId}/channels`),
  members: (serverId: string) =>
    api<import('../types').Member[]>(`/servers/${serverId}/members`),
  createChannel: (serverId: string, name: string) =>
    api<import('../types').Channel>(`/servers/${serverId}/channels`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
};

export const messagesApi = {
  getChannel: (channelId: string, before?: string) => {
    const params = new URLSearchParams({ limit: '50' });
    if (before) params.set('before', before);
    return api<import('../types').Message[]>(`/messages/channel/${channelId}?${params}`);
  },
  search: (q: string, serverId?: string, channelId?: string) => {
    const params = new URLSearchParams({ q });
    if (serverId) params.set('serverId', serverId);
    if (channelId) params.set('channelId', channelId);
    return api<import('../types').SearchResult[]>(`/messages/search?${params}`);
  },
};

export const notificationsApi = {
  list: () => api<import('../types').Notification[]>('/notifications'),
  unreadCount: () => api<{ count: number }>('/notifications/unread-count'),
  markRead: (id: string) =>
    api('/notifications/' + id + '/read', { method: 'PATCH' }),
  markAllRead: () => api('/notifications/read-all', { method: 'PATCH' }),
};

export async function uploadFile(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const token = getToken();
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al subir archivo');
  return data;
}
