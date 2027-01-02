import type { InventoryItemModel } from "./inventory";

export type GearSlotId =
  | "weapon"
  | "shield"
  | "armor"
  | "cloak"
  | "helm"
  | "gloves"
  | "boots"
  | "amulet"
  | "ring_left"
  | "ring_right";

export interface GearSlotEntry {
  id: GearSlotId;
  label: string;
  item: InventoryItemModel | null;
}

export interface ObservedIntrinsic {
  label: string;
  source: string;
  tier: "core" | "resist" | "sense";
}

function classifyArmorSlot(rawLow: string): GearSlotId {
  if (/\b(shield)\b/.test(rawLow)) return "shield";
  if (/\b(cloak|pall|robe|opera cloak|ornamental cope|tattered cape|mummy wrapping|oilskin cloak|alchemist|apron)\b/.test(rawLow)) {
    return "cloak";
  }
  if (/\b(helm|helmet|hat|cap|hood|crown|fedora|cornuthaum|visored|plumed|etched|crested|dented pot)\b/.test(rawLow)) {
    return "helm";
  }
  if (/\b(gloves?|gauntlets?)\b/.test(rawLow)) return "gloves";
  if (/\b(boots?|shoes?|kicking|water walking|jumping|fumble|levitation boots|speed boots|elven boots|low boots|high boots|mud boots|buckled|riding|snow|jungle|hiking|combat)\b/.test(rawLow)) {
    return "boots";
  }
  return "armor";
}

/**
 * Organize currently equipped NetHack inventory items into a 10-slot RPG paperdoll.
 */
export function buildHeroEquipmentSlots(items: ReadonlyArray<InventoryItemModel>): GearSlotEntry[] {
  const slots: Record<GearSlotId, GearSlotEntry> = {
    weapon: { id: "weapon", label: "Weapon", item: null },
    shield: { id: "shield", label: "Shield / Offhand", item: null },
    armor: { id: "armor", label: "Body Armor", item: null },
    cloak: { id: "cloak", label: "Cloak", item: null },
    helm: { id: "helm", label: "Helm", item: null },
    gloves: { id: "gloves", label: "Gloves", item: null },
    boots: { id: "boots", label: "Boots", item: null },
    amulet: { id: "amulet", label: "Amulet", item: null },
    ring_left: { id: "ring_left", label: "Left Ring", item: null },
    ring_right: { id: "ring_right", label: "Right Ring", item: null },
  };

  for (const it of items) {
    const low = it.text.toLowerCase();
    const isAlt = low.includes("alternate weapon") || low.includes("weapon in left hand");
    if (!it.equipped && !isAlt) continue;

    if (low.includes("weapon in right") || low.includes("weapon in hand") || low.includes("wielded")) {
      if (!slots.weapon.item) slots.weapon.item = it;
      continue;
    }
    if (isAlt) {
      if (!slots.shield.item) slots.shield.item = it;
      continue;
    }
    if (low.includes("on left")) {
      slots.ring_left.item = it;
      continue;
    }
    if (low.includes("on right")) {
      slots.ring_right.item = it;
      continue;
    }
    if (/\bamulet\b|\bmedallion\b|\bcollar\b/.test(low) || it.category === "Jewelry") {
      if (!slots.amulet.item && /\bamulet\b|\bmedallion\b/.test(low)) {
        slots.amulet.item = it;
        continue;
      }
    }
    if (low.includes("being worn")) {
      const slotId = classifyArmorSlot(low);
      if (!slots[slotId].item) slots[slotId].item = it;
    }
  }

  return [
    slots.weapon,
    slots.shield,
    slots.armor,
    slots.cloak,
    slots.helm,
    slots.gloves,
    slots.boots,
    slots.amulet,
    slots.ring_left,
    slots.ring_right,
  ];
}

/**
 * Shorten verbose NetHack erosion/material prefixes ("Very Burnt Thoroughly Rotted +0 Pair of Speed Boots")
 * for crisp 2-column gear paperdoll display while keeping full detail in the hover tooltip.
 */
