import { motion } from 'framer-motion';
import { Server } from '../../types';

interface ServerSidebarProps {
  servers: Server[];
  activeServerId: string | null;
  onSelectServer: (id: string) => void;
  onCreateServer: () => void;
}

export function ServerSidebar({ servers, activeServerId, onSelectServer, onCreateServer }: ServerSidebarProps) {
  return (
    <div className="w-[72px] bg-discord-darkest flex flex-col items-center py-3 gap-2 flex-shrink-0">
      <motion.button
        whileHover={{ borderRadius: '35%' }}
        whileTap={{ scale: 0.95 }}
        onClick={() => onSelectServer('home')}
        className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all duration-200 ${
          activeServerId === 'home'
            ? 'bg-discord-accent text-white rounded-xl'
            : 'bg-discord-dark text-discord-green hover:bg-discord-accent hover:text-white hover:rounded-xl'
        }`}
        title="Inicio"
      >
        <svg width="28" height="20" viewBox="0 0 28 20" fill="currentColor">
          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
        </svg>
      </motion.button>

      <div className="w-8 h-0.5 bg-discord-medium rounded-full" />

      {servers.map((server) => (
        <motion.button
          key={server.id}
          whileHover={{ borderRadius: '35%' }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelectServer(server.id)}
          className={`relative w-12 h-12 flex items-center justify-center rounded-2xl transition-all duration-200 overflow-hidden ${
            activeServerId === server.id
              ? 'bg-discord-accent rounded-xl'
              : 'bg-discord-dark hover:bg-discord-accent hover:rounded-xl'
          }`}
          title={server.name}
        >
          {activeServerId === server.id && (
            <div className="absolute left-0 w-1 h-10 bg-white rounded-r-full -ml-3" />
          )}
          {server.icon_url ? (
            <img src={server.icon_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-white font-semibold text-sm">
              {server.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
            </span>
          )}
        </motion.button>
      ))}

      <motion.button
        whileHover={{ borderRadius: '35%', backgroundColor: '#23a559' }}
        whileTap={{ scale: 0.95 }}
        onClick={onCreateServer}
        className="w-12 h-12 flex items-center justify-center rounded-2xl bg-discord-dark text-discord-green hover:text-white transition-all duration-200 text-2xl"
        title="Añadir servidor"
      >
        +
      </motion.button>
    </div>
  );
}
