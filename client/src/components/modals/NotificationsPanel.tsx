import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { notificationsApi } from '../../api/client';
import { Notification } from '../../types';
import { formatTime } from '../../utils/format';
import { useSocketEvent } from '../../context/SocketContext';

interface NotificationsPanelProps {
  open: boolean;
  onClose: () => void;
  onUnreadChange: (count: number) => void;
}

export function NotificationsPanel({ open, onClose, onUnreadChange }: NotificationsPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const load = async () => {
    const data = await notificationsApi.list();
    setNotifications(data);
    onUnreadChange(data.filter((n) => !n.read).length);
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  useSocketEvent('notification:new', (notif: unknown) => {
    setNotifications((prev) => {
      const unread = prev.filter((n) => !n.read).length + 1;
      onUnreadChange(unread);
      return [notif as Notification, ...prev];
    });
  });

  const markAllRead = async () => {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    onUnreadChange(0);
  };

  const markRead = async (id: string) => {
    await notificationsApi.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    onUnreadChange(notifications.filter((n) => !n.read && n.id !== id).length);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed top-14 right-4 w-80 max-h-[70vh] bg-discord-dark rounded-lg shadow-2xl z-50 overflow-hidden border border-discord-medium"
          >
            <div className="flex items-center justify-between p-4 border-b border-discord-medium">
              <h3 className="font-bold text-white">Notificaciones</h3>
              <button onClick={markAllRead} className="text-xs text-discord-accent hover:underline">
                Marcar todas
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(70vh-60px)] scrollbar-thin">
              {notifications.length === 0 ? (
                <p className="p-6 text-center text-discord-lighter text-sm">Sin notificaciones</p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => !n.read && markRead(n.id)}
                    className={`w-full text-left p-4 border-b border-discord-medium/30 hover:bg-discord-medium/20 transition-colors ${
                      !n.read ? 'bg-discord-accent/10' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {!n.read && <span className="w-2 h-2 mt-1.5 bg-discord-accent rounded-full flex-shrink-0" />}
                      <div>
                        <p className="font-semibold text-white text-sm">{n.title}</p>
                        {n.body && <p className="text-xs text-discord-lighter mt-0.5 line-clamp-2">{n.body}</p>}
                        <p className="text-[10px] text-discord-lighter mt-1">{formatTime(n.created_at)}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
