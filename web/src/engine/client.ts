// Typed promise RPC to the engine worker, plus a status store for the UI.
import { useSyncExternalStore } from "react";
import type {
  CompletenessResult, EngineInfo, GenerateRequest, GenerateResult, MergeRequest, MergeResult,
  Progress, ValidateRequest, ValidateResult, VulnScanRequest, VulnScanResult,
} from "@/lib/types";

export type EngineStatus =
  | { state: "loading" }
  | { state: "ready"; info: EngineInfo }
  | { state: "failed"; error: string };

let status: EngineStatus = { state: "loading" };
const listeners = new Set<() => void>();
function setStatus(s: EngineStatus) {
  status = s;
  listeners.forEach((l) => l());
}

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void; onProgress?: (p: Progress) => void };
const pending = new Map<number, Pending>();
let nextId = 1;

const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
worker.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.type === "ready") return setStatus({ state: "ready", info: m.info });
  if (m.type === "failed") {
    // Requests still open will never get an answer.
    pending.forEach((p) => p.reject(new Error(m.error)));
    pending.clear();
    return setStatus({ state: "failed", error: m.error });
  }
  const p = pending.get(m.id);
  if (!p) return;
  if (m.progress) return p.onProgress?.(m.progress);
  pending.delete(m.id);
  if (m.error !== undefined) p.reject(new Error(m.error));
  else p.resolve(m.result);
};
worker.onerror = (e) => setStatus({ state: "failed", error: e.message || "engine worker crashed" });
// Resolve public/ assets against the page, so the site works from any sub-path.
worker.postMessage({ type: "init", base: new URL(import.meta.env.BASE_URL, document.baseURI).href });

function call<T>(op: string, req: object, onProgress?: (p: Progress) => void): Promise<T> {
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject, onProgress });
    worker.postMessage({ id, op, req });
  });
}

export const engine = {
  generate: (req: GenerateRequest, onProgress?: (p: Progress) => void) => call<GenerateResult>("generate", req, onProgress),
  completeness: (bom: string) => call<CompletenessResult>("completeness", { bom }),
  validate: (req: ValidateRequest) => call<ValidateResult>("validate", req),
  merge: (req: MergeRequest) => call<MergeResult>("merge", req),
  vulnscan: (req: VulnScanRequest) => call<VulnScanResult>("vulnscan", req),
};

export function useEngineStatus(): EngineStatus {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status,
  );
}
