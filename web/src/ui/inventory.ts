import type { MenuItemEvent } from "../engine/protocol";
import { WEB_TILE_NONE } from "../engine/protocol";
import type { AtlasMeta } from "../render/webgl2";
import { parseItemDescription, type ParsedItem } from "./textParser";

export interface ItemVerb {
  label: string;
  hint: string;
  /** Key sequence to execute; item slot letter will be substituted for $SLOT */
  keys?: string;
  extcmd?: string;
  primary?: boolean;
}

export interface InventoryItemModel {
  slot: string;
  text: string;
  parsed: ParsedItem;
  tileId: number;
  category: string;
  equipped: boolean;
  verbs: ItemVerb[];
}

const NON_EDIBLE_NOUN_RE =
  /\b(gem|gems|stone|stones|rock|rocks|potion|potions|scroll|scrolls|spellbook|spellbooks|wand|wands|ring|rings|amulet|amulets|whistle|opener|kit|lamp|lantern|armor|armour|helm|helmet|cloak|boots|shield|gloves|gauntlets|mail|plate|sword|dagger|spear|axe|bow|arrow|dart|box|chest|bag|sack|key|statue|figurine|mirror|crystal)\b/i;

const EDIBLE_ITEM_RE =
  /\b(corpse|ration|rations|apple|apples|orange|oranges|pear|pears|melon|melons|banana|bananas|carrot|carrots|clove|lembas|pancake|pancakes|cream pie|pie|tin|tins|lichen|slime mold|candy|cookie|tripe|meat|egg|eggs|lump of royal jelly|sprig of wolfsbane|eucalyptus)\b/i;

/**
 * Distinguish true comestibles from non-edible items whose color or material happens to
 * contain "orange" or "tin" (e.g. "orange gem", "orange potion", "tin whistle", "tinning kit").
 */
export function isEdibleItemName(itemText: string): boolean {
  const t = itemText.toLowerCase();
  if (NON_EDIBLE_NOUN_RE.test(t) && !/\bcorpse\b/.test(t)) return false;
  return EDIBLE_ITEM_RE.test(t);
}

export function classifyItemCategory(headerText: string, itemText: string): string {
  const h = headerText.toLowerCase();
  const t = itemText.toLowerCase();
  // Trust NetHack's authoritative inventory section header first!
  if (h.includes("weapon")) return "Weapons";
  if (h.includes("armor") || h.includes("armour")) return "Armor";
  if (h.includes("comestible") || h.includes("food")) return "Food";
  if (h.includes("potion")) return "Potions";
  if (h.includes("scroll")) return "Scrolls";
  if (h.includes("wand")) return "Wands";
  if (h.includes("spellbook")) return "Spellbooks";
  if (h.includes("ring") || h.includes("amulet")) return "Jewelry";
  if (h.includes("tool")) return "Tools";
  if (h.includes("gem") || h.includes("stone") || h.includes("coin")) return "Other";

  // Fallback keyword classification for headerless items (e.g. floor / container rows)
  if (/\b(sword|dagger|spear|bow|arrow|axe|mace|katana|sabre|lance|hammer|flail|whip|dart)\b/.test(t)) return "Weapons";
  if (/\b(mail|shield|helm|helmet|boots|cloak|gloves|gauntlets|plate|shirt|hat|robe)\b/.test(t)) return "Armor";
  if (/\b(wand)\b/.test(t)) return "Wands";
  if (/\b(potion)\b/.test(t)) return "Potions";
  if (/\b(scroll)\b/.test(t)) return "Scrolls";
  if (/\b(spellbook)\b/.test(t)) return "Spellbooks";
  if (/\b(ring|amulet)\b/.test(t)) return "Jewelry";
  if (isEdibleItemName(t)) return "Food";
  if (/\b(lamp|lantern|key|lock pick|pick-axe|bag|sack|whistle|box|chest|flute|horn|harp|bugle|drum|marker|towel|mirror)\b/.test(t)) return "Tools";
  return "Other";
}

