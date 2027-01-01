"use client";

import { useCallback, useSyncExternalStore } from "react";
import { CHECKLIST_ITEMS } from "@/data/mockOperationsData";

const CHECKLIST_STORAGE_KEY = "coxs-bazar-2027-checklist";
const CHECKLIST_EVENT = "coxs-bazar-checklist-change";

const DEFAULT_CHECKED_IDS: string[] = CHECKLIST_ITEMS.filter(
  (item) => item.defaultChecked
).map((item) => item.id);

let cachedRaw: string | null = null;
let cachedCheckedIds: string[] = DEFAULT_CHECKED_IDS;

function subscribeChecklist(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(CHECKLIST_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHECKLIST_EVENT, callback);
  };
}

function getChecklistSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (raw === null) {
      cachedRaw = null;
      cachedCheckedIds = DEFAULT_CHECKED_IDS;
      return DEFAULT_CHECKED_IDS;
    }
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      const parsed = JSON.parse(raw);
      cachedCheckedIds = Array.isArray(parsed) ? parsed : DEFAULT_CHECKED_IDS;
    }
    return cachedCheckedIds;
  } catch {
    return DEFAULT_CHECKED_IDS;
  }
}

function getChecklistServerSnapshot(): string[] {
  return DEFAULT_CHECKED_IDS;
}

export function useChecklist() {
  const checkedIds = useSyncExternalStore(
    subscribeChecklist,
    getChecklistSnapshot,
    getChecklistServerSnapshot
  );

  const saveCheckedIds = useCallback((next: string[]) => {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedCheckedIds = next;
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
    window.dispatchEvent(new Event(CHECKLIST_EVENT));
  }, []);

  const toggleItem = useCallback(
    (id: string) => {
      const current = getChecklistSnapshot();
      const exists = current.includes(id);
      const next = exists
        ? current.filter((item) => item !== id)
        : [...current, id];
      saveCheckedIds(next);
    },
    [saveCheckedIds]
  );

  const resetChecklist = useCallback(() => {
    saveCheckedIds(DEFAULT_CHECKED_IDS);
  }, [saveCheckedIds]);

  return {
    checkedIds,
    toggleItem,
    resetChecklist,
  };
}
