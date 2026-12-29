# NetHack 5.0.1 Web: Development, Testing, and Deployment Plan

Created: Monday, December 28, 2026 · 11:12 PM PST

Target Engine: Official NetHack 5.0.1 (`NetHack-5.0.1_Release`, commit `08eef34d844507c0da7366bb3d06edfd60bedc28`)

Target Visual Style: **Style 4A / 4B Top-Down Shader-Core Pixel Art** with toggleable CRT phosphor bloom and scanlines

Target Platforms: Modern desktop browsers and mobile touch browsers across macOS, Windows, Linux, iOS Safari, and Android Chrome

## 1. System Architecture

The application splits cleanly into two isolated threads communicating through compact binary frames.

```mermaid
flowchart LR
    UI["Browser Main Thread\nWebGL2 Renderer + Touch/Mouse/Key UX"] -->|"Command Queue\nKey / PosKey / Menu Choice"| Worker["Web Worker\nNetHack 5.0.1 C99 + Lua WASM"]
    Worker -->|"Binary Frame Ring Buffer\nTiles + MG Flags + Status + Audio"| UI
    Worker <-->|"IDBFS Sync"| IDB["IndexedDB\nSaves, Bones, Options, Top Ten"]
```

* **WASM Simulation Core:** Runs authentic NetHack 5.0.1 C99 plus embedded Lua 5.4 inside a dedicated Web Worker so dungeon generation and save compression never drop a UI frame.
* **Custom `winweb.c` Bridge:** Buffers all non-blocking render calls synchronously into linear memory and flushes once per turn. Only the 6 blocking input calls suspend the worker, using `SharedArrayBuffer` with `Atomics.wait` when cross-origin isolated and automatic Emscripten Asyncify fallback otherwise.
* **WebGL2 Renderer:** Draws a native 24 by 24 pixel-art scene via instanced quads from packed texture atlases, composited with 2D raycasted torchlight, colored point-light emitters, smooth step interpolation, floating combat callouts, GPU particles, and a toggleable CRT post-process pass.
* **Dual-Native Input Layer:** Passes 100% of classic NetHack keyboard commands untouched while translating mouse clicks, hovers, right-click menus, touch taps, pinch-zoom, and visual inventory selections into exact NetHack commands.

## 2. Development Roadmap

### Phase 0: Repository Foundation and Upstream Audit
* Pin official `NetHack-5.0.1_Release` as a clean git submodule under `upstream/nethack`.
* Lock reproducible Nix and `direnv` toolchain with Emscripten, Clang, GNU Make, Node 22, `pnpm`, Python 3, and `go-task`.
* Generate and verify the complete 1,522-slot visual and audio asset catalog directly from upstream source headers and tile files.

### Phase 1: Authentic NetHack 5.0.1 WASM Engine and `winweb` Bridge
* Write `engine/Makefile` wrapping NetHack 5.0.1's `CROSS_TO_WASM=1` flow without mutating tracked upstream files.
* Build host utilities `util/makedefs`, `util/dlb`, and `util/tilemap`, producing `src/tile.c` and portable `nhdat`.
* Implement `engine/win/web/winweb.c` with `-DTILES_IN_GLYPHMAP`, packed 16-byte `print_glyph` records, structured `BL_*` status updates, glyph-tagged menu payloads, and `engine/sound/web/websound.c`.
* Wire `IDBFS` persistence for `/nethack/var/save`, bones files, `defaults.nh`, and `record`, plus JSON/binary save export and import.
* **Exit Gate:** Headless Node test boots NetHack 5.0.1 WASM, creates a Valkyrie, walks 10 turns, picks up an item, saves, reloads from virtual storage, and verifies identical state.

### Phase 2: WebGL2 Shader-Core Renderer and Classic Tileset Bootstrap
* Scaffold `web/` with Vite, TypeScript, and a zero-bloat WebGL2 renderer supporting instanced tile batching and crisp integer pixel scaling.
* Decode upstream `win/share/{monsters,objects,other,decals}.txt` into a clean palette-matched bootstrap atlas so all 1,522 tiles work immediately on Day 1.
* Implement the multi-pass WebGL2 shader pipeline:
  1. **Base Pass:** Background terrain, animated liquid/lava ripples, foreground sprites with `MG_STATUE`, `MG_INVIS`, `MG_DETECT`, and `MG_PET` shader treatments, plus `decals.txt` overlays.
  2. **Lighting Pass:** 2D raycasted visibility mask from the hero's sight radius, warm torchlight falloff on dungeon walls with procedural normal maps, colored point-light emitters on potions, fountains, lava, and magical monsters, and midnight-blue explored fog-of-war.
  3. **Juice and FX Pass:** Smooth 90 ms character and monster movement tweening, melee lunge, white hit-flash, floating `MISS!` and damage numbers, and additive GPU spark/ember particles.
  4. **Post-Process Pass:** Toggleable CRT scanlines, phosphor bloom, subtle curvature, and brief combat screen shake.
* **Exit Gate:** Real NetHack 5.0.1 runs live in Chrome, Safari, and Firefox at locked 60 FPS with zero frame drops and working CRT and ASCII mode toggles.

