import { useEffect, useRef, useState } from 'react';
import { Message } from '../../types';
import { MessageItem } from './MessageItem';
import { useSocketEvent } from '../../context/SocketContext';

interface MessageListProps {
  messages: Message[];
  channelId: string;
  typingUsers: { userId: string; username: string }[];
}

export function MessageList({ messages, channelId, typingUsers }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [localMessages, setLocalMessages] = useState(messages);

  useEffect(() => {
    setLocalMessages(messages);
  }, [messages]);

  useSocketEvent('message:new', (msg: unknown) => {
    const message = msg as Message;
    if (message.channel_id === channelId) {
      setLocalMessages((prev) => [...prev, message]);
    }
  });

  useSocketEvent('message:updated', (msg: unknown) => {
    const updated = msg as Message;
    setLocalMessages((prev) =>
      prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
    );
  });

  useSocketEvent('message:deleted', (data: unknown) => {
    const { messageId } = data as { messageId: string };
    setLocalMessages((prev) => prev.filter((m) => m.id !== messageId));
  });

  useSocketEvent('reaction:updated', (data: unknown) => {
    const { messageId, reactions } = data as { messageId: string; reactions: Message['reactions'] };
    setLocalMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
    );
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localMessages, typingUsers]);

  let lastUserId = '';

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4">
      {localMessages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-discord-lighter">
          <div className="w-16 h-16 rounded-full bg-discord-medium flex items-center justify-center text-3xl mb-4">
            💬
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">¡Bienvenido al canal!</h3>
          <p className="text-sm">Este es el inicio de la conversación.</p>
        </div>
      )}

      {localMessages.map((msg) => {
        const showHeader = msg.user_id !== lastUserId;
        lastUserId = msg.user_id;
        return (
          <MessageItem
            key={msg.id}
            message={msg}
            showHeader={showHeader}
            channelId={channelId}
          />
        );
      })}

      {typingUsers.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 text-sm text-discord-lighter animate-pulse-soft">
          <div className="flex gap-0.5">
            <span className="w-1.5 h-1.5 bg-discord-lighter rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-discord-lighter rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-discord-lighter rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span>
            {typingUsers.map((u) => u.username).join(', ')}{' '}
            {typingUsers.length === 1 ? 'está escribiendo' : 'están escribiendo'}...
          </span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
