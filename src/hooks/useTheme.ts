import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_THEME, saveTheme as saveUserTheme, subscribeTheme } from '../lib/theme';
import type { AppTheme } from '../lib/theme';
import { useAuth } from './useAuth';

export function useTheme() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [theme, setTheme] = useState<AppTheme>(DEFAULT_THEME);

  useEffect(() => {
    const apply = (next: AppTheme) => {
      setTheme(next);
      document.documentElement.style.setProperty('--color-primary', next.primaryColor);
    };
    // 未ログインのときは既定の色に戻す
    if (!uid) {
      apply(DEFAULT_THEME);
      return;
    }
    return subscribeTheme(uid, apply);
  }, [uid]);

  const saveTheme = useCallback(
    async (next: AppTheme) => {
      if (uid) await saveUserTheme(uid, next);
    },
    [uid]
  );

  return { theme, saveTheme };
}
