import { useCallback, useMemo, useState } from 'react';
import { UPDATE_LOG } from '../data/updates';

const STORAGE_KEY = 'leonida_last_seen_update_v1';

function loadLastSeenId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function useUpdateLog() {
  const [lastSeenId, setLastSeenId] = useState<string | null>(loadLastSeenId);

  const unreadIds = useMemo(() => {
    if (UPDATE_LOG.length === 0) return new Set<string>();
    if (!lastSeenId) {
      return new Set<string>([UPDATE_LOG[0].id]);
    }
    const idx = UPDATE_LOG.findIndex((u) => u.id === lastSeenId);
    if (idx === -1) {
      return new Set<string>(UPDATE_LOG.map((u) => u.id));
    }
    return new Set<string>(UPDATE_LOG.slice(0, idx).map((u) => u.id));
  }, [lastSeenId]);

  const latestUpdate = UPDATE_LOG[0] ?? null;
  const hasUnread = unreadIds.size > 0;

  const markAllSeen = useCallback(() => {
    if (!latestUpdate) return;
    setLastSeenId(latestUpdate.id);
    try {
      localStorage.setItem(STORAGE_KEY, latestUpdate.id);
    } catch {
      // Ignore storage quota errors
    }
  }, [latestUpdate]);

  return {
    updates: UPDATE_LOG,
    unreadIds,
    hasUnread,
    latestUpdate,
    markAllSeen,
  };
}
