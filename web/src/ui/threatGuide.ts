import { MG_FLAGS, WEB_MON, WEB_TILE_NONE, type MonsterTelem } from "../engine/protocol";
import { MAP_COLS, type MapCell } from "../engine/session";
import { isCellHostile, isTelemetryMonsterRevealed } from "../engine/pathfinding";

export interface MonsterThreatProfile {
  severity: "lethal" | "warn" | "info";
  headline: string;
  tip: string;
}

interface ThreatRule {
  pattern: RegExp;
  profile: MonsterThreatProfile;
}

const THREAT_RULES: ReadonlyArray<ThreatRule> = [
  {
    pattern: /\b(cockatrice|chickatrice)\b/i,
    profile: {
      severity: "lethal",
      headline: "Petrifying Touch & Hiss",
      tip: "Avoid bare-handed corpse contact; wear gloves and keep lizard corpses handy.",
    },
  },
  {
    pattern: /\bfloating eye\b/i,
    profile: {
      severity: "lethal",
      headline: "Passive Paralyzing Gaze",
      tip: "Do not melee without blindness or reflection; throw daggers or zap from range.",
    },
  },
  {
    pattern: /\bmedusa\b/i,
    profile: {
      severity: "lethal",
      headline: "Stoning Gaze",
      tip: "Requires Reflection or a Blindfold before entering line of sight.",
    },
  },
  {
    pattern: /\b(master )?mind flayer\b/i,
    profile: {
      severity: "lethal",
      headline: "Brain Drain & Amnesia",
      tip: "Wipes map memory and drains INT; keep distance or use Elbereth/greased helm.",
    },
  },
  {
    pattern: /\b(arch-?lich|master lich|demilich|lich)\b/i,
    profile: {
      severity: "lethal",
      headline: "Curse, Summon & Touch of Cold",
      tip: "High magic threat; use sanctuary, magic resistance, and fast melee burst.",
    },
  },
  {
    pattern: /\bgreen slime\b/i,
    profile: {
      severity: "lethal",
      headline: "Turns Hero to Slime",
      tip: "Cure slime immediately with Fire or Unicorn Horn; kill from range.",
    },
  },
  {
    pattern: /\b(death|famine|pestilence)\b/i,
    profile: {
      severity: "lethal",
      headline: "Astral Rider",
      tip: "Cannot die permanently; zap past or neutralize from range. Never zap Death at Death.",
    },
  },
  {
    pattern: /\bwizard of yendor\b/i,
    profile: {
      severity: "lethal",
      headline: "Steals Quest Artifact & Curses",
      tip: "Kill quickly with reflection/magic resistance before he clones or steals.",
    },
  },
  {
    pattern: /\bhigh (priest|priestess|cleric)\b/i,
    profile: {
      severity: "lethal",
      headline: "Sanctum Guardian & Cleric Spells",
      tip: "Guards the Amulet of Yendor; susceptible to Wand of Death or heavy melee burst.",
    },
  },
  {
    pattern: /\b(demogorgon|orcus|asmodeus|baalzebub|juiblex|yeenoghu|dispater|geryon|vlad)\b/i,
    profile: {
      severity: "lethal",
      headline: "Demon Lord / Unique Boss",
      tip: "Watch for curses, wands, and summoning; fight with full HP and magic resistance.",
    },
  },
  {
    pattern: /\b(balrog|pit fiend|nalfeshnee|marilith|vrock|hezrou|glabrezu)\b/i,
    profile: {
      severity: "warn",
      headline: "Major Demon · Summons & Heavy Melee",
      tip: "Fight in 1-tile bottlenecks and watch for grab attacks or summoned allies.",
    },
  },
  {
    pattern: /\bdisenchanter\b/i,
    profile: {
      severity: "warn",
      headline: "Drains Weapon & Armor Enchantments",
      tip: "Attack with ranged weapons or spells so your +N gear stays intact.",
    },
  },
  {
    pattern: /\brust monster\b/i,
    profile: {
      severity: "warn",
      headline: "Corrodes Iron Gear",
      tip: "Switch off un-rustproofed iron weapons or kill from range.",
    },
  },
  {
    pattern: /\b(wood|water|mountain) nymph\b/i,
    profile: {
      severity: "warn",
      headline: "Steals Worn Armor & Teleports",
      tip: "Avoid melee if carrying critical gear; finish from range.",
    },
  },
  {
    pattern: /\bleprechaun\b/i,
    profile: {
      severity: "warn",
      headline: "Steals Gold & Teleports",
      tip: "Stash excess gold in a bag or finish quickly from range.",
    },
  },
  {
    pattern: /\b(small|large|giant) mimic\b/i,
    profile: {
      severity: "warn",
      headline: "Sticky Grab & Disguise",
      tip: "Holds you in place until slain or broken free.",
    },
  },
  {
    pattern: /\bumber hulk\b/i,
    profile: {
      severity: "warn",
      headline: "Confusing Gaze",
      tip: "Keep a Unicorn Horn ready or blindfold/reflect its gaze.",
    },
  },
  {
    pattern: /\b(vampire(?!\s+bat)|vampire lord|wraith|barrow wight|nazgul)\b/i,
    profile: {
      severity: "warn",
      headline: "Level Drain Attack",
      tip: "Drain resistance (like Excalibur) blocks XP level loss.",
    },
  },
  {
    pattern: /\b(purple worm|jabberwock|minotaur)\b/i,
    profile: {
      severity: "warn",
      headline: "Heavy Melee / Engulf Threat",
      tip: "High burst damage; watch HP closely or soften at range.",
    },
  },
  {
    pattern: /\b(gray|brown|black) (ooze|pudding)\b|\bgelatinous cube\b/i,
    profile: {
      severity: "warn",
      headline: "Corrosive / Acidic Body",
      tip: "Engulfs floor loot and can corrode iron weapons.",
    },
  },
  {
    pattern: /\b(soldier ant|killer bee|giant spider|scorpion)\b/i,
    profile: {
      severity: "warn",
      headline: "Fast & Poisonous",
      tip: "Fight in corridors 1-on-1; watch for poison without Poison Resistance.",
    },
  },
  {
    pattern: /\b(priest|priestess|cleric)\b/i,
    profile: {
      severity: "info",
      headline: "Temple Cleric · Spells & Curses",
      tip: "Peaceful priests guard aligned temples; hostile Moloch priests cast clerical spells and summon insects.",
    },
  },
  {
    pattern: /\b(shopkeeper|watchman|watch captain)\b/i,
    profile: {
      severity: "info",
      headline: "Lawful / Peaceful NPC",
      tip: "Do not attack unless prepared; killing angers guards or gods.",
    },
  },
];

