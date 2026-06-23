import { GameSaveSchema, SAVE_SCHEMA_VERSION } from "@/types/save";
import type { GameSave } from "@/types/save";

export function createNewSave(playerName = "旅者"): GameSave {
  return GameSaveSchema.parse({
    version: SAVE_SCHEMA_VERSION,
    player: { name: playerName },
    world: {},
    meta: {
      lastTickAt: Date.now(),
      createdAt: Date.now(),
    },
  });
}

export function migrateSave(raw: unknown): GameSave {
  // Step 1: extract version from raw data
  const { version } = raw as { version?: number };
  let data = raw as Record<string, unknown>;

  // Step 2: apply migration chain (future versions stack here)
  // while (version < SAVE_SCHEMA_VERSION) {
  //   if (version === 1) { data = migrateV1toV2(data); version = 2; }
  //   if (version === 2) { data = migrateV2toV3(data); version = 3; }
  // }

  // Step 3: validate against current schema
  return GameSaveSchema.parse(data);
}
