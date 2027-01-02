import {
  WEB_OP,
  WEB_REQ,
  WEB_MON,
  MG_FLAGS,
  BL_FIELD,
  WEB_TILE_NONE,
  SAB_STATE_IDX,
  SAB_LEN_IDX,
  SAB_PAYLOAD_BYTE_OFFSET,
  SAB_STATE,
  decodeCommandBatch,
  type FloorItemTelem,
  type GlyphEvent,
  type HeroTelemEvent,
  type InputRequest,
  type MenuItemEvent,
  type MonsterTelem,
} from "./protocol";
import { rewriteIdentifyPrinv } from "../ui/textParser";

export interface MapCell {
  x: number;
  y: number;
  fgTile: number;
  bgTile: number;
  ttyChar: number;
  color: number;
  mgFlags: number;
  seen: boolean;
  visible: boolean;
}

export interface MenuState {
  winid: number;
  prompt: string;
  items: MenuItemEvent[];
}

export interface TextWindowState {
  winid: number;
  lines: string[];
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  bornAt: number;
}

export interface ZapEffectEvent {
  x: number;
  y: number;
  tileId: number;
  kind: "beam" | "explosion" | "shield" | "projectile";
  label: string;
  color: string;
  seq: number;
}

/**
 * Classify NetHack 5.0.1 transient zap beam, shield reflection, and explosion tiles
 * emitted during tmp_at(DISP_BEAM/DISP_FLASH) so the renderer can animate them across
 * frames and the UI knows a visible ray fired even when tmp_at(DISP_END) clears the cell
 * before the next animation frame.
 */
export function classifyZapTile(
  tileId: number
): Omit<ZapEffectEvent, "x" | "y" | "tileId" | "seq"> | null {
  if (tileId >= 1350 && tileId <= 1353) return { kind: "beam", label: "magic missile", color: "#78b4ff" };
  if (tileId >= 1354 && tileId <= 1357) return { kind: "beam", label: "bolt of fire", color: "#ff6b24" };
  if (tileId >= 1358 && tileId <= 1361) return { kind: "beam", label: "bolt of cold", color: "#94f4ff" };
  if (tileId >= 1362 && tileId <= 1365) return { kind: "beam", label: "sleep ray", color: "#c88aff" };
  if (tileId >= 1366 && tileId <= 1369) return { kind: "beam", label: "death ray", color: "#ff2e4c" };
  if (tileId >= 1370 && tileId <= 1373) return { kind: "beam", label: "bolt of lightning", color: "#ffe270" };
  if (tileId >= 1374 && tileId <= 1377) return { kind: "beam", label: "cloud of poison gas", color: "#8df26b" };
  if (tileId >= 1378 && tileId <= 1381) return { kind: "beam", label: "bolt of acid", color: "#b6ff3b" };
  if (tileId === 1382) return { kind: "beam", label: "digging beam", color: "#ffbe55" };
  if (tileId === 1383) return { kind: "beam", label: "flash of light", color: "#fff4c4" };
  if (tileId >= 1386 && tileId <= 1389) return { kind: "shield", label: "magical reflection", color: "#78f4ff" };
  if (tileId >= 1400 && tileId <= 1408) return { kind: "explosion", label: "dark blast", color: "#c88aff" };
  if (tileId >= 1409 && tileId <= 1417) return { kind: "explosion", label: "noxious blast", color: "#8df26b" };
  if (tileId >= 1418 && tileId <= 1435) return { kind: "explosion", label: "splashing blast", color: "#4b83f2" };
  if (tileId >= 1436 && tileId <= 1444) return { kind: "explosion", label: "magical blast", color: "#78f4ff" };
  if (tileId >= 1445 && tileId <= 1453) return { kind: "explosion", label: "fiery explosion", color: "#ff6b24" };
  if (tileId >= 1454 && tileId <= 1462) return { kind: "explosion", label: "frosty blast", color: "#94f4ff" };
  return null;
}

