#!/bin/bash
# Auto-start UX Bridge server if needed, then report status
BRIDGE_URL="http://127.0.0.1:9800/health"
SERVER_SCRIPT="$HOME/ux-selector-bridge/packages/mcp-server/dist/index.js"

RESPONSE=$(curl -s --connect-timeout 1 --max-time 2 "$BRIDGE_URL" 2>/dev/null)
if [ -z "$RESPONSE" ]; then
  # Bridge not running — start it in the background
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
    echo "[UX Bridge] Bridge server not found at $SERVER_SCRIPT"
  fi
  exit 0
fi

COUNT=$(echo "$RESPONSE" | jq -r '.selections // 0' 2>/dev/null)
echo "[UX Bridge] CONNECTED - Bridge is running. ${COUNT} selections in buffer."
exit 0
