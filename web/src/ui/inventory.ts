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
  /\b(corpses?|ration|rations|apple|apples|orange|oranges|pear|pears|melon|melons|banana|bananas|carrot|carrots|clove|garlic|kelp frond|lembas|pancake|pancakes|cream pie|pie|tin|tins|lichen|slime mold|candy|cookie|tripe|meat|meatball|meatballs|egg|eggs|royal jelly|wolfsbane|eucalyptus|glob)\b/i;

const PETRIFYING_CORPSE_RE = /\b(cockatrice|chickatrice|medusa)\s+corpses?\b/i;

/**
 * Identify corpses that cause instant petrification if eaten or touched bare-handed.
 */
export function isPetrifyingCorpseName(itemText: string): boolean {
  return PETRIFYING_CORPSE_RE.test(itemText);
}

/**
 * Identify corpses that cause a cannibalism penalty (-1 Luck, aggravation, god anger)
 * for the hero's race. (Orcs do not suffer cannibalism penalties in NetHack.)
 */
export function isCannibalisticCorpseName(itemText: string, heroRaceRole?: string): boolean {
  if (!heroRaceRole || !/\bcorpses?\b/i.test(itemText)) return false;
  const race = heroRaceRole.toLowerCase();
  const text = itemText.toLowerCase();
  if (/\bdwarf|dwarven|dwarvish\b/.test(race)) {
    return /\b(?:dwarf|dwarven|dwarvish)\b.*\bcorpses?\b/.test(text);
  }
  if (/\belf|elven|elvish\b/.test(race)) {
    return /\b(?:elf|elven|elvish|woodland-elf|green-elf|grey-elf|gray-elf|elf-lord|elvenking)\b.*\bcorpses?\b/.test(text);
  }
  if (/\bgnome|gnomish\b/.test(race)) {
    return /\b(?:gnome|gnomish)\b.*\bcorpses?\b/.test(text);
  }
  if (/\bhuman\b/.test(race)) {
    return /\b(?:human|shopkeeper|guard|soldier|sergeant|lieutenant|captain|watchman|watch captain|priest|priestess|oracle|nurse|archeologist|barbarian|caveman|cavewoman|healer|knight|monk|ranger|rogue|samurai|tourist|valkyrie|wizard)\b.*\bcorpses?\b/.test(text);
  }
  return false;
}

/**
 * True when the hero currently has gloves or gauntlets worn on hands.
 */
export function isHeroWearingGloves(items: ReadonlyArray<InventoryItemModel>): boolean {
  return items.some((it) => it.equipped && /\b(gloves|gauntlets)\b/i.test(it.text));
}

/**
 * Filter multi-select menu rows for Select All so bare-handed players never
 * accidentally pick up or loot a petrifying corpse (cockatrice / chickatrice / Medusa).
 */
export function selectSafeMultiMenuIds(
  entries: ReadonlyArray<{ id: number; text: string }>,
  wearingGloves: boolean
): { safeIds: number[]; skippedHazardous: number } {
  if (wearingGloves) {
    return { safeIds: entries.map((e) => e.id), skippedHazardous: 0 };
  }
  const safeIds: number[] = [];
  let skippedHazardous = 0;
  for (const e of entries) {
    if (isPetrifyingCorpseName(e.text)) {
      skippedHazardous++;
    } else {
      safeIds.push(e.id);
    }
  }
  return { safeIds, skippedHazardous };
}

/**
 * Distinguish true comestibles from non-edible items whose color or material happens to
 * contain "orange" or "tin" (e.g. "orange gem", "orange potion", "tin whistle", "tinning kit"),
 * and exclude instant-stoning or cannibalistic same-race corpses so Eat is never offered on them.
 */
