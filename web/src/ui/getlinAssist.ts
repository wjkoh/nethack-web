import type { AtlasMeta } from "../render/webgl2";
import { parseItemDescription } from "./textParser";

export type GetlinAssistKind =
  | "genocide_class"
  | "genocide_species"
  | "polyself"
  | "write_scroll"
  | "write_book"
  | "music_tune"
  | "level_teleport"
  | "vault_guard"
  | "encyclopedia"
  | "wish"
  | "engrave"
  | "name"
  | "plain";

export interface AssistOption {
  label: string;
  value: string;
  subtitle: string;
  spriteLookup: string;
  badge?: string;
  danger?: string;
  group?: string;
}

export interface GetlinAssistModel {
  kind: GetlinAssistKind;
  title: string;
  subtitle: string;
  placeholder: string;
  options: AssistOption[];
  secondaryActions: Array<{ label: string; value: string }>;
}

const GENOCIDE_CLASS_OPTIONS: ReadonlyArray<AssistOption> = [
  {
    label: "Liches",
    value: "L",
    badge: "L",
    spriteLookup: "arch-lich",
    subtitle: "Lich, Demilich, Master Lich, Arch-Lich · Top late-game threat",
  },
  {
    label: "Sea Monsters",
    value: ";",
    badge: ";",
    spriteLookup: "kraken",
    subtitle: "Electric Eel, Giant Eel, Kraken, Piranha · Instant drowning",
  },
  {
    label: "Mind Flayers & Dwarves",
    value: "h",
    badge: "h",
    spriteLookup: "master mind flayer",
    subtitle: "Mind Flayer, Master Mind Flayer, Dwarf, Bugbear",
  },
  {
    label: "Rust Monsters & Disenchanters",
    value: "R",
    badge: "R",
    spriteLookup: "disenchanter",
    subtitle: "Rust Monster, Disenchanter · Destroys armor and weapon enchants",
  },
  {
    label: "Cockatrices",
    value: "c",
    badge: "c",
    spriteLookup: "cockatrice",
    subtitle: "Chickatrice, Cockatrice, Pyrolisk · Instant petrification",
  },
  {
    label: "Vampires",
    value: "V",
    badge: "V",
    spriteLookup: "vampire leader",
    subtitle: "Vampire, Vampire Leader, Vampire Mage · Level draining attacks",
  },
  {
    label: "Nymphs",
    value: "n",
    badge: "n",
    spriteLookup: "water nymph",
    subtitle: "Wood, Water, and Mountain Nymphs · Steal worn gear",
  },
  {
    label: "Dragons",
    value: "D",
    badge: "D",
    spriteLookup: "black dragon",
    subtitle: "Black, Silver, Gray, Red Dragons · Disintegration breath",
  },
  {
    label: "Trolls",
    value: "T",
    badge: "T",
    spriteLookup: "rock troll",
    subtitle: "Troll, Ice Troll, Rock Troll, Olog-hai · Constantly revive",
  },
  {
    label: "Puddings & Slimes",
    value: "P",
    badge: "P",
    spriteLookup: "green slime",
    subtitle: "Green Slime, Black Pudding, Gray Ooze · Sliming & splitting",
  },
  {
    label: "Eyes & Spheres",
    value: "e",
    badge: "e",
    spriteLookup: "floating eye",
    subtitle: "Floating Eye, Freezing & Flaming Spheres · Paralysis",
  },
  {
    label: "Ants & Insects",
    value: "a",
    badge: "a",
    spriteLookup: "soldier ant",
    subtitle: "Soldier Ant, Fire Ant, Giant Ant · Early-game swarm killers",
  },
  {
    label: "Mimics",
    value: "m",
    badge: "m",
    spriteLookup: "giant mimic",
    subtitle: "Small, Large, and Giant Mimics · Ambush traps",
  },
  {
    label: "Gremlins & Gargoyles",
    value: "g",
    badge: "g",
    spriteLookup: "gremlin",
    subtitle: "Gremlin, Gargoyle, Winged Gargoyle · Steal intrinsics",
  },
];

