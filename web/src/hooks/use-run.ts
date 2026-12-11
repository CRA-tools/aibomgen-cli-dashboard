import { useState } from "react";

/**
 * Runs an async task and tracks its result, error and pending state.
 * Pass the current inputs as `key` to `run`; `stale(currentKey)` then says the shown result came from other inputs.
 */
export function useRun<T>() {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setPending] = useState(false);
  const [ranKey, setRanKey] = useState<string | null>(null);

  /** Resolves to the result, or undefined when the task failed (see `error`). */
  async function run(fn: () => Promise<T>, key: string | null = null): Promise<T | undefined> {
    setPending(true);
    setError(null);
    setData(null);
    setRanKey(key);
    try {
      const result = await fn();
      setData(result);
      return result;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }

  const stale = (currentKey: string) => data !== null && ranKey !== null && ranKey !== currentKey;

  return { data, error, isPending, run, stale };
}
