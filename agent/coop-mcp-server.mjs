#!/usr/bin/env node
/**
 * Zero-dependency Browser-Attached Human + AI Co-op MCP stdio server.
 *
 * Connects over localhost WebSocket (/coop) to the player's live NetHack Web tab
 * so an AI agent and a human player share one authoritative game session with
 * browser-enforced permission modes: Observe (read-only), Suggest (visual overlay
 * with Accept/Dismiss), and Co-Play (shared relay where human input always wins).
 */

import readline from "node:readline";
import { CoopBridge } from "./coop-bridge.mjs";

const SERVER_INFO = {
  name: "nethack-web-coop-mcp",
  version: "0.1.0",
};

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "coop_status",
    description:
      "Check whether a live browser tab is connected to the Co-op Bridge, its current permission mode (observe, suggest, or coplay), and hero summary.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_visible_state",
    description:
      "Inspect the fair-play visible-only snapshot of the player's live browser run: hero vitals, conditions, explored ASCII map, visible entities, floor items, inventory, recent messages, and any pending prompt.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "suggest_action",
    description:
      "Send a tactical suggestion to the player's browser (allowed in Suggest or Co-Play mode). Renders an optional path or target line-of-fire preview on the map alongside an Accept / Dismiss card.",
    inputSchema: {
      type: "object",
      required: ["label"],
      properties: {
        label: { type: "string", description: "Short action title shown on the Accept button, e.g. 'Step back into corridor'" },
        reason: { type: "string", description: "One-sentence tactical rationale shown to the player" },
        keys: { type: "string", description: "Optional NetHack key sequence executed if the player clicks Accept" },
        path: {
          type: "array",
          description: "Optional list of {x, y} map tiles to highlight on the canvas",
          items: {
            type: "object",
            properties: { x: { type: "number" }, y: { type: "number" } },
            required: ["x", "y"],
          },
        },
        target: {
          type: "object",
          description: "Optional {x, y} tile to draw a line-of-fire beam preview from the hero",
          properties: { x: { type: "number" }, y: { type: "number" } },
          required: ["x", "y"],
        },
      },
    },
  },
  {
    name: "execute_action",
    description:
      "Dispatch real NetHack keystrokes directly into the attached browser session (strictly gated on Co-Play mode; any human input immediately overrides and halts AI relay).",
    inputSchema: {
      type: "object",
      required: ["keys"],
      properties: {
        keys: { type: "string", description: "Standard NetHack keystroke sequence (max 32 chars)" },
        reason: { type: "string", description: "Brief note displayed in the Co-op HUD pill" },
      },
    },
  },
  {
    name: "respond_prompt",
    description:
      "Respond to a pending browser YN, GETLIN, or menu prompt (strictly gated on Co-Play mode).",
    inputSchema: {
      type: "object",
      properties: {
        answer: { type: "string", description: "Single-letter YN answer or text response" },
        cancel: { type: "boolean", description: "Send Escape to dismiss the prompt" },
      },
    },
  },
];

const portEnv = process.env.NETHACK_COOP_PORT;
const requestedPort = portEnv !== undefined && portEnv !== "" ? Number(portEnv) : 4176;
const bridge = new CoopBridge();

bridge
  .start(Number.isFinite(requestedPort) && requestedPort >= 0 ? requestedPort : 4176)
  .then((wsUrl) => {
    process.stderr.write(`COOP_WS_URL=${wsUrl}\n`);
  })
  .catch((err) => {
    process.stderr.write(`COOP_BRIDGE_ERROR=${err.message}\n`);
  });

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
    case "coop_status":
      return bridge.getStatus();
    case "get_visible_state":
      return await bridge.getVisibleState();
    case "suggest_action":
      return await bridge.suggestAction(args);
    case "execute_action":
      return await bridge.executeAction(args);
    case "respond_prompt":
      return await bridge.respondPrompt(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleRequest(msg) {
  const { id, method, params } = msg;
  if (id === undefined || id === null) return;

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
  await bridge.close();
  process.exit(0);
});
