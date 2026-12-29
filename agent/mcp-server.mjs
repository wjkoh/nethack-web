#!/usr/bin/env node
/**
 * Zero-dependency Model Context Protocol (MCP) stdio server for NetHack 5.0.1 WASM.
 * Works natively with Antigravity (agy), Claude Desktop, Cursor, and MCP-compatible
 * ChatGPT / OpenAI Agent runners.
 *
 * Wire protocol: newline-delimited JSON-RPC 2.0 (MCP stdio transport).
 */

import readline from "node:readline";
import { SessionRegistry } from "./session.mjs";
import { SpectatorBridge } from "./spectator.mjs";

const SERVER_INFO = {
  name: "nethack-web-mcp",
  version: "0.1.0",
};

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "new_game",
    description:
      "Start a new authentic NetHack 5.0.1 WASM session (or resume from exported save_files_base64) and return the initial structured dungeon observation.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Hero name (default: Adventurer)" },
        role: { type: "string", description: "NetHack role, e.g. Valkyrie, Wizard, Rogue, Samurai, Archeologist" },
        race: { type: "string", description: "Race compatible with role, e.g. human, dwarf, elf, gnome, orc" },
        gender: { type: "string", description: "male or female" },
        alignment: { type: "string", description: "lawful, neutral, or chaotic" },
        tutorial: { type: "boolean", description: "Enter NetHack 5.0.1 built-in tutorial levels (default: false)" },
        saved_files_base64: {
          type: "object",
          description: "Optional map of /save/* path to base64 bytes exported from save_export",
        },
      },
    },
  },
  {
    name: "get_state",
    description:
      "Inspect the current structured NetHack 5.0.1 state: hero vitals, conditions, cropped ASCII map, nearby catalog-labeled monsters/items/features, inventory, messages, and pending prompt.",
    inputSchema: {
      type: "object",
      required: ["session_id"],
      properties: {
        session_id: { type: "string" },
        include_full_map: { type: "boolean", description: "Return full 80x21 map instead of cropped explored viewport" },
      },
    },
  },
  {
    name: "act",
    description:
      "Send one or more standard NetHack keystrokes (e.g. h/j/k/l/y/u/b/n movement, s search, . wait, o open, , pickup, q quaff, r read, i inventory) and return the updated observation.",
    inputSchema: {
      type: "object",
      required: ["session_id", "keys"],
      properties: {
        session_id: { type: "string" },
        keys: { type: "string", description: "Keystroke sequence to execute in NetHack 5.0.1" },
      },
    },
  },
  {
    name: "respond_prompt",
    description:
      "Respond to a pending NetHack YN question, GETLIN text prompt, SELECT_MENU menu, or blocking display window.",
    inputSchema: {
      type: "object",
      required: ["session_id"],
      properties: {
        session_id: { type: "string" },
        answer: { type: "string", description: "Single-letter YN answer, GETLIN text, or menu accelerator/substring" },
        menu_item_id: { type: "number", description: "Exact numeric item id from pending_prompt.items" },
        menu_qty: { type: "number", description: "Quantity for stack selection (-1 for all)" },
        cancel: { type: "boolean", description: "Cancel / press Escape" },
      },
    },
  },
  {
    name: "save_export",
    description:
      "Save the active NetHack 5.0.1 session cleanly via 'S' and export its /save/* files as base64 for disaster recovery or checkpointing.",
    inputSchema: {
      type: "object",
      required: ["session_id"],
      properties: {
        session_id: { type: "string" },
      },
    },
  },
  {
    name: "list_sessions",
    description: "List active NetHack 5.0.1 WASM sessions managed by this MCP server.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "end_game",
    description: "Terminate a NetHack 5.0.1 WASM session and release Worker memory.",
    inputSchema: {
      type: "object",
      required: ["session_id"],
      properties: {
        session_id: { type: "string" },
      },
    },
  },
];

const registry = new SessionRegistry();
let spectator = null;
if (process.env.NETHACK_SPECTATOR_PORT !== undefined && process.env.NETHACK_SPECTATOR_PORT !== "") {
  const reqPort = Number(process.env.NETHACK_SPECTATOR_PORT);
  if (Number.isFinite(reqPort) && reqPort >= 0) {
    spectator = new SpectatorBridge();
    spectator
      .start(reqPort)
      .then((url) => process.stderr.write(`SPECTATOR_URL=${url}\n`))
      .catch((err) => process.stderr.write(`Spectator failed: ${err.message}\n`));
  }
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function sendResult(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function sendError(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case "new_game": {
      const obs = await registry.create(args);
      const sess = registry.get(obs.session_id);
      spectator?.broadcast("new_game", obs, sess.getSpectatorTiles());
      return obs;
    }
    case "get_state": {
      const sess = registry.get(args.session_id);
      const obs = sess.getObservation(Boolean(args.include_full_map));
      spectator?.broadcast("get_state", obs, sess.getSpectatorTiles());
      return obs;
    }
    case "act": {
      const sess = registry.get(args.session_id);
      const res = await sess.sendKeys(String(args.keys ?? ""));
      spectator?.broadcast("act", res.observation, sess.getSpectatorTiles());
      return res;
    }
    case "respond_prompt": {
      const sess = registry.get(args.session_id);
      const obs = await sess.respondPrompt(args);
      spectator?.broadcast("respond_prompt", obs, sess.getSpectatorTiles());
      return obs;
    }
    case "save_export":
      return await registry.get(args.session_id).saveAndExport();
    case "list_sessions":
      return { sessions: registry.list() };
    case "end_game":
      return { closed: await registry.close(args.session_id) };
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleRequest(msg) {
  const { id, method, params } = msg;

  // Notifications have no id
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === "initialize") {
      sendResult(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    } else if (method === "ping") {
      sendResult(id, {});
    } else if (method === "tools/list") {
      sendResult(id, { tools: TOOLS });
    } else if (method === "tools/call") {
      const data = await handleToolCall(params?.name, params?.arguments || {});
      sendResult(id, {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      });
    } else {
      sendError(id, -32601, `Method not found: ${method}`);
    }
  } catch (err) {
    if (method === "tools/call") {
      sendResult(id, {
        isError: true,
        content: [{ type: "text", text: String(err?.message || err) }],
      });
    } else {
      sendError(id, -32000, String(err?.message || err));
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    sendError(null, -32700, `Parse error: ${err.message}`);
    return;
  }
  handleRequest(parsed);
});

rl.on("close", async () => {
  await registry.closeAll();
  if (spectator) await spectator.close();
  process.exit(0);
});
