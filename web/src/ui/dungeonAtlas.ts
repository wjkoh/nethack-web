import { WEB_TILE_NONE } from "../engine/protocol";
import type { MapCell } from "../engine/session";
import type { AtlasMeta } from "../render/webgl2";

export type AtlasBranchName =
  | "Main Dungeon"
  | "Gnomish Mines"
  | "Sokoban"
  | "Quest"
  | "Castle & Fort"
  | "Gehennom"
  | "Endgame Planes";

export interface AtlasStashSpot {
  key: string;
  kind: "floor" | "container";
  title: string;
  x?: number;
  y?: number;
  items: string[];
  updatedTurn: number;
}

export interface AtlasLevelRecord {
  dlvl: string;
  branch: AtlasBranchName;
  depthOrder: number;
  lastSeenTurn: number;
  features: string[];
  stashes: Record<string, AtlasStashSpot>;
}

export interface DungeonAtlasState {
  version: 1;
  hero: string;
  levels: Record<string, AtlasLevelRecord>;
}

export interface StashSearchHit {
  dlvl: string;
  branch: AtlasBranchName;
  spotTitle: string;
  kind: "floor" | "container";
  item: string;
  x?: number;
  y?: number;
  isCurrentLevel: boolean;
}

export function createEmptyAtlas(hero = "Astrid"): DungeonAtlasState {
  return { version: 1, hero, levels: {} };
}

export function parseDepthNumber(dlvl: string): number {
  const m = dlvl.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 999;
}

export function classifyDungeonBranch(dlvl: string, extraHint = ""): AtlasBranchName {
  const text = `${dlvl} ${extraHint}`.toLowerCase();
  if (/earth|air|fire|water|astral|plane/.test(text)) return "Endgame Planes";
  if (/gehennom|valley|orcus|vlad|asmodeus|baalz|juiblex|sanctum|wizard's tower|fake tower/.test(text)) {
    return "Gehennom";
  }
  if (/castle|fort ludios|medusa/.test(text)) return "Castle & Fort";
  if (/home\s*\d|locate|goal|quest/.test(text)) return "Quest";
  if (/soko/.test(text)) return "Sokoban";
  if (/mine/.test(text)) return "Gnomish Mines";
  return "Main Dungeon";
}

/**
 * Scan seen map cells on the current floor for notable static dungeon features
 * (altars, fountains, thrones, sinks, staircases, portals, shops).
 */
export function scanLevelFeaturesFromCells(
  cells: ReadonlyArray<MapCell>,
  meta: AtlasMeta | null,
  hasShopkeeper = false
): string[] {
  const found = new Set<string>();
  if (hasShopkeeper) found.add("Shop");
  if (!meta) return Array.from(found);

  for (const c of cells) {
    if (!c.seen) continue;
    for (const tid of [c.bgTile, c.fgTile]) {
      if (tid === WEB_TILE_NONE || tid >= meta.tileCount) continue;
      const n = meta.tiles[tid]?.name.toLowerCase() || "";
      if (!n) continue;
      if (n === "altar") found.add("Altar");
      else if (n === "fountain") found.add("Fountain");
      else if (n.includes("throne")) found.add("Throne");
      else if (n === "sink") found.add("Sink");
      else if (n.includes("staircase up") || n.includes("ladder up")) found.add("Stairs Up");
      else if (n.includes("staircase down") || n.includes("ladder down")) found.add("Stairs Down");
      else if (n.includes("magic portal")) found.add("Magic Portal");
      else if (n.includes("drawbridge")) found.add("Drawbridge");
    }
  }
  return Array.from(found);
}

function ensureLevel(
  state: DungeonAtlasState,
  dlvl: string,
  turn: number,
  extraHint = ""
): AtlasLevelRecord {
  const key = dlvl.trim() || "Dlvl:1";
  let rec = state.levels[key];
  if (!rec) {
    rec = {
      dlvl: key,
      branch: classifyDungeonBranch(key, extraHint),
      depthOrder: parseDepthNumber(key),
      lastSeenTurn: turn,
      features: [],
      stashes: {},
    };
    state.levels[key] = rec;
  } else {
    rec.lastSeenTurn = Math.max(rec.lastSeenTurn, turn);
    if (extraHint && rec.branch === "Main Dungeon") {
      const upgraded = classifyDungeonBranch(key, extraHint);
      if (upgraded !== "Main Dungeon") rec.branch = upgraded;
    }
  }
  return rec;
}

