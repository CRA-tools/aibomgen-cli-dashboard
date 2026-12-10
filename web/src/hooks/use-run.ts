import { useState } from "react";

/** Runs an async task and tracks its result, error and pending state. */
export function useRun<T>() {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setPending] = useState(false);

  /** Resolves to the result, or undefined when the task failed (see `error`). */
  async function run(fn: () => Promise<T>): Promise<T | undefined> {
    setPending(true);
    setError(null);
    setData(null);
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

  return { data, error, isPending, run };
}
