/**
 * Legal, zero-spoiler NetHack 5.0.1 shop price-identification helper.
 * Deduces candidate item identities strictly from the shop's advertised unit price,
 * the hero's Charisma bracket, and already-discovered item names.
 */

export type PriceIdClass = "scroll" | "potion" | "wand" | "ring" | "amulet" | "spellbook";

export interface PriceIdHint {
  itemClass: PriceIdClass;
  basePrices: number[];
  candidates: string[];
  summary: string;
  tooltip: string;
}

const BASE_PRICE_TABLES: Record<PriceIdClass, Record<number, ReadonlyArray<string>>> = {
  scroll: {
    20: ["Identify"],
    50: ["Light"],
    60: ["Enchant Weapon", "Blank Paper"],
    80: ["Enchant Armor", "Remove Curse"],
    100: [
      "Confuse Monster",
      "Destroy Armor",
      "Fire",
      "Food Detection",
      "Gold Detection",
      "Magic Mapping",
      "Scare Monster",
      "Teleportation",
    ],
    200: ["Amnesia", "Create Monster", "Earth", "Taming"],
    300: ["Charging", "Genocide", "Punishment", "Stinking Cloud"],
  },
  potion: {
    20: ["Healing"],
    50: ["Booze", "Fruit Juice", "See Invisible", "Sickness"],
    100: ["Confusion", "Extra Healing", "Hallucination", "Restore Ability", "Sleeping"],
    150: ["Blindness", "Gain Energy", "Invisibility", "Monster Detection", "Object Detection"],
    200: ["Enlightenment", "Full Healing", "Levitation", "Polymorph", "Speed"],
    250: ["Acid", "Oil"],
    300: ["Gain Ability", "Gain Level", "Paralysis"],
  },
  wand: {
    100: ["Light", "Nothing"],
    150: ["Digging", "Enlightenment", "Locking", "Magic Missile", "Make Invisible", "Opening", "Probing", "Secret Door Detection", "Slow Monster", "Speed Monster", "Stasis", "Striking", "Undead Turning"],
    175: ["Cold", "Fire", "Lightning", "Sleep"],
    200: ["Cancellation", "Create Monster", "Polymorph", "Teleportation"],
    500: ["Death", "Wishing"],
  },
  ring: {
    100: ["Adornment", "Hunger", "Protection", "Protection from Shape Changers", "Stealth", "Sustain Ability", "Warning"],
    150: ["Aggravate Monster", "Cold Resistance", "Gain Constitution", "Gain Strength", "Increase Accuracy", "Increase Damage", "Invisibility", "Poison Resistance", "See Invisible", "Shock Resistance"],
    200: ["Fire Resistance", "Free Action", "Levitation", "Regeneration", "Searching", "Slow Digestion", "Teleportation"],
    300: ["Conflict", "Polymorph", "Polymorph Control", "Teleport Control"],
  },
  amulet: {
    150: ["Change", "ESP", "Flying", "Guarding", "Life Saving", "Magical Breathing", "Reflection", "Restful Sleep", "Strangulation", "Unchanging", "Versus Poison"],
  },
  spellbook: {
    100: ["Force Bolt", "Healing", "Detect Monsters", "Light", "Knock", "Jumping", "Protection", "Confuse Monster"],
    200: ["Drain Life", "Create Monster", "Detect Food", "Magic Missile", "Slow Monster", "Cure Blindness", "Wizard Lock", "Chain Lightning"],
    300: ["Sleep", "Remove Curse", "Clairvoyance", "Detect Unseen", "Identify", "Cause Fear", "Haste Self", "Cure Sickness", "Extra Healing", "Stone to Flesh"],
    400: ["Cone of Cold", "Fireball", "Detect Treasure", "Invisibility", "Levitation", "Restore Ability"],
    500: ["Dig", "Charm Monster", "Magic Mapping"],
    600: ["Polymorph", "Turn Undead", "Teleport Away", "Create Familiar"],
    700: ["Cancellation", "Finger of Death"],
  },
};

