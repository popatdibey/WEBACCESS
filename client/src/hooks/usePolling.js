import { useEffect, useRef } from 'react';

/**
 * Runs an async callback on a fixed interval until stopWhen() returns true or unmount.
 */
export function usePolling(callback, { intervalMs = 2000, enabled = true } = {}) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    let timer = null;

    async function tick() {
      if (cancelled) return;
      const shouldStop = await savedCallback.current();
      if (!cancelled && !shouldStop) {
        timer = setTimeout(tick, intervalMs);
      }
    }

    tick();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [intervalMs, enabled]);
}
