# Build the aibomgen-cli WebAssembly engine and the static web dashboard.

.PHONY: wasm test e2e dev build preview clean

wasm: ## Compile engine/ to web/public/aibomgen.wasm and copy Go's wasm_exec.js
	cd engine && GOOS=js GOARCH=wasm go build -trimpath -ldflags="-s -w" -o ../web/public/aibomgen.wasm .
	cp "$$(go env GOROOT)/lib/wasm/wasm_exec.js" web/public/wasm_exec.js

test: web/node_modules ## Engine tests (native) and web unit tests
	cd engine && go test ./...
	cd web && npm test

e2e: build ## Playwright smoke test against the production build
	cd web && npm run test:e2e

web/node_modules: web/package-lock.json
	cd web && npm ci
	touch web/node_modules

dev: wasm web/node_modules ## Start the Vite dev server
	cd web && npm run dev

build: wasm web/node_modules ## Production build into web/dist
	cd web && npm run build

preview: build
	cd web && npm run preview

clean:
	rm -f web/public/aibomgen.wasm web/public/wasm_exec.js
	rm -rf web/dist