export function isEdibleItemName(itemText: string, heroRaceRole?: string): boolean {
  const t = itemText.toLowerCase();
  if (isPetrifyingCorpseName(t)) return false;
  if (isCannibalisticCorpseName(t, heroRaceRole)) return false;
  if (/\bmeat rings?\b/.test(t)) return true;
  if (NON_EDIBLE_NOUN_RE.test(t) && !/\bcorpses?\b/.test(t)) return false;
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

  // Fallback keyword classification for headerless items (ordered to avoid scroll of mail -> Armor, pick-axe -> Weapons, meat ring -> Jewelry)
  if (/\bscrolls?\b/.test(t)) return "Scrolls";
  if (/\bpotions?\b/.test(t)) return "Potions";
  if (/\bwands?\b/.test(t)) return "Wands";
  if (/\bspellbooks?\b/.test(t)) return "Spellbooks";
  if (isEdibleItemName(t) || isPetrifyingCorpseName(t)) return "Food";
  if (/\b(pick-axe|lamp|lantern|key|lock pick|credit card|bag|sack|whistle|box|chest|flute|horn|harp|bugle|drum|marker|towel|mirror)\b/.test(t)) return "Tools";
  if (/\b(swords?|daggers?|spears?|bows?|arrows?|axes?|maces?|katanas?|sabres?|lances?|hammers?|flails?|whips?|darts?)\b/.test(t)) return "Weapons";
  if (/\b(mail|shields?|helms?|helmets?|boots|cloaks?|gloves|gauntlets|plate|shirts?|hats?|robes?)\b/.test(t)) return "Armor";
  if (/\b(rings?|amulets?)\b/.test(t)) return "Jewelry";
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
      if (isPetrifyingCorpseName(low)) {
        if (!equipped) verbs.push({ label: "Wield", hint: "w", keys: `w${slot}`, primary: true });
        else verbs.push({ label: "Unwield", hint: "w-", keys: "w-" });
      } else {
        verbs.push({ label: "Eat", hint: "e", keys: `e${slot}`, primary: true });
      }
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
  verbs.push({ label: "Rename", hint: "c", keys: `Ci${slot}` });
  verbs.push({ label: "Drop", hint: "d", keys: `d${slot}` });
  return verbs;
}

/**
 * Find inventory/menu slots whose visible (name, customLabel) collides with at least one other
 * entry in the same list so Modern mode can surface NetHack's persistent slot ID ("Slot f")
 * strictly on duplicates without cluttering unique items.
 */
