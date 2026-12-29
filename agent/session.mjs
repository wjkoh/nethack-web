/**
 * High-level NetHack 5.0.1 WASM session manager designed for AI agents.
 * Translates raw winweb binary frames into token-efficient structured JSON
 * observations enriched with canonical NetHack 5.0.1 tile names from our manifest.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import {
  WEB_OP,
  WEB_REQ,
  MG_FLAGS,
  BL_FIELD,
  WEB_TILE_NONE,
  SAB_STATE_IDX,
  SAB_LEN_IDX,
  SAB_PAYLOAD_BYTE_OFFSET,
  SAB_STATE,
  decodeCommandBatch,
} from "../engine/js/protocol.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const LOCAL_WASM_JS = path.resolve(REPO_ROOT, "engine/out/nethack.js");
const TRACKED_WASM_JS = path.resolve(REPO_ROOT, "web/public/wasm/nethack.js");
const DEFAULT_WASM_JS = fs.existsSync(LOCAL_WASM_JS) ? LOCAL_WASM_JS : TRACKED_WASM_JS;
const WORKER_FILE = path.resolve(REPO_ROOT, "engine/test/worker.mjs");
const CATALOG_PATH = path.resolve(REPO_ROOT, "assets/manifest/nethack-5.0.1-catalog.json");

const BL_COND_BITS = [
  [0x00000001, "BareHanded"],
  [0x00000002, "Blind"],
  [0x00000004, "Busy"],
  [0x00000008, "Confused"],
  [0x00000010, "Deaf"],
  [0x00000020, "ElfIron"],
  [0x00000040, "Flying"],
  [0x00000080, "FoodPois"],
  [0x00000100, "GlowHands"],
  [0x00000200, "Grabbed"],
  [0x00000400, "Hallucinating"],
  [0x00000800, "Held"],
  [0x00001000, "Icy"],
  [0x00002000, "InLava"],
  [0x00004000, "Levitating"],
  [0x00008000, "Paralyzed"],
  [0x00010000, "Riding"],
  [0x00020000, "Sleeping"],
  [0x00040000, "Slimed"],
  [0x00080000, "Slippery"],
  [0x00100000, "Petrifying"],
  [0x00200000, "Strangled"],
  [0x00400000, "Stunned"],
  [0x00800000, "Submerged"],
  [0x01000000, "TerminallyIll"],
  [0x02000000, "Tethered"],
  [0x04000000, "Trapped"],
  [0x08000000, "Unconscious"],
  [0x10000000, "WoundedLegs"],
  [0x20000000, "Holding"],
];

let tileLookupCache = null;
function getTileLookup() {
  if (tileLookupCache) return tileLookupCache;
  tileLookupCache = new Map();
  if (fs.existsSync(CATALOG_PATH)) {
    const raw = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
    for (const t of raw.tiles || []) {
      tileLookupCache.set(t.global_tile_id, {
        name: t.name,
        sheet: t.sheet,
        category: t.category,
      });
    }
  }
  return tileLookupCache;
}

export class NetHackAgentSession {
  constructor(id, argv, persistedFiles = null) {
    this.id = id;
    this.sab = new SharedArrayBuffer(64 * 1024);
    this.sabI32 = new Int32Array(this.sab);
    this.sabU8 = new Uint8Array(this.sab);

    this.mapWinId = null;
    this.invWinId = null;
    this.map = new Map(); // "x,y" -> glyph record
    this.status = new Map();
    this.condMask = 0;
    this.messages = [];
    this.turnMessages = [];
    this.menus = new Map();
    this.inventory = [];
    this.heroTelem = null;
    this.currentReq = null;
    this.reqWaiters = [];
    this.exited = false;
    this.exitInfo = null;
    this.exitPromise = new Promise((resolve, reject) => {
      this._resolveExit = resolve;
      this._rejectExit = reject;
    });

    this.worker = new Worker(WORKER_FILE, {
      workerData: {
        wasmJsPath: DEFAULT_WASM_JS,
        sab: this.sab,
        argv,
        persistedFiles,
      },
    });

    this.worker.on("message", (msg) => {
      if (msg.type === "flush") {
        const events = decodeCommandBatch(msg.bytes);
        this._applyEvents(events);
      } else if (msg.type === "input_req") {
        this.currentReq = msg;
        if (this.reqWaiters.length > 0) {
          const resolve = this.reqWaiters.shift();
          resolve(msg);
        }
      } else if (msg.type === "exit") {
        this.exited = true;
        this.exitInfo = msg;
        this.currentReq = null;
        this._resolveExit(msg);
        while (this.reqWaiters.length > 0) {
          this.reqWaiters.shift()({ type: "exited", info: msg });
        }
      } else if (msg.type === "error") {
        this.exited = true;
        this._rejectExit(new Error(msg.message));
      }
    });

    this.worker.on("error", (err) => {
      this.exited = true;
      this._rejectExit(err);
    });
  }

  _applyEvents(events) {
    for (const ev of events) {
      switch (ev.op) {
        case WEB_OP.CREATE_WIN:
          if (ev.type === 3) this.mapWinId = ev.winid; // NHW_MAP
          if (ev.type === 4 && this.mapWinId !== null && this.invWinId === null) {
            this.invWinId = ev.winid; // WIN_INVEN is the first NHW_MENU created after WIN_MAP
          }
          break;
        case WEB_OP.CLEAR_WIN:
          if (ev.winid === this.mapWinId) this.map.clear();
          break;
        case WEB_OP.PRINT_GLYPH:
          this.map.set(`${ev.x},${ev.y}`, ev);
          break;
        case WEB_OP.PUTSTR:
          if (ev.text && ev.text.trim()) {
            this.messages.push(ev.text);
            if (this.messages.length > 100) this.messages.shift();
            this.turnMessages.push(ev.text);
          }
          break;
        case WEB_OP.STATUS_FIELD:
          this.status.set(ev.fldIdx, ev.value.trim());
          break;
        case WEB_OP.STATUS_COND:
          this.condMask = ev.mask >>> 0;
          break;
        case WEB_OP.MENU_START:
          this.menus.set(ev.winid, { prompt: "", items: [] });
          break;
        case WEB_OP.MENU_ITEM: {
          const m = this.menus.get(ev.winid);
          if (m) m.items.push(ev);
          break;
        }
        case WEB_OP.MENU_END: {
          const m = this.menus.get(ev.winid);
          if (m) {
            m.prompt = ev.prompt;
            if (ev.winid === this.invWinId) {
              this.inventory = m.items
                .filter((it) => it.text && it.text.trim())
                .map((it) => ({
                  id: it.id,
                  slot: it.accel ? String.fromCharCode(it.accel) : null,
                  text: it.text,
                  tileId: it.tileId === WEB_TILE_NONE ? null : it.tileId,
                }));
            }
          }
          break;
        }
        case WEB_OP.HERO_TELEM:
          this.heroTelem = ev;
          break;
        default:
          break;
      }
    }
  }

  async waitNextPrompt(timeoutMs = 10000) {
    if (this.exited) return { type: "exited", info: this.exitInfo };
    if (this.currentReq) return this.currentReq;
    return await Promise.race([
      new Promise((resolve) => this.reqWaiters.push(resolve)),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Timed out waiting for NetHack prompt")), timeoutMs)
      ),
    ]);
  }

  _sendReply(bytes) {
    this.currentReq = null;
    this.sabU8.set(bytes, SAB_PAYLOAD_BYTE_OFFSET);
    Atomics.store(this.sabI32, SAB_LEN_IDX, bytes.byteLength);
    Atomics.store(this.sabI32, SAB_STATE_IDX, SAB_STATE.READY);
    Atomics.notify(this.sabI32, SAB_STATE_IDX, 1);
  }

  sendKey(ch) {
    const code = typeof ch === "string" ? ch.charCodeAt(0) : ch;
    const buf = new ArrayBuffer(4);
    new DataView(buf).setInt32(0, code, true);
    this._sendReply(new Uint8Array(buf));
  }

  sendLine(str) {
    this._sendReply(new TextEncoder().encode(str));
  }

  sendMenuSelection(items) {
    if (!items || items.length === 0) {
      const buf = new ArrayBuffer(4);
      new DataView(buf).setInt32(0, 0, true);
      this._sendReply(new Uint8Array(buf));
      return;
    }
    const buf = new ArrayBuffer(4 + items.length * 8);
    const dv = new DataView(buf);
    dv.setInt32(0, items.length, true);
    for (let i = 0; i < items.length; i++) {
      dv.setUint32(4 + i * 8, items[i].id >>> 0, true);
      dv.setInt32(8 + i * 8, items[i].qty ?? -1, true);
    }
    this._sendReply(new Uint8Array(buf));
  }

  sendMenuCancel() {
    const buf = new ArrayBuffer(4);
    new DataView(buf).setInt32(0, -1, true);
    this._sendReply(new Uint8Array(buf));
  }

  async bootToPlay(wantTutorial = false) {
    for (let step = 0; step < 30; step++) {
      const req = await this.waitNextPrompt();
      if (req.type === "exited") break;
      if (req.reqType === WEB_REQ.POSKEY) break;
      if (req.reqType === WEB_REQ.SELECT_MENU) {
        const how = req.arg1;
        const menu = this.menus.get(req.arg0);
        if (how === 0) {
          this.sendMenuSelection([]);
        } else {
          const selectable = (menu?.items || []).filter((it) => it.id !== 0);
          const target = selectable.find((it) =>
            wantTutorial
              ? it.text.toLowerCase().includes("do a tutorial")
              : it.text.toLowerCase().includes("just start play")
          );
          const pick = target || selectable[0];
          if (pick) this.sendMenuSelection([{ id: pick.id, qty: -1 }]);
          else this.sendMenuCancel();
        }
      } else if (req.reqType === WEB_REQ.YN) {
        const q = (req.str0 || "").toLowerCase();
        if (q.includes("pick your character")) this.sendKey("n");
        else this.sendKey(req.arg0 || "y");
      } else if (req.reqType === WEB_REQ.WAIT_DISPLAY || req.reqType === WEB_REQ.GETCH) {
        this.sendKey(" ");
      } else {
        break;
      }
    }
    return this.getObservation();
  }

  async sendKeys(keys) {
    this.turnMessages = [];
    const chars = Array.from(keys);
    let stepsExecuted = 0;

    for (const ch of chars) {
      const req = await this.waitNextPrompt();
      if (req.type === "exited") break;
      if (req.reqType === WEB_REQ.POSKEY || req.reqType === WEB_REQ.GETCH) {
        this.sendKey(ch);
        stepsExecuted++;
        await this.waitNextPrompt();
      } else {
        // Stop sequence cleanly so the agent sees the interrupting prompt
        break;
      }
    }
    return {
      steps_executed: stepsExecuted,
      observation: this.getObservation(),
    };
  }

  async respondPrompt({ answer, menu_item_id, menu_qty = -1, cancel = false }) {
    this.turnMessages = [];
    const req = await this.waitNextPrompt();
    if (req.type === "exited") return this.getObservation();

    if (req.reqType === WEB_REQ.SELECT_MENU) {
      if (cancel) {
        this.sendMenuCancel();
      } else if (req.arg1 === 0) {
        this.sendMenuSelection([]);
      } else if (typeof menu_item_id === "number") {
        this.sendMenuSelection([{ id: menu_item_id, qty: menu_qty }]);
      } else if (typeof answer === "string" && answer.length > 0) {
        const menu = this.menus.get(req.arg0);
        const low = answer.toLowerCase();
        const match = (menu?.items || []).find(
          (it) =>
            it.id !== 0 &&
            ((it.accel && String.fromCharCode(it.accel) === answer) ||
              it.text.toLowerCase().includes(low))
        );
        if (match) this.sendMenuSelection([{ id: match.id, qty: menu_qty }]);
        else this.sendMenuCancel();
      } else {
        this.sendMenuSelection([]);
      }
    } else if (req.reqType === WEB_REQ.GETLIN) {
      this.sendLine(cancel ? "\x1b" : String(answer ?? ""));
    } else if (req.reqType === WEB_REQ.YN) {
      const ch = cancel ? "\x1b" : String(answer || String.fromCharCode(req.arg0 || 110))[0];
      this.sendKey(ch);
    } else {
      const ch = cancel ? "\x1b" : String(answer || " ")[0];
      this.sendKey(ch);
    }

    await this.waitNextPrompt();
    return this.getObservation();
  }

  async saveAndExport() {
    this.turnMessages = [];
    for (let i = 0; i < 12 && !this.exited; i++) {
      const req = await this.waitNextPrompt();
      if (req.type === "exited") break;
      if (req.reqType === WEB_REQ.POSKEY) this.sendKey("S");
      else if (req.reqType === WEB_REQ.YN) this.sendKey("y");
      else this.sendKey(" ");
    }
    const exitInfo = await this.exitPromise;
    const files = {};
    for (const [k, arr] of Object.entries(exitInfo.savedFiles || {})) {
      files[k] = Buffer.from(arr).toString("base64");
    }
    await this.terminate();
    return { exit_code: exitInfo.code, saved_files_base64: files };
  }

  getObservation(includeFullMap = false) {
    const lookup = getTileLookup();
    let hero = null;
    let minX = 79;
    let maxX = 1;
    let minY = 20;
    let maxY = 0;

    for (const g of this.map.values()) {
      if ((g.mgFlags & MG_FLAGS.HERO) !== 0) hero = g;
      const isEmpty = (g.mgFlags & (MG_FLAGS.NOTHING | MG_FLAGS.UNEXPL)) !== 0 || g.ttyChar === 32;
      if (!isEmpty) {
        if (g.x < minX) minX = g.x;
        if (g.x > maxX) maxX = g.x;
        if (g.y < minY) minY = g.y;
        if (g.y > maxY) maxY = g.y;
      }
    }
    if (!hero && this.heroTelem) {
      hero = { x: this.heroTelem.ux, y: this.heroTelem.uy };
    }

    if (includeFullMap || minX > maxX) {
      minX = 1;
      maxX = 79;
      minY = 0;
      maxY = 20;
    }

    const rows = [];
    for (let y = minY; y <= maxY; y++) {
      let line = "";
      for (let x = minX; x <= maxX; x++) {
        const g = this.map.get(`${x},${y}`);
        const ch = g && g.ttyChar >= 32 && g.ttyChar < 127 ? String.fromCharCode(g.ttyChar) : " ";
        line += ch;
      }
      rows.push(line.replace(/\s+$/, ""));
    }

    const nearby = [];
    for (const g of this.map.values()) {
      if (g === hero) continue;
      if (g.fgTile === WEB_TILE_NONE) continue;
      const meta = lookup.get(g.fgTile);
      if (!meta) continue;
      const interesting =
        meta.sheet === "monsters" ||
        meta.sheet === "objects" ||
        (meta.sheet === "other" &&
          [
            "doors_bars_trees",
            "stairs_and_ladders",
            "dungeon_furniture",
            "traps",
            "liquids_elemental_drawbridges",
          ].includes(meta.category));
      if (!interesting) continue;

      const dx = hero ? g.x - hero.x : 0;
      const dy = hero ? g.y - hero.y : 0;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      nearby.push({
        x: g.x,
        y: g.y,
        dx,
        dy,
        dist,
        symbol: g.ttyChar >= 32 && g.ttyChar < 127 ? String.fromCharCode(g.ttyChar) : "?",
        name: meta.name,
        kind: meta.sheet,
        category: meta.category,
        is_pet: (g.mgFlags & MG_FLAGS.PET) !== 0,
        is_statue: (g.mgFlags & MG_FLAGS.STATUE) !== 0,
        is_corpse: (g.mgFlags & MG_FLAGS.CORPSE) !== 0,
        is_pile: (g.mgFlags & MG_FLAGS.OBJPILE) !== 0,
      });
    }
    nearby.sort((a, b) => a.dist - b.dist);

    const conditions = BL_COND_BITS.filter(([bit]) => (this.condMask & bit) !== 0).map(([, name]) => name);

    let pendingPrompt = null;
    if (this.currentReq) {
      const r = this.currentReq;
      const reqName = Object.entries(WEB_REQ).find(([, v]) => v === r.reqType)?.[0] || "UNKNOWN";
      pendingPrompt = { type: reqName };
      if (r.reqType === WEB_REQ.YN) {
        pendingPrompt.question = r.str0;
        pendingPrompt.choices = r.str1;
        pendingPrompt.default = r.arg0 ? String.fromCharCode(r.arg0) : "";
      } else if (r.reqType === WEB_REQ.GETLIN) {
        pendingPrompt.question = r.str0;
      } else if (r.reqType === WEB_REQ.SELECT_MENU) {
        const menu = this.menus.get(r.arg0);
        pendingPrompt.winid = r.arg0;
        pendingPrompt.how = r.arg1 === 0 ? "PICK_NONE" : r.arg1 === 1 ? "PICK_ONE" : "PICK_ANY";
        pendingPrompt.prompt = menu?.prompt || "";
        pendingPrompt.items = (menu?.items || []).map((it) => ({
          id: it.id,
          accel: it.accel ? String.fromCharCode(it.accel) : null,
          text: it.text,
          selectable: it.id !== 0,
        }));
      }
    }

    return {
      session_id: this.id,
      exited: this.exited,
      hero: {
        title: this.status.get(BL_FIELD.TITLE) || "",
        x: hero ? hero.x : null,
        y: hero ? hero.y : null,
        hp: Number(this.status.get(BL_FIELD.HP) || 0),
        hp_max: Number(this.status.get(BL_FIELD.HPMAX) || 0),
        pw: Number(this.status.get(BL_FIELD.ENE) || 0),
        pw_max: Number(this.status.get(BL_FIELD.ENEMAX) || 0),
        ac: Number(this.status.get(BL_FIELD.AC) || 10),
        xp_level: Number(this.status.get(BL_FIELD.XP) || 1),
        gold: Number(this.status.get(BL_FIELD.GOLD) || 0),
        time: Number(this.status.get(BL_FIELD.TIME) || 0),
        dlvl: this.status.get(BL_FIELD.LEVELDESC) || "",
        hunger: this.status.get(BL_FIELD.HUNGER) || "",
        encumbrance: this.status.get(BL_FIELD.CAP) || "",
        conditions,
      },
      viewport_bounds: { min_x: minX, max_x: maxX, min_y: minY, max_y: maxY },
      ascii_map: rows.join("\n"),
      nearby_entities: nearby.slice(0, 40),
      inventory: this.inventory,
      turn_messages: this.turnMessages.slice(-15),
      pending_prompt: pendingPrompt,
    };
  }

  getSpectatorTiles() {
    const out = [];
    for (const g of this.map.values()) {
      const isEmpty = (g.mgFlags & (MG_FLAGS.NOTHING | MG_FLAGS.UNEXPL)) !== 0;
      if (isEmpty) continue;
      out.push([g.x, g.y, g.fgTile, g.bgTile]);
    }
    return out;
  }

  async terminate() {
    Atomics.store(this.sabI32, SAB_STATE_IDX, SAB_STATE.ABORT);
    Atomics.notify(this.sabI32, SAB_STATE_IDX, 1);
    await this.worker.terminate();
  }
}

export class SessionRegistry {
  constructor() {
    this.sessions = new Map();
  }

  async create({
    name = "Adventurer",
    role = "Valkyrie",
    race = "dwarf",
    gender = "female",
    alignment = "lawful",
    tutorial = false,
    saved_files_base64 = null,
  } = {}) {
    const id = crypto.randomBytes(4).toString("hex");
    let persisted = null;
    let argv = ["-u", name, "-p", role, "-r", race, "-g", gender, "-a", alignment];
    if (saved_files_base64) {
      persisted = {};
      for (const [k, b64] of Object.entries(saved_files_base64)) {
        persisted[k] = Array.from(Buffer.from(b64, "base64"));
      }
      argv = ["-u", name];
    }
    const session = new NetHackAgentSession(id, argv, persisted);
    this.sessions.set(id, session);
    const obs = await session.bootToPlay(Boolean(tutorial));
    return obs;
  }

  get(id) {
    const s = this.sessions.get(id);
    if (!s) throw new Error(`Unknown session_id: ${id}`);
    return s;
  }

  list() {
    return Array.from(this.sessions.values()).map((s) => ({
      session_id: s.id,
      exited: s.exited,
      title: s.status.get(BL_FIELD.TITLE) || "",
      dlvl: s.status.get(BL_FIELD.LEVELDESC) || "",
      hp: s.status.get(BL_FIELD.HP) || "",
      time: s.status.get(BL_FIELD.TIME) || "",
    }));
  }

  async close(id) {
    const s = this.sessions.get(id);
    if (!s) return false;
    await s.terminate();
    this.sessions.delete(id);
    return true;
  }

  async closeAll() {
    for (const s of this.sessions.values()) {
      await s.terminate();
    }
    this.sessions.clear();
  }
}
