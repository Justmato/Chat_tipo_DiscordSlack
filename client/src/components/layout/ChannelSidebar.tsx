import { motion } from 'framer-motion';
import { Channel, Server } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';

interface ChannelSidebarProps {
  server: Server | null;
  channels: Channel[];
  activeChannelId: string | null;
  onSelectChannel: (id: string) => void;
  onCreateChannel: () => void;
  onSearch: () => void;
  onNotifications: () => void;
  unreadCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function ChannelSidebar({
  server,
  channels,
  activeChannelId,
  onSelectChannel,
  onCreateChannel,
  onSearch,
  onNotifications,
  unreadCount,
  mobileOpen,
  onCloseMobile,
}: ChannelSidebarProps) {
  const { user, logout } = useAuth();

  if (!server) {
    return (
      <div className={`w-60 bg-discord-darker flex flex-col flex-shrink-0 ${mobileOpen ? 'fixed inset-y-0 left-[72px] z-30' : 'hidden md:flex'}`}>
        <div className="p-4 border-b border-discord-darkest">
          <h2 className="font-bold text-white">Nexus Chat</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4 text-discord-lighter text-sm text-center">
          Selecciona un servidor para ver los canales
        </div>
        <UserPanel user={user!} onLogout={logout} />
      </div>
    );
  }

  const textChannels = channels.filter((c) => c.type === 'text');

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 md:hidden" onClick={onCloseMobile} />
      )}
      <motion.div
        initial={false}
        animate={{ x: mobileOpen ? 0 : 0 }}
        className={`w-60 bg-discord-darker flex flex-col flex-shrink-0 ${
          mobileOpen ? 'fixed inset-y-0 left-[72px] z-30 shadow-xl' : 'hidden md:flex'
        }`}
      >
        <div className="h-12 px-4 flex items-center justify-between border-b border-discord-darkest shadow-sm">
          <h2 className="font-bold text-white truncate">{server.name}</h2>
          <div className="flex gap-1">
            <button onClick={onSearch} className="p-1 text-discord-lighter hover:text-white transition-colors" title="Buscar">
              🔍
            </button>
            <button onClick={onNotifications} className="relative p-1 text-discord-lighter hover:text-white transition-colors" title="Notificaciones">
              🔔
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-discord-red text-white text-[10px] rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-xs font-semibold text-discord-lighter uppercase tracking-wide">
              Canales de texto
            </span>
            <button
              onClick={onCreateChannel}
              className="text-discord-lighter hover:text-white text-lg leading-none transition-colors"
              title="Crear canal"
            >
              +
            </button>
          </div>

          {textChannels.map((channel) => (
            <button
              key={channel.id}
              onClick={() => { onSelectChannel(channel.id); onCloseMobile(); }}
              className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-sm transition-colors group ${
                activeChannelId === channel.id
                  ? 'bg-discord-medium/60 text-white'
                  : 'text-discord-lighter hover:bg-discord-medium/30 hover:text-discord-text'
              }`}
            >
              <span className="text-discord-lighter group-hover:text-discord-text">#</span>
              <span className="truncate">{channel.name}</span>
            </button>
          ))}
        </div>

        <UserPanel user={user!} onLogout={logout} />
      </motion.div>
    </>
  );
}

function UserPanel({ user, onLogout }: { user: { username: string; avatar_url?: string; status: string }; onLogout: () => void }) {
  return (
    <div className="h-[52px] px-2 flex items-center gap-2 bg-discord-darkest/50 hover:bg-discord-darkest transition-colors">
      <Avatar username={user.username} avatarUrl={user.avatar_url} size="sm" status={user.status} showStatus />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{user.username}</p>
        <p className="text-xs text-discord-lighter truncate capitalize">{user.status}</p>
      </div>
      <button onClick={onLogout} className="p-1.5 text-discord-lighter hover:text-white transition-colors" title="Cerrar sesión">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
        </svg>
      </button>
    </div>
  );
}
