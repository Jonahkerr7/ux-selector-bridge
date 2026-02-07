import http from "node:http";
import { execFile } from "node:child_process";
import { v4 as uuidv4 } from "uuid";
import type { SelectionStore } from "./selection-store.js";

function notifySelection(tag: string, text: string, pageUrl: string): void {
  const label = text ? `<${tag}> "${text.slice(0, 60)}"` : `<${tag}>`;
  const path = new URL(pageUrl).pathname;
  execFile("osascript", [
    "-e",
    `display notification "${label} on ${path}" with title "UX Bridge" subtitle "Element captured"`,
  ], (err) => {
    if (err) console.error("[ux-bridge] Notification error:", err.message);
  });
}

export function startHttpBridge(port: number, store: SelectionStore): http.Server {
  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === "POST" && req.url === "/event") {
      let body = "";
      req.on("data", (chunk: string) => {
        body += chunk;
      });
      req.on("end", () => {
        try {
          const payload = JSON.parse(body);

          if (!isValidPayload(payload)) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Invalid payload" }));
            return;
          }

          if (!payload.correlationId) {
            payload.correlationId = uuidv4();
          }
          if (!payload.timestamp) {
            payload.timestamp = Date.now();
          }

          store.push(payload);

          console.error(
            `[ux-bridge] Received: <${payload.element.tag}> "${payload.element.text?.slice(0, 40)}" (${payload.element.selector})`
          );

          notifySelection(
            payload.element.tag,
            payload.element.text || "",
            payload.page?.url || ""
          );

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ ok: true, correlationId: payload.correlationId })
          );
        } catch (e) {
          console.error("[ux-bridge] Parse error:", e);
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid JSON" }));
        }
      });
      return;
    }

    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          selections: store.count(),
          clients: 1,
        })
      );
      return;
    }

    if (req.method === "GET" && req.url === "/selections/latest") {
      const latest = store.latest();
      if (!latest) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ selection: null }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ selection: latest }));
      return;
    }

    if (req.method === "GET" && req.url?.startsWith("/selections")) {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const limit = parseInt(url.searchParams.get("limit") || "10", 10);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ selections: store.history(limit) }));
      return;
    }

    res.writeHead(404);
    res.end("Not Found");
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(
        `[ux-bridge] ERROR: Port ${port} is already in use. ` +
          `Is the standalone bridge-server running? Stop it first, or set UX_BRIDGE_PORT to a different port.`
      );
      process.exit(1);
    }
    throw err;
  });

  server.listen(port, "127.0.0.1", () => {
    console.error(`[ux-bridge] HTTP bridge listening on http://127.0.0.1:${port}`);
  });

  return server;
}

function isValidPayload(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;
  return (
    d.type === "ELEMENT_SELECTED" &&
    typeof d.element === "object" &&
    typeof d.page === "object"
  );
}
