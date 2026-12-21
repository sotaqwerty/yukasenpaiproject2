import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapView } from '../components/map/MapView';
import { PinCreateModal } from '../components/pins/PinCreateModal';
import { PinDetailPanel } from '../components/pins/PinDetailPanel';
import { GroupSwitcher } from '../components/groups/GroupSwitcher';
import { Spinner } from '../components/ui/Spinner';
import { usePins } from '../hooks/usePins';
import { useGroups } from '../hooks/useGroups';
import { useAuth } from '../hooks/useAuth';
import { regenerateInviteCode } from '../lib/firestore';
import type { Pin } from '../types';

export function MapPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const uid = user!.uid;

  const { pins, loading: pinsLoading, refresh: refreshPins } = usePins(groupId ?? null);
  const { groups, refresh: refreshGroups } = useGroups(uid);
  const currentGroup = groups.find((g) => g.id === groupId) ?? null;

  const [pendingCoords, setPendingCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedPin, setSelectedPin] = useState<Pin | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  // 招待コードが広まりすぎたときに作り直す（作成者のみ）。古いコードでは参加できなくなる
  const handleRegenerateCode = async () => {
    if (!currentGroup) return;
    if (!confirm('招待コードを作り直しますか？今のコードでは参加できなくなります。')) return;
    setRegenerating(true);
    try {
      await regenerateInviteCode(currentGroup);
      await refreshGroups();
    } catch {
      alert('招待コードを作り直せませんでした。もう一度お試しください。');
    } finally {
      setRegenerating(false);
    }
  };

  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (selectedPin) {
      setSelectedPin(null);
      return;
    }
    setPendingCoords({ lat, lng });
  }, [selectedPin]);

  const handlePinClick = useCallback((pin: Pin) => {
    setSelectedPin(pin);
  }, []);

  const handlePinCreated = (pin: Pin) => {
    refreshPins();
    setSelectedPin(pin);
  };

  const handlePinUpdated = () => {
    refreshPins();
    // 最新データで selectedPin を更新するため再取得後に同期する
    refreshPins().then(() => {
      // refreshPins は非同期で pins state を更新するため、選択中 pin は親の pins から再取得
    });
  };

  const handlePinDeleted = () => {
    setSelectedPin(null);
    refreshPins();
  };

  const handleGroupSelect = (group: { id: string }) => {
    setSelectedPin(null);
    navigate(`/map/${group.id}`);
  };

  const updatedSelectedPin = pins.find((p) => p.id === selectedPin?.id) ?? selectedPin;

  if (!groupId) return null;

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* 地図 */}
      <MapView
        pins={pins}
        onMapClick={handleMapClick}
        onPinClick={handlePinClick}
        selectedPinId={selectedPin?.id}
      />

      {/* ローディング */}
      {pinsLoading && (
        <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-white px-4 py-2 shadow-md flex items-center gap-2">
          <Spinner size="sm" />
          <span className="text-sm text-gray-600">ピンを読み込み中...</span>
        </div>
      )}

      {/* 上部ツールバー */}
      <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
        <GroupSwitcher
          groups={groups}
          currentGroup={currentGroup}
          onSelect={handleGroupSelect}
          uid={uid}
          onGroupsChanged={refreshGroups}
        />
      </div>

      {/* グループ招待コード表示 */}
      {currentGroup && (
        <div className="absolute right-14 top-4 z-10">
          <div className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-mono font-bold text-gray-600 shadow-md">
            招待コード: {currentGroup.inviteCode}
            {currentGroup.createdBy === uid && (
              <button
                type="button"
                onClick={handleRegenerateCode}
                disabled={regenerating}
                className="btn-press font-sans font-medium text-gray-400 underline hover:text-gray-600 disabled:opacity-50"
                title="招待コードを作り直す（今のコードは使えなくなります）"
              >
                {regenerating ? '更新中...' : '作り直す'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* グループ選択に戻るボタン */}
      <button
        onClick={() => navigate('/')}
        className="btn-press btn-icon btn-lift absolute bottom-4 right-4 z-10 rounded-full bg-white p-3 shadow-md hover:shadow-lg text-gray-600"
        aria-label="グループ選択に戻る"
        title="グループ選択に戻る"
      >
        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 111.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {/* ピン作成モーダル */}
      {pendingCoords && (
        <PinCreateModal
          open={true}
          onClose={() => setPendingCoords(null)}
          lat={pendingCoords.lat}
          lng={pendingCoords.lng}
          groupId={groupId}
          uid={uid}
          onCreated={handlePinCreated}
        />
      )}

      {/* ピン詳細パネル */}
      {updatedSelectedPin && (
        <PinDetailPanel
          pin={updatedSelectedPin}
          groupId={groupId}
          uid={uid}
          onClose={() => setSelectedPin(null)}
          onUpdated={handlePinUpdated}
          onDeleted={handlePinDeleted}
        />
      )}
    </div>
  );
}
