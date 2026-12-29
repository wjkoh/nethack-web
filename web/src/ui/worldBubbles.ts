import { MG_FLAGS, WEB_TILE_NONE } from "../engine/protocol";
import type { NetHackBrowserSession } from "../engine/session";
import { isCellHostile, isCellMonster } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";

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

function findNearestCell(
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

function findTileByName(
  session: NetHackBrowserSession,
  meta: AtlasMeta | null,
  keyword: string,
  maxRadius = 2
): { x: number; y: number } | null {
  if (!meta) return null;
  return findNearestCell(
    session,
    (x, y) => {
      const c = session.getCell(x, y);
      if (!c) return false;
      const fg = c.fgTile !== WEB_TILE_NONE ? meta.tiles[c.fgTile]?.name.toLowerCase() || "" : "";
      const bg = c.bgTile !== WEB_TILE_NONE ? meta.tiles[c.bgTile]?.name.toLowerCase() || "" : "";
      return fg.includes(keyword) || bg.includes(keyword);
    },
    maxRadius
  );
}

/**
 * Route gameplay messages into world-anchored bubbles pinned directly over the
 * relevant game object (boulder, door, monster, pet, fountain, loot, or hero).
 */
export function classifyMessageToWorldBubble(
  msg: string,
  session: NetHackBrowserSession,
  nowMs: number,
  meta: AtlasMeta | null = null,
  lastTarget: { x: number; y: number } | null = null
): WorldOverlayBubble | null {
  const trimmed = msg.trim();
  if (!trimmed || trimmed.length < 3) return null;
  const low = trimmed.toLowerCase();

  // Suppress pure input prompts / menu noise (already handled by modals / direction pad)
  if (
    low.startsWith("in what direction") ||
    low.startsWith("which direction") ||
    low.startsWith("what do you want to") ||
    low.startsWith("which ") ||
    low === "never mind." ||
    low === "okay."
  ) {
    return null;
  }

  // 1. Loot right under hero -> anchor over hero with 1-click Pick Up chip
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

  // 3. Pet speech / interaction -> anchor over nearest pet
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
    const petPos = findNearestCell(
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

  // 4. Boulder / Door / Fountain / Altar / Chest / Statue interaction -> anchor over that exact object!
  const objectKeywords: ReadonlyArray<[string, BubbleTone]> = [
    ["boulder", "alert"],
    ["door", "alert"],
    ["fountain", "lore"],
    ["altar", "lore"],
    ["chest", "loot"],
    ["box", "loot"],
    ["statue", "alert"],
    ["sink", "lore"],
    ["trap", "alert"],
  ];
  for (const [kw, tone] of objectKeywords) {
    if (low.includes(kw)) {
      const objPos =
        findTileByName(session, meta, kw, 2) ||
        (lastTarget &&
        Math.max(Math.abs(lastTarget.x - session.heroX), Math.abs(lastTarget.y - session.heroY)) <= 2
          ? lastTarget
          : null);
      return {
        id: nextBubbleId++,
        wx: objPos ? objPos.x : session.heroX,
        wy: objPos ? objPos.y : session.heroY,
        text: trimmed,
        tone: low.includes("vain") || low.includes("locked") || low.includes("resists") || low.includes("fail") || low.includes("can't") || low.includes("ouch")
          ? "alert"
          : tone,
        bornAt: nowMs,
        durationMs: 3400,
      };
    }
  }

  // 5. Combat hit / miss / kill -> anchor over nearest hostile monster or hero
  if (
    low.includes("misses") ||
    low.includes("you hit") ||
    low.includes("you kill") ||
    low.includes("hits!") ||
    low.includes("bites!") ||
    low.includes("claws!") ||
    low.includes("stings!")
  ) {
    const monPos = findNearestCell(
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

  // 6. Quoted NPC / shopkeeper speech
  if (trimmed.includes('"')) {
    const npcPos = findNearestCell(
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

  // 7. Failure / Warning / Status feedback -> anchor over last interacted tile or hero
  const isFailureOrAlert =
    low.includes("in vain") ||
    low.includes("can't") ||
    low.includes("cannot") ||
    low.includes("fail") ||
    low.includes("ouch") ||
    low.includes("hurt") ||
    low.includes("hungry") ||
    low.includes("weak") ||
    low.includes("fainting") ||
    low.includes("poison") ||
    low.includes("nothing happens") ||
    low.includes("welcome to experience") ||
    low.includes("cursed") ||
    low.includes("stuck");

  if (isFailureOrAlert) {
    const anchor =
      lastTarget &&
      Math.max(Math.abs(lastTarget.x - session.heroX), Math.abs(lastTarget.y - session.heroY)) <= 1
        ? lastTarget
        : { x: session.heroX, y: session.heroY };
    return {
      id: nextBubbleId++,
      wx: anchor.x,
      wy: anchor.y,
      text: trimmed,
      tone: "alert",
      bornAt: nowMs,
      durationMs: 3400,
    };
  }

  // 8. General gameplay feedback (pickups, level messages, discoveries) -> crisp hero bubble
  return {
    id: nextBubbleId++,
    wx: session.heroX,
    wy: session.heroY,
    text: trimmed,
    tone: "lore",
    bornAt: nowMs,
    durationMs: 3000,
  };
}
