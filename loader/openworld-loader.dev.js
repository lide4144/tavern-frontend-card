// openworld-loader.dev.js
// Dev mode: points the iframe to the Vite dev server for HMR.
// Place this file in SillyTavern's scripts/ directory during development.
// Move to dist/openworld-loader.js for production.

(function () {
  "use strict";

  var IFRAME_DEV_URL = "http://localhost:5173";

  // Wait for SillyTavern's jQuery to be ready
  $(function () {
    var iframe = document.createElement("iframe");
    iframe.style.cssText = [
      "position: fixed",
      "inset: 0",
      "width: 100vw",
      "height: 100vh",
      "z-index: 99999",
      "border: none",
    ].join(";");
    iframe.src = IFRAME_DEV_URL;

    document.body.appendChild(iframe);
    console.log("[OpenWorldCard] Dev iframe mounted, src:", IFRAME_DEV_URL);

    // ── Parent-side postMessage handler ──
    var trustedOrigin = null;

    window.addEventListener("message", function (event) {
      if (!trustedOrigin) trustedOrigin = event.origin;
      if (event.origin !== trustedOrigin) return;

      var msg = event.data;
      if (!msg || !msg.type) return;

      switch (msg.type) {
        case "EXIT_GAME":
          iframe.remove();
          console.log("[OpenWorldCard] Game exited via iframe request");
          break;

        case "LOAD_SAVE":
          handleLoadSave(event.source, msg.requestId, event.origin);
          break;

        case "WRITE_SAVE":
          handleWriteSave(msg.data, event.source, msg.requestId, event.origin);
          break;

        default:
          console.warn("[OpenWorldCard] Unknown message type:", msg.type);
      }
    });

    // ── SillyTavern tavern-helper integration ──
    async function handleLoadSave(source, requestId, origin) {
      try {
        // Use tavern-helper if available, otherwise SillyTavern's getVariables
        var getVars = window.tavern_wh?.getVariables || window.getVariables;
        if (!getVars) {
          source.postMessage({ type: "LOAD_SAVE_RESULT", requestId: requestId, data: null }, origin);
          return;
        }
        var variables = await getVars({ type: "chat" });
        var raw = variables["openworld_save"] || null;
        source.postMessage({ type: "LOAD_SAVE_RESULT", requestId: requestId, data: raw }, origin);
      } catch (err) {
        console.error("[OpenWorldCard] LOAD_SAVE error:", err);
        source.postMessage({ type: "LOAD_SAVE_RESULT", requestId: requestId, data: null }, origin);
      }
    }

    async function handleWriteSave(data, source, requestId, origin) {
      try {
        var updateVars = window.tavern_wh?.updateVariablesWith || window.updateVariablesWith;
        if (!updateVars) {
          source.postMessage({ type: "WRITE_SAVE_RESULT", requestId: requestId, ok: false }, origin);
          return;
        }
        await updateVars(function (vars) {
          vars["openworld_save"] = data;
          return vars;
        }, { type: "chat" });
        source.postMessage({ type: "WRITE_SAVE_RESULT", requestId: requestId, ok: true }, origin);
      } catch (err) {
        console.error("[OpenWorldCard] WRITE_SAVE error:", err);
        source.postMessage({ type: "WRITE_SAVE_RESULT", requestId: requestId, ok: false }, origin);
      }
    }

    // ── Cleanup on page unload ──
    window.addEventListener("pagehide", function () {
      iframe.remove();
      console.log("[OpenWorldCard] iframe removed on pagehide");
    });
  });
})();
