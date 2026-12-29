# NetHack 5.0.1 Codebase Audit

Created: Monday, December 28, 2026 · 11:12 PM PST

Pinned Upstream Tag: `NetHack-5.0.1_Release` at commit `08eef34d844507c0da7366bb3d06edfd60bedc28`

This document records our line-by-line review of the official NetHack 5.0.1 repository inside `upstream/nethack` and identifies exact integration points, bottlenecks, and required adaptations for a modern WebGL2 browser release.

## 1. Codebase Scale and Directory Map

NetHack 5.0.1 modernized the entire engine to C99, removed host-coupled `yacc`/`lex` level compilers in favor of runtime Lua scripts, and introduced native cross-compilation support.

| Directory | Files | Code / Data Lines | Role in Web Build |
| :--- | ---: | ---: | :--- |
| `src/` | 134 | 253,147 | Core simulation, dungeon generation, AI, combat, glyphs, Lua bindings, save/restore |
| `include/` | 97 | 32,367 | Master headers including `monsters.h`, `objects.h`, `artilist.h`, `display.h`, `botl.h`, `wintype.h` |
| `nhlua/` | 79 | 32,204 | Bundled Lua 5.4 runtime compiled into static target library `lua.a` |
| `dat/` | 154 | 18,520 | 131 Lua level, quest, and dungeon scripts plus rumors, oracles, and `nhdat` inputs |
| `util/` | 14 | 9,431 | Host-side build tools: `makedefs`, `dlb`, `recover`, `sfctool` |
| `win/` | 195 | 94,198 | Window ports including `win/shim/winshim.c` and shared tile sources in `win/share/` |
| `sys/` | 372 | 56,127 | Platform layers including `sys/libnh/libnhmain.c` and `sys/unix/hints/include/cross-pre2.501` |
| `sound/` | 73 | 869 | 61 uuencoded WAV assets in `sound/wav/` and 5-channel SoundLib drivers |
| `test/` | 11 | 2,200 | 9 Lua regression suites verifying dungeon generation, wishes, shops, objects, and movement |

## 2. Official Upstream WASM Support

Inspection of `Cross-compiling` section B6, `sys/libnh/README.md`, and `sys/unix/hints/include/cross-pre2.501` lines 304 to 426 reveals that NetHack 5.0.1 already includes an Emscripten cross-compile target via `make CROSS_TO_WASM=1`.

* **Build Pipeline:** Compiles `util/makedefs` and `util/dlb` natively on the host first, generates portable data files and `nhdat`, then cross-compiles `src/*.c`, `nhlua/lua/src/*.c`, `sys/libnh/libnhmain.c`, and `win/shim/winshim.c` with `emcc`.
* **Emscripten Output Flags:** Produces an ES6 modular build via `-s MODULARIZE -s EXPORT_ES6=1 -s WASM=1 -lidbfs.js` and embeds `nhdat` plus runtime data files with `--embed-file $(WASM_DATA_DIR)@/`.
* **Async Suspension:** Uses `-s ASYNCIFY -s ASYNCIFY_IMPORTS='["local_callback"]'` so NetHack's synchronous C event loop can pause when waiting for browser input.

## 3. Six Critical Gaps We Found in Upstream `winshim.c` and `cross-pre2.501`

Although `CROSS_TO_WASM=1` compiles upstream NetHack to JavaScript, reading `win/shim/winshim.c` and `sys/unix/hints/include/cross-pre2.501` line by line exposed six gaps that block a crisp 60 FPS graphical game.

### Gap 1: Asyncify Overhead on Every Single Map Tile
In `win/shim/winshim.c` lines 259 to 322, every single window call routes through `local_callback`, which invokes `Asyncify.handleSleep`. Loading a single 80 by 21 dungeon level triggers up to 1,680 `shim_print_glyph` calls, unwinding and rewinding the entire WASM stack 1,680 times per turn.
* **Fix:** Build our custom web window port `engine/win/web/winweb.c`. Route all output calls including `print_glyph`, `curs`, `putstr`, `status_update`, `add_menu`, and `clear_nhwindow` synchronously into a flat binary command buffer in WASM linear memory. Trigger suspension only on the 6 genuinely blocking input calls: `nhgetch`, `nh_poskey`, `win_yn_function`, `getlin`, `select_menu`, and blocking `display_nhwindow`.

