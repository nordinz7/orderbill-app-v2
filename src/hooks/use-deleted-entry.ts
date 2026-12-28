import { useSyncExternalStore } from 'react';

type DeletedEntry = { id: number; customerId: number };

let current: DeletedEntry | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

/** Remembers the entry just deleted in the form, so the list can offer Undo for a few seconds. */
export function setDeletedEntry(entry: DeletedEntry | null) {
  clearTimeout(timer);
  current = entry;
  if (entry) timer = setTimeout(() => setDeletedEntry(null), 6000);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useDeletedEntry = () => useSyncExternalStore(subscribe, () => current);
