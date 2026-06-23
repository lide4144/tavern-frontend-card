import type { GameSave } from '@/types/save';
import { createNewSave, migrateSave } from '@/engine/save';

export const SAVE_KEY = 'openworld_save';

/**
 * Save service that reads/writes game state via tavern-helper's chat variables.
 *
 * Design:
 * - TavernHelper is available as a const in the script iframe context
 *   (proxied from window.parent.TavernHelper by tavern-helper's predefine layer)
 * - All game state lives under a single key (`openworld_save`) in chat variables
 * - Schema is versioned (SAVE_SCHEMA_VERSION), migration happens on load
 */
export const saveService = {
  loadSave(): GameSave {
    try {
      const variables = TavernHelper.getVariables({ type: 'chat' });
      const raw = variables[SAVE_KEY];
      if (!raw) return createNewSave();
      return migrateSave(raw);
    } catch (err) {
      console.error('[saveService] loadSave failed:', err);
      return createNewSave();
    }
  },

  writeSave(save: GameSave): boolean {
    try {
      TavernHelper.updateVariablesWith((vars) => {
        vars[SAVE_KEY] = save;
        return vars;
      }, { type: 'chat' });
      return true;
    } catch (err) {
      console.error('[saveService] writeSave failed:', err);
      return false;
    }
  },
};
