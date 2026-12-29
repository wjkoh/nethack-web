# nethack-web

Created: Monday, December 28, 2026 · 11:12 PM PST

Last Updated: Monday, December 28, 2026 · 11:20 PM PST

A modern web remake of **NetHack 5.0.1** powered by the authentic C99 and Lua engine compiled to WebAssembly, a real-time **WebGL2 Shader-Core Pixel Art** renderer, and dual-native keyboard, mouse, and touch controls for desktop and mobile browsers.

## Approved Visual Direction

Style 4A and 4B share a single 24 by 24 top-down pixel-art WebGL2 renderer with dynamic raycasted torchlight, colored potion and fountain bloom, floating combat feedback, and a one-click CRT shader toggle.

* **CRT Shader-Core Mode:** [style-4a-shadercore-crt.jpg](docs/concepts/style-4a-shadercore-crt.jpg)
* **Clean High-Contrast Mode:** [style-4b-modern-pixel.jpg](docs/concepts/style-4b-modern-pixel.jpg)

## Complete Engineering Plans and Audits

* **Master Plan Index:** [docs/PLAN.md](docs/PLAN.md)
* **Plan Review, Scorecard, and Go / No-Go Verdict:** [docs/REVIEW-AND-GO-NOGO.md](docs/REVIEW-AND-GO-NOGO.md)
* **01. Porting and WASM Plan:** [docs/plans/01-PORTING-AND-WASM.md](docs/plans/01-PORTING-AND-WASM.md)
* **02. Modernizing and Dual-UX Plan:** [docs/plans/02-MODERNIZING-AND-UX.md](docs/plans/02-MODERNIZING-AND-UX.md)
* **03. Visualizing and WebGL2 Plan:** [docs/plans/03-VISUALIZING-AND-WEBGL2.md](docs/plans/03-VISUALIZING-AND-WEBGL2.md)
* **04. Asset Generation Pipeline Plan:** [docs/plans/04-ASSET-GENERATION-PIPELINE.md](docs/plans/04-ASSET-GENERATION-PIPELINE.md)
* **05. Unit, Integration, E2E, and Live Test Plan:** [docs/plans/05-TESTING-STRATEGY.md](docs/plans/05-TESTING-STRATEGY.md)
* **06. Deployment and Operations Plan:** [docs/plans/06-DEPLOY-AND-OPS.md](docs/plans/06-DEPLOY-AND-OPS.md)
* **07. AI Agent Protocol and MCP Server Plan:** [docs/plans/07-AI-AGENT-MCP-SERVER.md](docs/plans/07-AI-AGENT-MCP-SERVER.md)
* **NetHack 5.0.1 Line-by-Line Codebase Audit:** [docs/CODEBASE-AUDIT.md](docs/CODEBASE-AUDIT.md)
* **Complete Visual and Audio Asset Catalog:** [docs/ASSET-CATALOG.md](docs/ASSET-CATALOG.md)
* **Machine-Readable Tile Manifest:** [assets/manifest/nethack-5.0.1-catalog.json](assets/manifest/nethack-5.0.1-catalog.json)

## Repository Layout

* `upstream/nethack` pinned git submodule at official tag `NetHack-5.0.1_Release` commit `08eef34d844507c0da7366bb3d06edfd60bedc28`
* `engine/` custom Emscripten build wrapper, high-throughput ring-buffer `winweb` window port, and Web Audio sound bridge
* `web/` TypeScript, Vite, WebGL2 renderer, shader pipeline, pathfinding controller, and responsive desktop/mobile HUD
* `assets/` machine-generated asset manifest, 24 by 24 sprite sheets, normal maps, packed GPU texture atlases, and decoded audio
* `scripts/` deterministic audit, atlas packing, and verification tooling
* `docs/` master plan, 6 workstream plans, codebase audit, asset catalog, and visual concepts

## Quick Start

```bash
command direnv allow
direnv exec . task audit
direnv exec . task test
```

## License

Upstream NetHack 5.0.1 in `upstream/nethack` remains under the NetHack General Public License. Original web frontend, shaders, and documentation in this repository follow the same open-source spirit.
