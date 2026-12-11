import { beforeAll, expect, test, vi } from "vitest";

// A stand-in for the engine worker: records what the client posts and lets the test answer.
class FakeWorker {
  static last: FakeWorker;
  posted: { id?: number; op?: string; type?: string }[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  constructor() {
    FakeWorker.last = this;
  }
  postMessage(m: { id?: number }) {
    this.posted.push(m);
  }
  reply(data: unknown) {
    this.onmessage!({ data });
  }
}

let client: typeof import("./client");
let w: FakeWorker;

beforeAll(async () => {
  vi.stubGlobal("Worker", FakeWorker);
  client = await import("./client");
  w = FakeWorker.last;
});

const lastId = () => w.posted.at(-1)!.id!;

test("starts the worker with an init message", () => {
  expect(w.posted[0]).toMatchObject({ type: "init" });
});

test("resolves a call with its result and routes progress", async () => {
  const onProgress = vi.fn();
  const p = client.engine.generate({ model_ids: ["a/b"] } as never, onProgress);
  expect(w.posted.at(-1)).toMatchObject({ op: "generate" });
  w.reply({ id: lastId(), progress: { done: 1 } });
  w.reply({ id: lastId(), result: { files: [] } });
  await expect(p).resolves.toEqual({ files: [] });
  expect(onProgress).toHaveBeenCalledWith({ done: 1 });
});

test("matches replies to requests by id", async () => {
  const a = client.engine.completeness("A");
  const idA = lastId();
  const b = client.engine.completeness("B");
  w.reply({ id: lastId(), result: "b" });
  w.reply({ id: idA, result: "a" });
  await expect(a).resolves.toBe("a");
  await expect(b).resolves.toBe("b");
});

test("rejects a call with the engine's error", async () => {
  const p = client.engine.validate({} as never);
  w.reply({ id: lastId(), error: "bad BOM" });
  await expect(p).rejects.toThrow("bad BOM");
});

test("a worker failure rejects open calls and marks the engine failed", async () => {
  const p = client.engine.merge({} as never);
  w.reply({ type: "failed", error: "out of memory" });
  await expect(p).rejects.toThrow("out of memory");
  const { renderHook } = await import("@testing-library/react");
  const { result } = renderHook(() => client.useEngineStatus());
  expect(result.current).toEqual({ state: "failed", error: "out of memory" });
});
