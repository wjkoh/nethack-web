import { ALTAR_FLAG, LADDER_FLAG, MG_FLAGS, TERRAIN_TYP, WEB_TILE_NONE } from "../engine/protocol";
import type { MapCell } from "../engine/session";
import { deltaToDirKey, isCellHostile, isCellMonster } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";

export function describeAltar(terrainFlags: number): string {
  const alignBits = terrainFlags & ALTAR_FLAG.MASK;
  const alignLabel =
    alignBits === ALTAR_FLAG.LAWFUL
      ? "Lawful"
      : alignBits === ALTAR_FLAG.NEUTRAL
      ? "Neutral"
      : alignBits === ALTAR_FLAG.CHAOTIC
      ? "Chaotic"
      : "Unaligned";
  const isHigh = (terrainFlags & ALTAR_FLAG.SANCTUM) !== 0;
  return isHigh ? `${alignLabel} High Altar` : `${alignLabel} Altar`;
}

function describeHeroTerrain(terrainTyp?: number, terrainFlags = 0, fallbackBg?: string): string {
  if (terrainTyp === TERRAIN_TYP.STAIRS) {
    return (terrainFlags & LADDER_FLAG.UP) !== 0 ? "Stairs Up" : "Stairs Down";
  }
  if (terrainTyp === TERRAIN_TYP.LADDER) {
    return (terrainFlags & LADDER_FLAG.UP) !== 0 ? "Ladder Up" : "Ladder Down";
  }
  if (terrainTyp === TERRAIN_TYP.FOUNTAIN) return "Fountain";
  if (terrainTyp === TERRAIN_TYP.ALTAR) return describeAltar(terrainFlags);
  if (terrainTyp === TERRAIN_TYP.SINK) return "Sink";
  if (terrainTyp === TERRAIN_TYP.THRONE) return "Opulent Throne";
  if (terrainTyp === TERRAIN_TYP.GRAVE) return "Headstone";
  if (terrainTyp === 25) return "Dungeon Floor";
  if (terrainTyp === 24) return "Corridor";
  if (terrainTyp === 23) return "Doorway";
  if (fallbackBg && !/unexplored|stone|nothing/i.test(fallbackBg)) {
    return fallbackBg.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "Dungeon Floor";
}

export interface ContextAction {
  id: string;
  label: string;
  icon: string;
  hint?: string;
  primary?: boolean;
  /** Either a raw key sequence, an extended command name, or a special client macro */
  kind: "keys" | "extcmd" | "walk" | "walk_then_dir" | "auto_explore" | "rest" | "open_inv";
  keys?: string;
  extcmd?: string;
  dirKey?: string;
  /** Optional safe auto-answer when a specific WEB_REQ.YN prompt follows (e.g. Drink from Fountain -> 'y') */
  ynAuto?: { match: RegExp; key: string };
  targetX?: number;
  targetY?: number;
  onArrive?: ContextAction;
}

export interface TileContextMenuModel {
  title: string;
  subtitle: string;
  x: number;
  y: number;
  actions: ContextAction[];
}

export interface UnlockToolMatch {
  slot: string;
  name: string;
}

/**
 * Find the best unlocking tool in the hero's inventory (skeleton/master key > lock pick > credit card).
 */
export function findUnlockToolSlot(
  items: ReadonlyArray<{ slot: string; name?: string; text?: string }>
): UnlockToolMatch | null {
  const priorities: RegExp[] = [
    /\b(skeleton key|master key)\b/i,
    /\block pick\b/i,
    /\bcredit card\b/i,
  ];
  for (const re of priorities) {
    const hit = items.find((it) => it.slot && re.test(it.name || it.text || ""));
    if (hit) return { slot: hit.slot, name: hit.name || hit.text || "" };
  }
  return null;
}

export interface AdjacentLockedDoor {
  x: number;
  y: number;
  dirKey: string;
  key: string;
}

/**
 * Find an adjacent closed door that the player has already discovered is locked on this floor.
 * Automatically prunes doors from `knownLockedDoors` once they are opened or broken down.
 */
export function findAdjacentKnownLockedDoor(
  heroX: number,
  heroY: number,
  levelEpoch: number,
  knownLockedDoors: Set<string>,
  getCell: (x: number, y: number) => MapCell | null,
  meta: AtlasMeta | null
): AdjacentLockedDoor | null {
  const deltas: ReadonlyArray<[number, number]> = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  for (const [dx, dy] of deltas) {
    const tx = heroX + dx;
    const ty = heroY + dy;
    const key = `${levelEpoch}:${tx},${ty}`;
    if (!knownLockedDoors.has(key)) continue;
    const cell = getCell(tx, ty);
    const fgName =
      cell && cell.fgTile !== WEB_TILE_NONE
        ? meta?.tiles[cell.fgTile]?.name.toLowerCase() || ""
        : "";
    if (!fgName.includes("closed door")) {
      knownLockedDoors.delete(key);
      continue;
    }
    const dirKey = deltaToDirKey(dx, dy);
    if (dirKey) return { x: tx, y: ty, dirKey, key };
  }
  return null;
}

export function buildTileContextActions(
  cell: MapCell,
  heroX: number,
  heroY: number,
  meta: AtlasMeta | null,
  heroTerrainTyp?: number,
  heroTerrainFlags = 0,
  knownLocked = false,
  unlockTool: UnlockToolMatch | null = null
): TileContextMenuModel {
  const dx = cell.x - heroX;
  const dy = cell.y - heroY;
  const dist = Math.max(Math.abs(dx), Math.abs(dy));
  const dirKey = deltaToDirKey(dx, dy);

  const fgMeta = cell.fgTile !== WEB_TILE_NONE ? meta?.tiles[cell.fgTile] : null;
  const bgMeta = cell.bgTile !== WEB_TILE_NONE ? meta?.tiles[cell.bgTile] : null;
  const fgName = fgMeta?.name || "Dungeon Tile";
  const fgLow = fgName.toLowerCase();
  const bgLow = (bgMeta?.name || "").toLowerCase();

  const actions: ContextAction[] = [];

  // 1. Clicking directly on Hero (@)
  if (dist === 0) {
    const title = "Hero Actions";
    const subtitle = `Standing on ${describeHeroTerrain(heroTerrainTyp, heroTerrainFlags, bgMeta?.name)}`;

    if (bgLow.includes("staircase down") || bgLow.includes("ladder down")) {
      actions.push({ id: "down", label: "Descend", icon: "v", hint: ">", primary: true, kind: "keys", keys: ">" });
    }
    if (bgLow.includes("staircase up") || bgLow.includes("ladder up")) {
      actions.push({ id: "up", label: "Ascend", icon: "^", hint: "<", primary: true, kind: "keys", keys: "<" });
    }
    if (bgLow.includes("fountain") || heroTerrainTyp === TERRAIN_TYP.FOUNTAIN) {
      actions.push({
        id: "quaff",
        label: "Drink from Fountain",
        icon: "~",
        hint: "q",
        primary: true,
        kind: "keys",
        keys: "q",
        ynAuto: { match: /drink from the fountain/i, key: "y" },
      });
      actions.push({ id: "dip", label: "Dip Item", icon: "!", hint: "#dip", kind: "extcmd", extcmd: "dip" });
    }
    if (bgLow.includes("altar") || heroTerrainTyp === TERRAIN_TYP.ALTAR) {
      actions.push({ id: "pray", label: "Pray", icon: "+", hint: "#pray", primary: true, kind: "extcmd", extcmd: "pray" });
      actions.push({ id: "offer", label: "Sacrifice", icon: "*", hint: "#offer", kind: "extcmd", extcmd: "offer" });
    }
    if (bgLow.includes("sink") || heroTerrainTyp === TERRAIN_TYP.SINK) {
      actions.push({
        id: "quaff",
        label: "Drink from Sink",
        icon: "~",
        hint: "q",
        primary: true,
        kind: "keys",
        keys: "q",
        ynAuto: { match: /drink from the sink/i, key: "y" },
      });
    }

    actions.push(
      { id: "pickup", label: "Pick Up", icon: ",", hint: ",", kind: "keys", keys: "," },
      { id: "search", label: "Search Area", icon: "?", hint: "s", kind: "keys", keys: "s" },
      { id: "inv", label: "Inventory", icon: "i", hint: "i", kind: "open_inv" },
      { id: "rest", label: "Rest 15 Turns", icon: "z", hint: "15.", kind: "rest" },
      { id: "engrave", label: "Engrave", icon: "E", hint: "E", kind: "keys", keys: "E" },
      { id: "pray_any", label: "Pray", icon: "+", hint: "#pray", kind: "extcmd", extcmd: "pray" }
    );
    return { title, subtitle, x: cell.x, y: cell.y, actions };
  }

  // 2. Hostile Monster
  if (isCellHostile(cell)) {
    const cleanName = fgName.replace(/,(male|female|nogender)$/i, "");
    if (dist === 1 && dirKey) {
      actions.push({
        id: "attack",
        label: `Attack ${cleanName}`,
        icon: "!",
        hint: dirKey,
        primary: true,
        kind: "keys",
        keys: dirKey,
      });
    } else {
      actions.push({
        id: "approach",
        label: "Approach",
        icon: ">",
        primary: true,
        kind: "walk",
        targetX: cell.x,
        targetY: cell.y,
      });
    }
    actions.push(
      { id: "throw", label: "Throw Weapon", icon: "/", hint: "t", kind: "keys", keys: "t" },
      { id: "zap", label: "Zap Wand", icon: "*", hint: "z", kind: "keys", keys: "z" },
      { id: "cast", label: "Cast Spell", icon: "+", hint: "Z", kind: "keys", keys: "Z" }
    );
    return { title: cleanName, subtitle: `Hostile · Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  // 3. Pet
  if (isCellMonster(cell) && (cell.mgFlags & MG_FLAGS.PET) !== 0) {
    const cleanName = fgName.replace(/,(male|female|nogender)$/i, "");
    if (dist === 1 && dirKey) {
      actions.push({
        id: "swap",
        label: "Swap Places",
        icon: "<>",
        hint: dirKey,
        primary: true,
        kind: "keys",
        keys: dirKey,
      });
      actions.push({
        id: "chat",
        label: "Talk / Pet",
        icon: "c",
        hint: "#chat",
        kind: "extcmd",
        extcmd: "chat",
        dirKey,
      });
    } else {
      actions.push({
        id: "walk",
        label: "Walk Over",
        icon: ">",
        primary: true,
        kind: "walk",
        targetX: cell.x,
        targetY: cell.y,
      });
    }
    return { title: `${cleanName} (Pet)`, subtitle: `Friendly companion · Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  // 4. Closed / Known-Locked Door
  if (fgLow.includes("closed door")) {
    if (knownLocked) {
      if (unlockTool) {
        actions.push({
          id: "unlock_door",
          label: "Unlock Door",
          icon: "a",
          primary: true,
          kind: "walk_then_dir",
          keys: `a${unlockTool.slot}`,
          ynAuto: { match: /unlock it/i, key: "y" },
          targetX: cell.x,
          targetY: cell.y,
        });
      }
      actions.push(
        {
          id: "kick",
          label: "Kick Door",
          icon: "K",
          hint: "^D",
          primary: !unlockTool,
          kind: "walk_then_dir",
          keys: "\x04",
          targetX: cell.x,
          targetY: cell.y,
        },
        {
          id: "open",
          label: "Open Door",
          icon: "o",
          hint: "o",
          kind: "walk_then_dir",
          keys: "o",
          targetX: cell.x,
          targetY: cell.y,
        }
      );
      if (!unlockTool) {
        actions.push({
          id: "unlock",
          label: "Apply Key / Pick",
          icon: "a",
          hint: "a",
          kind: "keys",
          keys: "a",
        });
      }
      return { title: "Locked Door", subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
    }
    actions.push(
      {
        id: "open",
        label: "Open Door",
        icon: "o",
        hint: "o",
        primary: true,
        kind: "walk_then_dir",
        keys: "o",
        targetX: cell.x,
        targetY: cell.y,
      },
      {
        id: "kick",
        label: "Kick Door",
        icon: "K",
        hint: "^D",
        kind: "walk_then_dir",
        keys: "\x04",
        targetX: cell.x,
        targetY: cell.y,
      },
      {
        id: "unlock",
        label: "Apply Key / Pick",
        icon: "a",
        hint: "a",
        kind: "keys",
        keys: "a",
      }
    );
    return { title: "Closed Door", subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  // 5. Open Door
  if (fgLow.includes("open door")) {
    actions.push(
      {
        id: "walk",
        label: "Walk Through",
        icon: ">",
        primary: true,
        kind: "walk",
        targetX: cell.x,
        targetY: cell.y,
      },
      {
        id: "close",
        label: "Close Door",
        icon: "c",
        hint: "c",
        kind: "walk_then_dir",
        keys: "c",
        targetX: cell.x,
        targetY: cell.y,
      }
    );
    return { title: "Open Door", subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  // 6. Fountain / Altar / Sink / Stairs / Traps
  if (fgLow.includes("fountain")) {
    actions.push(
      {
        id: "drink_fountain",
        label: "Drink from Fountain",
        icon: "~",
        primary: true,
        kind: "walk",
        targetX: cell.x,
        targetY: cell.y,
        onArrive: {
          id: "do_fdrink",
          label: "Drink from Fountain",
          icon: "~",
          kind: "keys",
          keys: "q",
          ynAuto: { match: /drink from the fountain/i, key: "y" },
        },
      },
      {
        id: "dip_fountain",
        label: "Dip Item in Fountain",
        icon: "!",
        kind: "walk",
        targetX: cell.x,
        targetY: cell.y,
        onArrive: { id: "do_fdip", label: "Dip", icon: "!", kind: "extcmd", extcmd: "dip" },
      },
      { id: "walk", label: "Walk to Fountain", icon: ">", kind: "walk", targetX: cell.x, targetY: cell.y },
      { id: "kick", label: "Kick Fountain", icon: "K", hint: "^D", kind: "walk_then_dir", keys: "\x04", targetX: cell.x, targetY: cell.y }
    );
    return { title: "Fountain", subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  if (fgLow.includes("altar")) {
    actions.push({ id: "walk", label: "Walk to Altar", icon: ">", primary: true, kind: "walk", targetX: cell.x, targetY: cell.y });
    return { title: fgName, subtitle: "Stand on altar to pray or offer", x: cell.x, y: cell.y, actions };
  }

  if (fgLow.includes("staircase") || fgLow.includes("ladder")) {
    const down = fgLow.includes("down");
    actions.push({
      id: "walk",
      label: down ? "Walk to Stairs Down" : "Walk to Stairs Up",
      icon: down ? "v" : "^",
      primary: true,
      kind: "walk",
      targetX: cell.x,
      targetY: cell.y,
    });
    return { title: fgName, subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  if (fgLow.includes("trap") || fgLow === "pit" || fgLow === "spiked pit" || fgLow === "web" || fgLow === "land mine") {
    actions.push(
      {
        id: "untrap",
        label: "Untrap",
        icon: "U",
        hint: "#untrap",
        primary: true,
        kind: "walk_then_dir",
        extcmd: "untrap",
        targetX: cell.x,
        targetY: cell.y,
      },
      { id: "walk", label: "Step Carefully", icon: ">", kind: "walk", targetX: cell.x, targetY: cell.y }
    );
    return { title: fgName, subtitle: `Hazard · Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  // 7. Objects / Loot on floor (with dedicated Chest / Box / Container actions!)
  if (cell.fgTile >= 789 && cell.fgTile < 1272) {
    const isContainer = /\b(chest|box|sack|bag)\b/.test(fgLow);
    if (isContainer) {
      actions.push(
        {
          id: "open_container",
          label: "Open / Loot",
          icon: "L",
          primary: true,
          kind: "walk",
          targetX: cell.x,
          targetY: cell.y,
          onArrive: { id: "do_loot", label: "Open / Loot", icon: "L", kind: "extcmd", extcmd: "loot" },
        },
        {
          id: "untrap_container",
          label: "Check / Untrap",
          icon: "U",
          kind: "walk",
          targetX: cell.x,
          targetY: cell.y,
          onArrive: { id: "do_untrap", label: "Untrap", icon: "U", kind: "extcmd", extcmd: "untrap" },
        },
        {
          id: "force_container",
          label: "Force Lock",
          icon: "F",
          kind: "walk",
          targetX: cell.x,
          targetY: cell.y,
          onArrive: { id: "do_force", label: "Force Lock", icon: "F", kind: "extcmd", extcmd: "force" },
        },
        {
          id: "unlock_container",
          label: "Unlock with Key/Pick",
          icon: "a",
          kind: "walk",
          targetX: cell.x,
          targetY: cell.y,
          onArrive: { id: "do_unlock", label: "Apply", icon: "a", kind: "keys", keys: "a" },
        },
        {
          id: "kick",
          label: "Kick Open",
          icon: "K",
          hint: "^D",
          kind: "walk_then_dir",
          keys: "\x04",
          targetX: cell.x,
          targetY: cell.y,
        }
      );
      return {
        title: fgName.replace(/\b\w/g, (c) => c.toUpperCase()),
        subtitle: `Container · Distance ${dist}`,
        x: cell.x,
        y: cell.y,
        actions,
      };
    }

    actions.push({
      id: "walk",
      label: "Walk & Inspect",
      icon: ">",
      primary: true,
      kind: "walk",
      targetX: cell.x,
      targetY: cell.y,
    });
    return {
      title: fgName.replace(/\b\w/g, (c) => c.toUpperCase()),
      subtitle: (cell.mgFlags & MG_FLAGS.OBJPILE) !== 0 ? "Item pile · Walk here to pick up" : `Item · Distance ${dist}`,
      x: cell.x,
      y: cell.y,
      actions,
    };
  }

  // 8. Wall / Searchable rock
  if (fgLow.includes("wall") || fgLow === "stone") {
    actions.push(
      { id: "search", label: "Search for Secret Doors", icon: "?", hint: "s", primary: true, kind: "keys", keys: "sssss" },
      { id: "kick", label: "Kick Wall", icon: "K", hint: "^D", kind: "walk_then_dir", keys: "\x04", targetX: cell.x, targetY: cell.y }
    );
    return { title: fgName, subtitle: "Solid rock", x: cell.x, y: cell.y, actions };
  }

  // 9. Default Floor / Corridor
  actions.push(
    { id: "walk", label: "Walk Here", icon: ">", primary: true, kind: "walk", targetX: cell.x, targetY: cell.y },
    { id: "explore", label: "Auto-Explore", icon: "*", kind: "auto_explore" },
    { id: "search", label: "Search Nearby", icon: "?", hint: "s", kind: "keys", keys: "s" }
  );
  return { title: fgName, subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
}
