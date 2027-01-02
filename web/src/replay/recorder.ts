import { BL_FIELD, WEB_TILE_NONE, type MonsterTelem } from "../engine/protocol";
import { MAP_COLS, MAP_ROWS, type MapCell, type NetHackBrowserSession } from "../engine/session";
import { classifyReplayBeat } from "./director";
import type {
  ReplayCalloutSnap,
  ReplayCellTuple,
  ReplayFile,
  ReplayFrame,
  ReplayMonsterTuple,
  ReplayZapSnap,
} from "./types";

const IDB_NAME = "nethack_web_replays_v1";
const IDB_STORE = "active";
const KEYFRAME_INTERVAL = 120;
const MAX_FRAMES = 60000;

interface ShadowCell {
  fgTile: number;
  bgTile: number;
  ttyChar: number;
  color: number;
  mgFlags: number;
  visBits: number;
}

function makeEmptyShadow(): ShadowCell[] {
  const arr: ShadowCell[] = new Array(MAP_COLS * MAP_ROWS);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = { fgTile: WEB_TILE_NONE, bgTile: WEB_TILE_NONE, ttyChar: 32, color: 7, mgFlags: 0, visBits: 0 };
  }
  return arr;
}

function openReplayDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Always-on continuous turn-delta & input recorder.
 * Captures every turn directly from NetHackBrowserSession with near-zero overhead,
 * persists across `.nhsav` save/reload sessions in IndexedDB, and exports/imports `.nhrep`.
 */
export class ReplayRecorder {
  public heroName = "Adventurer";
  public frames: ReplayFrame[] = [];
  public maxFrames = MAX_FRAMES;
  private shadow: ShadowCell[] = makeEmptyShadow();
  private lastCaptureAt = 0;
  private lastLevelEpoch = -1;
  private lastTurn = -1;
  private lastHeroX = -1;
  private lastHeroY = -1;
  private lastHp = -1;
  private pendingInput: string | undefined;
  private pendingMessages: string[] = [];
  private pendingCallouts: ReplayCalloutSnap[] = [];
  private pendingZaps: ReplayZapSnap[] = [];
  private createdAt = new Date().toISOString();
  private unsavedCount = 0;
  private persisting = false;
  private sessionGen = 0;

  public reset(heroName: string): void {
    this.sessionGen++;
    this.heroName = heroName || "Adventurer";
    this.frames = [];
    this.shadow = makeEmptyShadow();
    this.lastCaptureAt = 0;
    this.lastLevelEpoch = -1;
    this.lastTurn = -1;
    this.lastHeroX = -1;
    this.lastHeroY = -1;
    this.lastHp = -1;
    this.pendingInput = undefined;
    this.pendingMessages = [];
    this.pendingCallouts = [];
    this.pendingZaps = [];
    this.createdAt = new Date().toISOString();
    this.unsavedCount = 0;
  }

  public recordInput(input: string): void {
    if (!input) return;
    this.pendingInput = input.slice(0, 48);
  }

  public recordMessage(text: string): void {
    const clean = text.trim();
    if (!clean) return;
    if (/^Restoring save file|^Velkommen|^Welcome back to NetHack|^Saving\.\.\.$/i.test(clean)) return;
    if (this.pendingMessages.length < 8) {
      this.pendingMessages.push(clean);
    }
  }

  public recordCallout(c: ReplayCalloutSnap): void {
    if (this.pendingCallouts.length < 10) {
      this.pendingCallouts.push(c);
    }
  }

  public recordZap(z: ReplayZapSnap): void {
    if (this.pendingZaps.length < 16) {
      this.pendingZaps.push(z);
    }
  }

