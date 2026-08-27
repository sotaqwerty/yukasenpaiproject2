import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface AppTheme {
  primaryColor: string;
}

export const DEFAULT_THEME: AppTheme = {
  primaryColor: '#3b82f6',
};

const themeDocRef = doc(db, 'settings', 'appearance');

export function subscribeTheme(onChange: (theme: AppTheme) => void): () => void {
  return onSnapshot(themeDocRef, (snap) => {
    onChange(snap.exists() ? { ...DEFAULT_THEME, ...snap.data() } : DEFAULT_THEME);
  });
}

export async function saveTheme(theme: AppTheme): Promise<void> {
  await setDoc(themeDocRef, theme);
}
