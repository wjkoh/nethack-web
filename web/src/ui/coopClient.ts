/**
 * Browser-side client for the opt-in Human + AI Co-op MCP Bridge.
 *
 * The browser tab always owns the permission mode ("off" | "observe" | "suggest" | "coplay").
 * Any manual player input cancels pending AI overlays/relays immediately.
 */

import { BL_FIELD, WEB_REQ, WEB_TILE_NONE } from "../engine/protocol";
import { MAP_COLS, MAP_ROWS, type NetHackBrowserSession } from "../engine/session";
import { isCellHostile, isCellMonster } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";
import { formatTileDisplayName } from "./textParser";

export type CoopMode = "off" | "observe" | "suggest" | "coplay";

export interface CoopSuggestion {
  label: string;
  reason: string;
  keys: string;
  path?: Array<{ x: number; y: number }>;
  target?: { x: number; y: number };
}

export interface CoopVisibleSnapshot {
  hero: {
    name: string;
    title: string;
    dlvl: string;
    hp: number;
    hpMax: number;
    pw: number;
    pwMax: number;
    ac: number;
    gold: number;
    turn: number;
    x: number;
    y: number;
  };
  ascii_map: string;
  visible_entities: Array<{ name: string; x: number; y: number; hostile: boolean; dist: number }>;
  floor_items: string[];
  inventory: Array<{ slot: string; text: string }>;
  messages: string[];
  pending_prompt: { kind: string; title: string; choices?: string } | null;
}

export const COOP_DEFAULT_URL = "ws://127.0.0.1:4176/coop";
const COOP_URL_STORAGE_KEY = "nethack_web_coop_url_v1";

export function canCoopSuggest(mode: CoopMode): boolean {
  return mode === "suggest" || mode === "coplay";
}

export function canCoopExecute(mode: CoopMode): boolean {
  return mode === "coplay";
}

export function loadSavedCoopUrl(): string {
  try {
    const saved = localStorage.getItem(COOP_URL_STORAGE_KEY);
    if (saved && /^wss?:\/\//i.test(saved.trim())) return saved.trim();
  } catch {
    // ignore storage errors
  }
  return COOP_DEFAULT_URL;
}

export function saveCoopUrl(url: string): string {
  const cleaned = /^wss?:\/\//i.test(url.trim()) ? url.trim() : COOP_DEFAULT_URL;
  try {
    localStorage.setItem(COOP_URL_STORAGE_KEY, cleaned);
  } catch {
    // ignore
  }
  return cleaned;
}

/**
 * Build a fair-play visible-only snapshot from the live browser GameSession.
 * Never exposes unexplored cells or hidden dungeon data.
 */
export function buildCoopVisibleSnapshot(
  session: NetHackBrowserSession,
  heroName: string,
  atlas: AtlasMeta | null
): CoopVisibleSnapshot {
  const [hp, hpMax] = session.getHP();
  const [pw, pwMax] = session.getPw();
  const telem = session.heroTelem;

  let minX = MAP_COLS;
  let maxX = -1;
  let minY = MAP_ROWS;
  let maxY = -1;
  const entities: Array<{ name: string; x: number; y: number; hostile: boolean; dist: number }> = [];

  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      const cell = session.cells[y * MAP_COLS + x];
      if (!cell || !cell.seen) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (isCellMonster(cell) && !(x === session.heroX && y === session.heroY)) {
        const ch = cell.ttyChar > 32 ? String.fromCharCode(cell.ttyChar) : "";
        const rawName = atlas?.tiles[cell.fgTile]?.name || ch || "monster";
        entities.push({
          name: formatTileDisplayName(rawName),
          x,
          y,
          hostile: isCellHostile(cell),
          dist: Math.max(Math.abs(x - session.heroX), Math.abs(y - session.heroY)),
        });
      }
    }
  }

  entities.sort((a, b) => a.dist - b.dist);

  const lines: string[] = [];
  if (maxX >= minX && maxY >= minY) {
    for (let y = minY; y <= maxY; y++) {
      let row = "";
      for (let x = minX; x <= maxX; x++) {
        if (x === session.heroX && y === session.heroY) {
          row += "@";
          continue;
        }
        const cell = session.cells[y * MAP_COLS + x];
        if (!cell || !cell.seen || cell.fgTile === WEB_TILE_NONE) {
          row += " ";
        } else {
          row += cell.ttyChar > 32 && cell.ttyChar < 127 ? String.fromCharCode(cell.ttyChar) : ".";
        }
      }
      lines.push(row.replace(/\s+$/, ""));
    }
  }

  const req = session.currentReq;
  let pendingPrompt: CoopVisibleSnapshot["pending_prompt"] = null;
  if (req && req.reqType !== WEB_REQ.POSKEY && req.reqType !== WEB_REQ.GETCH) {
    const kind =
      req.reqType === WEB_REQ.YN
        ? "yn"
        : req.reqType === WEB_REQ.GETLIN
        ? "getlin"
        : req.reqType === WEB_REQ.SELECT_MENU
        ? "menu"
        : "display";
    pendingPrompt = {
      kind,
      title: req.str0 || "",
      choices: req.str1 || undefined,
    };
  }

  return {
    hero: {
      name: heroName,
      title: session.getStatusStr(BL_FIELD.TITLE, heroName),
      dlvl: session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1"),
      hp,
      hpMax,
      pw,
      pwMax,
      ac: telem ? telem.ac : session.getStatusNum(BL_FIELD.AC, 10),
      gold: telem ? telem.gold : session.getStatusNum(BL_FIELD.GOLD, 0),
      turn: telem ? telem.moves : session.getStatusNum(BL_FIELD.TIME, 1),
      x: session.heroX,
      y: session.heroY,
    },
    ascii_map: lines.join("\n"),
    visible_entities: entities.slice(0, 20),
    floor_items: session.floorItems.map((it) => it.name),
    inventory: session.inventory
      .filter((it) => it.accel > 32)
      .map((it) => ({ slot: String.fromCharCode(it.accel), text: it.text })),
    messages: session.messages.slice(-12),
    pending_prompt: pendingPrompt,
  };
}

