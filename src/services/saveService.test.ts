import { describe, it, expect, vi, beforeEach } from "vitest";
import { createSaveService } from "./saveService";
import type { GameSave } from "@/types/save";

describe("saveService", () => {
  const mockSend = vi.fn();

  beforeEach(() => {
    mockSend.mockReset();
  });

  it("calls bridge.send with LOAD_SAVE and returns a GameSave", async () => {
    const mockSave = {
      version: 1,
      player: { name: "测试" },
      world: {},
      meta: { lastTickAt: Date.now(), createdAt: Date.now() },
    };
    mockSend.mockResolvedValueOnce({ type: "LOAD_SAVE_RESULT", data: mockSave });
    const service = createSaveService({ send: mockSend } as any);
    const result = await service.loadSave();
    expect(mockSend).toHaveBeenCalledWith("LOAD_SAVE");
    expect(result.player.name).toBe("测试");
  });

  it("returns new save when bridge returns null", async () => {
    mockSend.mockResolvedValueOnce({ type: "LOAD_SAVE_RESULT", data: null });
    const service = createSaveService({ send: mockSend } as any);
    const result = await service.loadSave();
    expect(result.meta.createdAt).toBeGreaterThan(0); // fresh save
  });

  it("handles write errors gracefully", async () => {
    mockSend.mockResolvedValueOnce({ type: "WRITE_SAVE_RESULT", ok: true });
    const service = createSaveService({ send: mockSend } as any);
    const ok = await service.writeSave({} as GameSave);
    expect(ok).toBe(true);
  });

  it("returns false on write failure", async () => {
    mockSend.mockRejectedValueOnce(new Error("timeout"));
    const service = createSaveService({ send: mockSend } as any);
    const ok = await service.writeSave({} as GameSave);
    expect(ok).toBe(false);
  });
});