export function compactGearDisplayName(rawName: string, enchant: string | null): string {
  const cleaned = rawName
    .replace(/\b(?:thoroughly|very|partially)\s+/gi, "")
    .replace(/\b(?:rustproof|fireproof|fixed|burnt|rotted|rusty|corroded)\s+/gi, "")
    .replace(/\bpair of\s+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const base = cleaned || rawName;
  if (enchant && !base.includes(enchant)) {
    return `${enchant} ${base}`;
  }
  return base;
}

/**
 * Derive strictly player-observable intrinsics & resistances from worn gear, active HUD
 * condition mask, and observed Event Chronicle messages (zero hidden engine spoilers).
 */
export function inferObservedIntrinsics(
  items: ReadonlyArray<InventoryItemModel>,
  condMask: number,
  messages: ReadonlyArray<string>
): ObservedIntrinsic[] {
  const found = new Map<string, ObservedIntrinsic>();
  const add = (label: string, source: string, tier: ObservedIntrinsic["tier"]) => {
    if (!found.has(label)) found.set(label, { label, source, tier });
  };

  for (const it of items) {
    if (!it.equipped) continue;
    const low = it.text.toLowerCase();
    if (low.includes("reflection")) add("Reflection", it.parsed.name, "core");
    if (low.includes("magic resistance") || low.includes("gray dragon scale") || low.includes("magicbane")) {
      add("Magic Res", it.parsed.name, "core");
    }
    if (low.includes("life saving")) add("Life Saving", it.parsed.name, "core");
    if (low.includes("excalibur") || low.includes("stormbringer")) add("Drain Res", it.parsed.name, "resist");
    if (low.includes("excalibur") || low.includes("ring of searching")) add("Auto-Search", it.parsed.name, "sense");
    if (low.includes("fire resistance") || low.includes("red dragon scale")) add("Fire Res", it.parsed.name, "resist");
    if (low.includes("cold resistance") || low.includes("white dragon scale")) add("Cold Res", it.parsed.name, "resist");
    if (low.includes("shock resistance") || low.includes("blue dragon scale")) add("Shock Res", it.parsed.name, "resist");
    if (low.includes("poison resistance") || low.includes("green dragon scale") || low.includes("versus poison")) {
      add("Poison Res", it.parsed.name, "resist");
    }
    if (low.includes("disintegration") || low.includes("black dragon scale")) add("Disint Res", it.parsed.name, "resist");
    if (low.includes("levitation")) add("Levitation", it.parsed.name, "core");
    if (low.includes("speed boots")) add("Very Fast", it.parsed.name, "core");
    if (low.includes("esp") || low.includes("telepathy")) add("Telepathy", it.parsed.name, "sense");
    if (low.includes("warning")) add("Warning", it.parsed.name, "sense");
    if (low.includes("stealth") || low.includes("elven boots") || low.includes("elven cloak")) {
      add("Stealth", it.parsed.name, "sense");
    }
    if (low.includes("free action")) add("Free Action", it.parsed.name, "core");
    if (low.includes("regeneration")) add("Regeneration", it.parsed.name, "core");
    if (low.includes("see invisible")) add("See Invis", it.parsed.name, "sense");
    if (low.includes("invisibility")) add("Invisible", it.parsed.name, "sense");
    if (low.includes("teleport control")) add("Teleport Ctrl", it.parsed.name, "core");
    if (low.includes("water walking")) add("Water Walk", it.parsed.name, "core");
    if (low.includes("displacement")) add("Displacement", it.parsed.name, "core");
  }

  // Condition bits from NetHack 5.0.1 include/botl.h: BL_MASK_LEV = 0x00004000, BL_MASK_FLY = 0x00000040
  if ((condMask & 0x00004000) !== 0) add("Levitation", "Active status", "core");
  if ((condMask & 0x00000040) !== 0) add("Flying", "Active status", "core");

  for (const raw of messages) {
    const m = raw.toLowerCase();
    if (m.includes("you feel warm") || m.includes("feel a momentary chill")) add("Fire Res", "Observed", "resist");
    if (m.includes("you feel full of hot air") || m.includes("you feel cool")) add("Cold Res", "Observed", "resist");
    if (m.includes("you feel healthy") || m.includes("feel especially healthy")) add("Poison Res", "Observed", "resist");
    if (m.includes("you feel insulated")) add("Shock Res", "Observed", "resist");
    if (m.includes("you feel quick") || m.includes("you speed up") || m.includes("seem faster")) add("Fast", "Observed", "core");
    if (m.includes("strange mental acuity") || m.includes("sense the presence of")) add("Telepathy", "Observed", "sense");
    if (m.includes("you feel stealthy")) add("Stealth", "Observed", "sense");
    if (m.includes("you feel very jumpy")) add("Teleportitis", "Observed", "sense");
  }

  return Array.from(found.values());
}
