import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { IframeBridge } from "./iframeBridge";

describe("IframeBridge", () => {
  let bridge: IframeBridge;
  const mockAddEventListener = vi.fn();
  const mockRemoveEventListener = vi.fn();
  const mockPostMessage = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Simulate iframe environment
    Object.defineProperty(window, "location", {
      value: { origin: "http://localhost:5173" },
      writable: true,
    });
    window.parent = { postMessage: mockPostMessage } as any;
    window.addEventListener = mockAddEventListener;
    window.removeEventListener = mockRemoveEventListener;
    bridge = new IframeBridge();
  });

  afterEach(() => {
    bridge.destroy();
  });

  it("registers a message listener on construction", () => {
    expect(mockAddEventListener).toHaveBeenCalledWith("message", expect.any(Function));
  });

  it("sends a postMessage to parent on send()", async () => {
    // Start the send, then simulate response
    const promise = bridge.send("LOAD_SAVE");
    const sentCall = mockPostMessage.mock.calls[0][0];
    expect(sentCall.type).toBe("LOAD_SAVE");
    expect(sentCall.requestId).toBeDefined();
    // Simulate parent response
    const handler = mockAddEventListener.mock.calls[0][1];
    handler({ origin: "http://localhost:5173", data: { type: "LOAD_SAVE_RESULT", requestId: sentCall.requestId, data: null } });
    const result = await promise;
    expect(result).toEqual({ type: "LOAD_SAVE_RESULT", requestId: sentCall.requestId, data: null });
  });

  it("processes messages from any origin (parent-side handles origin validation)", async () => {
    const handler = mockAddEventListener.mock.calls[0][1];
    const promise = bridge.send("LOAD_SAVE");
    const sentCall = mockPostMessage.mock.calls[0][0];
    // Different origin from iframe — still accepted because iframe-side
    // origin check was removed (window.location.origin is "null" in Blob URL
    // production mode, and port differs in dev, so a static check always fails).
    handler({ origin: "http://evil.com", data: { type: "LOAD_SAVE_RESULT", requestId: sentCall.requestId, data: "hacked" } });
    const result = await promise;
    expect(result).toEqual({ type: "LOAD_SAVE_RESULT", requestId: sentCall.requestId, data: "hacked" });
  });
});