export interface CoopClientCallbacks {
  getSnapshot: () => CoopVisibleSnapshot;
  onStatusChange: () => void;
  onSuggestion: (s: CoopSuggestion) => void;
  onExecuteKeys: (keys: string, reason: string) => void;
  onRespondPrompt: (answer: string | undefined, cancel: boolean) => void;
}

export class CoopBridgeClient {
  public mode: CoopMode = "off";
  public url: string = loadSavedCoopUrl();
  public connected = false;
  public lastStatusText = "Disconnected";
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private reconnectDelayMs = 2500;
  private hadErrorBeforeOpen = false;
  private pendingRpcTimers = new Set<number>();
  private cb: CoopClientCallbacks;

  constructor(cb: CoopClientCallbacks) {
    this.cb = cb;
  }

  public setUrl(url: string): void {
    this.url = saveCoopUrl(url);
    if (this.mode !== "off") {
      this.disconnectSocket();
      this.connectSocket();
    }
  }

  public setMode(mode: CoopMode): void {
    const prev = this.mode;
    this.mode = mode;
    if (mode === "off") {
      this.disconnectSocket();
      this.lastStatusText = "Off";
      this.cb.onStatusChange();
      return;
    }
    if (prev === "off" || !this.ws || this.ws.readyState > WebSocket.OPEN) {
      this.connectSocket();
    } else if (this.connected) {
      this.sendJson({ type: "mode", mode: this.mode, state: this.cb.getSnapshot() });
    }
    this.cb.onStatusChange();
  }

  public pushState(): void {
    if (!this.connected || this.mode === "off") return;
    this.sendJson({ type: "state", mode: this.mode, state: this.cb.getSnapshot() });
  }

