import type { AtlasMeta } from "../render/webgl2";
import { parseItemDescription } from "./textParser";

const CATEGORY_FALLBACK_TILE: ReadonlyArray<[RegExp, string]> = [
  [/\b(weapons?|swords?|blades?|katana|sabre|scimitar|daggers?|knives?|knife|spears?|lance|axes?|mace|hammer|flail|whip|bows?|arrows?|darts?|bolts?|club|staff|polearm|halberd|glaive|trident|shuriken|javelin|ya)\b/i, "long sword"],
  [/\b(armors?|armours?|mail|plate|shields?|helms?|helmets?|hat|cap|cloaks?|robe|gloves|gauntlets|boots|shoes|shirt|apron|t-shirt|jacket)\b/i, "small shield"],
  [/\b(potions?|booze|water|sickness|healing|fruit juice|acid|oil)\b/i, "potion"],
  [/\b(scrolls?|mail|paper)\b/i, "scroll"],
  [/\b(spellbooks?|books?|novel)\b/i, "spellbook"],
  [/\b(wands?)\b/i, "wand"],
  [/\b(rings?)\b/i, "ring"],
  [/\b(amulets?)\b/i, "amulet"],
  [/\b(comestibles?|food|rations?|apple|orange|pear|melon|banana|carrot|clove|lembas|pancake|pie|candy|cookie|egg|tins?|meat|lichen|slime mold|tripe|k-ration|c-ration|lump)\b/i, "food ration"],
  [/\b(gold|coins?|zorkmid|unpaid)\b/i, "gold piece"],
  [/\b(gems?|stones?|diamond|ruby|emerald|sapphire|opal|garnet|agate|jasper|amethyst|citrine|turquoise|jade|amber|topaz|rock|flint|luckstone|loadstone|touchstone)\b/i, "gem"],
  [/\b(chests?|box|boxes|sacks?|bags?|pack)\b/i, "large box"],
  [/\b(tools?|lamps?|lanterns?|candles?|keys?|lock pick|credit card|whistles?|horns?|flutes?|harps?|bugles?|drums?|bells?|camera|mirror|towel|stethoscope|blindfold|lenses|leash|saddle|pick-axe|mattock|figurine|marker|tinning|can of grease|crystal ball|orb)\b/i, "brass lantern"],
];

function singularizeWord(w: string): string {
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("ches") || w.endsWith("shes") || w.endsWith("xes")) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && w.length > 3) return w.slice(0, -1);
  return w;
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

  const objTiles = meta.tiles.filter((t) => t.sheet === "objects");
  const tileAliases = (rawName: string): string[] => {
    const tn = rawName.toLowerCase();
    if (!tn.includes(" / ")) return [tn];
    return [
      tn,
      ...tn
        .split(" / ")
        .map((p) => p.trim())
        .filter((p) => p.length > 0 && !p.startsWith("generic ")),
    ];
  };
  const cleanNoOf = clean.replace(/^(?:potion|scroll|wand|ring|amulet|spellbook)s?\s+of\s+/i, "");
  const singularNoOf = singular.replace(/^(?:potion|scroll|wand|ring|amulet|spellbook)s?\s+of\s+/i, "");

  const exact = objTiles.find((t) => {
    const aliases = tileAliases(t.name);
    return aliases.some((a) => a === clean || a === singular || a === cleanNoOf || a === singularNoOf);
  });
  if (exact) return exact.id;

  let best: { id: number; score: number } | null = null;
  for (const t of objTiles) {
    for (const tn of tileAliases(t.name)) {
      if (tn.length < 3) continue;
      if (clean.includes(tn) || singular.includes(tn)) {
        if (!best || tn.length > best.score) best = { id: t.id, score: tn.length };
      }
    }
  }
  if (best) return best.id;

  for (const [re, fallbackName] of CATEGORY_FALLBACK_TILE) {
    if (re.test(rawText)) {
      const tid = findTileIdByName(meta, fallbackName);
      if (tid !== null) return tid;
    }
  }

  return null;
}
