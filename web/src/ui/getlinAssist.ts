import type { AtlasMeta } from "../render/webgl2";

export type GetlinAssistKind = "genocide_class" | "genocide_species" | "wish" | "engrave" | "name" | "plain";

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
    spriteLookup: "vampire lord",
    subtitle: "Vampire, Vampire Lord · Level draining attacks",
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
  { label: "2 Scrolls of Charging", value: "2 blessed scrolls of charging", spriteLookup: "scroll of charging", subtitle: "Recharge your Wand of Wishing" },
  { label: "Amulet of Life Saving", value: "blessed amulet of life saving", spriteLookup: "amulet of life saving", subtitle: "Revives you once upon fatal blow" },
  { label: "Cloak of Magic Resistance", value: "blessed greased +2 cloak of magic resistance", spriteLookup: "cloak of magic resistance", subtitle: "Protects against spells & traps" },
];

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

  if (low.includes("engrave") || low.includes("write")) {
    return {
      kind: "engrave",
      title: trimmed,
      subtitle: "Engrave a protective word on the dungeon floor.",
      placeholder: "Type engraving text...",
      options: [
        { label: "Elbereth", value: "Elbereth", spriteLookup: "scroll", subtitle: "Wards off most hostile monsters" },
        { label: "x", value: "x", spriteLookup: "wand", subtitle: "Quick wand / engraving test" },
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
