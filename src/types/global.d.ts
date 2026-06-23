/** Type declarations for SillyTavern tavern-helper API used from within the script iframe. */

interface TavernHelper {
  getVariables(options: { type: 'chat' }): Record<string, unknown>;
  updateVariablesWith(
    updater: (vars: Record<string, unknown>) => Record<string, unknown>,
    options: { type: 'chat' },
  ): Record<string, unknown>;
  updateVariablesWith(
    updater: (vars: Record<string, unknown>) => Promise<Record<string, unknown>>,
    options: { type: 'chat' },
  ): Promise<Record<string, unknown>>;
  createChatMessages(
    messages: Array<{
      role: 'user' | 'assistant' | 'system';
      name?: string;
      mes: string;
    }>,
  ): Promise<void>;
}

/** Available in the script iframe context (proxied from parent by tavern-helper). */
declare const TavernHelper: TavernHelper;
