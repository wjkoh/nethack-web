import { WEB_TILE_NONE } from "../engine/protocol";
import { MAP_COLS, MAP_ROWS, type MapCell } from "../engine/session";
import { findPathAStar, isTelemetryMonsterRevealed, type GridPoint } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";

export type TileHazardKind = "trap" | "door" | null;

export interface HoverPathPoint {
  x: number;
  y: number;
  hazard: TileHazardKind;
}

export interface AimRayPoint {
  x: number;
  y: number;
  bounced: boolean;
  hitMonster: boolean;
  hitHero: boolean;
}

export interface AimRayPreview {
  originX: number;
  originY: number;
  dx: number;
  dy: number;
  points: AimRayPoint[];
  bounced: boolean;
  selfHitWarning: boolean;
  firstTarget: { x: number; y: number; name: string } | null;
}

function getEffectiveTerrainName(cell: MapCell, meta: AtlasMeta | null): string {
  if (!cell.seen || !meta) return "";
  let tid = cell.fgTile;
  if ((cell.fgTile === WEB_TILE_NONE || cell.fgTile < 1272) && cell.bgTile !== WEB_TILE_NONE) {
    const bgName = meta.tiles[cell.bgTile]?.name.toLowerCase() || "";
    if (bgName && bgName !== "stone" && bgName !== "unexplored" && bgName !== "nothing") {
      tid = cell.bgTile;
    }
  }
  return tid !== WEB_TILE_NONE ? meta.tiles[tid]?.name.toLowerCase() || "" : "";
}

function classifyTileIdHazard(tid: number, meta: AtlasMeta): TileHazardKind {
  if (tid === WEB_TILE_NONE) return null;
  const t = meta.tiles[tid];
  if (!t) return null;
  const n = t.name.toLowerCase();
  if (n.includes("closed door")) return "door";
  if (
    (t.sheet === "other" && n.includes("trap")) ||
    n === "pit" ||
    n === "spiked pit" ||
    n === "hole" ||
    n === "web" ||
    n === "land mine" ||
    n === "squeaky board" ||
    n.includes("lava") ||
    n === "pool" ||
    n === "water" ||
    n.includes("cloud")
  ) {
    return "trap";
  }
  return null;
}

/**
 * Resolve which tile layer (`bgTile` vs `fgTile`) actually holds the cell's
 * hazard so Misclick Guardrails always show the true hazard name (e.g. Molten
 * Lava, Bear Trap, Water) instead of a placeholder `bgTile` like `unexplored`.
 */
export function resolveCellHazardTile(
  cell: MapCell | null | undefined,
  meta: AtlasMeta | null
): { kind: Exclude<TileHazardKind, null>; tileId: number; rawName: string } | null {
  if (!cell || !cell.seen || !meta) return null;
  const bgKind = classifyTileIdHazard(cell.bgTile, meta);
  if (bgKind) {
    return { kind: bgKind, tileId: cell.bgTile, rawName: meta.tiles[cell.bgTile]?.name || "" };
  }
  const fgKind = classifyTileIdHazard(cell.fgTile, meta);
  if (fgKind) {
    return { kind: fgKind, tileId: cell.fgTile, rawName: meta.tiles[cell.fgTile]?.name || "" };
  }
  return null;
}

/**
 * Classify whether a seen cell contains a known floor hazard (trap/pit/lava/water)
 * or a closed door so Hover A* Path Preview and Misclick Guardrails can warn the player.
 */
export function classifyCellHazard(cell: MapCell | null | undefined, meta: AtlasMeta | null): TileHazardKind {
  return resolveCellHazardTile(cell, meta)?.kind ?? null;
}

/**
 * True when a seen cell has a known dungeon trap in `bgTile` that is currently
 * visually occluded by an item or actor in `fgTile` (e.g., dropped arrows/spears
 * sitting on top of a Castle trap door).
 */
export function isMaskedTrapCell(cell: MapCell | null | undefined, meta: AtlasMeta | null): boolean {
  if (!cell || !cell.seen || !meta) return false;
  if (cell.bgTile === WEB_TILE_NONE || cell.fgTile === WEB_TILE_NONE || cell.fgTile === cell.bgTile) {
    return false;
  }
  const t = meta.tiles[cell.bgTile];
  if (!t || t.sheet !== "other") return false;
  const n = t.name.toLowerCase();
  return (
    n.includes("trap") ||
    n === "pit" ||
    n === "spiked pit" ||
    n === "hole" ||
    n === "web" ||
    n === "land mine" ||
    n === "squeaky board"
  );
}

/**
 * Compute an annotated A* hover path preview from hero to hovered tile.
 * Returns [] when hovering hero, unseen/solid tiles, or unreachable destinations.
 */