function detectUnidentifiedClass(itemName: string): PriceIdClass | null {
  const low = itemName.trim().toLowerCase();
  if (!low) return null;
  // Skip items that are already formally identified ("Scroll of Identify", "Potion of Speed", "Amulet versus Poison", etc.)
  if (/\b(?:of|versus|blank paper|water)\b/i.test(low) && !/\bscrolls?\s+labeled\b/i.test(low)) {
    return null;
  }
  if (/\bscrolls?\s+labeled\b/i.test(low)) return "scroll";
  if (/\bpotions?\b/i.test(low)) return "potion";
  if (/\bwands?\b/i.test(low)) return "wand";
  if (/\brings?\b/i.test(low)) return "ring";
  if (/\bamulets?\b/i.test(low)) return "amulet";
  if (/\bspellbooks?\b/i.test(low)) return "spellbook";
  return null;
}

/**
 * Compute NetHack's legal buy-price multipliers for a hero's Charisma score
 * (including the optional +1/3 shopkeeper tourist/dumb-item surcharge).
 */
export function getShopBuyMultipliers(charisma?: number | null): number[] {
  let baseMults: number[];
  if (typeof charisma === "number" && Number.isFinite(charisma) && charisma > 0) {
    let ch = 1.0;
    if (charisma <= 5) ch = 2.0;
    else if (charisma <= 7) ch = 1.5;
    else if (charisma <= 10) ch = 4 / 3;
    else if (charisma <= 15) ch = 1.0;
    else if (charisma <= 17) ch = 0.75;
    else if (charisma === 18) ch = 2 / 3;
    else ch = 0.5;
    baseMults = [ch];
  } else {
    baseMults = [1.0, 4 / 3, 0.75];
  }
  const out = new Set<number>();
  for (const m of baseMults) {
    out.add(m);
    out.add(m * (4 / 3)); // 33% shop surcharge
  }
  return Array.from(out);
}

/**
 * Deduce possible NetHack base-price identities for an unidentified shop item.
 */
export function deducePriceCandidates(
  itemName: string,
  unitPrice: number | null | undefined,
  opts?: {
    charisma?: number | null;
    discoveredNames?: ReadonlySet<string>;
  }
): PriceIdHint | null {
  if (!unitPrice || unitPrice <= 0) return null;
  const itemClass = detectUnidentifiedClass(itemName);
  if (!itemClass) return null;
  const table = BASE_PRICE_TABLES[itemClass];
  const mults = getShopBuyMultipliers(opts?.charisma);

  const matchedBasePrices: number[] = [];
  const candidateSet = new Set<string>();

  for (const [baseStr, names] of Object.entries(table)) {
    const base = Number(baseStr);
    const matches = mults.some((m) => {
      const expected = base * m;
      return Math.abs(Math.round(expected) - unitPrice) <= 1 || Math.abs(Math.floor(expected) - unitPrice) <= 1;
    });
    if (matches) {
      matchedBasePrices.push(base);
      const hasScrollLabel = /\bscrolls?\s+labeled\b/i.test(itemName);
      for (const nm of names) {
        if (hasScrollLabel && nm === "Blank Paper") continue;
        if (opts?.discoveredNames && opts.discoveredNames.has(`${itemClass}:${nm.toLowerCase()}`)) {
          continue;
        }
        candidateSet.add(nm);
      }
    }
  }

  const candidates = Array.from(candidateSet);
  if (candidates.length === 0) return null;

  const baseTag = matchedBasePrices.map((p) => `${p} Au`).join("/");
  const summary =
    candidates.length === 1
      ? `Price ID: ${candidates[0]}`
      : candidates.length <= 2
      ? `Price ID: ${candidates.join(" / ")}`
      : `Price ID (${baseTag}): ${candidates.slice(0, 2).join(", ")} +${candidates.length - 2}`;

  const tooltip = `Base price ${baseTag} (${unitPrice} Au shop quote) — possible ${itemClass}s: ${candidates.join(", ")}`;

  return {
    itemClass,
    basePrices: matchedBasePrices,
    candidates,
    summary,
    tooltip,
  };
}
