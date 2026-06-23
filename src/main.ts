import { createApp } from "vue";
import App from "./App.vue";
import "uno.css";

// The script runs inside tavern-helper's iframe, which has no #app div.
// Create our own mount point.
const root = document.createElement("div");
root.id = "openworld-root";
document.body.appendChild(root);

createApp(App).mount(root);
