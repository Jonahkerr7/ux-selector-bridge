import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SelectionStore } from "../selection-store.js";
import { registerGetLatestSelection } from "./get-latest-selection.js";
import { registerGetSelectionHistory } from "./get-selection-history.js";
import { registerFindSourceForSelection } from "./find-source-for-selection.js";
import { registerGetElementContext } from "./get-element-context.js";

export function registerTools(
  server: McpServer,
  store: SelectionStore,
  workspaceRoot: string
): void {
  registerGetLatestSelection(server, store);
  registerGetSelectionHistory(server, store);
  registerFindSourceForSelection(server, store, workspaceRoot);
  registerGetElementContext(server, store, workspaceRoot);
}
