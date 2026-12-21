import { useState } from 'react';
import type { Group } from '../../types';
import { CreateGroupModal } from './CreateGroupModal';
import { JoinGroupModal } from './JoinGroupModal';

interface Props {
  groups: Group[];
  currentGroup: Group | null;
  onSelect: (group: Group) => void;
  uid: string;
  onGroupsChanged: () => void;
}

export function GroupSwitcher({ groups, currentGroup, onSelect, uid, onGroupsChanged }: Props) {
  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const handleCreated = (group: Group) => {
    onGroupsChanged();
    onSelect(group);
  };

  const handleJoined = (group: Group) => {
    onGroupsChanged();
    onSelect(group);
  };

  return (
    <>
      <div className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium shadow-md hover:shadow-lg btn-press btn-lift"
        >
          <span className="max-w-[140px] truncate">{currentGroup?.name ?? 'グループを選択'}</span>
          <svg className="h-4 w-4 text-gray-500" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-xl bg-white py-2 shadow-xl">
              {groups.length > 0 && (
                <>
                  <p className="px-4 py-1 text-xs font-medium text-gray-400">参加中のグループ</p>
                  {groups.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => { onSelect(g); setOpen(false); }}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50 active:bg-gray-100 transition-colors ${currentGroup?.id === g.id ? 'font-semibold text-blue-600' : 'text-gray-700'}`}
                    >
                      <span className="flex-1 truncate">{g.name}</span>
                      {currentGroup?.id === g.id && (
                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </button>
                  ))}
                  <div className="my-2 border-t" />
                </>
              )}
              <button
                onClick={() => { setShowCreate(true); setOpen(false); }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 active:bg-gray-100 transition-colors"
              >
                <svg className="h-4 w-4 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                グループを作成
              </button>
              <button
                onClick={() => { setShowJoin(true); setOpen(false); }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 active:bg-gray-100 transition-colors"
              >
                <svg className="h-4 w-4 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
                </svg>
                招待コードで参加
              </button>
            </div>
          </>
        )}
      </div>

      <CreateGroupModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        uid={uid}
        onCreated={handleCreated}
      />
      <JoinGroupModal
        open={showJoin}
        onClose={() => setShowJoin(false)}
        uid={uid}
        onJoined={handleJoined}
      />
    </>
  );
}
