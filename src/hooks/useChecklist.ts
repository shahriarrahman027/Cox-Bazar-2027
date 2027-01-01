"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { GeneratedChecklistItem } from "@/types/trip";

const CHECKLIST_EVENT = "tripcraft-checklist-change";

const snapshotCache = new Map<
  string,
  { raw: string | null; parsed: string[]; defaults: string[] }
>();

function subscribeChecklist(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(CHECKLIST_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHECKLIST_EVENT, callback);
  };
}

function getStorageKey(tripId: string) {
  return `tripcraft-checklist-${tripId}`;
}

function readSnapshot(tripId: string, defaults: string[]): string[] {
  const key = getStorageKey(tripId);
  try {
    const raw = window.localStorage.getItem(key);
    const existing = snapshotCache.get(key);
    if (raw === null) {
      if (existing && existing.raw === null) {
        return existing.defaults;
      }
      snapshotCache.set(key, { raw: null, parsed: defaults, defaults });
      return defaults;
    }
    if (existing && existing.raw === raw) {
      return existing.parsed;
    }
    const parsed = JSON.parse(raw);
    const result = Array.isArray(parsed) ? parsed : defaults;
    snapshotCache.set(key, { raw, parsed: result, defaults });
    return result;
  } catch {
    return defaults;
  }
}

export function useChecklist(
  tripId: string,
  items: GeneratedChecklistItem[]
) {
  const defaultIds = useMemo(
    () => items.filter((item) => item.defaultChecked).map((item) => item.id),
    [items]
  );

  const getClientSnapshot = useCallback(
    () => readSnapshot(tripId, defaultIds),
    [tripId, defaultIds]
  );

  const getServerSnapshot = useCallback(() => defaultIds, [defaultIds]);

  const checkedIds = useSyncExternalStore(
    subscribeChecklist,
    getClientSnapshot,
    getServerSnapshot
  );

  const saveCheckedIds = useCallback(
    (next: string[]) => {
      const key = getStorageKey(tripId);
      try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(key, serialized);
        snapshotCache.set(key, {
          raw: serialized,
          parsed: next,
          defaults: defaultIds,
        });
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event(CHECKLIST_EVENT));
    },
    [tripId, defaultIds]
  );

  const toggleItem = useCallback(
    (id: string) => {
      const current = readSnapshot(tripId, defaultIds);
      const exists = current.includes(id);
      const next = exists
        ? current.filter((item) => item !== id)
        : [...current, id];
      saveCheckedIds(next);
    },
    [tripId, defaultIds, saveCheckedIds]
  );

  const resetChecklist = useCallback(() => {
    saveCheckedIds(defaultIds);
  }, [defaultIds, saveCheckedIds]);

  return {
    checkedIds,
    toggleItem,
    resetChecklist,
  };
}
