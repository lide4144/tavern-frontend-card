// openworld-loader.ts — Production loader template
// __OPENWORLD_BUNDLE__ is replaced at package time with the built JS content.
// DO NOT edit the placeholder string — it's matched by scripts/package-loader.mjs.

(function () {
  "use strict";

  var BUNDLE_CODE = "__OPENWORLD_BUNDLE__";

  var HTML_TEMPLATE = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#0a0a0a;color:#aaa;font-family:sans-serif;display:flex;justify-content:center;align-items:center;height:100vh}.loading{text-align:center}.loading h1{color:#b8860b;font-size:1.8rem;letter-spacing:.3em}.loading p{color:#666;font-size:.9rem}</style></head><body><div id="app"><div class="loading"><h1>边境之地</h1><p>加载中...</p></div></div><script>' + BUNDLE_CODE + "</script></body></html>";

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

    var blob = new Blob([HTML_TEMPLATE], { type: "text/html" });
    iframe.src = URL.createObjectURL(blob);
    document.body.appendChild(iframe);

    // ── Parent-side postMessage handler ──
    var trustedOrigin = null;

    window.addEventListener("message", function (event) {
      if (!trustedOrigin) trustedOrigin = event.origin;
      if (event.origin !== trustedOrigin) return;

      var msg = event.data;
      if (!msg || !msg.type) return;

      switch (msg.type) {
        case "EXIT_GAME":
          URL.revokeObjectURL(iframe.src);
          iframe.remove();
          break;

        case "LOAD_SAVE":
          handleLoadSave(event.source, msg.requestId, event.origin);
          break;

        case "WRITE_SAVE":
          handleWriteSave(msg.data, event.source, msg.requestId, event.origin);
          break;
      }
    });

    // ── SillyTavern tavern-helper integration ──
    async function handleLoadSave(source, requestId, origin) {
      try {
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

    // ── Cleanup ──
    window.addEventListener("pagehide", function () {
      URL.revokeObjectURL(iframe.src);
      iframe.remove();
    });
  });
})();
