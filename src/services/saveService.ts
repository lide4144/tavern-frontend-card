import type { GameSave } from "@/types/save";
import { createNewSave, migrateSave } from "@/engine/save";
import type { IframeBridge } from "./iframeBridge";

export function createSaveService(bridge: IframeBridge) {
  return {
    async loadSave(): Promise<GameSave> {
      try {
        const response = (await bridge.send("LOAD_SAVE")) as {
          type: string;
          data: GameSave | null;
        };
        if (!response.data) return createNewSave();
        return migrateSave(response.data);
      } catch (err) {
        console.error("[saveService] loadSave failed:", err);
        return createNewSave();
      }
    },

    async writeSave(save: GameSave): Promise<boolean> {
      try {
        const response = (await bridge.send("WRITE_SAVE", {
          data: save,
        })) as { type: string; ok: boolean };
        return response.ok;
      } catch (err) {
        console.error("[saveService] writeSave failed:", err);
        return false;
      }
    },
  };
}

export type SaveService = ReturnType<typeof createSaveService>;
