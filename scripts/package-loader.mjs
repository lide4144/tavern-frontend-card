// scripts/package-loader.mjs
// Post-build: inlines the built IIFE bundle into the loader template.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

// Read built bundle
const bundlePath = resolve(ROOT, "dist", "openworld-card.iife.js");
let bundleCode;
try {
  bundleCode = readFileSync(bundlePath, "utf-8");
} catch {
  console.error("Build output not found. Run `npm run build` first.");
  process.exit(1);
}

// Escape for safe embedding inside a JS string literal
bundleCode = bundleCode
  .replace(/\\/g, "\\\\")
  .replace(/'/g, "\\'")
  .replace(/\n/g, "\\n")
  .replace(/\r/g, "")
  .replace(/<\//g, "<\\/");

// Read loader template
const templatePath = resolve(ROOT, "loader", "openworld-loader.ts");
let template = readFileSync(templatePath, "utf-8");

// Replace placeholder
const placeholder = '"__OPENWORLD_BUNDLE__"';
if (!template.includes(placeholder)) {
  console.error("Placeholder `__OPENWORLD_BUNDLE__` not found in loader template.");
  process.exit(1);
}
// Use a replacer function to avoid $&, $`, $' interpretation by String.replace
template = template.replace(placeholder, () => "'" + bundleCode + "'");

// Write output
const outputPath = resolve(ROOT, "dist", "openworld-loader.js");
writeFileSync(outputPath, template, "utf-8");

console.log("✓ openworld-loader.js written to dist/");
console.log("  Bundle size: " + (Buffer.byteLength(bundleCode, "utf-8") / 1024).toFixed(1) + " KB");
