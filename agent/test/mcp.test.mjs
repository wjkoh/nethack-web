/**
 * End-to-end stdio MCP server test:
 * Spawns agent/mcp-server.mjs as a real child process and exercises:
 *   initialize -> tools/list -> new_game -> act -> save_export -> resume -> end_game
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.resolve(__dirname, "../mcp-server.mjs");

class McpClient {
  constructor() {
    this.proc = spawn(process.execPath, [SERVER_PATH], {
      stdio: ["pipe", "pipe", "inherit"],
    });
    this.nextId = 1;
    this.pending = new Map();
    this.rl = readline.createInterface({ input: this.proc.stdout });
    this.rl.on("line", (line) => {
      if (!line.trim()) return;
      const msg = JSON.parse(line);
      const waiter = this.pending.get(msg.id);
      if (waiter) {
        this.pending.delete(msg.id);
        waiter(msg);
      }
    });
  }

  request(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`MCP timeout on ${method}`)),
        15000
      );
      this.pending.set(id, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  async callTool(name, args = {}) {
    const res = await this.request("tools/call", { name, arguments: args });
    assert.ok(!res.isError, `Tool ${name} returned error: ${res.content?.[0]?.text}`);
    return JSON.parse(res.content[0].text);
  }

  close() {
    this.proc.stdin.end();
    this.proc.kill();
  }
}

async function run() {
  const client = new McpClient();
  try {
    // 1. Initialize & list tools
    const init = await client.request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "mcp-test-harness", version: "1.0.0" },
    });
    assert.equal(init.serverInfo.name, "nethack-web-mcp");

    const listed = await client.request("tools/list");
    assert.equal(listed.tools.length, 7, "Expected 7 MCP tools");

    // 2. Start a real NetHack 5.0.1 game via MCP
    const obs1 = await client.callTool("new_game", {
      name: "ClaudeBot",
      role: "Valkyrie",
      race: "dwarf",
      gender: "female",
      alignment: "lawful",
      tutorial: false,
    });
    assert.ok(obs1.session_id, "Expected session_id");
    assert.ok(obs1.hero.dlvl.includes("Dlvl:1"), `Expected Dlvl:1, got ${obs1.hero.dlvl}`);
    assert.ok(obs1.hero.hp > 0, "Expected positive HP");
    assert.ok(obs1.ascii_map.includes("@"), "Expected hero '@' in cropped ASCII viewport");
    assert.ok(obs1.inventory.length >= 3, "Expected starting Valkyrie inventory items");
    const pet = obs1.nearby_entities.find((e) => e.is_pet);
    assert.ok(pet, "Expected catalog-labeled starting pet in nearby_entities");

    // 3. Send forced-wait/search keystrokes via `act` ('m' bypasses NetHack 5.0 adjacent-monster wait guard)
    const actRes = await client.callTool("act", {
      session_id: obs1.session_id,
      keys: "m.m.ms",
    });
    assert.ok(actRes.steps_executed >= 4, `Expected >=4 steps executed, got ${actRes.steps_executed}`);
    assert.ok(
      actRes.observation.hero.time > obs1.hero.time,
      `Expected game clock to advance (before=${obs1.hero.time}, after=${actRes.observation.hero.time})`
    );

    // 4. Export save via MCP and resume in a fresh session
    const exported = await client.callTool("save_export", {
      session_id: obs1.session_id,
    });
    const saveKeys = Object.keys(exported.saved_files_base64 || {});
    assert.ok(saveKeys.length >= 1, "Expected base64 save file from save_export");

    const resumed = await client.callTool("new_game", {
      name: "ClaudeBot",
      saved_files_base64: exported.saved_files_base64,
    });
    assert.equal(resumed.hero.x, actRes.observation.hero.x);
    assert.equal(resumed.hero.y, actRes.observation.hero.y);
    assert.equal(resumed.hero.hp, actRes.observation.hero.hp);

    // 5. Close session cleanly
    const closed = await client.callTool("end_game", { session_id: resumed.session_id });
    assert.equal(closed.closed, true);

    console.log(
      `OK: MCP stdio E2E test passed (hero=${obs1.hero.title}, pet=${pet.name}, steps=${actRes.steps_executed}, save=${saveKeys[0]}).`
    );
  } finally {
    client.close();
  }
}

run().catch((err) => {
  console.error("MCP TEST FAILED:", err);
  process.exit(1);
});
