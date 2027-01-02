import { LADDER_FLAG, MG_FLAGS, TERRAIN_TYP, WEB_MON, WEB_TILE_NONE } from "./protocol";
import { MAP_COLS, MAP_ROWS, type MapCell } from "./session";
import type { AtlasMeta } from "../render/webgl2";

export interface GridPoint {
  x: number;
  y: number;
}

export const DIRS_8: ReadonlyArray<{ dx: number; dy: number; key: string }> = [
  { dx: -1, dy: 0, key: "h" },
  { dx: 1, dy: 0, key: "l" },
  { dx: 0, dy: -1, key: "k" },
  { dx: 0, dy: 1, key: "j" },
  { dx: -1, dy: -1, key: "y" },
  { dx: 1, dy: -1, key: "u" },
  { dx: -1, dy: 1, key: "b" },
  { dx: 1, dy: 1, key: "n" },
];

export function deltaToDirKey(dx: number, dy: number): string | null {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  for (const d of DIRS_8) {
    if (d.dx === sx && d.dy === sy) return d.key;
  }
  return null;
}

export function isCellMonster(cell: MapCell): boolean {
  if (!cell.seen || cell.fgTile === WEB_TILE_NONE) return false;
  if ((cell.mgFlags & MG_FLAGS.HERO) !== 0) return false;
  if ((cell.mgFlags & (MG_FLAGS.CORPSE | MG_FLAGS.STATUE)) !== 0) return false;
  return cell.fgTile < 789;
}

export function isCellHostile(cell: MapCell): boolean {
  return isCellMonster(cell) && (cell.mgFlags & MG_FLAGS.PET) === 0;
}

/**
 * Return true only when NetHack is visibly showing or sensing a monster on `cell`.
 * Disguised mimics (appearing as boulders/objects/doors with fgTile >= 789 or NONE) and
 * undetected ceiling/floor hiders stay in C's canspotmon() telemetry, so callers must
 * check this before drawing HP bars, hover cards, or pausing Auto-Explore/Rest.
 */
export function isTelemetryMonsterRevealed(cell: MapCell | null | undefined): boolean {
  if (!cell || !cell.seen) return false;
  if ((cell.mgFlags & (MG_FLAGS.INVIS | MG_FLAGS.DETECT)) !== 0) return true;
  return isCellMonster(cell);
}

export function isMonsterHostileAt(
  cell: MapCell,
  monsters: Iterable<{ x: number; y: number; flags: number }>
): boolean {
  if (!isCellHostile(cell)) return false;
  for (const mon of monsters) {
    if (mon.x === cell.x && mon.y === cell.y) {
      if ((mon.flags & (WEB_MON.TAME | WEB_MON.PEACEFUL)) !== 0) {
        return false;
      }
      return true;
    }
  }
  return true;
}

/**
 * Determine whether any live visible/sensed hostile monster is within `radius` tiles of the hero.
 * Uses authoritative `WEB_OP_MON_LIST` telemetry when available so out-of-LOS remembered
 * peaceful monsters (like Gnomish Mines dwarves or shopkeepers behind a wall) never falsely
 * block Auto-Explore or Rest. Falls back to `cells` only if telemetry is absent or saturated (>= 32).
 */
export function hasNearbyLiveHostile(
  hero: GridPoint,
  monsters: Iterable<{ x: number; y: number; flags: number }>,
  radius: number,
  cells?: ReadonlyArray<MapCell>,
  hasTelemetry = true
): boolean {
  const monList = Array.isArray(monsters) ? monsters : Array.from(monsters);
  const hasGrid = Boolean(cells && cells.length >= MAP_COLS * MAP_ROWS);
  for (const mon of monList) {
    if ((mon.flags & (WEB_MON.TAME | WEB_MON.PEACEFUL)) !== 0) continue;
    if (hasGrid && cells) {
      const idx = mon.y * MAP_COLS + mon.x;
      if (idx >= 0 && idx < cells.length && !isTelemetryMonsterRevealed(cells[idx])) {
        continue;
      }
    }
    const d = Math.max(Math.abs(mon.x - hero.x), Math.abs(mon.y - hero.y));
    if (d <= radius) return true;
  }
  if ((!hasTelemetry || monList.length >= 32) && cells) {
    for (const c of cells) {
      if (!c.seen) continue;
      if (isMonsterHostileAt(c, monList)) {
        const d = Math.max(Math.abs(c.x - hero.x), Math.abs(c.y - hero.y));
        if (d <= radius) return true;
      }
    }
  }
  return false;
}

/**
 * NetHack 5.0.1 rejects plain '.' (wait) and 's' (search) when a hostile monster is adjacent
 * unless prefixed with 'm' ("Use 'm' prefix to force..."). Automatically prefix 'm' when
 * clicking Wait or Search with an adjacent hostile so Elbereth resting works in Modern mode.
 */
export function buildWaitOrSearchKeys(action: "." | "s", hostileAdjacent: boolean): string {
  return hostileAdjacent ? `m${action}` : action;
}

