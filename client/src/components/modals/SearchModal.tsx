import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { messagesApi } from '../../api/client';
import { SearchResult } from '../../types';
import { formatTime } from '../../utils/format';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  serverId?: string;
  onSelectResult: (channelId: string, serverId: string) => void;
}

export function SearchModal({ open, onClose, serverId, onSelectResult }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await messagesApi.search(q, serverId);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 w-full max-w-xl bg-discord-dark rounded-lg shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-4 border-b border-discord-medium">
              <input
                autoFocus
                type="text"
                placeholder="Buscar mensajes..."
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full bg-discord-darker px-4 py-3 rounded-lg text-white placeholder-discord-lighter focus:outline-none focus:ring-2 focus:ring-discord-accent"
              />
            </div>
            <div className="max-h-96 overflow-y-auto scrollbar-thin">
              {loading && (
                <p className="p-4 text-discord-lighter text-center">Buscando...</p>
              )}
              {!loading && results.length === 0 && query.length >= 2 && (
                <p className="p-4 text-discord-lighter text-center">Sin resultados</p>
              )}
              {results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => { onSelectResult(r.channel_id, r.server_id); onClose(); }}
                  className="w-full text-left px-4 py-3 hover:bg-discord-medium/30 transition-colors border-b border-discord-medium/30"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-white text-sm">{r.username}</span>
                    <span className="text-xs text-discord-lighter">
                      en #{r.channel_name} · {r.server_name}
                    </span>
                    <span className="text-xs text-discord-lighter ml-auto">{formatTime(r.created_at)}</span>
                  </div>
                  <p className="text-sm text-discord-text truncate">{r.content}</p>
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
