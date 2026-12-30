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
      tip: "Cannot die permanently; zap past or neutralize from range.",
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
    pattern: /\b(vampire|vampire lord|wraith|barrow wight|nazgul)\b/i,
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
      headline: "Fast Poisonous Attacker",
      tip: "Fight in corridors 1-on-1; watch for poison without Poison Resistance.",
    },
  },
  {
    pattern: /\b(shopkeeper|watchman|watch captain|priest|priestess)\b/i,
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