/**
 * Look up non-spoiler tactical guidance for NetHack's iconic high-consequence monsters.
 */
export function getMonsterThreatProfile(monsterName: string): MonsterThreatProfile | null {
  const n = (monsterName || "").trim();
  if (!n) return null;
  for (const rule of THREAT_RULES) {
    if (rule.pattern.test(n)) return rule.profile;
  }
  return null;
}

export interface MisclickWarning {
  title: string;
  body: string;
  confirmLabel: string;
}

/**
 * Evaluate whether a direct map-tile click would walk straight onto a known visible trap.
 */
export function checkMapClickHazard(
  tileName: string,
  hazardKind: "trap" | "door" | null,
  levitating: boolean
): MisclickWarning | null {
  if (hazardKind !== "trap" || levitating) return null;
  const clean = tileName.trim() || "Visible Hazard";
  return {
    title: `Step onto ${clean}?`,
    body: `You clicked directly onto a visible ${clean.toLowerCase()}. Stepping here may damage, trap, or drown you.`,
    confirmLabel: "Step Anyway",
  };
}

/**
 * Evaluate high-consequence inventory or container actions (known-cursed Bag of Holding,
 * Bag of Holding explosion hazards, or equipping known-cursed gear).
 */
export function checkItemActionSafety(
  verbLabel: string,
  itemText: string,
  opts?: { isBagOfHoldingPut?: boolean; isContainerTakeOut?: boolean; containerText?: string }
): MisclickWarning | null {
  const verb = (verbLabel || "").trim().toLowerCase();
  const text = (itemText || "").trim();
  const low = text.toLowerCase();

  // 1. Bag of Holding explosion hazard when putting items inside
  if (opts?.isBagOfHoldingPut) {
    if (/\b(wand of cancellation|bag of holding|bag of tricks)\b/.test(low)) {
      return {
        title: "Bag of Holding Explosion Risk!",
        body: `Putting ${text} inside a Bag of Holding causes a magical implosion that destroys everything inside.`,
        confirmLabel: "Put In Anyway",
      };
    }
  }

  // 2. Opening or taking items out of a known-cursed Bag of Holding
  const containerLow = (opts?.containerText || text).toLowerCase();
  const isCursedBoH = /\bcursed\b/.test(containerLow) && /\bbag of holding\b/.test(containerLow);
  if (isCursedBoH && (opts?.isContainerTakeOut || /open|loot|apply|use|take out/.test(verb))) {
    return {
      title: "Open Cursed Bag of Holding?",
      body: "Taking items out of a cursed Bag of Holding can permanently vanish them. Uncurse it with Holy Water or Remove Curse first.",
      confirmLabel: "Open Anyway",
    };
  }

  // 3. Equipping or wielding a known-cursed item
  if (/\bcursed\b/.test(low) && /\b(wear|wield|put on|equip)\b/.test(verb)) {
    return {
      title: "Equip Cursed Item?",
      body: `${text} is known to be cursed and will weld onto you until uncursed.`,
      confirmLabel: "Equip Anyway",
    };
  }

  return null;
}

