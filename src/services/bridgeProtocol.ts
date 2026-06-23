import type { GameSave } from "@/types/save";

// ── Messages: iframe → parent ──
export type IframeRequest =
  | { type: "LOAD_SAVE"; requestId: string }
  | { type: "WRITE_SAVE"; requestId: string; data: GameSave }
  | { type: "GENERATE"; requestId: string; prompt: string; situationSummary: string }
  | { type: "GET_LOCATION_SCAN"; requestId: string; regionId: string; locationId: string }
  | { type: "LOG_CHAT"; requestId: string; role: "user" | "assistant"; message: string };

// ── Messages: parent → iframe ──
export type ParentResponse =
  | { type: "LOAD_SAVE_RESULT"; requestId: string; data: GameSave | null }
  | { type: "WRITE_SAVE_RESULT"; requestId: string; ok: boolean }
  | { type: "GENERATE_RESULT"; requestId: string; text: string }
  | { type: "GENERATE_STREAM_TOKEN"; requestId: string; token: string }
  | { type: "GENERATE_DONE"; requestId: string }
  | { type: "GENERATE_ERROR"; requestId: string; error: string }
  | { type: "LOCATION_SCAN_RESULT"; requestId: string; entries: string[] }
  | { type: "LOG_CHAT_RESULT"; requestId: string; ok: boolean };

// ── Utility: extract requestId from any message ──
export const REQUEST_TIMEOUT_MS = 30_000;
