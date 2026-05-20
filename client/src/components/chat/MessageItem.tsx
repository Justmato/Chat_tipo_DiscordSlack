import { motion } from 'framer-motion';
import { Message } from '../../types';
import { Avatar } from '../ui/Avatar';
import { formatTime, parseMessageContent } from '../../utils/format';
import { useSocket } from '../../context/SocketContext';

interface MessageItemProps {
  message: Message;
  showHeader: boolean;
  channelId: string;
}

export function MessageItem({ message, showHeader, channelId }: MessageItemProps) {
  const socket = useSocket();
  const attachments = typeof message.attachments === 'string'
    ? JSON.parse(message.attachments || '[]')
    : message.attachments || [];

  const reactionGroups = (message.reactions || []).reduce<Record<string, { count: number; users: string[] }>>(
    (acc, r) => {
      if (!acc[r.emoji]) acc[r.emoji] = { count: 0, users: [] };
      acc[r.emoji].count++;
      acc[r.emoji].users.push(r.username);
      return acc;
    },
    {}
  );

  const toggleReaction = (emoji: string) => {
    socket?.emit('reaction:toggle', { messageId: message.id, emoji, channelId });
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="group flex gap-4 px-4 py-0.5 hover:bg-discord-medium/30 -mx-4 transition-colors"
    >
      {showHeader ? (
        <Avatar username={message.username} avatarUrl={message.avatar_url} size="md" />
      ) : (
        <div className="w-10 flex-shrink-0" />
      )}

      <div className="flex-1 min-w-0">
        {showHeader && (
          <div className="flex items-baseline gap-2 mb-0.5">
            <span className="font-semibold text-white hover:underline cursor-pointer">
              {message.username}
            </span>
            <span className="text-xs text-discord-lighter">
              {formatTime(message.created_at)}
            </span>
          </div>
        )}

        <div
          className="text-discord-text break-words [&_.mention]:text-discord-accent [&_.mention]:font-medium [&_.mention]:cursor-pointer [&_.mention:hover]:underline [&_.inline-code]:bg-discord-darkest [&_.inline-code]:px-1 [&_.inline-code]:py-0.5 [&_.inline-code]:rounded [&_.inline-code]:text-sm [&_.inline-code]:font-mono [&_.code-block]:bg-discord-darkest [&_.code-block]:p-3 [&_.code-block]:rounded [&_.code-block]:font-mono [&_.code-block]:text-sm [&_.code-block]:block [&_.code-block]:my-1 [&_.link]:text-discord-accent [&_.link]:hover:underline"
          dangerouslySetInnerHTML={{ __html: parseMessageContent(message.content) }}
        />

        {attachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {attachments.map((att: { url: string; filename: string; mimetype: string }, i: number) => (
              att.mimetype?.startsWith('image/') ? (
                <a key={i} href={att.url} target="_blank" rel="noopener">
                  <img src={att.url} alt={att.filename} className="max-w-sm max-h-64 rounded-lg border border-discord-medium" />
                </a>
              ) : (
                <a
                  key={i}
                  href={att.url}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-2 px-3 py-2 bg-discord-darker rounded-lg hover:bg-discord-medium transition-colors"
                >
                  <span className="text-2xl">📎</span>
                  <span className="text-sm text-discord-accent">{att.filename}</span>
                </a>
              )
            ))}
          </div>
        )}

        {message.edited_at && (
          <span className="text-xs text-discord-lighter ml-1">(editado)</span>
        )}

        {Object.keys(reactionGroups).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(reactionGroups).map(([emoji, { count }]) => (
              <button
                key={emoji}
                onClick={() => toggleReaction(emoji)}
                className="flex items-center gap-1 px-2 py-0.5 bg-discord-medium/50 hover:bg-discord-medium rounded-full text-sm transition-colors"
              >
                <span>{emoji}</span>
                <span className="text-discord-lighter text-xs">{count}</span>
              </button>
            ))}
          </div>
        )}

        <div className="opacity-0 group-hover:opacity-100 flex gap-1 mt-1 transition-opacity">
          {['👍', '❤️', '😂', '😮', '😢', '🔥'].map((emoji) => (
            <button
              key={emoji}
              onClick={() => toggleReaction(emoji)}
              className="w-7 h-7 flex items-center justify-center rounded hover:bg-discord-medium text-sm transition-colors"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