export function updateAtlasLevelFeatures(
  state: DungeonAtlasState,
  dlvl: string,
  features: ReadonlyArray<string>,
  turn: number
): void {
  if (!dlvl.trim()) return;
  const rec = ensureLevel(state, dlvl, turn, features.includes("Drawbridge") ? "castle" : "");
  const merged = new Set(rec.features);
  for (const f of features) merged.add(f);
  rec.features = Array.from(merged);
}

/**
 * Record (or clear when empty) the visible floor items at (x, y) on `dlvl`.
 */
export function recordFloorStash(
  state: DungeonAtlasState,
  dlvl: string,
  x: number,
  y: number,
  itemNames: ReadonlyArray<string>,
  turn: number
): void {
  if (!dlvl.trim()) return;
  const rec = ensureLevel(state, dlvl, turn);
  const key = `floor:${x},${y}`;
  const cleaned = itemNames.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    delete rec.stashes[key];
    return;
  }
  rec.stashes[key] = {
    key,
    kind: "floor",
    title: `Floor (${x}, ${y})`,
    x,
    y,
    items: cleaned,
    updatedTurn: turn,
  };
}

/**
 * Record contents observed inside a container (chest, box, sack, bag) on `dlvl`.
 */
export function recordContainerStash(
  state: DungeonAtlasState,
  dlvl: string,
  containerTitle: string,
  itemNames: ReadonlyArray<string>,
  turn: number,
  coords?: { x: number; y: number }
): void {
  if (!dlvl.trim() || !containerTitle.trim()) return;
  const rec = ensureLevel(state, dlvl, turn);
  const norm = containerTitle.trim();
  const key = coords ? `box:${coords.x},${coords.y}:${norm.toLowerCase()}` : `box:${norm.toLowerCase()}`;
  const cleaned = itemNames.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    delete rec.stashes[key];
    return;
  }
  rec.stashes[key] = {
    key,
    kind: "container",
    title: norm,
    x: coords?.x,
    y: coords?.y,
    items: cleaned,
    updatedTurn: turn,
  };
}

/**
 * Search every recorded floor pile and container across all visited dungeon levels.
 */
export function searchStashLedger(
  state: DungeonAtlasState,
  query: string,
  currentDlvl = "",
  extraTextFn?: (item: string, spotTitle: string, dlvl: string) => string
): StashSearchHit[] {
  const q = query.trim().toLowerCase();
  const hits: StashSearchHit[] = [];
  for (const rec of Object.values(state.levels)) {
    const isCur = rec.dlvl === currentDlvl;
    for (const spot of Object.values(rec.stashes)) {
      for (const item of spot.items) {
        const extra = extraTextFn ? extraTextFn(item, spot.title, rec.dlvl).toLowerCase() : "";
        if (
          !q ||
          item.toLowerCase().includes(q) ||
          spot.title.toLowerCase().includes(q) ||
          rec.dlvl.toLowerCase().includes(q) ||
          extra.includes(q)
        ) {
          hits.push({
            dlvl: rec.dlvl,
            branch: rec.branch,
            spotTitle: spot.title,
            kind: spot.kind,
            item,
            x: spot.x,
            y: spot.y,
            isCurrentLevel: isCur,
          });
        }
      }
    }
  }
  hits.sort((a, b) => {
    if (a.isCurrentLevel !== b.isCurrentLevel) return a.isCurrentLevel ? -1 : 1;
    const da = parseDepthNumber(a.dlvl);
    const db = parseDepthNumber(b.dlvl);
    if (da !== db) return da - db;
    return a.item.localeCompare(b.item);
  });
  return hits;
}

const ATLAS_STORAGE_PREFIX = "nethack_web_atlas_v1_";

function atlasStorageKey(hero: string): string {
  const norm = hero.trim().toLowerCase() || "adventurer";
  return `${ATLAS_STORAGE_PREFIX}${encodeURIComponent(norm)}`;
}

export function saveAtlasToStorage(state: DungeonAtlasState): void {
  try {
    localStorage.setItem(atlasStorageKey(state.hero), JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadAtlasFromStorage(hero: string): DungeonAtlasState {
  try {
    const raw =
      localStorage.getItem(atlasStorageKey(hero)) ??
      localStorage.getItem(`${ATLAS_STORAGE_PREFIX}${hero.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`);
    if (raw) {
      const parsed = JSON.parse(raw) as DungeonAtlasState;
      if (parsed && parsed.version === 1 && parsed.levels) {
        return parsed;
      }
    }
  } catch {
    // ignore parse errors
  }
  return createEmptyAtlas(hero);
}