/**
 * Warn before praying in Gehennom, where your deity cannot hear you and Moloch smites you.
 */
export function checkPrayerSafety(dlvl: string): MisclickWarning | null {
  const raw = (dlvl || "").trim();
  const low = raw.toLowerCase();
  let inGehennom = /\b(gehennom|valley|asmodeus|juiblex|baalzebub|orcus|vlad|wizard|sanctum)\b/.test(low);
  if (!inGehennom) {
    const m = raw.match(/dlvl:\s*(\d+)/i);
    if (m && parseInt(m[1], 10) >= 26) {
      inGehennom = true;
    }
  }
  if (!inGehennom) return null;
  return {
    title: "Pray in Gehennom?",
    body: `You are in ${raw}. Your deity cannot reach you in Gehennom — praying here invites Moloch's wrath.`,
    confirmLabel: "Pray Anyway",
  };
}

export interface VisibleHostileChip {
  id: number;
  x: number;
  y: number;
  tileId: number;
  name: string;
  dist: number;
  hp: number;
  hpMax: number;
  severity: "lethal" | "warn" | "normal";
  tag: string | null;
}

function normalizeMonTileLabel(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/,\s*(?:male|female)$/i, "")
    .replace(/^(?:a|an|the)\s+/i, "")
    .replace(/\b(?:aligned\s+)?(?:priestess|priest)\b/g, "cleric")
    .replace(/\baligned\s+cleric\b/g, "cleric")
    .replace(/\s+/g, " ")
    .trim();
}

function tileNameMatchesMonster(tileName: string | undefined, monName: string): boolean {
  if (!tileName) return false;
  const t = normalizeMonTileLabel(tileName);
  const m = normalizeMonTileLabel(monName);
  if (!t || !m) return false;
  if (t === m) return true;
  if (t.includes(m) || m.includes(t)) return true;
  return false;
}

function resolveMonsterTileFromAtlas(
  monName: string,
  tileNames: ReadonlyArray<string>
): number {
  const m = normalizeMonTileLabel(monName);
  if (!m) return WEB_TILE_NONE;
  const limit = Math.min(tileNames.length, 789);
  let partial = WEB_TILE_NONE;
  for (let i = 0; i < limit; i++) {
    const t = normalizeMonTileLabel(tileNames[i] || "");
    if (!t) continue;
    if (t === m) return i;
    if (partial === WEB_TILE_NONE && (t.includes(m) || m.includes(t))) {
      partial = i;
    }
  }
  return partial;
}

/**
 * Build a compact list of visible hostile monsters strictly from currently revealed map cells
 * (zero unseen/spoiler leaks) for the top-bar Threat Strip.
 */
