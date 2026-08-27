import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { createPin } from '../../lib/firestore';
import type { Pin } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  lat: number;
  lng: number;
  groupId: string;
  uid: string;
  onCreated: (pin: Pin) => void;
}

export function PinCreateModal({ open, onClose, lat, lng, groupId, uid, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [memo, setMemo] = useState('');
  const [visitedDate, setVisitedDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    setError('');
    try {
      const pin = await createPin(
        groupId,
        {
          lat,
          lng,
          title: title.trim(),
          memo: memo.trim(),
          visitedDate: visitedDate ? new Date(visitedDate) : null,
        },
        uid
      );
      onCreated(pin);
      setTitle('');
      setMemo('');
      setVisitedDate('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ピンの作成に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="ピンを追加">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="タイトル *"
          id="pin-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="場所の名前"
          maxLength={100}
          autoFocus
          error={error}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="pin-memo" className="text-sm font-medium text-gray-700">メモ</label>
          <textarea
            id="pin-memo"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="思い出や感想など"
            rows={3}
            maxLength={500}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
          />
        </div>
        <Input
          label="訪問日"
          id="visited-date"
          type="date"
          value={visitedDate}
          onChange={(e) => setVisitedDate(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>キャンセル</Button>
          <Button type="submit" disabled={!title.trim() || loading}>
            {loading ? '保存中...' : '保存する'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
