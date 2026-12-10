//go:build js && wasm

// Command engine is the WebAssembly build of the dashboard engine. It exposes
//
//	globalThis.aibomgenCall(op: string, request: string, onProgress?: (json: string) => void): Promise<string>
//
// where request and the resolved value are JSON (see package core).
package main

import (
	"encoding/json"
	"fmt"
	"log/slog"
	"os"
	"syscall/js"

	"github.com/CRA-tools/aibomgen-cli-dashboard/engine/core"
)

func main() {
	// aibomgen-cli logs progress at INFO via slog; the UI shows progress itself,
	// so keep only warnings and errors (stderr ends up in the browser console).
	slog.SetDefault(slog.New(slog.NewTextHandler(os.Stderr, &slog.HandlerOptions{Level: slog.LevelWarn})))
	js.Global().Set("aibomgenCall", js.FuncOf(call))
	select {}
}

func call(_ js.Value, args []js.Value) any {
	op := args[0].String()
	req := args[1].String()
	var progress js.Value
	if len(args) > 2 && args[2].Type() == js.TypeFunction {
		progress = args[2]
	}

	executor := js.FuncOf(func(_ js.Value, p []js.Value) any {
		resolve, reject := p[0], p[1]
		// The aibomgen-cli calls block on HTTP (browser fetch), so they must
		// run off the JS event loop goroutine.
		go func() {
			defer func() {
				if r := recover(); r != nil {
					reject.Invoke(js.Global().Get("Error").New(fmt.Sprintf("engine panic: %v", r)))
				}
			}()
			var onProgress func(core.Progress)
			if !progress.IsUndefined() {
				onProgress = func(e core.Progress) {
					b, _ := json.Marshal(e)
					progress.Invoke(string(b))
				}
			}
			out, err := core.Call(op, []byte(req), onProgress)
			if err != nil {
				reject.Invoke(js.Global().Get("Error").New(err.Error()))
				return
			}
			resolve.Invoke(string(out))
		}()
		return nil
	})
	defer executor.Release()
	return js.Global().Get("Promise").New(executor)
}
