# NetHack 5.0.1 Web: Master Engineering Plan

Created: Monday, December 28, 2026 · 11:12 PM PST

Last Updated: Monday, December 28, 2026 · 11:20 PM PST

Target Engine: Official NetHack 5.0.1 (`NetHack-5.0.1_Release`, commit `08eef34d844507c0da7366bb3d06edfd60bedc28`)

Target Visual Direction: **Style 4A / 4B Top-Down Shader-Core Pixel Art** with toggleable CRT phosphor bloom and scanlines

Target Platforms: Desktop and mobile browsers across macOS, Windows, Linux, iOS Safari, and Android Chrome

## 1. Complete Engineering Plan Suite

Every engineering workstream has its own standalone specification under `docs/plans/`:

| Area | Detailed Specification | Key Deliverables |
| :--- | :--- | :--- |
| **Porting** | [01-PORTING-AND-WASM.md](plans/01-PORTING-AND-WASM.md) | Two-stage host + Emscripten cross-compile, `tile.c` and `TILES_IN_GLYPHMAP`, 12-opcode binary `winweb.c` ring buffer, single-threaded Worker + JS `SharedArrayBuffer`, `IDBFS` two-tier save/bones persistence |
| **Modernizing** | [02-MODERNIZING-AND-UX.md](plans/02-MODERNIZING-AND-UX.md) | 100% classic keyboard pass-through, desktop mouse A* pathfinding and radial verbs, responsive mobile touch dock and pinch-zoom, visual inventory drawer, 30 status badges, PWA offline mode |
| **Visualizing** | [03-VISUALIZING-AND-WEBGL2.md](plans/03-VISUALIZING-AND-WEBGL2.md) | 4-pass WebGL2 instanced renderer, 24 by 24 integer pixel scaling, 2D raycast torchlight, 5 wall biome normal maps, 99 point-light emitters, `MG_*` shaders, animations, CRT / Clean / ASCII modes |
| **Asset Generation** | [04-ASSET-GENERATION-PIPELINE.md](plans/04-ASSET-GENERATION-PIPELINE.md) | Locked 32-color master palette, Day-1 bootstrap atlas for all 1,522 slots, P0 to P3 bespoke pipeline for 1,047 unique tiles, contact-sheet QA, atlas packing, 61 decoded upstream WAVs + 18 SFX |
| **Unit, Integration, E2E, and Live Tests** | [05-TESTING-STRATEGY.md](plans/05-TESTING-STRATEGY.md) | Codec/pathfinding/UI unit tests, all 9 upstream NetHack Lua suites, headless WASM worker and IDBFS round-trips, Playwright multi-browser/mobile E2E, golden visual diffs, 5,000-turn live soak test |
| **Deployment and Ops** | [06-DEPLOY-AND-OPS.md](plans/06-DEPLOY-AND-OPS.md) | Cloudflare Pages static hosting, `COOP`/`COEP` headers, Brotli size budgets, GitHub Actions PR preview, staging on `main`, tagged `vX.Y.Z` production promotion, rollback runbook |
| **AI Agent MCP Server** | [07-AI-AGENT-MCP-SERVER.md](plans/07-AI-AGENT-MCP-SERVER.md) | Zero-dependency `stdio` MCP server (`agent/mcp-server.mjs`) with 7 tools, catalog-labeled entity observations, cropped ASCII viewports, and base64 save checkpointing for Claude, ChatGPT, and Antigravity |

Supporting audits:
* **Line-by-Line Upstream Codebase Review:** [CODEBASE-AUDIT.md](CODEBASE-AUDIT.md)
* **Plan Review, Feature Trade-Offs, and Go / No-Go Verdict:** [REVIEW-AND-GO-NOGO.md](REVIEW-AND-GO-NOGO.md)
* **Complete 1,522-Slot Visual and Audio Catalog:** [ASSET-CATALOG.md](ASSET-CATALOG.md)
* **Machine-Readable Manifest:** [nethack-5.0.1-catalog.json](../assets/manifest/nethack-5.0.1-catalog.json)

## 2. End-to-End Execution Phases and Exit Gates

```mermaid
flowchart LR
    P0["Phase 0\nRepo, Audit & Plans"] --> P1["Phase 1\nWASM Engine & winweb"]
    P1 --> P2["Phase 2\nWebGL2 & Bootstrap Atlas"]
    P2 --> P3["Phase 3\nDual UX & P0 Art"]
    P3 --> P4["Phase 4\nP1-P3 Art, Audio & E2E"]
    P4 --> P5["Phase 5\nLive QA & Prod Launch"]
```

* **Phase 0 Complete:** Repository initialized, `NetHack-5.0.1_Release` pinned, codebase audited, all 1,522 tiles cataloged, and all 6 detailed plans committed.
* **Phase 1 Exit Gate:** `task wasm:build` compiles NetHack 5.0.1 + `winweb.c` cleanly; all 9 upstream Lua suites and headless Node WASM + IDBFS save/reload integration tests pass.
* **Phase 2 Exit Gate:** Real NetHack 5.0.1 runs live in Chromium, WebKit, and Firefox at 60 FPS with all 4 WebGL2 shader passes, bootstrap 1,522-tile atlas, and CRT / Clean / ASCII toggles working.
* **Phase 3 Exit Gate:** Dual-native keyboard, desktop mouse, and mobile touch controls complete Tutorial `tut-1` and `tut-2` end-to-end; all 236 P0 MVP bespoke sprites and UI chrome icons pass contact-sheet QA.
* **Phase 4 Exit Gate:** P1 to P3 bespoke art packs and optional 61 upstream WAV clips roll out incrementally post-v0.1 without blocking launch; Playwright E2E and golden screenshot tests pass across all 5 targets.
* **Phase 5 Exit Gate:** Real-device macOS, iOS, and Android live QA, 5,000-turn memory soak test, offline PWA launch, and staging `COOP`/`COEP` smoke checks pass; tag `v0.1.0` promotes to production.
