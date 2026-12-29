/**
 * End-to-end Live AI Spectator streaming test:
 * Spawns agent/mcp-server.mjs with NETHACK_SPECTATOR_PORT=0, connects to the
 * HTTP + SSE spectator endpoints, executes new_game + act via MCP, and verifies
 * live dungeon frames stream in real time to spectators.
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.resolve(__dirname, "../mcp-server.mjs");

async function run() {
  const proc = spawn(process.execPath, [SERVER_PATH], {
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, NETHACK_SPECTATOR_PORT: "0" },
  });

  let nextId = 1;
  const pending = new Map();
  const rlOut = readline.createInterface({ input: proc.stdout });
  rlOut.on("line", (line) => {
    if (!line.trim()) return;
    const msg = JSON.parse(line);
    const w = pending.get(msg.id);
    if (w) {
      pending.delete(msg.id);
      w(msg);
    }
  });

  const spectatorUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Spectator startup timeout")), 8000);
    const rlErr = readline.createInterface({ input: proc.stderr });
    rlErr.on("line", (line) => {
      const m = line.match(/^SPECTATOR_URL=(http:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
  });

  const callTool = (name, args = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => reject(new Error(`MCP timeout on ${name}`)), 15000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(JSON.parse(msg.result.content[0].text));
      });
      proc.stdin.write(
        JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } }) + "\n"
      );
    });

  try {
    // 1. Verify HTML Spectator Dashboard serves cleanly
    const htmlRes = await fetch(spectatorUrl);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes("Live AI Spectator"), "Expected spectator dashboard HTML");

    // 2. Connect SSE client to /events BEFORE calling MCP tools
    const receivedFrames = [];
    const sseReq = http.get(`${spectatorUrl}events`, (res) => {
      assert.equal(res.statusCode, 200);
      let buf = "";
      res.on("data", (chunk) => {
        buf += chunk.toString("utf8");
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const p of parts) {
          if (p.startsWith("data: ")) {
            receivedFrames.push(JSON.parse(p.slice(6)));
          }
        }
      });
    });

    await new Promise((r) => setTimeout(r, 120));

    // 3. Play 2 turns via MCP -> verify live SSE frames arrive with matching state!
    const obs = await callTool("new_game", {
      name: "SpectatorBot",
      role: "Wizard",
      race: "elf",
      gender: "female",
      alignment: "chaotic",
      tutorial: false,
    });
    const act = await callTool("act", { session_id: obs.session_id, keys: "m.m." });

    for (let i = 0; i < 20 && receivedFrames.length < 2; i++) {
      await new Promise((r) => setTimeout(r, 50));
    }

    assert.ok(receivedFrames.length >= 2, `Expected >=2 streamed SSE frames, got ${receivedFrames.length}`);
    assert.equal(receivedFrames[0].event, "new_game");
    const lastFrame = receivedFrames[receivedFrames.length - 1];
    assert.equal(lastFrame.event, "act");
    assert.equal(lastFrame.observation.hero.time, act.observation.hero.time);
    assert.ok(lastFrame.observation.ascii_map.includes("@"), "Expected live ASCII map in SSE frame");
    assert.ok(Array.isArray(lastFrame.tiles) && lastFrame.tiles.length > 10, "Expected 24px sprite tile coordinates in SSE frame");

    // 4. Verify sprite atlas assets + /api/state serve cleanly
    const atlasJsonRes = await fetch(`${spectatorUrl}assets/atlas.json`);
    assert.equal(atlasJsonRes.status, 200);
    const atlasPngRes = await fetch(`${spectatorUrl}assets/atlas-diffuse.png`);
    assert.equal(atlasPngRes.status, 200);
    const apiRes = await fetch(`${spectatorUrl}api/state`);
    const snap = await apiRes.json();
    assert.equal(snap.seq, lastFrame.seq);

    sseReq.destroy();
    await callTool("end_game", { session_id: obs.session_id });
    console.log(
      `OK: Live AI Spectator E2E test passed (url=${spectatorUrl}, streamedFrames=${receivedFrames.length}, finalTurn=${lastFrame.observation.hero.time}).`
    );
  } finally {
    proc.stdin.end();
    proc.kill();
  }
}

run().catch((err) => {
  console.error("Spectator E2E test FAILED:", err);
  process.exit(1);
});