export function findDuplicateItemSlots(
  items: ReadonlyArray<{ slot: string; name: string; customLabel?: string | null }>
): Set<string> {
  const counts = new Map<string, number>();
  for (const it of items) {
    if (!it.slot) continue;
    const key = `${it.name.trim().toLowerCase()}::${(it.customLabel || "").trim().toLowerCase()}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const dups = new Set<string>();
  for (const it of items) {
    if (!it.slot) continue;
    const key = `${it.name.trim().toLowerCase()}::${(it.customLabel || "").trim().toLowerCase()}`;
    if ((counts.get(key) || 0) > 1) dups.add(it.slot);
  }
  return dups;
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

export interface QuickBeltPick {
  item: InventoryItemModel;
  tag: string;
  id: string;
  icon: string;
  keys: string;
  isZap?: boolean;
}

const BLANK_SCROLL_RE = /\b(unlabeled|blank paper)\b/i;
const AVOID_QUICK_FOOD_RE = /\b(tripe rations?|corpses?|eggs?|globs?)\b/i;
const THROWABLE_ITEM_RE = /\b(shuriken|darts?|daggers?|knife|knives|spears?|boomerangs?|athame|scalpel)\b/i;
const PRIORITY_TOOL_RE = /\b(unicorn horn|stethoscope|camera)\b/i;
const UTILITY_TOOL_RE =
  /\b(pick-axe|dwarvish mattock|brass lantern|oil lamp|magic lamp|skeleton key|lock pick|tin whistle|magic whistle)\b/i;

/**
 * Pick up to 4 high-utility Quick-Belt slots. Prefers safe ready-to-eat food over
 * tripe rations or corpses, skips blank/unlabeled scrolls (meant for Magic Markers),
 * and promotes explicitly quivered ammo and throwables so ranged combat stays one key away.
 */
export function selectQuickBeltItems(
  items: ReadonlyArray<InventoryItemModel>,
  heroRaceRole?: string
): QuickBeltPick[] {
  const picks: QuickBeltPick[] = [];
  const hasSlot = (slot: string) => picks.some((p) => p.item.slot === slot);

  const isForbiddenFood = (it: InventoryItemModel) =>
    isPetrifyingCorpseName(it.text) || isCannibalisticCorpseName(it.text, heroRaceRole);

  const food =
    items.find(
      (it) =>
        it.category === "Food" &&
        !isForbiddenFood(it) &&
        !AVOID_QUICK_FOOD_RE.test(it.text) &&
        !/\b(cursed|unpaid|tin)\b/i.test(it.text)
    ) ||
    items.find(
      (it) =>
        it.category === "Food" &&
        !isForbiddenFood(it) &&
        !AVOID_QUICK_FOOD_RE.test(it.text) &&
        !/\bcursed\b/i.test(it.text)
    ) ||
    items.find(
      (it) =>
        it.category === "Food" &&
        !isForbiddenFood(it) &&
        !/\bcorpses?\b/i.test(it.text)
    ) ||
    items.find(
      (it) =>
        it.category === "Food" &&
        !isForbiddenFood(it) &&
        !/\blizard corpses?\b/i.test(it.text)
    ) ||
    items.find((it) => it.category === "Food" && !isForbiddenFood(it));
  if (food) {
    picks.push({ item: food, tag: "Eat", id: "belt_eat", icon: "e", keys: `e${food.slot}` });
  }

  const quivered = items.find((it) => /\((?:in quiver(?: pouch)?|at the ready)\)/i.test(it.text));
  if (quivered && picks.length < 4 && !hasSlot(quivered.slot)) {
    picks.push({ item: quivered, tag: "Fire", id: "belt_fire", icon: "f", keys: "f" });
  }

  const potion =
    items.find((it) => it.category === "Potions" && /\b(full healing|extra healing|healing)\b/i.test(it.text)) ||
    items.find((it) => it.category === "Potions");
  if (potion && picks.length < 4 && !hasSlot(potion.slot)) {
    picks.push({ item: potion, tag: "Drink", id: "belt_drink", icon: "q", keys: `q${potion.slot}` });
  }

  const wand = items.find((it) => it.category === "Wands" && !/\bempty\b|\(0\)|:\s*0\)/i.test(it.text));
  if (wand && picks.length < 4 && !hasSlot(wand.slot)) {
    picks.push({ item: wand, tag: "Zap", id: "belt_zap", icon: "z", keys: `z${wand.slot}`, isZap: true });
  }

  const scroll = items.find((it) => it.category === "Scrolls" && !BLANK_SCROLL_RE.test(it.text));
  if (scroll && picks.length < 4 && !hasSlot(scroll.slot)) {
    picks.push({ item: scroll, tag: "Read", id: "belt_read", icon: "r", keys: `r${scroll.slot}` });
  }

  const priorityTool = items.find((it) => it.category === "Tools" && PRIORITY_TOOL_RE.test(it.text));
  if (priorityTool && picks.length < 4 && !hasSlot(priorityTool.slot)) {
    picks.push({ item: priorityTool, tag: "Use", id: "belt_tool", icon: "a", keys: `a${priorityTool.slot}` });
  }

  const throwable = items.find(
    (it) => !it.equipped && !/\bcursed\b/i.test(it.text) && THROWABLE_ITEM_RE.test(it.text)
  );
  if (throwable && picks.length < 4 && !hasSlot(throwable.slot)) {
    picks.push({ item: throwable, tag: "Throw", id: "belt_throw", icon: "t", keys: `t${throwable.slot}` });
  }

  const utilTool = items.find((it) => it.category === "Tools" && UTILITY_TOOL_RE.test(it.text));
  if (utilTool && picks.length < 4 && !hasSlot(utilTool.slot)) {
    picks.push({ item: utilTool, tag: "Use", id: "belt_tool", icon: "a", keys: `a${utilTool.slot}` });
  }

  const altWeapon = items.find(
    (it) => it.category === "Weapons" && !it.equipped && /alternate weapon/i.test(it.text)
  );
  if (altWeapon && picks.length < 4 && !hasSlot(altWeapon.slot)) {
    picks.push({ item: altWeapon, tag: "Swap", id: "belt_swap", icon: "x", keys: "x" });
  }

  return picks;
}

/**
 * Resolve NetHack 5.0.1's generated per-monster statue tile indices (decalOffset..decalOffset+899,
 * i.e. 1515..2310) back to the base monster sprite index so Bag, Floor Bar, Loot Menus, and
 * Morgue icons render the sculpted stone monster instead of a blank out-of-bounds sprite.
 */
export function resolveSpriteIconTile(
  tileId: number,
  decalOffset = 1515
): { tileId: number; isStatue: boolean } {
  if (tileId < 0 || tileId === WEB_TILE_NONE) {
    return { tileId, isStatue: false };
  }
  if (tileId >= decalOffset && tileId < decalOffset + 900) {
    return { tileId: tileId - decalOffset, isStatue: true };
  }
  return { tileId, isStatue: false };
}

/**
 * Render a 24x24 item sprite icon from the atlas PNG using CSS background-position.
 */
export function makeTileSpriteEl(tileId: number, meta: AtlasMeta | null): HTMLElement {
  const el = document.createElement("span");
  const resolved = resolveSpriteIconTile(tileId, meta?.decalOffset ?? 1515);
  el.className = resolved.isStatue ? "sprite-icon is-statue" : "sprite-icon";
  if (meta && resolved.tileId !== WEB_TILE_NONE && resolved.tileId < meta.tileCount) {
    const t = meta.tiles[resolved.tileId];
    if (t) {
      const scale = 24 / (meta.tileSize || 24);
      el.style.backgroundImage = "url(/assets/atlas-diffuse.png)";
      el.style.backgroundPosition = `-${t.x * scale}px -${t.y * scale}px`;
      el.style.backgroundSize = `${meta.atlasWidth * scale}px ${meta.atlasHeight * scale}px`;
    }
  }
  return el;
}
