import { useRef, useSyncExternalStore } from 'react';

const TAPS = 5;
const MAX_GAP = 1000;

// Kept in memory only, so it turns off when the app restarts and never ends up in a backup.
let enabled = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useDeveloperMode = () => useSyncExternalStore(subscribe, () => enabled);

/** Returns a tap handler that turns developer mode on after five quick taps. */
export function useDeveloperTaps(onEnabled: () => void) {
  const taps = useRef({ count: 0, last: 0 });
  return () => {
    if (enabled) return;
    const now = Date.now();
    const { count, last } = taps.current;
    taps.current = { count: now - last > MAX_GAP ? 1 : count + 1, last: now };
    if (taps.current.count < TAPS) return;
    enabled = true;
    listeners.forEach((listener) => listener());
    onEnabled();
  };
}
