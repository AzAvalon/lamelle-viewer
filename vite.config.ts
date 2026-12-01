import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

// GitHub Pages serves the site under /lamelle-viewer/; BASE_PATH overrides it (e.g. "/").
export default defineConfig({
  base: process.env.BASE_PATH ?? "/lamelle-viewer/",
  plugins: [vue()],
  // lamelle starts its workers with `new URL("./worker.js", import.meta.url)`: pre-bundling would
  // move lamelle.js away from its worker and its module
  optimizeDeps: { exclude: ["lamelle"] },
  worker: { format: "es" },
  // deck.gl is most of the main chunk
  build: { target: "es2022", sourcemap: true, chunkSizeWarningLimit: 1200 },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});
