import { getInitials, getAvatarColor } from '../../utils/format';

interface AvatarProps {
  username: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  status?: string;
  showStatus?: boolean;
}

const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base' };
const statusSizes = { sm: 'w-2.5 h-2.5', md: 'w-3 h-3', lg: 'w-3.5 h-3.5' };
const statusColors: Record<string, string> = {
  online: 'bg-discord-green',
  idle: 'bg-discord-yellow',
  dnd: 'bg-discord-red',
  offline: 'bg-discord-lighter',
};

export function Avatar({ username, avatarUrl, size = 'md', status, showStatus }: AvatarProps) {
  return (
    <div className="relative inline-flex flex-shrink-0">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={username}
          className={`${sizes[size]} rounded-full object-cover`}
        />
      ) : (
        <div
          className={`${sizes[size]} rounded-full flex items-center justify-center font-semibold text-white`}
          style={{ backgroundColor: getAvatarColor(username) }}
        >
          {getInitials(username)}
        </div>
      )}
      {showStatus && status && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 ${statusSizes[size]} rounded-full border-[3px] border-discord-darker ${statusColors[status] || statusColors.offline}`}
        />
      )}
    </div>
  );
}