const GENOCIDE_SPECIES_OPTIONS: ReadonlyArray<AssistOption> = [
  { label: "Master Mind Flayer", value: "master mind flayer", spriteLookup: "master mind flayer", subtitle: "Brain-eating & amnesia · Safe for Dwarves", group: "Top Threats" },
  { label: "Mind Flayer", value: "mind flayer", spriteLookup: "mind flayer", subtitle: "Intelligence drain · Safe for Dwarves", group: "Top Threats" },
  { label: "Arch-Lich", value: "arch-lich", spriteLookup: "arch-lich", subtitle: "Curse items, summon nasties, touch of death", group: "Top Threats" },
  { label: "Master Lich", value: "master lich", spriteLookup: "master lich", subtitle: "High-level undead spellcaster", group: "Top Threats" },
  { label: "Demilich", value: "demilich", spriteLookup: "demilich", subtitle: "Curses gear and teleports to stairs", group: "Top Threats" },
  { label: "Lich", value: "lich", spriteLookup: "lich", subtitle: "Cold touch and summoning", group: "Top Threats" },
  { label: "Disenchanter", value: "disenchanter", spriteLookup: "disenchanter", subtitle: "Drains enchantment off weapons & armor", group: "Top Threats" },
  { label: "Rust Monster", value: "rust monster", spriteLookup: "rust monster", subtitle: "Corrodes iron weapons and armor", group: "Top Threats" },
  { label: "Cockatrice", value: "cockatrice", spriteLookup: "cockatrice", subtitle: "Hissing petrification hazard", group: "Top Threats" },
  { label: "Green Slime", value: "green slime", spriteLookup: "green slime", subtitle: "Fatal sliming attack", group: "Top Threats" },
  { label: "Black Dragon", value: "black dragon", spriteLookup: "black dragon", subtitle: "Disintegration breath", group: "Top Threats" },
  { label: "Kraken", value: "kraken", spriteLookup: "kraken", subtitle: "Instant drowning in water levels", group: "Top Threats" },
  { label: "Electric Eel", value: "electric eel", spriteLookup: "electric eel", subtitle: "Shock & drowning on Medusa / Plane of Water", group: "Top Threats" },
  { label: "Floating Eye", value: "floating eye", spriteLookup: "floating eye", subtitle: "Long paralysis gaze in melee", group: "Top Threats" },
  { label: "Soldier Ant", value: "soldier ant", spriteLookup: "soldier ant", subtitle: "Fast poisonous swarm killer", group: "Top Threats" },
  { label: "Nurse", value: "nurse", spriteLookup: "nurse", subtitle: "For cursed reverse-genocide · Raises Max HP", group: "Cursed Reverse-Genocide" },
  { label: "Wraith", value: "wraith", spriteLookup: "wraith", subtitle: "For cursed reverse-genocide · Edible corpses grant XP levels", group: "Cursed Reverse-Genocide" },
  { label: "Silver Dragon", value: "silver dragon", spriteLookup: "silver dragon", subtitle: "For cursed reverse-genocide · Drops Reflection scales", group: "Cursed Reverse-Genocide" },
  { label: "Gray Dragon", value: "gray dragon", spriteLookup: "gray dragon", subtitle: "For cursed reverse-genocide · Drops Magic Resistance scales", group: "Cursed Reverse-Genocide" },
];