  /**
   * Capture a continuous replay frame whenever the game state advances (turn,
   * hero position, HP, level, messages, callouts, or zap beams).
   */
  public captureIfChanged(session: NetHackBrowserSession, nowMs: number): boolean {
    if (!session.running || session.heroX < 0 || session.heroY < 0) return false;
    // Skip blank pre-restore / boot frames before any dungeon tile has been drawn
    let hasSeenTile = false;
    for (let i = 0; i < session.cells.length; i++) {
      if (session.cells[i].seen || session.cells[i].visible) {
        hasSeenTile = true;
        break;
      }
    }
    if (!hasSeenTile) return false;

    const turn = Number((session.status.get(BL_FIELD.TIME) ?? "0").replace(/[^0-9]/g, "")) || 0;
    const [hp, hpMax] = session.getHP();
    const [pw, pwMax] = session.getPw();
    const dlvl = (session.status.get(BL_FIELD.LEVELDESC) ?? "Dlvl:1").trim();
    const ac = Number(session.status.get(BL_FIELD.AC) ?? "10") || 0;
    const gold = Number((session.status.get(BL_FIELD.GOLD) ?? "0").replace(/[^0-9]/g, "")) || 0;
    const xpLvl = Number(session.status.get(BL_FIELD.XP) ?? "1") || 1;
    const hunger = (session.status.get(BL_FIELD.HUNGER) ?? "").trim();
    const heroTitle = (session.status.get(BL_FIELD.TITLE) ?? this.heroName).trim();

    const stateChanged =
      this.frames.length === 0 ||
      turn !== this.lastTurn ||
      session.heroX !== this.lastHeroX ||
      session.heroY !== this.lastHeroY ||
      hp !== this.lastHp ||
      session.levelEpoch !== this.lastLevelEpoch ||
      this.pendingMessages.length > 0 ||
      this.pendingCallouts.length > 0 ||
      this.pendingZaps.length > 0;

    if (!stateChanged) return false;

    // If a player reloaded an earlier .nhsav checkpoint (turn went backwards),
    // prune the discarded future branch so the replay stays strictly chronological.
    if (this.frames.length > 0 && turn > 0 && turn < this.lastTurn) {
      while (this.frames.length > 0 && this.frames[this.frames.length - 1].turn >= turn) {
        this.frames.pop();
      }
      this.shadow = makeEmptyShadow();
      this.lastLevelEpoch = -1;
    }

    // Rolling retention window: when marathon runs exceed maxFrames (60,000), drop the oldest
    // chunk up to the next keyframe so later endgame floors (Elemental & Astral Planes) are never lost.
    if (this.frames.length >= this.maxFrames) {
      const targetDrop = Math.max(1, Math.floor(this.maxFrames * 0.05));
      let cutIdx = -1;
      for (let i = targetDrop; i < this.frames.length; i++) {
        if (this.frames[i].keyframe) {
          cutIdx = i;
          break;
        }
      }
      if (cutIdx > 0) {
        this.frames.splice(0, cutIdx);
      } else {
        // Fallback when no later keyframe exists: reconstruct full dungeon state at targetDrop before splicing
        const tmpView = createReplaySessionView();
        reconstructSessionViewAt(this.frames, targetDrop, tmpView);
        const fullCells: ReplayCellTuple[] = [];
        for (let ci = 0; ci < tmpView.cells.length; ci++) {
          const c = tmpView.cells[ci];
          const visBits = (c.seen ? 1 : 0) | (c.visible ? 2 : 0);
          if (c.seen || c.visible || c.bgTile !== WEB_TILE_NONE || c.fgTile !== WEB_TILE_NONE) {
            fullCells.push([ci, c.fgTile, c.bgTile, c.ttyChar, c.color, c.mgFlags, visBits]);
          }
        }
        this.frames.splice(0, targetDrop);
        if (this.frames.length > 0) {
          this.frames[0] = { ...this.frames[0], keyframe: true, cells: fullCells };
        }
      }
    }

    const isKeyframe =
      this.frames.length === 0 ||
      session.levelEpoch !== this.lastLevelEpoch ||
      this.frames.length % KEYFRAME_INTERVAL === 0;

    const cellTuples: ReplayCellTuple[] = [];
    for (let idx = 0; idx < session.cells.length; idx++) {
      const c = session.cells[idx];
      const visBits = (c.seen ? 1 : 0) | (c.visible ? 2 : 0);
      const s = this.shadow[idx];
      const changed =
        s.fgTile !== c.fgTile ||
        s.bgTile !== c.bgTile ||
        s.ttyChar !== c.ttyChar ||
        s.color !== c.color ||
        s.mgFlags !== c.mgFlags ||
        s.visBits !== visBits;

      if (isKeyframe) {
        if (c.seen || c.visible || c.bgTile !== WEB_TILE_NONE || c.fgTile !== WEB_TILE_NONE) {
          cellTuples.push([idx, c.fgTile, c.bgTile, c.ttyChar, c.color, c.mgFlags, visBits]);
        }
      } else if (changed) {
        cellTuples.push([idx, c.fgTile, c.bgTile, c.ttyChar, c.color, c.mgFlags, visBits]);
      }

      if (changed) {
        s.fgTile = c.fgTile;
        s.bgTile = c.bgTile;
        s.ttyChar = c.ttyChar;
        s.color = c.color;
        s.mgFlags = c.mgFlags;
        s.visBits = visBits;
      }
    }

    const monsters: ReplayMonsterTuple[] = [];
    for (const m of session.monsters.values()) {
      monsters.push([m.m_id, m.x, m.y, m.hp, m.hpmax, m.level, m.flags]);
    }

    const dtMs = this.lastCaptureAt > 0 ? Math.max(16, Math.min(5000, Math.round(nowMs - this.lastCaptureAt))) : 120;
    const prevFrame = this.frames.length > 0 ? this.frames[this.frames.length - 1] : null;
    const baseFrame: Omit<ReplayFrame, "beat" | "caption"> = {
      seq: this.frames.length,
      dtMs,
      ...(this.pendingInput ? { input: this.pendingInput } : {}),
      turn,
      dlvl,
      levelEpoch: session.levelEpoch,
      heroTitle,
      heroX: session.heroX,
      heroY: session.heroY,
      prevHeroX: prevFrame && prevFrame.levelEpoch === session.levelEpoch ? prevFrame.heroX : session.heroX,
      prevHeroY: prevFrame && prevFrame.levelEpoch === session.levelEpoch ? prevFrame.heroY : session.heroY,
      hp,
      hpMax,
      pw,
      pwMax,
      ac,
      gold,
      xpLvl,
      condMask: session.condMask,
      hunger,
      ...(isKeyframe ? { keyframe: true } : {}),
      cells: cellTuples,
      monsters,
      ...(this.pendingMessages.length > 0 ? { messages: this.pendingMessages } : {}),
      ...(this.pendingCallouts.length > 0 ? { callouts: this.pendingCallouts } : {}),
      ...(this.pendingZaps.length > 0 ? { zaps: this.pendingZaps } : {}),
    };

    const { beat, caption } = classifyReplayBeat(prevFrame, baseFrame);
    const frame: ReplayFrame = {
      ...baseFrame,
      beat,
      ...(caption ? { caption } : {}),
    };

    this.frames.push(frame);
    this.lastCaptureAt = nowMs;
    this.lastLevelEpoch = session.levelEpoch;
    this.lastTurn = turn;
    this.lastHeroX = session.heroX;
    this.lastHeroY = session.heroY;
    this.lastHp = hp;
    this.pendingInput = undefined;
    this.pendingMessages = [];
    this.pendingCallouts = [];
    this.pendingZaps = [];
    this.unsavedCount++;

    if (this.unsavedCount >= 30) {
      this.unsavedCount = 0;
      void this.persistToIndexedDb();
    }
    return true;
  }

