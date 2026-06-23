import { z } from "zod";

export const SAVE_SCHEMA_VERSION = 1;

// ── Player data ──
export const PlayerSchema = z.object({
  name: z.string().default("旅者"),
  level: z.number().min(1).max(100).default(1),
  experience: z.number().min(0).default(0),
  currency: z.number().min(0).default(0),

  attributes: z.object({
    strength: z.number().default(10),
    agility: z.number().default(10),
    endurance: z.number().default(10),
    intelligence: z.number().default(10),
    perception: z.number().default(10),
  }).default({}),

  combat: z.object({
    hp: z.number().default(100),
    maxHp: z.number().default(100),
    mp: z.number().default(50),
    maxMp: z.number().default(50),
    statusEffects: z.array(
      z.object({
        id: z.string(),
        duration: z.number().optional(),
        source: z.string().optional(),
      })
    ).default([]),
  }).default({}),

  equipment: z.object({
    weapon: z.string().nullable().default(null),
    armor: z.string().nullable().default(null),
    accessory: z.string().nullable().default(null),
  }).default({}),

  inventory: z.array(
    z.object({
      id: z.string(),
      quantity: z.number().min(1).default(1),
    })
  ).default([]),

  quests: z.object({
    active: z.array(z.string()).default([]),
    completed: z.array(z.string()).default([]),
    failed: z.array(z.string()).default([]),
  }).default({}),
});

export type PlayerData = z.infer<typeof PlayerSchema>;

// ── Combat snapshot ──
export const CombatStateSchema = z.object({
  enemyId: z.string(),
  enemyHp: z.number(),
  enemyMaxHp: z.number(),
  enemyStatus: z.array(
    z.object({
      id: z.string(),
      duration: z.number().optional(),
      source: z.string().optional(),
    })
  ).default([]),
  round: z.number().default(1),
  log: z.array(z.string()).default([]),
  startedAt: z.number(),
});

export type CombatState = z.infer<typeof CombatStateSchema>;

// ── World data ──
export const WorldSchema = z.object({
  regionId: z.string().default("border_wastes"),
  locationId: z.string().default("crossroads"),
  discoveredLocations: z.array(z.string()).default(["crossroads"]),
  npcRelations: z.record(
    z.object({
      relation: z.number(),
      met: z.boolean().default(false),
    })
  ).default({}),
  worldPhase: z.number().default(0),
  flags: z.record(z.boolean()).default({}),
});

export type WorldData = z.infer<typeof WorldSchema>;

// ── Metadata ──
export const MetaSchema = z.object({
  lastTickAt: z.number(),
  totalPlayTimeMs: z.number().default(0),
  createdAt: z.number(),
});

export type MetaData = z.infer<typeof MetaSchema>;

// ── Root save ──
export const GameSaveSchema = z.object({
  version: z.number().default(SAVE_SCHEMA_VERSION),
  player: PlayerSchema,
  world: WorldSchema,
  meta: MetaSchema,
  activeCombat: CombatStateSchema.nullable().default(null),
});

export type GameSave = z.infer<typeof GameSaveSchema>;
