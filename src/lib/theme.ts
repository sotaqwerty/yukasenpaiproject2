import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface AppTheme {
  primaryColor: string;
}

export const DEFAULT_THEME: AppTheme = {
  primaryColor: '#3b82f6',
};

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

// テーマ色は各ユーザーの users/{uid}.primaryColor に保存し、本人の画面にだけ反映する
export function subscribeTheme(uid: string, onChange: (theme: AppTheme) => void): () => void {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      const color = snap.data()?.primaryColor;
      onChange(typeof color === 'string' && COLOR_PATTERN.test(color) ? { primaryColor: color } : DEFAULT_THEME);
    },
    () => onChange(DEFAULT_THEME)
  );
}

export async function saveTheme(uid: string, theme: AppTheme): Promise<void> {
  if (!COLOR_PATTERN.test(theme.primaryColor)) throw new Error('色の形式が正しくありません');
  await updateDoc(doc(db, 'users', uid), { primaryColor: theme.primaryColor });
}
