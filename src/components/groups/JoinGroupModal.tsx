import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { joinGroupByCode } from '../../lib/firestore';
import type { Group } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  uid: string;
  onJoined: (group: Group) => void;
}

export function JoinGroupModal({ open, onClose, uid, onJoined }: Props) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length !== 6) {
      setError('6桁のコードを入力してください');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const group = await joinGroupByCode(code.trim(), uid);
      onJoined(group);
      setCode('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '参加に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="グループに参加">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="招待コード"
          id="invite-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="例: AB1234"
          maxLength={6}
          error={error}
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>キャンセル</Button>
          <Button type="submit" disabled={code.trim().length !== 6 || loading}>
            {loading ? '参加中...' : '参加する'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
