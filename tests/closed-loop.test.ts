import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Closed-loop integration test for Stage 1.
 *
 * Simulates:
 *   1. App initializes (like iframe mounting)
 *   2. App calls loadSave() → parent sends back a GameSave
 *   3. App displays player state
 *   4. App writes save → parent confirms
 *   5. Refresh: loadSave() returns the written save
 *
 * This test uses the actual save engine + save service,
 * only mocking the postMessage bridge layer.
 */

import { createNewSave, migrateSave } from "@/engine/save";
import { GameSaveSchema, SAVE_SCHEMA_VERSION } from "@/types/save";
import type { GameSave } from "@/types/save";

describe("Closed Loop: save → display → refresh", () => {
  let storedSave: GameSave | null = null;

  // Mock the bridge layer: simulates parent-side tavern-helper behavior
  const mockBridge = {
    send: vi.fn().mockImplementation(async (type: string, payload?: any) => {
      switch (type) {
        case "LOAD_SAVE": {
          if (!storedSave) {
            return { type: "LOAD_SAVE_RESULT", data: null };
          }
          // Simulate JSON round-trip (serialize → deserialize = migration)
          const raw = JSON.parse(JSON.stringify(storedSave));
          return { type: "LOAD_SAVE_RESULT", data: raw };
        }
        case "WRITE_SAVE": {
          // Validate before storing
          const parsed = GameSaveSchema.safeParse(payload.data);
          if (!parsed.success) {
            return { type: "WRITE_SAVE_RESULT", ok: false };
          }
          storedSave = parsed.data;
          return { type: "WRITE_SAVE_RESULT", ok: true };
        }
        default:
          return null;
      }
    }),
  };

  beforeEach(() => {
    storedSave = null;
    mockBridge.send.mockClear();
  });

  it("loadSave creates a new save when none exists", async () => {
    const { createSaveService } = await import("@/services/saveService");
    const service = createSaveService(mockBridge as any);
    const save = await service.loadSave();

    expect(save.version).toBe(SAVE_SCHEMA_VERSION);
    expect(save.player.name).toBe("旅者");
    expect(save.player.combat.hp).toBe(100);
    expect(save.world.locationId).toBe("crossroads");
    expect(save.activeCombat).toBeNull();
  });

  it("writeSave stores and loadSave retrieves correctly", async () => {
    const { createSaveService } = await import("@/services/saveService");
    const service = createSaveService(mockBridge as any);

    const save = createNewSave("艾尔德里克");
    save.player.currency = 150;
    save.world.discoveredLocations = ["crossroads", "old_ruins"];
    save.world.flags["met_stranger"] = true;

    const writeOk = await service.writeSave(save);
    expect(writeOk).toBe(true);

    const loaded = await service.loadSave();
    expect(loaded.player.name).toBe("艾尔德里克");
    expect(loaded.player.currency).toBe(150);
    expect(loaded.world.discoveredLocations).toEqual(["crossroads", "old_ruins"]);
    expect(loaded.world.flags["met_stranger"]).toBe(true);
  });

  it("corrupt save falls back to new save on load", async () => {
    const { createSaveService } = await import("@/services/saveService");
    const service = createSaveService(mockBridge as any);

    // Manually corrupt the stored save
    storedSave = { version: 1, player: "corrupt" } as any;

    const loaded = await service.loadSave();
    expect(loaded.player.name).toBe("旅者"); // fresh fallback
  });

  it("invalid save data is rejected on write", async () => {
    const { createSaveService } = await import("@/services/saveService");
    const service = createSaveService(mockBridge as any);

    const ok = await service.writeSave({ version: -1 } as any);
    expect(ok).toBe(false);
    // storedSave should remain null (was not updated)
    expect(storedSave).toBeNull();
  });
});
