export type GameAction =
  | { type: "LOCATION_CHANGE"; locationId: string }
  | { type: "QUEST_ACCEPT"; questId: string }
  | { type: "COMBAT_SKILL_USE"; skillId: string; targetId: string }
  | { type: "ITEM_USE"; itemId: string; quantity?: number }
  | { type: "EQUIP_CHANGE"; slot: "weapon" | "armor" | "accessory"; itemId: string | null }
  | { type: "REST" }
  | { type: "TICK_NOW" };

export type ActionResult = {
  ok: boolean;
  tone: "success" | "warning" | "error" | "info" | "combat";
  message: string;
  shouldAskAI?: boolean;
  logs?: string[];
};
