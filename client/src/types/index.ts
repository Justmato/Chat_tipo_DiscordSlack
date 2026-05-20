export interface User {
  id: string;
  username: string;
  email: string;
  avatar_url?: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  status_message?: string;
}

export interface Server {
  id: string;
  name: string;
  description?: string;
  icon_url?: string;
  owner_id: string;
  role_name?: string;
  role_color?: string;
}

export interface Channel {
  id: string;
  server_id: string;
  name: string;
  type: 'text' | 'voice';
  topic?: string;
  position: number;
}

export interface Attachment {
  url: string;
  filename: string;
  size: number;
  mimetype: string;
}

export interface Reaction {
  emoji: string;
  user_id: string;
  username: string;
}

export interface Message {
  id: string;
  channel_id: string;
  user_id: string;
  content: string;
  attachments: Attachment[];
  reply_to_id?: string;
  edited_at?: string;
  created_at: string;
  username: string;
  avatar_url?: string;
  reactions?: Reaction[];
}

export interface Member {
  id: string;
  username: string;
  avatar_url?: string;
  status: string;
  status_message?: string;
  nickname?: string;
  role_name?: string;
  role_color?: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body?: string;
  data: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

export interface SearchResult {
  id: string;
  content: string;
  created_at: string;
  channel_id: string;
  channel_name: string;
  server_id: string;
  server_name: string;
  username: string;
  avatar_url?: string;
}