export function buildHoverPathPreview(
  cells: ReadonlyArray<MapCell>,
  start: GridPoint,
  goal: GridPoint,
  meta: AtlasMeta | null,
  maxSteps = 28
): HoverPathPoint[] {
  if (start.x === goal.x && start.y === goal.y) return [];
  if (goal.x < 1 || goal.x >= MAP_COLS || goal.y < 0 || goal.y >= MAP_ROWS) return [];
  const goalCell = cells[goal.y * MAP_COLS + goal.x];
  if (!goalCell || !goalCell.seen) return [];

  const path = findPathAStar(cells, start, goal, meta, false, false);
  if (path.length === 0 || path.length > maxSteps) return [];

  return path.map((pt) => {
    const cell = cells[pt.y * MAP_COLS + pt.x];
    return {
      x: pt.x,
      y: pt.y,
      hazard: classifyCellHazard(cell, meta),
    };
  });
}

function isRayWallCell(cells: ReadonlyArray<MapCell>, x: number, y: number, meta: AtlasMeta | null): boolean {
  if (x < 1 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return true;
  const cell = cells[y * MAP_COLS + x];
  if (!cell || !cell.seen) return true;
  const n = getEffectiveTerrainName(cell, meta);
  if (n) {
    if (
      n === "stone" ||
      n === "unexplored" ||
      n === "nothing" ||
      n.includes("wall") ||
      n.includes("closed door") ||
      n.includes("closed drawbridge") ||
      n === "tree"
    ) {
      return true;
    }
    return false;
  }
  const ch = cell.ttyChar;
  return ch === 32 || ch === 45 || ch === 124 || ch === 43; // space, '-', '|', '+'
}

/**
 * Trace a NetHack line-of-fire trajectory along (dx, dy), including exact orthogonal and
 * diagonal wall reflections for wand/spell rays and flagging self-hit bounce danger.
 */
export function traceLineOfFire(
  cells: ReadonlyArray<MapCell>,
  startX: number,
  startY: number,
  dxIn: number,
  dyIn: number,
  meta: AtlasMeta | null,
  opts?: {
    maxRange?: number;
    allowBounce?: boolean;
    monsters?: Iterable<{ x: number; y: number; flags: number; name?: string }>;
  }
): AimRayPreview | null {
  const sx = Math.sign(dxIn);
  const sy = Math.sign(dyIn);
  if (sx === 0 && sy === 0) return null;

  const maxRange = opts?.maxRange ?? 10;
  const allowBounce = opts?.allowBounce ?? true;
  const monMap = new Map<string, { name: string }>();
  if (opts?.monsters) {
    for (const m of opts.monsters) {
      const idx = m.y * MAP_COLS + m.x;
      const cell = idx >= 0 && idx < cells.length ? cells[idx] : null;
      if (isTelemetryMonsterRevealed(cell)) {
        monMap.set(`${m.x},${m.y}`, { name: m.name || "monster" });
      }
    }
  }

  let cx = startX;
  let cy = startY;
  let dx = sx;
  let dy = sy;
  let bounced = false;
  let selfHitWarning = false;
  let firstTarget: { x: number; y: number; name: string } | null = null;
  const points: AimRayPoint[] = [];

  for (let step = 0; step < maxRange; step++) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (isRayWallCell(cells, nx, ny, meta)) {
      if (!allowBounce || bounced) break;
      bounced = true;
      if (dx === 0 || dy === 0) {
        dx = -dx;
        dy = -dy;
      } else {
        const horizWall = isRayWallCell(cells, cx, cy + dy, meta);
        const vertWall = isRayWallCell(cells, cx + dx, cy, meta);
        if (horizWall && !vertWall) {
          dy = -dy;
        } else if (vertWall && !horizWall) {
          dx = -dx;
        } else {
          dx = -dx;
          dy = -dy;
        }
      }
      const rx = cx + dx;
      const ry = cy + dy;
      if (isRayWallCell(cells, rx, ry, meta)) break;
      cx = rx;
      cy = ry;
    } else {
      cx = nx;
      cy = ny;
    }

    const hitHero = cx === startX && cy === startY;
    if (hitHero) selfHitWarning = true;
    const mon = monMap.get(`${cx},${cy}`) || null;
    if (mon && !firstTarget) {
      firstTarget = { x: cx, y: cy, name: mon.name };
    }
    points.push({
      x: cx,
      y: cy,
      bounced,
      hitMonster: Boolean(mon),
      hitHero,
    });
  }

  return {
    originX: startX,
    originY: startY,
    dx: sx,
    dy: sy,
    points,
    bounced,
    selfHitWarning,
    firstTarget,
  };
}