const WISH_OPTIONS: ReadonlyArray<AssistOption> = [
  { label: "Silver Dragon Scale Mail", value: "blessed greased +2 silver dragon scale mail", spriteLookup: "silver dragon scale mail", subtitle: "Reflection + high AC" },
  { label: "Gray Dragon Scale Mail", value: "blessed greased +2 gray dragon scale mail", spriteLookup: "gray dragon scale mail", subtitle: "Magic Resistance + high AC" },
  { label: "Speed Boots", value: "blessed +2 speed boots", spriteLookup: "speed boots", subtitle: "Permanent Very Fast speed" },
  { label: "Gauntlets of Power", value: "blessed greased +2 gauntlets of power", spriteLookup: "gauntlets of power", subtitle: "Sets Strength to 25" },
  { label: "Helm of Brilliance", value: "blessed +2 helm of brilliance", spriteLookup: "helm of brilliance", subtitle: "Boosts Intelligence & Wisdom" },
  { label: "Bag of Holding", value: "blessed bag of holding", spriteLookup: "bag of holding", subtitle: "Reduces pack weight dramatically" },
  { label: "Magic Marker", value: "blessed magic marker", spriteLookup: "magic marker", subtitle: "Write custom scrolls like Genocide or Enchant Armor" },
  { label: "2 Scrolls of Charging", value: "2 blessed scrolls of charging", spriteLookup: "scroll", subtitle: "Recharge your Wand of Wishing" },
  { label: "Amulet of Life Saving", value: "blessed amulet of life saving", spriteLookup: "amulet of life saving", subtitle: "Revives you once upon fatal blow" },
  { label: "Cloak of Magic Resistance", value: "blessed greased +2 cloak of magic resistance", spriteLookup: "cloak of magic resistance", subtitle: "Protects against spells & traps" },
];

const POLYMORPH_OPTIONS: ReadonlyArray<AssistOption> = [
  { label: "Master Mind Flayer", value: "master mind flayer", spriteLookup: "master mind flayer", subtitle: "Telepathy, psychic blast, tentacles" },
  { label: "Silver Dragon", value: "silver dragon", spriteLookup: "silver dragon", subtitle: "Reflection, flight, frost breath, lays silver scales" },
  { label: "Gray Dragon", value: "gray dragon", spriteLookup: "gray dragon", subtitle: "Magic resistance, flight, magic missile breath" },
  { label: "Vampire Leader", value: "vampire leader", spriteLookup: "vampire leader", subtitle: "Flight, regeneration, level-drain bite, can wear armor" },
  { label: "Xorn", value: "xorn", spriteLookup: "xorn", subtitle: "Phases freely through solid dungeon rock walls" },
  { label: "Umber Hulk", value: "umber hulk", spriteLookup: "umber hulk", subtitle: "Digs tunnels through rock and confuses enemies" },
  { label: "Rust Monster", value: "rust monster", spriteLookup: "rust monster", subtitle: "Eats iron items to gain nutrition and intrinsics" },
  { label: "Archon", value: "archon", spriteLookup: "archon", subtitle: "Flying powerhouse with blinding light and high AC" },
  { label: "Wood Nymph", value: "wood nymph", spriteLookup: "wood nymph", subtitle: "Steals items cleanly from shopkeepers and monsters" },
  { label: "Fire Elemental", value: "fire elemental", spriteLookup: "fire elemental", subtitle: "Immune to fire and moves rapidly" },
];

const SCROLL_WRITE_OPTIONS: ReadonlyArray<AssistOption> = [
  { label: "Scroll of Genocide", value: "genocide", spriteLookup: "scroll", subtitle: "Erase a monster species or class" },
  { label: "Scroll of Charging", value: "charging", spriteLookup: "scroll", subtitle: "Recharge wands, rings, and tools" },
  { label: "Scroll of Enchant Armor", value: "enchant armor", spriteLookup: "scroll", subtitle: "Boost armor AC and fireproof gear" },
  { label: "Scroll of Enchant Weapon", value: "enchant weapon", spriteLookup: "scroll", subtitle: "Upgrade wielded weapon bonus" },
  { label: "Scroll of Identify", value: "identify", spriteLookup: "scroll", subtitle: "Reveal item types, BUC, and charges" },
  { label: "Scroll of Remove Curse", value: "remove curse", spriteLookup: "scroll", subtitle: "Uncurse stuck gear and inventory" },
  { label: "Scroll of Magic Mapping", value: "magic mapping", spriteLookup: "scroll", subtitle: "Reveal the entire current dungeon level" },
  { label: "Scroll of Teleportation", value: "teleportation", spriteLookup: "scroll", subtitle: "Escape danger or level-teleport when confused" },
  { label: "Scroll of Scare Monster", value: "scare monster", spriteLookup: "scroll", subtitle: "Protective sanctuary tile on the floor" },
  { label: "Scroll of Taming", value: "taming", spriteLookup: "scroll", subtitle: "Turn adjacent monsters into loyal pets" },
  { label: "Scroll of Gold Detection", value: "gold detection", spriteLookup: "scroll", subtitle: "Detect gold or portals when confused" },
  { label: "Scroll of Earth", value: "earth", spriteLookup: "scroll", subtitle: "Drop boulders to build bridges or block paths" },
];