export function buildVisibleHostileChips(
  monsters: Iterable<Pick<MonsterTelem, "m_id" | "x" | "y" | "hp" | "hpmax" | "flags" | "name">>,
  cells: ReadonlyArray<MapCell>,
  heroX: number,
  heroY: number,
  maxCount = 4,
  tileNames?: ReadonlyArray<string>
): VisibleHostileChip[] {
  const out: VisibleHostileChip[] = [];
  const seenCoords = new Set<number>();
  let totalMonCount = 0;

  const pushThreat = (
    id: number,
    x: number,
    y: number,
    tileId: number,
    rawName: string,
    hp: number,
    hpMax: number
  ) => {
    const dist = Math.max(Math.abs(x - heroX), Math.abs(y - heroY));
    const prof = getMonsterThreatProfile(rawName);
    const isHostilePriest =
      /\b(priest|priestess|cleric)\b/i.test(rawName) && !/\bhigh (priest|priestess|cleric)\b/i.test(rawName);
    const severity: VisibleHostileChip["severity"] =
      prof?.severity === "lethal"
        ? "lethal"
        : prof?.severity === "warn" || isHostilePriest
        ? "warn"
        : "normal";
    const shortTag = isHostilePriest
      ? "Cleric Spells & Curses"
      : prof
      ? prof.headline.split(/[·,/]/)[0].trim()
      : null;
    out.push({
      id,
      x,
      y,
      tileId,
      name: rawName.replace(/\b\w/g, (c) => c.toUpperCase()),
      dist,
      hp,
      hpMax,
      severity,
      tag: shortTag,
    });
  };

  for (const m of monsters) {
    totalMonCount++;
    const idx = m.y * MAP_COLS + m.x;
    if (idx >= 0 && idx < cells.length) seenCoords.add(idx);
    if ((m.flags & (WEB_MON.TAME | WEB_MON.PEACEFUL)) !== 0) continue;
    const cell = idx >= 0 && idx < cells.length ? cells[idx] : null;
    if (!cell || !isTelemetryMonsterRevealed(cell)) continue;

    let resolvedTileId = cell.fgTile !== WEB_TILE_NONE ? cell.fgTile : WEB_TILE_NONE;
    if (tileNames && tileNames.length > 0) {
      const cellTileName = resolvedTileId !== WEB_TILE_NONE ? tileNames[resolvedTileId] : undefined;
      if (!tileNameMatchesMonster(cellTileName, m.name)) {
        // Stale remembered monster tile out of LOS: do not leak the new monster or show the old sprite
        if (!cell.visible && (cell.mgFlags & (MG_FLAGS.INVIS | MG_FLAGS.DETECT)) === 0) {
          continue;
        }
        resolvedTileId = resolveMonsterTileFromAtlas(m.name, tileNames);
      }
    }

    pushThreat(m.m_id, m.x, m.y, resolvedTileId, m.name, m.hp, m.hpmax);
  }

  // When C monster telemetry hits its 32-entry cap (e.g. Blind + ESP on Astral Plane),
  // supplement with nearby live/ESP-detected hostile monster tiles from the map grid
  // so adjacent Riders/Angels are never crowded out by distant fmon-head monsters.
  if (totalMonCount >= 32 && tileNames && tileNames.length > 0) {
    let synthId = -1;
    for (let idx = 0; idx < cells.length; idx++) {
      if (seenCoords.has(idx)) continue;
      const cell = cells[idx];
      if (!cell || (cell.x === heroX && cell.y === heroY)) continue;
      if (!isCellHostile(cell)) continue;
      const dist = Math.max(Math.abs(cell.x - heroX), Math.abs(cell.y - heroY));
      if (dist > 6) continue;
      const rawTile = tileNames[cell.fgTile];
      if (!rawTile) continue;
      const displayName = rawTile
        .replace(/,\s*(?:male|female)$/i, "")
        .replace(/^aligned\s+cleric$/i, "priest")
        .replace(/^high\s+cleric$/i, "high priest")
        .replace(/^cleric$/i, "priest")
        .trim();
      if (!displayName) continue;
      pushThreat(synthId--, cell.x, cell.y, cell.fgTile, displayName, 0, 0);
    }
  }
  const sevRank = (s: VisibleHostileChip["severity"]) => (s === "lethal" ? 0 : s === "warn" ? 1 : 2);
  const tierRank = (c: VisibleHostileChip) => {
    if (c.dist <= 1) return sevRank(c.severity); // 0: ADJ lethal, 1: ADJ warn, 2: ADJ normal
    if (c.severity === "lethal" && c.dist <= 5) return 2; // Close lethal boss/Rider never crowded out by trash mobs
    return 3 + sevRank(c.severity); // 3: lethal, 4: warn, 5: normal
  };
  out.sort((a, b) => {
    const tr = tierRank(a) - tierRank(b);
    if (tr !== 0) return tr;
    if (a.dist !== b.dist) return a.dist - b.dist;
    return sevRank(a.severity) - sevRank(b.severity);
  });
  return out.slice(0, maxCount);
}
