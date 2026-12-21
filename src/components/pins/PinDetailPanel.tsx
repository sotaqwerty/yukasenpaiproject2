import { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { PhotoUploader } from './PhotoUploader';
import { PhotoGallery } from './PhotoGallery';
import { updatePin, deletePin } from '../../lib/firestore';
import type { Pin } from '../../types';

interface Props {
  pin: Pin;
  groupId: string;
  uid: string;
  onClose: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
}

function toDateString(ts: { toDate(): Date } | null): string {
  if (!ts) return '';
  const d = ts.toDate();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function PinDetailPanel({ pin, groupId, uid, onClose, onUpdated, onDeleted }: Props) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(pin.title);
  const [memo, setMemo] = useState(pin.memo);
  const [visitedDate, setVisitedDate] = useState(toDateString(pin.visitedDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await updatePin(
        groupId,
        pin.id,
        { title: title.trim(), memo: memo.trim(), visitedDate: visitedDate ? new Date(visitedDate) : null },
        uid
      );
      setEditing(false);
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`「${pin.title}」を削除しますか？`)) return;
    try {
      await deletePin(groupId, pin.id);
      onDeleted();
    } catch {
      alert('削除に失敗しました');
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex max-h-[70vh] flex-col rounded-t-2xl bg-white shadow-2xl">
      {/* ドラッグハンドル */}
      <div className="flex justify-center pt-3 pb-1">
        <div className="h-1 w-10 rounded-full bg-gray-300" />
      </div>

      <div className="flex items-center justify-between px-4 pb-2">
        {editing ? (
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-lg font-bold"
            autoFocus
          />
        ) : (
          <h2 className="text-lg font-bold text-gray-900">{pin.title}</h2>
        )}
        <button onClick={onClose} className="btn-press btn-icon ml-2 rounded-full p-1 text-gray-400 hover:bg-gray-100">
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-safe">
        <div className="flex flex-col gap-4 pb-6">
          {pin.visitedDate && !editing && (
            <p className="text-sm text-gray-500">
              📅 {toDateString(pin.visitedDate).replace(/-/g, '/')} 訪問
            </p>
          )}

          {editing ? (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">メモ</label>
                <textarea
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  rows={3}
                  maxLength={500}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
                />
              </div>
              <Input
                label="訪問日"
                type="date"
                value={visitedDate}
                onChange={(e) => setVisitedDate(e.target.value)}
              />
              {error && <p className="text-xs text-red-500">{error}</p>}
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSave} disabled={!title.trim() || saving}>
                  {saving ? '保存中...' : '保存'}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
                  キャンセル
                </Button>
              </div>
            </>
          ) : (
            <>
              {pin.memo && <p className="text-sm text-gray-700 whitespace-pre-wrap">{pin.memo}</p>}
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                  編集
                </Button>
                <Button size="sm" variant="danger" onClick={handleDelete}>
                  削除
                </Button>
              </div>
            </>
          )}

          <div className="border-t pt-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-gray-700">写真 ({pin.photos.length}枚)</p>
              <PhotoUploader
                groupId={groupId}
                pinId={pin.id}
                uid={uid}
                onUploaded={onUpdated}
              />
            </div>
            <PhotoGallery
              photos={pin.photos}
              groupId={groupId}
              pinId={pin.id}
              uid={uid}
              onChanged={onUpdated}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
