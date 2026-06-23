import { describe, it, expect } from "vitest";
import { createNewSave, migrateSave } from "./save";
import { GameSaveSchema } from "@/types/save";

describe("createNewSave", () => {
  it("creates a valid save with default values", () => {
    const save = createNewSave();
    const parsed = GameSaveSchema.safeParse(save);
    expect(parsed.success).toBe(true);
    expect(save.player.name).toBe("旅者");
    expect(save.version).toBe(1);
    expect(save.meta.createdAt).toBeGreaterThan(0);
    expect(save.activeCombat).toBeNull();
  });

  it("sets custom player name", () => {
    const save = createNewSave("艾尔德里克");
    expect(save.player.name).toBe("艾尔德里克");
  });
});

describe("migrateSave", () => {
  it("passes through current-version saves", () => {
    const save = createNewSave();
    const result = migrateSave(JSON.parse(JSON.stringify(save)));
    expect(result.player.name).toBe(save.player.name);
  });

  it("fills missing fields with defaults for incomplete data", () => {
    const partial = { version: 1, player: {}, world: {}, meta: { lastTickAt: 0, createdAt: 0 } };
    const result = migrateSave(partial);
    expect(result.player.currency).toBe(0);
    expect(result.world.flags).toEqual({});
  });

  it("rejects null input", () => {
    expect(() => migrateSave(null)).toThrow();
  });
});
