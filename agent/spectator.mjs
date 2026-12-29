/**
 * Zero-dependency Live AI Spectator Bridge for the NetHack 5.0.1 MCP server.
 * Streams real-time Server-Sent Events (/events) and serves a live read-only
 * dark-fantasy spectator dashboard at / so anyone can watch an AI agent play.
 */

import http from "node:http";

const SPECTATOR_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>NetHack 5.0.1 · Live AI Spectator</title>
  <style>
    :root { --bg:#080a10; --panel:rgba(14,18,29,.94); --border:rgba(130,146,178,.28); --gold:#ffbe55; --cyan:#2ce8f5; --red:#f24b62; --text:#eef2f8; --dim:#8d99b2; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: radial-gradient(circle at 50% 20%, #141a2c, var(--bg)); color: var(--text); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; min-height: 100vh; padding: 18px; display: flex; flex-direction: column; gap: 14px; }
    header { display: flex; justify-content: space-between; align-items: center; background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 12px 16px; }
    header h1 { font-size: 16px; color: var(--gold); letter-spacing: .04em; }
    .badge { font-size: 11px; padding: 3px 8px; border-radius: 99px; border: 1px solid rgba(44,232,245,.5); color: var(--cyan); background: rgba(44,232,245,.12); }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 14px; flex: 1; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .stats { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; }
    .chip { background: rgba(255,255,255,.05); border: 1px solid var(--border); border-radius: 6px; padding: 4px 8px; }
    .chip strong { color: var(--gold); }
    #map { font-size: 14px; line-height: 1.25; background: #05070c; border: 1px solid rgba(255,190,85,.25); border-radius: 8px; padding: 14px; overflow: auto; white-space: pre; color: #c6d4ec; min-height: 360px; }
    .sec-title { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--gold); }
    ul { list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 12px; max-height: 210px; overflow-y: auto; }
    li { padding: 4px 7px; border-radius: 5px; background: rgba(255,255,255,.04); color: #dce4f2; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header>
    <h1>NetHack 5.0.1 · Live AI Spectator</h1>
    <span id="status" class="badge">Connecting...</span>
  </header>
  <div class="layout">
    <section class="card">
      <div id="stats" class="stats">Waiting for AI agent session...</div>
      <pre id="map">Waiting for first dungeon frame...</pre>
    </section>
    <aside class="card">
      <div class="sec-title">Recent Messages</div>
      <ul id="msgs"></ul>
      <div class="sec-title">Nearby Entities</div>
      <ul id="entities"></ul>
      <div class="sec-title">Inventory</div>
      <ul id="inv"></ul>
    </aside>
  </div>
  <script>
    const statusEl = document.getElementById("status");
    const statsEl = document.getElementById("stats");
    const mapEl = document.getElementById("map");
    const msgsEl = document.getElementById("msgs");
    const entEl = document.getElementById("entities");
    const invEl = document.getElementById("inv");

    function render(frame) {
      if (!frame || !frame.observation) return;
      const obs = frame.observation;
      const h = obs.hero || {};
      statusEl.textContent = "LIVE · " + (frame.event || "frame") + " #" + (frame.seq || 0);
      statsEl.innerHTML = [
        ["Hero", h.title || "Adventurer"],
        ["Dlvl", h.dlvl || "Dlvl:1"],
        ["HP", (h.hp ?? "?") + "/" + (h.hpmax ?? "?")],
        ["Pw", (h.pw ?? "?") + "/" + (h.pwmax ?? "?")],
        ["AC", h.ac ?? "?"],
        ["Au", h.gold ?? 0],
        ["Turn", h.time ?? 1],
      ].map(([k, v]) => '<span class="chip">' + k + ': <strong>' + v + '</strong></span>').join("");
      mapEl.textContent = obs.ascii_map || "";
      msgsEl.innerHTML = (obs.messages || []).slice(-10).reverse().map((m) => "<li>" + m + "</li>").join("");
      entEl.innerHTML = (obs.nearby_entities || []).slice(0, 12).map((e) => "<li>" + e.name + " (" + e.x + "," + e.y + ")</li>").join("");
      invEl.innerHTML = (obs.inventory || []).slice(0, 14).map((i) => "<li>" + i.text + "</li>").join("");
    }

    fetch("/api/state").then((r) => r.json()).then(render).catch(() => {});
    const es = new EventSource("/events");
    es.onmessage = (ev) => { try { render(JSON.parse(ev.data)); } catch {} };
    es.onerror = () => { statusEl.textContent = "Reconnecting..."; };
  </script>
</body>
</html>`;

export class SpectatorBridge {
  constructor() {
    this.server = null;
    this.clients = new Set();
    this.latestFrame = null;
    this.seq = 0;
    this.port = 0;
  }

  start(port = 0, host = "127.0.0.1") {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        const url = (req.url || "/").split("?")[0];
        if (url === "/" || url === "/index.html") {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end(SPECTATOR_HTML);
          return;
        }
        if (url === "/api/state") {
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify(this.latestFrame || { seq: 0, event: "idle", observation: null }));
          return;
        }
        if (url === "/events") {
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(": connected\n\n");
          this.clients.add(res);
          if (this.latestFrame) {
            res.write(`data: ${JSON.stringify(this.latestFrame)}\n\n`);
          }
          req.on("close", () => this.clients.delete(res));
          return;
        }
        res.writeHead(404);
        res.end("Not found");
      });
      server.on("error", reject);
      server.listen(port, host, () => {
        const addr = server.address();
        this.server = server;
        this.port = typeof addr === "object" && addr ? addr.port : port;
        resolve(`http://${host}:${this.port}/`);
      });
    });
  }

  broadcast(event, observation) {
    if (!observation) return;
    this.seq++;
    this.latestFrame = {
      seq: this.seq,
      timestamp: Date.now(),
      event,
      observation,
    };
    const payload = `data: ${JSON.stringify(this.latestFrame)}\n\n`;
    for (const res of this.clients) {
      try {
        res.write(payload);
      } catch {
        this.clients.delete(res);
      }
    }
  }

  close() {
    for (const res of this.clients) {
      try { res.end(); } catch {}
    }
    this.clients.clear();
    return new Promise((resolve) => {
      if (!this.server) return resolve();
      this.server.close(() => resolve());
      this.server = null;
    });
  }
}
