/**
 * End-to-end Browser-Attached Human + AI Co-op MCP Bridge test:
 * Spawns agent/coop-mcp-server.mjs with NETHACK_COOP_PORT=0, attaches a real
 * WebSocket client simulating a live browser tab, and verifies:
 * 1. MCP initialize + tools/list
 * 2. coop_status before & after browser connection
 * 3. Observe mode blocks both suggest_action and execute_action
 * 4. Suggest mode allows suggest_action (with path preview) while still blocking execute_action
 * 5. Co-Play mode allows execute_action + respond_prompt and returns updated state
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.resolve(__dirname, "../coop-mcp-server.mjs");

async function run() {
  const proc = spawn(process.execPath, [SERVER_PATH], {
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, NETHACK_COOP_PORT: "0" },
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

  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Co-op MCP bridge startup timeout")), 8000);
    const rlErr = readline.createInterface({ input: proc.stderr });
    rlErr.on("line", (line) => {
      const m = line.match(/^COOP_WS_URL=(ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
  });

  const rpc = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => reject(new Error(`MCP timeout on ${method}`)), 10000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });

  const callTool = async (name, args = {}) => {
    const msg = await rpc("tools/call", { name, arguments: args });
    assert.ok(!msg.error, `Unexpected JSON-RPC error: ${JSON.stringify(msg.error)}`);
    const txt = msg.result.content[0].text;
    return {
      isError: Boolean(msg.result.isError),
      text: txt,
      data: msg.result.isError ? null : JSON.parse(txt),
    };
  };

  let ws = null;
  try {
    // 1. Handshake + tool catalog
    const init = await rpc("initialize", { protocolVersion: "2024-11-05", clientInfo: { name: "test", version: "1" } });
    assert.equal(init.result.serverInfo.name, "nethack-web-coop-mcp");
    const tools = await rpc("tools/list");
    const toolNames = tools.result.tools.map((t) => t.name);
    assert.deepEqual(toolNames, [
      "coop_status",
      "get_visible_state",
      "suggest_action",
      "execute_action",
      "respond_prompt",
    ]);

    // 2. Before browser connects
    const s0 = await callTool("coop_status");
    assert.equal(s0.isError, false);
    assert.equal(s0.data.connected, false);

    // 3. Connect simulated live browser tab over WebSocket
    let browserMode = "observe";
    const mockState = {
      hero: { name: "Astrid", title: "Valkyrie", dlvl: "Dlvl:3", hp: 28, hpMax: 32, ac: 5, turn: 142, x: 24, y: 9 },
      ascii_map: "....@..g..",
      visible_entities: [{ name: "goblin", x: 27, y: 9, hostile: true }],
      inventory: [{ slot: "a", text: "+1 long sword (weapon in hand)" }],
      messages: ["You hear someone counting money."],
      pending_prompt: null,
    };
    const receivedSuggestions = [];
    const executedKeys = [];

    ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.type === "welcome") {
        ws.send(JSON.stringify({ type: "hello", mode: browserMode, state: mockState }));
        return;
      }
      if (msg.type === "rpc") {
        if (msg.method === "get_state") {
          ws.send(JSON.stringify({ type: "rpc_result", id: msg.id, mode: browserMode, state: mockState, result: mockState }));
        } else if (msg.method === "suggest") {
          receivedSuggestions.push(msg.params);
          ws.send(JSON.stringify({ type: "rpc_result", id: msg.id, mode: browserMode, result: { displayed: true, label: msg.params.label } }));
        } else if (msg.method === "act") {
          executedKeys.push(msg.params.keys);
          mockState.hero.turn += 1;
          ws.send(JSON.stringify({ type: "rpc_result", id: msg.id, mode: browserMode, state: mockState, result: { executed: msg.params.keys, state: mockState } }));
        } else if (msg.method === "respond_prompt") {
          ws.send(JSON.stringify({ type: "rpc_result", id: msg.id, mode: browserMode, state: mockState, result: { answered: msg.params.answer ?? "cancel" } }));
        }
      }
    };

    await new Promise((r) => setTimeout(r, 80));

    // 4. Observe mode: status + get_visible_state succeed, suggest & execute rejected
    const s1 = await callTool("coop_status");
    assert.equal(s1.data.connected, true);
    assert.equal(s1.data.mode, "observe");
    assert.equal(s1.data.hero_summary.name, "Astrid");

    const vis = await callTool("get_visible_state");
    assert.equal(vis.isError, false);
    assert.equal(vis.data.hero.dlvl, "Dlvl:3");
    assert.equal(vis.data.visible_entities[0].name, "goblin");

    const sugBlocked = await callTool("suggest_action", { label: "Step east", keys: "l" });
    assert.equal(sugBlocked.isError, true);
    assert.match(sugBlocked.text, /Observe mode/i);

    const actBlocked = await callTool("execute_action", { keys: "l" });
    assert.equal(actBlocked.isError, true);
    assert.match(actBlocked.text, /Co-Play mode/i);

    // 5. Switch browser to Suggest mode -> suggest works, execute still blocked
    browserMode = "suggest";
    ws.send(JSON.stringify({ type: "mode", mode: browserMode }));
    await new Promise((r) => setTimeout(r, 50));

    const sugOk = await callTool("suggest_action", {
      label: "Step back to doorway",
      reason: "Fight the goblin in a 1-on-1 choke point.",
      keys: "h",
      path: [{ x: 23, y: 9 }],
    });
    assert.equal(sugOk.isError, false);
    assert.equal(sugOk.data.displayed, true);
    assert.equal(receivedSuggestions.length, 1);
    assert.equal(receivedSuggestions[0].keys, "h");

    const actStillBlocked = await callTool("execute_action", { keys: "h" });
    assert.equal(actStillBlocked.isError, true);
    assert.match(actStillBlocked.text, /suggest mode/i);

    // 6. Switch browser to Co-Play mode -> execute_action & respond_prompt succeed
    browserMode = "coplay";
    ws.send(JSON.stringify({ type: "mode", mode: browserMode }));
    await new Promise((r) => setTimeout(r, 50));

    const actOk = await callTool("execute_action", { keys: "h", reason: "Retreat to choke" });
    assert.equal(actOk.isError, false);
    assert.equal(actOk.data.executed, "h");
    assert.equal(actOk.data.state.hero.turn, 143);
    assert.deepEqual(executedKeys, ["h"]);

    const respOk = await callTool("respond_prompt", { answer: "y" });
    assert.equal(respOk.isError, false);
    assert.equal(respOk.data.answered, "y");

    console.log("PASS: Browser-attached Human + AI Co-op MCP Bridge E2E test");
  } finally {
    try { ws?.close(); } catch {}
    proc.stdin.end();
    proc.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
