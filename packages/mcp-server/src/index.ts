#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { startHttpBridge } from "./http-bridge.js";
import { SelectionStore } from "./selection-store.js";
import { registerTools } from "./tools/index.js";

const workspaceRoot =
  process.argv[2] || process.env.UX_BRIDGE_WORKSPACE || process.cwd();

const bridgePort = parseInt(process.env.UX_BRIDGE_PORT || "9800", 10);

const store = new SelectionStore(50);

// Start HTTP bridge for Chrome extension payloads
startHttpBridge(bridgePort, store);

// Create MCP server
const server = new McpServer({
  name: "ux-selector-bridge",
  version: "0.1.0",
});

// Register all tools
registerTools(server, store, workspaceRoot);

// Connect via stdio
const transport = new StdioServerTransport();
await server.connect(transport);

console.error(`[ux-bridge] MCP server started`);
console.error(`[ux-bridge] Workspace: ${workspaceRoot}`);