export interface SessionCallbacks {
  onUpdate: () => void;
  onMessage?: (text: string) => void;
  onZapEffect?: (effect: ZapEffectEvent) => void;
  onPrompt: (req: InputRequest | null) => void;
  onCallout: (callout: FloatingCallout) => void;
  onHeroStep: (fromX: number, fromY: number, toX: number, toY: number) => void;
  onExit: (code: number, savedFiles: Record<string, Uint8Array>) => void;
  onError: (msg: string) => void;
}

export interface TelemetryCallout {
  x: number;
  y: number;
  text: string;
  color: string;
}

const COND_ALERT_MAP: ReadonlyArray<readonly [number, string, string]> = [
  [0x04000000, "TRAPPED!", "#ff8c38"],
  [0x00000200, "GRABBED!", "#ff8c38"],
  [0x00000800, "HELD!", "#ff8c38"],
  [0x00000002, "BLIND!", "#ff5a6e"],
  [0x00000008, "CONFUSED!", "#ffbe55"],
  [0x00400000, "STUNNED!", "#ffbe55"],
  [0x00008000, "PARALYZED!", "#ff4760"],
  [0x00020000, "ASLEEP!", "#94b8ff"],
  [0x00000080, "FOOD POISON!", "#ff4760"],
  [0x00040000, "SLIMED!", "#8df26b"],
  [0x00100000, "PETRIFYING!", "#ff2e4c"],
  [0x00200000, "STRANGLED!", "#ff2e4c"],
  [0x00000400, "HALLUCINATING!", "#f28cff"],
  [0x00002000, "IN LAVA!", "#ff4760"],
  [0x00800000, "SUBMERGED!", "#2ce8f5"],
  [0x01000000, "ILLNESS!", "#ff4760"],
  [0x10000000, "WOUNDED LEGS!", "#ff8c38"],
];

const HUNGER_LABEL_TO_UHS: Readonly<Record<string, number>> = {
  satiated: 0,
  "": 1,
  "not hungry": 1,
  hungry: 2,
  weak: 3,
  fainting: 4,
  fainted: 5,
  starved: 6,
};

const CAP_LABEL_TO_CODE: Readonly<Record<string, number>> = {
  "": 0,
  unencumbered: 0,
  burdened: 1,
  stressed: 2,
  strained: 3,
  overtaxed: 4,
  overloaded: 5,
};

/**
 * Keep cached C-struct hero telemetry fresh during multi-turn travel, runs, and mid-turn prompts.
 * NetHack's botl.c emits WEB_OP.STATUS_FIELD every turn before returning to web_nh_poskey(), so
 * syncing those numeric and status fields in-place prevents the HUD (Turn, HP, Food, AC, Gold)
 * from lagging behind Event Chronicle during long travel or lava-flight sequences.
 */
export function syncHeroTelemFromStatusField(
  telem: HeroTelemEvent,
  fldIdx: number,
  rawValue: string
): void {
  const trimmed = rawValue.trim();
  const parseNum = (): number | null => {
    const m = trimmed.match(/-?\d+/);
    if (!m) return null;
    const n = Number(m[0]);
    return Number.isFinite(n) ? n : null;
  };
  switch (fldIdx) {
    case BL_FIELD.HP: {
      const n = parseNum();
      if (n !== null) telem.hp = n;
      break;
    }
    case BL_FIELD.HPMAX: {
      const n = parseNum();
      if (n !== null) telem.hpmax = n;
      break;
    }
    case BL_FIELD.ENE: {
      const n = parseNum();
      if (n !== null) telem.pw = n;
      break;
    }
    case BL_FIELD.ENEMAX: {
      const n = parseNum();
      if (n !== null) telem.pwmax = n;
      break;
    }
    case BL_FIELD.AC: {
      const n = parseNum();
      if (n !== null) telem.ac = n;
      break;
    }
    case BL_FIELD.GOLD: {
      const n = parseNum();
      if (n !== null) telem.gold = n;
      break;
    }
    case BL_FIELD.TIME: {
      const n = parseNum();
      if (n !== null) telem.moves = n;
      break;
    }
    case BL_FIELD.HUNGER: {
      const nextUhs = HUNGER_LABEL_TO_UHS[trimmed.toLowerCase()];
      if (nextUhs !== undefined && nextUhs !== telem.uhs) {
        telem.uhs = nextUhs;
        if (nextUhs === 0 && telem.uhunger < 950) telem.uhunger = 1000;
        else if (nextUhs === 1 && (telem.uhunger < 150 || telem.uhunger >= 1000)) telem.uhunger = 500;
        else if (nextUhs === 2 && telem.uhunger >= 150) telem.uhunger = 140;
        else if (nextUhs === 3 && telem.uhunger >= 50) telem.uhunger = 40;
        else if (nextUhs >= 4 && telem.uhunger > 10) telem.uhunger = 5;
      }
      break;
    }
    case BL_FIELD.CAP: {
      const nextCap = CAP_LABEL_TO_CODE[trimmed.toLowerCase()];
      if (nextCap !== undefined) telem.cap = nextCap;
      break;
    }
    default:
      break;
  }
}

