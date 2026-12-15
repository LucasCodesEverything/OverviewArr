import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export interface QueryState<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
}

/**
 * Tiny fetch hook: loads on mount and whenever `key` changes, optionally polls
 * every `intervalMs` while the app is in the foreground.
 */
export function useQuery<T>(key: string, fn: () => Promise<T>, intervalMs?: number): QueryState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const alive = useRef(true);

  const run = useCallback(async () => {
    try {
      const d = await fnRef.current();
      if (!alive.current) return;
      setData(d);
      setError(undefined);
    } catch (e: any) {
      if (alive.current) setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    setLoading(true);
    setData(undefined);
    run();
    if (!intervalMs) return () => void (alive.current = false);
    let active = AppState.currentState !== 'background';
    const sub = AppState.addEventListener('change', (s) => (active = s === 'active'));
    const t = setInterval(() => active && run(), intervalMs);
    return () => {
      alive.current = false;
      clearInterval(t);
      sub.remove();
    };
  }, [key, intervalMs, run]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  }, [run]);

  return { data, error, loading, refreshing, refresh };
}
