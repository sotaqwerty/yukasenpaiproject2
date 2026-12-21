import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useGroups } from '../hooks/useGroups';
import { useTheme } from '../hooks/useTheme';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { CreateGroupModal } from '../components/groups/CreateGroupModal';
import { JoinGroupModal } from '../components/groups/JoinGroupModal';
import { ThemeSettingsModal } from '../components/settings/ThemeSettingsModal';
import type { Group } from '../types';

export function GroupSelect() {
  const { user, signOut } = useAuth();
  const uid = user!.uid;
  const navigate = useNavigate();
  const { groups, loading, error, refresh } = useGroups(uid);
  const { theme, saveTheme } = useTheme();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [showThemeSettings, setShowThemeSettings] = useState(false);

  const handleSelect = (group: Group) => {
    navigate(`/map/${group.id}`);
  };

  const handleCreated = (group: Group) => {
    refresh();
    navigate(`/map/${group.id}`);
  };

  const handleJoined = (group: Group) => {
    refresh();
    navigate(`/map/${group.id}`);
  };

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <header className="flex items-center justify-between bg-white px-4 py-4 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">🗺️ メモリーマップ</h1>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowThemeSettings(true)}
            className="btn-press btn-icon rounded-full p-2 text-gray-500 hover:bg-gray-100"
            aria-label="デザイン設定"
            title="デザイン設定"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
          </button>
          <button
            onClick={signOut}
            className="btn-press btn-icon rounded-full p-2 text-gray-500 hover:bg-gray-100"
            aria-label="ログアウト"
            title="ログアウト"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">グループを選択</h2>

        {loading && (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        {!loading && groups.length === 0 && (
          <div className="rounded-xl bg-white p-6 text-center shadow-sm">
            <p className="text-gray-500">まだグループに参加していません</p>
            <p className="mt-1 text-sm text-gray-400">グループを作成するか、招待コードで参加しましょう</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {groups.map((group) => (
            <button
              key={group.id}
              onClick={() => handleSelect(group)}
              className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-4 shadow-sm hover:shadow-md btn-press btn-lift text-left"
            >
              <div>
                <p className="font-semibold text-gray-900">{group.name}</p>
                <p className="text-sm text-gray-400">{group.memberIds.length}人のメンバー</p>
              </div>
              <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
            </button>
          ))}
        </div>
      </main>

      <div className="border-t bg-white px-4 py-4 flex gap-3">
        <Button onClick={() => setShowCreate(true)} className="flex-1">
          グループを作成
        </Button>
        <Button onClick={() => setShowJoin(true)} variant="secondary" className="flex-1">
          コードで参加
        </Button>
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
      <ThemeSettingsModal
        open={showThemeSettings}
        onClose={() => setShowThemeSettings(false)}
        theme={theme}
        onSave={saveTheme}
      />
    </div>
  );
}
