#!/usr/bin/env node
/**
 * Render a 1280x720 H.264 MP4 highlight reel directly from a directory of
 * milestone .nhsav checkpoints using the live NetHack Web UI in headless Chrome.
 *
 * Uses a fresh CDP tab per checkpoint so WASM SharedArrayBuffer workers never
 * stall on Page.reload. Requires Google Chrome/Chromium and ffmpeg on PATH.
 *
 * Example:
 *   node scripts/qa/render_highlights.mjs \
 *     --checkpoints saves/astrid-ascension-2027-01-01/checkpoints \
 *     --out saves/highlights.mp4 \
 *     --url http://localhost:5173/
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";

function parseArgs(argv) {
  const out = {
    checkpoints: "",
    out: "highlights.mp4",
    url: process.env.NH_APP_URL || "http://localhost:5173/",
    chrome:
      process.env.CHROME_BIN ||
      (process.platform === "darwin"
        ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
        : "google-chrome"),
    port: Number(process.env.CDP_PORT || 9296),
    width: 1280,
    height: 720,
    holdSec: 2.2,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === "--checkpoints" && v) { out.checkpoints = v; i++; }
    else if (k === "--out" && v) { out.out = v; i++; }
    else if (k === "--url" && v) { out.url = v; i++; }
    else if (k === "--chrome" && v) { out.chrome = v; i++; }
    else if (k === "--port" && v) { out.port = Number(v); i++; }
    else if (k === "--width" && v) { out.width = Number(v); i++; }
    else if (k === "--height" && v) { out.height = Number(v); i++; }
    else if (k === "--hold" && v) { out.holdSec = Number(v); i++; }
  }
  if (!out.checkpoints) {
    console.error("Missing required --checkpoints <dir> argument.");
    process.exit(2);
  }
  return out;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connectWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let nextId = 1;
    const pend = new Map();
    const timer = setTimeout(() => reject(new Error("CDP connect timeout")), 10000);
    ws.onopen = () => {
      clearTimeout(timer);
      resolve({
        send(method, params = {}, timeoutMs = 15000) {
          return new Promise((res, rej) => {
            const id = nextId++;
            const t = setTimeout(() => {
              pend.delete(id);
              rej(new Error(`CDP timeout: ${method}`));
            }, timeoutMs);
            pend.set(id, {
              res: (v) => { clearTimeout(t); res(v); },
              rej: (e) => { clearTimeout(t); rej(e); },
            });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try { ws.close(); } catch {}
        },
      });
    };
    ws.onerror = (e) => { clearTimeout(timer); reject(e); };
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id && pend.has(m.id)) {
        const { res, rej } = pend.get(m.id);
        pend.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      }
    };
  });
}

async function waitChrome(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`Chrome CDP did not start on port ${port}`);
}

async function main() {
  const cfg = parseArgs(process.argv);
  const ckptDir = path.resolve(cfg.checkpoints);
  const files = fs
    .readdirSync(ckptDir)
    .filter((f) => f.endsWith(".nhsav"))
    .sort()
    .map((f) => path.join(ckptDir, f));

  if (files.length === 0) {
    console.error(`No .nhsav files found in ${ckptDir}`);
    process.exit(1);
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "nh-highlights-"));
  const profileDir = path.join(tmpRoot, "profile");
  const frameDir = path.join(tmpRoot, "frames");
  fs.mkdirSync(profileDir, { recursive: true });
  fs.mkdirSync(frameDir, { recursive: true });

  const chrome = spawn(
    cfg.chrome,
    [
      "--headless=new",
      `--remote-debugging-port=${cfg.port}`,
      `--user-data-dir=${profileDir}`,
      `--window-size=${cfg.width},${cfg.height}`,
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-gpu-sandbox",
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  const concatEntries = [];
  try {
    await waitChrome(cfg.port);

    for (let idx = 0; idx < files.length; idx++) {
      const savPath = files[idx];
      const base = path.basename(savPath, ".nhsav");
      const tabRes = await fetch(
        `http://127.0.0.1:${cfg.port}/json/new?${encodeURIComponent(cfg.url)}`,
        { method: "PUT" }
      );
      const tab = await tabRes.json();
      const cdp = await connectWs(tab.webSocketDebuggerUrl);
      try {
        await cdp.send("Page.enable");
        await cdp.send("DOM.enable");
        await cdp.send("Runtime.enable");
        await cdp.send("Emulation.setDeviceMetricsOverride", {
          width: cfg.width,
          height: cfg.height,
          deviceScaleFactor: 1,
          mobile: false,
        });

        // Wait for .nhsav file input on Start Modal
        for (let t = 0; t < 60; t++) {
          const check = await cdp.send("Runtime.evaluate", {
            expression: `Boolean(document.querySelector('#modal-card input[type="file"]'))`,
            returnByValue: true,
          });
          if (check.result?.value) break;
          await sleep(150);
        }

        const doc = await cdp.send("DOM.getDocument", { depth: -1 });
        const input = await cdp.send("DOM.querySelector", {
          nodeId: doc.root.nodeId,
          selector: '#modal-card input[type="file"]',
        });
        await cdp.send("DOM.setFileInputFiles", {
          nodeId: input.nodeId,
          files: [savPath],
        });

        // Wait until modal clears and turn counter renders
        for (let t = 0; t < 80; t++) {
          const st = await cdp.send("Runtime.evaluate", {
            expression: `({
              hidden: document.getElementById("modal-backdrop")?.classList.contains("hidden"),
              turn: Number(document.getElementById("time-val")?.textContent || 0),
              dlvl: document.getElementById("dlvl-badge")?.textContent || ""
            })`,
            returnByValue: true,
          });
          const v = st.result?.value;
          if (v && v.hidden && v.turn > 0) break;
          await sleep(150);
        }
        await sleep(350);

        const png = await cdp.send("Page.captureScreenshot", { format: "png" });
        const frameFile = path.join(frameDir, `${String(idx + 1).padStart(4, "0")}_${base}.png`);
        fs.writeFileSync(frameFile, Buffer.from(png.data, "base64"));
        concatEntries.push(`file '${frameFile}'\nduration ${cfg.holdSec}`);
        process.stdout.write(`[${idx + 1}/${files.length}] Captured ${base}\n`);
      } finally {
        cdp.close();
        await fetch(`http://127.0.0.1:${cfg.port}/json/close/${tab.id}`).catch(() => {});
      }
    }

    if (concatEntries.length > 0) {
      const lastLine = concatEntries[concatEntries.length - 1].split("\n")[0];
      concatEntries.push(lastLine);
    }
    const concatPath = path.join(frameDir, "concat.txt");
    fs.writeFileSync(concatPath, concatEntries.join("\n") + "\n");

    const outPath = path.resolve(cfg.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", concatPath,
        "-vf", `scale=${cfg.width}:${cfg.height}:force_original_aspect_ratio=decrease,pad=${cfg.width}:${cfg.height}:(ow-iw)/2:(oh-ih)/2:color=0x06080f,fps=30`,
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        outPath,
      ],
      { stdio: "inherit" }
    );
    process.stdout.write(`Rendered highlight video: ${outPath}\n`);
  } finally {
    try { chrome.kill("SIGTERM"); } catch {}
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
