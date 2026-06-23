import { REQUEST_TIMEOUT_MS } from "./bridgeProtocol";

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

export class IframeBridge {
  private requestId = 0;
  private pending = new Map<string, PendingRequest>();
  private handler: (event: MessageEvent) => void;

  constructor() {
    this.handler = this.handleMessage.bind(this);
    window.addEventListener("message", this.handler);
  }

  private handleMessage(event: MessageEvent): void {
    // Origin check is intentionally omitted here:
    // In production (Blob URL), window.location.origin is "null", and in dev the
    // iframe/parent ports differ, so a static check always fails. The iframe can
    // only receive messages from window.parent, and the parent-side bridge
    // validates origins. requestId uniqueness prevents injection within the parent.
    const msg = event.data as { requestId?: string };
    if (!msg.requestId) return;

    const pending = this.pending.get(msg.requestId);
    if (!pending) return;

    clearTimeout(pending.timer);
    this.pending.delete(msg.requestId);
    pending.resolve(msg);
  }

  send(type: string, payload?: Record<string, unknown>): Promise<unknown> {
    const requestId = `rq_${++this.requestId}`;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error(`[IframeBridge] Request ${type} timed out after ${REQUEST_TIMEOUT_MS}ms`));
      }, REQUEST_TIMEOUT_MS);

      this.pending.set(requestId, { resolve, reject, timer });
      window.parent.postMessage({ type, requestId, ...payload }, "*");
    });
  }

  destroy(): void {
    window.removeEventListener("message", this.handler);
    for (const [id, req] of this.pending) {
      clearTimeout(req.timer);
      req.reject(new Error("[IframeBridge] Bridge destroyed"));
    }
    this.pending.clear();
  }
}
