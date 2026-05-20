import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Server, Channel, Message, Member } from '../types';
import { serversApi, messagesApi, notificationsApi } from '../api/client';
import { useSocket, useSocketEvent } from '../context/SocketContext';
import { ServerSidebar } from '../components/layout/ServerSidebar';
import { ChannelSidebar } from '../components/layout/ChannelSidebar';
import { MemberList } from '../components/layout/MemberList';
import { MessageList } from '../components/chat/MessageList';
import { MessageInput } from '../components/chat/MessageInput';
import { SearchModal } from '../components/modals/SearchModal';
import { NotificationsPanel } from '../components/modals/NotificationsPanel';

export function ChatPage() {
  const socket = useSocket();
  const [servers, setServers] = useState<Server[]>([]);
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<{ userId: string; username: string }[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [mobileChannelOpen, setMobileChannelOpen] = useState(false);

  const activeServer = servers.find((s) => s.id === activeServerId) || null;
  const activeChannel = channels.find((c) => c.id === activeChannelId) || null;

  useEffect(() => {
    serversApi.list().then(setServers);
    notificationsApi.unreadCount().then((r) => setUnreadCount(r.count));
  }, []);

  useEffect(() => {
    if (!activeServerId || activeServerId === 'home') {
      setChannels([]);
      return;
    }
    serversApi.channels(activeServerId).then((chs) => {
      setChannels(chs);
      if (chs.length > 0 && !activeChannelId) {
        setActiveChannelId(chs[0].id);
      }
    });
    serversApi.members(activeServerId).then(setMembers);
  }, [activeServerId]);

  useEffect(() => {
    if (!activeChannelId || !activeServerId || !socket) return;

    const channelId = activeChannelId;
    messagesApi.getChannel(channelId).then(setMessages);
    socket.emit('channel:join', { channelId, serverId: activeServerId });

    return () => {
      socket.emit('channel:leave', { channelId });
    };
  }, [activeChannelId, activeServerId, socket]);

  useSocketEvent('presence:channel', (data: unknown) => {
    const { channelId, users } = data as { channelId: string; users: { id: string }[] };
    if (channelId === activeChannelId) {
      setOnlineUserIds(users.map((u) => u.id));
    }
  });

  useSocketEvent('typing:start', (data: unknown) => {
    const { channelId, userId, username } = data as { channelId: string; userId: string; username: string };
    if (channelId === activeChannelId) {
      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === userId)) return prev;
        return [...prev, { userId, username }];
      });
    }
  });

  useSocketEvent('typing:stop', (data: unknown) => {
    const { channelId, userId } = data as { channelId: string; userId: string };
    if (channelId === activeChannelId) {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
    }
  });

  const handleCreateServer = async () => {
    const name = prompt('Nombre del servidor:');
    if (!name) return;
    const server = await serversApi.create(name);
    setServers((prev) => [...prev, server]);
    setActiveServerId(server.id);
  };

  const handleCreateChannel = async () => {
    if (!activeServerId) return;
    const name = prompt('Nombre del canal:');
    if (!name) return;
    const channel = await serversApi.createChannel(activeServerId, name.toLowerCase().replace(/\s+/g, '-'));
    setChannels((prev) => [...prev, channel]);
    setActiveChannelId(channel.id);
  };

  const handleSearchSelect = useCallback((channelId: string, serverId: string) => {
    setActiveServerId(serverId);
    setActiveChannelId(channelId);
  }, []);

  return (
    <div className="h-screen flex bg-discord-darkest overflow-hidden">
      <ServerSidebar
        servers={servers}
        activeServerId={activeServerId}
        onSelectServer={(id) => {
          if (id === 'home') {
            setActiveServerId(servers[0]?.id || null);
          } else {
            setActiveServerId(id);
            setActiveChannelId(null);
          }
        }}
        onCreateServer={handleCreateServer}
      />

      <ChannelSidebar
        server={activeServer}
        channels={channels}
        activeChannelId={activeChannelId}
        onSelectChannel={setActiveChannelId}
        onCreateChannel={handleCreateChannel}
        onSearch={() => setShowSearch(true)}
        onNotifications={() => setShowNotifications(true)}
        unreadCount={unreadCount}
        mobileOpen={mobileChannelOpen}
        onCloseMobile={() => setMobileChannelOpen(false)}
      />

      <main className="flex-1 flex flex-col min-w-0 bg-discord-dark">
        {activeChannel ? (
          <>
            <header className="h-12 px-4 flex items-center gap-3 border-b border-discord-darkest shadow-sm flex-shrink-0">
              <button
                className="md:hidden text-discord-lighter"
                onClick={() => setMobileChannelOpen(true)}
              >
                ☰
              </button>
              <span className="text-discord-lighter text-xl">#</span>
              <h2 className="font-semibold text-white">{activeChannel.name}</h2>
              {activeChannel.topic && (
                <>
                  <div className="w-px h-6 bg-discord-medium hidden sm:block" />
                  <p className="text-sm text-discord-lighter truncate hidden sm:block">{activeChannel.topic}</p>
                </>
              )}
              <div className="ml-auto flex gap-2">
                <button
                  onClick={() => setShowMembers(!showMembers)}
                  className="lg:hidden px-2 py-1 text-sm text-discord-lighter hover:text-white bg-discord-medium/30 rounded transition-colors"
                >
                  👥 {onlineUserIds.length}
                </button>
              </div>
            </header>

            <MessageList
              messages={messages}
              channelId={activeChannel.id}
              typingUsers={typingUsers}
            />

            <MessageInput channelId={activeChannel.id} channelName={activeChannel.name} />
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-center"
          >
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-2xl font-bold text-white mb-2">Nexus Chat</h2>
            <p className="text-discord-lighter">Selecciona un canal para empezar a chatear</p>
          </motion.div>
        )}
      </main>

      {activeServer && (
        <MemberList
          members={members}
          onlineUserIds={onlineUserIds}
          open={showMembers}
          onClose={() => setShowMembers(false)}
        />
      )}

      <SearchModal
        open={showSearch}
        onClose={() => setShowSearch(false)}
        serverId={activeServerId || undefined}
        onSelectResult={handleSearchSelect}
      />

      <NotificationsPanel
        open={showNotifications}
        onClose={() => setShowNotifications(false)}
        onUnreadChange={setUnreadCount}
      />
    </div>
  );
}
