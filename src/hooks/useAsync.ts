/**
 * The loading / empty / error state machine, once.
 *
 * Every data-driven screen in the brief has to have all three states. Writing that by hand per
 * screen is how two of them end up without an error state, so it is written here: `status` is
 * never ambiguous, `reload` re-runs the query, and `useFocusReload` refreshes when the user comes
 * back from a screen that may have changed the data — which is most of them, since caring for the
 * dog on Home is what fills the charts on Diary.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncStatus = 'loading' | 'ready' | 'error';

export interface AsyncState<T> {
  data: T | null;
  status: AsyncStatus;
  error: string | null;
  reload: () => void;
}

export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<AsyncStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    loader()
      .then((value) => {
        if (cancelled || !mounted.current) return;
        setData(value);
        setStatus('ready');
        setError(null);
      })
      .catch((cause: unknown) => {
        if (cancelled || !mounted.current) return;
        setError(cause instanceof Error ? cause.message : 'Could not read your data.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
    // `loader` is intentionally not a dependency: it is a new closure on every render, and the
    // caller controls re-running through `deps`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { data, status, error, reload };
}

/** Re-runs an `useAsync` reload every time the screen regains focus. */
export function useFocusReload(reload: () => void): void {
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
}
