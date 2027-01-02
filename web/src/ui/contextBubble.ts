import { ALTAR_FLAG, LADDER_FLAG, MG_FLAGS, TERRAIN_TYP, WEB_REQ, WEB_TILE_NONE } from "../engine/protocol";
import type { MapCell } from "../engine/session";
import { deltaToDirKey, isCellHostile, isCellMonster } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";
import { formatTileDisplayName, resolveDisplayTileId } from "./textParser";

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

/**
 * Return true when an altar's alignment differs from the hero's alignment so
 * floor-bar controls can promote Offer ahead of Pray and avoid angering a rival deity.
 */
export function isCrossAlignedAltar(terrainFlags: number, heroAlign: string): boolean {
  const alignBits = terrainFlags & ALTAR_FLAG.MASK;
  const altarAlign =
    alignBits === ALTAR_FLAG.LAWFUL
      ? "lawful"
      : alignBits === ALTAR_FLAG.NEUTRAL
      ? "neutral"
      : alignBits === ALTAR_FLAG.CHAOTIC
      ? "chaotic"
      : "";
  const hero = heroAlign.trim().toLowerCase();
  return Boolean(altarAlign && hero && altarAlign !== hero);
}

export type AltarFloorActionMode = "offer_amulet" | "offer_corpse" | "offer_cross" | "pray";

/**
 * Choose primary altar floor-bar action priority:
 * 1. Co-aligned High Altar + Amulet of Yendor -> Offer Amulet (never promote on cross-aligned High Altars!)
 * 2. Floor or carried corpse -> Offer Corpse
 * 3. Cross-aligned altar -> Offer (avoid angering rival deity with Pray)
 * 4. Default co-aligned altar -> Pray
 */
export function resolveAltarFloorActionMode(opts: {
  terrainFlags: number;
  heroAlign: string;
  hasAmuletOfYendor: boolean;
  hasFloorCorpse: boolean;
  hasCarriedCorpse: boolean;
}): AltarFloorActionMode {
  const crossAligned = isCrossAlignedAltar(opts.terrainFlags, opts.heroAlign);
  const isHighAltar = (opts.terrainFlags & ALTAR_FLAG.SANCTUM) !== 0;
  if (isHighAltar && !crossAligned && opts.hasAmuletOfYendor) return "offer_amulet";
  if (opts.hasFloorCorpse || opts.hasCarriedCorpse) return "offer_corpse";
  if (crossAligned) return "offer_cross";
  return "pray";
}

