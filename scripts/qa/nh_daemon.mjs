// Persistent CDP Runner Daemon for NetHack 5.0.1 WebGL2 Pure-Normal-Mode Playthrough
// Keeps ONE live WebSocket to Chrome (port 9299), exposes fast HTTP API on 127.0.0.1:9310,
// runs per-turn DOM/overlap/raw-leak UI QA checks, and drives real web UI actions at 25-40 turns/sec.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CDP_PORT = Number(process.env.CDP_PORT || 9299);
const API_PORT = Number(process.env.NH_DAEMON_PORT || 9310);
const APP_URL = process.env.NH_APP_URL || "http://localhost:5173/";
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const WORK_DIR = path.resolve(process.env.NH_WORK_DIR || path.join(REPO_ROOT, "saves", "qa-run"));
const FRAMES_DIR = path.join(WORK_DIR, "frames");
const CHECKPOINTS_DIR = path.join(WORK_DIR, "checkpoints");
fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(CHECKPOINTS_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let cdp = null;
let pageErrors = [];
let allViolations = [];
let opLock = Promise.resolve();

function withLock(fn) {
  const next = opLock.then(fn, fn);
  opLock = next.catch(() => {});
  return next;
}

async function getTabs() {
  const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
  return await res.json();
}

function connectWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let nextId = 1;
    const pend = new Map();
    const timer = setTimeout(() => reject(new Error("CDP WS connect timeout")), 8000);
    ws.onopen = () => {
      clearTimeout(timer);
      resolve({
        ws,
        alive: true,
        send(method, params = {}, timeoutMs = 12000) {
          return new Promise((res, rej) => {
            if (ws.readyState !== WebSocket.OPEN) return rej(new Error("CDP WS closed"));
            const cid = nextId++;
            const t = setTimeout(() => {
              pend.delete(cid);
              rej(new Error(`CDP timeout: ${method}`));
            }, timeoutMs);
            pend.set(cid, {
              res: (v) => { clearTimeout(t); res(v); },
              rej: (e) => { clearTimeout(t); rej(e); },
            });
            ws.send(JSON.stringify({ id: cid, method, params }));
          });
        },
        close() {
          try { ws.close(); } catch {}
        },
      });
    };
    ws.onerror = (err) => {
      clearTimeout(timer);
      reject(err);
    };
    ws.onclose = () => {
      for (const [, p] of pend) p.rej(new Error("CDP WS closed"));
      pend.clear();
      if (cdp && cdp.ws === ws) cdp = null;
    };
    ws.onmessage = (e) => {
      let m;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.method === "Runtime.exceptionThrown") {
        const desc = m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || "Runtime exception";
        pageErrors.push({ at: Date.now(), text: String(desc).slice(0, 300) });
        if (pageErrors.length > 50) pageErrors.shift();
        return;
      }
      if (m.method === "Log.entryAdded" && m.params?.entry?.level === "error") {
        pageErrors.push({ at: Date.now(), text: String(m.params.entry.text || "Log error").slice(0, 300) });
        if (pageErrors.length > 50) pageErrors.shift();
        return;
      }
      if (m.id && pend.has(m.id)) {
        const { res, rej } = pend.get(m.id);
        pend.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      }
    };
  });
}

async function ensureCdp() {
  if (cdp && cdp.ws.readyState === WebSocket.OPEN) return cdp;
  const tabs = await getTabs();
  const page = tabs.find((t) => t.type === "page");
  if (!page) throw new Error(`No page tab found on CDP port ${CDP_PORT}`);
  cdp = await connectWs(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("DOM.enable");
  await cdp.send("Log.enable").catch(() => {});
  return cdp;
}

async function evalJs(expression) {
  const conn = await ensureCdp();
  const res = await conn.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(
      res.exceptionDetails.text + " " + JSON.stringify(res.exceptionDetails.exception?.description || "")
    );
  }
  return res.result?.value;
}

