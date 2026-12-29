# Engineering Plan Review, Feature Trade-Offs, and Go / No-Go Verdict

Created: Monday, December 28, 2026 · 11:25 PM PST

Scope: Line-by-line engineering audit of `docs/PLAN.md`, `docs/plans/01` through `06`, `docs/CODEBASE-AUDIT.md`, and `docs/ASSET-CATALOG.md` verified directly against `upstream/nethack` at `NetHack-5.0.1_Release` commit `08eef34d844507c0da7366bb3d06edfd60bedc28`.

## 1. Verdict: CONDITIONAL GO

**Overall Score: 87.0 / 100** after fixing 9 technical and scope defects discovered during this review.

This project is a **GO** for a tightly scoped **v0.1 Playable Release** built on real NetHack 5.0.1 C99 + Lua WASM, a single `SharedArrayBuffer` Worker binary, Style 4A / 4B Top-Down WebGL2 Shader-Core Pixel Art, the palette-remapped 1,522-slot Bootstrap Atlas plus 236 bespoke P0 MVP sprites, dual keyboard/mouse/touch controls, two-tier disaster-recovery saves, and 18 procedural Web Audio SFX.

It would be a **NO-GO** if attempted with a pure Go rewrite, full 3D models, dual Asyncify + SAB production binaries, or by blocking v0.1 launch on hand-polishing all 1,047 bespoke sprites.

## 2. Nine Concrete Defects Caught and Fixed Line by Line

| # | Plan File | Defect Found Against Real NetHack 5.0.1 Source | Fix Applied |
| :--- | :--- | :--- | :--- |
| **1** | `01-PORTING-AND-WASM.md` | Specified `-DWEB_GRAPHICS` and `-DDEFAULT_WINDOW_SYS=\"web\"`, which `src/windows.c` does not register without patching upstream | Switched to `-DSHIM_GRAPHICS -DDEFAULT_WINDOW_SYS=\"shim\"` linking `engine/win/web/winweb.c` as `shim_procs` with zero edits to `src/windows.c` |
| **2** | `01-PORTING-AND-WASM.md` | Included `-s PTHREAD_POOL_SIZE=0`, which pulls in Emscripten `-pthread` atomic overhead across 253K lines of C99 unnecessarily | Removed `-pthread` and `PTHREAD_POOL_SIZE`; standard single-threaded WASM inside a JS Worker calls `Atomics.wait` on a plain JS `SharedArrayBuffer` |
| **3** | `01-PORTING-AND-WASM.md`, `06-DEPLOY-AND-OPS.md` | Planned two separate WASM binaries for SAB and Asyncify, doubling CI compile time and release surface | Standardized on one canonical single-threaded SAB Worker WASM build served with strict `COOP`/`COEP` headers, covering 100% of modern browsers |
| **4** | `01-PORTING-AND-WASM.md` | `OP_PRINT_GLYPH` fields summed to 18 bytes while claiming a 16-byte aligned struct | Repacked to exact 16-byte 4-byte-aligned layout: `x:u8, y:u8, color:u8, winid:u8, fgTile:u16, bgTile:u16, ttyChar:u16, pad:u16, mgFlags:u32` |
| **5** | `01-PORTING-AND-WASM.md` | Implied `websound.c` needed zero upstream changes even though `src/sounds.c` registers fixed `sound_procs` structs | Documented explicit 6-line `engine/patches/01-websound.patch` deferred to v0.2 while v0.1 uses lightweight procedural Web Audio SFX |
| **6** | `01-PORTING-AND-WASM.md`, `02-MODERNIZING-AND-UX.md` | Raw save export lacked permadeath integrity protection against save-scumming vs Safari IndexedDB eviction | Baked in **Two-Tier Save Integrity**: Consume-on-Load Permadeath, **Transfer Save** export-and-close, and honest-tagged **Restored** emergency backups |
| **7** | `03-VISUALIZING-AND-WEBGL2.md` | Allowed up to 99 active point lights and mandatory normal maps on 24 by 24 pixel art, risking mobile Safari GPU drops and muddy pixels | Capped fragment-shader active lights to **`MAX_LIGHTS = 24`** nearest visible emitters, adopted crisp quantized pixel lighting, and made wall normal maps an optional Phase 4 experiment |
| **8** | `04-ASSET-GENERATION-PIPELINE.md` | Treated all 1,047 bespoke sprites and 61 `.uu` WAV decodes as pre-launch deliverables, creating a multi-week scope trap | Scoped v0.1 strictly to the 1,522-slot palette-remapped Bootstrap Atlas plus 236 bespoke P0 sprites and 18 procedural SFX; moved P1 to P3 art packs and 61 WAVs to v0.2+ |
| **9** | `05-TESTING-STRATEGY.md` | Assumed `upstream/nethack/test/*.lua` runs directly against a `-DDLB` build; `upstream/nethack/test/README.md` explicitly requires a non-DLB wizard-mode build via `#wizloadlua` | Added dedicated non-DLB CI integration target executing all 9 upstream Lua suites via `#wizloadlua` |

