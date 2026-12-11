import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import pkg from "./package.json" with { type: "json" };

// connect-src allows any https origin because the Hugging Face endpoint is user-configurable (mirrors);
// scripts stay locked to the site itself. Build only: the dev server injects inline scripts.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self' https:",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

const csp: Plugin = {
  name: "csp",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" },
    { tag: "meta", attrs: { name: "referrer", content: "no-referrer" }, injectTo: "head-prepend" },
  ],
};

// Relative base: the site works from any sub-path (e.g. GitHub Pages /<repo>/).
export default defineConfig({
  base: "./",
  define: { "import.meta.env.APP_VERSION": JSON.stringify(pkg.version) },
  plugins: [react(), tailwindcss(), csp],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
});
