import { MG_FLAGS, WEB_TILE_NONE } from "../engine/protocol";
import type { NetHackBrowserSession } from "../engine/session";
import { isCellHostile, isCellMonster } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";
import { formatBubbleText } from "./textParser";

export type BubbleTone = "combat" | "loot" | "pet" | "alert" | "lore" | "speech";

export interface WorldOverlayBubble {
  id: number;
  wx: number;
  wy: number;
  anchorKey: string;
  priority: number; // 3 = combat/critical, 2 = notable/loot/lore, 1 = ambient
  text: string;
  tone: BubbleTone;
  bornAt: number;
  durationMs: number;
  quickAction?: {
    label: string;
    keys: string;
  };
}

export interface BubbleBox {
  id: number;
  x: number; // center X
  y: number; // bottom Y (bubble transforms -50%, -100%)
  w: number;
  h: number;
  priority: number;
  bornAt: number;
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
 * Pure 2D AABB collision resolver for floating world bubbles.
 * Highest-priority / newest bubbles claim their exact tile anchor first;
 * older or lower-priority bubbles shift cleanly upward with a 6px margin
 * so two bubbles can never overlap visually.
 */
export function resolveBubbleCollisions(
  boxes: ReadonlyArray<BubbleBox>,
  minTopY = 56,
  gapPx = 6
): Map<number, { x: number; y: number }> {
  // Sort highest priority first, then newest first
  const sorted = [...boxes].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.bornAt - a.bornAt;
  });

  const placed: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  const result = new Map<number, { x: number; y: number }>();

  for (const box of sorted) {
    let bottom = box.y;
    const left = box.x - box.w / 2;
    const right = box.x + box.w / 2;

    // Iteratively nudge upward until completely free of all placed rects
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 12) {
      changed = false;
      const top = bottom - box.h;
      for (const p of placed) {
        const overlapX = left < p.right + gapPx && right > p.left - gapPx;
        const overlapY = top < p.bottom + gapPx && bottom > p.top - gapPx;
        if (overlapX && overlapY) {
          bottom = p.top - gapPx;
          changed = true;
          break;
        }
      }
    }

    if (bottom - box.h < minTopY) {
      bottom = minTopY + box.h;
    }

    placed.push({ left, right, top: bottom - box.h, bottom });
    result.set(box.id, { x: box.x, y: bottom });
  }

  return result;
}

/**
 * Route gameplay messages into prioritized, object-anchored world bubbles.
 * Routine movement churn (pet swaps, door opens) stays quietly in the message log
 * so combat and obstacle bubbles stay razor clean.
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

  // Suppress prompt noise AND routine low-value movement churn (stays in message log)
  if (
    low.startsWith("in what direction") ||
    low.startsWith("which direction") ||
    low.startsWith("what do you want to") ||
    low.startsWith("which ") ||
    low === "never mind." ||
    low === "okay." ||
    low.includes("you displaced ") ||
    low.includes("swapped") ||
    low.includes("swap places") ||
    low === "the door opens." ||
    low === "the door closes." ||
    low.startsWith("velkommen ") ||
    low.startsWith("welcome to nethack")
  ) {
    return null;
  }

  const make = (
    wx: number,
    wy: number,
    text: string,
    tone: BubbleTone,
    priority: number,
    durationMs: number,
    quickAction?: { label: string; keys: string }
  ): WorldOverlayBubble => ({
    id: nextBubbleId++,
    wx,
    wy,
    anchorKey: `${wx},${wy}`,
    priority,
    text: formatBubbleText(text),
    tone,
    bornAt: nowMs,
    durationMs,
    quickAction,
  });

  // 1. Combat hit / miss / kill -> Priority 3, anchored directly over monster or hero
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
    const pos = targetHero || !monPos ? { x: session.heroX, y: session.heroY } : monPos;
    return make(pos.x, pos.y, trimmed, "combat", 3, 2100);
  }

  // 2. Loot right under hero -> Priority 2 with 1-click Pick Up chip
  if (
    low.startsWith("you see here ") ||
    low.startsWith("there are several objects") ||
    low.startsWith("there are many objects")
  ) {
    return make(
      session.heroX,
      session.heroY,
      trimmed,
      "loot",
      2,
      3600,
      { label: "Pick Up", keys: "," }
    );
  }

  // 3. Boulder / Door / Fountain / Altar / Chest / Statue / Trap interaction -> Priority 3 over exact object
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
      const pos = objPos || { x: session.heroX, y: session.heroY };
      const isErr =
        low.includes("vain") ||
        low.includes("locked") ||
        low.includes("resists") ||
        low.includes("fail") ||
        low.includes("can't") ||
        low.includes("ouch");
      return make(pos.x, pos.y, trimmed, isErr ? "alert" : tone, 3, 2900);
    }
  }

  // 4. Floor engraving / lore sign -> Priority 2
  if (low.startsWith("you read:") || low.includes("is engraved here")) {
    return make(session.heroX, session.heroY, trimmed, "lore", 2, 4200);
  }

  // 5. Pet speech -> Priority 1 over pet tile (won't crowd combat!)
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
    const pos = petPos || { x: session.heroX, y: session.heroY };
    return make(pos.x, pos.y, trimmed, "pet", 1, 2400);
  }

  // 6. Quoted NPC / shopkeeper speech -> Priority 2
  if (trimmed.includes('"')) {
    const npcPos = findNearestCell(
      session,
      (x, y) => {
        const c = session.getCell(x, y);
        return Boolean(c && isCellMonster(c) && (c.mgFlags & MG_FLAGS.PET) === 0);
      },
      6
    );
    const pos = npcPos || { x: session.heroX, y: session.heroY };
    return make(pos.x, pos.y, trimmed, "speech", 2, 3600);
  }

  // 7. Failure / Warning / Critical Status feedback -> Priority 3
  const isFailureOrAlert =
    low.includes("in vain") ||
    low.includes("can't") ||
    low.includes("cannot") ||
    low.includes("fail") ||
    low.includes("ouch") ||
    low.includes("hurt") ||
    low.includes("hungry") ||
    low.includes("weak") ||
    low.includes("faint") ||
    low.includes("starv") ||
    low.includes("pass out") ||
    low.includes("unconscious") ||
    low.includes("paralyz") ||
    low.includes("frozen") ||
    low.includes("asleep") ||
    low.includes("poison") ||
    low.includes("petrif") ||
    low.includes("blind") ||
    low.includes("confused") ||
    low.includes("stunned") ||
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
    return make(anchor.x, anchor.y, trimmed, "alert", 3, 2900);
  }

  // 8. General discovery / status feedback -> Priority 1
  return make(session.heroX, session.heroY, trimmed, "lore", 1, 2400);
}
