# UX Selector Bridge — Architecture

## Overview

UX Selector Bridge lets a designer click an element on a live localhost page and instantly:

1. Capture the element context (selector, attributes, text, computed styles, DOM path)
2. Map it back to source code in a local repo
3. Open/focus the correct file+range in VS Code
4. Inject context into a Claude-ready prompt for targeted code edits

## Components

### 1. Chrome Extension (MV3)

**Location:** `packages/chrome-extension/`

- **Content script** (`src/content.js`): Injects an element picker overlay. On hover, highlights elements with a blue overlay and label. On click, captures full DOM context and POSTs payload to the bridge server.
- **Popup** (`popup.html` + `src/popup.js`): Toggle button to activate/deactivate selection mode. Shows bridge connection status and last selection.
- **Background service worker** (`src/background.js`): Relays messages between content script and popup.

**Permissions:** `activeTab`, `scripting`, localhost host permissions only.

### 2. Bridge Server (Node.js)

**Location:** `packages/bridge-server/`

- HTTP server on `127.0.0.1:9800` (localhost only)
- `POST /event` — Receives element selection payloads from Chrome, validates them, adds correlation IDs
- `GET /health` — Health check endpoint (returns connected client count)
- WebSocket server at `/ws` — Broadcasts payloads to all connected VS Code extension clients
- Supports PING/PONG keepalive with WS clients

### 3. VS Code Extension

**Location:** `packages/vscode-extension/`

- **WebSocket client**: Connects to `ws://127.0.0.1:9800/ws`, auto-reconnects every 5s
- **Selection Panel** (webview): Shows element details, source candidates, computed styles
- **Mapper** (`src/mapper.ts`): Searches workspace files by text, ID, aria-label, class names. Returns ranked candidates with confidence scores.
- **Prompt Generator** (`src/prompt.ts`): Builds structured Claude prompts with element context + source candidates
- **Commands**:
  - `uxBridge.connect` — Connect to bridge
  - `uxBridge.disconnect` — Disconnect
  - `uxBridge.showPanel` — Open selection panel
  - `uxBridge.focusSelection` — Jump to best source match (or quick-pick if multiple)
  - `uxBridge.copyClaudePrompt` — Copy formatted prompt to clipboard

### 4. Shared Types

**Location:** `packages/shared/`

- Canonical `ElementSelectedPayload` message schema
- `MappingCandidate` and `MappingResult` types
- Constants (port, paths, style keys, file extensions)
- `generateClaudePrompt()` template function

## Data Flow

```
User clicks element in Chrome
        |
        v
Content Script captures DOM context
        |
        v
POST http://127.0.0.1:9800/event
        |
        v
Bridge Server validates + broadcasts via WebSocket
        |
        v
VS Code Extension receives payload
        |
        +---> Mapper searches workspace files
        |         |
        |         v
        |     Ranked source candidates
        |
        +---> Selection Panel shows context + candidates
        |
        +---> User clicks "Open Top Match" or "Copy Claude Prompt"
                  |
                  v
              File opens at line range  /  Prompt copied to clipboard
```

## Message Schema

The canonical payload type is `ElementSelectedPayload` (defined in `packages/shared/src/types.ts`):

```json
{
  "type": "ELEMENT_SELECTED",
  "timestamp": 1700000000000,
  "correlationId": "uuid-v4",
  "page": { "url": "...", "title": "...", "viewport": {...}, "devicePixelRatio": 2 },
  "element": { "selector": "...", "tag": "BUTTON", "id": "...", "classList": [...], "text": "...", "attributes": {...}, "domPath": [...], "boundingBox": {...} },
  "styles": { "computed": { "color": "...", ... } },
  "hints": { "frameworkGuess": "react", "devServer": "vite" }
}
```

## Mapping Strategy (MVP)

**Option A: Text/Attribute Search** (current implementation)

Searches workspace files for:
- Element text content (in JSX/HTML context)
- Element ID (`id="..."`)
- `aria-label` values
- Meaningful class names (filtering out utility classes)

Confidence scoring:
- ID match: 85%
- aria-label match: 80%
- Text in markup: 70%
- Text in source: 40%
- Class name: 50%
- Bonuses: +5% for PascalCase filenames, +5% for JSX/TSX files, +10% per additional match in same file

**Future: Option B (Source Maps)** — Parse source maps to trace DOM elements back to original source files.

## Security Model

- Bridge server binds to `127.0.0.1` only (not `0.0.0.0`)
- Chrome extension only has host permissions for localhost/127.0.0.1
- No external network requests
- No secrets or tokens stored
