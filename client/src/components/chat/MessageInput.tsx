import { useState, useRef, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSocket } from '../../context/SocketContext';
import { uploadFile } from '../../api/client';
import { EmojiPicker } from '../ui/EmojiPicker';
import type { Attachment } from '../../types';

interface MessageInputProps {
  channelId: string;
  channelName: string;
}

export function MessageInput({ channelId, channelName }: MessageInputProps) {
  const socket = useSocket();
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<ReturnType<typeof setTimeout>>();
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleTyping = useCallback(() => {
    socket?.emit('typing:start', { channelId });
    if (typingTimeout) clearTimeout(typingTimeout);
    setTypingTimeout(setTimeout(() => socket?.emit('typing:stop', { channelId }), 2000));
  }, [socket, channelId, typingTimeout]);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const uploaded = await uploadFile(file);
        setAttachments((prev) => [...prev, uploaded]);
      }
    } catch (err) {
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
    }
  };

  const sendMessage = () => {
    if (!content.trim() && attachments.length === 0) return;
    socket?.emit('message:send', { channelId, content, attachments }, () => {
      setContent('');
      setAttachments([]);
      socket?.emit('typing:stop', { channelId });
      textareaRef.current?.focus();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const insertEmoji = (emoji: string) => {
    setContent((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  return (
    <div className="px-4 pb-6">
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 px-2">
          {attachments.map((att, i) => (
            <div key={i} className="relative group">
              {att.mimetype?.startsWith('image/') ? (
                <img src={att.url} alt="" className="h-16 rounded-lg" />
              ) : (
                <span className="text-sm bg-discord-darker px-2 py-1 rounded">📎 {att.filename}</span>
              )}
              <button
                onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                className="absolute -top-1 -right-1 w-5 h-5 bg-discord-red rounded-full text-white text-xs opacity-0 group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="relative flex items-end gap-2 bg-discord-medium rounded-lg px-4">
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="py-3 text-discord-lighter hover:text-discord-text transition-colors"
          title="Adjuntar archivo"
        >
          {uploading ? '⏳' : '📎'}
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files)}
        />

        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => { setContent(e.target.value); handleTyping(); }}
            onKeyDown={handleKeyDown}
            placeholder={`Mensaje en #${channelName}`}
            rows={1}
            className="w-full py-3 bg-transparent text-discord-text placeholder-discord-lighter resize-none focus:outline-none max-h-40"
            style={{ minHeight: '24px' }}
          />
          <AnimatePresence>
            {showEmoji && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowEmoji(false)} />
                <EmojiPicker onSelect={insertEmoji} onClose={() => setShowEmoji(false)} />
              </>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={() => setShowEmoji(!showEmoji)}
          className="py-3 text-discord-lighter hover:text-discord-text transition-colors"
        >
          😊
        </button>

        <button
          onClick={sendMessage}
          disabled={!content.trim() && attachments.length === 0}
          className="py-3 text-discord-lighter hover:text-discord-accent disabled:opacity-30 transition-colors"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
