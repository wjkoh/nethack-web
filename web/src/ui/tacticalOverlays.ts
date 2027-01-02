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
  maxSteps = 28,
  forbidDiagonalSqueeze = false
): HoverPathPoint[] {
  if (start.x === goal.x && start.y === goal.y) return [];
  if (goal.x < 1 || goal.x >= MAP_COLS || goal.y < 0 || goal.y >= MAP_ROWS) return [];
  const goalCell = cells[goal.y * MAP_COLS + goal.x];
  if (!goalCell || !goalCell.seen) return [];

  const path = findPathAStar(cells, start, goal, meta, false, forbidDiagonalSqueeze);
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

/**
 * True only when `path` is non-empty and its first step is immediately adjacent
 * to the hero's current position (Chebyshev distance <= 1). Prevents drawing a
 * stale diagonal jump-back line if the hero moved without triggering mousemove.
 */
export function isHoverPathAlignedWithHero(
  path: ReadonlyArray<GridPoint>,
  heroX: number,
  heroY: number
): boolean {
  if (path.length === 0) return false;
  const first = path[0];
  return Math.max(Math.abs(first.x - heroX), Math.abs(first.y - heroY)) <= 1;
}

/**
 * Clamp a free-look camera pan offset relative to `(heroX, heroY)` so the camera
 * stays within the explored dungeon bounds (plus `margin` tiles) and never drifts
 * off into empty void.
 */
export function clampCameraPanOffset(
  cells: ReadonlyArray<MapCell>,
  heroX: number,
  heroY: number,
  panX: number,
  panY: number,
  margin = 3
): { panX: number; panY: number } {
  let minX = heroX;
  let maxX = heroX;
  let minY = heroY;
  let maxY = heroY;

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (!c || !c.seen) continue;
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }

  const boundMinX = Math.max(0, minX - margin);
  const boundMaxX = Math.min(MAP_COLS - 1, maxX + margin);
  const boundMinY = Math.max(0, minY - margin);
  const boundMaxY = Math.min(MAP_ROWS - 1, maxY + margin);

  const clampedCamX = Math.max(boundMinX, Math.min(boundMaxX, heroX + panX));
  const clampedCamY = Math.max(boundMinY, Math.min(boundMaxY, heroY + panY));
  return {
    panX: clampedCamX - heroX,
    panY: clampedCamY - heroY,
  };
}

const COMPASS_ARROWS = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"] as const;

/**
 * Compute an 8-way compass arrow pointing from the panned camera center back
 * toward the off-screen hero, or `"◎"` when centered.
 */
export function computeRecenterArrow(panX: number, panY: number): string {
  if (Math.hypot(panX, panY) <= 0.35) return "◎";
  const angle = Math.atan2(-panY, -panX);
  const octant = Math.round(angle / (Math.PI / 4));
  const idx = ((octant % 8) + 8) % 8;
  return COMPASS_ARROWS[idx];
}

/**
 * Adjust free-look camera pan offset when zoom changes from `prevZoom` to `nextZoom`
 * so the dungeon tile under `(anchorOffsetX, anchorOffsetY)` pixels from the canvas
 * center remains stationary on screen.
 */
export function computeAnchoredZoomPan(
  prevPanX: number,
  prevPanY: number,
  prevZoom: number,
  nextZoom: number,
  anchorOffsetX: number,
  anchorOffsetY: number,
  tileSize = 24
): { panX: number; panY: number } {
  if (prevZoom <= 0 || nextZoom <= 0 || tileSize <= 0 || prevZoom === nextZoom) {
    return { panX: prevPanX, panY: prevPanY };
  }
  const invDelta = 1 / (tileSize * prevZoom) - 1 / (tileSize * nextZoom);
  return {
    panX: prevPanX + anchorOffsetX * invDelta,
    panY: prevPanY + anchorOffsetY * invDelta,
  };
}

/**
 * Advance frame-rate-independent exponential deceleration for drag-to-pan momentum.
 * Velocity is in dungeon tiles per second.
 */
export function stepPanMomentum(
  velX: number,
  velY: number,
  dtSec: number,
  frictionPerSec = 8.5,
  stopSpeed = 0.08
): { dxTiles: number; dyTiles: number; nextVelX: number; nextVelY: number; moving: boolean } {
  const speed = Math.hypot(velX, velY);
  if (speed <= stopSpeed || dtSec <= 0) {
    return { dxTiles: 0, dyTiles: 0, nextVelX: 0, nextVelY: 0, moving: false };
  }
  const clampedDt = Math.min(dtSec, 0.05);
  const decay = Math.exp(-frictionPerSec * clampedDt);
  const nextVelX = velX * decay;
  const nextVelY = velY * decay;
  const avgScale = (1 - decay) / frictionPerSec;
  const dxTiles = velX * avgScale;
  const dyTiles = velY * avgScale;
  const nextSpeed = Math.hypot(nextVelX, nextVelY);
  if (nextSpeed <= stopSpeed) {
    return { dxTiles, dyTiles, nextVelX: 0, nextVelY: 0, moving: false };
  }
  return { dxTiles, dyTiles, nextVelX, nextVelY, moving: true };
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
      let straightBack = false;
      if (dx === 0 || dy === 0) {
        dx = -dx;
        dy = -dy;
        straightBack = true;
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
          straightBack = true;
        }
      }
      // On straight-back reflection (zap.c:5069), the ray bounces off (nx, ny) right back onto (cx, cy).
      if (!straightBack) {
        const rx = cx + dx;
        const ry = cy + dy;
        if (isRayWallCell(cells, rx, ry, meta)) break;
        cx = rx;
        cy = ry;
      }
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