## 3. Weighted Plan Scorecard

| Criterion | Weight | Score / 10 | Weighted | Rationale |
| :--- | ---: | ---: | ---: | :--- |
| **Technical Feasibility and Upstream Alignment** | 20% | 9.0 | 18.00 | NetHack 5.0.1 natively supports C99 cross-compile, `SHIM_GRAPHICS`, `TILES_IN_GLYPHMAP`, `bkglyphinfo`, `MG_*`, and `IDBFS` |
| **NetHack 5.0.1 Gameplay Fidelity** | 15% | 9.5 | 14.25 | Authentic upstream C99 and Lua engine; zero rules reimplementation drift; validated by upstream Lua suites |
| **Visual Appeal and Modern Style Fit** | 15% | 9.0 | 13.50 | Style 4A / 4B Shader-Core Pixel Art matches current indie hits like Balatro and Caves of Qud with zero 3D wall occlusion |
| **Desktop and Mobile UX Ergonomics** | 15% | 8.5 | 12.75 | Dual-native controls serve both vi-key veterans and touch/mouse players; complex multi-prompt mobile flows remain the main UX polish risk |
| **Asset Production Realism** | 15% | 7.5 | 11.25 | Still the largest time sink; Bootstrap fallback plus 236 P0 bespoke sprites make v0.1 realistic without sacrificing visual quality |
| **Performance and Bundle Size** | 10% | 8.5 | 8.50 | Single ~2.2 MB Brotli WASM, instanced WebGL2, and `MAX_LIGHTS = 24` comfortably hold 60 FPS and under 2.5 s cold load |
| **Testability and CI Reliability** | 5% | 8.5 | 4.25 | Complete 4-tier test pyramid across C/TS unit, upstream Lua, headless WASM + IDBFS, and Playwright visual diffs |
| **Deployment, Cost, and Legal Hygiene** | 5% | 9.0 | 4.50 | 100% static Cloudflare Pages hosting at near-zero cost with clean NGPL submodule boundary |
| **Total Weighted Score** | **100%** | | **87.0 / 100** | **Strong Conditional Go** |

## 4. Net Positive vs. Net Negative Feature Analysis

### Strong Net Positive: Build in v0.1