const SPELLBOOK_WRITE_OPTIONS: ReadonlyArray<AssistOption> = [
  { label: "Spellbook of Identify", value: "identify", spriteLookup: "spellbook", subtitle: "Cast Identify anytime with energy" },
  { label: "Spellbook of Magic Missile", value: "magic missile", spriteLookup: "spellbook", subtitle: "Reliable scaling attack spell" },
  { label: "Spellbook of Extra Healing", value: "extra healing", spriteLookup: "spellbook", subtitle: "Restore large HP and cure blindness" },
  { label: "Spellbook of Remove Curse", value: "remove curse", spriteLookup: "spellbook", subtitle: "Uncurse items on demand" },
  { label: "Spellbook of Charm Monster", value: "charm monster", spriteLookup: "spellbook", subtitle: "Tame powerful dungeon monsters" },
  { label: "Spellbook of Magic Mapping", value: "magic mapping", spriteLookup: "spellbook", subtitle: "Map entire Gehennom mazes" },
  { label: "Spellbook of Teleport Away", value: "teleport away", spriteLookup: "spellbook", subtitle: "Banish tough enemies across the floor" },
  { label: "Spellbook of Finger of Death", value: "finger of death", spriteLookup: "spellbook", subtitle: "Instant-kill beam against non-resistant foes" },
];

const LEVEL_TELEPORT_OPTIONS: ReadonlyArray<AssistOption> = [
  { label: "Dungeon Level 1", value: "1", spriteLookup: "staircase up", subtitle: "Return to the top entrance floor" },
  { label: "Up 1 Level", value: "-1", spriteLookup: "staircase up", subtitle: "Ascend one floor immediately" },
  { label: "Down 1 Level", value: "+1", spriteLookup: "staircase down", subtitle: "Descend one floor immediately" },
  { label: "Down 3 Levels", value: "+3", spriteLookup: "staircase down", subtitle: "Jump three floors deeper" },
  { label: "Down 5 Levels", value: "+5", spriteLookup: "staircase down", subtitle: "Jump five floors deeper" },
];

export function searchAllEntities(meta: AtlasMeta | null, query: string, limit = 20): AssistOption[] {
  if (!meta) return [];
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const seen = new Set<string>();
  const out: AssistOption[] = [];
  for (const t of meta.tiles) {
    if (t.sheet !== "monsters" && t.sheet !== "objects") continue;
    const clean = t.name.replace(/,(male|female|nogender)$/i, "").trim();
    const low = clean.toLowerCase();
    if (seen.has(low)) continue;
    if (low.includes(q)) {
      seen.add(low);
      out.push({
        label: clean.replace(/\b\w/g, (c) => c.toUpperCase()),
        value: low,
        spriteLookup: clean,
        subtitle: t.sheet === "monsters" ? "Monster entry" : "Item entry",
      });
      if (out.length >= limit) break;
    }
  }
  return out;
}

