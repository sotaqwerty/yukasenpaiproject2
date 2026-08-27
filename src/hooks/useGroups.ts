import { useCallback, useEffect, useState } from 'react';
import { getGroups } from '../lib/firestore';
import { getUser } from '../lib/firestore';
import type { Group } from '../types';

export function useGroups(uid: string | null) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!uid) {
      setGroups([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await getUser(uid);
      if (!user || user.groupIds.length === 0) {
        setGroups([]);
        return;
      }
      const fetched = await getGroups(user.groupIds);
      setGroups(fetched);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'グループの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { groups, loading, error, refresh };
}
