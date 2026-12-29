import { MG_FLAGS } from "../engine/protocol";
import type { NetHackBrowserSession } from "../engine/session";
import { isCellHostile, isCellMonster } from "../engine/pathfinding";

export type BubbleTone = "combat" | "loot" | "pet" | "alert" | "lore" | "speech";

export interface WorldOverlayBubble {
  id: number;
  wx: number;
  wy: number;
  text: string;
  tone: BubbleTone;
  bornAt: number;
  durationMs: number;
  quickAction?: {
    label: string;
    keys: string;
  };
}

let nextBubbleId = 1;

function findNearestAdjacent(
  session: NetHackBrowserSession,
  predicate: (x: number, y: number) => boolean,
  maxRadius = 4
): { x: number; y: number } | null {
  let best: { x: number; y: number; d: number } | null = null;
  for (const c of session.cells) {
    if (!c.seen) continue;
    const d = Math.max(Math.abs(c.x - session.heroX), Math.abs(c.y - session.heroY));
    if (d > maxRadius) continue;
    if (predicate(c.x, c.y)) {
      if (!best || d < best.d) best = { x: c.x, y: c.y, d };
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

/**
 * Classify incoming NetHack messages and anchor important ones directly over
 * the relevant game object (hero, pet, adjacent monster, door, or floor loot)!
 */
export function classifyMessageToWorldBubble(
  msg: string,
  session: NetHackBrowserSession,
  nowMs: number
): WorldOverlayBubble | null {
  const trimmed = msg.trim();
  if (!trimmed || trimmed.length < 3) return null;
  const low = trimmed.toLowerCase();

  // Skip noisy mundane prompts
  if (low.startsWith("in what direction") || low === "never mind.") return null;

  // 1. Loot right under hero -> anchor over hero with 1-click Pick Up chip!
  if (
    low.startsWith("you see here ") ||
    low.startsWith("there are several objects") ||
    low.startsWith("there are many objects")
  ) {
    return {
      id: nextBubbleId++,
      wx: session.heroX,
      wy: session.heroY,
      text: trimmed.replace(/^You see here\s+/i, ""),
      tone: "loot",
      bornAt: nowMs,
      durationMs: 4200,
      quickAction: { label: "Pick Up", keys: "," },
    };
  }

  // 2. Floor engraving / lore sign
  if (low.startsWith("you read:") || low.includes("is engraved here")) {
    return {
      id: nextBubbleId++,
      wx: session.heroX,
      wy: session.heroY,
      text: trimmed,
      tone: "lore",
      bornAt: nowMs,
      durationMs: 4800,
    };
  }

  // 3. Pet speech / interaction -> anchor over nearest pet!
  if (
    low.includes("your little dog") ||
    low.includes("your kitten") ||
    low.includes("your dog") ||
    low.includes("your cat") ||
    low.includes("your pony") ||
    low.includes("barks") ||
    low.includes("mews") ||
    low.includes("whines") ||
    low.includes("wags")
  ) {
    const petPos = findNearestAdjacent(
      session,
      (x, y) => {
        const c = session.getCell(x, y);
        return Boolean(c && isCellMonster(c) && (c.mgFlags & MG_FLAGS.PET) !== 0);
      },
      7
    );
    return {
      id: nextBubbleId++,
      wx: petPos ? petPos.x : session.heroX,
      wy: petPos ? petPos.y : session.heroY,
      text: trimmed,
      tone: "pet",
      bornAt: nowMs,
      durationMs: 3200,
    };
  }

  // 4. Combat hit / miss / kill -> anchor over nearest hostile monster or hero!
  if (
    low.includes("misses") ||
    low.includes("you hit") ||
    low.includes("you kill") ||
    low.includes("hits!") ||
    low.includes("bites!") ||
    low.includes("claws!") ||
    low.includes("stings!")
  ) {
    const monPos = findNearestAdjacent(
      session,
      (x, y) => {
        const c = session.getCell(x, y);
        return Boolean(c && isCellHostile(c));
      },
      3
    );
    const targetHero = low.includes("hits!") || low.includes("bites!") || low.includes("claws!");
    return {
      id: nextBubbleId++,
      wx: targetHero || !monPos ? session.heroX : monPos.x,
      wy: targetHero || !monPos ? session.heroY : monPos.y,
      text: trimmed,
      tone: "combat",
      bornAt: nowMs,
      durationMs: 2600,
    };
  }

  // 5. Door / Lock / Trap / Danger alerts
  if (
    low.includes("door is locked") ||
    low.includes("door resists") ||
    low.includes("trap") ||
    low.includes("hungry") ||
    low.includes("weak") ||
    low.includes("fainting") ||
    low.includes("poison") ||
    low.includes("level ") ||
    low.includes("welcome to experience") ||
    low.includes("closed door") ||
    low.includes("fountain")
  ) {
    return {
      id: nextBubbleId++,
      wx: session.heroX,
      wy: session.heroY,
      text: trimmed,
      tone: "alert",
      bornAt: nowMs,
      durationMs: 3600,
    };
  }

  // 6. Quoted NPC / shopkeeper speech
  if (trimmed.includes('"')) {
    const npcPos = findNearestAdjacent(
      session,
      (x, y) => {
        const c = session.getCell(x, y);
        return Boolean(c && isCellMonster(c) && (c.mgFlags & MG_FLAGS.PET) === 0);
      },
      6
    );
    return {
      id: nextBubbleId++,
      wx: npcPos ? npcPos.x : session.heroX,
      wy: npcPos ? npcPos.y : session.heroY,
      text: trimmed,
      tone: "speech",
      bornAt: nowMs,
      durationMs: 4200,
    };
  }

  return null;
}