### Gap 2: Missing `TILES_IN_GLYPHMAP` and `tile.o` in WASM Target
In `sys/unix/hints/include/cross-pre2.501` lines 360 to 426, `CROSS_TO_WASM` omits `-DTILES_IN_GLYPHMAP` and never compiles `util/tilemap` or links `src/tile.c`. As a result, `glyphmap[glyph].tile` is unavailable in the default WASM build.
* **Fix:** Compile host `util/tilemap`, generate `src/tile.c`, pass `-DTILES_IN_GLYPHMAP`, and link `tile.o` in our WASM build recipe so every `print_glyph` and `add_menu` call resolves directly to canonical tile IDs 0 through 1,514.

### Gap 3: `WC_ASCII_MAP` Instead of `WC_TILED_MAP`
In `win/shim/winshim.c` line 213, `shim_procs` advertises `WC_ASCII_MAP | WC_MOUSE_SUPPORT` without tile capability flags.
* **Fix:** Enable full tile-map flags in `winweb.c` while continuing to forward `ttychar` and `color` from `glyph_info` so players can toggle between Shader-Core Pixel mode and crisp Caves-of-Qud ASCII mode at any time.

### Gap 4: Rich `glyph_info` and `bkglyphinfo` Struct Packing
In `doc/window.txt` lines 215 to 235 and `win/shim/winshim.c` line 154, NetHack 5.0.1 passes both `const glyph_info *glyphinfo` and `const glyph_info *bkglyphinfo` on every `print_glyph` call. Upstream `winshim.c` passes raw WASM pointers to JavaScript.
* **Fix:** Pack foreground `glyph`, foreground `tile_id`, `color`, `ttychar`, `glyphflags` including `MG_HERO`, `MG_PET`, `MG_STATUE`, `MG_CORPSE`, `MG_INVIS`, `MG_DETECT`, `MG_RIDDEN`, and `MG_OBJPILE`, plus background `tile_id` into a single 16-byte fixed struct inside our binary frame buffer. JavaScript reads the entire frame with one `Uint32Array` view over WASM memory.

### Gap 5: SoundLib Not Wired in WASM Target
NetHack 5.0.1 provides a 5-channel SoundLib interface documented in `doc/sound.txt` covering `SOUND_TRIGGER_USERSOUNDS`, `SOUND_TRIGGER_HEROMUSIC`, `SOUND_TRIGGER_ACHIEVEMENTS`, `SOUND_TRIGGER_SOUNDEFFECTS`, and `SOUND_TRIGGER_AMBIENCE`, alongside 61 WAV assets in `sound/wav/`.
* **Fix:** Implement `engine/sound/web/websound.c` to push sound events into the same binary command buffer so the browser Web Audio engine plays both decoded NetHack instrument clips and synthesized combat SFX cleanly.

### Gap 6: Save, Bones, and Recovery Persistence in IDBFS
Upstream links `-lidbfs.js`, yet `sys/libnh/libnhmain.c` does not automatically mount `/nethack/save` or flush IndexedDB writes on level changes, saves, or crashes.
* **Fix:** Mount `/nethack/var` on `IDBFS` at boot before invoking `nhmain`, sync asynchronously after every level save, checkpoint, and clean exit, and provide one-click `.sav` file export and import for cross-device backups.

## 4. Exact Engine Data Structures Verified From Source

* **Map Dimensions:** `COLNO = 80` with drawable columns 1 through 79, and `ROWNO = 21` with rows 0 through 20.
* **Monster Definitions:** 392 species across 58 classes in `include/monsters.h`, mapped to 789 tile slots in `win/share/monsters.txt` and 432 unique pixel bitmaps.
* **Object Definitions:** 427 base object definitions in `include/objects.h` plus 34 named artifacts in `include/artilist.h`, mapped to 483 tile slots in `win/share/objects.txt` and 399 unique pixel bitmaps.
* **Terrain, Traps, and FX:** 243 tile slots in `win/share/other.txt` deduplicated to 209 unique bitmaps, including 5 distinct wall biome sets for Main Dungeon, Gnomish Mines, Sokoban, Fort Ludios, and Gehennom.
* **Decals:** 7 overlay sprites in `win/share/decals.txt` including pet heart, multi-item pile badge, and 4 highlight frames.
* **Status Fields and Conditions:** 27 structured status fields from `BL_TITLE` to `BL_VERS` and 30 status condition bitmask flags from `BL_MASK_BAREH` to `BL_MASK_HOLDING` in `include/botl.h`.
* **Built-In Dungeon Branches:** 53 dungeon and special level definitions in `dat/dungeon.lua`, including the built-in Tutorial levels `tut-1` and `tut-2`.
