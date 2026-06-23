// SillyTavern tavern-helper API types used by the OpenWorldCard loader.

interface TavernHelper {
  getVariables(options: { type: "chat" }): Promise<Record<string, unknown>>;
  updateVariablesWith(
    updater: (vars: Record<string, unknown>) => Record<string, unknown>,
    options: { type: "chat" }
  ): Promise<void>;
}

interface Window {
  tavern_wh?: TavernHelper;
  getVariables?: (options: { type: "chat" }) => Promise<Record<string, unknown>>;
  updateVariablesWith?: (
    updater: (vars: Record<string, unknown>) => Record<string, unknown>,
    options: { type: "chat" }
  ) => Promise<void>;
}