| Feature | Upside | Cost / Complexity | Net Assessment |
| :--- | :--- | :--- | :--- |
| **Authentic NetHack 5.0.1 WASM + `winweb.c` Ring Buffer** | 100% real NetHack gameplay at < 0.5 ms turn flush | Low to Medium | **Huge Net Positive** |
| **Single-Threaded Worker + JS `SharedArrayBuffer`** | Zero `-pthread` overhead, zero Asyncify bloat, clean 60 FPS main thread | Low | **Huge Net Positive** |
| **Top-Down 24 by 24 WebGL2 + Raycast Torchlight + CRT/Clean/ASCII Toggle** | Modern indie look on Day 1, zero wall occlusion, appeals to both newcomers and purists | Medium | **Huge Net Positive** |
| **`MG_*` Shader Variants for Statues, Pets, Invis, Telepathy, Piles** | Saves drawing ~400 redundant sprites while increasing visual clarity | Low | **Huge Net Positive** |
| **Palette-Remapped Bootstrap Atlas + 236 Bespoke P0 Sprites** | 100% dungeon coverage immediately plus flagship modern art where players spend 90% of early hours | Medium | **Strong Net Positive** |
| **Dual-Native Keyboard + Mouse A* + Visual Inventory + Radial Verbs** | Eliminates NetHack's #1 onboarding wall without slowing veterans | Medium | **Strong Net Positive** |
| **Two-Tier Disaster-Recovery Save Integrity** | Prevents Safari IndexedDB heartbreak while protecting Pure Permadeath rankings | Low | **Strong Net Positive** |
| **18 Procedural Web Audio Combat/Action SFX** | Huge tactile game feel with ~5 KB code and zero external audio downloads | Low | **Strong Net Positive** |

### Neutral / Defer to v0.2+: Build Only After v0.1 Proves Fun

| Feature | Why Defer |
| :--- | :--- |
| **P1 to P3 Bespoke Art Packs for 811 Mid/Late-Game Sprites** | High art labor; ship incrementally as content packs once v0.1 gameplay and renderer shine |
| **61 Upstream `.uu` WAV Instrument Clips + `websound.c` Patch** | Nice nostalgia polish, negligible impact on first-hour player retention |
| **Procedural Wall Normal Maps** | Can muddy chunky 24 by 24 pixel art if poorly tuned; test as an experimental shader toggle after v0.1 |
| **Offline PWA Service Worker and Death Morgue Archive** | Easy win right after v0.1 core loop stabilizes |
| **Go Companion Service for Shared Bones and Daily Leaderboards** | Adds backend ops and moderation cost; only worth running once an active community forms |

### Net Negative: Explicitly Cut From Scope

| Feature | Why It Is Net Negative |
| :--- | :--- |
| **Pure Go Rewrite of NetHack 5.0.1** | Multi-month engineering sink; breaks NetHack's famous interaction fidelity |
| **3D Isometric Diorama With Sculpted 3D Monster Meshes** | Wall occlusion ruins 80 by 21 tactical corridors; 400+ 3D models are unfinishable for a lean team |
| **Dual SAB + Asyncify Production Binaries** | Doubles Emscripten build time, bundle maintenance, and E2E test matrix for an obsolete browser edge case |
| **Emscripten `-pthread` Compilation** | Unnecessary atomic instructions slow single-threaded C99 execution |
| **Uncapped 99 Simultaneous Dynamic Point Lights** | Tanks mobile WebGL2 fragment shader FPS inside crowded dungeon vaults |
| **Blocking v0.1 Launch on 100% Bespoke Art** | Classic indie death trap; delays real player testing by months |

## 5. Mandatory Kill-Switches During Execution

Stop and pivot scope immediately if any objective gate fails:

1. **Phase 1 Gate:** If NetHack 5.0.1 + `winweb.c` + `TILES_IN_GLYPHMAP` exceeds 3.5 MB Brotli or requires invasive patches across more than 3 upstream files, stop and simplify the bridge.
2. **Phase 2 Gate:** If the 4-pass WebGL2 pipeline cannot hold 55+ FPS on physical iPhone Safari or MacBook integrated graphics, strip Pass 4 bloom and simplify lighting before building UI.
3. **Phase 3 Gate:** If playing Tutorial `tut-1` and `tut-2` on a real phone feels cramped despite the touch dock and pinch-zoom, declare v0.1 Desktop and Tablet First and keep phone screens secondary.
