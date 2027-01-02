# Automated Browser Playthrough Harness

Updated: 2027-01-01 18:05 PST

Run legitimate normal-mode playthroughs directly through the rendered browser UI in headless Chrome with per-turn DOM QA checks, `.nhsav` checkpoint management, and 1280×720 highlight video encoding.

## Prerequisites

- Vite dev server running at `http://localhost:5173/` via `direnv exec . task web:dev`
- Google Chrome or Chromium with `--remote-debugging-port`
- Node 20+, Python 3, and `ffmpeg` for highlight MP4 rendering

## Start a Playthrough Session

1. Launch headless Chrome on CDP port `9299` pointing at the live app:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new \
  --remote-debugging-port=9299 \
  --user-data-dir=/tmp/nh-qa-profile \
  --window-size=1280,820 \
  --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader \
  http://localhost:5173/ &
```

2. Start the persistent CDP runner daemon on port `9310`:

```bash
NH_WORK_DIR=saves/qa-run node scripts/qa/nh_daemon.mjs &
```

3. Drive the real browser UI via [nh_cli.py](file:///Users/wjkoh/nethack-web/scripts/qa/nh_cli.py):

```bash
python3 scripts/qa/nh_cli.py health
python3 scripts/qa/nh_cli.py state
python3 scripts/qa/nh_cli.py explore 40
python3 scripts/qa/nh_cli.py crawl 250 55
python3 scripts/qa/nh_cli.py save dlvl05_checkpoint.nhsav
python3 scripts/qa/nh_cli.py import dlvl05_checkpoint.nhsav
python3 scripts/qa/nh_cli.py violations
```

## Render a Milestone Highlight Video

Re-render any folder of `.nhsav` checkpoints through the current UI into a 1280×720 H.264 MP4:

```bash
node scripts/qa/render_highlights.mjs \
  --checkpoints saves/astrid-ascension-2027-01-01/checkpoints \
  --out saves/astrid-highlights.mp4 \
  --url http://localhost:5173/
```

## Reference: Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `CDP_PORT` | `9299` | Headless Chrome DevTools port |
| `NH_DAEMON_PORT` | `9310` | Local HTTP API port for `nh_daemon.mjs` |
| `NH_DAEMON_URL` | `http://127.0.0.1:9310` | Daemon base URL used by `nh_cli.py` |
| `NH_APP_URL` | `http://localhost:5173/` | Web client URL |
| `NH_WORK_DIR` | `saves/qa-run` | Output root for `frames/` and `checkpoints/` |
| `CHROME_BIN` | macOS Chrome path or `google-chrome` | Browser binary used by `render_highlights.mjs` |

## Operational Guardrails Learned from Ascension

- **Never use `?wizard=1` or debug flags:** All automation dispatches genuine keyboard and DOM clicks against normal-mode NetHack 5.0.1.
- **Open a fresh CDP tab instead of calling `Page.reload`:** Re-initializing the WASM `SharedArrayBuffer` worker inside a reloaded headless tab can stall; `render_highlights.mjs` opens a fresh `/json/new` tab per checkpoint and closes it afterward.
- **Avoid raw digits `1` to `9` in `keys` calls:** NetHack interprets leading digits as `Count:` auto-run prefixes, which can accidentally sprint into lava or lethal mobs.
- **Check `/violations` continuously:** Every turn checks `#world-bubbles`, `#floor-bar`, modal footers, console errors, and raw terminal text leaks automatically.
