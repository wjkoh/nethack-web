# 01. Porting Plan: NetHack 5.0.1 C99 and Lua to WebAssembly

Created: Monday, December 28, 2026 · 11:19 PM PST

Pinned Upstream: `upstream/nethack` at tag `NetHack-5.0.1_Release` commit `08eef34d844507c0da7366bb3d06edfd60bedc28`

## 1. Porting Principle: Zero Tracked Edits Inside Upstream

Keep `upstream/nethack` pristine so future upgrades to NetHack 5.0.2 or 5.1.0 remain a single submodule bump. All custom build rules, C bridge code, and minimal source patches live under `engine/`:

* `engine/Makefile` out-of-tree wrapper driving host and Emscripten builds inside `engine/build/`
* `engine/patches/` minimal unified diffs applied only to `engine/build/src-tree/` if strictly required
* `engine/win/web/winweb.c` and `engine/win/web/winweb.h` custom graphical window port replacing `win/shim/winshim.c`
* `engine/sound/web/websound.c` Web Audio SoundLib driver implementing `doc/sound.txt`
* `engine/sys/web/webmain.c` `IDBFS` mount, `nhmain` bootstrap, save flush hooks, and export/import helpers

## 2. Two-Stage Cross-Compile Pipeline

NetHack 5.0.1 decouples host utilities from target compilation. Every build executes two deterministic stages inside the Nix `direnv` shell:

### Stage A: Host Native Tools via `clang`
1. Compile `util/makedefs` with `-DCROSSCOMPILE` from `util/makedefs.c`, `src/mdlib.c`, `src/monst.c`, `src/objects.c`, `src/date.c`, and `src/alloc.c`.
2. Execute `makedefs -d`, `makedefs -r`, `makedefs -h`, `makedefs -s` to generate portable text data files: `data`, `rumors`, `oracles`, `bogusmon`, `engrave`, `epitaph`.
3. Compile `util/tilemap` natively from `win/share/tilemap.c` and generate `src/tile.c` mapping every NetHack glyph index `0..MAXGLYPH-1` to canonical tile indices `0..1514`.
4. Compile `util/dlb` natively from `src/dlb.c`, `util/dlb_main.c`, `src/alloc.c`, `util/panic.c`, and pack all 131 `dat/*.lua` scripts plus generated data files into a single `nhdat` archive.
5. Verify host outputs deterministically before starting Stage B.

### Stage B: Target WASM Compilation via `emcc`
1. Compile bundled Lua 5.4 in `nhlua/lua/src/*.c` into static target archive `target-lua.a` with `-O3 -DCROSSCOMPILE -DCROSSCOMPILE_TARGET -DCROSS_TO_WASM`.
2. Compile all 134 core C99 files in `src/*.c`, generated `src/tile.c`, `sys/share/posixregex.c`, `sys/share/ioctl.c`, `sys/share/unixtty.c`, `sys/unix/unixunix.c`, `sys/unix/unixres.c`, `engine/sys/web/webmain.c`, `engine/win/web/winweb.c`, and `engine/sound/web/websound.c`.
3. Required compile flags:
   * `-DTILES_IN_GLYPHMAP` enables full glyph-to-tile table lookups inside the engine
   * `-DSHIM_GRAPHICS -DNOTTYGRAPHICS -DNOSHELL -DNOMAIL -DNO_SIGNAL -DDLB`
   * `-DSYSCF -DSYSCF_FILE=\"/nethack/sysconf\" -DNHUUID -DSTATUS_HILITES`
   * `-DHACKDIR=\"/nethack\" -DDEFAULT_WINDOW_SYS=\"shim\"`
   * Link `engine/win/web/winweb.c` exposing `struct window_procs shim_procs` with `WC_TILED_MAP | WC_MOUSE_SUPPORT | WC_COLOR | WC_HILITE_PET` in place of `upstream/nethack/win/shim/winshim.c`, requiring zero patches to `src/windows.c`.
   * Apply a minimal 6-line `engine/patches/01-websound.patch` registering `websound_procs` in `src/sounds.c` only when SoundLib integration starts in Phase 4.
4. Link one canonical single-threaded WASM module:
   * `-s WASM=1 -s MODULARIZE=1 -s EXPORT_ES6=1 -s ENVIRONMENT=worker -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=33554432 -s MAXIMUM_MEMORY=134217728 -lidbfs.js --preload-file engine/build/wasm-data@/nethack`
   * Do not enable `-pthread` or `-s PTHREAD_POOL_SIZE`. A standard single-threaded Web Worker synchronizes with the main thread via a plain JS `SharedArrayBuffer` passed over `postMessage` and `Atomics.wait` inside a tiny `EM_JS` input hook.
   * Drop dual-binary Asyncify maintenance from default CI and production deploys; every modern desktop and mobile browser supports `SharedArrayBuffer` under Cloudflare Pages `COOP` and `COEP` headers. Detect `self.crossOriginIsolated === false` cleanly and show an explicit warning if embedded in a non-isolated iframe.

## 3. High-Throughput `winweb.c` Binary Protocol

Upstream `win/shim/winshim.c` invokes `Asyncify.handleSleep` on every `print_glyph` call. Our `winweb.c` eliminates that bottleneck by buffering all non-blocking render operations into a flat 256 KB binary command ring buffer inside WASM linear memory and flushing once per turn before blocking for input.

