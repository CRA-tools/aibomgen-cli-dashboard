
import { useState, useEffect, useRef } from "react";

export interface HFModel {
  id: string;
  pipeline_tag?: string;
  downloads?: number;
  likes?: number;
}

interface UseHFSearchResult {
  results: HFModel[];
  isLoading: boolean;
  error: string | null;
}

/**
 * Debounced search hook that queries the Hugging Face Hub API at baseUrl
 * (the public Hub when empty). Empty query returns an empty list without calling the API.
 */
export function useHFSearch(query: string, baseUrl = "", debounceMs = 300): UseHFSearchResult {
  const [results, setResults] = useState<HFModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const timer = setTimeout(async () => {
      // Cancel any in-flight request
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const base = baseUrl.trim().replace(/\/+$/, "") || "https://huggingface.co";

      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `${base}/api/models?search=${encodeURIComponent(trimmed)}&limit=10&sort=downloads&direction=-1`,
          { signal: ctrl.signal }
        );
        if (!res.ok) throw new Error(`HF API error: ${res.status}`);
        const data: HFModel[] = await res.json();
        setResults(data);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message);
        setResults([]);
      } finally {
        // A newer search may have started; only the current one ends the loading state.
        if (abortRef.current === ctrl) setIsLoading(false);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, baseUrl, debounceMs]);

  // An empty query shows nothing, without calling the API.
  if (!query.trim()) return { results: [], isLoading: false, error: null };
  return { results, isLoading, error };
}
