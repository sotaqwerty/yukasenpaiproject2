import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { AppTheme } from '../../lib/theme';

const PRESET_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f97316', '#a855f7', '#ec4899', '#0ea5e9', '#64748b'];

interface Props {
  open: boolean;
  onClose: () => void;
  theme: AppTheme;
  onSave: (theme: AppTheme) => Promise<void>;
}

export function ThemeSettingsModal({ open, onClose, theme, onSave }: Props) {
  const [color, setColor] = useState(theme.primaryColor);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setColor(theme.primaryColor);
  }, [open, theme.primaryColor]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ primaryColor: color });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="デザイン設定">
      <div className="flex flex-col gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">メインカラー</p>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setColor(preset)}
                className={`btn-press btn-icon h-9 w-9 rounded-full border-2 ${color === preset ? 'border-gray-900' : 'border-transparent'}`}
                style={{ backgroundColor: preset }}
                aria-label={preset}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-9 cursor-pointer rounded-full border-0 bg-transparent p-0"
              aria-label="カスタムカラー"
            />
          </div>
        </div>

        <div className="rounded-xl bg-gray-50 p-4">
          <p className="mb-2 text-xs text-gray-500">プレビュー</p>
          <button
            type="button"
            className="btn-press rounded-lg px-4 py-2 text-sm font-medium text-white"
            style={{ backgroundColor: color }}
          >
            ボタンの見た目
          </button>
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            キャンセル
          </Button>
          <Button className="flex-1" onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '保存（自分の画面だけ）'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