/**
 * Pure diff of NetHack BL_CONDITION bitmask transitions.
 * Fires immediate floating alerts whenever the hero becomes trapped, blinded,
 * paralyzed, poisoned, petrifying, slimed, stunned, confused, held, etc.
 */
export function diffConditionMask(
  prevMask: number,
  nextMask: number,
  heroX: number,
  heroY: number
): TelemetryCallout[] {
  const gained = (nextMask >>> 0) & ~(prevMask >>> 0);
  if (gained === 0) return [];
  const out: TelemetryCallout[] = [];
  for (const [bit, label, color] of COND_ALERT_MAP) {
    if ((gained & bit) !== 0) {
      out.push({ x: heroX, y: heroY - 0.85, text: label, color });
    }
  }
  return out;
}

/**
 * Pure telemetry diff between consecutive monster snapshots.
 * Emits exact numeric damage (-N) and healing (+N) directly on the monster's tile.
 */
export function diffMonsterTelemetry(
  prev: ReadonlyMap<number, MonsterTelem>,
  next: ReadonlyArray<MonsterTelem>
): TelemetryCallout[] {
  const out: TelemetryCallout[] = [];
  for (const mon of next) {
    const old = prev.get(mon.m_id);
    if (!old) continue;
    const delta = mon.hp - old.hp;
    if (delta < 0) {
      const isPet = (mon.flags & WEB_MON.TAME) !== 0;
      out.push({
        x: mon.x,
        y: mon.y - 0.55,
        text: String(delta),
        color: isPet ? "#ff9c42" : "#ff5a6e",
      });
    } else if (delta >= 2) {
      out.push({
        x: mon.x,
        y: mon.y - 0.55,
        text: `+${delta}`,
        color: "#4cd964",
      });
    }
  }
  return out;
}

export const MAP_COLS = 80;
export const MAP_ROWS = 21;

export class NetHackBrowserSession {
  public readonly cells: MapCell[] = [];
  public readonly status = new Map<number, string>();
  public condMask = 0;
  public readonly messages: string[] = [];
  public readonly menus = new Map<number, MenuState>();
  public readonly textWindows = new Map<number, TextWindowState>();
  public readonly capturedDisclosures: string[] = [];
  public finalIdentifiedItems: MenuItemEvent[] = [];
  public finalIdentifiedContainers: Array<{ title: string; items: string[] }> = [];
  public finalAttributesLines: string[] = [];
  public finalVanquishedLines: string[] = [];
  public finalGenocidedLines: string[] = [];
  public finalConductLines: string[] = [];
  public exitBanner = "";
  public inventory: MenuItemEvent[] = [];
  public heroTelem: HeroTelemEvent | null = null;
  public readonly monsters = new Map<number, MonsterTelem>();
  public readonly monstersByPos = new Map<string, MonsterTelem>();
  public floorItems: FloorItemTelem[] = [];
  public heroX = 40;
  public heroY = 10;
  public prevHeroX = 40;
  public prevHeroY = 10;
  public heroStepAt = 0;
  public levelEpoch = 0;
  public renderRev = 0;
  public currentReq: InputRequest | null = null;
  public running = false;

