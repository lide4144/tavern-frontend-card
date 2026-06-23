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
    // In production, build to a single JS entry that self-mounts
    // The HTML is provided by the loader script's Blob URL, not from dist/
    rollupOptions: {
      input: "src/main.ts",
      output: {
        entryFileNames: "openworld-card.[format].js",
        format: "iife",
        name: "OpenWorldCard",
        inlineDynamicImports: true,
      },
    },
    // Inline all CSS into the JS to make it fully self-contained
    cssCodeSplit: false,
  },
  resolve: {
    alias: { "@": "/src" },
  },
});
