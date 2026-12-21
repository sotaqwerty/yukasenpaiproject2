import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { joinGroupByCode } from '../../lib/firestore';
import type { Group } from '../../types';

// 新しい招待コードは 8 文字。作り直す前のグループには 6 文字のコードが残っている
const isValidCode = (c: string) => c.length === 6 || c.length === 8;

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
    if (!isValidCode(code.trim())) {
      setError('8桁（以前のコードは6桁）の招待コードを入力してください');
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
          placeholder="例: AB2C3D4E"
          maxLength={8}
          error={error}
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>キャンセル</Button>
          <Button type="submit" disabled={!isValidCode(code.trim()) || loading}>
            {loading ? '参加中...' : '参加する'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