  public toReplayFile(): ReplayFile {
    return {
      format: "nethack-web-replay",
      version: 1,
      engine: "NetHack-5.0.1",
      hero: this.heroName,
      createdAt: this.createdAt,
      updatedAt: new Date().toISOString(),
      frames: this.frames,
    };
  }

  public loadReplayFile(file: ReplayFile): void {
    if (!file || file.format !== "nethack-web-replay" || file.version !== 1 || !Array.isArray(file.frames)) {
      throw new Error("Invalid .nhrep replay file");
    }
    this.reset(typeof file.hero === "string" && file.hero.trim() ? file.hero : "Adventurer");
    this.createdAt = typeof file.createdAt === "string" && file.createdAt ? file.createdAt : this.createdAt;
    // Validate frame shapes, strip legacy blank Turn 0 boot frames, and cap at maxFrames
    const validFrames: ReplayFrame[] = [];
    for (const raw of file.frames) {
      if (!raw || typeof raw !== "object") continue;
      if (!Array.isArray(raw.cells) || !Array.isArray(raw.monsters)) continue;
      if (
        !Number.isFinite(raw.turn) ||
        !Number.isFinite(raw.heroX) ||
        !Number.isFinite(raw.heroY) ||
        !Number.isFinite(raw.hp) ||
        !Number.isFinite(raw.hpMax)
      ) {
        continue;
      }
      if (raw.turn === 0 && raw.cells.length === 0) continue;
      validFrames.push(raw);
    }
    if (validFrames.length > this.maxFrames) {
      const drop = validFrames.length - this.maxFrames;
      const tmpView = createReplaySessionView();
      reconstructSessionViewAt(validFrames, drop, tmpView);
      const fullCells: ReplayCellTuple[] = [];
      for (let ci = 0; ci < tmpView.cells.length; ci++) {
        const c = tmpView.cells[ci];
        const visBits = (c.seen ? 1 : 0) | (c.visible ? 2 : 0);
        if (c.seen || c.visible || c.bgTile !== WEB_TILE_NONE || c.fgTile !== WEB_TILE_NONE) {
          fullCells.push([ci, c.fgTile, c.bgTile, c.ttyChar, c.color, c.mgFlags, visBits]);
        }
      }
      this.frames = validFrames.slice(drop);
      if (this.frames.length > 0 && !this.frames[0].keyframe) {
        this.frames[0] = { ...this.frames[0], keyframe: true, cells: fullCells };
      }
    } else {
      this.frames = validFrames;
    }
    if (this.frames.length > 0) {
      const last = this.frames[this.frames.length - 1];
      this.lastTurn = last.turn;
      this.lastLevelEpoch = last.levelEpoch;
      this.lastHeroX = last.heroX;
      this.lastHeroY = last.heroY;
      this.lastHp = last.hp;
      // Rebuild shadow buffer at end of loaded replay so continued recording diffs cleanly
      const view = createReplaySessionView();
      reconstructSessionViewAt(this.frames, this.frames.length - 1, view);
      for (let i = 0; i < view.cells.length; i++) {
        const c = view.cells[i];
        this.shadow[i] = {
          fgTile: c.fgTile,
          bgTile: c.bgTile,
          ttyChar: c.ttyChar,
          color: c.color,
          mgFlags: c.mgFlags,
          visBits: (c.seen ? 1 : 0) | (c.visible ? 2 : 0),
        };
      }
    }
  }