const CATEGORY_FALLBACK_TILE: ReadonlyArray<[RegExp, string]> = [
  [/\b(weapons?|swords?|blades?|katana|sabre|scimitar|daggers?|knives?|knife|spears?|lance|axes?|mace|hammer|flail|whip|bows?|arrows?|darts?|bolts?|club|staff|polearm|halberd|glaive|trident|shuriken|javelin|ya)\b/i, "long sword"],
  [/\b(armors?|armours?|mail|plate|shields?|helms?|helmets?|hat|cap|cloaks?|robe|gloves|gauntlets|boots|shoes|shirt|apron|t-shirt|jacket)\b/i, "small shield"],
  [/\b(potions?|booze|water|sickness|healing|fruit juice|acid|oil)\b/i, "ruby potion"],
  [/\b(scrolls?|mail|paper)\b/i, "scroll"],
  [/\b(spellbooks?|books?|novel)\b/i, "spellbook"],
  [/\b(wands?)\b/i, "glass wand"],
  [/\b(rings?)\b/i, "gold ring"],
  [/\b(amulets?)\b/i, "amulet"],
  [/\b(comestibles?|food|rations?|apple|orange|pear|melon|banana|carrot|clove|lembas|pancake|pie|candy|cookie|egg|tins?|meat|lichen|slime mold|tripe|k-ration|c-ration|lump)\b/i, "food ration"],
  [/\b(gold|coins?|zorkmid|unpaid)\b/i, "gold piece"],
  [/\b(gems?|stones?|diamond|ruby|emerald|sapphire|opal|garnet|agate|jasper|amethyst|citrine|turquoise|jade|amber|topaz|rock|flint|luckstone|loadstone|touchstone)\b/i, "diamond"],
  [/\b(chests?|box|boxes|sacks?|bags?|pack)\b/i, "large box"],
  [/\b(tools?|lamps?|lanterns?|candles?|keys?|lock pick|credit card|whistles?|horns?|flutes?|harps?|bugles?|drums?|bells?|camera|mirror|towel|stethoscope|blindfold|lenses|leash|saddle|pick-axe|mattock|figurine|marker|tinning|can of grease|crystal ball|orb)\b/i, "brass lantern"],
];

function singularizeWord(w: string): string {
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("ches") || w.endsWith("shes") || w.endsWith("xes")) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && w.length > 3) return w.slice(0, -1);
  return w;
}

/**
 * Resolve the best 24x24 atlas tile ID for any NetHack item or container-content line
 * when the engine did not supply an explicit glyph (e.g. container_contents putstr,
 * category menus, or discoveries).
 */
