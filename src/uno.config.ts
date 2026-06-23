import { defineConfig, presetUno } from "unocss";
import { presetAttributify } from "unocss";
import transformerDirectives from "@unocss/transformer-directives";

export default defineConfig({
  presets: [presetUno(), presetAttributify()],
  transformers: [transformerDirectives()],
  theme: {
    colors: {
      dark: { DEFAULT: "#1a1a2e", light: "#2a2a3e" },
      blood: { DEFAULT: "#8b0000", light: "#cc0000" },
      gold: { DEFAULT: "#b8860b", light: "#daa520" },
    },
  },
  shortcuts: {
    "border-glow": "border border-gold/30 shadow-glow",
  },
});