  public async persistToIndexedDb(): Promise<void> {
    if (typeof indexedDB === "undefined" || this.frames.length === 0 || this.persisting) return;
    this.persisting = true;
    const gen = this.sessionGen;
    const snapshot = this.toReplayFile();
    let db: IDBDatabase | null = null;
    try {
      db = await openReplayDb();
      if (gen !== this.sessionGen) return;
      await new Promise<void>((resolve, reject) => {
        const tx = db!.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(snapshot, "latest");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("IDB write error"));
        tx.onabort = () => reject(tx.error ?? new Error("IDB write aborted"));
      });
    } catch {
      // Ignore storage quota errors gracefully
    } finally {
      db?.close();
      this.persisting = false;
    }
  }

  public async restoreFromIndexedDb(expectedHero?: string): Promise<boolean> {
    if (typeof indexedDB === "undefined") return false;
    let db: IDBDatabase | null = null;
    try {
      db = await openReplayDb();
      const saved = await new Promise<ReplayFile | undefined>((resolve, reject) => {
        const tx = db!.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get("latest");
        req.onsuccess = () => resolve(req.result as ReplayFile | undefined);
        req.onerror = () => reject(req.error ?? new Error("IDB read error"));
        tx.onabort = () => reject(tx.error ?? new Error("IDB read aborted"));
      });
      if (!saved || saved.format !== "nethack-web-replay" || saved.version !== 1 || !saved.frames?.length) {
        return false;
      }
      if (expectedHero && saved.hero && saved.hero !== expectedHero) return false;
      this.loadReplayFile(saved);
      return true;
    } catch {
      return false;
    } finally {
      db?.close();
    }
  }
}

/** Serialize a ReplayFile to compact gzipped bytes (or plain JSON UTF-8 if CompressionStream unavailable). */
export async function encodeReplayBlob(file: ReplayFile): Promise<{ blob: Blob; ext: string }> {
  const json = JSON.stringify(file);
  if (typeof CompressionStream !== "undefined") {
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
    const buf = await new Response(stream).arrayBuffer();
    return { blob: new Blob([buf], { type: "application/gzip" }), ext: "nhrep.gz" };
  }
  return { blob: new Blob([json], { type: "application/json" }), ext: "nhrep.json" };
}

/** Parse either gzipped `.nhrep.gz` or plain JSON `.nhrep` file bytes. */
export async function decodeReplayBytes(bytes: Uint8Array): Promise<ReplayFile> {
  const isGzip = bytes.byteLength >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  let text: string;
  if (isGzip) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Compressed .nhrep.gz replays require browser DecompressionStream support.");
    }
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const stream = new Blob([ab]).stream().pipeThrough(new DecompressionStream("gzip"));
    text = await new Response(stream).text();
  } else {
    text = new TextDecoder().decode(bytes);
  }
  const parsed = JSON.parse(text) as ReplayFile;
  if (!parsed || parsed.format !== "nethack-web-replay" || parsed.version !== 1 || !Array.isArray(parsed.frames)) {
    throw new Error("Unrecognized replay format");
  }
  return parsed;
}

