import { Member } from '../../types';
import { Avatar } from '../ui/Avatar';

interface MemberListProps {
  members: Member[];
  onlineUserIds: string[];
  open: boolean;
  onClose: () => void;
}

export function MemberList({ members, onlineUserIds, open, onClose }: MemberListProps) {
  const online = members.filter((m) => onlineUserIds.includes(m.id) || m.status === 'online');
  const offline = members.filter((m) => !onlineUserIds.includes(m.id) && m.status !== 'online');

  const renderGroup = (title: string, list: Member[]) => (
    <div key={title} className="mb-4">
      <h3 className="text-xs font-semibold text-discord-lighter uppercase px-2 mb-2">
        {title} — {list.length}
      </h3>
      {list.map((member) => (
        <div
          key={member.id}
          className="flex items-center gap-3 px-2 py-1.5 mx-1 rounded hover:bg-discord-medium/30 transition-colors cursor-pointer group"
        >
          <Avatar
            username={member.nickname || member.username}
            avatarUrl={member.avatar_url}
            size="sm"
            status={onlineUserIds.includes(member.id) ? 'online' : member.status}
            showStatus
          />
          <div className="flex-1 min-w-0">
            <p
              className="text-sm font-medium truncate"
              style={{ color: member.role_color || '#dbdee1' }}
            >
              {member.nickname || member.username}
            </p>
            {member.status_message && (
              <p className="text-xs text-discord-lighter truncate">{member.status_message}</p>
            )}
          </div>
          {member.role_name && (
            <span className="text-[10px] text-discord-lighter opacity-0 group-hover:opacity-100 transition-opacity">
              {member.role_name}
            </span>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={onClose} />}
      <div
        className={`w-60 bg-discord-darker flex-shrink-0 overflow-y-auto scrollbar-thin p-3 ${
          open ? 'fixed inset-y-0 right-0 z-30 shadow-xl lg:relative lg:block' : 'hidden lg:block'
        }`}
      >
        <div className="flex items-center justify-between mb-4 lg:hidden">
          <h3 className="font-semibold text-white">Miembros</h3>
          <button onClick={onClose} className="text-discord-lighter">✕</button>
        </div>
        {renderGroup('En línea', online)}
        {renderGroup('Desconectados', offline)}
      </div>
    </>
  );
}