async function readStateAndAudit() {
  const st = await evalJs(`(() => {
    const vis = (el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) !== 0 && r.width > 0 && r.height > 0;
    };
    const txt = (sel) => document.querySelector(sel)?.textContent?.trim() || "";
    const hpStr = txt("#hp-text");
    const [hpCur, hpMax] = hpStr.split("/").map(Number);
    const modalEl = document.getElementById("modal-card");
    const modalOpen = vis(document.getElementById("modal-backdrop")) && vis(modalEl);
    const modal = modalOpen
      ? {
          title: modalEl.querySelector("h1,h2,h3,.modal-title")?.textContent?.trim() || "",
          text: modalEl.innerText.replace(/\\n+/g, " | ").trim().slice(0, 3500),
          buttons: Array.from(modalEl.querySelectorAll("button")).filter(vis).map((b) => b.textContent.replace(/\\s+/g, " ").trim().slice(0, 80)),
          inputs: Array.from(modalEl.querySelectorAll("input,textarea")).filter(vis).map((i) => ({ type: i.type, placeholder: i.placeholder, value: i.value, id: i.id })),
        }
      : null;
    const floorEl = document.getElementById("floor-bar");
    const floorBar = vis(floorEl) ? floorEl.innerText.replace(/\\s+/g, " ").trim() : "";
    const log = Array.from(document.querySelectorAll("#msg-log > *")).slice(-14).map((e) => e.textContent.replace(/\\s+/g, " ").trim()).filter(Boolean);
    const bubbleEls = Array.from(document.querySelectorAll("#world-bubbles > *, .world-bubble")).filter(vis);
    const bubbles = bubbleEls.map((e) => e.textContent.replace(/\\s+/g, " ").trim());
    const conds = Array.from(document.querySelectorAll("#cond-pills > *")).map((e) => e.textContent.trim()).filter(Boolean);
    const invDrawerEl = document.getElementById("inv-drawer");
    const invModalOpen = modalOpen && /^(inventory|bag|pack)\b/i.test(modal.title || "");
    const invOpen = vis(invDrawerEl) || invModalOpen;
    const invItems = vis(invDrawerEl)
      ? Array.from(invDrawerEl.querySelectorAll("#inv-list .item-row, #inv-list li, #inv-list button"))
          .filter(vis)
          .map((el) => el.textContent.replace(/\\s+/g, " ").trim())
          .filter(Boolean)
          .slice(0, 60)
      : invModalOpen
      ? Array.from(modalEl.querySelectorAll(".menu-item-btn, .morgue-inv-row"))
          .filter(vis)
          .map((el) => el.textContent.replace(/\\s+/g, " ").trim())
          .filter(Boolean)
          .slice(0, 60)
      : [];
    const actionsOpen = vis(document.getElementById("actions-deck"));
    const targetEl = document.querySelector(".dir-banner, .target-bar, #target-bar, #target-prompt, #dir-pad");
    const targetBar = vis(targetEl) ? (targetEl.innerText?.replace(/\\s+/g, " ").trim() || "") : "";

    // Programmatic per-frame UI QA invariants
    const violations = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const bRects = bubbleEls.map((el) => ({ text: el.textContent.trim().slice(0, 60), r: el.getBoundingClientRect() }));
    for (let i = 0; i < bRects.length; i++) {
      for (let j = i + 1; j < bRects.length; j++) {
        const a = bRects[i].r, b = bRects[j].r;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 4 && oy > 4) {
          violations.push({ kind: "bubble_overlap", a: bRects[i].text, b: bRects[j].text, ox: Math.round(ox), oy: Math.round(oy) });
        }
      }
      if (/--More--|^\\s*[a-zA-Z]\\s+-\\s+|Main Walls /.test(bRects[i].text)) {
        violations.push({ kind: "raw_leak_bubble", text: bRects[i].text });
      }
    }
    const msgPanel = document.getElementById("msg-panel");
    if (vis(msgPanel)) {
      const mr = msgPanel.getBoundingClientRect();
      for (const b of bRects) {
        const ox = Math.min(mr.right, b.r.right) - Math.max(mr.left, b.r.left);
        const oy = Math.min(mr.bottom, b.r.bottom) - Math.max(mr.top, b.r.top);
        if (ox > 8 && oy > 8) {
          violations.push({ kind: "bubble_over_log", text: b.text, ox: Math.round(ox), oy: Math.round(oy) });
        }
      }
    }
    const minimapPanel = document.getElementById("minimap-panel");
    if (vis(minimapPanel)) {
      const mmr = minimapPanel.getBoundingClientRect();
      for (const b of bRects) {
        const ox = Math.min(mmr.right, b.r.right) - Math.max(mmr.left, b.r.left);
        const oy = Math.min(mmr.bottom, b.r.bottom) - Math.max(mmr.top, b.r.top);
        if (ox > 8 && oy > 8) {
          violations.push({ kind: "bubble_over_minimap", text: b.text, ox: Math.round(ox), oy: Math.round(oy) });
        }
      }
    }
    if (vis(floorEl)) {
      const fr = floorEl.getBoundingClientRect();
      if (fr.right > vw + 2 || fr.bottom > vh + 2 || fr.left < -2 || fr.top < -2) {
        violations.push({ kind: "floor_bar_clip", rect: { l: Math.round(fr.left), t: Math.round(fr.top), r: Math.round(fr.right), b: Math.round(fr.bottom) } });
      }
      if (/--More--|Main Walls /.test(floorBar)) {
        violations.push({ kind: "raw_leak_floor", text: floorBar.slice(0, 80) });
      }
    }
    if (modalOpen) {
      const mr = modalEl.getBoundingClientRect();
      if (mr.right > vw + 4 || mr.bottom > vh + 4) {
        violations.push({ kind: "modal_clip", title: modal.title, r: Math.round(mr.right), b: Math.round(mr.bottom), vw, vh });
      }
    }
    return {
      title: txt("#player-title, #char-title"),
      hpCur: hpCur || 0,
      hpMax: hpMax || 0,
      pw: txt("#pw-text"),
      ac: txt("#ac-val"),
      gold: txt("#gold-val"),
      turn: Number(txt("#time-val").replace(/[^0-9]/g, "")) || 0,
      dlvl: txt("#dlvl-badge"),
      hunger: vis(document.getElementById("hunger-pill")) ? txt("#hunger-label") : "",
      conds,
      floorBar,
      targetBar,
      invOpen,
      invItems,
      actionsOpen,
      modal,
      log,
      bubbles,
      violations,
    };
  })()`);
  if (st.violations && st.violations.length > 0) {
    for (const v of st.violations) {
      allViolations.push({ turn: st.turn, dlvl: st.dlvl, ...v });
      if (allViolations.length > 100) allViolations.shift();
    }
  }
  st.pageErrors = pageErrors.slice(-5);
  return st;
}

async function captureShot(name) {
  const conn = await ensureCdp();
  const { data } = await conn.send("Page.captureScreenshot", { format: "png" });
  const fp = path.isAbsolute(name)
    ? name
    : path.join(FRAMES_DIR, name.endsWith(".png") ? name : `${name}.png`);
  fs.writeFileSync(fp, Buffer.from(data, "base64"));
  return fp;
}

const KEY_MAP = {
  ArrowLeft: ["ArrowLeft", "ArrowLeft", 37, 0],
  ArrowRight: ["ArrowRight", "ArrowRight", 39, 0],
  ArrowUp: ["ArrowUp", "ArrowUp", 38, 0],
  ArrowDown: ["ArrowDown", "ArrowDown", 40, 0],
  Escape: ["Escape", "Escape", 27, 0],
  Enter: ["Enter", "Enter", 13, 0],
  Space: [" ", "Space", 32, 0],
  Tab: ["Tab", "Tab", 9, 0],
  Backspace: ["Backspace", "Backspace", 8, 0],
  ".": [".", "Period", 190, 0],
  ",": [",", "Comma", 188, 0],
  "/": ["/", "Slash", 191, 0],
  "#": ["#", "Digit3", 51, 8],
  ">": [">", "Period", 190, 8],
  "<": ["<", "Comma", 188, 8],
  ":": [":", "Semicolon", 186, 8],
  ";": [";", "Semicolon", 186, 0],
  "_": ["_", "Minus", 189, 8],
  "-": ["-", "Minus", 189, 0],
};

function resolveKey(k) {
  if (KEY_MAP[k]) return KEY_MAP[k];
  if (k.length === 1) {
    const code = k.charCodeAt(0);
    if (code >= 97 && code <= 122) return [k, `Key${k.toUpperCase()}`, code - 32, 0];
    if (code >= 65 && code <= 90) return [k, `Key${k}`, code, 8];
    if (code >= 48 && code <= 57) return [k, `Digit${k}`, code, 0];
    return [k, "", code, 0];
  }
  return [k, k, 0, 0];
}

async function sendKey(k) {
  const conn = await ensureCdp();
  const [keyVal, code, vk, modifiers] = resolveKey(k);
  await conn.send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: keyVal,
    code,
    modifiers,
    windowsVirtualKeyCode: vk,
    text: keyVal.length === 1 ? keyVal : k === "Enter" ? "\r" : "",
  });
  await conn.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: keyVal,
    code,
    modifiers,
    windowsVirtualKeyCode: vk,
  });
}