export function buildVerbsForItem(category: string, text: string, slot: string): ItemVerb[] {
  const low = text.toLowerCase();
  const equipped =
    low.includes("weapon in") ||
    low.includes("being worn") ||
    low.includes("on left") ||
    low.includes("on right");

  const verbs: ItemVerb[] = [];
  switch (category) {
    case "Weapons":
      if (!equipped) verbs.push({ label: "Wield", hint: "w", keys: `w${slot}`, primary: true });
      else verbs.push({ label: "Unwield", hint: "w-", keys: "w-" });
      if (/\b(arrows?|bolts?|darts?|daggers?|knife|knives|spears?|shuriken|boomerangs?|javelins?)\b/.test(low)) {
        verbs.push({ label: "Quiver", hint: "Q", keys: `Q${slot}` });
      }
      verbs.push({ label: "Throw", hint: "t", keys: `t${slot}` });
      break;
    case "Armor":
      if (!equipped) verbs.push({ label: "Wear", hint: "W", keys: `W${slot}`, primary: true });
      else verbs.push({ label: "Take Off", hint: "T", keys: `T${slot}`, primary: true });
      break;
    case "Food":
      verbs.push({ label: "Eat", hint: "e", keys: `e${slot}`, primary: true });
      break;
    case "Potions":
      verbs.push({ label: "Drink", hint: "q", keys: `q${slot}`, primary: true });
      verbs.push({ label: "Throw", hint: "t", keys: `t${slot}` });
      break;
    case "Scrolls":
      verbs.push({ label: "Read", hint: "r", keys: `r${slot}`, primary: true });
      break;
    case "Spellbooks":
      verbs.push({ label: "Read Spellbook", hint: "r", keys: `r${slot}`, primary: true });
      break;
    case "Wands":
      verbs.push({ label: "Zap", hint: "z", keys: `z${slot}`, primary: true });
      break;
    case "Jewelry":
      if (!equipped) verbs.push({ label: "Put On", hint: "P", keys: `P${slot}`, primary: true });
      else verbs.push({ label: "Remove", hint: "R", keys: `R${slot}`, primary: true });
      break;
    case "Tools":
      if (/\b(chest|box|sack|bag)\b/.test(low)) {
        verbs.push({ label: "Open / Loot", hint: "a", keys: `a${slot}`, primary: true });
      } else {
        verbs.push({ label: "Use / Apply", hint: "a", keys: `a${slot}`, primary: true });
      }
      break;
    default:
      if (/\b(rocks?|flint|sling bullets?|stones?)\b/.test(low)) {
        verbs.push({ label: "Quiver", hint: "Q", keys: `Q${slot}`, primary: true });
        verbs.push({ label: "Throw", hint: "t", keys: `t${slot}` });
      } else {
        verbs.push({ label: "Use", hint: "a", keys: `a${slot}` });
      }
      break;
  }

  if (["Potions", "Scrolls", "Wands", "Spellbooks", "Jewelry", "Tools"].includes(category)) {
    verbs.push({ label: "Call / Name", hint: "C", keys: `Co${slot}` });
  }
  verbs.push({ label: "Drop", hint: "d", keys: `d${slot}` });
  return verbs;
}

export function parseInventoryItems(rawItems: ReadonlyArray<MenuItemEvent>): InventoryItemModel[] {
  const out: InventoryItemModel[] = [];
  let currentHeader = "Other";

  for (const it of rawItems) {
    if (it.id === 0) {
      currentHeader = it.text.trim();
      continue;
    }
    const slot = it.accel ? String.fromCharCode(it.accel) : "";
    if (!slot) continue;
    const category = classifyItemCategory(currentHeader, it.text);
    const parsed = parseItemDescription(it.text);
    out.push({
      slot,
      text: it.text,
      parsed,
      tileId: it.tileId,
      category,
      equipped: parsed.isEquipped,
      verbs: buildVerbsForItem(category, it.text, slot),
    });
  }
  return out;
}

/**
 * Render a 24x24 item sprite icon from the atlas PNG using CSS background-position.
 */
export function makeTileSpriteEl(tileId: number, meta: AtlasMeta | null): HTMLElement {
  const el = document.createElement("span");
  el.className = "sprite-icon";
  if (meta && tileId !== WEB_TILE_NONE && tileId < meta.tileCount) {
    const t = meta.tiles[tileId];
    if (t) {
      const scale = 24 / (meta.tileSize || 24);
      el.style.backgroundImage = "url(/assets/atlas-diffuse.png)";
      el.style.backgroundPosition = `-${t.x * scale}px -${t.y * scale}px`;
      el.style.backgroundSize = `${meta.atlasWidth * scale}px ${meta.atlasHeight * scale}px`;
    }
  }
  return el;
}
