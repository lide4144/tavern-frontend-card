/// <reference types="vitest" />
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import UnoCSS from "unocss/vite";
import cssInjectedByJsPlugin from "vite-plugin-css-injected-by-js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [vue(), UnoCSS({ configFile: resolve(__dirname, "src/uno.config.ts") }), cssInjectedByJsPlugin()],
  test: {
    environment: "happy-dom",
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      external: ["vue"],
      input: "src/main.ts",
      output: {
        entryFileNames: "openworld-card.iife.js",
        format: "iife",
        name: "OpenWorldCard",
        inlineDynamicImports: true,
        globals: { vue: "Vue" },
      },
    },
    // CSS is inlined into the JS bundle — the script runs inside tavern-helper's
    // iframe, so there's no external HTML to link a stylesheet.
    cssCodeSplit: false,
    // Vue is external — tavern-helper already loads it from CDN:
    // https://cdn.jsdelivr.net/npm/vue/dist/vue.runtime.global.prod.min.js
  },
  resolve: {
    alias: { "@": "/src" },
  },
});