### Phase 3: Dual-Native Desktop and Mobile UX
* **Classic Keyboard Mode:** Full vi-keys `hjkl`/`yubn`, arrow keys, numpad, count prefixes, and every single-letter and `#` extended command.
* **Desktop Mouse Mode:** Left-click A* pathfinding across explored tiles with instant enemy-sight interruption, hover tooltips showing monster threat and item details, right-click contextual action popover, and draggable map pan plus scroll zoom.
* **Mobile Touch Mode:** Responsive portrait and landscape layouts, tap-to-walk/attack/interact, pinch-to-zoom, long-press context radial menu, and thumb-friendly dock for Wait, Search, Inventory, Spells, and Quick-Use hotbar.
* **Visual Inventory and Command Palette:** Category-grouped icon inventory drawer with valid-verb buttons like Quaff, Read, Wield, Wear, Dip, and Throw, paired with fuzzy search for `#` extended commands and optional keybind hint badges.
* **Exit Gate:** Complete NetHack Tutorial `tut-1` and `tut-2` end-to-end using keyboard only, mouse only, and mobile touch viewport only.

### Phase 4: Bespoke 24 by 24 Visual Art and Audio Production
* Establish a locked 32-color dark fantasy palette and pixel-art style guide matching [style-4a-shadercore-crt.jpg](concepts/style-4a-shadercore-crt.jpg) and [style-4b-modern-pixel.jpg](concepts/style-4b-modern-pixel.jpg).
* Replace bootstrap tiles iteratively by priority tier tracked in [assets/manifest/nethack-5.0.1-catalog.json](../assets/manifest/nethack-5.0.1-catalog.json):
  1. **P0 MVP:** All 13 hero roles, starter pets, Dlvl 1 to 5 monsters, main dungeon walls, doors, stairs, fountains, altars, starter gear, potions, scrolls, gold, decals, and UI icons.
  2. **P1 Mid-Game:** Gnomish Mines and Sokoban wall biomes, level 4 to 9 monsters, all 25 traps, 32 zap beams, rings, wands, spellbooks, and gems.
  3. **P2 and P3 Full Dungeon:** Gehennom and Fort Ludios biomes, 63 explosion frames, swallow frames, and endgame bosses.
* Decode all 61 upstream `sound/wav/*.uu` files to OGG/Opus and add 18 crisp retro Web Audio combat and interaction SFX.
* **Exit Gate:** Atlas build script verifies 0 missing tile slots, consistent 24 by 24 dimensions, valid normal maps, and total compressed asset bundle under 6 MB.

### Phase 5: Polish, Accessibility, and Public Launch
* Add colorblind-safe status palettes, font-size scaling, reduced-motion toggle, and offline PWA Service Worker caching so NetHack plays without internet access.
* Add local run history, death morgue viewer, shareable seed/challenge links, and optional lightweight Go server for global leaderboards and shared bones files.

## 3. Testing Strategy

Testing covers five layers so neither upstream NetHack gameplay rules nor browser rendering can regress silently.

| Layer | Tooling | Scope and Pass Criteria |
| :--- | :--- | :--- |
| **Upstream Regression Suite** | Native + WASM NetHack Lua runner | Run all 9 official suites in `upstream/nethack/test/*.lua` including `test_des`, `test_lev`, `test_obj`, `test_shk`, `testmove`, and `testwish` against the compiled engine |
| **WASM Engine Harness** | Vitest + Node Worker | Automated scripted runs testing boot, `winweb` binary protocol decoding, save/restore round-trips across IDBFS reloads, bones generation, and memory leak bounds |
| **Asset Integrity Checks** | `scripts/audit_upstream.py --check` + Atlas validator | Verify every one of the 1,522 tile IDs resolves to a valid atlas UV rect, zero missing glyphs, and valid light-emitter metadata |
| **Frontend Unit Tests** | Vitest | Test A* pathfinding interruption on hostile sight, input translation from touch/mouse verbs to NetHack commands, inventory grouping, and keyboard shortcut routing |
| **End-to-End and Visual QA** | Playwright across Chromium, WebKit, and mobile viewports | Boot live browser build, render Dlvl 1 in Style 4A CRT and Style 4B Clean modes, verify WebGL2 canvas has zero console or shader errors, test keyboard, mouse, and touch playthroughs, and diff golden screenshots |

## 4. Deployment and Release Plan

Because the entire NetHack 5.0.1 engine runs client-side in WebAssembly, production hosting is 100% static, globally edge-cached, and costs near zero.

### Build Artifacts
* `web/dist/index.html` and hashed ES module JS/CSS bundles
* `web/dist/wasm/nethack.wasm` Brotli-compressed target size under 2.5 MB
* `web/dist/wasm/nethack.js` worker loader
* `web/dist/assets/atlas-*.png` and audio sprites with immutable content hashes

### Required HTTP Headers
To unlock zero-overhead `SharedArrayBuffer` worker synchronization while maintaining safe Asyncify fallback:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
Cache-Control: public, max-age=31536000, immutable   # for hashed wasm/js/atlas files
Cache-Control: no-cache                              # for index.html and sw.js
```

### CI/CD Pipeline
1. **Pull Request CI on GitHub Actions:** Runs Nix/Emscripten WASM build, `task audit --check`, Vitest suite, and Playwright headless WebGL smoke tests on every PR, publishing an ephemeral preview URL.
2. **Staging on `main`:** Every green commit to `main` builds with Emscripten `-O3`, compresses `.wasm` with Brotli and gzip, and deploys automatically to Cloudflare Pages staging.
3. **Production Releases:** Tagged releases `vX.Y.Z` promote the verified build to Cloudflare Pages production with custom domain routing, automated rollback to prior deployment IDs, and immutable release checksums.
4. **Optional Phase 5 Go Companion Service:** If shared bones files, spectating, or global high-score leaderboards are added later, deploy a tiny stateless Go binary on Fly.io or Cloud Run while keeping the playable game 100% functional offline.
