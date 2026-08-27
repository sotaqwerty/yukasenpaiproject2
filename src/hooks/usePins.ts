import { useCallback, useEffect, useState } from 'react';
import { getPins } from '../lib/firestore';
import type { Pin } from '../types';

export function usePins(groupId: string | null) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!groupId) {
      setPins([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const fetched = await getPins(groupId);
      setPins(fetched);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ピンの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { pins, loading, error, refresh };
}
