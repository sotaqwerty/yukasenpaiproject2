import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { createGroup } from '../../lib/firestore';
import type { Group } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  uid: string;
  onCreated: (group: Group) => void;
}

export function CreateGroupModal({ open, onClose, uid, onCreated }: Props) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const group = await createGroup(name.trim(), uid);
      onCreated(group);
      setName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'グループの作成に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="グループを作成">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="グループ名"
          id="group-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例: 旅行仲間"
          maxLength={50}
          error={error}
          autoFocus
        />
        <p className="text-xs text-gray-500">作成後に6桁の招待コードが発行されます。</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>キャンセル</Button>
          <Button type="submit" disabled={!name.trim() || loading}>
            {loading ? '作成中...' : '作成する'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
