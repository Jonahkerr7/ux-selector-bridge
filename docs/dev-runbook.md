# UX Selector Bridge — Dev Runbook

## Prerequisites

- Node.js >= 18
- Chrome or Chromium browser
- VS Code
- npm (comes with Node.js)
Set a towel
## Quick Start

### 1. Install dependencies

From the repo root:

```bash
cd ux-selector-bridge
npm install
```

### 2. Build shared types

```bash
npm run build:shared
```

### 3. Start the bridge server

```bash
npm run dev:bridge
```

You should see:
```
[bridge] UX Selector Bridge running on http://127.0.0.1:9800
[bridge] HTTP endpoint: POST http://127.0.0.1:9800/event
[bridge] WebSocket:     ws://127.0.0.1:9800/ws
[bridge] Health check:  GET  http://127.0.0.1:9800/health
```

### 4. Load the Chrome extension

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `packages/chrome-extension/` directory
5. The UX Selector Bridge icon should appear in the toolbar

### 5. Build and install the VS Code extension

```bash
cd packages/vscode-extension
npm run build
```

To run in development:
1. Open the `packages/vscode-extension/` folder in VS Code
2. Press F5 to launch the Extension Development Host
3. The extension auto-connects to the bridge server

To install permanently:
```bash
npm run package  # creates .vsix file
code --install-extension ux-selector-bridge-0.1.0.vsix
```

### 6. Start the demo app

```bash
npm run dev:demo
```

Opens at `http://localhost:3000`.

## Testing the Flow

1. Ensure bridge server is running (`npm run dev:bridge`)
2. Ensure VS Code extension is active (check status bar for "UX Bridge" icon)
3. Open `http://localhost:3000` in Chrome
4. Click the UX Selector Bridge icon in Chrome toolbar
5. Click "Select Element"
6. Hover over elements — you should see a blue overlay
7. Click an element (e.g., the "Log In" button)
8. VS Code should:
   - Show a notification with the element info
   - Open the Selection Panel with full context
   - Offer to open the top source match or copy the Claude prompt

## Verifying Each Component

### Bridge server

```bash
# Health check
curl http://127.0.0.1:9800/health

# Send test payload
curl -X POST http://127.0.0.1:9800/event \
  -H "Content-Type: application/json" \
  -d '{"type":"ELEMENT_SELECTED","element":{"tag":"BUTTON","text":"Save","selector":"button","id":"saveBtn","classList":[],"attributes":{},"domPath":["HTML","BODY","BUTTON"],"boundingBox":{"x":0,"y":0,"w":100,"h":40}},"page":{"url":"http://localhost:3000","title":"Test","viewport":{"w":1440,"h":900},"devicePixelRatio":2},"styles":{"computed":{"color":"rgb(255,255,255)","backgroundColor":"rgb(0,0,0)","fontSize":"16px"}},"hints":{"frameworkGuess":"react","devServer":"vite"}}'
```

### Chrome extension

- Open popup — should show "Bridge connected"
- Click "Select Element" — page cursor should change to crosshair
- Hover — blue overlay should appear
- Click — check bridge server logs for received payload
- Press Escape — overlay should disappear

### VS Code extension

- Check status bar — should show checkmark when connected
- Run command: `UX Bridge: Show Selection Panel`
- After receiving a selection, panel should populate with element data

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Bridge not starting | Check if port 9800 is already in use: `lsof -i :9800` |
| Chrome can't connect | Ensure bridge is running, check popup status indicator |
| VS Code not receiving | Check status bar icon, try `UX Bridge: Connect` command |
| No source candidates | Ensure VS Code has the correct workspace open |
| Wrong file matched | The mapper uses heuristics — check the confidence scores |

## Project Structure

```
ux-selector-bridge/
  packages/
    shared/           # Types, constants, prompt template
    bridge-server/    # Node.js HTTP + WebSocket server
    chrome-extension/ # MV3 Chrome extension
    vscode-extension/ # VS Code extension
  demo-app/           # React + Vite test app
  docs/               # This documentation
  scripts/            # Utility scripts
```
