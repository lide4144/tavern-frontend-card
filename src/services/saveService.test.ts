import { describe, it, expect, vi, beforeEach } from "vitest";
import { saveService } from "./saveService";

// Mock TavernHelper global
const mockTavernHelper = {
  getVariables: vi.fn(),
  updateVariablesWith: vi.fn(),
};

(globalThis as any).TavernHelper = mockTavernHelper;

describe("saveService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads save from TavernHelper chat variables", () => {
    mockTavernHelper.getVariables.mockReturnValueOnce({
      openworld_save: {
        version: 1,
        player: { name: "测试" },
        world: {},
        meta: { lastTickAt: Date.now(), totalPlayTimeMs: 0, createdAt: Date.now() },
        activeCombat: null,
      },
    });

    const result = saveService.loadSave();
    expect(mockTavernHelper.getVariables).toHaveBeenCalledWith({ type: "chat" });
    expect(result.player.name).toBe("测试");
  });

  it("creates new save when no save exists", () => {
    mockTavernHelper.getVariables.mockReturnValueOnce({});

    const result = saveService.loadSave();
    expect(result.meta.createdAt).toBeGreaterThan(0);
  });

  it("creates new save on error", () => {
    mockTavernHelper.getVariables.mockImplementationOnce(() => {
      throw new Error("fail");
    });

    const result = saveService.loadSave();
    expect(result.meta.createdAt).toBeGreaterThan(0);
  });

  it("writes save via TavernHelper.updateVariablesWith", () => {
    const result = saveService.writeSave({
      version: 1,
      player: {} as any,
      world: {} as any,
      meta: { lastTickAt: 0, totalPlayTimeMs: 0, createdAt: 0 },
      activeCombat: null,
    });

    expect(result).toBe(true);
    expect(mockTavernHelper.updateVariablesWith).toHaveBeenCalledTimes(1);

    const [updater] = mockTavernHelper.updateVariablesWith.mock.calls[0];
    const vars = {};
    const updated = updater(vars);
    expect((updated as any).openworld_save).toBeDefined();
  });

  it("returns false on write failure", () => {
    mockTavernHelper.updateVariablesWith.mockImplementationOnce(() => {
      throw new Error("fail");
    });

    const ok = saveService.writeSave({
      version: 1,
      player: {} as any,
      world: {} as any,
      meta: { lastTickAt: 0, totalPlayTimeMs: 0, createdAt: 0 },
      activeCombat: null,
    });
    expect(ok).toBe(false);
  });
});
