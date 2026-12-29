# 05. Testing Plan: Unit, Integration, E2E, and Live QA

Created: Monday, December 28, 2026 · 11:19 PM PST

Goal: Catch C/WASM regressions, broken NetHack rules, missing tiles, WebGL2 shader bugs, and mobile touch failures automatically before any code reaches users.

## 1. Unit Test Plan

Fast, deterministic tests running in under 10 seconds on every local save and pull request.

| Module | Runner | Exact Scope and Assertions |
| :--- | :--- | :--- |
| **`winweb` Binary Codec** | C test harness + Vitest | Fuzz and round-trip all 12 opcodes `0x01..0x0C` including UTF-8 messages, 16-byte `OP_PRINT_GLYPH` packing, `MG_*` flags, negative status deltas, and ring-buffer wraparound |
| **A* Auto-Travel Pathfinding** | Vitest | Verify shortest 8-way path across corridors and rooms, refusal to step on known traps or lava, and immediate halt when a hostile monster enters sight or HP drops |
| **Dual-Input Command Translator** | Vitest | Verify mouse clicks, right-click radial verbs, touch taps, and visual inventory actions emit exact NetHack key sequences including direction suffixes and item slot letters |
| **Inventory and Menu Parser** | Vitest | Verify grouping across all 16 NetHack object classes, BUC status parsing, enchantment extraction, count prompts, and `PICK_ONE` vs `PICK_ANY` return structs |
| **WebGL2 Lighting and Math** | Vitest | Verify 2D raycast visibility polygon accuracy around walls and closed doors, point-light attenuation bounds, and integer camera snap math |
| **Asset and Manifest Validator** | `python3 scripts/audit_upstream.py --check` + `pytest` | Verify all 1,522 tile IDs map to valid atlas UV rects, 24 by 24 dimensions, locked 32-color palette compliance, zero alpha halo pixels, and non-empty audio files |

## 2. Integration Test Plan

Verifies real interaction across the compiled NetHack 5.0.1 C99 + Lua WASM binary, virtual filesystem, and TypeScript engine bridge without mocking NetHack rules.

### Official Upstream NetHack 5.0.1 Lua Regression Suite
Per `upstream/nethack/test/README.md`, NetHack's 9 Lua test suites require a non-DLB build run in wizard mode via the `#wizloadlua` extended command. Run a dedicated CI test target compiling NetHack without `-DDLB`, copying `upstream/nethack/test/*.lua` into the test playground, and executing all 9 suites headless:
* `test_cnf.lua` configuration and option parsing
* `test_des.lua` special Lua level generation
* `test_lev.lua` level topology and connectivity
* `test_obj.lua` object creation, identification, and containers
* `test_sel.lua` selection and inventory filters
* `test_shk.lua` shopkeeper pricing, bills, and theft rules
* `test_src.lua` source invariants
* `testmove.lua` movement, collisions, and doors
* `testwish.lua` wishing engine and artifact uniqueness

### Headless WASM Worker Integration Suite
Runs in Node / Vitest against the real compiled `nethack.wasm` and `nhdat`:
1. **Boot and Role Start:** Boot WASM module, create a Lawful Female Valkyrie, verify Dlvl 1 map renders at least 1 hero `MG_HERO`, 1 pet `MG_PET`, and 1 stair tile within 200 ms.
2. **Gameplay Loop Integrity:** Script 50 turns of movement, door opening, item pickup, potion quaffing, and combat; assert zero Emscripten `SAFE_HEAP` traps, zero Asyncify reentrancy errors, and valid `BL_HP` / `BL_TIME` progression.
3. **IDBFS Save and Reload Round-Trip:** Trigger save `S`, flush virtual FS, destroy worker completely, spawn a fresh worker, restore save, and assert hero coordinates, HP, turn count, and inventory match byte-for-byte.
4. **Bones and Recovery Test:** Simulate hero death on Dlvl 3, verify bones persistence, start a second run, and verify clean reset without leaked global state.
5. **Two-Tier Save Integrity Test:** Verify consume-on-load deletes active save on resume, **Transfer Save** clears local storage cleanly, and importing an already-deceased backup marks the run as **Restored** while preserving private playability.

