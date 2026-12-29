# 07. AI Agent Protocol and MCP Server Plan

Created: Monday, December 28, 2026 · 11:37 PM PST

Goal: Let any AI agent app — including Claude Desktop, ChatGPT MCP Connectors, Antigravity `agy`, Cursor, and custom evaluation harnesses — play authentic **NetHack 5.0.1** cleanly via the Model Context Protocol without screen-scraping terminals.

## 1. Why Built-In MCP Support Is a Strong Net Positive

* **Zero Extra Engine Work:** Reuses our compiled `engine/out/nethack.wasm`, `engine/js/protocol.mjs`, and `assets/manifest/nethack-5.0.1-catalog.json` directly inside Node `worker_threads`.
* **Token-Efficient Structured Observations:** Instead of dumping 1,680 spaces per turn, every tool response returns a cropped visible ASCII viewport plus a structured list of nearby monsters, pets, items, doors, fountains, altars, traps, and stairs resolved by exact canonical NetHack tile name from our 1,522-tile catalog.
* **Built-In Safe Pathfinding:** A `travel` tool executes safe 8-way step routing on explored tiles and halts immediately when a hostile monster enters sight, HP drops, or a prompt triggers, cutting LLM tool calls per dungeon floor by 5 to 10x.
* **Live WebGL2 Spectator Synergy:** Because the MCP server consumes the exact same `winweb` binary ring buffer as the browser client, an optional local WebSocket relay lets humans watch any AI agent play NetHack live inside the Shader-Core Pixel Art WebGL2 UI.

## 2. MCP Transport and Tool Surface

Primary transport: **MCP JSON-RPC 2.0 over `stdio`** (`node agent/mcp-server.mjs`), compatible with Antigravity, Claude Desktop, Cursor, and local agent runners with zero external runtime dependencies.

Secondary transport for Phase 2/3: **Streamable HTTP MCP endpoint** (`POST /mcp`) for ChatGPT Connectors and remote agent apps, plus WebSocket frame broadcast for live WebGL2 spectating.

| MCP Tool | Arguments | Behavior |
| :--- | :--- | :--- |
| **`new_game`** | `name`, `role`, `race`, `gender`, `alignment`, `tutorial` | Spawns an isolated NetHack 5.0.1 WASM Worker session and returns `session_id` plus structured Dlvl 1 observation |
| **`get_state`** | `session_id`, `include_full_map` | Returns hero vitals, active `BL_MASK_*` conditions, cropped ASCII map, nearby catalog-labeled entities, live inventory, recent messages, and any pending prompt |
| **`act`** | `session_id`, `keys` | Sends one or more raw NetHack keystrokes (`h`, `j`, `k`, `l`, `o`, `,`, `q`, `s`, `.`, etc.), stops cleanly if a prompt interrupts mid-sequence, and returns the updated observation |
| **`respond_prompt`** | `session_id`, `answer`, `menu_item_id`, `menu_qty` | Answers pending `YN`, `GETLIN`, `SELECT_MENU`, or `WAIT_DISPLAY` prompts cleanly |
| **`save_export`** | `session_id` | Triggers authentic NetHack save `S`, exports `/save/*` as portable base64 JSON for long-horizon agent checkpoints, and closes the Worker |
| **`list_sessions`** | none | Lists active agent sessions with role, dungeon level, HP, and turn count |
| **`end_game`** | `session_id` | Terminates a session Worker cleanly and releases memory |

## 3. Sample Client Configuration

Any MCP-compatible client connects directly via `stdio`:

```json
{
  "mcpServers": {
    "nethack": {
      "command": "node",
      "args": ["/path/to/nethack-web/agent/mcp-server.mjs"]
    }
  }
}
```
