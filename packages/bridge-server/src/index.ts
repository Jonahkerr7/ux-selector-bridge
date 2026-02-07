import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';

const PORT = parseInt(process.env.BRIDGE_PORT || '9800', 10);
const HOST = '127.0.0.1';

const clients = new Set<WebSocket>();

function isValidPayload(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return d.type === 'ELEMENT_SELECTED' && typeof d.element === 'object' && typeof d.page === 'object';
}

const server = http.createServer((req, res) => {
  // CORS headers for Chrome extension
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/event') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);

        if (!isValidPayload(payload)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid payload' }));
          return;
        }

        // Ensure correlation ID
        if (!payload.correlationId) {
          payload.correlationId = uuidv4();
        }

        // Ensure timestamp
        if (!payload.timestamp) {
          payload.timestamp = Date.now();
        }

        console.log(`[bridge] Received ELEMENT_SELECTED: <${payload.element.tag}> "${payload.element.text?.slice(0, 40)}" (${payload.element.selector})`);
        console.log(`[bridge] Broadcasting to ${clients.size} client(s)`);

        // Broadcast to all connected WS clients
        const message = JSON.stringify(payload);
        for (const client of clients) {
          if (client.readyState === WebSocket.OPEN) {
            client.send(message);
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, correlationId: payload.correlationId }));
      } catch (e) {
        console.error('[bridge] Parse error:', e);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', clients: clients.size }));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  console.log(`[bridge] VS Code client connected from ${req.socket.remoteAddress}`);
  clients.add(ws);

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === 'PING') {
        ws.send(JSON.stringify({ type: 'PONG' }));
      }
    } catch {
      // ignore
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log(`[bridge] VS Code client disconnected (${clients.size} remaining)`);
  });

  ws.on('error', (err) => {
    console.error('[bridge] WS error:', err.message);
    clients.delete(ws);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[bridge] UX Selector Bridge running on http://${HOST}:${PORT}`);
  console.log(`[bridge] HTTP endpoint: POST http://${HOST}:${PORT}/event`);
  console.log(`[bridge] WebSocket:     ws://${HOST}:${PORT}/ws`);
  console.log(`[bridge] Health check:  GET  http://${HOST}:${PORT}/health`);
});
