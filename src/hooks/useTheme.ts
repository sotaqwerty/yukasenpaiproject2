import { useEffect, useState } from 'react';
import { DEFAULT_THEME, saveTheme, subscribeTheme } from '../lib/theme';
import type { AppTheme } from '../lib/theme';

export function useTheme() {
  const [theme, setTheme] = useState<AppTheme>(DEFAULT_THEME);

  useEffect(() => {
    const unsubscribe = subscribeTheme((next) => {
      setTheme(next);
      document.documentElement.style.setProperty('--color-primary', next.primaryColor);
    });
    return unsubscribe;
  }, []);

  return { theme, saveTheme };
}
