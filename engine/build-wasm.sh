#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UPSTREAM_DIR="$REPO_ROOT/upstream/nethack"
BUILD_DIR="$REPO_ROOT/engine/build/nhsrc"
OUT_DIR="$REPO_ROOT/engine/out"
JOBS="${JOBS:-$(sysctl -n hw.ncpu 2>/dev/null || nproc 2>/dev/null || echo 4)}"

echo "==> Preparing out-of-tree NetHack 5.0.1 build workspace in engine/build/nhsrc"
mkdir -p "$BUILD_DIR" "$OUT_DIR"

# Sync pristine upstream tree into build dir (excluding .git and build artifacts)
command rsync -a --delete \
  --exclude='.git' \
  --exclude='targets' \
  --exclude='src/*.o' \
  --exclude='util/*.o' \
  --exclude='src/tile.c' \
  --exclude='Makefile' \
  --exclude='src/Makefile' \
  --exclude='util/Makefile' \
  --exclude='dat/Makefile' \
  --exclude='doc/Makefile' \
  "$UPSTREAM_DIR/" "$BUILD_DIR/"

# Inject our fast ring-buffer winweb bridge in place of upstream winshim.c
command cp "$REPO_ROOT/engine/win/web/winweb.h" "$BUILD_DIR/win/shim/winweb.h"
command cp "$REPO_ROOT/engine/win/web/winweb.c" "$BUILD_DIR/win/shim/winshim.c"

# Pick host hints file
UNAME_S="$(uname -s)"
if [[ "$UNAME_S" == "Darwin" ]]; then
  HINT_FILE="hints/macOS.501"
else
  HINT_FILE="hints/linux.501"
fi

# Customize the WASM cross-compile block inside the build-dir copy of cross-pre2.501:
# 1. Enable -DTILES_IN_GLYPHMAP and link $(TARGETPFX)tile.o so glyph->tileidx works
# 2. Remove Asyncify instrumentation (we use zero-overhead SAB + Atomics.wait in Worker)
# 3. Export clean ES6 modular worker factory + IDBFS + FS + UTF8 helpers
python3 - "$BUILD_DIR/sys/unix/hints/include/cross-pre2.501" <<'PY'
import pathlib, sys

p = pathlib.Path(sys.argv[1])
txt = p.read_text()

# 1. Remove ASYNCIFY lines from EMCC_LFLAGS
txt = txt.replace(
    'EMCC_LFLAGS += -s ASYNCIFY -s ASYNCIFY_IMPORTS=\'["local_callback"]\'',
    'EMCC_LFLAGS += -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=33554432 -s MAXIMUM_MEMORY=134217728 -s ENVIRONMENT=web,worker,node'
)

# 2. Keep -I../win/shim and enable -DTILES_IN_GLYPHMAP
txt = txt.replace(
    'WASM_CFLAGS += -I../include -I../nhlua/lua/src',
    'WASM_CFLAGS += -I../include -I../nhlua/lua/src -I../win/shim -DTILES_IN_GLYPHMAP'
)

# 3. Do not treat upstream warnings as hard errors under emcc 6 / clang 23
txt = txt.replace('EMCC_CFLAGS += -Werror', '# EMCC_CFLAGS += -Werror')

# 4. Add $(TARGETPFX)tile.o to SYSOBJ so glyphmap[] is linked
txt = txt.replace(
    '$(TARGETPFX)winshim.o',
    '$(TARGETPFX)winshim.o $(TARGETPFX)tile.o'
)

# 5. Export HEAPU8 and callMain for zero-copy ring buffer reads and explicit Worker boot
txt = txt.replace(
    '"setValue", "ENV", "FS", "IDBFS"]',
    '"setValue", "ENV", "FS", "IDBFS", "HEAPU8", "callMain"]'
)

p.write_text(txt)

# 6. Configure out-of-tree sysconf cleanly: allow debug/wizard mode for E2E QA (?wizard=1)
# and omit MAXPLAYERS=10 so NetHack never prints "MAXPLAYERS are set in sysconf file."
root_dir = p.parents[4]
for rel in ("sys/libnh/sysconf", "sys/unix/sysconf"):
    sc = root_dir / rel
    if sc.exists():
        st = sc.read_text()
        st = st.replace("WIZARDS=root games", "WIZARDS=*")
        st = st.replace("MAXPLAYERS=10", "#MAXPLAYERS=10")
        sc.write_text(st)
wasm_data = root_dir / "targets/wasm/wasm-data"
if wasm_data.is_dir():
    (wasm_data / "sysconf").write_text((root_dir / "sys/libnh/sysconf").read_text())
PY

echo "==> Running NetHack setup.sh with $HINT_FILE"
(
  cd "$BUILD_DIR/sys/unix"
  sh setup.sh "$HINT_FILE"
)

echo "==> Stage A: Generating host tile.c via util/tilemap"
(
  cd "$BUILD_DIR"
  make -C src ../include/date.h ../include/pm.h ../include/onames.h
  make -C util ../src/tile.c
  test -f src/tile.c
  echo "    Generated src/tile.c ($(wc -l < src/tile.c | tr -d ' ') lines)"
)

echo "==> Stage B: Cross-compiling NetHack 5.0.1 C99 + Lua + tile.c + winweb to WebAssembly (-j$JOBS)"
(
  cd "$BUILD_DIR"
  make -j"$JOBS" CROSS_TO_WASM=1
)

echo "==> Collecting artifacts into engine/out/"
command cp "$BUILD_DIR/targets/wasm/nethack.js" "$OUT_DIR/nethack.js"
command cp "$BUILD_DIR/targets/wasm/nethack.wasm" "$OUT_DIR/nethack.wasm"
if [[ -f "$BUILD_DIR/targets/wasm/nethack.data" ]]; then
  command cp "$BUILD_DIR/targets/wasm/nethack.data" "$OUT_DIR/nethack.data"
fi

echo "==> Build artifact sizes:"
ls -lh "$OUT_DIR"/nethack.*
node - "$OUT_DIR" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const out = process.argv[2];
for (const name of ["nethack.wasm", "nethack.js", "nethack.data"]) {
  const f = path.join(out, name);
  if (fs.existsSync(f)) {
    const raw = fs.readFileSync(f);
    const gz = zlib.gzipSync(raw, { level: 9 });
    const br = zlib.brotliCompressSync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
    });
    console.log(
      `  ${name.padEnd(14)}: raw=${(raw.length / 1048576).toFixed(2)} MB, gzip9=${(gz.length / 1048576).toFixed(2)} MB, brotli11=${(br.length / 1048576).toFixed(2)} MB`
    );
  }
}
NODE
