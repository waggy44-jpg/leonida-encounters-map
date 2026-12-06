import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'leonida_completed_pins_v1';

function loadSavedPins(): Set<number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((n): n is number => typeof n === 'number'));
    }
  } catch {
    // Ignore storage errors
  }
  return new Set();
}

export function useCompletedPins() {
  const [completedIds, setCompletedIds] = useState<Set<number>>(loadSavedPins);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...completedIds].sort((a, b) => a - b)));
    } catch {
      // Ignore storage quota issues
    }
  }, [completedIds]);

  const toggleComplete = useCallback((id: number) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const exportProgress = useCallback(() => {
    return JSON.stringify(
      {
        app: 'leonida-encounters-map',
        version: 1,
        exportedAt: new Date().toISOString(),
        completedIds: [...completedIds].sort((a, b) => a - b),
      },
      null,
      2
    );
  }, [completedIds]);

  const importProgress = useCallback((rawJson: string): { ok: boolean; count: number; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      const list = Array.isArray(parsed) ? parsed : parsed?.completedIds;
      if (!Array.isArray(list)) {
        return { ok: false, count: 0, error: 'Invalid backup format (missing completedIds array).' };
      }
      const valid = list.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0);
      setCompletedIds(new Set(valid));
      return { ok: true, count: valid.length };
    } catch {
      return { ok: false, count: 0, error: 'Could not parse JSON backup.' };
    }
  }, []);

  const resetProgress = useCallback(() => {
    setCompletedIds(new Set());
  }, []);

  return {
    completedIds,
    toggleComplete,
    exportProgress,
    importProgress,
    resetProgress,
  };
}
