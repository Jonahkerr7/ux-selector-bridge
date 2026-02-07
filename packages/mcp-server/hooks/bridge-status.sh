#!/bin/bash
# UX Bridge: Auto-start bridge server and report status
BRIDGE_URL="http://127.0.0.1:${UX_BRIDGE_PORT:-9800}/health"

RESPONSE=$(curl -s --connect-timeout 1 --max-time 2 "$BRIDGE_URL" 2>/dev/null)
if [ -z "$RESPONSE" ]; then
  # Try to find and start the server
  SERVER_SCRIPT=$(npm root -g 2>/dev/null)/@ux-bridge/mcp-server/dist/index.js
  if [ ! -f "$SERVER_SCRIPT" ]; then
    SERVER_SCRIPT="$HOME/ux-selector-bridge/packages/mcp-server/dist/index.js"
  fi
  if [ -f "$SERVER_SCRIPT" ]; then
    nohup node "$SERVER_SCRIPT" >/dev/null 2>&1 &
    sleep 1
    RESPONSE=$(curl -s --connect-timeout 1 --max-time 2 "$BRIDGE_URL" 2>/dev/null)
    if [ -n "$RESPONSE" ]; then
      echo "[UX Bridge] Auto-started bridge server. Ready for element selections."
    else
      echo "[UX Bridge] Failed to auto-start bridge server."
    fi
  else
    echo "[UX Bridge] Bridge server not found. Install with: npm i -g @ux-bridge/mcp-server"
  fi
  exit 0
fi

COUNT=$(echo "$RESPONSE" | jq -r '.selections // 0' 2>/dev/null)
echo "[UX Bridge] CONNECTED - Bridge is running. ${COUNT} selections in buffer."
exit 0
