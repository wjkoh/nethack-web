/**
 * Structured parser that transforms raw NetHack 5.0.1 terminal strings
 * (inventory lines, menu choices, YN prompts, and dungeon messages)
 * into clean, structured models for native web UI components.
 */

export type BucStatus = "blessed" | "uncursed" | "cursed" | null;

export interface ParsedItem {
  raw: string;
  name: string;
  customLabel: string | null;
  qty: number;
  buc: BucStatus;
  enchant: string | null;
  charges: string | null;
  statusTag: string | null;
  isEquipped: boolean;
  unpaid: boolean;
  price: number | null;
}

export interface ParsedSpell {
  name: string;
  level: number;
  energyCost: number;
  category: string;
  failPct: number;
  retentionPct: number;
  retentionLabel: string;
}

export interface ParsedOverviewBranch {
  branch: string;
  levels: Array<{ label: string; notes: string[] }>;
}

export interface CleanMenuOption {
  label: string;
  sublabel: string | null;
  parsedItem: ParsedItem | null;
}

const KNOWN_SKIP_LINES = [
  /\.nethackrc/i,
  /^OPTIONS=/i,
  /put "options=/i,
];

function titleCase(str: string): string {
  const minor = new Set(["of", "the", "a", "an", "in", "on", "to", "with", "for", "and"]);
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) => {
      const low = word.toLowerCase();
      if (idx > 0 && minor.has(low)) return low;
      return word.replace(/^([(["']*)([a-z])/, (_, pfx: string, ch: string) => pfx + ch.toUpperCase());
    })
    .join(" ");
}

/**
 * Strip leading NetHack menu/inventory accelerator prefixes like "a - ", "f - ", "y - ", "$ - ", "12 - ".
 */
export function stripKeyPrefix(text: string): string {
  return text.replace(/^\s*[A-Za-z0-9$#?]\s*[-+#)]\s+/, "").trim();
}

const PRINV_RE = /^\s*[A-Za-z$]\s*-\s+(.+?)\.?$/;

const MODERN_TUTORIAL_RULES: ReadonlyArray<[RegExp, string]> = [
  [/Move around with [^\"]+/i, "Move around with WASD, Arrow keys, or click any tile"],
  [/Move diagonally with [^\"]+/i, "Move diagonally by clicking any corner tile or Home/PgUp/End/PgDn"],
  [/Knights can jump with '[^']+'/i, "Knights can jump via Actions (Q) → Jump"],
  [/Close the door with '[^']+'/i, "Close doors by right-clicking the door → Close Door"],
  [/This door is locked\.\s*Kick it with '[^']+'/i, "This door is locked. Try opening it, then press Space (Kick Door) or right-click it"],
  [/Note:\s*Outside the tutorial,\s*Ctrl-key combinations[^"]+/i, "Tip: Press Space to run the highlighted floor action, and Tab to switch actions"],
  [/Look around the map with '[^']+',\s*press ESC when you're done/i, "Hover over any tile or monster to inspect it, or use Actions (Q) → Inspect Tile"],
  [/Use '[^']+' to search for secret doors/i, "Press R (or click Search) a few times to search for secret doors"],
  [/Some traps can be disabled with '[^']+'/i, "Right-click a trap → Untrap (or use Actions Q → Untrap)"],
  [/Pick up items with '[^']+'/i, "Pick up items with Space (or click Pick Up below your hero)"],
  [/Pick up the spellbook with '[^']+'/i, "Pick up the spellbook with Space (or click Pick Up)"],
  [/Wear armor with '[^']+'/i, "Open Bag (E), pick the armor, and choose Wear Armor"],
  [/Wield weapons with '[^']+'/i, "Open Bag (E), pick a weapon, and choose Wield Weapon"],
  [/Take off armor with '[^']+'/i, "Open Bag (E), pick worn armor, and choose Take Off Armor"],
  [/Pick up this scroll,\s*read it with '[^']+',\s*and try to remove the armor again/i, "Pick up this scroll with Space, read it from Quick-Belt or Bag (E), then take off the armor"],
  [/Drop items with '[^']+'/i, "Open Bag (E), pick an item, and choose Drop"],
  [/Drop multiple items with '[^']+'/i, "Open Actions (Q) → Drop Items to drop multiple items at once"],
  [/You can drop partial stacks by prefixing[^"]+/i, "Use Actions (Q) → Drop Items to manage multiple items"],
  [/Throw items with '[^']+'/i, "Open Bag (E) → Throw (or Actions Q → Throw), then aim with WASD, Arrows, or click"],
  [/Use '[^']+' to fire missiles with the wielded launcher/i, "Open Actions (Q) → Fire Quiver to shoot with your wielded launcher"],
  [/Firing launches items from your quiver;\s*Use '[^']+' to put items in it/i, "Open Actions (Q) → Quiver Ammo to ready missiles for firing"],
  [/You can wait a turn with '[^']+'/i, "Press . or Space on empty floor (or click Wait) to wait a turn"],
  [/You loot containers with '[^']+'/i, "Stand on a box or chest and press Space (Open / Loot)"],
  [/Containers can also be emptied with '[^']+'/i, "Open Bag (E) → Empty Container (or Actions Q → Empty Container)"],
  [/Magic wands are used with '[^']+'/i, "Open Bag (E), pick a wand, and choose Zap Wand"],
  [/You can run by prefixing a movement key with '[^']+'/i, "Click any distant tile or press F to Auto-Explore quickly"],
  [/Travel across the level with '[^']+'/i, "Click any room on the map or minimap to auto-travel there"],
  [/Use '[^']+' to eat edible things/i, "Press 2 on Quick-Belt or open Bag (E) → Eat"],
  [/Comestibles are eaten with '[^']+'/i, "Open Bag (E) → Eat (or click Eat in the HUD)"],
  [/Use '[^']+' to use two weapons at once/i, "Open Actions (Q) → Two-Weapon Mode to fight with two weapons"],
  [/Swap weapons quickly with '[^']+'/i, "Open Actions (Q) → Swap Weapons to swap main and offhand weapons"],
  [/Put on accessories with '[^']+'/i, "Open Bag (E), pick a ring or amulet, and choose Put On"],
  [/Remove accessories with '[^']+'/i, "Open Bag (E), pick a worn accessory, and choose Remove"],
  [/Use '[^']+' to go down the stairs/i, "Stand on Stairs Down and press Space (Descend)"],
  [/Use '[^']+' to go up the stairs/i, "Stand on Stairs Up and press Space (Ascend)"],
  [/Use '[^']+' to see what spells you know\.?/i, "Open Actions (Q) → Cast Spell to view and cast your spells"],
  [/Read the spellbook with '[^']+'/i, "Open Bag (E), pick the spellbook, and choose Study Spellbook"],
  [/Use '[^']+' to cast a spell/i, "Open Actions (Q) → Cast Spell to cast a learned spell"],
  [/You "quaff" potions with '[^']+'/i, "Click Drink on Quick-Belt or open Bag (E) → Drink Potion"],
  [
    /You already found a monster\.\s*Use 'm' prefix to force another search\.?/i,
    "Monster already detected nearby — deal with it first to keep searching.",
  ],
  [
    /Are you waiting to get hit\?\s*Use 'm' prefix to force a no-op \(to rest\)\.?/i,
    "Enemy nearby — deal with it or step to safety before resting.",
  ],
];

/**
 * Translate NetHack 5.0.1's tutorial floor engravings (tut-1.lua / tut-2.lua) from 1985 TTY
 * keystrokes (hjkl, ',', '#loot') into Modern Web controls when Modern mode is active.
 */
export function translateModernTutorialText(rawMsg: string): string {
  let out = rawMsg;
  for (const [re, repl] of MODERN_TUTORIAL_RULES) {
    if (re.test(out)) {
      out = out.replace(re, repl);
    }
  }
  return out;
}

export function formatItemStackLabel(item: Pick<ParsedItem, "qty" | "name">): string {
  if (item.qty <= 1) return item.name;
  if (/^gold pieces?$/i.test(item.name)) {
    return `${item.qty.toLocaleString("en-US")} ${item.name}`;
  }
  return `${item.qty}× ${item.name}`;
}

/**
 * Format a prinv() inventory line ("a - a +1 dwarvish spear (weapon in hand).") into a
 * natural action phrase without mislabeling Wield / Quiver / Equip as "Picked up".
 */
function formatPrinvAction(rawDesc: string, actionOverride?: "Identified"): string {
  const item = parseItemDescription(rawDesc);
  const label = formatItemStackLabel(item);
  if (actionOverride) {
    return `${actionOverride} ${label}`;
  }
  switch (item.statusTag) {
    case "Wielded":
      return `Wielded ${label}`;
    case "Offhand":
      return `Swapped offhand ${label}`;
    case "Worn":
      return `Wearing ${label}`;
    case "Equipped":
      return `Equipped ${label}`;
    case "In Quiver":
    case "In Quiver Pouch":
      return `Quivered ${label}`;
    default:
      return `Picked up ${label}`;
  }
}

/**
 * Rewrite a prinv() echo line emitted while resolving an Identify prompt so it is
 * labeled "Identified ..." instead of mislabeled as "Picked up ...".
 */
export function rewriteIdentifyPrinv(rawMsg: string): string | null {
  const m = rawMsg.trim().match(PRINV_RE);
  if (!m) return null;
  return formatPrinvAction(m[1], "Identified");
}

const ENCUMBERED_PICKUP_RE =
  /^You have (a little trouble|trouble|much trouble|extreme difficulty) (lifting|removing)\s+[A-Za-z$]\s*-\s+(.+?)\.?$/i;

const INLINE_PRINV_RE = /^(.+?[!?.:])\s+[A-Za-z$]\s*-\s+(.+?)\.?$/i;

function formatInlinePrinv(rawText: string): string | null {
  const low = rawText.toLowerCase();
  if (low.startsWith("you read:") || low.startsWith("you feel the words:")) {
    return null;
  }
  const m = rawText.match(INLINE_PRINV_RE);
  if (!m) return null;
  const lead = m[1].trim();
  const item = parseItemDescription(m[2]);
  const label = item.qty > 1 ? `${item.qty}× ${item.name}` : item.name;
  if (
    /^you catch\b/i.test(lead) &&
    !item.buc &&
    !item.enchant &&
    lead.toLowerCase().includes(item.name.toLowerCase())
  ) {
    return lead;
  }
  const parts: string[] = [];
  if (item.buc === "blessed") parts.push("Blessed");
  else if (item.buc === "cursed") parts.push("Cursed");
  if (item.enchant) parts.push(item.enchant);
  parts.push(label);
  return `${lead} ${parts.join(" ")}`;
}

/**
 * Format a raw Chronicle Log line into clean human text without terminal inventory slot prefixes.
 */
export function formatLogLine(rawMsg: string, modernMode = false): string {
  const t = modernMode ? translateModernTutorialText(rawMsg.trim()) : rawMsg.trim();
  const readyMatch = t.match(/^You ready:\s*[A-Za-z$]\s*-\s+(.+?)\.?$/i);
  if (readyMatch) {
    const item = parseItemDescription(readyMatch[1]);
    return item.qty > 1 ? `Readied ${item.qty}× ${item.name}` : `Readied ${item.name}`;
  }
  const liftMatch = t.match(ENCUMBERED_PICKUP_RE);
  if (liftMatch) {
    return `You have ${liftMatch[1].toLowerCase()} ${liftMatch[2].toLowerCase()} ${liftMatch[3]}.`;
  }
  const m = t.match(PRINV_RE);
  if (m) {
    return formatPrinvAction(m[1]);
  }
  const inlinePrinv = formatInlinePrinv(t);
  if (inlinePrinv) {
    return inlinePrinv;
  }
  return t;
}

export function shouldHideTerminalHint(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  return KNOWN_SKIP_LINES.some((re) => re.test(t));
}

/**
 * Parse a raw NetHack item string like:
 *   "an uncursed +3 small shield (being worn)"
 *   "a +1 dwarvish spear (weapon in right hand)"
 *   "3 blessed food rations"
 *   "a wand of striking (0:5)"
 */
export function parseItemDescription(rawText: string): ParsedItem {
  let s = stripKeyPrefix(rawText);
  let qty = 1;
  let buc: BucStatus = null;
  let enchant: string | null = null;
  let charges: string | null = null;
  let statusTag: string | null = null;
  let isEquipped = false;
  let unpaid = false;
  let price: number | null = null;

  // Extract parenthetical annotations from the right, e.g. "(being worn)", "(0:5)", "(unpaid, 100 zorkmids)"
  const parenRegex = /\(([^()]+)\)\s*$/;
  let guard = 0;
  while (parenRegex.test(s) && guard++ < 5) {
    const m = s.match(parenRegex)!;
    const inner = m[1].trim();
    const low = inner.toLowerCase();
    s = s.slice(0, m.index).trim();

    const priceMatch = low.match(/(\d+)\s*zorkmid/i);
    if (low.includes("unpaid") || (low.includes("contents") && priceMatch)) {
      unpaid = true;
      if (priceMatch) price = parseInt(priceMatch[1], 10);
    } else if (low.includes("for sale") || (priceMatch && (low.includes("cost") || low.includes("each")))) {
      if (priceMatch) price = parseInt(priceMatch[1], 10);
    } else if (/^no charge$/i.test(inner)) {
      if (!statusTag) statusTag = "Free";
    } else if (/^-?\d+:\d+$/.test(inner) || /^no charges$/i.test(inner)) {
      charges = /^no charges$/i.test(inner) ? "Empty" : inner;
    } else if (low.includes("weapon in") || low === "wielded") {
      statusTag = "Wielded";
      isEquipped = true;
    } else if (low.includes("alternate weapon")) {
      statusTag = "Offhand";
    } else if (low.includes("being worn")) {
      statusTag = "Worn";
      isEquipped = true;
    } else if (low.includes("on left") || low.includes("on right")) {
      statusTag = "Equipped";
      isEquipped = true;
    } else if (low.includes("lit")) {
      statusTag = "Lit";
      isEquipped = true;
    } else if (!statusTag && inner.length <= 24) {
      statusTag = titleCase(inner);
    }
  }

  // Shop bill prefix ("16 zm, a brass lantern", "200 zorkmids, 2 scrolls of identify")
  const billPrefix = s.match(/^(\d+)\s+(?:zm|zorkmids?),?\s+(.+)$/i);
  if (billPrefix) {
    price = parseInt(billPrefix[1], 10);
    unpaid = true;
    s = billPrefix[2].trim();
  }

  // Leading article or quantity ("a ", "an ", "the ", "3 ")
  const qtyMatch = s.match(/^(\d+)\s+(.*)$/);
  if (qtyMatch) {
    qty = parseInt(qtyMatch[1], 10);
    s = qtyMatch[2].trim();
  } else {
    s = s.replace(/^(?:a|an|the)\s+/i, "").trim();
  }

  // BUC status ("blessed ", "uncursed ", "cursed ")
  const bucMatch = s.match(/^(blessed|uncursed|cursed)\s+(.*)$/i);
  if (bucMatch) {
    buc = bucMatch[1].toLowerCase() as BucStatus;
    s = bucMatch[2].trim();
  }

  // Enchantment ("+1 ", "-2 ", "+0 "), including after NetHack erosion/greased/proof prefixes
  const enchMatch = s.match(
    /^((?:(?:greased|rustproof|fireproof|fixed|corrodeproof|tempered|rotproof|very|thoroughly|partially|rusty|burnt|rotted|corroded|poisoned|diluted)\s+)*)([+-]\d+)\s+(.*)$/i
  );
  if (enchMatch) {
    enchant = enchMatch[2];
    s = `${enchMatch[1]}${enchMatch[3]}`.trim();
  }

  // Preserve "called ..." (item-type label) inside display name and extract "named ..." (individual
  // object christening like "a sack named Loot") as a dedicated customLabel badge!
  let customLabel: string | null = null;
  const namedMatch = s.match(/^(.*?)\s+(named|called)\s+(.+)$/i);
  if (namedMatch) {
    const basePart = namedMatch[1].trim();
    const kindWord = namedMatch[2].toLowerCase();
    const labelPart = namedMatch[3].trim();
    if (kindWord === "named" && basePart && labelPart) {
      s = basePart;
      customLabel = labelPart;
    } else {
      s = basePart ? `${basePart} (${labelPart})` : labelPart;
    }
  }

  return {
    raw: rawText,
    name: titleCase(s || rawText),
    customLabel,
    qty,
    buc,
    enchant,
    charges,
    statusTag,
    isEquipped,
    unpaid,
    price,
  };
}

export interface CachedShopFloorPrice {
  itemName: string;
  qty: number;
  price: number;
}

/**
 * Parse a NetHack shop floor inspection message like
 *   "You see here 3 candles (for sale, 39 zorkmids)."
 * into a normalized cache entry bound to the exact item name and stack size.
 */
export function parseShopFloorSaleMessage(rawMsg: string): CachedShopFloorPrice | null {
  const m = rawMsg.trim().match(/^you see here (.+?)\s*\(for sale,\s*(\d+)\s*zorkmids?\)\.?$/i);
  if (!m) return null;
  const parsed = parseItemDescription(m[1]);
  return {
    itemName: parsed.name.toLowerCase(),
    qty: parsed.qty,
    price: parseInt(m[2], 10),
  };
}

/**
 * Return a cached shop floor price only when the item currently on the tile still matches
 * the cached item name and stack count (and is not explicitly marked Free / no charge).
 */
export function matchCachedShopFloorPrice(
  cached: CachedShopFloorPrice | undefined,
  parsedItem: ParsedItem
): number | null {
  if (!cached) return null;
  if (parsedItem.statusTag === "Free") return null;
  if (cached.itemName !== parsedItem.name.toLowerCase()) return null;
  if (cached.qty !== parsedItem.qty) return null;
  return cached.price;
}

/**
 * Translate NetHack's classic "(recharges:remaining)" charge notation (e.g. "0:5", "1:3", "-1:0", "Empty")
 * into plain modern English while preserving recharge-count information and classic tooltip details.
 */
export function formatChargeBadge(charges: string): {
  label: string;
  title: string;
  empty: boolean;
} {
  const trimmed = charges.trim();
  if (/^empty$/i.test(trimmed)) {
    return { label: "0 charges", title: "No charges remaining", empty: true };
  }
  const m = trimmed.match(/^(-?\d+):(\d+)$/);
  if (!m) {
    return { label: `${trimmed} charges`, title: `Charges (${trimmed})`, empty: false };
  }
  const recharged = parseInt(m[1], 10);
  const remaining = parseInt(m[2], 10);
  const countStr = remaining === 1 ? "1 charge" : `${remaining} charges`;
  const empty = remaining === 0;
  if (recharged > 0) {
    const times = recharged === 1 ? "1 time" : `${recharged} times`;
    return {
      label: `${countStr} · Recharged ${recharged}×`,
      title: `${countStr} remaining · Recharged ${times} (${trimmed})`,
      empty,
    };
  }
  if (recharged < 0) {
    return {
      label: countStr,
      title: `${countStr} remaining · Recharge history unknown (${trimmed})`,
      empty,
    };
  }
  return {
    label: countStr,
    title: `${countStr} remaining · Never recharged (${trimmed})`,
    empty,
  };
}

/**
 * Clean up general NetHack menu items (tutorial prompts, role picks, extended commands, or items).
 */
export function cleanMenuOption(rawText: string, hasItemTile: boolean): CleanMenuOption {
  const stripped = stripKeyPrefix(rawText);
  const low = stripped.toLowerCase();

  if (low === "yes, do a tutorial") {
    return {
      label: "Interactive Tutorial",
      sublabel: "Guided walkthrough of movement, combat, and items",
      parsedItem: null,
    };
  }
  if (low === "no, just start play") {
    return {
      label: "Enter the Dungeons of Doom",
      sublabel: "Begin standard Dungeon Level 1 run immediately",
      parsedItem: null,
    };
  }
  if (low === "(list everything)") {
    return {
      label: "Show All Items in Pack",
      sublabel: "Browse every item you are carrying",
      parsedItem: null,
    };
  }
  if (low === "(list likely candidates)") {
    return {
      label: "Show Recommended Items",
      sublabel: "Filter back to items suited for this action",
      parsedItem: null,
    };
  }
  if (low === "bare hands" || low === "unarmed" || low === "(none)") {
    return {
      label: "Bare Hands",
      sublabel: "Use no weapon or item",
      parsedItem: null,
    };
  }

  if (hasItemTile) {
    const item = parseItemDescription(stripped);
    return {
      label: item.name,
      sublabel: null,
      parsedItem: item,
    };
  }

  return {
    label: stripped.charAt(0).toUpperCase() + stripped.slice(1),
    sublabel: null,
    parsedItem: null,
  };
}

export interface ParsedYnPrompt {
  title: string;
  kind: "choices" | "item" | "number" | "direction" | "letter" | "symbol";
  choices: string[];
  allowedSlots: Set<string> | null;
  allowAll: boolean;
  allowHands: boolean;
}

export const CRYSTAL_BALL_SYMBOLS: ReadonlyArray<{ symbol: string; label: string }> = [
  { symbol: "^", label: "Traps & Portals" },
  { symbol: "/", label: "Wands" },
  { symbol: "!", label: "Potions" },
  { symbol: "?", label: "Scrolls" },
  { symbol: "\"", label: "Amulets" },
  { symbol: "=", label: "Rings" },
  { symbol: "(", label: "Tools" },
  { symbol: ")", label: "Weapons" },
  { symbol: "[", label: "Armor" },
  { symbol: "%", label: "Food" },
  { symbol: "$", label: "Gold" },
  { symbol: "*", label: "Gems" },
];

/**
 * Expand compact NetHack slot specs like "a-ce-g" or "ab$" into a set of single characters.
 */
function expandSlotSpec(spec: string): Set<string> {
  const out = new Set<string>();
  const cleaned = spec.replace(/\s+or\s+.*$/i, "").trim();
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === "?" || ch === "*" || ch === " ") continue;
    if (i + 2 < cleaned.length && cleaned[i + 1] === "-" && /[A-Za-z]/.test(ch) && /[A-Za-z]/.test(cleaned[i + 2])) {
      const start = ch.charCodeAt(0);
      const end = cleaned[i + 2].charCodeAt(0);
      for (let c = Math.min(start, end); c <= Math.max(start, end); c++) {
        out.add(String.fromCharCode(c));
      }
      i += 2;
    } else if (/[A-Za-z$]/.test(ch)) {
      out.add(ch);
    }
  }
  return out;
}

/**
 * Classify a WEB_REQ_YN prompt so item/count queries render clickable visual pickers
 * instead of raw terminal key prompts or bogus Yes/No buttons.
 */
export function parseYnPromptMeta(rawQuery: string, rawResp: string): ParsedYnPrompt {
  const trimmed = (rawQuery || "Confirm").trim();
  const bracketMatch = trimmed.match(/\s*\[([^\]]+)\]\s*$/);
  const bracketSpec = bracketMatch ? bracketMatch[1].trim() : "";
  const title = bracketMatch ? trimmed.slice(0, bracketMatch.index).trim() : trimmed;
  const low = title.toLowerCase();

  // NetHack appends hidden/disabled response keys AFTER '\x1b' (ESC) and may include " or " separators!
  const visibleResp = (rawResp || "").split("\x1b")[0].replace(/\s+or\s+/gi, " ");
  const respChoices: string[] = [];
  for (const ch of visibleResp) {
    if (ch > " " && !respChoices.includes(ch)) {
      respChoices.push(ch);
    }
  }
  if (respChoices.length > 0) {
    return {
      title,
      kind: "choices",
      choices: respChoices,
      allowedSlots: null,
      allowAll: false,
      allowHands: false,
    };
  }

  // Empty resp (yn_function(query, NULL, 0)): check for direction, numeric count, or item slot prompt
  if (
    low.includes("in what direction") ||
    low.includes("which direction") ||
    low.endsWith("direction?")
  ) {
    return {
      title,
      kind: "direction",
      choices: [],
      allowedSlots: null,
      allowAll: false,
      allowHands: false,
    };
  }

  // Crystal ball / Orb of Fate symbol lookup prompt ("What do you look for?")
  if (low.includes("what do you look for")) {
    return {
      title,
      kind: "symbol",
      choices: CRYSTAL_BALL_SYMBOLS.map((s) => s.symbol),
      allowedSlots: null,
      allowAll: false,
      allowHands: false,
    };
  }

  // Adjust inventory letter prompt ("Adjust letter to what [i-ko-rtuwyz...] (? see used letters)?")
  if (low.includes("adjust letter")) {
    const anyBracket = trimmed.match(/\[([^\]]+)\]/);
    const letterSet = anyBracket ? expandSlotSpec(anyBracket[1]) : new Set<string>();
    const letters = Array.from(letterSet);
    return {
      title: "Adjust inventory letter to what?",
      kind: "letter",
      choices: letters,
      allowedSlots: letterSet.size > 0 ? letterSet : null,
      allowAll: trimmed.includes("?"),
      allowHands: false,
    };
  }

  if (low.includes("how many") || low.includes("what count") || low.includes("how much")) {
    return {
      title,
      kind: "number",
      choices: [],
      allowedSlots: null,
      allowAll: false,
      allowHands: false,
    };
  }

  const looksLikeItemPrompt =
    low.includes("what do you want to") ||
    low.includes("which ") ||
    low.includes("dip into") ||
    bracketSpec.includes("*") ||
    bracketSpec.includes("?");

  if (looksLikeItemPrompt) {
    const slots = bracketSpec ? expandSlotSpec(bracketSpec) : new Set<string>();
    return {
      title,
      kind: "item",
      choices: [],
      allowedSlots: slots.size > 0 ? slots : null,
      allowAll: bracketSpec.includes("*") || bracketSpec === "",
      allowHands: bracketSpec.includes("-") || low.includes("wield") || low.includes("engrave"),
    };
  }

  return {
    title,
    kind: "choices",
    choices: ["y", "n"],
    allowedSlots: null,
    allowAll: false,
    allowHands: false,
  };
}

/**
 * Detect NetHack 5.0.1 end.c post-death / post-run disclosure prompts
 * (which fire BEFORE exit_nhwindows, so the player otherwise sees "Do you want
 * your possessions identified?" with zero death banner!).
 */
export function isEndgameDisclosurePrompt(question: string): boolean {
  const low = question.toLowerCase();
  return (
    low.includes("possessions identified") ||
    low.includes("what you had when you died") ||
    low.includes("what you had when you quit") ||
    low.includes("see your attributes") ||
    low.includes("vanquished") ||
    low.includes("genocided") ||
    low.includes("extinct species") ||
    low.includes("see your conduct") ||
    low.includes("dungeon overview")
  );
}

export type EndgameDisclosureKind =
  | "container"
  | "vanquished"
  | "genocided"
  | "conducts"
  | "attributes"
  | "possessions";

/**
 * Classify a NetHack post-run disclosure window delivered via either SELECT_MENU or WAIT_DISPLAY.
 */
export function classifyEndgameDisclosureWindow(
  rawLines: ReadonlyArray<string>,
  hasMenuInventoryShape = false
): EndgameDisclosureKind | null {
  const nonEmpty = rawLines.map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return null;
  const first = nonEmpty[0];
  if (/^Contents of .+:$/i.test(first)) return "container";
  if (
    /^Vanquished creatures:?$/i.test(first) ||
    nonEmpty.some((l) => /\bcreatures?\s+vanquished\.?$/i.test(l))
  ) {
    return "vanquished";
  }
  if (
    /^(?:Genocided|Extinct)(?:\s+or\s+(?:genocided|extinct))?\s+species:?$/i.test(first) ||
    nonEmpty.some((l) => /^\d+\s+species\s+(?:genocided|extinct)\b/i.test(l))
  ) {
    return "genocided";
  }
  if (/^Voluntary challenges:?$/i.test(first) || isConductsWindow(rawLines)) return "conducts";
  if (/^(?:Final |Base )?Attributes:?$/i.test(first) || isAttributesWindow(rawLines)) return "attributes";
  if (hasMenuInventoryShape && !/^Dungeon Overview/i.test(first)) return "possessions";
  return null;
}

/**
 * Filter NetHack's "Genocided or extinct species:" disclosure down to clean species lines.
 */
export function parseGenocidedWindow(lines: ReadonlyArray<string>): string[] {
  return lines
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 0 &&
        !/^(?:Genocided|Extinct)(?:\s+or\s+(?:genocided|extinct))?\s+species:?$/i.test(l) &&
        !/^\d+\s+species\s+(?:genocided|extinct)\b/i.test(l)
    );
}

/**
 * Return false when a vanquished entry already encodes its kill count inline (e.g. "Wizard of Yendor (5 times)").
 */
export function shouldShowVanquishedCountBadge(entry: Pick<VanquishedEntry, "name" | "count">): boolean {
  if (entry.count === 1 && /\(\d+\s+times?\)\s*$/i.test(entry.name.trim())) return false;
  return true;
}

export interface HallOfFameEntry {
  hero: string;
  dlvl: string;
  turns: number;
  gold: number;
  xp: number;
  score?: number;
  ascended?: boolean;
  cause: string;
  date: string;
}

/**
 * Insert or update a Local Hall of Fame entry, deduplicating identical-turn entries and
 * collapsing repeated non-ascension reload deaths within 10 turns on the same depth.
 */
export function upsertHallOfFameEntry(
  existing: ReadonlyArray<HallOfFameEntry>,
  entry: HallOfFameEntry,
  maxEntries = 10
): HallOfFameEntry[] {
  const isAsc = (r: HallOfFameEntry) =>
    Boolean(r.ascended) || /ascend to the status|demigod|gift of immortality/i.test(r.cause);
  const entryAsc = isAsc(entry);
  const list = existing.filter((r) => {
    if (r.hero === entry.hero && r.dlvl === entry.dlvl && r.turns === entry.turns) return false;
    if (
      !entryAsc &&
      !isAsc(r) &&
      r.hero === entry.hero &&
      r.dlvl === entry.dlvl &&
      Math.abs(r.turns - entry.turns) <= 10
    ) {
      return false;
    }
    return true;
  });
  list.unshift({ ...entry, ascended: entryAsc });
  const rankScore = (r: HallOfFameEntry) => {
    const base = typeof r.score === "number" && r.score > 0 ? r.score : r.gold + r.turns * 5 + r.xp * 100;
    return isAsc(r) ? base + 1_000_000_000 : base;
  };
  list.sort((a, b) => rankScore(b) - rankScore(a));
  return list.slice(0, maxEntries);
}

/**
 * Extract the official numeric score from NetHack's top-ten score table message when present.
 */
export function extractFinalScore(messages: ReadonlyArray<string>): number | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const t = messages[i].trim();
    const m = t.match(/^\d+\s+(\d+)\s+\S+-[A-Za-z]{3}-[A-Za-z]{3}-/);
    if (m) {
      const score = parseInt(m[1], 10);
      if (Number.isFinite(score) && score >= 0) return score;
    }
  }
  return null;
}

/**
 * Extract the best human-readable cause-of-death summary from recent NetHack messages.
 */
export function extractDeathCause(messages: ReadonlyArray<string>, exitBanner = ""): string {
  if (exitBanner.trim()) return exitBanner.trim();
  const isBoilerplate = (m: string): boolean => {
    const t = m.trim();
    return (
      /^(velkommen|welcome to nethack|since you were in (wizard|explore) mode|the score list will not be checked|be seeing you|goodbye|farwell|farewell|you may wish to|press space|continue|you made the top ten list|no\s+points\s+name\b|do not pass go\b|on level \d+\b)/i.test(
        t
      ) ||
      /^\d+\s+(?:\d+\s+)?\S+-[A-Za-z]{3}-[A-Za-z]{3}-/.test(t) ||
      /\s+-\s+\[\d+\]\s*$/.test(t)
    );
  };
  const recent = messages
    .slice(-18)
    .map((m) => m.trim())
    .filter((m) => m.length > 0 && !isBoilerplate(m));
  const fatal = [...recent]
    .reverse()
    .find((m) =>
      /ascend to the status|demigod|gift of immortality|permits you to live|gains dominion|escaped the dungeon|went to your reward|\bdie(?:s|d)?\b|\bdead\b|\bkilled\b|\bslain\b|starv|drown|petrif|turn(?:ed)? to stone|genocid|\bquit\b|poison|\blava\b|choked|disintegrat/i.test(
        m
      )
    );
  if (fatal) {
    // Include the preceding cause line when the final line is just "You die..."
    const idx = recent.lastIndexOf(fatal);
    if (/^you die/i.test(fatal) && idx > 0) {
      return `${recent[idx - 1]} ${fatal}`;
    }
    return fatal;
  }
  return recent[recent.length - 1] || "Perished in the Dungeons of Doom.";
}

const OBJ_CLASS_LABELS: Record<string, string> = {
  ")": "Weapons",
  "[": "Armor",
  "(": "Tools",
  "%": "Food",
  "!": "Potions",
  "?": "Scrolls",
  "/": "Wands",
  "=": "Rings",
  "+": "Spellbooks",
  "*": "Gems",
  '"': "Amulets",
  "$": "Gold",
  "0": "Iron Ball",
  "`": "Rocks & Statues",
  "_": "Iron Chain",
};

/**
 * Turn raw NetHack YN character choices into proper human button labels (zero key prefixes).
 */
export function ynChoiceLabel(ch: string, question: string): string {
  const q = question.toLowerCase();
  if (isEndgameDisclosurePrompt(question)) {
    if (ch === "y") return "Inspect";
    if (ch === "n") return "Skip This";
    if (ch === "q") return "Open Full Morgue";
  }

  // Existing engraving prompt (engrave.c): wiping & rewriting cleanly is needed for Elbereth in 5.0.1
  if (q.includes("add to the current engraving")) {
    if (ch === "n") return "No (Wipe & Rewrite)";
    if (ch === "y") return "Yes (Append)";
    if (ch === "q") return "Cancel";
  }

  // Ring finger selection (do_wear.c: rightleftchars "rl")
  if (q.includes("ring-finger") || q.includes("which finger") || q.includes("right or left")) {
    if (ch === "r") return "Right Hand";
    if (ch === "l") return "Left Hand";
  }

  // Hide or spin web (cmd.c: hidespinchars "hs")
  if (q.includes("spin a web") || q.includes("hide")) {
    if (ch === "h") return "Hide";
    if (ch === "s") return "Spin Web";
    if (ch === "q") return "Cancel";
  }

  // Container looting (pickup.c: ":oibrs nq")
  if (
    !q.startsWith("really ") &&
    !q.includes("trap") &&
    (q.includes("do with") ||
      q.includes("sack") ||
      q.includes("bag") ||
      q.includes("chest") ||
      q.includes("box") ||
      q.includes("container") ||
      q.includes("ice box"))
  ) {
    if (ch === ":") return "Look Inside";
    if (ch === "o") return "Take Out";
    if (ch === "i") return "Put In";
    if (ch === "b") return "Take Out & Put In";
    if (ch === "r") return "Put In & Take Out";
    if (ch === "s") return "Quick Stash";
    if (ch === "n") return "Next Container";
    if (ch === "q") return "Done";
    if (ch === "?") return "Help";
  }

  // Shopkeeper itemized billing (shk.c: "ynq m")
  if (q.includes("itemized") || q.includes("billing")) {
    if (ch === "m") return "Show Menu";
  }

  // Object class symbol picker (invent.c / o_init.c)
  if (OBJ_CLASS_LABELS[ch] && (q.includes("type") || q.includes("class") || q.includes("discover") || q.includes("drop") || q.includes("list"))) {
    return OBJ_CLASS_LABELS[ch];
  }
  if (ch === "a" && (q.includes("type") || q.includes("class") || q.includes("drop"))) {
    return "All Types";
  }
  if (ch === "u" && q.includes("drop")) {
    return "Unpaid Items";
  }

  // Fountain / Sink / Water drink prompt (potion.c: y_n("Drink from the fountain?"))
  if (q.includes("drink from the fountain")) {
    if (ch === "y") return "Drink from Fountain";
    if (ch === "n") return "Drink a Potion Instead";
  }
  if (q.includes("drink from the sink")) {
    if (ch === "y") return "Drink from Sink";
    if (ch === "n") return "Drink a Potion Instead";
  }

  switch (ch) {
    case "y":
      if (/\bsell\s+(?:it|them)\b/.test(q)) return "Sell";
      if (/\b(?:buy|purchase)\b/.test(q)) return "Buy";
      if (/\bpay\b/.test(q) && /\b(?:zorkmids?|gold|bill|owe)\b/.test(q)) return "Pay";
      if (/\breally\s+save\b|\bsave\s+(?:the\s+)?game\b/.test(q)) return "Save & Exit";
      if (/\breally\s+quit\b|\bquit\b/.test(q)) return "Quit Run";
      if (/\breally\s+attack\b|\battack\b/.test(q)) return "Attack";
      if (/\bdrink\b/.test(q)) return "Drink";
      if (/\beat\b/.test(q)) return "Eat";
      return "Yes";
    case "n":
      return "No";
    case "q":
      return "Cancel";
    case "a":
      return "All";
    case "#":
      return "Choose Count";
    case "*":
      return "All";
    case "?":
      return "Help";
    default:
      return OBJ_CLASS_LABELS[ch] ?? ch.toUpperCase();
  }
}

/**
 * Reconstruct verbose NetHack 1980s terminal sentences into crisp, modern
 * game-native overlay bubble phrasing while preserving full detail in the log.
 */
export function formatBubbleText(rawMsg: string): string {
  const t = rawMsg.trim();
  const low = t.toLowerCase();

  // Strip "You ready: d - a shuriken." inventory slot prefix
  const readyMatch = t.match(/^You ready:\s*[A-Za-z$]\s*-\s+(.+?)\.?$/i);
  if (readyMatch) {
    const item = parseItemDescription(readyMatch[1]);
    return item.qty > 1 ? `Readied ${item.qty}× ${item.name}` : `Readied ${item.name}`;
  }
  const liftMatch = t.match(ENCUMBERED_PICKUP_RE);
  if (liftMatch) {
    return `You have ${liftMatch[1].toLowerCase()} ${liftMatch[2].toLowerCase()} ${liftMatch[3]}.`;
  }

  // Strip prinv() echo prefix ("f - a large box." -> "Picked up Large Box",
  // "a - a +1 dwarvish spear (weapon in hand)." -> "Wielded Dwarvish Spear")
  const prinvMatch = t.match(PRINV_RE);
  if (prinvMatch) {
    return formatPrinvAction(prinvMatch[1]);
  }
  const inlinePrinv = formatInlinePrinv(t);
  if (inlinePrinv) {
    return inlinePrinv;
  }

  // Never truncate or rewrite floor engravings, headstones, or tutorial signs!
  if (low.startsWith("you read:") || low.startsWith("you feel the words:")) {
    return t;
  }

  if (low.includes("try to move the boulder") && low.includes("in vain")) {
    return "Boulder won't budge";
  }
  if (low.includes("faint from lack of food")) {
    return "Fainted — starving!";
  }
  if (low.includes("regain consciousness")) {
    return "Regained consciousness";
  }
  if (low.startsWith("you see here ")) {
    const item = parseItemDescription(t.replace(/^You see here\s+/i, "").replace(/\.$/, ""));
    return item.qty > 1 ? `${item.qty}× ${item.name}` : item.name;
  }
  if (low.startsWith("there are several objects")) {
    return "Several items here";
  }
  if (low.startsWith("there are many objects")) {
    return "Pile of items here";
  }

  const missMatch = t.match(/^The (.+?)\s+(?:(just|barely)\s+)?misses(?: you)?[.!]?$/i);
  if (missMatch) {
    const adv = missMatch[2] ? `${missMatch[2].toLowerCase()} ` : "";
    return `${titleCase(missMatch[1])} ${adv}missed`;
  }
  const hitMatch = t.match(/^You hit the (.+?)[.!]?$/i);
  if (hitMatch) {
    return `Hit ${titleCase(hitMatch[1])}!`;
  }
  const killMatch = t.match(/^You kill the (.+?)[.!]?$/i);
  if (killMatch) {
    return `Slain ${titleCase(killMatch[1])}!`;
  }
  const enemyHitMatch = t.match(/^The (.+?) (hits|bites|claws|stings)(?: you)?[.!]?$/i);
  if (enemyHitMatch) {
    return `${titleCase(enemyHitMatch[1])} ${enemyHitMatch[2]} you!`;
  }
  if (low.includes("the door resists")) {
    return "Door sticks";
  }
  if (low.includes("door is locked")) {
    return "Door is locked";
  }

  return stripKeyPrefix(t);
}

/**
 * Reflow hard-wrapped NetHack narrative prose (e.g. Book of Tyr intro, quest text)
 * into clean web paragraphs while preserving ASCII art / tables as preformatted.
 */
export function parseTextWindowContent(rawLines: ReadonlyArray<string>): {
  title: string;
  mode: "prose" | "pre";
  paragraphs: string[];
  rawText: string;
} {
  const cleaned = rawLines.map((l) => l.trimEnd());
  const nonEmpty = cleaned.filter((l) => l.trim().length > 0);
  if (nonEmpty.length === 0) {
    return { title: "Dungeon Chronicle", mode: "pre", paragraphs: [], rawText: "" };
  }

  const joined = cleaned.join("\n");
  // Keep ASCII art, tombstones, and multi-column key tables preformatted (ignore leading prose indent)
  const looksTabular =
    /REST\s+IN\s+PEACE|--------|\|\s+\||\S[ ]{3,}\S/.test(joined) ||
    nonEmpty.some((l) => /^\s*[A-Za-z^#?][ ]{2,}/.test(l));

  const first = nonEmpty[0].trim();
  const hasHeader = first.length <= 52 && (first.endsWith(":") || !first.includes("  "));
  const title = hasHeader ? first.replace(/:$/, "") : "Dungeon Chronicle";
  const bodyLines = hasHeader ? cleaned.slice(cleaned.indexOf(nonEmpty[0]) + 1) : cleaned;

  if (looksTabular) {
    return { title, mode: "pre", paragraphs: [], rawText: bodyLines.join("\n").trim() };
  }

  // Group indented/wrapped lines into natural paragraphs
  const paragraphs: string[] = [];
  let cur: string[] = [];
  let prevIndent = -1;
  for (const line of bodyLines) {
    const t = line.trim();
    if (!t) {
      if (cur.length) {
        paragraphs.push(cur.join(" ").replace(/\s{2,}/g, " "));
        cur = [];
      }
      prevIndent = -1;
      continue;
    }
    const indent = line.length - line.trimStart().length;
    // Detect paragraph break when indentation drops sharply (e.g. quote block -> body text)
    if (cur.length > 0 && prevIndent >= 4 && indent === 0) {
      paragraphs.push(cur.join(" ").replace(/\s{2,}/g, " "));
      cur = [];
    }
    cur.push(t);
    prevIndent = indent;
  }
  if (cur.length) paragraphs.push(cur.join(" ").replace(/\s{2,}/g, " "));

  return { title, mode: "prose", paragraphs, rawText: bodyLines.join("\n").trim() };
}

export function isAutoFloorListWindow(lines: ReadonlyArray<string>): boolean {
  return lines.some((l) =>
    /^(other\s+)?things that (are|you feel) here:/i.test(l.trim())
  );
}

/**
 * Detect plain-text item-list windows emitted via putstr() (e.g. "Contents of the large box:",
 * "Items you just picked up", "Things that are buried here:") so we can render them with
 * 24x24 sprites and structured BUC/enchant/charge badges instead of raw text!
 */
export interface DiscoveryEntry {
  category: string;
  name: string;
  appearance: string | null;
  roleKnown: boolean;
}

export function isDiscoveriesWindow(title: string, rawLines: ReadonlyArray<string>): boolean {
  const low = title.trim().toLowerCase();
  return low.includes("discoveries") || rawLines.some((l) => /discoveries,\s+by order/i.test(l));
}

/**
 * Parse NetHack 5.0.1's "Discoveries, by order of discovery within each class" text window
 * into categorized structured entries (item name, appearance clue, role-known vs player-discovered).
 */
export function parseDiscoveriesLines(rawLines: ReadonlyArray<string>): DiscoveryEntry[] {
  const out: DiscoveryEntry[] = [];
  let category = "Items";
  const sectionRe =
    /^(Weapons|Armor|Comestibles|Scrolls|Spellbooks|Potions|Rings|Wands|Tools|Gems(?:\/Stones)?|Amulets|Venoms|Artifacts|Unique items or relics)$/i;

  for (const raw of rawLines) {
    const t = raw.trim();
    if (!t || /^discoveries/i.test(t) || /^\(\*\s*=/i.test(t)) continue;
    if (sectionRe.test(t)) {
      category = /^gems\/stones$/i.test(t)
        ? "Gems/Stones"
        : /^unique items or relics$/i.test(t)
          ? "Unique Items Or Relics"
          : t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
      continue;
    }
    const roleKnown = t.startsWith("*");
    const body = roleKnown ? t.slice(1).trim() : t;
    const m = body.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
    if (m) {
      out.push({
        category,
        name: titleCase(m[1].trim()),
        appearance: m[2].trim(),
        roleKnown,
      });
    } else if (body.length > 1) {
      out.push({
        category,
        name: titleCase(body),
        appearance: null,
        roleKnown,
      });
    }
  }
  return out;
}

/**
 * Clamp a UTF-8 string to at most `maxBytes` bytes without splitting any
 * multi-byte character (such as 3-byte Korean Hangul syllables) when passing
 * names/calls into NetHack C's fixed-size PL_PSIZ (63-byte) buffers.
 */
export function clampUtf8Bytes(text: string, maxBytes: number): string {
  const enc = new TextEncoder();
  if (enc.encode(text).byteLength <= maxBytes) return text;
  let out = "";
  let used = 0;
  for (const ch of text) {
    const b = enc.encode(ch).byteLength;
    if (used + b > maxBytes) break;
    out += ch;
    used += b;
  }
  return out;
}

export function isItemListWindowTitle(title: string): boolean {
  const low = title.trim().toLowerCase();
  return (
    low.startsWith("contents of ") ||
    low.startsWith("items you just ") ||
    low.startsWith("things that are here") ||
    low.startsWith("things that are buried") ||
    low.startsWith("things that are under") ||
    low.includes("possessions") ||
    low.startsWith("your discoveries")
  );
}

export function looksLikeItemLine(rawText: string): boolean {
  const t = stripKeyPrefix(rawText).trim();
  if (!t || t.length < 3 || t.endsWith(":")) return false;
  return (
    /^(an?|the|\d+)\s+/i.test(t) ||
    /\b(blessed|uncursed|cursed|potion|scroll|wand|ring|amulet|spellbook|sword|dagger|spear|shield|armor|helm|boots|cloak|ration|apple|corpse|box|chest|sack|bag|gold|coin|key|lamp|lantern|gem|stone)\b/i.test(t)
  );
}

export function isEngineNoiseMessage(rawMsg: string): boolean {
  const low = rawMsg.trim().toLowerCase();
  if (!low) return true;
  return (
    low.includes("maxplayers") ||
    low.includes("sysconf") ||
    low.includes(".nethackrc") ||
    low.startsWith("options=") ||
    low.startsWith("(for instructions type")
  );
}

export interface OrganizedActionEntry<T> {
  item: T;
  label: string;
  tier: "primary" | "secondary" | "more" | "hide";
  rank: number;
}

export function isDoWhatMenuPrompt(prompt: string): boolean {
  const low = (prompt || "").trim().toLowerCase();
  return (
    low.startsWith("do what with ") ||
    low.startsWith("what do you want to do with ") ||
    /is empty\.\s+do what with it\?/i.test(low) ||
    /\bdo what\?$/i.test(low)
  );
}

/**
 * Prioritize and clean NetHack 5.0.1's verbose alphabetical "Do what with ...?" menus
 * (both iactions.c item actions and pickup.c container actions) into 2-4 crisp primary
 * web actions plus a collapsible "More actions" group, hiding TTY-only letter rebinding.
 */
export function classifyDoWhatOption(
  rawText: string,
  accelChar: string,
  prompt: string
): { label: string; tier: "primary" | "secondary" | "more" | "hide"; rank: number } {
  const stripped = stripKeyPrefix(rawText);
  const low = stripped.toLowerCase();
  const pLow = prompt.toLowerCase();

  // Container loot menu (pickup.c in_or_out_menu)
  const isContainerMenu =
    low.includes("take something out") ||
    low.includes("take something else out") ||
    low.includes("put something in") ||
    low.includes("put something else in") ||
    low.includes("both; take out") ||
    low.includes("both reversed") ||
    low.includes("reverse; put in") ||
    low.includes("stash ") ||
    low.includes("look inside") ||
    low === "do nothing" ||
    low === "next container" ||
    low === "loot next container";

  if (isContainerMenu) {
    if (low.includes("take something else out")) return { label: "Take Out", tier: "primary", rank: 1 };
    if (low.includes("take something out")) return { label: "Take Out", tier: "primary", rank: 1 };
    if (low.includes("put something else in")) return { label: "Put In", tier: "primary", rank: 2 };
    if (low.includes("put something in")) return { label: "Put In", tier: "primary", rank: 2 };
    if (low.includes("look inside")) return { label: "Look Inside", tier: "secondary", rank: 3 };
    if (low === "do nothing" || low === "help") return { label: stripped, tier: "hide", rank: 99 };
    if (low.includes("both; take out")) return { label: "Take Out, Then Put In", tier: "more", rank: 20 };
    if (low.includes("both reversed") || low.includes("reverse; put in")) {
      return { label: "Put In, Then Take Out", tier: "more", rank: 21 };
    }
    if (low.includes("stash one item")) return { label: "Stash One Item", tier: "more", rank: 22 };
    if (low.includes("stash")) return { label: "Quick Stash Matching Items", tier: "more", rank: 22 };
    if (low.includes("next container")) return { label: "Next Container", tier: "more", rank: 23 };
    return { label: stripped, tier: "more", rank: 30 };
  }

  // Hide pure 1980s TTY inventory slot letter rebinding ("Adjust inventory by assigning new letter")
  if (low.includes("assigning new letter")) {
    return { label: stripped, tier: "hide", rank: 99 };
  }

  // Hide disabled/unavailable placeholder entries ("[already wearing ...]") into More
  if (stripped.startsWith("[") && stripped.endsWith("]")) {
    return { label: stripped.slice(1, -1), tier: "more", rank: 80 };
  }

  // Primary item-specific verbs (always top of list!)
  if (low.startsWith("quaff (drink)")) {
    return { label: "Drink Potion", tier: "primary", rank: 1 };
  }
  if (low.startsWith("read ") || low.startsWith("study ")) {
    const isBook = pLow.includes("spellbook") || low.includes("spellbook") || low.includes("learn");
    return { label: isBook ? "Study Spellbook" : "Read Scroll", tier: "primary", rank: 1 };
  }
  if (low.startsWith("eat ") || low.includes("open") && low.includes("eat the contents")) {
    return { label: "Eat", tier: "primary", rank: 1 };
  }
  if (low.startsWith("zap this wand")) {
    return { label: "Zap Wand", tier: "primary", rank: 1 };
  }
  if (low.startsWith("open this container") || low.startsWith("reach into this bag")) {
    return { label: "Open / Loot", tier: "primary", rank: 1 };
  }
  if (low.startsWith("wear this armor")) {
    return { label: "Wear Armor", tier: "primary", rank: 1 };
  }
  if (low.startsWith("take off this armor")) {
    return { label: "Take Off Armor", tier: "primary", rank: 1 };
  }
  if (low.startsWith("put this ") || low.startsWith("put these ")) {
    if (/^put (?:this|these) on\s+to\s+/i.test(stripped)) {
      return { label: stripped.replace(/^put (?:this|these) on\s+to\s+/i, "Put On to "), tier: "primary", rank: 1 };
    }
    return { label: stripped.replace(/\s+on$/i, "").replace(/^put /i, "Put On "), tier: "primary", rank: 1 };
  }
  if (low.startsWith("remove this ")) {
    return { label: stripped, tier: "primary", rank: 1 };
  }
  if (low.startsWith("wield this ") && low.includes("as your weapon")) {
    return { label: "Wield Weapon", tier: "primary", rank: 1 };
  }
  if (low.includes("un-wield")) {
    return { label: "Unwield", tier: "primary", rank: 2 };
  }
  if (low.startsWith("offer this ") || low.includes("sacrifice")) {
    return { label: "Offer Sacrifice", tier: "primary", rank: 1 };
  }
  if (low.startsWith("buy this unpaid")) {
    return { label: "Buy Item", tier: "primary", rank: 1 };
  }
  if (low.startsWith("try to invoke")) {
    return { label: "Invoke Power", tier: "primary", rank: 2 };
  }
  if (
    low.startsWith("light this ") ||
    low.startsWith("extinguish this ") ||
    low.startsWith("play this musical") ||
    low.startsWith("use this ") ||
    low.startsWith("use the can") ||
    low.startsWith("blow ") ||
    low.startsWith("ring the bell") ||
    low.startsWith("dig with ") ||
    low.startsWith("peer into ") ||
    low.startsWith("take a photograph") ||
    low.startsWith("clean yourself") ||
    low.startsWith("write on something") ||
    low.startsWith("attach this leash") ||
    low.startsWith("detach this leash") ||
    low.startsWith("place this saddle") ||
    low.startsWith("listen through") ||
    low.startsWith("show something its reflection") ||
    low.startsWith("make this figurine") ||
    low.startsWith("lash out") ||
    low.startsWith("grapple ") ||
    low.startsWith("arm this trap") ||
    low.startsWith("flip a coin")
  ) {
    return { label: stripped.replace(/\s+this\s+(?:light source|musical instrument|digging tool)$/, ""), tier: "primary", rank: 2 };
  }
  if (low.startsWith("rub this ") || low.startsWith("rub something ")) {
    return { label: stripped.replace(/\s+this\s+/, " "), tier: "secondary", rank: 4 };
  }
  if (low.startsWith("dip something into")) {
    return { label: "Dip Item in Potion", tier: "secondary", rank: 5 };
  }
  if (low.startsWith("tip all the contents")) {
    return { label: "Empty Container", tier: "secondary", rank: 6 };
  }
  if (low.startsWith("shoot ")) {
    return { label: "Fire / Shoot", tier: "primary", rank: 2 };
  }
  if (low.startsWith("throw ")) {
    if (accelChar === "f") {
      return { label: "Fire Quivered", tier: "primary", rank: 2 };
    }
    const isThrowable =
      pLow.includes("potion") ||
      pLow.includes("dagger") ||
      pLow.includes("dart") ||
      pLow.includes("spear") ||
      pLow.includes("shuriken") ||
      pLow.includes("knife") ||
      pLow.includes("rock") ||
      pLow.includes("gem") ||
      pLow.includes("pie");
    return { label: "Throw", tier: isThrowable ? "secondary" : "more", rank: isThrowable ? 7 : 32 };
  }
  if (low.startsWith("drop this ")) {
    return { label: "Drop", tier: "secondary", rank: 10 };
  }

  // Everything else (wield scroll in hands, name/call, engrave, quiver, swap, break wand, encyclopedia, split stack) -> More actions
  if (low.startsWith("wield this ") && low.includes("in your")) {
    return { label: "Hold in Hands", tier: "more", rank: 40 };
  }
  if (low.startsWith("look up information")) {
    return { label: "Encyclopedia Info", tier: "more", rank: 45 };
  }
  if (low.includes("splitting this stack")) {
    return { label: "Split Stack", tier: "more", rank: 46 };
  }
  if (low.startsWith("break this wand")) {
    return { label: "Break Wand", tier: "more", rank: 47 };
  }
  if (
    accelChar === "c" ||
    /^(?:name|rename or un-name)\s+(?:this specific|this stack of|the)\b/i.test(low)
  ) {
    return { label: "Rename", tier: "secondary", rank: 11 };
  }
  if (accelChar === "C" || low.includes("name ") || low.includes("call ")) {
    return { label: stripped, tier: "more", rank: 42 };
  }

  return { label: stripped, tier: "more", rank: 50 };
}

export function isSpellMenuPrompt(prompt: string): boolean {
  return /choose which spell to cast|cast which spell|currently known spells|reordering spells/i.test(prompt.trim());
}

/**
 * Parse a NetHack 5.0.1 dospellmenu() row:
 *   "force bolt            1   attack         0%     100%"
 *   "healing               1   healing       12%  Forgotten"
 */
export function parseSpellMenuRow(rawText: string): ParsedSpell | null {
  const s = stripKeyPrefix(rawText).trim();
  if (!s || /^name\s+level\s+category/i.test(s) || /^\[sort spells\]$/i.test(s)) return null;
  const m = s.match(/^(.+?)\s+(\d+)\s+([a-zA-Z]+)\s+(\d+)%\s+(\d+%|Forgotten)(?:\s|$)/i);
  if (!m) return null;
  const level = parseInt(m[2], 10);
  const failPct = parseInt(m[4], 10);
  const retRaw = m[5];
  const retentionPct = /forgotten/i.test(retRaw) ? 0 : parseInt(retRaw, 10);
  return {
    name: titleCase(m[1].trim()),
    level,
    energyCost: level * 5,
    category: titleCase(m[3].trim()),
    failPct,
    retentionPct,
    retentionLabel: /forgotten/i.test(retRaw) ? "Forgotten" : `${retentionPct}%`,
  };
}

export function isAttributesWindow(lines: ReadonlyArray<string>): boolean {
  return lines.some((l) =>
    /(?:'s attributes:|^\s*(?:Base|Final|Current) Attributes:|^\s*Background:\s*$)/i.test(l)
  );
}

export function parseAttributesWindow(lines: ReadonlyArray<string>): {
  sections: Array<{ title: string; items: string[] }>;
} {
  const sections: Array<{ title: string; items: string[] }> = [];
  let cur: { title: string; items: string[] } | null = null;
  for (const raw of lines) {
    const t = raw.trim();
    if (!t || /'s attributes:\s*$/i.test(t)) continue;
    if (/^[A-Za-z][A-Za-z\s]{2,36}:$/.test(t)) {
      cur = { title: t.replace(/:$/, ""), items: [] };
      sections.push(cur);
    } else {
      if (!cur) {
        cur = { title: "Hero Attributes", items: [] };
        sections.push(cur);
      }
      cur.items.push(t);
    }
  }
  return { sections };
}

export function isConductsWindow(lines: ReadonlyArray<string>): boolean {
  return lines.some((l) => /^\s*Voluntary challenges:/i.test(l));
}

export function parseConductsWindow(lines: ReadonlyArray<string>): string[] {
  return lines
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^Voluntary challenges:?$/i.test(l));
}

export interface VanquishedEntry {
  name: string;
  count: number;
  raw: string;
}

/**
 * Parse NetHack's "Vanquished creatures:" disclosure window into structured monster counts
 * plus the authoritative total kill count.
 */
export function parseVanquishedWindow(lines: ReadonlyArray<string>): {
  total: number;
  entries: VanquishedEntry[];
} {
  const entries: VanquishedEntry[] = [];
  let reportedTotal: number | null = null;
  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (!t || /^vanquished creatures:?$/i.test(t)) continue;
    const tot = t.match(/^(\d+)\s+creatures?\s+vanquished\.?$/i);
    if (tot) {
      reportedTotal = parseInt(tot[1], 10);
      continue;
    }
    const numMatch = t.match(/^(\d+)\s+(.+)$/);
    if (numMatch) {
      entries.push({
        count: parseInt(numMatch[1], 10),
        name: titleCase(numMatch[2].trim()),
        raw: t,
      });
      continue;
    }
    const artMatch = t.match(/^(?:a|an|the)\s+(.+)$/i);
    entries.push({
      count: 1,
      name: titleCase((artMatch ? artMatch[1] : t).trim()),
      raw: t,
    });
  }
  const sum = entries.reduce((acc, e) => acc + e.count, 0);
  return { total: reportedTotal ?? sum, entries };
}

export function isDungeonOverviewWindow(lines: ReadonlyArray<string>): boolean {
  const nonEmpty = lines.map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length < 2) return false;
  return nonEmpty.some((l) =>
    /^The Dungeons of Doom|^The Gnomish Mines|^Sokoban|^Gehennom|^The Quest/i.test(l)
  );
}

export function parseDungeonOverviewWindow(lines: ReadonlyArray<string>): ParsedOverviewBranch[] {
  const branches: ParsedOverviewBranch[] = [];
  let curBranch: ParsedOverviewBranch | null = null;
  let curLevel: { label: string; notes: string[] } | null = null;

  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue;
    if (!raw.startsWith(" ") && !/^Level\s+\d+/i.test(t) && !t.startsWith("-")) {
      curBranch = { branch: t.replace(/:$/, ""), levels: [] };
      branches.push(curBranch);
      curLevel = null;
    } else if (/^Level\s+\d+/i.test(t)) {
      if (!curBranch) {
        curBranch = { branch: "Dungeon", levels: [] };
        branches.push(curBranch);
      }
      const colonIdx = t.indexOf(":");
      const label = colonIdx !== -1 ? t.slice(0, colonIdx).trim() : t;
      const rest = colonIdx !== -1 ? t.slice(colonIdx + 1).trim() : "";
      curLevel = { label, notes: rest ? [rest] : [] };
      curBranch.levels.push(curLevel);
    } else if (curLevel) {
      curLevel.notes.push(t);
    } else if (curBranch) {
      curBranch.levels.push({ label: t, notes: [] });
    }
  }
  return branches;
}

/**
 * Parse compact NetHack attribute strings (e.g. "St:18/05 Dx:13 Co:20 In:8 Wi:10 Ch:9")
 * into structured label/value pairs for styled stat pills on the Death Morgue / Ascension sheet.
 */
export function parseMorgueAttributes(rawAttrs: string): Array<{ label: string; value: string }> {
  const names: Record<string, string> = {
    st: "STR",
    dx: "DEX",
    co: "CON",
    in: "INT",
    wi: "WIS",
    ch: "CHA",
  };
  const out: Array<{ label: string; value: string }> = [];
  const re = /\b(St|Dx|Co|In|Wi|Ch):([^\s]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawAttrs || "")) !== null) {
    const key = m[1].toLowerCase();
    out.push({ label: names[key] || m[1].toUpperCase(), value: m[2] });
  }
  return out;
}

/**
 * Normalize displayed HUD HP when the hero has already died (e.g., during NetHack's
 * end-of-game disclosure prompt "Do you want your possessions identified?", which
 * fires before C emits a final 0-HP status-line update). Preserves real HP on
 * life-saving, ascension, escape, or voluntary quit.
 */
export function resolveEffectiveHudHP(
  hp: number,
  hpMax: number,
  recentMessages: ReadonlyArray<string>,
  pendingPromptTitle: string | null | undefined,
  exitBanner?: string
): [number, number] {
  const tail = recentMessages.slice(-8);
  const lifeSaved = tail.some((m) => /amulet glows|feels? much better|still alive/i.test(m));
  if (lifeSaved) return [hp, hpMax];
  const prompt = (pendingPromptTitle || "").trim();
  const isDisclosure = prompt.length > 0 && isEndgameDisclosurePrompt(prompt);
  const quitOrWin =
    /when you quit/i.test(prompt) ||
    /ascend to the status|demigod|immortality|went to your reward|escaped the dungeon|permits you to live|gains dominion|\bquit\b/i.test(
      `${exitBanner || ""} ${tail.join(" ")}`
    );
  const diedInTail = tail.some((m) => /\byou die\b|\byou (?:have )?turn(?:ed)? to stone\b|\byou are (?:dead|a statue)\b|\bdrowns? you\b|\bchokes? you\b|\bsuffocates?\b|\bstarves?\b/i.test(m));
  if (!quitOrWin && (diedInTail || isDisclosure)) {
    return [0, hpMax];
  }
  return [hp, hpMax];
}

/**
 * Format an atlas tile name for hover tooltips and right-click context headers
 * without leaking NetHack's hidden unidentified-item identities.
 *
 * Atlas object tiles encode NetHack's objects.txt metadata as
 * "<appearance> / <true identity>" (e.g. "gray / luckstone", "lamp / magic lamp",
 * "bag / bag of holding", "ruby / gain ability", "ZELGO MER / enchant armor").
 * Exposing the right-hand side spoils non-randomized items and misleads players
 * on randomized classes. This helper strips everything after " / " and appends
 * the proper generic noun ("Stone", "Gem", "Ring", "Amulet", "Potion", "Scroll",
 * "Spellbook", "Wand") when the appearance is an adjective, material, or label.
 */
const SELF_NOUN_APPEARANCE_RE =
  /\b(arrow|ya|star|spear|dagger|axe|sword|polearm|poleaxe|cleaver|sickle|hook|hammer|corbin|pick|staff|club|bow|hat|cap|helmet|mail|pall|mantelet|cloak|apron|cape|cope|cloth|shield|gloves|shoes|jackboots|boots|amulet|bag|key|candle|lamp|glass|orb|whistle|flute|horn|harp|drum|candelabrum|bell|venom|rock|ball|chain|strange|weapon|armor|ring|tool|food|potion|scroll|spellbook|wand|coin|gem)\b/i;

const GRAY_STONE_ID_RE = /^(luckstone|loadstone|touchstone|flint)$/i;
const GEM_ID_RE =
  /^(dilithium crystal|diamond|ruby|jacinth|sapphire|black opal|emerald|turquoise|citrine|aquamarine|amber|topaz|jet|opal|chrysoberyl|garnet|amethyst|jasper|fluorite|obsidian|agate|jade|worthless piece of .+)$/i;

const WALL_TILE_NAME_RE = /^(main|mines|gehennom|knox|sokoban)\s+walls?\s+(?:vertical|horizontal|tlcorn|trcorn|blcorn|brcorn|cross\s+wall|tuwall|tdwall|tlwall|trwall)$/i;

const WALL_STYLE_LABEL: Record<string, string> = {
  main: "Stone Wall",
  mines: "Mine Wall",
  gehennom: "Gehennom Wall",
  knox: "Fortress Wall",
  sokoban: "Sokoban Wall",
};

export function formatTileDisplayName(rawName: string, tileId?: number): string {
  const cleaned = rawName.replace(/,(male|female|nogender)$/i, "").trim();
  if (!cleaned) return "Dungeon Tile";

  const wallMatch = cleaned.match(WALL_TILE_NAME_RE);
  if (wallMatch) {
    return WALL_STYLE_LABEL[wallMatch[1].toLowerCase()] ?? "Stone Wall";
  }

  const slashIdx = cleaned.indexOf(" / ");
  if (slashIdx === -1) {
    return titleCase(cleaned);
  }

  const appearance = cleaned.slice(0, slashIdx).trim();
  const identity = cleaned.slice(slashIdx + 3).trim();
  if (!appearance) return "Dungeon Tile";

  if (/^generic\s+/i.test(identity) || SELF_NOUN_APPEARANCE_RE.test(appearance)) {
    return appearance === "Amulet of Yendor" ? appearance : titleCase(appearance);
  }

  // Scrolls: tile IDs 1114..1156 or ALL-CAPS gibberish / "unlabeled" / "stamped"
  const isScroll =
    (typeof tileId === "number" && tileId >= 1114 && tileId <= 1156) ||
    /^(unlabeled|stamped)$/i.test(appearance) ||
    /^[A-Z0-9][A-Z0-9 ]+$/.test(appearance);
  if (isScroll) {
    if (/^unlabeled$/i.test(appearance)) return "Unlabeled Scroll";
    if (/^stamped$/i.test(appearance)) return "Stamped Scroll";
    return `Scroll Labeled ${appearance}`;
  }

  // Gray stones (luckstone, loadstone, touchstone, flint): tile IDs 1261..1264
  if ((typeof tileId === "number" && tileId >= 1261 && tileId <= 1264) || GRAY_STONE_ID_RE.test(identity)) {
    return `${titleCase(appearance)} Stone`;
  }

  // Gems & colored glass: tile IDs 1230..1260
  if ((typeof tileId === "number" && tileId >= 1230 && tileId <= 1260) || GEM_ID_RE.test(identity)) {
    return `${titleCase(appearance)} Gem`;
  }

  // Amulets: tile IDs 992..1002
  if ((typeof tileId === "number" && tileId >= 992 && tileId <= 1002) || /^amulet\s+(?:of|versus)\b/i.test(identity)) {
    return `${titleCase(appearance)} Amulet`;
  }

  // Rings: tile IDs 964..991
  if (typeof tileId === "number" && tileId >= 964 && tileId <= 991) {
    return `${titleCase(appearance)} Ring`;
  }

  // Potions: tile IDs 1088..1113
  if (typeof tileId === "number" && tileId >= 1088 && tileId <= 1113) {
    return `${titleCase(appearance)} Potion`;
  }

  // Spellbooks: tile IDs 1157..1200
  if (typeof tileId === "number" && tileId >= 1157 && tileId <= 1200) {
    return `${titleCase(appearance)} Spellbook`;
  }

  // Wands: tile IDs 1201..1225
  if (typeof tileId === "number" && tileId >= 1201 && tileId <= 1225) {
    return `${titleCase(appearance)} Wand`;
  }

  return titleCase(appearance);
}

/**
 * Resolve NetHack 5.0.1's generated per-monster statue tile indices (1515..2310)
 * back to the corresponding base monster sprite index (0..795) so the WebGL2
 * MG_STATUE stone-chisel shader renders every statue over dungeon floor instead
 * of missing atlas slots or colliding with decals.
 */
export function resolveDisplayTileId(tileId: number, mgFlags: number, decalOffset = 1515): number {
  if (tileId < 0 || tileId === 0xffff) return tileId;
  if ((mgFlags & 0x00040) !== 0 && tileId >= decalOffset && tileId < decalOffset + 900) {
    return tileId - decalOffset;
  }
  return tileId;
}

/**
 * Resolve the preferred primary/focused choice key for yes/no/quit prompts.
 * Preserves NetHack's safe defaults except where Modern-mode players explicitly expect forward action.
 */
export function resolveYnPreferredChoice(
  title: string,
  defChar: string,
  opts?: { isDisclosure?: boolean; isAddEngraving?: boolean }
): string {
  if (opts?.isDisclosure) return "q";
  if (/drink from the (fountain|sink)|(?:unlock|lock) it with|pick the lock|play the passtune\??|there (?:is|are) .+?(?:food ration|k-ration|c-ration|cram ration|lembas wafer|gunyoki)s? here;\s*eat (?:it|one)\?/i.test(title)) {
    return "y";
  }
  if (opts?.isAddEngraving || /^improvise\??$/i.test(title.trim())) {
    return "n";
  }
  return defChar;
}

/**
 * Format the top targeting banner text while NetHack's native getpos() tile-targeting mode
 * (travel '_', far-look ';', teleport control, jump, polearm) is active.
 * Surfaces live autodescribe cursor feedback (e.g. "staircase up") cleanly in the banner
 * instead of spawning a misleading hero-anchored speech bubble over the player's head.
 */
export function formatTileTargetBannerText(latestMessage: string): string {
  const latest = latestMessage.trim();
  if (/move cursor to /i.test(latest)) {
    return latest.replace(/move cursor to /i, "Click tile for ").replace(/:$/, "");
  }
  if (/where do you want to travel/i.test(latest)) {
    return "Click any tile (or press < / > then Enter) to travel";
  }
  if (latest && latest.length <= 72 && !latest.endsWith("?")) {
    return `Target: ${latest} — Enter to confirm`;
  }
  return "Click any tile on the map to target";
}

/**
 * Classify a log message into a semantic visual category for the styled web message feed.
 */
export function classifyLogCategory(rawMsg: string): "combat" | "loot" | "warn" | "system" {
  const low = rawMsg.toLowerCase();
  if (/\b(hit|hits|kill|killed|kills|miss|misses|missed|bite|bites|claw|claws|sting|stings|slain|damage|die|dies|died)\b/.test(low)) return "combat";
  if (/(see here|pick up|gold|potion|scroll|wand|ring|amulet|chest|weapon|armor)/.test(low)) return "loot";
  if (/(hungry|weak|faint|starv|poison|trap|locked|vain|cursed|blind|stun|confus|petrif)/.test(low)) return "warn";
  return "system";
}