/**
 * Prevent overlapping rapid Wait/Search clicks from clearing a queued '.'/'s'
 * behind an already-sent 'm' prefix (which otherwise triggers "Double m prefix, canceled.").
 */
export function shouldDeferPrefixedKey(pendingQueueLen: number, seq: string): boolean {
  return pendingQueueLen > 0 && seq.length > 1;
}

/**
 * Return true when the next queued step is the atomic follow-up of an already-sent
 * NetHack prefix key (e.g. '.' or 's' right after 'm'), so keydown handlers do not
 * clear the queue mid-prefix and strand NetHack in iflags.menu_requested.
 */
export function hasAtomicPendingStep(queue: ReadonlyArray<{ type?: string; atomic?: boolean }>): boolean {
  return queue.length > 0 && Boolean(queue[0]?.atomic);
}

export function isExploreInterestingCell(
  cell: MapCell | null | undefined,
  meta: AtlasMeta | null,
  floorItemCount = 0
): boolean {
  if (floorItemCount > 0) return true;
  if (!cell || !cell.seen) return false;
  const bg = cell.bgTile !== WEB_TILE_NONE ? meta?.tiles[cell.bgTile]?.name.toLowerCase() || "" : "";
  const fg = cell.fgTile !== WEB_TILE_NONE ? meta?.tiles[cell.fgTile]?.name.toLowerCase() || "" : "";
  const check = (n: string) =>
    n.includes("staircase") ||
    n.includes("ladder") ||
    n === "fountain" ||
    n.includes("altar") ||
    n === "sink" ||
    n.includes("throne") ||
    n === "grave" ||
    n.includes("magic portal");
  return check(bg) || check(fg);
}

export function isCellWalkable(
  cell: MapCell,
  meta: AtlasMeta | null,
  allowGoal: boolean
): boolean {
  if (!cell.seen) return false;
  if ((cell.mgFlags & MG_FLAGS.HERO) !== 0) return true;

  // Never auto-shove boulders unless explicitly targeted as the destination
  const fgMeta = cell.fgTile !== WEB_TILE_NONE ? meta?.tiles[cell.fgTile] : null;
  if (fgMeta && fgMeta.name.toLowerCase() === "boulder") {
    return allowGoal;
  }

  // Inspect background terrain if entity sits on top, ignoring placeholder stone/unexplored/nothing bgTile
  let tileId = cell.fgTile;
  if ((cell.fgTile === WEB_TILE_NONE || cell.fgTile < 1272) && cell.bgTile !== WEB_TILE_NONE) {
    const bgName = meta?.tiles[cell.bgTile]?.name.toLowerCase() || "";
    if (bgName && bgName !== "stone" && bgName !== "unexplored" && bgName !== "nothing") {
      tileId = cell.bgTile;
    }
  }

  // Check closed doors, walls, solid stone, lava, water, iron bars, traps
  const tMeta = tileId !== WEB_TILE_NONE ? meta?.tiles[tileId] : null;
  if (tMeta) {
    const n = tMeta.name.toLowerCase();
    if (
      n === "stone" ||
      n === "unexplored" ||
      n === "nothing" ||
      n.includes("wall") ||
      n.includes("iron bars") ||
      n.includes("lava") ||
      n === "pool" ||
      n === "water" ||
      n === "tree" ||
      n.includes("closed drawbridge")
    ) {
      return false;
    }
    if (n.includes("closed door")) {
      return allowGoal;
    }
    // Avoid walking across known traps, portals, level teleporters, or gas/vapor clouds during auto-travel unless explicitly clicked as goal
    if (
      tMeta.sheet === "other" &&
      (n.includes("trap") ||
        n === "level teleporter" ||
        n === "magic portal" ||
        n === "anti-magic field" ||
        n === "pit" ||
        n === "spiked pit" ||
        n === "hole" ||
        n === "web" ||
        n === "land mine" ||
        n === "squeaky board" ||
        n.includes("cloud"))
    ) {
      return allowGoal;
    }
  } else {
    // Fallback by ttyChar if atlas metadata unavailable
    const ch = cell.ttyChar;
    if (ch === 32 || ch === 45 || ch === 124) return false; // space, '-', '|'
  }

  // Don't path through hostile monsters unless it's the final clicked tile
  if (isCellHostile(cell)) {
    return allowGoal;
  }

  return true;
}