async function clickSelector(sel) {
  const ok = await evalJs(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return false;
    el.click();
    return true;
  })()`);
  if (!ok) throw new Error(`Selector not found: ${sel}`);
}

async function clickText(sub, inside = "") {
  const ok = await evalJs(`(() => {
    const root = ${inside ? `document.querySelector(${JSON.stringify(inside)}) || document` : "document"};
    const els = Array.from(root.querySelectorAll("button, [role=button], label, li, .item-row, .action-item, .bag-item, .palette-item, .floor-item, .floor-chip, div.clickable"));
    const target = els.find((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && b.textContent.toLowerCase().includes(${JSON.stringify(sub.toLowerCase())});
    });
    if (!target) return false;
    target.click();
    return true;
  })()`);
  if (!ok) throw new Error(`Clickable text not found: ${sub}`);
}

async function importCheckpoint(filePath, shotName) {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) throw new Error(`Checkpoint not found: ${abs}`);
  if (cdp) { cdp.close(); cdp = null; }
  pageErrors = [];
  const oldTabs = (await getTabs()).filter((t) => t.type === "page");
  const newTabRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?${APP_URL}`, { method: "PUT" });
  const newTab = await newTabRes.json();
  for (const ot of oldTabs) {
    try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${ot.id}`); } catch {}
  }
  await sleep(1100);
  cdp = await connectWs(newTab.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("DOM.enable");
  await cdp.send("Log.enable").catch(() => {});

  let nodeId = 0;
  for (let i = 0; i < 25; i++) {
    const { root } = await cdp.send("DOM.getDocument");
    ({ nodeId } = await cdp.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: "#modal-card input[type='file'], input[type='file']",
    }));
    if (nodeId) break;
    await sleep(200);
  }
  if (!nodeId) {
    const st = await readStateAndAudit();
    throw new Error("Import .nhsav input not found. Modal: " + JSON.stringify(st.modal));
  }
  await cdp.send("DOM.setFileInputFiles", { nodeId, files: [abs] });
  for (let i = 0; i < 35; i++) {
    await sleep(220);
    const st = await readStateAndAudit();
    if (!st.modal && st.turn > 0) break;
    if (st.modal?.buttons?.some((b) => b.toLowerCase().includes("resume saved run"))) {
      await clickText("Resume Saved Run", "#modal-card");
      await sleep(900);
    }
  }
  await sleep(400);
  const st = await readStateAndAudit();
  const fp = shotName ? await captureShot(shotName) : null;
  return { imported: abs, state: st, shot: fp };
}

async function saveCheckpoint(label) {
  const conn = await ensureCdp();
  await conn.send("Browser.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: CHECKPOINTS_DIR,
  });
  const dest = path.isAbsolute(label)
    ? label
    : path.join(CHECKPOINTS_DIR, label.endsWith(".nhsav") ? label : `${label}.nhsav`);
  // Remove any stale default Astrid.nhsav before downloading so Chrome never creates "Astrid (1).nhsav" or hides the new file
  const defaultDl = path.join(CHECKPOINTS_DIR, "Astrid.nhsav");
  if (dest !== defaultDl && fs.existsSync(defaultDl)) {
    try { fs.unlinkSync(defaultDl); } catch {}
  }
  const beforeMtimes = new Map();
  for (const f of fs.readdirSync(CHECKPOINTS_DIR)) {
    if (f.endsWith(".nhsav")) {
      try { beforeMtimes.set(f, fs.statSync(path.join(CHECKPOINTS_DIR, f)).mtimeMs); } catch {}
    }
  }
  const preSt = await readStateAndAudit();
  if (preSt.modal && !preSt.modal.buttons?.some((b) => /download \.nhsav|save & exit/i.test(b))) {
    await sendKey("Escape");
    await sleep(220);
  }
  await clickSelector("#btn-save");
  await sleep(350);
  const st = await readStateAndAudit();
  const hasDownload = st.modal?.buttons?.some((b) => b.toLowerCase().includes("download .nhsav"));
  const hasSaveExit = st.modal?.buttons?.some((b) => b.toLowerCase().includes("save & exit"));
  if (!hasDownload && hasSaveExit) {
    await clickText("Save & Exit", "#modal-card");
    await sleep(900);
  }
  await clickText("Download .nhsav", "#modal-card");
  let downloaded = null;
  for (let i = 0; i < 45; i++) {
    await sleep(150);
    const files = fs.readdirSync(CHECKPOINTS_DIR).filter((f) => f.endsWith(".nhsav"));
    for (const f of files) {
      try {
        const mt = fs.statSync(path.join(CHECKPOINTS_DIR, f)).mtimeMs;
        if (!beforeMtimes.has(f) || mt > beforeMtimes.get(f) + 50) {
          downloaded = f;
          break;
        }
      } catch {}
    }
    if (downloaded) break;
  }
  if (!downloaded) throw new Error("Timed out waiting for .nhsav download");
  fs.renameSync(path.join(CHECKPOINTS_DIR, downloaded), dest);
  const st2 = await readStateAndAudit();
  if (st2.modal?.buttons?.some((b) => b.toLowerCase().includes("resume saved run"))) {
    await clickText("Resume Saved Run", "#modal-card");
    await sleep(900);
  } else if (st2.modal?.buttons?.some((b) => b.toLowerCase().includes("resume"))) {
    await clickText("Resume", "#modal-card");
    await sleep(800);
  } else if (st2.modal) {
    await sendKey("Escape");
    await sleep(200);
  }
  await evalJs(`(() => {
    const ad = document.getElementById("actions-deck");
    if (ad && !ad.classList.contains("hidden")) ad.classList.add("hidden");
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  })()`).catch(() => {});
  const finalSt = await readStateAndAudit();
  return { saved: dest, bytes: fs.statSync(dest).size, state: finalSt };
}

function diffLog(prevLog, curLog) {
  if (!prevLog.length) return curLog;
  // Find longest suffix of prevLog that matches prefix of curLog
  for (let overlap = Math.min(prevLog.length, curLog.length); overlap > 0; overlap--) {
    let ok = true;
    for (let i = 0; i < overlap; i++) {
      if (prevLog[prevLog.length - overlap + i] !== curLog[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return curLog.slice(overlap);
  }
  return curLog.slice(-4);
}

const NAMED_SINGLE_KEYS = new Set([
  "Escape", "Enter", "Tab", "Space", "Backspace",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Home", "End", "PageUp", "PageDown",
]);

async function runKeys(body) {
  const keys = Array.isArray(body.keys)
    ? body.keys
    : NAMED_SINGLE_KEYS.has(String(body.keys || ""))
    ? [String(body.keys)]
    : String(body.keys || "").split("");
  const delayMs = Number(body.delayMs ?? 45);
  const stopOnModal = body.stopOnModal !== false;
  const stopOnHpBelow = Number(body.stopOnHpBelow ?? 0);
  const stopOnCombat = Boolean(body.stopOnCombat);
  const stopOnCond = Boolean(body.stopOnCond);

  let st = await readStateAndAudit();
  let prevLog = st.log;
  const events = [];
  let stop = "done";
  let executed = 0;

  for (const k of keys) {
    await sendKey(k);
    executed++;
    await sleep(delayMs);
    const next = await readStateAndAudit();
    const added = diffLog(prevLog, next.log);
    for (const line of added) events.push(`[T${next.turn}] ${line}`);
    prevLog = next.log;
    st = next;

    if (st.hpCur === 0 && st.modal?.title?.toLowerCase().includes("perish")) {
      stop = "died";
      break;
    }
    if (stopOnModal && st.modal) {
      stop = "modal";
      break;
    }
    if (stopOnHpBelow > 0 && st.hpCur > 0 && st.hpCur < stopOnHpBelow) {
      stop = "low_hp";
      break;
    }
    if (stopOnCond && st.conds.some((c) => /blind|conf|stun|hallu|ill|sick|pois|stone|slime|para/i.test(c))) {
      stop = "afflicted";
      break;
    }
    if (stopOnCombat && added.some((l) => /hits!|bites!|claws!|stings!|zaps|swings|breathes|psychic|engulfs|you hit|you miss|you kill|you destroy/i.test(l))) {
      stop = "combat";
      break;
    }
  }
  const fp = body.shot ? await captureShot(body.shot) : null;
  return { stop, executed, events: events.slice(-30), state: st, shot: fp };
}

async function runChoke(body) {
  const dir = body.dir || "ArrowRight";
  const maxTurns = Number(body.maxTurns ?? 25);
  const minHp = Number(body.minHp ?? 70);
  const delayMs = Number(body.delayMs ?? 55);
  const stopOnKill = body.stopOnKill !== false;

  let st = await readStateAndAudit();
  let prevLog = st.log;
  let prevHp = st.hpCur;
  let kills = 0;
  let turns = 0;
  const events = [];
  let stop = "max_turns";

  for (let i = 0; i < maxTurns; i++) {
    await sendKey(dir);
    turns++;
    await sleep(delayMs);
    const next = await readStateAndAudit();
    const added = diffLog(prevLog, next.log);
    for (const line of added) events.push(`[T${next.turn}] ${line}`);
    prevLog = next.log;
    const hpDrop = prevHp - next.hpCur;
    prevHp = next.hpCur;
    st = next;

    if (st.hpCur === 0) { stop = "died"; break; }
    if (st.modal) { stop = "modal"; break; }
    if (st.hpCur < minHp) { stop = "low_hp"; break; }
    if (hpDrop >= 32) { stop = "heavy_hit"; break; }
    if (st.conds.some((c) => /blind|conf|stun|hallu|ill|sick|stone|slime|para/i.test(c))) {
      stop = "afflicted";
      break;
    }
    const killedNow = added.some((l) => /you kill|you destroy|is killed|is destroyed|crumbles|dissolves/i.test(l));
    if (killedNow) {
      kills++;
      if (stopOnKill) { stop = "killed_check_ahead"; break; }
    }
    if (added.length === 0 && next.turn === st.turn) {
      // Nothing happened or empty step
    }
  }
  const fp = body.shot ? await captureShot(body.shot) : null;
  return { stop, turns, kills, events: events.slice(-30), state: st, shot: fp };
}

async function runHeal(body) {
  const maxTurns = Number(body.maxTurns ?? 120);
  const targetHp = Number(body.targetHp ?? 136);
  const delayMs = Number(body.delayMs ?? 30);
  const restKey = body.key || ".";

  let st = await readStateAndAudit();
  let prevLog = st.log;
  let prevHp = st.hpCur;
  let waited = 0;
  const events = [];
  let stop = "max_turns";

  for (let i = 0; i < maxTurns; i++) {
    if (st.hpCur >= Math.min(targetHp, st.hpMax || targetHp)) {
      stop = "healed";
      break;
    }
    if (restKey === "m.") {
      await sendKey("m");
      await sleep(15);
      await sendKey(".");
    } else {
      await sendKey(restKey);
    }
    waited++;
    await sleep(delayMs);
    const next = await readStateAndAudit();
    const added = diffLog(prevLog, next.log);
    for (const line of added) events.push(`[T${next.turn}] ${line}`);
    prevLog = next.log;
    const tookDmg = next.hpCur < prevHp;
    prevHp = next.hpCur;
    st = next;

    if (st.modal) { stop = "modal"; break; }
    if (tookDmg) { stop = "damaged"; break; }
    if (/hungry|weak|faint/i.test(st.hunger)) { stop = "hungry"; break; }
    if (added.some((l) => /waiting to get hit|psychic|hits!|bites!|zaps|swings|casts|appears|rises from the dead|engulfs/i.test(l))) {
      stop = "interrupted";
      break;
    }
  }
  const fp = body.shot ? await captureShot(body.shot) : null;
  return { stop, waited, events: events.slice(-20), state: st, shot: fp };
}

async function runExplore(body) {
  const maxBursts = Number(body.maxBursts ?? 6);
  const minHp = Number(body.minHp ?? 80);
  let st = await readStateAndAudit();
  let prevLog = st.log;
  const events = [];
  let stop = "done";

  for (let i = 0; i < maxBursts; i++) {
    const startTurn = st.turn;
    const clicked = await clickSelector("#btn-explore");
    if (!clicked) await clickText("Explore");
    // Wait while turns advance smoothly
    let lastTurn = startTurn;
    let idleTicks = 0;
    for (let tick = 0; tick < 35; tick++) {
      await sleep(120);
      st = await readStateAndAudit();
      const added = diffLog(prevLog, st.log);
      for (const line of added) events.push(`[T${st.turn}] ${line}`);
      prevLog = st.log;
      if (st.modal || st.hpCur < minHp) break;
      if (st.turn === lastTurn) {
        idleTicks++;
        if (idleTicks >= 3) break;
      } else {
        lastTurn = st.turn;
        idleTicks = 0;
      }
    }
    if (st.modal) { stop = "modal"; break; }
    if (st.hpCur < minHp) { stop = "low_hp"; break; }
    if (st.turn === startTurn) { stop = "nothing_to_explore"; break; }
  }
  const fp = body.shot ? await captureShot(body.shot) : null;
  return { stop, events: events.slice(-25), state: st, shot: fp };
}

async function runAutopilot(body) {
  const mode = body.mode || "explore_floor";
  const maxSteps = Number(body.maxSteps ?? 40);
  const minHp = Number(body.minHp ?? 95);
  const stopOnStairs = body.stopOnStairs !== false;
  const stopOnViolation = body.stopOnViolation !== false;
  let st = await readStateAndAudit();
  let prevLog = st.log;
  const events = [];
  const shots = [];
  let stop = "max_steps";
  let steps = 0;

  if (mode === "range_snipe") {
    // Rapidly fire quivered ammo ('f' + dir) or throw slot ('t' + slot + dir) from a safe choke
    const dir = body.dir || "ArrowRight";
    const slot = body.slot || "";
    const fireCmd = body.fireCmd || (slot ? "t" : "f");
    for (let i = 0; i < maxSteps; i++) {
      if (st.hpCur < minHp) { stop = "low_hp"; break; }
      if (st.modal) { stop = "modal"; break; }
      if (fireCmd === "f") {
        await sendKey("f");
        await sleep(80);
        await sendKey(dir);
      } else {
        await sendKey("t");
        await sleep(160);
        await sendKey(slot);
        await sleep(130);
        await sendKey(dir);
      }
      steps++;
      await sleep(Number(body.delayMs ?? 140));
      const next = await readStateAndAudit();
      const added = diffLog(prevLog, next.log);
      for (const l of added) events.push(`[T${next.turn}] ${l}`);
      prevLog = next.log;
      st = next;
      if (stopOnViolation && st.violations.length > 0) { stop = "ui_violation"; break; }
      if (st.hpCur === 0) { stop = "died"; break; }
      if (st.hpCur < minHp) { stop = "low_hp"; break; }
      if (st.modal) { stop = "modal"; break; }
      if (st.conds.some((c) => /blind|conf|stun|hallu|ill|sick|stone|slime|para/i.test(c))) { stop = "afflicted"; break; }
      if (added.some((l) => /you don't have|nothing to throw|no ammo|swaps places|engulfs|hits!|bites!|claws!/i.test(l))) {
        stop = "interrupt";
        break;
      }
    }
    const fp = body.shot ? await captureShot(body.shot) : null;
    return { mode, stop, steps, events: events.slice(-30), state: st, shot: fp };
  }

  // Mode: "dungeon_crawl" or default "explore_floor" — fast real-UI Auto-Explore + safe auto-rest + auto-floor-checkpoint
  const autoCheckpoint = Boolean(body.autoCheckpoint);
  let lastDlvl = st.dlvl;
  const savedCheckpoints = [];
  const BOSS_RE = /\b(arch-?lich|master lich|demilich|lich)\b|mind flayer|disenchanter|cockatrice|chickatrice|lord surtur|vlad|wizard of yendor|death|famine|pestilence|demogorgon|asmodeus|baalzebub|orcus|juiblex|high priest|medusa|archon|black dragon/i;
  for (let i = 0; i < maxSteps; i++) {
    if (st.hpCur === 0) { stop = "died"; break; }
    if (st.modal) { stop = "modal"; break; }
    if (stopOnViolation && st.violations.length > 0) { stop = "ui_violation"; break; }
    if (st.conds.some((c) => /blind|conf|stun|hallu|ill|sick|stone|slime|para/i.test(c))) { stop = "afflicted"; break; }
    if (/hungry|weak|faint/i.test(st.hunger)) { stop = "hungry"; break; }
    if (autoCheckpoint && st.dlvl && st.dlvl !== lastDlvl) {
      lastDlvl = st.dlvl;
      const slug = st.dlvl.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      const saved = await saveCheckpoint(`auto_${slug}_t${st.turn}.nhsav`);
      savedCheckpoints.push(saved.saved);
      st = saved.state;
    }
    if (st.hpCur < minHp) {
      if (body.autoRest && st.hpCur >= Math.max(55, minHp - 35)) {
        await sendKey("5"); await sleep(15); await sendKey("0"); await sleep(15); await sendKey(".");
        await sleep(320);
        const healed = await readStateAndAudit();
        const added = diffLog(prevLog, healed.log);
        for (const l of added) events.push(`[T${healed.turn}] ${l}`);
        prevLog = healed.log;
        st = healed;
        if (st.hpCur < minHp) { stop = "low_hp"; break; }
        continue;
      }
      stop = "low_hp";
      break;
    }
    if (stopOnStairs && /stairs down|stairs up|ladder down|ladder up|portal|altar|throne|chest|wand of wishing|vibrating square/i.test(st.floorBar)) {
      stop = "feature_found";
      break;
    }
    const startTurn = st.turn;
    const clicked = await clickSelector("#btn-explore");
    if (!clicked) await clickText("Explore");
    let lastTurn = startTurn;
    let idle = 0;
    for (let tick = 0; tick < 35; tick++) {
      await sleep(90);
      st = await readStateAndAudit();
      const added = diffLog(prevLog, st.log);
      for (const l of added) events.push(`[T${st.turn}] ${l}`);
      prevLog = st.log;
      if (st.modal || st.hpCur < minHp || (stopOnViolation && st.violations.length > 0)) break;
      if (st.turn === lastTurn) {
        if (++idle >= 3) break;
      } else {
        lastTurn = st.turn;
        idle = 0;
      }
    }
    steps++;
    if (body.shotPrefix && steps % 4 === 0) {
      shots.push(await captureShot(`${body.shotPrefix}_${steps}`));
    }
    if (st.modal) { stop = "modal"; break; }
    if (st.hpCur < minHp) { stop = "low_hp"; break; }
    if (stopOnViolation && st.violations.length > 0) { stop = "ui_violation"; break; }
    const recentEv = events.slice(-6);
    if (recentEv.some((l) => BOSS_RE.test(l))) {
      stop = "boss_encounter";
      break;
    }
    if (mode !== "dungeon_crawl" && recentEv.some((l) => /you see|hits!|bites!|zaps|swings|breathes/i.test(l))) {
      stop = "encounter";
      break;
    }
    if (mode === "dungeon_crawl" && recentEv.some((l) => /hits!|bites!|claws!|zaps|breathes|swings|engulfs/i.test(l))) {
      stop = "combat_encounter";
      break;
    }
    if (st.turn === startTurn) {
      stop = "floor_explored";
      break;
    }
  }
  const fp = body.shot ? await captureShot(body.shot) : null;
  return { mode, stop, steps, shots, savedCheckpoints, events: events.slice(-30), state: st, shot: fp };
}

const CRAWL_DIRS = [
  { dx: -1, dy: 0, key: "h" },
  { dx: 1, dy: 0, key: "l" },
  { dx: 0, dy: -1, key: "k" },
  { dx: 0, dy: 1, key: "j" },
  { dx: -1, dy: -1, key: "y" },
  { dx: 1, dy: -1, key: "u" },
  { dx: -1, dy: 1, key: "b" },
  { dx: 1, dy: 1, key: "n" },
];

function deltaKey(dx, dy) {
  const sx = Math.sign(dx), sy = Math.sign(dy);
  return CRAWL_DIRS.find((d) => d.dx === sx && d.dy === sy)?.key || null;
}

async function readVisibleView() {
  return await evalJs(`(typeof window.__nhVisibleView === "function" ? window.__nhVisibleView() : null)`);
}

function summarizeVisible(v) {
  if (!v) return null;
  const stairsDown = v.seenCells.filter((c) => c.stairsDown).map((c) => ({ x: c.x, y: c.y }));
  const stairsUp = v.seenCells.filter((c) => c.stairsUp).map((c) => ({ x: c.x, y: c.y }));
  const altars = v.seenCells.filter((c) => c.altar).map((c) => ({ x: c.x, y: c.y }));
  const portals = v.seenCells.filter((c) => c.magicPortal).map((c) => ({ x: c.x, y: c.y }));
  const vibrating = v.seenCells.filter((c) => c.vibrating).map((c) => ({ x: c.x, y: c.y }));
  const fountains = v.seenCells.filter((c) => c.fountain).map((c) => ({ x: c.x, y: c.y }));
  return {
    heroX: v.heroX,
    heroY: v.heroY,
    levelEpoch: v.levelEpoch,
    seenCount: v.seenCells.length,
    levitating: v.levitating,
    floorItems: v.floorItems,
    stairsDown,
    stairsUp,
    altars,
    portals,
    vibrating,
    fountains,
    monsters: v.monsters,
  };
}

function bfsNextStep(view, targets, lockedDoors, allowLavaWater, forbidDiag) {
  const cellMap = new Map();
  for (const c of view.seenCells) cellMap.set(`${c.x},${c.y}`, c);
  const monSet = new Set();
  for (const m of view.monsters) {
    if (m.hostile) monSet.add(`${m.x},${m.y}`);
  }
  const targetSet = new Set(targets.map((t) => `${t.x},${t.y}`));
  const startKey = `${view.heroX},${view.heroY}`;
  if (targetSet.has(startKey)) return { arrived: true, x: view.heroX, y: view.heroY };

  const visited = new Set([startKey]);
  const parent = new Map();
  const queue = [{ x: view.heroX, y: view.heroY }];
  let found = null;

  const isSolid = (x, y) => {
    const c = cellMap.get(`${x},${y}`);
    return !c || c.solidCorner || c.boulder;
  };

  while (queue.length > 0) {
    const cur = queue.shift();
    for (const d of CRAWL_DIRS) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (nx < 1 || nx >= 80 || ny < 0 || ny >= 21) continue;
      const nk = `${nx},${ny}`;
      if (visited.has(nk)) continue;
      const nc = cellMap.get(nk);
      if (!nc) continue;
      if (d.dx !== 0 && d.dy !== 0) {
        const s1 = isSolid(cur.x + d.dx, cur.y);
        const s2 = isSolid(cur.x, cur.y + d.dy);
        if (s1 && s2) continue;
        // Also avoid diagonal steps into/out of open doorways (wall on either side of door)
        const curCell = cellMap.get(`${cur.x},${cur.y}`);
        const isDoorish = (c) => c && (c.closedDoor || /door/i.test(c.name || ""));
        if ((s1 || s2) && (isDoorish(nc) || isDoorish(curCell))) continue;
      }
      const isGoal = targetSet.has(nk);
      if (isGoal) {
        if (nc.closedDoor && lockedDoors.has(nk)) continue;
        parent.set(nk, `${cur.x},${cur.y}`);
        found = { x: nx, y: ny, key: nk, closedDoor: nc.closedDoor };
        break;
      }
      if (nc.closedDoor) {
        if (lockedDoors.has(nk)) continue;
        // Treat unlocked closed doors as passable frontier/transit
        visited.add(nk);
        parent.set(nk, `${cur.x},${cur.y}`);
        queue.push({ x: nx, y: ny });
        continue;
      }
      const passable =
        nc.walkable ||
        (allowLavaWater && (nc.lava || nc.water)) ||
        (nc.stairsDown || nc.stairsUp);
      if (!passable || nc.trap || nc.magicPortal) continue;
      if (monSet.has(nk) && !(cur.x === view.heroX && cur.y === view.heroY)) continue;
      visited.add(nk);
      parent.set(nk, `${cur.x},${cur.y}`);
      queue.push({ x: nx, y: ny });
    }
    if (found) break;
  }
  if (!found) return null;
  let stepKey = found.key;
  while (parent.get(stepKey) && parent.get(stepKey) !== startKey) {
    stepKey = parent.get(stepKey);
  }
  const [sx, sy] = stepKey.split(",").map(Number);
  const sc = cellMap.get(stepKey);
  return {
    arrived: false,
    x: sx,
    y: sy,
    closedDoor: Boolean(sc?.closedDoor),
    goalX: found.x,
    goalY: found.y,
  };
}

async function waitTurnAdvance(prevTurn, prevX, prevY, maxMs = 260) {
  const deadline = Date.now() + maxMs;
  let st = await readStateAndAudit();
  let view = await readVisibleView();
  while (Date.now() < deadline) {
    if (st.modal || st.targetBar || st.hpCur === 0) break;
    if (st.turn > prevTurn || (view && (view.heroX !== prevX || view.heroY !== prevY))) break;
    await sleep(25);
    st = await readStateAndAudit();
    view = await readVisibleView();
  }
  return { st, view };
}

async function runCrawl(body) {
  const goal = body.goal || "descend"; // descend | ascend | explore | goto | rest
  const maxTurns = Number(body.maxTurns ?? 250);
  const stopOnFloorChange = Boolean(body.stopOnFloorChange);
  const autoCheckpoint = body.autoCheckpoint !== false;
  const allowHungry = body.allowHungry !== false; // default true; ALWAYS stops on Weak/Fainting
  const stopOnViolation = body.stopOnViolation !== false;
  const stopOnSpecial = body.stopOnSpecial !== false;
  const stopOnAltar = Boolean(body.stopOnAltar);
  const stopOnLoot = body.stopOnLoot !== false;
  const ignoreBosses = body.ignoreBosses ? new RegExp(body.ignoreBosses, "i") : null;
  const DANGEROUS_RE = /green slime|mind flayer|disenchanter|cockatrice|chickatrice|demogorgon|orcus|vlad|wizard of yendor|asmodeus|baalzebub|juiblex|high priest|medusa|death|famine|pestilence|archon|black dragon|rust monster|nymph|leprechaun|\b(arch-?lich|master lich|demilich|lich)\b|shopkeeper/i;
  const HIGH_LOOT_RE = /wand of death|wand of wishing|amulet of life saving|candelabrum|book of the dead|amulet of yendor|scroll of charging|scroll of magic mapping|scroll of genocide|scroll of gold detection|potion of full healing|potion of extra healing|potion of gain level|ring of conflict|ring of teleport control|wraith corpse/i;
  const FOOD_LOOT_RE = /food ration|k-ration|c-ration|cram ration|lembas wafer|food|lizard corpse|lichen corpse/i;

  let st = await readStateAndAudit();
  let view = await readVisibleView();
  if (!view) throw new Error("window.__nhVisibleView not available — reload page after build");

  const minHp = Number(body.minHp ?? Math.max(55, Math.round((st.hpMax || 148) * 0.52)));
  const restToHp = Number(body.restToHp ?? Math.round((st.hpMax || 148) * 0.82));
  const targetDlvl = body.targetDlvl ? String(body.targetDlvl).toLowerCase() : "";

  let prevLog = st.log;
  const events = [];
  const savedCheckpoints = [];
  const shots = [];
  const lockedDoorsByEpoch = new Map();
  const seenFloorUpStairs = new Map();
  const rememberedDownByEpoch = new Map();
  const rememberedUpByEpoch = new Map();
  let lastDlvl = st.dlvl;
  let lastEpoch = view.levelEpoch;
  let stop = "max_turns";
  let turnsTaken = 0;
  let stuckTicks = 0;

  // Record initial up-stair on current Gehennom floor so we detect a 2nd '<' (Vlad / Wizard Tower!)
  const recordEntryStairs = (v, dlvl) => {
    if (!seenFloorUpStairs.has(v.levelEpoch)) {
      const ups = v.seenCells.filter((c) => c.stairsUp).map((c) => `${c.x},${c.y}`);
      seenFloorUpStairs.set(v.levelEpoch, { dlvl, count: ups.length, coords: ups });
    }
  };
  recordEntryStairs(view, st.dlvl);

  for (let iter = 0; iter < maxTurns; iter++) {
    if (st.hpCur === 0) { stop = "died"; break; }
    if (stopOnViolation && st.violations.length > 0) { stop = "ui_violation"; break; }
    if (st.modal) { stop = "modal"; break; }
    if (st.targetBar) { stop = "target_prompt"; break; }
    if (st.conds.some((c) => /blind|conf|stun|hallu|ill|sick|stone|slime|para/i.test(c))) { stop = "afflicted"; break; }
    if (/weak|faint|starv/i.test(st.hunger)) { stop = "weak_hunger"; break; }
    if (!allowHungry && /hungry/i.test(st.hunger)) { stop = "hungry"; break; }
    if (goal !== "rest" && st.hpCur < minHp) { stop = "low_hp"; break; }

    // Floor change detection + auto-checkpoint
    if (st.dlvl && (st.dlvl !== lastDlvl || view.levelEpoch !== lastEpoch)) {
      lastDlvl = st.dlvl;
      lastEpoch = view.levelEpoch;
      recordEntryStairs(view, st.dlvl);
      if (body.shotPrefix) {
        shots.push(await captureShot(`${body.shotPrefix}_${st.dlvl.replace(/[^a-z0-9]+/gi, "_")}_t${st.turn}`));
      }
      if (autoCheckpoint) {
        const slug = st.dlvl.toLowerCase().replace(/[^a-z0-9]+/g, "_");
        const saved = await saveCheckpoint(`crawl_${slug}_t${st.turn}.nhsav`);
        savedCheckpoints.push(saved.saved);
        st = saved.state;
        view = await readVisibleView();
      }
      if (targetDlvl && st.dlvl.toLowerCase().includes(targetDlvl)) { stop = "target_dlvl_reached"; break; }
      if (stopOnFloorChange) { stop = "floor_changed"; break; }
    }

    // Check dangerous monsters in sight
    const dangerMon = view.monsters.find(
      (m) =>
        m.hostile &&
        DANGEROUS_RE.test(m.name) &&
        !(ignoreBosses && ignoreBosses.test(m.name)) &&
        Math.max(Math.abs(m.x - view.heroX), Math.abs(m.y - view.heroY)) <= 7
    );
    if (dangerMon) {
      stop = `boss_spotted:${dangerMon.name}`;
      break;
    }

    // Check special Gehennom features (2nd '<' stair = Vlad's Tower / Wizard's Tower, vibrating square, altar, portal)
    if (stopOnSpecial) {
      const vib = view.seenCells.find((c) => c.vibrating);
      if (vib) { stop = `vibrating_square:${vib.x},${vib.y}`; break; }
      const dlvlNumMatch = st.dlvl.match(/Dlvl:(\d+)/i);
      const dlvlNum = dlvlNumMatch ? Number(dlvlNumMatch[1]) : 0;
      if (dlvlNum >= 27) {
        const upStairs = view.seenCells.filter((c) => c.stairsUp);
        if (upStairs.length >= 2) {
          stop = `special_up_stairs:${upStairs.map((u) => `${u.x},${u.y}`).join("|")}`;
          break;
        }
        const altar = view.seenCells.find((c) => c.altar);
        if (altar && stopOnAltar) {
          stop = `altar_spotted:${altar.x},${altar.y}`;
          break;
        }
      }
    }

    // Check high-value floor items right under feet
    if (stopOnLoot && view.floorItems.length > 0) {
      const hit = view.floorItems.find((n) => HIGH_LOOT_RE.test(n) || (/hungry/i.test(st.hunger) && FOOD_LOOT_RE.test(n)));
      if (hit) {
        stop = `high_value_loot:${hit}`;
        break;
      }
    }

    // 1. Adjacent hostile melee auto-fight (safe trash mobs only — bosses already triggered stop!)
    const adjHostiles = view.monsters
      .filter((m) => m.hostile && Math.max(Math.abs(m.x - view.heroX), Math.abs(m.y - view.heroY)) === 1)
      .sort((a, b) => a.hp - b.hp);
    if (adjHostiles.length > 0) {
      const tgt = adjHostiles[0];
      const dk = deltaKey(tgt.x - view.heroX, tgt.y - view.heroY);
      const pt = st.turn, px = view.heroX, py = view.heroY;
      await sendKey(dk);
      turnsTaken++;
      const res = await waitTurnAdvance(pt, px, py, 240);
      const added = diffLog(prevLog, res.st.log);
      for (const l of added) events.push(`[T${res.st.turn}] ${l}`);
      prevLog = res.st.log;
      st = res.st;
      view = res.view;
      stuckTicks = 0;
      continue;
    }

    // 2. Auto-rest when safe and hurt (no hostile within 6 tiles, Fed/Satiated)
    const nearbyHostile = view.monsters.some(
      (m) => m.hostile && Math.max(Math.abs(m.x - view.heroX), Math.abs(m.y - view.heroY)) <= 6
    );
    if ((goal === "rest" || st.hpCur < restToHp) && !nearbyHostile && !/hungry|weak|faint/i.test(st.hunger)) {
      if (goal === "rest" && st.hpCur >= restToHp) { stop = "rested"; break; }
      const pt = st.turn, px = view.heroX, py = view.heroY;
      await sendKey(".");
      turnsTaken++;
      const res = await waitTurnAdvance(pt, px, py, 120);
      const added = diffLog(prevLog, res.st.log);
      for (const l of added) events.push(`[T${res.st.turn}] ${l}`);
      prevLog = res.st.log;
      st = res.st;
      view = res.view;
      if (added.some((l) => /^it (hits|bites|claws|stings|knocks|zaps)/i.test(l) || /mumbled curse/i.test(l))) {
        stop = "invisible_attacker";
        break;
      }
      continue;
    }
    if (goal === "rest" && nearbyHostile) { stop = "hostile_nearby"; break; }

    // 3. Determine BFS navigation targets (ONLY using seen cells, plus remembered stair coords on this floor!)
    if (!lockedDoorsByEpoch.has(view.levelEpoch)) lockedDoorsByEpoch.set(view.levelEpoch, new Set());
    if (!rememberedDownByEpoch.has(view.levelEpoch)) rememberedDownByEpoch.set(view.levelEpoch, new Map());
    if (!rememberedUpByEpoch.has(view.levelEpoch)) rememberedUpByEpoch.set(view.levelEpoch, new Map());
    const lockedDoors = lockedDoorsByEpoch.get(view.levelEpoch);
    const remDown = rememberedDownByEpoch.get(view.levelEpoch);
    const remUp = rememberedUpByEpoch.get(view.levelEpoch);
    for (const c of view.seenCells) {
      if (c.stairsDown) remDown.set(`${c.x},${c.y}`, { x: c.x, y: c.y });
      if (c.stairsUp) remUp.set(`${c.x},${c.y}`, { x: c.x, y: c.y });
    }
    const seenSet = new Set(view.seenCells.map((c) => `${c.x},${c.y}`));
    const allowWaterLava = Boolean(view.levitating);

    let targets = [];
    let isStairGoal = false;
    if (goal === "goto" && typeof body.targetX === "number" && typeof body.targetY === "number") {
      targets = [{ x: body.targetX, y: body.targetY }];
    } else if (goal === "descend") {
      const downs = Array.from(remDown.values());
      if (downs.length > 0) {
        targets = downs;
        isStairGoal = true;
      }
    } else if (goal === "ascend") {
      const ups = Array.from(remUp.values());
      if (ups.length > 0) {
        targets = ups;
        isStairGoal = true;
      }
    }

    let step = targets.length > 0 ? bfsNextStep(view, targets, lockedDoors, allowWaterLava, view.forbidDiag) : null;
    if (step && step.arrived) {
      if (goal === "goto") { stop = "arrived"; break; }
      const stairKey = goal === "descend" ? ">" : "<";
      const pt = st.turn, px = view.heroX, py = view.heroY, prevDlvl = st.dlvl, prevEp = view.levelEpoch;
      await sendKey(stairKey);
      turnsTaken++;
      const res = await waitTurnAdvance(pt, px, py, 500);
      const added = diffLog(prevLog, res.st.log);
      for (const l of added) events.push(`[T${res.st.turn}] ${l}`);
      prevLog = res.st.log;
      st = res.st;
      view = res.view;
      if (st.dlvl === prevDlvl && view.levelEpoch === prevEp && !st.modal && !st.targetBar) {
        if (++stuckTicks >= 2) { stop = "stair_blocked"; break; }
      } else {
        stuckTicks = 0;
      }
      continue;
    }

    // If stair not seen or not yet reachable, BFS to nearest unexplored frontier!
    if (!step) {
      isStairGoal = false;
      const frontier = [];
      for (const c of view.seenCells) {
        if (c.closedDoor && !lockedDoors.has(`${c.x},${c.y}`)) {
          frontier.push(c);
          continue;
        }
        if (!(c.walkable || (allowWaterLava && (c.lava || c.water)))) continue;
        if (c.trap || c.magicPortal) continue;
        // Adjacent to at least one unseen tile?
        let touchesUnseen = false;
        for (const d of CRAWL_DIRS) {
          const nx = c.x + d.dx, ny = c.y + d.dy;
          if (nx >= 1 && nx < 80 && ny >= 0 && ny < 21 && !seenSet.has(`${nx},${ny}`)) {
            touchesUnseen = true;
            break;
          }
        }
        if (touchesUnseen) frontier.push(c);
      }
      step = frontier.length > 0 ? bfsNextStep(view, frontier, lockedDoors, allowWaterLava, view.forbidDiag) : null;
    }

    if (!step || step.arrived) {
      stop = isStairGoal ? "stairs_unreachable" : "no_frontier";
      break;
    }

    const dk = deltaKey(step.x - view.heroX, step.y - view.heroY);
    if (!dk) { stop = "stuck"; break; }
    const pt = st.turn, px = view.heroX, py = view.heroY;
    if (step.closedDoor) {
      await sendKey("o");
      await sleep(70);
      await sendKey(dk);
    } else {
      await sendKey(dk);
    }
    turnsTaken++;
    const res = await waitTurnAdvance(pt, px, py, 220);
    const added = diffLog(prevLog, res.st.log);
    for (const l of added) events.push(`[T${res.st.turn}] ${l}`);
    prevLog = res.st.log;
    st = res.st;
    view = res.view;

    if (step.closedDoor && added.some((l) => /resists|locked/i.test(l))) {
      lockedDoors.add(`${step.x},${step.y}`);
    }
    if (added.some((l) => /^it (hits|bites|claws|stings|knocks|zaps)/i.test(l) || /mumbled curse/i.test(l))) {
      stop = "invisible_attacker";
      break;
    }
    if (st.turn === pt && view.heroX === px && view.heroY === py && !st.modal && !st.targetBar) {
      if (++stuckTicks >= 4) { stop = "stuck_no_progress"; break; }
    } else {
      stuckTicks = 0;
    }
  }

  const fp = body.shot ? await captureShot(body.shot) : null;
  if (fp) shots.push(fp);
  let sheetPath = null;
  if (body.contactSheet && shots.length >= 2) {
    try { sheetPath = makeContactSheet(shots.slice(-16), body.contactSheet).outPath; } catch {}
  }
  return {
    goal,
    stop,
    turnsTaken,
    savedCheckpoints,
    shots,
    contactSheet: sheetPath,
    events: events.slice(-30),
    visible: summarizeVisible(view),
    state: st,
    shot: fp,
  };
}

async function runType(body) {
  const text = String(body.text || "");
  for (const ch of text) {
    await sendKey(ch);
    await sleep(18);
  }
  if (body.submit !== false) {
    await sleep(60);
    await sendKey("Enter");
  }
  await sleep(Number(body.delayMs ?? 250));
  const st = await readStateAndAudit();
  const fp = body.shot ? await captureShot(body.shot) : null;
  return { typed: text, state: st, shot: fp };
}

function makeContactSheet(paths, outPath) {
  const absOut = path.isAbsolute(outPath) ? outPath : path.join(FRAMES_DIR, outPath);
  const absPaths = paths.map((p) => (path.isAbsolute(p) ? p : path.join(FRAMES_DIR, p))).filter((p) => fs.existsSync(p));
  if (!absPaths.length) throw new Error("No valid input frames for contact sheet");
  const py = `
import sys, math
from PIL import Image, ImageDraw
paths = sys.argv[2:]
n = len(paths)
cols = min(4, n)
rows = math.ceil(n / cols)
tw, th = 640, 410
sheet = Image.new("RGB", (cols * tw, rows * th), (12, 14, 22))
draw = ImageDraw.Draw(sheet)
for idx, p in enumerate(paths):
    im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
    x = (idx % cols) * tw
    y = (idx // cols) * th
    sheet.paste(im, (x, y))
    draw.rectangle([x, y, x + 280, y + 22], fill=(0, 0, 0))
    draw.text((x + 6, y + 4), p.split("/")[-1], fill=(255, 230, 140))
sheet.save(sys.argv[1])
`;
  execFileSync(process.env.PYTHON || "python3", ["-c", py, absOut, ...absPaths], { cwd: REPO_ROOT, timeout: 20000 });
  return { outPath: absOut, count: absPaths.length };
}

const server = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", async () => {
    const reply = (code, obj) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(obj, null, 2));
    };
    let body = {};
    if (raw.trim()) {
      try { body = JSON.parse(raw); } catch (e) { return reply(400, { error: "Invalid JSON" }); }
    }
    try {
      const url = req.url || "/";
      if (url === "/health") {
        return reply(200, { ok: true, connected: Boolean(cdp && cdp.ws.readyState === WebSocket.OPEN), violations: allViolations.length, pageErrors: pageErrors.length });
      }
      if (url === "/violations") {
        return reply(200, { violations: allViolations, pageErrors });
      }
      const result = await withLock(async () => {
        if (url === "/import") return await importCheckpoint(body.path, body.shot);
        if (url === "/save") return await saveCheckpoint(body.path || body.label || body.name || "checkpoint");
        if (url === "/state") {
          const st = await readStateAndAudit();
          const fp = body.shot ? await captureShot(body.shot) : null;
          return { state: st, shot: fp };
        }
        if (url === "/screenshot") {
          const fp = await captureShot(body.path || body.shot || body.label || body.name || "frame");
          return { shot: fp };
        }
        if (url === "/keys") return await runKeys(body);
        if (url === "/choke") return await runChoke(body);
        if (url === "/heal") return await runHeal(body);
        if (url === "/explore") return await runExplore(body);
        if (url === "/autopilot") return await runAutopilot(body);
        if (url === "/crawl") return await runCrawl(body);
        if (url === "/visible") {
          const v = await readVisibleView();
          return { visible: summarizeVisible(v), state: await readStateAndAudit() };
        }
        if (url === "/visible_full") {
          const v = await readVisibleView();
          return { visible: v, state: await readStateAndAudit() };
        }
        if (url === "/type") return await runType(body);
        if (url === "/click") {
          if (body.selector) await clickSelector(body.selector);
          else await clickText(body.text, body.inside || "");
          await sleep(Number(body.delayMs ?? 180));
          const st = await readStateAndAudit();
          const fp = body.shot ? await captureShot(body.shot) : null;
          return { state: st, shot: fp };
        }
        if (url === "/contact_sheet") {
          return makeContactSheet(body.paths || [], body.outPath || "contact_sheet.png");
        }
        throw new Error(`Unknown endpoint: ${url}`);
      });
      reply(200, result);
    } catch (err) {
      reply(500, { error: String(err?.message || err) });
    }
  });
});

server.listen(API_PORT, "127.0.0.1", () => {
  console.log(`NH_DAEMON_READY http://127.0.0.1:${API_PORT} -> Chrome CDP ${CDP_PORT}`);
});