  private worker: Worker | null = null;
  private sab: SharedArrayBuffer;
  private sabI32: Int32Array;
  private sabU8: Uint8Array;
  private mapWinId: number | null = null;
  private invWinId: number | null = null;
  private invWinBound = false;
  private identifyReplyActive = false;
  private lastCalloutHp: number | null = null;
  private calloutId = 1;
  private zapEffectSeq = 0;
  private batchTransientCoords = new Map<string, number>();
  private levelJustCleared = false;
  private readonly cb: SessionCallbacks;

  constructor(cb: SessionCallbacks) {
    this.cb = cb;
    this.sab = new SharedArrayBuffer(64 * 1024);
    this.sabI32 = new Int32Array(this.sab);
    this.sabU8 = new Uint8Array(this.sab);
    this.resetGrid();
  }

  private resetGrid(): void {
    this.cells.length = 0;
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        this.cells.push({
          x,
          y,
          fgTile: WEB_TILE_NONE,
          bgTile: WEB_TILE_NONE,
          ttyChar: 32,
          color: 7,
          mgFlags: MG_FLAGS.UNEXPL,
          seen: false,
          visible: false,
        });
      }
    }
  }

  public getCell(x: number, y: number): MapCell | null {
    if (x < 0 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return null;
    return this.cells[y * MAP_COLS + x];
  }

  public start(argv: string[], importedFiles?: Record<string, Uint8Array>): void {
    this.stop();
    this.resetGrid();
    this.status.clear();
    this.messages.length = 0;
    this.menus.clear();
    this.textWindows.clear();
    this.capturedDisclosures.length = 0;
    this.finalIdentifiedItems = [];
    this.finalIdentifiedContainers = [];
    this.finalAttributesLines = [];
    this.finalVanquishedLines = [];
    this.finalGenocidedLines = [];
    this.finalConductLines = [];
    this.exitBanner = "";
    this.inventory = [];
    this.heroTelem = null;
    this.monsters.clear();
    this.monstersByPos.clear();
    this.floorItems = [];
    this.condMask = 0;
    this.mapWinId = null;
    this.invWinId = null;
    this.invWinBound = false;
    this.identifyReplyActive = false;
    this.lastCalloutHp = null;
    this.heroX = 40;
    this.heroY = 10;
    this.prevHeroX = 40;
    this.prevHeroY = 10;
    this.heroStepAt = 0;
    this.levelJustCleared = true;
    this.levelEpoch = 0;
    this.currentReq = null;
    this.running = true;

    this.sab = new SharedArrayBuffer(64 * 1024);
    this.sabI32 = new Int32Array(this.sab);
    this.sabU8 = new Uint8Array(this.sab);

    const worker = new Worker(new URL("./nethack.worker.ts", import.meta.url), {
      type: "module",
    });
    this.worker = worker;

    worker.onmessage = (ev: MessageEvent) => {
      if (worker !== this.worker) return;
      const msg = ev.data;
      if (msg.type === "flush") {
        try {
          const events = decodeCommandBatch(msg.bytes as Uint8Array);
          this.applyEvents(events);
          this.renderRev++;
          this.cb.onUpdate();
        } catch (err) {
          this.stop();
          this.cb.onError(err instanceof Error ? err.message : String(err));
        }
      } else if (msg.type === "input_req") {
        this.currentReq = {
          reqType: msg.reqType,
          arg0: msg.arg0,
          arg1: msg.arg1,
          str0: msg.str0,
          str1: msg.str1,
        };
        this.cb.onPrompt(this.currentReq);
      } else if (msg.type === "exit") {
        this.running = false;
        this.currentReq = null;
        this.cb.onPrompt(null);
        this.cb.onExit(msg.code, msg.savedFiles || {});
      } else if (msg.type === "error") {
        this.running = false;
        this.currentReq = null;
        this.cb.onPrompt(null);
        this.cb.onError(msg.message);
      }
    };

    worker.onerror = (err) => {
      if (worker !== this.worker) return;
      this.running = false;
      this.currentReq = null;
      this.cb.onPrompt(null);
      this.cb.onError(err.message || "Worker crashed");
    };

    worker.postMessage({ type: "boot", sab: this.sab, argv, importedFiles });
  }

  public stop(): void {
    const hadReq = this.currentReq !== null;
    this.currentReq = null;
    if (this.worker) {
      const w = this.worker;
      this.worker = null;
      w.onmessage = null;
      w.onerror = null;
      Atomics.store(this.sabI32, SAB_STATE_IDX, SAB_STATE.ABORT);
      Atomics.notify(this.sabI32, SAB_STATE_IDX, 1);
      w.terminate();
    }
    this.running = false;
    if (hadReq) this.cb.onPrompt(null);
  }

  private updateHeroPosition(nx: number, ny: number, forceSnap = false): void {
    if (nx < 1 || nx >= MAP_COLS || ny < 0 || ny >= MAP_ROWS) return;
    if (this.heroX === nx && this.heroY === ny) return;
    const oldX = this.heroX;
    const oldY = this.heroY;
    const dist = Math.max(Math.abs(nx - oldX), Math.abs(ny - oldY));
    const snap = forceSnap || this.levelJustCleared || dist > 2;
    this.levelJustCleared = false;
    this.prevHeroX = snap ? nx : oldX;
    this.prevHeroY = snap ? ny : oldY;
    this.heroX = nx;
    this.heroY = ny;
    this.heroStepAt = performance.now();
    this.cb.onHeroStep(oldX, oldY, nx, ny);
  }

  public applyEvents(events: ReturnType<typeof decodeCommandBatch>): void {
    this.zapEffectSeq = 0;
    // Detect transient projectile flights (thrown daggers/arrows/darts written then erased in the same flush)
    const glyphCounts = new Map<string, number>();
    for (const ev of events) {
      if (ev.op === WEB_OP.PRINT_GLYPH) {
        const k = `${ev.x},${ev.y}`;
        glyphCounts.set(k, (glyphCounts.get(k) || 0) + 1);
      }
    }
    this.batchTransientCoords = glyphCounts;
    // Pre-sync authoritative C u.ux/u.uy from HERO_TELEM before processing PUTSTR / STATUS_COND
    // so bubbles and callouts anchor to the hero's NEW tile even when invisible, blind, or hidden!
    let latestHeroTelem: HeroTelemEvent | null = null;
    let effectiveMapWinId = this.mapWinId;
    for (const ev of events) {
      if (ev.op === WEB_OP.CREATE_WIN && ev.type === 3) {
        effectiveMapWinId = ev.winid;
      } else if (ev.op === WEB_OP.CLEAR_WIN && ev.winid === effectiveMapWinId) {
        this.levelJustCleared = true;
      } else if (ev.op === WEB_OP.HERO_TELEM) {
        latestHeroTelem = ev;
      }
    }
    if (latestHeroTelem) {
      this.updateHeroPosition(latestHeroTelem.ux, latestHeroTelem.uy);
    }

    for (const ev of events) {
      switch (ev.op) {
        case WEB_OP.CREATE_WIN:
          if (ev.type === 3) {
            this.mapWinId = ev.winid;
            this.invWinBound = false;
          }
          if (ev.type === 4 && this.mapWinId !== null && this.invWinId === null && !this.invWinBound) {
            this.invWinId = ev.winid;
            this.invWinBound = true;
          }
          // Both NHW_TEXT (5) and non-inventory NHW_MENU (4) can receive putstr() text (e.g. RIP tombstone, attributes, topten)
          if (ev.type === 5 || (ev.type === 4 && ev.winid !== this.invWinId)) {
            this.textWindows.set(ev.winid, { winid: ev.winid, lines: [] });
          }
          break;
        case WEB_OP.CLEAR_WIN:
          if (ev.winid === this.mapWinId) {
            this.resetGrid();
            this.monsters.clear();
            this.monstersByPos.clear();
            this.floorItems = [];
            if (!latestHeroTelem) this.levelJustCleared = true;
            this.levelEpoch++;
          } else {
            const tw = this.textWindows.get(ev.winid);
            if (tw) tw.lines.length = 0;
          }
          break;
        case WEB_OP.DESTROY_WIN: {
          const tw = this.textWindows.get(ev.winid);
          if (tw && tw.lines.length > 0) {
            const joined = tw.lines.join("\n").trim();
            if (joined) {
              this.capturedDisclosures.push(joined);
              if (this.capturedDisclosures.length > 8) this.capturedDisclosures.shift();
            }
          }
          if (ev.winid === this.invWinId) this.invWinId = null;
          if (ev.winid === this.mapWinId) this.mapWinId = null;
          this.menus.delete(ev.winid);
          this.textWindows.delete(ev.winid);
          break;
        }
        case WEB_OP.EXIT:
          if (ev.text && ev.text.trim()) {
            this.exitBanner = ev.text.trim();
          }
          break;
        case WEB_OP.PRINT_GLYPH:
          this.applyGlyph(ev);
          break;
        case WEB_OP.PUTSTR: {
          const tw = this.textWindows.get(ev.winid);
          if (tw) {
            tw.lines.push(ev.text);
          } else if (ev.text.trim()) {
            const low = ev.text.trim().toLowerCase();
            if (low.includes("maxplayers") || low.includes("sysconf")) break;
            const outText = this.identifyReplyActive ? (rewriteIdentifyPrinv(ev.text) ?? ev.text) : ev.text;
            this.messages.push(outText);
            if (this.messages.length > 80) this.messages.shift();
            this.maybeEmitCallout(outText);
            this.cb.onMessage?.(outText);
          }
          break;
        }
        case WEB_OP.STATUS_FIELD: {
          const val = ev.value.trim();
          this.status.set(ev.fldIdx, val);
          if (this.heroTelem) {
            syncHeroTelemFromStatusField(this.heroTelem, ev.fldIdx, val);
          }
          break;
        }
        case WEB_OP.STATUS_COND: {
          const prevMask = this.condMask;
          const nextMask = ev.mask >>> 0;
          this.condMask = nextMask;
          const condAlerts = diffConditionMask(prevMask, nextMask, this.heroX, this.heroY);
          const now = performance.now();
          for (const a of condAlerts) {
            this.cb.onCallout({
              id: this.calloutId++,
              x: a.x,
              y: a.y,
              text: a.text,
              color: a.color,
              bornAt: now,
            });
          }
          break;
        }
        case WEB_OP.MENU_START:
          this.menus.set(ev.winid, { winid: ev.winid, prompt: "", items: [] });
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
              this.inventory = m.items.filter((it) => it.text.trim().length > 0);
            }
          }
          break;
        }
        case WEB_OP.HERO_TELEM: {
          const prevHp = this.lastCalloutHp;
          this.heroTelem = ev;
          this.lastCalloutHp = ev.hp;
          this.updateHeroPosition(ev.ux, ev.uy);
          if (prevHp !== null) {
            const hpDelta = ev.hp - prevHp;
            if (hpDelta < 0) {
              this.cb.onCallout({
                id: this.calloutId++,
                x: ev.ux,
                y: ev.uy - 0.55,
                text: String(hpDelta),
                color: "#ff4760",
                bornAt: performance.now(),
              });
            } else if (hpDelta >= 2) {
              this.cb.onCallout({
                id: this.calloutId++,
                x: ev.ux,
                y: ev.uy - 0.55,
                text: `+${hpDelta}`,
                color: "#4cd964",
                bornAt: performance.now(),
              });
            }
          }
          break;
        }
        case WEB_OP.MON_LIST: {
          const diffs = diffMonsterTelemetry(this.monsters, ev.monsters);
          const now = performance.now();
          for (const d of diffs) {
            this.cb.onCallout({
              id: this.calloutId++,
              x: d.x,
              y: d.y,
              text: d.text,
              color: d.color,
              bornAt: now,
            });
          }
          this.monsters.clear();
          this.monstersByPos.clear();
          for (const m of ev.monsters) {
            this.monsters.set(m.m_id, m);
            this.monstersByPos.set(`${m.x},${m.y}`, m);
          }
          break;
        }
        case WEB_OP.FLOOR_ITEMS: {
          this.floorItems = ev.items;
          break;
        }
        default:
          break;
      }
    }
  }

  private applyGlyph(ev: GlyphEvent): void {
    const cell = this.getCell(ev.x, ev.y);
    if (!cell) return;
    cell.fgTile = ev.fgTile;
    cell.bgTile = ev.bgTile;
    cell.ttyChar = ev.ttyChar;
    cell.color = ev.color;
    cell.mgFlags = ev.mgFlags;

    const isVoid =
      (ev.mgFlags & (MG_FLAGS.UNEXPL | MG_FLAGS.NOTHING)) !== 0 ||
      ev.fgTile === 1272 + 197 ||
      ev.fgTile === 1272 + 198;
    cell.seen = !isVoid;

    if ((ev.mgFlags & MG_FLAGS.HERO) !== 0) {
      this.updateHeroPosition(ev.x, ev.y);
    }

    const zapFx = classifyZapTile(ev.fgTile);
    if (zapFx) {
      this.cb.onZapEffect?.({
        x: ev.x,
        y: ev.y,
        tileId: ev.fgTile,
        ...zapFx,
        seq: this.zapEffectSeq++,
      });
    } else if (
      ev.fgTile >= 789 &&
      ev.fgTile < 1272 &&
      (this.batchTransientCoords.get(`${ev.x},${ev.y}`) || 0) >= 2
    ) {
      this.cb.onZapEffect?.({
        x: ev.x,
        y: ev.y,
        tileId: ev.fgTile,
        kind: "projectile",
        label: "projectile",
        color: "#ffe270",
        seq: this.zapEffectSeq++,
      });
    }
  }

  private maybeEmitCallout(msg: string): void {
    const low = msg.toLowerCase();
    if (low.includes("misses") || low.includes("miss ")) {
      this.cb.onCallout({
        id: this.calloutId++,
        x: this.heroX,
        y: this.heroY - 0.6,
        text: "MISS!",
        color: "#ffcf56",
        bornAt: performance.now(),
      });
    } else if (low.includes("you kill")) {
      this.cb.onCallout({
        id: this.calloutId++,
        x: this.heroX,
        y: this.heroY - 0.65,
        text: "SLAIN!",
        color: "#ffbe55",
        bornAt: performance.now(),
      });
    } else if (low.includes("you hit") && !this.heroTelem) {
      this.cb.onCallout({
        id: this.calloutId++,
        x: this.heroX,
        y: this.heroY - 0.6,
        text: "HIT!",
        color: "#ff5a6e",
        bornAt: performance.now(),
      });
    } else if (low.includes("welcome to experience level")) {
      this.cb.onCallout({
        id: this.calloutId++,
        x: this.heroX,
        y: this.heroY - 0.8,
        text: "LEVEL UP!",
        color: "#2ce8f5",
        bornAt: performance.now(),
      });
    }
  }

  private sendRawReply(bytes: Uint8Array): void {
    if (!this.currentReq) return;
    const maxPayload = Math.max(0, this.sabU8.byteLength - SAB_PAYLOAD_BYTE_OFFSET);
    const payload = bytes.byteLength > maxPayload ? bytes.subarray(0, maxPayload) : bytes;
    this.sabU8.set(payload, SAB_PAYLOAD_BYTE_OFFSET);
    this.currentReq = null;
    this.cb.onPrompt(null);
    Atomics.store(this.sabI32, SAB_LEN_IDX, payload.byteLength);
    Atomics.store(this.sabI32, SAB_STATE_IDX, SAB_STATE.READY);
    Atomics.notify(this.sabI32, SAB_STATE_IDX, 1);
  }

  public sendKey(codeOrChar: number | string): void {
    if (!this.currentReq) return;
    const code = typeof codeOrChar === "string" ? codeOrChar.charCodeAt(0) : codeOrChar;
    if (!Number.isFinite(code) || code === 0) return;
    this.identifyReplyActive = false;
    const buf = new ArrayBuffer(4);
    new DataView(buf).setInt32(0, code, true);
    this.sendRawReply(new Uint8Array(buf));
  }

  public sendPosClick(x: number, y: number, mod = 1): void {
    if (!this.currentReq || this.currentReq.reqType !== WEB_REQ.POSKEY) return;
    this.identifyReplyActive = false;
    const buf = new ArrayBuffer(16);
    const dv = new DataView(buf);
    dv.setInt32(0, 0, true);
    dv.setInt32(4, x, true);
    dv.setInt32(8, y, true);
    dv.setInt32(12, mod, true);
    this.sendRawReply(new Uint8Array(buf));
  }

  public sendLine(text: string): void {
    if (!this.currentReq) return;
    this.identifyReplyActive = false;
    this.sendRawReply(new TextEncoder().encode(text));
  }

  public sendMenuSelection(items: Array<{ id: number; qty?: number }>): void {
    if (!this.currentReq) return;
    const prompt =
      this.currentReq.reqType === WEB_REQ.SELECT_MENU
        ? this.menus.get(this.currentReq.arg0)?.prompt || ""
        : "";
    this.identifyReplyActive = items.length > 0 && /\bidentify\b/i.test(prompt);
    if (items.length === 0) {
      const buf = new ArrayBuffer(4);
      new DataView(buf).setInt32(0, 0, true);
      this.sendRawReply(new Uint8Array(buf));
      return;
    }
    const maxItems = Math.max(0, Math.floor((this.sabU8.byteLength - SAB_PAYLOAD_BYTE_OFFSET - 4) / 8));
    const count = Math.min(items.length, maxItems);
    const buf = new ArrayBuffer(4 + count * 8);
    const dv = new DataView(buf);
    dv.setInt32(0, count, true);
    for (let i = 0; i < count; i++) {
      dv.setUint32(4 + i * 8, items[i].id >>> 0, true);
      dv.setInt32(8 + i * 8, items[i].qty ?? -1, true);
    }
    this.sendRawReply(new Uint8Array(buf));
  }

  public sendMenuCancel(): void {
    if (!this.currentReq) return;
    this.identifyReplyActive = false;
    const buf = new ArrayBuffer(4);
    new DataView(buf).setInt32(0, -1, true);
    this.sendRawReply(new Uint8Array(buf));
  }

  public getStatusNum(field: number, fallback = 0): number {
    const v = this.status.get(field);
    if (v === undefined || v === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  public getStatusStr(field: number, fallback = ""): string {
    return this.status.get(field) ?? fallback;
  }

  public getHP(): [number, number] {
    if (this.heroTelem) return [this.heroTelem.hp, this.heroTelem.hpmax];
    return [this.getStatusNum(BL_FIELD.HP, 16), this.getStatusNum(BL_FIELD.HPMAX, 16)];
  }

  public getPw(): [number, number] {
    if (this.heroTelem) return [this.heroTelem.pw, this.heroTelem.pwmax];
    return [this.getStatusNum(BL_FIELD.ENE, 1), this.getStatusNum(BL_FIELD.ENEMAX, 1)];
  }

  public getMonsterAt(x: number, y: number): MonsterTelem | null {
    return this.monstersByPos.get(`${x},${y}`) ?? null;
  }
}