export function isDoorCell(
  cells: ReadonlyArray<MapCell>,
  x: number,
  y: number,
  meta: AtlasMeta | null
): boolean {
  if (x < 1 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return false;
  const c = cells[y * MAP_COLS + x];
  if (!c.seen) return false;
  let tid = c.fgTile;
  if (c.fgTile < 1272 && c.bgTile !== WEB_TILE_NONE) {
    const bgName = meta?.tiles[c.bgTile]?.name.toLowerCase() || "";
    if (bgName && bgName !== "stone" && bgName !== "unexplored" && bgName !== "nothing") {
      tid = c.bgTile;
    }
  }
  const tMeta = tid !== WEB_TILE_NONE ? meta?.tiles[tid] : null;
  const name = tMeta ? tMeta.name.toLowerCase() : "";
  if (tMeta?.sheet === "other" && (name.includes("open door") || name.includes("closed door") || name === "trapped door")) {
    return true;
  }
  // If an item or monster sits inside an open doorway with placeholder bgTile, infer doorway from flanking walls
  if (c.fgTile < 1272) {
    const isWallAt = (wx: number, wy: number): boolean => {
      if (wx < 1 || wx >= MAP_COLS || wy < 0 || wy >= MAP_ROWS) return false;
      const wc = cells[wy * MAP_COLS + wx];
      if (!wc.seen) return false;
      const wt = wc.fgTile < 1272 && wc.bgTile !== WEB_TILE_NONE ? wc.bgTile : wc.fgTile;
      const wn = wt !== WEB_TILE_NONE ? meta?.tiles[wt]?.name.toLowerCase() || "" : "";
      return wn.includes("wall");
    };
    const nsWalls = isWallAt(x, y - 1) && isWallAt(x, y + 1) && !isWallAt(x - 1, y) && !isWallAt(x + 1, y);
    const ewWalls = isWallAt(x - 1, y) && isWallAt(x + 1, y) && !isWallAt(x, y - 1) && !isWallAt(x, y + 1);
    if (nsWalls || ewWalls) return true;
  }
  return false;
}

/**
 * Returns true if the cell is a solid obstacle (wall, stone, unseen rock, closed door,
 * boulder, iron bars, tree, or closed drawbridge) that participates in NetHack's
 * diagonal corner-squeeze block when BOTH orthogonal neighbors of a diagonal step are solid.
 */
export function isSolidCornerCell(
  cells: ReadonlyArray<MapCell>,
  x: number,
  y: number,
  meta: AtlasMeta | null
): boolean {
  if (x < 1 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return true;
  const c = cells[y * MAP_COLS + x];
  if (!c.seen) return true;
  const fgName = c.fgTile !== WEB_TILE_NONE ? meta?.tiles[c.fgTile]?.name.toLowerCase() || "" : "";
  if (fgName === "boulder") return true;
  let tid = c.fgTile;
  if (c.fgTile < 1272 && c.bgTile !== WEB_TILE_NONE) {
    const bgName = meta?.tiles[c.bgTile]?.name.toLowerCase() || "";
    if (bgName && bgName !== "stone" && bgName !== "unexplored" && bgName !== "nothing") {
      tid = c.bgTile;
    }
  }
  const tMeta = tid !== WEB_TILE_NONE ? meta?.tiles[tid] : null;
  if (tMeta) {
    const n = tMeta.name.toLowerCase();
    return (
      n === "stone" ||
      n === "unexplored" ||
      n === "nothing" ||
      n.includes("wall") ||
      n.includes("closed door") ||
      n.includes("iron bars") ||
      n === "tree" ||
      n.includes("closed drawbridge")
    );
  }
  const ch = c.ttyChar;
  return ch === 32 || ch === 45 || ch === 124 || ch === 43;
}

/**
 * Detect Sokoban puzzle levels where NetHack strictly forbids diagonal squeezing
 * between walls and boulders ("You cannot pass that way.").
 */
export function isSokobanLikeLevel(
  cells: ReadonlyArray<MapCell>,
  meta: AtlasMeta | null
): boolean {
  let boulders = 0;
  let pitsOrHoles = 0;
  for (const c of cells) {
    if (!c.seen) continue;
    const fgName = c.fgTile !== WEB_TILE_NONE ? meta?.tiles[c.fgTile]?.name.toLowerCase() || "" : "";
    const bgName = c.bgTile !== WEB_TILE_NONE ? meta?.tiles[c.bgTile]?.name.toLowerCase() || "" : "";
    if (fgName === "boulder") boulders++;
    if (
      fgName === "pit" ||
      fgName === "hole" ||
      fgName === "rolling boulder trap" ||
      bgName === "pit" ||
      bgName === "hole" ||
      bgName === "rolling boulder trap"
    ) {
      pitsOrHoles++;
    }
  }
  return boulders >= 3 && pitsOrHoles >= 2;
}

/**
 * 8-way A* pathfinder across explored NetHack cells.
 * Prohibits illegal diagonal squeezing through doorway corners or between two
 * orthogonal solid walls/boulders (matching NetHack's real movement rules).
 */
export function findPathAStar(
  cells: ReadonlyArray<MapCell>,
  start: GridPoint,
  goal: GridPoint,
  meta: AtlasMeta | null,
  stopAdjacent = false,
  forbidDiagonalSqueeze = false
): GridPoint[] {
  if (start.x === goal.x && start.y === goal.y) return [];

  const idx = (x: number, y: number) => y * MAP_COLS + x;
  const inBounds = (x: number, y: number) =>
    x >= 1 && x < MAP_COLS && y >= 0 && y < MAP_ROWS;

  if (!inBounds(start.x, start.y) || !inBounds(goal.x, goal.y)) return [];

  const isDoor = (x: number, y: number): boolean => isDoorCell(cells, x, y, meta);

  const open: number[] = [idx(start.x, start.y)];
  const inOpen = new Uint8Array(MAP_COLS * MAP_ROWS);
  const closed = new Uint8Array(MAP_COLS * MAP_ROWS);
  const cameFrom = new Int32Array(MAP_COLS * MAP_ROWS).fill(-1);
  const gScore = new Float32Array(MAP_COLS * MAP_ROWS).fill(1e9);
  const fScore = new Float32Array(MAP_COLS * MAP_ROWS).fill(1e9);

  const sIdx = idx(start.x, start.y);
  const gIdx = idx(goal.x, goal.y);
  gScore[sIdx] = 0;
  fScore[sIdx] = Math.max(Math.abs(goal.x - start.x), Math.abs(goal.y - start.y));
  inOpen[sIdx] = 1;

  while (open.length > 0) {
    // Pick lowest fScore in open
    let bestPos = 0;
    let curr = open[0];
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[curr]) {
        curr = open[i];
        bestPos = i;
      }
    }
    open.splice(bestPos, 1);
    inOpen[curr] = 0;
    closed[curr] = 1;

    const cx = curr % MAP_COLS;
    const cy = Math.floor(curr / MAP_COLS);

    const reached = stopAdjacent
      ? Math.max(Math.abs(cx - goal.x), Math.abs(cy - goal.y)) <= 1
      : curr === gIdx;

    if (reached) {
      const path: GridPoint[] = [];
      let p = curr;
      while (p !== -1 && p !== sIdx) {
        path.push({ x: p % MAP_COLS, y: Math.floor(p / MAP_COLS) });
        p = cameFrom[p];
      }
      path.reverse();
      return path;
    }

    for (const d of DIRS_8) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (!inBounds(nx, ny)) continue;
      const nIdx = idx(nx, ny);
      if (closed[nIdx]) continue;

      const isGoal = nIdx === gIdx;
      if (!isCellWalkable(cells[nIdx], meta, isGoal)) continue;

      // NetHack forbids diagonal movement into/out of doorways.
      // Between two solid walls/rock/boulders, NetHack allows squeezing only when light and outside Sokoban;
      // penalize tight squeezes heavily so A* always routes around corners when an open detour exists,
      // while still crossing legitimate 1-tile diagonal stone corridors unless forbidDiagonalSqueeze is set.
      let squeezePenalty = 0;
      if (d.dx !== 0 && d.dy !== 0) {
        if (isDoor(cx, cy) || isDoor(nx, ny)) continue;
        if (
          isSolidCornerCell(cells, cx + d.dx, cy, meta) &&
          isSolidCornerCell(cells, cx, cy + d.dy, meta)
        ) {
          if (forbidDiagonalSqueeze) continue;
          squeezePenalty = 24;
        }
      }

      const stepCost = (d.dx !== 0 && d.dy !== 0 ? 1.05 : 1.0) + squeezePenalty;
      const tentative = gScore[curr] + stepCost;
      if (tentative < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentative;
        const h = Math.max(Math.abs(goal.x - nx), Math.abs(goal.y - ny));
        fScore[nIdx] = tentative + h;
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  return [];
}

/**
 * Explain why a click-to-walk target returned an empty A* path without falsely
 * blaming boulders when the player clicked solid rock/walls or is carrying too
 * much to squeeze diagonally.
 */
export function resolveBlockedWalkMessage(
  cells: ReadonlyArray<MapCell>,
  start: GridPoint,
  goal: GridPoint,
  meta: AtlasMeta | null,
  flags: { overloaded: boolean; strictOrSokoban: boolean }
): string | null {
  if (goal.x < 0 || goal.x >= MAP_COLS || goal.y < 0 || goal.y >= MAP_ROWS) return null;
  const gCell = cells[goal.y * MAP_COLS + goal.x];
  if (!gCell || !isCellWalkable(gCell, meta, true)) return null;
  if (!flags.overloaded && !flags.strictOrSokoban) return null;

  const isBoulder = (pt: GridPoint): boolean => {
    if (pt.x < 0 || pt.x >= MAP_COLS || pt.y < 0 || pt.y >= MAP_ROWS) return false;
    const c = cells[pt.y * MAP_COLS + pt.x];
    if (!c || c.fgTile === WEB_TILE_NONE) return false;
    return meta?.tiles[c.fgTile]?.name.toLowerCase() === "boulder";
  };

  const relaxed = findPathAStar(cells, start, goal, meta, false, false);
  if (relaxed.length > 0) {
    let touchesBoulderCorner = false;
    let prev = start;
    for (const step of relaxed) {
      const dx = step.x - prev.x;
      const dy = step.y - prev.y;
      if (dx !== 0 && dy !== 0) {
        if (isBoulder({ x: prev.x + dx, y: prev.y }) || isBoulder({ x: prev.x, y: prev.y + dy })) {
          touchesBoulderCorner = true;
          break;
        }
      }
      prev = step;
    }
    if (!touchesBoulderCorner && flags.overloaded) {
      return "Carrying too much to squeeze diagonally.";
    }
    return "Path blocked by boulders — push one to pass.";
  }

  for (const c of cells) {
    if (c.seen && c.fgTile !== WEB_TILE_NONE && meta?.tiles[c.fgTile]?.name.toLowerCase() === "boulder") {
      return "Path blocked by boulders — push one to pass.";
    }
  }
  return null;
}

/**
 * Find the nearest unexplored frontier tile for one-click Auto-Explore!
 */
export function findAutoExploreTarget(
  cells: ReadonlyArray<MapCell>,
  start: GridPoint,
  meta: AtlasMeta | null,
  skipClosedDoors?: ReadonlySet<string>,
  forbidDiagonalSqueeze = false,
  skipFrontierCoords?: ReadonlySet<string>
): GridPoint | null {
  const idx = (x: number, y: number) => y * MAP_COLS + x;
  const inBounds = (x: number, y: number) =>
    x >= 1 && x < MAP_COLS && y >= 0 && y < MAP_ROWS;
  if (!inBounds(start.x, start.y)) return null;
  const isDoor = (x: number, y: number): boolean => isDoorCell(cells, x, y, meta);

  const visited = new Uint8Array(MAP_COLS * MAP_ROWS);
  const queue: GridPoint[] = [start];
  visited[idx(start.x, start.y)] = 1;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curIsDoor = isDoor(cur.x, cur.y);
    for (const d of DIRS_8) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (!inBounds(nx, ny)) continue;
      const isDiag = d.dx !== 0 && d.dy !== 0;
      const isTightCorner =
        isDiag &&
        isSolidCornerCell(cells, cur.x + d.dx, cur.y, meta) &&
        isSolidCornerCell(cells, cur.x, cur.y + d.dy, meta);
      if (isDiag && (curIsDoor || isDoor(nx, ny))) continue;
      const nIdx = idx(nx, ny);
      const nCell = cells[nIdx];
      // If current walkable cell touches an unseen cell, it is an exploration frontier
      // (ignore unseen rock diagonally across two solid corner walls, and skip already-tried
      // frontiers that failed to reveal new tiles so Auto-Explore can never ping-pong).
      if (!nCell.seen) {
        if (isTightCorner) continue;
        if (
          (cur.x !== start.x || cur.y !== start.y) &&
          !(skipFrontierCoords && skipFrontierCoords.has(`${cur.x},${cur.y}`))
        ) {
          return cur;
        }
        continue;
      }
      // Or if it's a closed door adjacent to explored space, explore it — unless already known locked!
      const tid = nCell.fgTile < 1272 && nCell.bgTile !== WEB_TILE_NONE ? nCell.bgTile : nCell.fgTile;
      const name = tid !== WEB_TILE_NONE ? meta?.tiles[tid]?.name.toLowerCase() || "" : "";
      if (name.includes("closed door")) {
        if (skipClosedDoors && skipClosedDoors.has(`${nx},${ny}`)) continue;
        return { x: nx, y: ny };
      }
      if (isTightCorner && forbidDiagonalSqueeze) continue;
      if (!visited[nIdx] && isCellWalkable(nCell, meta, false)) {
        visited[nIdx] = 1;
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return null;
}

export type NotableFeatureKind = "stairs_down" | "stairs_up" | "altar" | "fountain" | "magic_portal";

/**
 * Find the nearest explored tile matching a notable dungeon feature (e.g. stairs down/up, altar, fountain, magic portal).
 */
export function findNearestSeenFeature(
  cells: ReadonlyArray<MapCell>,
  start: GridPoint,
  meta: AtlasMeta | null,
  kind: NotableFeatureKind
): GridPoint | null {
  const matches = (name: string): boolean => {
    if (kind === "stairs_down") return name.includes("staircase down") || name.includes("ladder down");
    if (kind === "stairs_up") return name.includes("staircase up") || name.includes("ladder up");
    if (kind === "altar") return name.includes("altar");
    if (kind === "fountain") return name === "fountain";
    if (kind === "magic_portal") return name.includes("magic portal");
    return false;
  };
  let best: GridPoint | null = null;
  let bestDist = Infinity;
  for (const c of cells) {
    if (!c.seen) continue;
    const bg = c.bgTile !== WEB_TILE_NONE ? meta?.tiles[c.bgTile]?.name.toLowerCase() || "" : "";
    const fg = c.fgTile !== WEB_TILE_NONE ? meta?.tiles[c.fgTile]?.name.toLowerCase() || "" : "";
    if (matches(bg) || matches(fg)) {
      const dist = Math.abs(c.x - start.x) + Math.abs(c.y - start.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: c.x, y: c.y };
      }
    }
  }
  return best;
}

/**
 * Find the nearest explored dungeon feature that is actually reachable via A*
 * from `start`. Checks all matching seen features in ascending Manhattan distance
 * order so an unreachable branch stair/altar doesn't mask a reachable one.
 */
export function findReachableSeenFeature(
  cells: ReadonlyArray<MapCell>,
  start: GridPoint,
  meta: AtlasMeta | null,
  kind: NotableFeatureKind,
  forbidDiagonalSqueeze = false
): GridPoint | null {
  const matches = (name: string): boolean => {
    if (kind === "stairs_down") return name.includes("staircase down") || name.includes("ladder down");
    if (kind === "stairs_up") return name.includes("staircase up") || name.includes("ladder up");
    if (kind === "altar") return name.includes("altar");
    if (kind === "fountain") return name === "fountain";
    if (kind === "magic_portal") return name.includes("magic portal");
    return false;
  };
  const candidates: Array<{ x: number; y: number; dist: number }> = [];
  for (const c of cells) {
    if (!c.seen) continue;
    const bg = c.bgTile !== WEB_TILE_NONE ? meta?.tiles[c.bgTile]?.name.toLowerCase() || "" : "";
    const fg = c.fgTile !== WEB_TILE_NONE ? meta?.tiles[c.fgTile]?.name.toLowerCase() || "" : "";
    if (matches(bg) || matches(fg)) {
      candidates.push({ x: c.x, y: c.y, dist: Math.abs(c.x - start.x) + Math.abs(c.y - start.y) });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  for (const cand of candidates) {
    if (cand.x === start.x && cand.y === start.y) return { x: cand.x, y: cand.y };
    const path = findPathAStar(cells, start, cand, meta, false, forbidDiagonalSqueeze);
    if (path.length > 0) return { x: cand.x, y: cand.y };
  }
  return null;
}

/**
 * Snap an imprecise click (such as on the compact minimap) to the nearest seen walkable tile within maxRadius.
 */
export function snapToNearestWalkable(
  cells: ReadonlyArray<MapCell>,
  target: GridPoint,
  meta: AtlasMeta | null,
  maxRadius = 2
): GridPoint | null {
  const get = (x: number, y: number) =>
    x >= 1 && x < MAP_COLS && y >= 0 && y < MAP_ROWS ? cells[y * MAP_COLS + x] : null;
  const direct = get(target.x, target.y);
  if (direct && isCellWalkable(direct, meta, true)) return target;
  for (let r = 1; r <= maxRadius; r++) {
    let best: GridPoint | null = null;
    let bestD2 = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = target.x + dx;
        const ny = target.y + dy;
        const c = get(nx, ny);
        if (c && isCellWalkable(c, meta, false)) {
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = { x: nx, y: ny };
          }
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * Choose a safe movement direction key (`y`/`u`/`b`/`n` or `h`/`l`/`k`/`j`) for the
 * "Struggle Free" trap escape button (bear traps, pits, webs, lava).
 * Prefers an open, monster-free, non-corner-blocked diagonal first (since diagonal movement
 * breaks bear traps every turn in hack.c), then an open monster-free orthogonal neighbor,
 * avoiding walls, closed doors, boulders, traps, and monsters (especially peaceful/pets).
 */
export function pickStruggleDirectionKey(
  cells: ReadonlyArray<MapCell>,
  hero: GridPoint,
  meta: AtlasMeta | null,
  monsters?: Iterable<{ x: number; y: number; flags: number }>
): string {
  const inBounds = (x: number, y: number) =>
    x >= 1 && x < MAP_COLS && y >= 0 && y < MAP_ROWS;
  const occupied = new Set<string>();
  if (monsters) {
    for (const m of monsters) occupied.add(`${m.x},${m.y}`);
  }
  const heroIsDoor = isDoorCell(cells, hero.x, hero.y, meta);

  const isLegalStep = (
    dx: number,
    dy: number,
    allowMonster: boolean,
    allowGoalWalk: boolean
  ): boolean => {
    const nx = hero.x + dx;
    const ny = hero.y + dy;
    if (!inBounds(nx, ny)) return false;
    if (dx !== 0 && dy !== 0) {
      if (heroIsDoor || isDoorCell(cells, nx, ny, meta)) return false;
      if (
        isSolidCornerCell(cells, hero.x + dx, hero.y, meta) &&
        isSolidCornerCell(cells, hero.x, hero.y + dy, meta)
      ) {
        return false;
      }
    }
    const cell = cells[ny * MAP_COLS + nx];
    if (!isCellWalkable(cell, meta, allowGoalWalk)) return false;
    if (!allowMonster && (occupied.has(`${nx},${ny}`) || isCellMonster(cell))) return false;
    return true;
  };

  const diags = DIRS_8.filter((d) => d.dx !== 0 && d.dy !== 0);
  const orthos = DIRS_8.filter((d) => d.dx === 0 || d.dy === 0);

  for (const d of diags) {
    if (isLegalStep(d.dx, d.dy, false, false)) return d.key;
  }
  for (const d of orthos) {
    if (isLegalStep(d.dx, d.dy, false, false)) return d.key;
  }
  for (const d of [...diags, ...orthos]) {
    if (isLegalStep(d.dx, d.dy, true, true)) return d.key;
  }
  return "y";
}

/**
 * Match non-HP-loss danger messages (armor corrosion/rust/rot, theft, monster
 * hits/bites, or smouldering equipment) that should immediately abort resting.
 */
export const REST_HAZARD_RE = /\b(corrodes?|rusts?|rots?|steals?|hits|bites|smoulders?)\b/i;

export function isRestHazardMessage(msg: string): boolean {
  if (!msg) return false;
  return REST_HAZARD_RE.test(msg);
}

/**
 * Determine whether a queued Rest turn should abort and return a user-facing reason,
 * or null if safe to keep resting. Low starting HP must NOT abort rest (healing low HP
 * is the primary reason players rest); fresh HP loss, hunger (uhs >= 3), a nearby
 * live hostile, or a non-HP hazard message (corrosion/rust/rot/theft/attack) stops resting.
 */
export function getRestAbortReason(opts: {
  hp: number;
  peakHp: number;
  uhs: number;
  hostileNearby: boolean;
  hazardMessage?: string | null;
}): string | null {
  if (opts.hp < opts.peakHp) return "Took damage — rest paused.";
  if (opts.hazardMessage && isRestHazardMessage(opts.hazardMessage)) {
    return "Hazard detected — rest paused.";
  }
  if (opts.hostileNearby) return "Hostile monster nearby — rest paused.";
  if (opts.uhs >= 3) return "Too hungry to rest.";
  return null;
}

/**
 * Determine whether a queued A* path (Go to Stairs, click-to-walk, or Auto-Explore)
 * should pause mid-travel and return a user-facing alert message so travel never
 * halts silently.
 */
export function getPathAbortReason(opts: {
  hp: number;
  hpMax: number;
  peakHp: number;
  uhs: number;
  hostileNearby: boolean;
  stopOnHostile: boolean;
  isExplore?: boolean;
  blind?: boolean;
}): string | null {
  const mode = opts.isExplore ? "Auto-Explore" : "travel";
  if (opts.hp < opts.peakHp) return `Took damage — ${mode} paused.`;
  if (opts.hpMax > 0 && opts.hp / opts.hpMax <= 0.35) {
    return `Low HP — ${mode} paused.`;
  }
  if (opts.isExplore && opts.blind) return "Blinded — Auto-Explore paused.";
  if (opts.uhs >= 3) return `Weak from hunger — ${mode} paused.`;
  if (opts.stopOnHostile && opts.hostileNearby) {
    return `Hostile monster nearby — ${mode} paused.`;
  }
  return null;
}

/**
 * Decide whether a generic travel/rest abort bubble ("Took damage — Auto-Explore paused.")
 * should replace the currently visible hero bubble. When NetHack has just displayed a
 * fresh, specific hazard or trap message (e.g. "You fall into a pit! You land on a set of
 * sharp iron spikes!"), preserve that specific message instead of overwriting it.
 */
export function shouldEmitTravelAbortBubble(
  existingHeroBubbleText: string | null,
  existingAgeMs: number
): boolean {
  if (!existingHeroBubbleText || !existingHeroBubbleText.trim()) return true;
  if (existingAgeMs > 1800) return true;
  if (/—\s*(?:Auto-Explore|travel|rest)\s+paused\.?$/i.test(existingHeroBubbleText.trim())) {
    return true;
  }
  if (/^Too hungry to rest\.?$/i.test(existingHeroBubbleText.trim())) {
    return true;
  }
  return false;
}

/**
 * Classify movement-blocking messages that must immediately abort queued A* auto-travel.
 * "strict_diag" permanently disables diagonal corner squeezes on the current level
 * (e.g., Sokoban), while "abort" halts travel without locking out the squeeze once
 * the hero drops weight or stashes gear in a Bag of Holding.
 */
export function classifyTravelBlockMessage(msg: string): "strict_diag" | "abort" | null {
  const low = msg.toLowerCase();
  if (low.includes("you cannot pass that way")) return "strict_diag";
  if (low.includes("carrying too much to get through")) return "abort";
  return null;
}

export interface VisibleCellSnapshot {
  x: number;
  y: number;
  name: string;
  walkable: boolean;
  solidCorner: boolean;
  closedDoor: boolean;
  stairsDown: boolean;
  stairsUp: boolean;
  altar: boolean;
  fountain: boolean;
  magicPortal: boolean;
  vibrating: boolean;
  lava: boolean;
  water: boolean;
  trap: boolean;
  boulder: boolean;
  hasItem: boolean;
}

export interface VisibleMonsterSnapshot {
  x: number;
  y: number;
  name: string;
  hostile: boolean;
  peaceful: boolean;
  tame: boolean;
  sleeping: boolean;
  hp: number;
  hpMax: number;
}

export interface VisibleScreenSnapshot {
  heroX: number;
  heroY: number;
  levelEpoch: number;
  seenCells: VisibleCellSnapshot[];
  monsters: VisibleMonsterSnapshot[];
}

/**
 * Build a strictly read-only snapshot of what is visually rendered on the map screen.
 * Unseen tiles and unrevealed/disguised monsters are strictly omitted so external
 * accessibility or QA automation tools only ever see what a human player sees.
 */
export function buildVisibleScreenSnapshot(
  cells: ReadonlyArray<MapCell>,
  monsters: Iterable<{ x: number; y: number; name: string; flags: number; hp: number; hpmax: number }>,
  heroX: number,
  heroY: number,
  levelEpoch: number,
  meta: AtlasMeta | null,
  heroTerrain?: { typ: number; flags: number }
): VisibleScreenSnapshot {
  const seenCells: VisibleCellSnapshot[] = [];
  for (const c of cells) {
    if (!c.seen) continue;
    const bgName = c.bgTile !== WEB_TILE_NONE ? meta?.tiles[c.bgTile]?.name.toLowerCase() || "" : "";
    let tid = c.fgTile;
    if (c.fgTile < 1272 && c.bgTile !== WEB_TILE_NONE) {
      if (bgName && bgName !== "stone" && bgName !== "unexplored" && bgName !== "nothing") {
        tid = c.bgTile;
      }
    }
    const fgName = c.fgTile !== WEB_TILE_NONE ? meta?.tiles[c.fgTile]?.name.toLowerCase() || "" : "";
    const tMeta = tid !== WEB_TILE_NONE ? meta?.tiles[tid] : null;
    const n = tMeta ? tMeta.name.toLowerCase() : "";
    const isHeroTile = c.x === heroX && c.y === heroY;
    const heroOnStairs =
      isHeroTile &&
      heroTerrain !== undefined &&
      (heroTerrain.typ === TERRAIN_TYP.STAIRS || heroTerrain.typ === TERRAIN_TYP.LADDER);
    const isBoulder = fgName === "boulder";
    const isTrap =
      tMeta?.sheet === "other" &&
      (n.includes("trap") ||
        n === "level teleporter" ||
        n === "anti-magic field" ||
        n === "pit" ||
        n === "spiked pit" ||
        n === "hole" ||
        n === "web" ||
        n === "land mine" ||
        n === "squeaky board");
    const hasItem =
      (c.fgTile >= 789 && c.fgTile < 1272 && !isBoulder) ||
      (c.mgFlags & (MG_FLAGS.OBJPILE | MG_FLAGS.CORPSE)) !== 0;
    const stairsDown =
      n.includes("staircase down") ||
      n.includes("ladder down") ||
      bgName.includes("staircase down") ||
      bgName.includes("ladder down") ||
      fgName.includes("staircase down") ||
      fgName.includes("ladder down") ||
      c.ttyChar === 62 ||
      (heroOnStairs && (heroTerrain!.flags & LADDER_FLAG.UP) === 0);
    const stairsUp =
      n.includes("staircase up") ||
      n.includes("ladder up") ||
      bgName.includes("staircase up") ||
      bgName.includes("ladder up") ||
      fgName.includes("staircase up") ||
      fgName.includes("ladder up") ||
      c.ttyChar === 60 ||
      (heroOnStairs && (heroTerrain!.flags & LADDER_FLAG.UP) !== 0);
    seenCells.push({
      x: c.x,
      y: c.y,
      name: n || fgName,
      walkable: isCellWalkable(c, meta, false),
      solidCorner: isSolidCornerCell(cells, c.x, c.y, meta),
      closedDoor: n.includes("closed door"),
      stairsDown,
      stairsUp,
      altar: n.includes("altar") || bgName.includes("altar") || (isHeroTile && heroTerrain?.typ === TERRAIN_TYP.ALTAR),
      fountain: n === "fountain" || bgName === "fountain" || (isHeroTile && heroTerrain?.typ === TERRAIN_TYP.FOUNTAIN),
      magicPortal: n.includes("magic portal") || bgName.includes("magic portal"),
      vibrating: n.includes("vibrating square") || bgName.includes("vibrating square"),
      lava:
        n.includes("lava") ||
        bgName.includes("lava") ||
        (isHeroTile &&
          (heroTerrain?.typ === TERRAIN_TYP.LAVAPOOL || heroTerrain?.typ === TERRAIN_TYP.LAVAWALL)),
      water:
        n === "pool" ||
        n === "water" ||
        n.includes("moat") ||
        bgName === "pool" ||
        bgName === "water" ||
        (isHeroTile &&
          (heroTerrain?.typ === TERRAIN_TYP.POOL ||
            heroTerrain?.typ === TERRAIN_TYP.MOAT ||
            heroTerrain?.typ === TERRAIN_TYP.WATER)),
      trap: isTrap,
      boulder: isBoulder,
      hasItem,
    });
  }

  const visibleMonsters: VisibleMonsterSnapshot[] = [];
  for (const m of monsters) {
    const idx = m.y * MAP_COLS + m.x;
    const cell = idx >= 0 && idx < cells.length ? cells[idx] : null;
    if (!isTelemetryMonsterRevealed(cell)) continue;
    const tame = (m.flags & WEB_MON.TAME) !== 0;
    const peaceful = (m.flags & WEB_MON.PEACEFUL) !== 0;
    visibleMonsters.push({
      x: m.x,
      y: m.y,
      name: m.name,
      hostile: !tame && !peaceful,
      peaceful,
      tame,
      sleeping: (m.flags & WEB_MON.SLEEPING) !== 0,
      hp: m.hp,
      hpMax: m.hpmax,
    });
  }

  return { heroX, heroY, levelEpoch, seenCells, monsters: visibleMonsters };
}