| Opcode | Name | Binary Payload | Trigger |
| :--- | :--- | :--- | :--- |
| `0x01` | `OP_CLEAR_WIN` | `winid:u16` | `clear_nhwindow` |
| `0x02` | `OP_PRINT_GLYPH` | 16-byte 4-byte-aligned struct: `x:u8, y:u8, color:u8, winid:u8, fgTile:u16, bgTile:u16, ttyChar:u16, pad:u16, mgFlags:u32` | `print_glyph` |
| `0x03` | `OP_CURS` | `winid:u16, x:u8, y:u8` | `curs` |
| `0x04` | `OP_PUTSTR` | `winid:u16, attr:u8, len:u16, utf8[len]` | `putstr`, `raw_print` |
| `0x05` | `OP_STATUS_FIELD` | `fldIdx:u16, chg:i16, pct:i16, color:u8, len:u16, utf8[len]` | `status_update` |
| `0x06` | `OP_STATUS_COND` | `condMask:u32` | `status_update(BL_CONDITION)` |
| `0x07` | `OP_MENU_START` | `winid:u16, mbehavior:u32` | `start_menu` |
| `0x08` | `OP_MENU_ITEM` | `winid:u16, tileId:u16, id:u32, accel:u8, groupAcc:u8, attr:u8, clr:u8, flags:u16, len:u16, utf8[len]` | `add_menu` |
| `0x09` | `OP_MENU_END` | `winid:u16, len:u16, promptUtf8[len]` | `end_menu` |
| `0x0A` | `OP_SOUND` | `channel:u8, id:u16, vol:u8, len:u16, payloadUtf8[len]` | `websound.c` |
| `0x0B` | `OP_DELAY` | `ms:u16` | `delay_output` |
| `0x0C` | `OP_SYNC_IDBFS` | `reason:u8` | Level save, checkpoint, quit |

### Blocking Calls Requiring Worker Input Wait
Only 6 routines flush the command buffer and pause the worker until the main thread responds:
1. `web_nhgetch()` returns single keycode `i32`
2. `web_nh_poskey(x, y, mod)` returns keycode or `0` with tile `(x, y)` and `CLICK_1` / `CLICK_2`
3. `web_yn_function(query, choices, def)` returns selected `char` and optional `yn_number`
4. `web_getlin(query, buf)` writes UTF-8 response or `\033` cancel
5. `web_select_menu(winid, how, selected)` returns count and `(identifier, count)` array
6. `web_display_nhwindow(winid, blocking=TRUE)` waits for dismissal on blocking text or `--More--` prompts

## 4. Virtual Filesystem, Saves, Bones, and Recovery

* **Mount Layout:** Static read-only `nhdat` and `sysconf` live at `/nethack/`. Mutable runtime state mounts `IDBFS` at `/nethack/var/` containing `save/`, `bones/`, `record`, `logfile`, `xlogfile`, and `defaults.nh`.
* **Boot Sync:** Before calling `nhmain()`, call `FS.syncfs(true, ...)` to hydrate IndexedDB into MEMFS.
* **Flush Discipline:** Trigger `FS.syncfs(false, ...)` automatically on every level change checkpoint, manual save `S`, clean death/ascension, and `visibilitychange` when the browser tab backgrounds.
* **Crash Recovery:** Compile `util/recover` or invoke in-process recovery if stale `0*` level files exist after an abrupt tab close.
* **Two-Tier Save Integrity and Disaster Recovery:**
  1. **Consume-on-Load Permadeath:** Standard save `S` writes `/nethack/var/save/*` and syncs `IDBFS`; resuming consumes and deletes the active save file immediately so browser reloads cannot rewind turns.
  2. **Clean Device Transfer:** **Export and Close** downloads a `.nhsav` bundle containing the save file plus signed run metadata (`runId`, `engineVersion`, `turnCount`) and deletes the local IndexedDB copy in one atomic step for legitimate MacBook-to-iPhone migration.
  3. **Emergency Backup With Honest Tagging:** Players can export an emergency `.nhsav` backup at any time. Local run history tracks every `runId` death and highest turn reached. Restoring a backup after death or past turns remains allowed privately, while tagging the morgue, local Top Ten, and any future leaderboard as **Restored** rather than **Pure Permadeath**.

## 5. Porting Risk Register and Mitigations

| Risk | Likelihood | Mitigation |
| :--- | :--- | :--- |
| **Browser cross-origin isolation missing** | Low | Serve strict `COOP` and `COEP` headers in Vite dev and Cloudflare Pages production; detect `self.crossOriginIsolated === false` on boot with clear diagnostic messaging |
| **Unaligned struct access in C99** | Low | Run Emscripten debug build with `-s SAFE_HEAP=1 -s ASSERTIONS=2 -s STACK_OVERFLOW_CHECK=2` in CI |
| **Save corruption on mobile tab kill** | Medium | Emit atomic checkpoint sync on every dungeon stair transition and manual save; verify checksum before overwriting IndexedDB backup slot |
| **Upstream `tile.c` drift on 5.0.2+ bump** | Low | Re-run `scripts/audit_upstream.py --check` in CI whenever `upstream/nethack` pointer changes |
