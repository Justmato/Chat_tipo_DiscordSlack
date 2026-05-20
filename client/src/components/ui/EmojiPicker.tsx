import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EMOJI_CATEGORIES } from '../../utils/emojis';

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPicker({ onSelect, onClose }: EmojiPickerProps) {
  const [category, setCategory] = useState(Object.keys(EMOJI_CATEGORIES)[0]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 10 }}
      className="absolute bottom-full left-0 mb-2 w-80 bg-discord-dark rounded-lg shadow-2xl border border-discord-medium overflow-hidden z-50"
    >
      <div className="flex gap-1 p-2 border-b border-discord-medium overflow-x-auto">
        {Object.keys(EMOJI_CATEGORIES).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-2 py-1 text-xs rounded whitespace-nowrap transition-colors ${
              category === cat ? 'bg-discord-accent text-white' : 'text-discord-lighter hover:bg-discord-medium'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-8 gap-1 p-2 max-h-48 overflow-y-auto scrollbar-thin">
        {EMOJI_CATEGORIES[category as keyof typeof EMOJI_CATEGORIES].map((emoji) => (
          <button
            key={emoji}
            onClick={() => { onSelect(emoji); onClose(); }}
            className="w-8 h-8 flex items-center justify-center text-xl hover:bg-discord-medium rounded transition-colors"
          >
            {emoji}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

export function EmojiPickerWrapper({ children, onSelect }: { children: React.ReactNode; onSelect: (emoji: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <div onClick={() => setOpen(!open)}>{children}</div>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <EmojiPicker onSelect={onSelect} onClose={() => setOpen(false)} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