function describeHeroTerrain(terrainTyp?: number, terrainFlags = 0, fallbackBg?: string): string {
  if (terrainTyp === TERRAIN_TYP.STAIRS) {
    return (terrainFlags & LADDER_FLAG.UP) !== 0 ? "Stairs Up" : "Stairs Down";
  }
  if (terrainTyp === TERRAIN_TYP.LADDER) {
    return (terrainFlags & LADDER_FLAG.UP) !== 0 ? "Ladder Up" : "Ladder Down";
  }
  if (terrainTyp === TERRAIN_TYP.LAVAPOOL || terrainTyp === TERRAIN_TYP.LAVAWALL) return "Molten Lava";
  if (terrainTyp === TERRAIN_TYP.POOL || terrainTyp === TERRAIN_TYP.MOAT || terrainTyp === TERRAIN_TYP.WATER) {
    return "Deep Water";
  }
  if (terrainTyp === TERRAIN_TYP.ICE) return "Ice";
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
  kind:
    | "keys"
    | "extcmd"
    | "walk"
    | "walk_then_dir"
    | "auto_explore"
    | "goto_feature"
    | "rest"
    | "search_burst"
    | "write_elbereth"
    | "open_inv"
    | "help";
  keys?: string;
  extcmd?: string;
  dirKey?: string;
  featureKind?: "stairs_down" | "stairs_up" | "altar" | "fountain" | "magic_portal";
  /** Optional safe auto-answer when a specific WEB_REQ.YN prompt follows (e.g. Drink from Fountain -> 'y') */
  ynAuto?: { match: RegExp; key: string; repeat?: boolean };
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

const NON_ENGRAVABLE_TERRAIN = new Set<number>([
  TERRAIN_TYP.POOL,
  TERRAIN_TYP.MOAT,
  TERRAIN_TYP.WATER,
  TERRAIN_TYP.LAVAPOOL,
  TERRAIN_TYP.LAVAWALL,
  TERRAIN_TYP.ICE,
]);

/**
 * Return true when the hero is in danger (HP <= 35% with a hostile nearby)
 * and standing on solid ground where quick dust Elbereth can be engraved.
 */
export function canOfferQuickElbereth(opts: {
  hp: number;
  hpMax: number;
  levitating: boolean;
  terrainTyp: number;
  hasNearbyHostile: boolean;
}): boolean {
  if (opts.levitating || !opts.hasNearbyHostile) return false;
  if (opts.hpMax <= 0 || opts.hp <= 0 || opts.hp / opts.hpMax > 0.35) return false;
  if (NON_ENGRAVABLE_TERRAIN.has(opts.terrainTyp)) return false;
  return true;
}

export interface ElberethAutoStep {
  kind: "key" | "line" | "menu_accel";
  value: string;
  done: boolean;
}

/**
 * Resolve each sequential prompt emitted by NetHack 5.0.1's `E` (engrave) flow
 * for the one-click "Write Elbereth" shortcut. Returns null on any unexpected
 * prompt so the macro cancels safely without answering unrelated questions.
 */
export function resolveElberethPromptAutoResponse(
  reqType: number,
  promptText: string
): ElberethAutoStep | null {
  const txt = (promptText || "").trim();
  if (reqType === WEB_REQ.SELECT_MENU) {
    if (/what do you want to write with/i.test(txt)) {
      return { kind: "menu_accel", value: "-", done: false };
    }
    return null;
  }
  if (reqType === WEB_REQ.YN) {
    if (/what do you want to write with/i.test(txt)) {
      return { kind: "key", value: "-", done: false };
    }
    if (/add to the current engraving/i.test(txt)) {
      return { kind: "key", value: "n", done: false };
    }
    return null;
  }
  if (reqType === WEB_REQ.GETLIN) {
    if (/what do you want to (?:write|engrave)/i.test(txt)) {
      return { kind: "line", value: "Elbereth", done: true };
    }
    return null;
  }
  return null;
}

/**
 * Find the best unlocking tool in the hero's inventory (skeleton/master/unidentified key > lock pick > credit card).
 */
export function findUnlockToolSlot(
  items: ReadonlyArray<{ slot: string; name?: string; text?: string }>
): UnlockToolMatch | null {
  const priorities: RegExp[] = [
    /\b(skeleton key|master key|key)\b/i,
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

export interface UnpaidSummary {
  count: number;
  totalGold: number;
}

export interface FloorContainerInfo {
  hasRigidContainer: boolean;
  hasLockedRigidContainer: boolean;
  hasUnlockedRigidContainer: boolean;
  hasSoftBag: boolean;
  hasCorpse: boolean;
}

export interface LightSourceMatch {
  slot: string;
  name: string;
  lit: boolean;
  isMagic: boolean;
}

export interface BoulderBreakerMatch {
  slot: string;
  name: string;
  commandKey: "a" | "z";
}

export interface AdjacentTileTarget {
  x: number;
  y: number;
  dirKey: string;
  name: string;
}

export const UNIHORN_CURABLE_MASK =
  0x00000002 | // Blind
  0x00000008 | // Confused
  0x00000080 | // FoodPois
  0x00000400 | // Hallucinating
  0x00400000 | // Stunned
  0x01000000;  // TermIll

/**
 * 1. Summarize unpaid shop items carried in inventory.
 */
export function summarizeUnpaidItems(
  items: ReadonlyArray<{ parsed?: { unpaid?: boolean; price?: number | null }; text?: string }>
): UnpaidSummary {
  let count = 0;
  let totalGold = 0;
  for (const it of items) {
    const isUnpaid = it.parsed?.unpaid ?? /\bunpaid\b/i.test(it.text || "");
    if (!isUnpaid) continue;
    count++;
    if (typeof it.parsed?.price === "number" && it.parsed.price > 0) {
      totalGold += it.parsed.price;
    } else {
      const m = (it.text || "").match(/(\d+)\s*zorkmids?/i);
      if (m) totalGold += parseInt(m[1], 10);
    }
  }
  return { count, totalGold };
}

export function hasNearbyShopkeeper(
  heroX: number,
  heroY: number,
  monsters: Iterable<{ x: number; y: number; name: string }>,
  radius = 5
): boolean {
  for (const m of monsters) {
    if (!/shopkeeper/i.test(m.name)) continue;
    const d = Math.max(Math.abs(m.x - heroX), Math.abs(m.y - heroY));
    if (d <= radius) return true;
  }
  return false;
}

/**
 * Filter out floor items that NetHack never lets normal players pick up as a default Spacebar action:
 * - Attached punishment iron chain (CHAIN_CLASS = 16)
 * - Boulders (6000 aum; e.g. dropped on the player's square by a Scroll of Earth or falling rock)
 */
export function filterPickableFloorItems<T extends { oclass?: number; name: string }>(
  floorItems: ReadonlyArray<T>
): T[] {
  return floorItems.filter(
    (fi) =>
      fi.oclass !== 16 &&
      !/\biron chain\b/i.test(fi.name) &&
      !/\bboulders?\b/i.test(fi.name)
  );
}

/**
 * 2 & 3. Distinguish rigid lockable containers (chests/boxes), soft bags (sacks), and corpses on the floor.
 */
export function classifyFloorContainers(
  floorItems: ReadonlyArray<{ name: string }>
): FloorContainerInfo {
  let hasRigidContainer = false;
  let hasLockedRigidContainer = false;
  let hasUnlockedRigidContainer = false;
  let hasSoftBag = false;
  let hasCorpse = false;
  for (const fi of floorItems) {
    if (/\b(chest|large box|ice box)\b/i.test(fi.name)) {
      hasRigidContainer = true;
      if (/\blocked\b/i.test(fi.name)) hasLockedRigidContainer = true;
      if (/\b(broken|unlocked)\b/i.test(fi.name)) hasUnlockedRigidContainer = true;
    } else if (/\b(sack|bag)\b/i.test(fi.name)) {
      hasSoftBag = true;
    }
    if (/\bcorpse\b/i.test(fi.name)) hasCorpse = true;
  }
  return {
    hasRigidContainer,
    hasLockedRigidContainer,
    hasUnlockedRigidContainer,
    hasSoftBag,
    hasCorpse,
  };
}

/**
 * 4. Find a carried lamp or lantern (prefers already-lit lamp if looking to extinguish, else magic > brass > oil).
 */
export function findLightSourceSlot(
  items: ReadonlyArray<{ slot: string; name?: string; text?: string }>
): LightSourceMatch | null {
  const candidates: LightSourceMatch[] = [];
  for (const it of items) {
    if (!it.slot) continue;
    const raw = it.text || it.name || "";
    if (!/\b(brass lantern|oil lamp|magic lamp|lamp)\b/i.test(raw)) continue;
    if (/\bcursed\b/i.test(raw)) continue;
    candidates.push({
      slot: it.slot,
      name: it.name || raw,
      lit: /\(lit\b/i.test(raw),
      isMagic: /\bmagic lamp\b/i.test(raw),
    });
  }
  if (candidates.length === 0) return null;
  const lit = candidates.find((c) => c.lit);
  if (lit) return lit;
  return (
    candidates.find((c) => c.isMagic) ||
    candidates.find((c) => /\bbrass lantern\b/i.test(c.name)) ||
    candidates[0]
  );
}

/**
 * Track whether the hero's face is genuinely coated in sticky cream/venom/grease.
 * Misses/blocks never dirty the face, and "already clean" / "can see again" always clears it.
 */
export function updateFaceDirtyFromMessage(current: boolean, rawMsg: string): boolean {
  const low = rawMsg.toLowerCase();
  if (/\b(wipe|already clean|face is clean|can see again|no longer blind|vision clears)\b/.test(low)) {
    return false;
  }
  if (/\b(miss|misses|missed|dodge|dodges|blocks|blocked|reflects|reflected|almost hit)\b/.test(low)) {
    return current;
  }
  if (
    /\b(cream pie|venom|grease)\b/.test(low) &&
    /\b(face|eyes|blind|blinds|blinding|squirt|splashes? (?:you|your|into))\b/.test(low)
  ) {
    return true;
  }
  return current;
}

export const LEVITATION_MASK = 0x00004000;

/**
 * Return true when the hero is levitating (cannot reach floor items, bags, traps, or stairs).
 */
export function isHeroLevitating(condMask: number): boolean {
  return (condMask & LEVITATION_MASK) !== 0;
}

/**
 * 5. Find a one-press status cure (Wipe Face when blinded by cream/venom, or Apply Unicorn Horn).
 */
export function findStatusCureAction(
  condMask: number,
  faceDirty: boolean,
  items: ReadonlyArray<{ slot: string; name?: string; text?: string }>
): { id: string; label: string; act: ContextAction } | null {
  if (faceDirty) {
    return {
      id: "wipe_face",
      label: "Wipe Face",
      act: { id: "wipe_face", label: "Wipe Face", icon: "W", kind: "extcmd", extcmd: "wipe" },
    };
  }
  const BLIND_MASK = 0x00000002;
  if ((condMask & UNIHORN_CURABLE_MASK) === BLIND_MASK) {
    const wornCover = items.find((it) => {
      const raw = it.text || it.name || "";
      return (
        Boolean(it.slot) &&
        /\b(blindfold|towel)\b/i.test(raw) &&
        /\((?:being worn|wrapped around your eyes|on your (?:eyes|face))\b/i.test(raw)
      );
    });
    if (wornCover) {
      const raw = wornCover.text || wornCover.name || "";
      const isTowel = /\btowel\b/i.test(raw);
      const label = isTowel ? "Remove Towel" : "Remove Blindfold";
      return {
        id: "remove_blindfold",
        label,
        act: { id: "remove_blindfold", label, icon: "R", kind: "keys", keys: `R${wornCover.slot}` },
      };
    }
  }
  if ((condMask & UNIHORN_CURABLE_MASK) !== 0) {
    const horn = items.find((it) => {
      const raw = it.text || it.name || "";
      return Boolean(it.slot) && /\bunicorn horn\b/i.test(raw) && !/\bcursed\b/i.test(raw);
    });
    if (horn) {
      return {
        id: "apply_unihorn",
        label: "Apply Unicorn Horn",
        act: { id: "apply_unihorn", label: "Apply Unicorn Horn", icon: "a", kind: "keys", keys: `a${horn.slot}` },
      };
    }
  }
  return null;
}

/**
 * 6. Find a carried tool or identified wand capable of breaking a stuck boulder.
 */
export function findBoulderBreakerSlot(
  items: ReadonlyArray<{ slot: string; name?: string; text?: string }>
): BoulderBreakerMatch | null {
  for (const it of items) {
    const raw = it.text || it.name || "";
    if (it.slot && /\b(dwarvish mattock|pick-axe)\b/i.test(raw)) {
      return { slot: it.slot, name: it.name || raw, commandKey: "a" };
    }
  }
  for (const it of items) {
    const raw = it.text || it.name || "";
    if (it.slot && /\bwand of striking\b/i.test(raw) && !/:\s*0\)/.test(raw)) {
      return { slot: it.slot, name: it.name || raw, commandKey: "z" };
    }
  }
  return null;
}

export function findAdjacentStuckBoulder(
  heroX: number,
  heroY: number,
  levelEpoch: number,
  stuckBoulder: { levelEpoch: number; x: number; y: number } | null,
  getCell: (x: number, y: number) => MapCell | null,
  meta: AtlasMeta | null
): AdjacentTileTarget | null {
  if (!stuckBoulder || stuckBoulder.levelEpoch !== levelEpoch) return null;
  const dx = stuckBoulder.x - heroX;
  const dy = stuckBoulder.y - heroY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1) return null;
  const cell = getCell(stuckBoulder.x, stuckBoulder.y);
  const fgName =
    cell && cell.fgTile !== WEB_TILE_NONE
      ? meta?.tiles[cell.fgTile]?.name.toLowerCase() || ""
      : "";
  if (!fgName.includes("boulder")) return null;
  const dirKey = deltaToDirKey(dx, dy);
  if (!dirKey) return null;
  return { x: stuckBoulder.x, y: stuckBoulder.y, dirKey, name: "Boulder" };
}

/**
 * 7. Find an adjacent visible disarmable trap so hero can Untrap it without the compass picker.
 * Matches only the 6 floor trap types NetHack's #untrap actually disarms (trap.c):
 * bear trap, dart trap, arrow trap, land mine, squeaky board, and spider web.
 */
const DISARMABLE_TRAP_RE =
  /\b(bear ?trap|dart trap|arrow trap|land mine|squeaky board|spider web|web)\b/i;

export function findAdjacentDisarmableTrap(
  heroX: number,
  heroY: number,
  getCell: (x: number, y: number) => MapCell | null,
  meta: AtlasMeta | null
): AdjacentTileTarget | null {
  const deltas: ReadonlyArray<[number, number]> = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  for (const [dx, dy] of deltas) {
    const tx = heroX + dx;
    const ty = heroY + dy;
    const cell = getCell(tx, ty);
    if (!cell || !cell.seen) continue;
    const fgName =
      cell.fgTile !== WEB_TILE_NONE ? meta?.tiles[cell.fgTile]?.name || "" : "";
    const bgName =
      cell.bgTile !== WEB_TILE_NONE ? meta?.tiles[cell.bgTile]?.name || "" : "";
    const matchName = DISARMABLE_TRAP_RE.test(fgName)
      ? fgName
      : DISARMABLE_TRAP_RE.test(bgName)
      ? bgName
      : "";
    if (!matchName) continue;
    const dirKey = deltaToDirKey(dx, dy);
    if (dirKey) {
      return {
        x: tx,
        y: ty,
        dirKey,
        name: matchName.replace(/\b\w/g, (c) => c.toUpperCase()),
      };
    }
  }
  return null;
}

/**
 * 8. Find a carried bag (preferring bag of holding > oilskin sack > sack) to stash weight when encumbered.
 */
export function findStashBagSlot(
  items: ReadonlyArray<{ slot: string; name?: string; text?: string }>
): UnlockToolMatch | null {
  const priorities: RegExp[] = [
    /\bbag of holding\b/i,
    /\boilskin sack\b/i,
    /\bsack\b/i,
  ];
  for (const re of priorities) {
    const hit = items.find((it) => {
      const raw = it.text || it.name || "";
      return Boolean(it.slot) && re.test(raw) && !/\bcursed\b/i.test(raw);
    });
    if (hit) return { slot: hit.slot, name: hit.name || hit.text || "" };
  }
  return null;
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

  const isStatueCell = (cell.mgFlags & MG_FLAGS.STATUE) !== 0;
  const displayFg = resolveDisplayTileId(cell.fgTile, cell.mgFlags, meta?.decalOffset ?? 1515);
  const fgMeta = displayFg !== WEB_TILE_NONE ? meta?.tiles[displayFg] : null;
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
    const onAltar = bgLow.includes("altar") || heroTerrainTyp === TERRAIN_TYP.ALTAR;
    if (onAltar) {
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
      { id: "engrave", label: "Engrave", icon: "E", hint: "E", kind: "keys", keys: "E" }
    );
    if (!onAltar) {
      actions.push({ id: "pray_any", label: "Pray", icon: "+", hint: "#pray", kind: "extcmd", extcmd: "pray" });
    }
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
    return { title: formatTileDisplayName(fgName, displayFg), subtitle: "Stand on altar to pray or offer", x: cell.x, y: cell.y, actions };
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
    return { title: formatTileDisplayName(fgName, displayFg), subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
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
    return { title: formatTileDisplayName(fgName, displayFg), subtitle: `Hazard · Distance ${dist}`, x: cell.x, y: cell.y, actions };
  }

  // 7. Objects / Loot on floor (with dedicated Chest / Box / Container actions, plus Statues!)
  if ((displayFg >= 789 && displayFg < 1272) || isStatueCell) {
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
          onArrive: {
            id: "do_untrap",
            label: "Untrap",
            icon: "U",
            kind: "extcmd",
            extcmd: "untrap",
            dirKey: ".",
            ynAuto: { match: /check it for traps/i, key: "y" },
          },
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
        title: `${formatTileDisplayName(fgName, displayFg)}${isStatueCell ? " · Statue" : ""}`,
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
      title: `${formatTileDisplayName(fgName, displayFg)}${isStatueCell ? " · Statue" : ""}`,
      subtitle: isStatueCell
        ? `Statue · Distance ${dist}`
        : (cell.mgFlags & MG_FLAGS.OBJPILE) !== 0
        ? "Item pile · Walk here to pick up"
        : `Item · Distance ${dist}`,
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
    return { title: formatTileDisplayName(fgName, displayFg), subtitle: "Solid rock", x: cell.x, y: cell.y, actions };
  }

  // 9. Default Floor / Corridor
  actions.push(
    { id: "walk", label: "Walk Here", icon: ">", primary: true, kind: "walk", targetX: cell.x, targetY: cell.y },
    { id: "explore", label: "Auto-Explore", icon: "*", kind: "auto_explore" },
    { id: "search", label: "Search Nearby", icon: "?", hint: "s", kind: "keys", keys: "s" }
  );
  return { title: formatTileDisplayName(fgName, displayFg), subtitle: `Distance ${dist}`, x: cell.x, y: cell.y, actions };
}

/**
 * Return a repeating YN auto-answer for 1-click inventory Eat (`e<slot>`) and Drink (`q<slot>`)
 * actions so standing on floor corpses or a fountain/sink automatically declines the floor
 * prompt ("n") and proceeds straight to the chosen pack item.
 */
export function buildInventoryQuickUseYnAuto(
  keys?: string
): { match: RegExp; key: string; repeat?: boolean } | null {
  if (!keys) return null;
  if (/^e[a-zA-Z]$/.test(keys)) {
    return {
      match: /^there (?:is|are) .+ here; eat (?:it|one)\?/i,
      key: "n",
      repeat: true,
    };
  }
  if (/^q[a-zA-Z]$/.test(keys)) {
    return {
      match: /^drink from the (?:fountain|sink)\?/i,
      key: "n",
      repeat: true,
    };
  }
  return null;
}

export interface FloorBarAnchorInput {
  heroScreenX: number;
  heroScreenY: number;
  tilePx: number;
  barWidth: number;
  barHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  bottomSafe: number;
  heroX: number;
  heroY: number;
  monsters: Iterable<{ x: number; y: number }>;
  /** Bounding boxes (e.g. `#status-panel`) that `#floor-bar` must never overlap. */
  avoidRects?: ReadonlyArray<{ left: number; top: number; right: number; bottom: number }>;
}

/**
 * Anchor `#floor-bar` directly beneath the hero tile, automatically shifting it below
 * the south-adjacent row (or above the hero if near the bottom edge) whenever any monster
 * occupies `(heroX-halfSpan..heroX+halfSpan, heroY+1)`, and nudging clear of `avoidRects`
 * such as `#status-panel` so docked HUD panels are never clipped.
 */
export function computeFloorBarPosition(input: FloorBarAnchorInput): { left: number; top: number } {
  const {
    heroScreenX,
    heroScreenY,
    tilePx,
    barWidth,
    barHeight,
    viewportWidth,
    viewportHeight,
    bottomSafe,
    heroX,
    heroY,
    monsters,
    avoidRects = [],
  } = input;

  const minLeft = barWidth / 2 + 12;
  const maxLeft = Math.max(minLeft, viewportWidth - barWidth / 2 - 12);
  let left = Math.max(minLeft, Math.min(maxLeft, heroScreenX));
  const maxTop = viewportHeight - barHeight - bottomSafe;
  const defaultTop = heroScreenY + tilePx * 0.65;

  let southRowOccupied = false;
  let southSecondRowOccupied = false;
  const halfSpanTiles = Math.max(1, Math.ceil(barWidth / (2 * Math.max(1, tilePx))));
  for (const m of monsters) {
    if (Math.abs(m.x - heroX) <= halfSpanTiles) {
      if (m.y === heroY + 1) southRowOccupied = true;
      else if (m.y === heroY + 2) southSecondRowOccupied = true;
    }
  }

  let top: number;
  if (!southRowOccupied) {
    top = Math.max(56, Math.min(maxTop, defaultTop));
  } else {
    // Clear the entire south-adjacent tile `[+0.5*tilePx, +1.5*tilePx]` so the monster sprite and HP bar stay visible.
    // If a second row south is also crowded (combat swarm), flip cleanly above the hero instead.
    const shiftedBelow = heroScreenY + tilePx * 1.72;
    const shiftedAbove = heroScreenY - tilePx * 0.65 - barHeight;
    if (southSecondRowOccupied && shiftedAbove >= 56) {
      top = Math.min(maxTop, shiftedAbove);
    } else if (shiftedBelow <= maxTop) {
      top = Math.max(56, shiftedBelow);
    } else {
      // Fallback near the bottom viewport edge: tuck cleanly above the hero tile
      top = Math.max(56, Math.min(maxTop, shiftedAbove));
    }
  }

  const PAD = 8;
  const hitsAvoid = (cx: number, t: number) => {
    const l = cx - barWidth / 2;
    const r = cx + barWidth / 2;
    const b = t + barHeight;
    return avoidRects.find((a) => l < a.right + PAD && r > a.left - PAD && t < a.bottom + PAD && b > a.top - PAD);
  };

  const hit = hitsAvoid(left, top);
  if (hit) {
    const nudgedRight = hit.right + PAD + barWidth / 2;
    if (nudgedRight <= maxLeft && !hitsAvoid(nudgedRight, top)) {
      left = nudgedRight;
    } else {
      const aboveHero = Math.max(56, Math.min(maxTop, heroScreenY - tilePx * 0.65 - barHeight));
      if (!hitsAvoid(left, aboveHero)) {
        top = aboveHero;
      } else {
        const aboveRect = Math.max(56, hit.top - barHeight - PAD);
        top = aboveRect;
      }
    }
  }

  return { left, top };
}

/** Hide #floor-bar whenever a modal or targeting overlay owns screen focus. */
export function shouldHideFloorBarForOverlay(state: {
  directionPromptActive: boolean;
  tileTargetMode: boolean;
  contextMenuOpen: boolean;
  modalOpen: boolean;
}): boolean {
  return (
    state.directionPromptActive ||
    state.tileTargetMode ||
    state.contextMenuOpen ||
    state.modalOpen
  );
}

/** Auto-confirm pattern when clicking #floor-bar Eat on a safe non-corpse food item. */
export const FLOOR_EAT_YN_AUTO: { match: RegExp; key: string } = {
  match: /^there is\b(?!.*\b(?:cockatrice|chickatrice|medusa|corpse)\b).+here;\s*eat it\??$/i,
  key: "y",
};
