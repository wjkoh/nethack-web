/**
 * Zero-dependency Live AI Spectator Bridge for the NetHack 5.0.1 MCP server.
 * Streams real-time Server-Sent Events (/events) and serves a live read-only
 * dark-fantasy spectator dashboard at / with BOTH 24x24 Shader-Core sprite
 * canvas rendering and classic ASCII view so anyone can watch an AI agent play.
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, "../web/public/assets");

const SPECTATOR_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>NetHack 5.0.1 · Live AI Spectator</title>
  <style>
    :root { --bg:#080a10; --panel:rgba(14,18,29,.94); --border:rgba(130,146,178,.28); --gold:#ffbe55; --cyan:#2ce8f5; --text:#eef2f8; --dim:#8d99b2; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: radial-gradient(circle at 50% 20%, #141a2c, var(--bg)); color: var(--text); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; min-height: 100vh; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 10px 16px; }
    header h1 { font-size: 16px; color: var(--gold); letter-spacing: .04em; }
    .hdr-right { display: flex; align-items: center; gap: 8px; }
    .mode-btn { background: rgba(255,255,255,.06); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; font: inherit; font-size: 11px; cursor: pointer; }
    .mode-btn.active { border-color: var(--gold); color: var(--gold); background: rgba(255,190,85,.14); }
    .badge { font-size: 11px; padding: 3px 9px; border-radius: 99px; border: 1px solid rgba(44,232,245,.5); color: var(--cyan); background: rgba(44,232,245,.12); }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 14px; flex: 1; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .stats { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; }
    .chip { background: rgba(255,255,255,.05); border: 1px solid var(--border); border-radius: 6px; padding: 4px 8px; }
    .chip strong { color: var(--gold); }
    .viewport { position: relative; flex: 1; min-height: 400px; background: #05070c; border: 1px solid rgba(255,190,85,.25); border-radius: 8px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    #tile-canvas { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
    #map { width: 100%; height: 100%; font-size: 14px; line-height: 1.25; padding: 14px; overflow: auto; white-space: pre; color: #c6d4ec; display: none; }
    .sec-title { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--gold); }
    ul { list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 12px; max-height: 190px; overflow-y: auto; }
    li { padding: 4px 7px; border-radius: 5px; background: rgba(255,255,255,.04); color: #dce4f2; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header>
    <h1>NetHack 5.0.1 · Live AI Spectator</h1>
    <div class="hdr-right">
      <button id="btn-tiles" class="mode-btn active">Tiles 24px</button>
      <button id="btn-ascii" class="mode-btn">ASCII</button>
      <span id="status" class="badge">Connecting...</span>
    </div>
  </header>
  <div class="layout">
    <section class="card">
      <div id="stats" class="stats">Waiting for AI agent session...</div>
      <div class="viewport">
        <canvas id="tile-canvas" width="900" height="520"></canvas>
        <pre id="map">Waiting for first dungeon frame...</pre>
      </div>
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
    const canvas = document.getElementById("tile-canvas");
    const ctx = canvas.getContext("2d");
    const mapEl = document.getElementById("map");
    const msgsEl = document.getElementById("msgs");
    const entEl = document.getElementById("entities");
    const invEl = document.getElementById("inv");
    const btnTiles = document.getElementById("btn-tiles");
    const btnAscii = document.getElementById("btn-ascii");

    let viewMode = "tiles";
    let atlasMeta = null;
    let atlasImg = null;
    let lastFrame = null;

    btnTiles.onclick = () => { viewMode = "tiles"; btnTiles.classList.add("active"); btnAscii.classList.remove("active"); canvas.style.display = "block"; mapEl.style.display = "none"; if (lastFrame) renderTiles(lastFrame); };
    btnAscii.onclick = () => { viewMode = "ascii"; btnAscii.classList.add("active"); btnTiles.classList.remove("active"); canvas.style.display = "none"; mapEl.style.display = "block"; };

    Promise.all([
      fetch("/assets/atlas.json").then((r) => r.json()),
      new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = "/assets/atlas-diffuse.png"; }),
    ]).then(([meta, img]) => {
      atlasMeta = meta;
      atlasImg = img;
      if (lastFrame) renderTiles(lastFrame);
    }).catch(() => {});

    function drawTile(tid, dx, dy, sz) {
      if (!atlasMeta || !atlasImg || tid === 65535) return;
      const t = atlasMeta.tiles[tid];
      if (!t) return;
      ctx.drawImage(atlasImg, t.x, t.y, atlasMeta.tileSize, atlasMeta.tileSize, dx, dy, sz, sz);
    }

    function renderTiles(frame) {
      if (!atlasMeta || !atlasImg || !frame || !Array.isArray(frame.tiles)) return;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#06080f";
      ctx.fillRect(0, 0, w, h);
      const sz = 36;
      const hero = frame.observation?.hero || {};
      const cx = typeof hero.x === "number" ? hero.x : 40;
      const cy = typeof hero.y === "number" ? hero.y : 10;
      const ox = Math.floor(w / 2 - (cx + 0.5) * sz);
      const oy = Math.floor(h / 2 - (cy + 0.5) * sz);
      const floorTid = 1272 + 19; // room floor fallback behind sprites
      for (const [x, y, fg, bg] of frame.tiles) {
        const px = ox + x * sz;
        const py = oy + y * sz;
        if (px < -sz || py < -sz || px > w || py > h) continue;
        if (fg < 1272) {
          const validBg = bg !== 65535 && bg !== 1272 + 197 && bg !== 1272 + 198 && bg !== 1272 + 0;
          drawTile(validBg ? bg : floorTid, px, py, sz);
        }
        drawTile(fg, px, py, sz);
      }
    }

    function render(frame) {
      if (!frame || !frame.observation) return;
      lastFrame = frame;
      const obs = frame.observation;
      const h = obs.hero || {};
      statusEl.textContent = "LIVE · " + (frame.event || "frame") + " #" + (frame.seq || 0);
      statsEl.innerHTML = [
        ["Hero", h.title || "Adventurer"],
        ["Dlvl", h.dlvl || "Dlvl:1"],
        ["HP", (h.hp ?? "?") + "/" + (h.hp_max ?? h.hpmax ?? "?")],
        ["Pw", (h.pw ?? "?") + "/" + (h.pw_max ?? h.pwmax ?? "?")],
        ["AC", h.ac ?? "?"],
        ["Au", h.gold ?? 0],
        ["Turn", h.time ?? 1],
      ].map(([k, v]) => '<span class="chip">' + k + ': <strong>' + v + '</strong></span>').join("");
      mapEl.textContent = obs.ascii_map || "";
      if (viewMode === "tiles") renderTiles(frame);
      const msgs = obs.turn_messages || obs.messages || [];
      msgsEl.innerHTML = msgs.slice(-10).reverse().map((m) => "<li>" + m + "</li>").join("");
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
        if (url === "/assets/atlas.json") {
          const p = path.join(ASSETS_DIR, "atlas.json");
          if (fs.existsSync(p)) {
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.end(fs.readFileSync(p));
            return;
          }
        }
        if (url === "/assets/atlas-diffuse.png") {
          const p = path.join(ASSETS_DIR, "atlas-diffuse.png");
          if (fs.existsSync(p)) {
            res.writeHead(200, { "Content-Type": "image/png" });
            res.end(fs.readFileSync(p));
            return;
          }
        }
        if (url === "/api/state") {
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify(this.latestFrame || { seq: 0, event: "idle", observation: null, tiles: [] }));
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

  broadcast(event, observation, tiles = []) {
    if (!observation) return;
    this.seq++;
    this.latestFrame = {
      seq: this.seq,
      timestamp: Date.now(),
      event,
      observation,
      tiles,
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
