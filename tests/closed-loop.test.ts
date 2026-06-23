import { describe, it, expect, vi, beforeEach } from "vitest";

import { createNewSave } from "@/engine/save";
import { SAVE_SCHEMA_VERSION } from "@/types/save";
import type { GameSave } from "@/types/save";
import { saveService } from "@/services/saveService";

// Mock TavernHelper global before saveService is instantiated
const mockTavernHelper = {
  getVariables: vi.fn(),
  updateVariablesWith: vi.fn(),
};

(globalThis as any).TavernHelper = mockTavernHelper;

describe("Closed Loop: save → display → refresh", () => {
  let storedVariables: Record<string, unknown> = {};

  beforeEach(() => {
    vi.clearAllMocks();
    storedVariables = {};

    mockTavernHelper.getVariables.mockImplementation(() => storedVariables);
    mockTavernHelper.updateVariablesWith.mockImplementation(
      (updater: (vars: Record<string, unknown>) => Record<string, unknown>) => {
        storedVariables = updater(storedVariables);
        return storedVariables;
      },
    );
  });

  it("loadSave creates a new save when none exists", () => {
    const save = saveService.loadSave();

    expect(save.version).toBe(SAVE_SCHEMA_VERSION);
    expect(save.player.name).toBe("旅者");
    expect(save.player.combat.hp).toBe(100);
    expect(save.world.locationId).toBe("crossroads");
    expect(save.activeCombat).toBeNull();
  });

  it("writeSave stores and loadSave retrieves correctly", () => {
    const save = createNewSave("艾尔德里克");
    save.player.currency = 150;
    save.world.discoveredLocations = ["crossroads", "old_ruins"];
    save.world.flags["met_stranger"] = true;

    const writeOk = saveService.writeSave(save);
    expect(writeOk).toBe(true);

    const loaded = saveService.loadSave();
    expect(loaded.player.name).toBe("艾尔德里克");
    expect(loaded.player.currency).toBe(150);
    expect(loaded.world.discoveredLocations).toEqual(["crossroads", "old_ruins"]);
    expect(loaded.world.flags["met_stranger"]).toBe(true);
  });

  it("corrupt save falls back to new save on load", () => {
    storedVariables["openworld_save"] = { version: 1, player: "corrupt" };

    const loaded = saveService.loadSave();
    expect(loaded.player.name).toBe("旅者");
  });

  it("invalid save data falls back to new save on load", () => {
    // writeSave doesn't validate — validation happens on load via migrateSave
    const ok = saveService.writeSave({ version: -1 } as any);
    expect(ok).toBe(true);
    expect(storedVariables["openworld_save"]).toBeDefined();

    // But loading it will fail validation and fall back to a new save
    // (loadSave catches migrateSave errors and returns createNewSave)
    const loaded = saveService.loadSave();
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.player.name).toBe("旅者");
  });
});
