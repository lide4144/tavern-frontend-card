import { createApp } from "vue";
import App from "./App.vue";
import "uno.css";

// The script runs inside tavern-helper's hidden sandbox iframe.
// Vue must mount on the PARENT page (main ST window) to be visible.
// Reference: 8bit幻想 and other full-screen scripts use the same pattern.

const doc = parent.document;

// Move injected CSS from iframe to parent (vite-plugin-css-injected-by-js injects
// into the current document, but our components render on the parent page).
// Collect all style tags injected during module init.
const injectedStyles = Array.from(document.querySelectorAll("style"));
for (const style of injectedStyles) {
  doc.head.appendChild(style);
}

// Create mount point on the parent page
const root = doc.createElement("div");
root.id = "openworld-root";
root.style.cssText = "position:fixed;inset:0;z-index:99999";
doc.body.appendChild(root);

// Mount Vue app on the parent page
createApp(App).mount(root);

// Cleanup on unload (tavern-helper destroys the script iframe)
window.addEventListener("pagehide", () => {
  root.remove();
  for (const style of injectedStyles) {
    style.remove();
  }
});