/**
 * Minimal read-only session duck-type consumed by WebGL2DungeonRenderer.render().
 * Allows replaying recorded turns straight through the real WebGL2 shader renderer!
 */
export interface ReplaySessionView {
  running: boolean;
  cells: MapCell[];
  monsters: Map<number, MonsterTelem>;
  heroX: number;
  heroY: number;
  prevHeroX: number;
  prevHeroY: number;
  heroStepAt: number;
  levelEpoch: number;
  condMask: number;
  heroTelem: null;
  hpCur: number;
  hpMax: number;
  pwCur: number;
  pwMax: number;
  getCell(x: number, y: number): MapCell | undefined;
  getHP(): [number, number];
  getPw(): [number, number];
}

export function createReplaySessionView(): ReplaySessionView {
  const cells: MapCell[] = [];
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      cells.push({
        x,
        y,
        fgTile: WEB_TILE_NONE,
        bgTile: WEB_TILE_NONE,
        ttyChar: 32,
        color: 7,
        mgFlags: 0,
        seen: false,
        visible: false,
      });
    }
  }
  const view: ReplaySessionView = {
    running: true,
    cells,
    monsters: new Map<number, MonsterTelem>(),
    heroX: 40,
    heroY: 10,
    prevHeroX: 40,
    prevHeroY: 10,
    heroStepAt: 0,
    levelEpoch: 0,
    condMask: 0,
    heroTelem: null,
    hpCur: 16,
    hpMax: 16,
    pwCur: 1,
    pwMax: 1,
    getCell(x: number, y: number) {
      if (x < 0 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return undefined;
      return cells[y * MAP_COLS + x];
    },
    getHP(): [number, number] {
      return [view.hpCur, view.hpMax];
    },
    getPw(): [number, number] {
      return [view.pwCur, view.pwMax];
    },
  };
  return view;
}

function clearCells(cells: MapCell[]): void {
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    c.fgTile = WEB_TILE_NONE;
    c.bgTile = WEB_TILE_NONE;
    c.ttyChar = 32;
    c.color = 7;
    c.mgFlags = 0;
    c.seen = false;
    c.visible = false;
  }
}

export function applyReplayFrameToView(frame: ReplayFrame, view: ReplaySessionView, simNowMs = 0): void {
  if (frame.keyframe) {
    clearCells(view.cells);
  }
  for (const [idx, fg, bg, ch, col, mg, visBits] of frame.cells) {
    const c = view.cells[idx];
    if (!c) continue;
    c.fgTile = fg;
    c.bgTile = bg;
    c.ttyChar = ch;
    c.color = col;
    c.mgFlags = mg;
    c.seen = (visBits & 1) !== 0;
    c.visible = (visBits & 2) !== 0;
  }
  view.monsters.clear();
  for (const [m_id, x, y, hp, hpmax, level, flags] of frame.monsters) {
    view.monsters.set(m_id, { m_id, x, y, hp, hpmax, level, flags, name: "" });
  }
  view.prevHeroX = frame.prevHeroX;
  view.prevHeroY = frame.prevHeroY;
  view.heroX = frame.heroX;
  view.heroY = frame.heroY;
  view.heroStepAt = simNowMs;
  view.levelEpoch = frame.levelEpoch;
  view.condMask = frame.condMask;
  view.hpCur = frame.hp;
  view.hpMax = frame.hpMax;
  view.pwCur = frame.pw;
  view.pwMax = frame.pwMax;
}

/** Reconstruct exact dungeon state at any target frame index using nearest preceding keyframe. */
export function reconstructSessionViewAt(
  frames: readonly ReplayFrame[],
  targetIndex: number,
  view: ReplaySessionView,
  simNowMs = 0
): void {
  if (frames.length === 0) return;
  const clamped = Math.max(0, Math.min(frames.length - 1, targetIndex));
  let start = clamped;
  while (start > 0 && !frames[start].keyframe) start--;
  clearCells(view.cells);
  for (let i = start; i <= clamped; i++) {
    applyReplayFrameToView(frames[i], view, simNowMs);
  }
}