## 3. End-to-End Test Plan

Automated real-browser tests via Playwright running across Desktop Chromium, Desktop WebKit, Desktop Firefox, iPhone 15 Pro touch emulation, and Pixel 8 Android touch emulation.

| E2E Scenario | Browsers / Viewports | Pass Criteria |
| :--- | :--- | :--- |
| **Zero-Error WebGL2 Boot** | All 5 targets | Canvas initializes WebGL2, compiles all 4 shader passes with 0 console errors, 0 page errors, and 0 WebGL warnings |
| **Keyboard-Only Tutorial Run** | Desktop Chromium + Firefox | Complete key interactions in `tut-1` using `hjkl`, `o`, `,`, `i`, `q`, and `>` without touching the mouse |
| **Mouse-Only Playthrough** | Desktop Chromium + WebKit | Click-to-walk, click-to-open-door, hover tooltip inspection, right-click radial action, and inventory drawer equip |
| **Mobile Touch Playthrough** | iPhone + Android viewports | Portrait layout has zero overlapping controls, tap-to-walk works, long-press opens radial menu, pinch-zoom scales cleanly, bottom dock opens inventory |
| **Visual Mode Switching** | Desktop Chromium | Toggle Shader-Core CRT mode, Clean Pixel mode, and Neo-ASCII mode live mid-turn; assert valid non-blank render after each switch |
| **Golden Screenshot Visual Diff** | Desktop Chromium with deterministic RNG seed | Compare rendered Dlvl 1 room against baseline PNGs in CRT and Clean modes with pixel diff under 0.5% |
| **Reload and Save Persistence** | Desktop Chromium + WebKit | Walk 5 turns, save game, call `page.reload()`, resume saved character, and verify identical turn count and coordinates |
| **Offline PWA Launch** | Desktop Chromium offline mode | Load once, switch browser context offline, reload page, and start a brand-new playable run |

## 4. Live Test, Performance, and Soak QA Plan

Mandatory release checklist executed against staging and preview URLs on real hardware before tagging any public release.

### Real-Device Hardware Matrix
* **macOS Desktop:** Safari, Chrome, and Firefox on Apple Silicon Retina display checking HiDPI integer scaling, keyboard repeat rate, and Web Audio unlock.
* **iOS Mobile:** Physical iPhone Safari verifying touch latency, safe-area inset margins around Dynamic Island and home bar, audio mute switch respect, and background-tab save survival.
* **Android Mobile:** Physical Android Chrome verifying WebGL2 shader precision `highp`/`mediump`, pinch-zoom smoothness, and soft keyboard dismissal.

### Performance and Stability Gates
* **Cold Load Budget:** First playable frame under 2.5 seconds on 10 Mbps cable throttling; Brotli `.wasm` under 2.5 MB; compressed atlas bundle under 6 MB.
* **Frame Budget:** 99th-percentile frame time under 8 ms at 60 Hz across all 4 WebGL2 passes with 12 active point lights and particles running.
* **5,000-Turn Memory Soak Test:** Run an automated bot for 5,000 turns across multiple dungeon branches in a real Chrome tab; assert WASM heap stays under 64 MB, JS heap shows zero monotonic leak after GC, and GPU texture count stays constant.
* **WebGL Context Loss Recovery:** Trigger `WEBGL_lose_context` programmatically mid-run, restore context 1 second later, and verify seamless rendering with zero lost turns.
* **Cross-Origin Isolation Verification:** Verify live staging serves `COOP` and `COEP` headers enabling `SharedArrayBuffer`, and verify an isolated iframe without those headers displays a clear diagnostic banner instead of crashing silently.
