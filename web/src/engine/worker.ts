// Runs the Go (WebAssembly) build of aibomgen-cli off the main thread.
//
// Protocol (main to worker): {type:"init", base} once, then {id, op, req}.
// Protocol (worker to main): {type:"ready", info} | {type:"failed", error} |
//                           {id, progress} | {id, result} | {id, error}.

type GoClass = new () => { importObject: WebAssembly.Imports; run(i: WebAssembly.Instance): Promise<void> };
type Call = (op: string, req: string, onProgress?: (json: string) => void) => Promise<string>;
const g = globalThis as unknown as { Go: GoClass; aibomgenCall: Call };

async function boot(base: string) {
  // wasm_exec.js is Go's classic-script loader; importing it defines globalThis.Go.
  await import(/* @vite-ignore */ new URL("wasm_exec.js", base).href);
  const go = new g.Go();
  const { instance } = await WebAssembly.instantiateStreaming(fetch(new URL("aibomgen.wasm", base)), go.importObject);
  // main() blocks forever, so this only resolves if the Go program died (e.g. out of memory).
  void go.run(instance).then(() => self.postMessage({ type: "failed", error: "The engine stopped. Reload the page." }));
  return JSON.parse(await g.aibomgenCall("version", "{}"));
}

let ready: Promise<unknown> | undefined;

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  if (msg.type === "init") {
    ready = boot(msg.base);
    ready.then(
      (info) => self.postMessage({ type: "ready", info }),
      (err) => self.postMessage({ type: "failed", error: String(err?.message ?? err) }),
    );
    return;
  }
  const { id, op, req } = msg;
  try {
    await ready;
    const out = await g.aibomgenCall(op, JSON.stringify(req), (p) => self.postMessage({ id, progress: JSON.parse(p) }));
    self.postMessage({ id, result: JSON.parse(out) });
  } catch (err) {
    self.postMessage({ id, error: String((err as Error)?.message ?? err) });
  }
};
