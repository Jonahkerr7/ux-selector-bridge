#!/usr/bin/env node
/**
 * UX Bridge Setup — configures Claude Code hooks and MCP server config
 * Run: npx @ux-bridge/mcp-server setup
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOME = process.env.HOME || process.env.USERPROFILE || "";

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readJson(filePath: string): Record<string, unknown> {
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  }
  return {};
}

function writeJson(filePath: string, data: Record<string, unknown>): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n");
}

function setupMcpConfig(): void {
  const mcpPath = path.join(HOME, ".claude", "mcp.json");
  ensureDir(path.dirname(mcpPath));

  const config = readJson(mcpPath) as Record<string, Record<string, unknown>>;
  if (!config.mcpServers) config.mcpServers = {};

  const servers = config.mcpServers as Record<string, unknown>;
  if (servers["ux-bridge"]) {
    console.log("  MCP server already configured in mcp.json");
    return;
  }

  servers["ux-bridge"] = {
    command: "npx",
    args: ["-y", "@ux-bridge/mcp-server"],
  };

  writeJson(mcpPath, config);
  console.log("  Added ux-bridge to ~/.claude/mcp.json");
}

function setupHooks(): void {
  const settingsPath = path.join(HOME, ".claude", "settings.json");
  ensureDir(path.dirname(settingsPath));

  const settings = readJson(settingsPath) as Record<string, unknown>;
  const hooks = (settings.hooks || {}) as Record<string, unknown[]>;

  // Resolve hook script paths (from the installed npm package)
  const hooksDir = path.resolve(__dirname, "..", "hooks");
  const checkScript = path.join(hooksDir, "check-selection.sh");
  const statusScript = path.join(hooksDir, "bridge-status.sh");

  // Add SessionStart hook
  if (!hooks.SessionStart) {
    hooks.SessionStart = [
      {
        hooks: [
          {
            type: "command",
            command: statusScript,
            timeout: 5,
            statusMessage: "Checking UX Bridge connection...",
          },
        ],
      },
    ];
    console.log("  Added SessionStart hook");
  } else {
    console.log("  SessionStart hook already exists");
  }

  // Add UserPromptSubmit hook
  if (!hooks.UserPromptSubmit) {
    hooks.UserPromptSubmit = [
      {
        hooks: [
          {
            type: "command",
            command: checkScript,
            timeout: 5,
            statusMessage: "Checking for UX selections...",
          },
        ],
      },
    ];
    console.log("  Added UserPromptSubmit hook");
  } else {
    console.log("  UserPromptSubmit hook already exists");
  }

  settings.hooks = hooks;
  writeJson(settingsPath, settings);
}

function main(): void {
  console.log("\n  UX Selector Bridge — Setup\n");
  console.log("  1. Configuring MCP server...");
  setupMcpConfig();
  console.log("  2. Configuring Claude Code hooks...");
  setupHooks();
  console.log("\n  Setup complete!\n");
  console.log("  Next steps:");
  console.log("  - Install the Chrome extension (packages/chrome-extension/)");
  console.log("  - Restart Claude Code");
  console.log("  - Click an element in Chrome, then send a message in Claude\n");
}

main();
