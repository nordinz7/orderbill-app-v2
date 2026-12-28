import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Database } from '@/db/schema';

let version = 0;
const listeners = new Set<() => void>();

/** Call after every write, so all open screens read the new data. */
export function notifyDataChanged() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Keep `run` stable with useCallback. `data` is undefined until the first read finishes. */
export function useDbQuery<T>(run: (db: Database) => Promise<T>) {
  const db = useSQLiteContext();
  const dataVersion = useSyncExternalStore(subscribe, () => version);
  const [state, setState] = useState<{ data?: T; error?: unknown }>({});

  useEffect(() => {
    let active = true;
    run(db).then(
      (data) => active && setState({ data }),
      (error: unknown) => active && setState((previous) => ({ data: previous.data, error }))
    );
    return () => {
      active = false;
    };
  }, [db, run, dataVersion]);

  return state;
}