  private sendJson(obj: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify(obj));
    } catch {
      // ignore send failures during socket teardown
    }
  }

  private disconnectSocket(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    for (const tid of this.pendingRpcTimers) {
      clearTimeout(tid);
    }
    this.pendingRpcTimers.clear();
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
    this.connected = false;
    this.hadErrorBeforeOpen = false;
  }

  private connectSocket(): void {
    this.disconnectSocket();
    if (this.mode === "off" || typeof WebSocket === "undefined") return;
    this.lastStatusText = "Connecting...";
    this.cb.onStatusChange();

    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.lastStatusText = "Invalid WS URL";
      this.cb.onStatusChange();
      return;
    }
    this.ws = ws;
    this.hadErrorBeforeOpen = false;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.connected = true;
      this.hadErrorBeforeOpen = false;
      this.reconnectDelayMs = 2500;
      this.lastStatusText = "Connected";
      this.sendJson({ type: "hello", mode: this.mode, state: this.cb.getSnapshot() });
      this.cb.onStatusChange();
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.type === "welcome") {
        this.sendJson({ type: "hello", mode: this.mode, state: this.cb.getSnapshot() });
        return;
      }
      if (msg.type === "rpc") {
        this.handleRpc(msg, ws);
      }
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      const wasConnected = this.connected;
      this.connected = false;
      this.ws = null;
      if (this.mode !== "off") {
        if (wasConnected || !this.hadErrorBeforeOpen) {
          this.lastStatusText = "Waiting for MCP server...";
        }
        this.cb.onStatusChange();
        const delay = this.reconnectDelayMs;
        this.reconnectDelayMs = Math.min(30000, Math.round(this.reconnectDelayMs * 1.6));
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          if (this.mode !== "off") this.connectSocket();
        }, delay);
      }
    };

    ws.onerror = () => {
      if (this.ws !== ws) return;
      if (!this.connected) this.hadErrorBeforeOpen = true;
      this.lastStatusText = "Bridge offline (run task mcp:coop)";
      this.cb.onStatusChange();
    };
  }

  private handleRpc(msg: Record<string, unknown>, originWs: WebSocket): void {
    const id = msg.id;
    const method = String(msg.method || "");
    const params = (msg.params && typeof msg.params === "object" ? msg.params : {}) as Record<string, unknown>;

    const replyOk = (result: unknown) => {
      if (this.ws !== originWs || this.mode === "off") return;
      const snap = this.cb.getSnapshot();
      this.sendJson({ type: "rpc_result", id, mode: this.mode, state: snap, result });
    };
    const replyErr = (error: string) => {
      if (this.ws !== originWs || this.mode === "off") return;
      this.sendJson({ type: "rpc_result", id, mode: this.mode, error });
    };

    if (method === "get_state") {
      replyOk(this.cb.getSnapshot());
      return;
    }

    if (method === "suggest") {
      if (!canCoopSuggest(this.mode)) {
        replyErr(`Browser is in ${this.mode} mode. Switch Co-op HUD pill to Suggest or Co-Play.`);
        return;
      }
      const suggestion: CoopSuggestion = {
        label: String(params.label || "AI Suggestion").slice(0, 80),
        reason: String(params.reason || "").slice(0, 220),
        keys: typeof params.keys === "string" ? params.keys.slice(0, 32) : "",
        path: Array.isArray(params.path) ? (params.path as Array<{ x: number; y: number }>) : undefined,
        target:
          params.target && typeof params.target === "object"
            ? (params.target as { x: number; y: number })
            : undefined,
      };
      this.cb.onSuggestion(suggestion);
      replyOk({ displayed: true, label: suggestion.label });
      return;
    }

    if (method === "act") {
      if (!canCoopExecute(this.mode)) {
        replyErr(`Browser is in ${this.mode} mode. Direct execution requires Co-Play mode.`);
        return;
      }
      const keys = String(params.keys || "");
      const reason = String(params.reason || "");
      this.cb.onExecuteKeys(keys, reason);
      // Give the WASM turn a brief tick to reflect updated state
      const tid = window.setTimeout(() => {
        this.pendingRpcTimers.delete(tid);
        if (this.ws !== originWs || this.mode === "off") return;
        replyOk({ executed: keys, state: this.cb.getSnapshot() });
      }, 120);
      this.pendingRpcTimers.add(tid);
      return;
    }

    if (method === "respond_prompt") {
      if (!canCoopExecute(this.mode)) {
        replyErr(`Browser is in ${this.mode} mode. Answering prompts requires Co-Play mode.`);
        return;
      }
      const answer = params.answer !== undefined ? String(params.answer) : undefined;
      const cancel = Boolean(params.cancel);
      this.cb.onRespondPrompt(answer, cancel);
      const tid = window.setTimeout(() => {
        this.pendingRpcTimers.delete(tid);
        if (this.ws !== originWs || this.mode === "off") return;
        replyOk({ answered: cancel ? "cancel" : answer ?? "", state: this.cb.getSnapshot() });
      }, 100);
      this.pendingRpcTimers.add(tid);
      return;
    }

    replyErr(`Unknown co-op RPC method: ${method}`);
  }
}