export function resolveItemTileId(meta: AtlasMeta | null, rawText: string): number | null {
  if (!meta || !rawText.trim()) return null;
  const parsed = parseItemDescription(rawText);
  const clean = parsed.name
    .replace(/\blabeled\s+.*$/i, "")
    .replace(/\bcalled\s+.*$/i, "")
    .replace(/\bnamed\s+.*$/i, "")
    .replace(/\bworth\s+.*$/i, "")
    .replace(/\b(rusty|thoroughly|very|burnt|rotted|corroded|greased|poisoned|diluted|partly eaten|empty|locked|unlocked|trapped|unpaid)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!clean) return null;

  // Special case: corpses & Schroedinger's cat -> match monster tile
  if (clean.includes("corpse") || clean.includes("schroedinger")) {
    const monQuery = clean.replace(/\bcorpse\b/g, "").replace(/schroedinger'?s\s*/g, "").trim();
    if (monQuery) {
      const mTile = meta.tiles.find(
        (t) => t.sheet === "monsters" && t.name.toLowerCase().startsWith(monQuery)
      );
      if (mTile) return mTile.id;
    }
  }

  const singular = clean
    .split(" ")
    .map((w) => singularizeWord(w))
    .join(" ");

  // 1. Exact object tile match (handles "food ration", "long sword", "large box", "gold piece", etc.)
  const objTiles = meta.tiles.filter((t) => t.sheet === "objects");
  const exact = objTiles.find((t) => {
    const tn = t.name.toLowerCase();
    return tn === clean || tn === singular;
  });
  if (exact) return exact.id;

  // 2. Partial match against object tile names (prefer longest matching tile name)
  let best: { id: number; score: number } | null = null;
  for (const t of objTiles) {
    const tn = t.name.toLowerCase();
    if (tn.length < 3) continue;
    if (clean.includes(tn) || singular.includes(tn)) {
      if (!best || tn.length > best.score) best = { id: t.id, score: tn.length };
    }
  }
  if (best) return best.id;

  // 3. Fallback by semantic item class / category keyword
  for (const [re, fallbackName] of CATEGORY_FALLBACK_TILE) {
    if (re.test(rawText)) {
      const tid = findTileIdByName(meta, fallbackName);
      if (tid !== null) return tid;
    }
  }

  return null;
}

export function findTileIdByName(meta: AtlasMeta | null, name: string): number | null {
  if (!meta) return null;
  const low = name.toLowerCase();
  const exact = meta.tiles.find(
    (t) => t.name.toLowerCase() === low || t.name.toLowerCase().startsWith(`${low},`)
  );
  if (exact) return exact.id;
  const partial = meta.tiles.find((t) => t.name.toLowerCase().includes(low));
  return partial ? partial.id : null;
}

export function searchAllMonsters(meta: AtlasMeta | null, query: string, limit = 18): AssistOption[] {
  if (!meta) return [];
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const seen = new Set<string>();
  const out: AssistOption[] = [];
  for (const t of meta.tiles) {
    if (t.sheet !== "monsters") continue;
    const clean = t.name.replace(/,(male|female|nogender)$/i, "").trim();
    const low = clean.toLowerCase();
    if (seen.has(low)) continue;
    if (low.includes(q)) {
      seen.add(low);
      out.push({
        label: clean.replace(/\b\w/g, (c) => c.toUpperCase()),
        value: low,
        spriteLookup: clean,
        subtitle: "NetHack 5.0.1 monster species",
      });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function buildGetlinAssist(
  rawQuery: string,
  heroRaceOrRole = ""
): GetlinAssistModel {
  const trimmed = (rawQuery || "Enter value").trim();
  const low = trimmed.toLowerCase();
  const heroLow = heroRaceOrRole.toLowerCase();

  if (low.includes("class of monsters") && low.includes("genocide")) {
    const isDwarfOrHumanoidRisk = /dwarf|dwarven|gnome|hobbit|elf|orc|caveman|valkyrie/.test(heroLow);
    const options = GENOCIDE_CLASS_OPTIONS.map((opt) => {
      if (opt.value === "h" && isDwarfOrHumanoidRisk) {
        return {
          ...opt,
          danger: "Warning: Dwarven heroes die if class 'h' is genocided!",
        };
      }
      return opt;
    });
    return {
      kind: "genocide_class",
      title: "Blessed Genocide — Choose Monster Class",
      subtitle: "Click any monster family below to erase its entire class from the dungeon, or search by name.",
      placeholder: "Filter classes or type a class symbol (e.g. L, ;, R)...",
      options,
      secondaryActions: [
        { label: "Previous Genocides", value: "?" },
        { label: "Decline (Keep Conduct)", value: "none" },
      ],
    };
  }

  if (low.includes("genocide")) {
    return {
      kind: "genocide_species",
      title: "Genocide — Choose Monster Species",
      subtitle: "Pick a high-threat monster below or type to search all 392 NetHack species by name.",
      placeholder: "Search any monster (e.g. arch-lich, master mind flayer, nurse)...",
      options: [...GENOCIDE_SPECIES_OPTIONS],
      secondaryActions: [
        { label: "Previous Genocides", value: "?" },
        { label: "Decline (Keep Conduct)", value: "none" },
      ],
    };
  }

  if (low.includes("for what do you wish")) {
    return {
      kind: "wish",
      title: "Make a Wish",
      subtitle: "Click a classic NetHack wish below or type any custom item, artifact, or enchantment.",
      placeholder: "e.g. blessed greased +2 silver dragon scale mail",
      options: [...WISH_OPTIONS],
      secondaryActions: [],
    };
  }

  if (low.includes("become what kind of monster")) {
    return {
      kind: "polyself",
      title: "Polymorph Control — Choose Monster Form",
      subtitle: "Pick a popular form below or search all 392 NetHack monsters by name.",
      placeholder: "Search any monster form (e.g. silver dragon, xorn, vampire lord)...",
      options: [...POLYMORPH_OPTIONS],
      secondaryActions: [],
    };
  }

  if (low.includes("what type of scroll") && low.includes("write")) {
    return {
      kind: "write_scroll",
      title: "Magic Marker — Write Scroll",
      subtitle: "Select the scroll you want to inscribe on blank paper.",
      placeholder: "Filter or type scroll name...",
      options: [...SCROLL_WRITE_OPTIONS],
      secondaryActions: [],
    };
  }

  if (low.includes("what type of spellbook") && low.includes("write")) {
    return {
      kind: "write_book",
      title: "Magic Marker — Write Spellbook",
      subtitle: "Select the spellbook you want to inscribe.",
      placeholder: "Filter or type spellbook name...",
      options: [...SPELLBOOK_WRITE_OPTIONS],
      secondaryActions: [],
    };
  }

  if (low.includes("what tune are you playing") || low.includes("5 notes")) {
    return {
      kind: "music_tune",
      title: "Play Musical Instrument",
      subtitle: "Tap 5 musical notes below to play a tune, such as the Castle drawbridge pass tune.",
      placeholder: "5 notes (A through G), e.g. CDEFG",
      options: [],
      secondaryActions: [],
    };
  }

  if (low.includes("to what level") && low.includes("teleport")) {
    return {
      kind: "level_teleport",
      title: "Level Teleport — Choose Destination",
      subtitle: "Pick a quick jump or enter a specific dungeon depth number.",
      placeholder: "Enter dungeon level number (e.g. 1, 10, -1, +3)...",
      options: [...LEVEL_TELEPORT_OPTIONS],
      secondaryActions: [],
    };
  }

  if (low.includes("hello stranger, who are you") || low.includes("supply your name")) {
    const cleanHero = heroRaceOrRole.split(" ").pop() || "Astrid";
    return {
      kind: "vault_guard",
      title: "Vault Guard Challenge",
      subtitle: "The vault guard demands your identity. Giving your own name lets him escort you out safely.",
      placeholder: "Enter name...",
      options: [
        { label: `Give Your Name (${cleanHero})`, value: cleanHero, spriteLookup: "guard", subtitle: "Drop gold if carrying any and leave peacefully" },
        { label: "Claim to be Croesus", value: "Croesus", spriteLookup: "King Arthur", subtitle: "Bluff the guard to remain inside the vault" },
      ],
      secondaryActions: [],
    };
  }

  if (low.includes("specify what")) {
    return {
      kind: "encyclopedia",
      title: "Dungeon Encyclopedia",
      subtitle: "Search any NetHack monster, artifact, potion, scroll, or dungeon feature.",
      placeholder: "Type any monster or item name (e.g. cockatrice, excalibur)...",
      options: [],
      secondaryActions: [],
    };
  }

  if (/\b(engrave|write|writing|burn|frost|melt|carve|inscribe)\b|add to the (?:engraving|writing|graffiti)/.test(low)) {
    return {
      kind: "engrave",
      title: trimmed,
      subtitle: "Engrave a protective word or run a quick wand-identification test on the dungeon floor.",
      placeholder: "Type engraving text...",
      options: [
        { label: "Elbereth", value: "Elbereth", spriteLookup: "scroll", subtitle: "Wards off most hostile monsters" },
        { label: 'Engrave "x" (Wand ID Test)', value: "x", spriteLookup: "wand", subtitle: "Test unknown wands safely by engraving on the floor" },
      ],
      secondaryActions: [],
    };
  }

  if (low.includes("call") || low.includes("name")) {
    return {
      kind: "name",
      title: trimmed,
      subtitle: "Pick a quick label or type a custom name.",
      placeholder: "Enter custom label...",
      options: [
        { label: "safe", value: "safe", spriteLookup: "potion", subtitle: "Tested safe item" },
        { label: "cursed", value: "cursed", spriteLookup: "potion", subtitle: "Known cursed warning" },
        { label: "blessed", value: "blessed", spriteLookup: "potion", subtitle: "Known blessed item" },
        { label: "price-checked", value: "price-checked", spriteLookup: "gold piece", subtitle: "Shop-identified note" },
      ],
      secondaryActions: [],
    };
  }

  return {
    kind: "plain",
    title: trimmed,
    subtitle: "",
    placeholder: "Type response...",
    options: [],
    secondaryActions: [],
  };
}
