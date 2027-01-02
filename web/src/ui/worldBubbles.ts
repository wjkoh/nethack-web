import { MG_FLAGS, WEB_TILE_NONE } from "../engine/protocol";
import type { NetHackBrowserSession } from "../engine/session";
import { isCellHostile, isCellMonster, isTelemetryMonsterRevealed } from "../engine/pathfinding";
import type { AtlasMeta } from "../render/webgl2";
import { formatBubbleText, isEngineNoiseMessage } from "./textParser";

export type BubbleTone = "combat" | "loot" | "pet" | "alert" | "lore" | "speech";

export interface WorldOverlayBubble {
  id: number;
  wx: number;
  wy: number;
  anchorKey: string;
  followHero?: boolean;
  levelEpoch?: number;
  persistent?: boolean;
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

export interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Pure 2D AABB collision resolver for floating world bubbles.
 * Highest-priority / newest bubbles claim their exact tile anchor first;
 * older or lower-priority bubbles shift cleanly upward with a gap margin
 * so two bubbles can never overlap visually. When blockedRects (such as an
 * open #msg-panel in the top-left corner) are provided, intersecting bubbles
 * nudge cleanly right or below the panel so they never slide behind it.
 */
export function resolveBubbleCollisions(
  boxes: ReadonlyArray<BubbleBox>,
  minTopY = 56,
  gapPx = 6,
  blockedRects: ReadonlyArray<ScreenRect> = [],
  viewportWidth = 1280
): Map<number, { x: number; y: number }> {
  // Sort highest priority first, then newest first
  const sorted = [...boxes].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.bornAt - a.bornAt;
  });

  const placed: Array<ScreenRect> = [];
  const result = new Map<number, { x: number; y: number }>();

  const overlapsRect = (left: number, top: number, right: number, bottom: number, r: ScreenRect) =>
    left < r.right + gapPx && right > r.left - gapPx && top < r.bottom + gapPx && bottom > r.top - gapPx;

  for (const box of sorted) {
    let cx = box.x;
    let bottom = box.y;

    // First keep clear of fixed blocked UI panels (e.g. open #msg-panel)
    for (let bGuard = 0; bGuard < 4; bGuard++) {
      let moved = false;
      const left = cx - box.w / 2;
      const right = cx + box.w / 2;
      const top = bottom - box.h;
      for (const r of blockedRects) {
        if (!overlapsRect(left, top, right, bottom, r)) continue;
        const rightCx = r.right + gapPx + box.w / 2;
        const leftCx = r.left - gapPx - box.w / 2;
        const canGoRight = rightCx + box.w / 2 <= viewportWidth - 12;
        const canGoLeft = leftCx - box.w / 2 >= 12;
        const downBottom = r.bottom + gapPx + box.h;
        const dxRight = canGoRight ? Math.abs(rightCx - cx) : Number.POSITIVE_INFINITY;
        const dxLeft = canGoLeft ? Math.abs(leftCx - cx) : Number.POSITIVE_INFINITY;
        const dy = Math.abs(downBottom - bottom);
        if (dxRight <= dxLeft && dxRight <= dy && canGoRight) {
          cx = rightCx;
        } else if (dxLeft <= dy && canGoLeft) {
          cx = leftCx;
        } else {
          bottom = downBottom;
        }
        moved = true;
        break;
      }
      if (!moved) break;
    }

    // Iteratively nudge upward until completely free of all placed rects, then re-verify against blockedRects
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 14) {
      changed = false;
      const curLeft = cx - box.w / 2;
      const curRight = cx + box.w / 2;
      const top = bottom - box.h;
      for (const p of placed) {
        if (overlapsRect(curLeft, top, curRight, bottom, p)) {
          bottom = p.top - gapPx;
          changed = true;
          break;
        }
      }
      if (!changed) {
        for (const r of blockedRects) {
          if (overlapsRect(curLeft, bottom - box.h, curRight, bottom, r)) {
            const rightCx = r.right + gapPx + box.w / 2;
            if (rightCx + box.w / 2 <= viewportWidth - 12 && Math.abs(rightCx - cx) > 1) {
              cx = rightCx;
              changed = true;
              break;
            }
          }
        }
      }
    }

    if (bottom - box.h < minTopY) {
      bottom = minTopY + box.h;
      // If clamping at minTopY pushes the bubble back onto an already-placed bubble,
      // shift it horizontally clear of the colliding neighbor instead of stacking.
      const clampedTop = bottom - box.h;
      for (let hGuard = 0; hGuard < 4; hGuard++) {
        const curLeft = cx - box.w / 2;
        const curRight = cx + box.w / 2;
        const blocker = placed.find((p) => overlapsRect(curLeft, clampedTop, curRight, bottom, p));
        if (!blocker) break;
        const rightCx = blocker.right + gapPx + box.w / 2;
        const leftCx = blocker.left - gapPx - box.w / 2;
        if (rightCx + box.w / 2 <= viewportWidth - 12) {
          cx = rightCx;
        } else if (leftCx - box.w / 2 >= 12) {
          cx = leftCx;
        } else {
          bottom = blocker.bottom + gapPx + box.h;
          break;
        }
      }
    }

    // Re-check blockedRects after minTopY clamp so upward nudges never push back behind #msg-panel or #minimap-panel
    for (const r of blockedRects) {
      const curLeft = cx - box.w / 2;
      const curRight = cx + box.w / 2;
      const top = bottom - box.h;
      if (!overlapsRect(curLeft, top, curRight, bottom, r)) continue;
      const rightCx = r.right + gapPx + box.w / 2;
      const leftCx = r.left - gapPx - box.w / 2;
      const canGoRight = rightCx + box.w / 2 <= viewportWidth - 12;
      const canGoLeft = leftCx - box.w / 2 >= 12;
      if (canGoRight && (!canGoLeft || Math.abs(rightCx - cx) <= Math.abs(leftCx - cx))) {
        cx = rightCx;
      } else if (canGoLeft) {
        cx = leftCx;
      } else {
        bottom = r.bottom + gapPx + box.h;
      }
    }

    // Final safety pass: keep clear of BOTH already-placed bubbles AND fixed HUD panels
    // (e.g. #msg-panel / #minimap-panel) so bubbles never overlap each other or corner panels.
    for (let fGuard = 0; fGuard < 8; fGuard++) {
      const curLeft = cx - box.w / 2;
      const curRight = cx + box.w / 2;
      const curTop = bottom - box.h;
      const hudBlocker = blockedRects.find((r) => overlapsRect(curLeft, curTop, curRight, bottom, r));
      if (hudBlocker) {
        const rightCx = hudBlocker.right + gapPx + box.w / 2;
        if (rightCx + box.w / 2 <= viewportWidth - 12 && Math.abs(rightCx - cx) > 1) {
          cx = rightCx;
        } else {
          bottom = hudBlocker.bottom + gapPx + box.h;
        }
        continue;
      }
      const blocker = placed.find((p) => overlapsRect(curLeft, curTop, curRight, bottom, p));
      if (!blocker) break;
      bottom = blocker.bottom + gapPx + box.h;
    }

    const finalLeft = cx - box.w / 2;
    const finalRight = cx + box.w / 2;
    placed.push({ left: finalLeft, right: finalRight, top: bottom - box.h, bottom });
    result.set(box.id, { x: cx, y: bottom });
  }

  return result;
}

/**
 * Filter ONLY repetitive ambient dungeon chatter ("You hear someone counting money.",
 * "You hear a distant howl.", etc.) while preserving direct action/wand/trap sounds
 * ("You hear a click.", "You hear a crumbling sound.", "You hear a crackling sound.",
 * "You hear hissing gas.", "You hear the rumble of distant thunder...").
 */
function isAmbientDungeonSound(low: string): boolean {
  if (!low.startsWith("you hear ")) return false;
  return /\b(counting money|cash register|snoring|footsteps|distant howl|low humming|strange wind|someone talking|someone muttering|mumbling|chattering|waves|laughter|bubbling|fountain|growl|bark|mew|squeak|buzzing|slurp|whirring)\b/.test(
    low
  );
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

  // Suppress prompt noise, engine sysconf diagnostics, routine churn, and items already in Floor Context Bar
  if (
    isEngineNoiseMessage(trimmed) ||
    low.startsWith("in what direction") ||
    low.startsWith("which direction") ||
    low.endsWith("direction?") ||
    low.startsWith("what do you want to") ||
    low.startsWith("which ") ||
    low.startsWith("you see here ") ||
    low.startsWith("there are several objects") ||
    low.startsWith("there are many objects") ||
    isAmbientDungeonSound(low) ||
    low.includes("nothing here to loot") ||
    low === "never mind." ||
    low === "okay." ||
    low.includes("you displaced ") ||
    low.includes("swapped") ||
    low.includes("swap places") ||
    low === "the door opens." ||
    low === "the door closes." ||
    low.startsWith("velkommen ") ||
    low.includes("welcome to nethack")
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
    quickAction?: { label: string; keys: string },
    followHero = false,
    persistent = true
  ): WorldOverlayBubble => ({
    id: nextBubbleId++,
    wx,
    wy,
    anchorKey: followHero ? "hero" : `${wx},${wy}`,
    followHero,
    levelEpoch: session.levelEpoch,
    persistent,
    priority,
    text: formatBubbleText(text),
    tone,
    bornAt: nowMs,
    durationMs,
    quickAction,
  });

  // Suppress low-signal routine chatter now that Event Chronicle is open by default:
  // floating MISS! / -N canvas callouts handle misses & swings, and monster floor pickups,
  // NPC-vs-NPC shoving, and off-screen monster teleport blocks stay in the log.
  if (
    /^the .+ (?:picks up|drops|wields|puts on|takes off) /i.test(trimmed) ||
    /^the .+ (?:just )?misses!?$/i.test(trimmed) ||
    /^the .+ (?:swings|thrusts|slashes|stabs|strikes|bashes|clubs|whips|hacks) (?:his|her|its|their) /i.test(trimmed) ||
    /^the .+ moves (?:the|a|an) .+ out of (?:its|his|her|their) way!?$/i.test(trimmed) ||
    /^the .+ hurls a potion /i.test(trimmed) ||
    /^the potion .* misses (?:the|a|an) /i.test(trimmed) ||
    /^the .+ welds itself to (?:the|a|an) /i.test(trimmed) ||
    /^a mysterious force prevents (?:the|a|an) .+ from teleporting!?$/i.test(trimmed)
  ) {
    return null;
  }

  // 1. Combat kills & hero misses -> Priority 3 (exact hit damage numbers already render from C struct telemetry!)
  if (low.includes("restoring save file")) {
    return make(session.heroX, session.heroY, trimmed, "lore", 1, 1200, undefined, true, false);
  }
  if (low.includes("you miss") || low.includes("you kill") || low.includes("you destroy")) {
    const monPos = findNearestCell(
      session,
      (x, y) => {
        const c = session.getCell(x, y);
        return Boolean(c && isCellHostile(c));
      },
      3
    );
    const pos = monPos || { x: session.heroX, y: session.heroY };
    return make(pos.x, pos.y, trimmed, "combat", 3, 1500, undefined, false, false);
  }
  // Suppress redundant hit prose when exact numeric -N damage callouts already fire
  if (
    low.includes("you hit") ||
    low.includes("hits!") ||
    low.includes("bites!") ||
    low.includes("claws!") ||
    low.includes("stings!") ||
    /^the (?:knife|dagger|spear|arrow|dart|bolt|rock|stone|boulder|shuriken|axe|boomerang|sling bullet)\s+(?:misses|hits)\s+the\b/.test(low) ||
    /^the .+\s+(?:throws|fires|shoots)\s+(?:a|an)\b/.test(low)
  ) {
    return null;
  }

  // 2. Clean pickup confirmation ("f - a large box." -> "Picked up Large Box", zero key prefix!)
  if (/^\s*[A-Za-z$]\s*-\s+/.test(trimmed)) {
    return make(session.heroX, session.heroY, trimmed, "loot", 2, 1800, undefined, true);
  }
  if (/^identified\s+/i.test(trimmed)) {
    return make(session.heroX, session.heroY, trimmed, "lore", 3, 2800, undefined, false, true);
  }

  // 2b. Floor engravings, headstones, and tutorial signs -> Priority 3 lore on Hero tile
  // Checked BEFORE magic/object keyword routing so engravings mentioning "door", "trap",
  // "magic", "burn", "boulder", or "chest" never get misrouted as object alerts!
  if (
    low.startsWith("you read:") ||
    low.startsWith("you feel the words:") ||
    low.includes("is engraved here") ||
    low.includes("is written here") ||
    low.includes("been burned into the") ||
    low.includes("been melted into the") ||
    low.includes("graffiti on the") ||
    low.includes("scrawled in blood here")
  ) {
    return make(session.heroX, session.heroY, trimmed, "lore", 3, 4200, undefined, false, true);
  }

  // 3. Prayer, divine boons/wrath, sacrifices, spells, potions, item erosion/damage, and magical effects -> Priority 3
  const isDivineOrMagic =
    low.includes("pray") ||
    low.includes("pleased") ||
    low.includes("displeased") ||
    low.includes("angry") ||
    low.includes("furious") ||
    low.includes("wrath") ||
    low.includes("reconciled") ||
    low.includes("smiles upon") ||
    low.includes("voice booms") ||
    low.includes("booms out") ||
    low.includes("sacrifice") ||
    low.includes("offering") ||
    low.includes("shimmering") ||
    low.includes("soft glow") ||
    low.includes("glows ") ||
    low.includes("gleam") ||
    low.includes("excalibur") ||
    low.includes("aura") ||
    low.includes("lightning") ||
    low.includes("thunder") ||
    low.includes("feel much better") ||
    low.includes("feel better") ||
    low.includes("stomach feels") ||
    low.includes("you feel ") ||
    low.includes("your wounds") ||
    low.includes("vanishes") ||
    low.includes("turns to dust") ||
    low.includes("turns into") ||
    low.includes("turns blank") ||
    low.includes("disintegrat") ||
    low.includes("genocid") ||
    low.includes("teleport") ||
    low.includes("identify") ||
    low.includes("magic") ||
    low.includes("forgiven") ||
    low.includes("peaceful") ||
    low.includes("blessed") ||
    low.includes("uncursed") ||
    low.includes("tastes ") ||
    low.includes("rust") ||
    low.includes("corrod") ||
    low.includes("erod") ||
    low.includes("rots") ||
    low.includes("rotten") ||
    low.includes("burnt") ||
    low.includes("burns") ||
    low.includes("wet") ||
    low.includes("shatter") ||
    low.includes("breaks") ||
    low.includes("crumbles") ||
    low.includes("melts") ||
    low.includes("evaporat") ||
    low.includes("explod") ||
    low.includes("steals") ||
    low.includes("dries up") ||
    low.includes("emerges") ||
    low.includes("enchant") ||
    low.includes("proof") ||
    low.includes("slips");

  if (isDivineOrMagic) {
    const isWrath =
      low.includes("angry") ||
      low.includes("furious") ||
      low.includes("displeased") ||
      low.includes("wrath") ||
      low.includes("lightning") ||
      low.includes("cursed") ||
      low.includes("rust") ||
      low.includes("corrod") ||
      low.includes("erod") ||
      low.includes("rots") ||
      low.includes("burn") ||
      low.includes("shatter") ||
      low.includes("breaks") ||
      low.includes("crumbles") ||
      low.includes("steals") ||
      low.includes("explod") ||
      low.includes("turns blank") ||
      /\b(drain|draining|drained|weak|weaker|sick|ill|fever|dizzy|slow|slower|blind|confus|stun|paralyz|slime|stone|petrif|hungry|faint|starv|hurt|pain|poison)\b/.test(low);
    return make(session.heroX, session.heroY, trimmed, isWrath ? "alert" : "lore", 3, 3000, undefined, true);
  }

  // 3b. Level-changing and hero-grabbing traps must follow the hero so they survive
  // immediate levelEpoch transitions (e.g. falling through a trap door or hole onto Dlvl+1)
  // instead of matching "door"/"trap" in Step 4 and getting pruned as stale old-floor bubbles.
  // Require second-person phrasing so third-person monster falls ("The gnome falls into a pit!")
  // do not hijack the hero's anchor.
  const isHeroMsg = /\b(you|you're|your|yourself)\b/.test(low);
  if (
    isHeroMsg &&
    /\b(trap\s*door|trapdoor|opens up under you|fall through|falls through|level teleporter|fall into a (?:spiked )?pit|bear trap closes on|caught in a bear trap)\b/.test(
      low
    )
  ) {
    return make(session.heroX, session.heroY, trimmed, "alert", 3, 3400, undefined, true);
  }

  // 3c. Third-person monster events (e.g. "The gnome falls into a pit!",
  // "The gnomish wizard suddenly falls asleep!", "The air crackles around the gnomish wizard.")
  // should anchor to the matching visible monster (when nearby) and never follow the hero.
  const findMentionedMonster = (): { x: number; y: number } | null => {
    if (!session.monsters || session.monsters.size === 0) return null;
    let best: { x: number; y: number; d: number } | null = null;
    for (const m of session.monsters.values()) {
      if (typeof session.getCell === "function" && !isTelemetryMonsterRevealed(session.getCell(m.x, m.y))) continue;
      const mName = (m.name || "").toLowerCase();
      if (!mName || !low.includes(mName)) continue;
      const d = Math.max(Math.abs(m.x - session.heroX), Math.abs(m.y - session.heroY));
      if (d <= 10 && (!best || d < best.d)) {
        best = { x: m.x, y: m.y, d };
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  };
  if (!isHeroMsg && /^(the|a|an|it)\s+/i.test(low)) {
    const monAnchor = findMentionedMonster();
    if (monAnchor) {
      const isMonsterAlert =
        /\b(falls into|pit|trap|asleep|sleep|casts a spell|zaps|drinks|reads|appears|angry|hostile|paralyz|frozen|blind|confus|stun|poison|stone|petrif)\b/.test(
          low
        );
      return make(
        monAnchor.x,
        monAnchor.y,
        trimmed,
        isMonsterAlert ? "alert" : "lore",
        2,
        2200,
        undefined,
        false,
        false
      );
    }
  }

  // 4. Boulder / Door / Fountain / Altar / Chest / Statue / Trap interaction -> Priority 3 over exact object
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
    return make(pos.x, pos.y, trimmed, "pet", 1, 2400, undefined, false, false);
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

  // 7. Comprehensive Trap, Hazard, Damage, Movement-Restriction, and Status-Change Classifier -> Priority 3
  const isHazardOrRestrictionOrStatus =
    // Traps & dungeon hazards (trap.c)
    /\b(pit|pits|spike|spikes|trap|trap door|trapdoor|hole|shaft|web|bear trap|land mine|dart|arrow|squeaky|gas|gush of water|falling rock|falls on your|flame erupts|lava|drown|submerg)\b/.test(low) ||
    // Movement restrictions & physical states (hack.c / trap.c / mhitu.c)
    /\b(stuck|still in|crawl|climb|struggle|tangled|held|grabbed|engulf|swallow|tethered|cannot move|can't move|won't move|in vain|can't|cannot|fail|collapse|overloaded|overtaxed|strained|stressed|burdened|slip|slips|stumble|wounded legs|limp)\b/.test(low) ||
    // Direct damage & painful effects
    /\b(ouch|hurt|pain|burn|scald|shock|acid|drain|draining|drained|bleed|chok|suffocat|strangl|crush|blast|explod|pierce|impale|stings|bites|claws|zap|bolt|beam|suffer|die|dead|killed|slain)\b/.test(low) ||
    // Status changes, hunger, ailments, buffs, and progression
    /\b(hungry|weak|faint|starv|satiated|pass out|unconscious|paralyz|frozen|asleep|sleep|wake|awaken|poison|petrif|turn to stone|slowing down|slime|blind|deaf|confus|stun|hallucin|ill|sick|lycan|were|polymorph|levitat|float|invisible|faster|slower|stronger|weaker|confident|welcome to experience|cursed|resist)\b/.test(low);

  if (isHazardOrRestrictionOrStatus) {
    const isThirdPerson = !isHeroMsg && /^(the|a|an|it)\s+/i.test(low);
    if (isThirdPerson) {
      return make(session.heroX, session.heroY, trimmed, "alert", 2, 2200, undefined, false, false);
    }
    const isHeroEvent =
      !lastTarget ||
      Math.max(Math.abs(lastTarget.x - session.heroX), Math.abs(lastTarget.y - session.heroY)) > 1 ||
      /\b(pit|trap door|trapdoor|hole|shaft|stairs|teleport|hungry|weak|faint|starv|blind|confus|stun|paralyz|poison|slime|stone|petrif)\b/.test(low);
    const anchor = isHeroEvent ? { x: session.heroX, y: session.heroY } : lastTarget!;
    return make(anchor.x, anchor.y, trimmed, "alert", 3, 3200, undefined, isHeroEvent);
  }

  // 8. Default-show all other genuine NetHack gameplay events (noise & redundant churn are already
  // filtered above, so no trap, damage, restriction, or status message can ever be silently dropped!)
  const isThirdPersonLore = !isHeroMsg && /^(the|a|an|it)\s+/i.test(low);
  return make(
    session.heroX,
    session.heroY,
    trimmed,
    "lore",
    2,
    2200,
    undefined,
    !isThirdPersonLore,
    !isThirdPersonLore
  );
}

const ESCAPE_RE =
  /\b(wriggle free|pull free|pull yourself|disentangle|crawl to the edge|climb out|free yourself|breaks out|let go|releases you|you escape|tear through|rip through|burn through|break free|cut through|float up)\b/i;

/**
 * Explain why a movement attempt failed when NetHack's Norep() suppressed repeating
 * the restriction message (e.g. caught in a bear trap, stuck in a web/pit/lava,
 * grabbed/held by a monster, paralyzed, or overloaded).
 */
export function describeMovementRestriction(
  session: NetHackBrowserSession,
  meta: AtlasMeta | null,
  turnSpent = true
): string | null {
  const cond = session.condMask;
  const cap = session.heroTelem?.cap ?? 0;

  if ((cond & 0x00002000) !== 0) {
    return "Stuck in molten lava — keep struggling toward solid ground!";
  }
  if ((cond & 0x00000200) !== 0) {
    return "Grabbed by a monster — attack or struggle to break free!";
  }
  if ((cond & 0x00000800) !== 0) {
    return "Held in place — attack or wait to break free!";
  }
  if ((cond & 0x00008000) !== 0) {
    return "Paralyzed — cannot move yet!";
  }
  if ((cond & 0x00020000) !== 0) {
    return "Asleep — cannot move yet!";
  }
  if (cap >= 5) {
    return "Overloaded — drop items before you can move!";
  }

  // Note: NetHack 5.0.1 marks BL_MASK_TRAPPED / HELD / TETHERED as opt-in in botl.c,
  // so also inspect recent trap messages (stopped at any escape message) & current tile!
  const cell = session.getCell(session.heroX, session.heroY);
  const fgName = cell && cell.fgTile !== WEB_TILE_NONE ? (meta?.tiles[cell.fgTile]?.name.toLowerCase() || "") : "";
  const bgName = cell && cell.bgTile !== WEB_TILE_NONE ? (meta?.tiles[cell.bgTile]?.name.toLowerCase() || "") : "";

  const recent = session.messages.slice(-12);
  let escaped = false;
  for (let i = recent.length - 1; i >= 0; i--) {
    const low = recent[i].toLowerCase();
    const isHeroMsg = /\b(you|you're|your|yourself)\b/.test(low);
    if (!isHeroMsg) continue;
    if (ESCAPE_RE.test(low)) {
      escaped = true;
      break;
    }
    if (/bear\s*trap closes on|caught in a bear\s*trap/i.test(low)) {
      return "Caught in a bear trap — keep struggling to pull free!";
    }
    if (/fall into a (spiked )?pit|still in a (spiked )?pit|sharp iron spikes/i.test(low)) {
      return "Stuck in a pit — keep climbing to escape!";
    }
    if (/stuck to the web|stumble into a spider web|caught (?:in|by) a (?:spider )?web/i.test(low)) {
      return "Stuck in a spider web — keep struggling to break free!";
    }
    if (/stuck in the lava/i.test(low)) {
      return "Stuck in molten lava — keep struggling toward solid ground!";
    }
    if (/chained to the buried ball|stuck in the (floor|ground|ice|rock)/i.test(low)) {
      return "Stuck in place — keep struggling to break free!";
    }
    if (/grabs you|holds you|grabbed by|being held/i.test(low)) {
      return "Held in place — attack or struggle to break free!";
    }
  }

  if ((cond & 0x04000000) !== 0 || (turnSpent && !escaped)) {
    if (/bear\s*trap/i.test(bgName) || /bear\s*trap/i.test(fgName)) {
      return "Caught in a bear trap — keep struggling to pull free!";
    }
    if (/spiked pit/i.test(bgName) || /spiked pit/i.test(fgName)) {
      return "Stuck in a spiked pit — keep climbing to escape!";
    }
    if (bgName === "pit" || fgName === "pit") {
      return "Stuck in a pit — keep climbing to escape!";
    }
    if (bgName === "web" || fgName === "web") {
      return "Stuck in a spider web — keep struggling to break free!";
    }
    if ((cond & 0x04000000) !== 0) {
      return "Trapped — keep struggling to break free!";
    }
  }

  return null;
}

export interface ZapOutcomeContext {
  source?: "wand" | "spell";
  dirKey: string | null;
  hadBeam: boolean;
  beamLabel: string | null;
  heroX: number;
  heroY: number;
  levelEpoch: number;
  monIdsBefore: ReadonlySet<number>;
}

/**
 * Describe a wand zap or spell cast outcome when NetHack 5.0.1 spent a turn yet
 * emitted zero pline() text (e.g. immediate wands/spells into empty space, wand of
 * nothing, wand of stasis, wand of create monster, self-teleportation, or a
 * beam dissipating down an open corridor). Preserves unidentified wand
 * secrecy by only stating observable effects.
 */
export function describeSilentZapOutcome(
  ctx: ZapOutcomeContext,
  session: Pick<NetHackBrowserSession, "heroX" | "heroY" | "levelEpoch" | "monsters"> & {
    getCell?: NetHackBrowserSession["getCell"];
  }
): { text: string; tone: "alert" | "lore" } {
  const newNearby: string[] = [];
  for (const m of session.monsters.values()) {
    if (ctx.monIdsBefore.has(m.m_id)) continue;
    if (typeof session.getCell === "function" && !isTelemetryMonsterRevealed(session.getCell(m.x, m.y))) continue;
    const dist = Math.max(Math.abs(m.x - session.heroX), Math.abs(m.y - session.heroY));
    if (dist <= 3) {
      newNearby.push(m.name || "monster");
    }
  }
  if (newNearby.length === 1) {
    const name = newNearby[0];
    const art = /^[aeiou]/i.test(name) ? "An" : "A";
    return { text: `${art} ${name} suddenly appears!`, tone: "alert" };
  }
  if (newNearby.length > 1) {
    return { text: `${newNearby.length} monsters suddenly appear!`, tone: "alert" };
  }

  const movedDist = Math.hypot(session.heroX - ctx.heroX, session.heroY - ctx.heroY);
  if (session.levelEpoch !== ctx.levelEpoch || movedDist >= 2) {
    return { text: "You teleport across the dungeon!", tone: "lore" };
  }

  const lead = ctx.source === "spell" ? "You cast the spell" : "You zap the wand";
  if (ctx.hadBeam && ctx.beamLabel) {
    const art = /^[aeiou]/i.test(ctx.beamLabel) ? "an" : "a";
    return {
      text: `${lead}: ${art} ${ctx.beamLabel} streaks out and fades.`,
      tone: "lore",
    };
  }

  if (ctx.dirKey === ".") {
    return {
      text:
        ctx.source === "spell"
          ? "You cast the spell on yourself: nothing obvious happens."
          : "You zap yourself with the wand: nothing obvious happens.",
      tone: "lore",
    };
  }

  return {
    text: `${lead}: nothing obvious happens.`,
    tone: "lore",
  };
}

/**
 * Return true when a fixed-tile world bubble has scrolled off-screen or far away
 * from the hero so it should be dismissed instead of clamped and squished along
 * a viewport edge.
 */
export function isWorldBubbleOutOfView(
  bubble: Pick<WorldOverlayBubble, "followHero" | "wx" | "wy">,
  heroX: number,
  heroY: number,
  screenX: number,
  screenY: number,
  viewW: number,
  viewH: number
): boolean {
  if (bubble.followHero) return false;
  const tileDist = Math.max(Math.abs(bubble.wx - heroX), Math.abs(bubble.wy - heroY));
  if (tileDist > 12) return true;
  if (screenX < 28 || screenX > viewW - 28 || screenY < 48 || screenY > viewH - 64) return true;
  return false;
}

const HERO_OVERHEAD_TAG_MASK =
  0x00100000 | // STONE
  0x00200000 | // STRANGLED
  0x00002000 | // LAVA
  0x04000000 | // TRAPPED
  0x00008000 | // PARALYZED
  0x00000200 | // GRABBED
  0x00000800 | // HELD
  0x00020000 | // ASLEEP
  0x00000080 | // POIS
  0x00040000 | // SLIMED
  0x00000002 | // BLIND
  0x00000008 | // CONF
  0x00400000 | // STUN
  0x10000000; // LEGS

/**
 * True when the hero currently renders an overhead status micro-tag above the
 * HP/Pw bar (e.g. HUNGRY, WEAK, STARVING!, TRAPPED, CONF, POIS).
 */
export function hasHeroOverheadStatusTag(condMask: number, uhs: number): boolean {
  return uhs >= 2 || (condMask & HERO_OVERHEAD_TAG_MASK) !== 0;
}

/**
 * True when a world bubble is the transient save-restore notice that should be
 * dismissed once the game finishes loading.
 */
export function isStaleRestoreBubbleText(text: string): boolean {
  return /\brestoring save file\b/i.test(text);
}

/**
 * True when a greeting message confirms a save file finished restoring.
 */
export function isRestoreFinishedMessage(msg: string): boolean {
  const low = msg.trim().toLowerCase();
  return low.includes("welcome back to nethack") || low.includes("welcome to nethack") || low.startsWith("velkommen ");
}

/**
 * Compute the vertical lift multiplier for hero-anchored world bubbles so they
 * never obscure a monster (or its HP bar) standing directly north of the hero
 * at (heroX - 1..heroX + 1, heroY - 1), or graze overhead hero status tags.
 */
export function computeHeroBubbleLiftMult(
  heroX: number,
  heroY: number,
  monsters: Iterable<{ x: number; y: number }>,
  heroHasStatusTag = false
): number {
  for (const m of monsters) {
    if (m.y === heroY - 1 && Math.abs(m.x - heroX) <= 1) {
      return 1.88;
    }
  }
  return heroHasStatusTag ? 1.36 : 0.96;
}

/**
 * Compute the vertical lift multiplier for any world bubble (hero or monster)
 * so its body never masks the hero or a live monster standing within its
 * horizontal span on the row directly north (`anchorY - 1`), never grazes
 * `anchorY - 2` actors when the bubble is tall/multiline, and clears the
 * hero's overhead status tags (HUNGRY / WEAK / TRAPPED / etc.).
 */
export function computeBubbleLiftMult(
  anchorX: number,
  anchorY: number,
  heroX: number,
  heroY: number,
  monsters: Iterable<{ x: number; y: number }>,
  horizontalSpan = 1,
  isHeroAnchor = false,
  heroHasStatusTag = false,
  isTall = false
): number {
  const span = Math.max(1, Math.ceil(horizontalSpan));
  const northY = anchorY - 1;
  const north2Y = anchorY - 2;
  let hasNorth1 = heroY === northY && Math.abs(heroX - anchorX) <= span;
  let hasNorth2 = isTall && heroY === north2Y && Math.abs(heroX - anchorX) <= span;
  for (const m of monsters) {
    if (m.y === northY && Math.abs(m.x - anchorX) <= span) {
      hasNorth1 = true;
      if (!isTall || hasNorth2) break;
    } else if (isTall && m.y === north2Y && Math.abs(m.x - anchorX) <= span) {
      hasNorth2 = true;
      if (hasNorth1) break;
    }
  }
  if (isTall && hasNorth2) {
    return 2.6;
  }
  if (hasNorth1) {
    return 1.88;
  }
  if (isHeroAnchor) return heroHasStatusTag ? 1.36 : 0.96;
  return 0.62;
}

export interface MonsterHudAnchor {
  barY: number;
  tagY: number;
  tagBaseline: "bottom" | "top";
}

/**
 * Anchor a monster's HP bar and status tags (Zzz/RUN/STN/BLD) cleanly above its
 * tile when the north cell is clear, or tucked inside the top edge of its own
 * tile when another monster or the hero stands directly north (e.g., packed
 * throne rooms, barracks, zoos, and corridors) so tags never stamp over the
 * sprite directly above.
 */
export function computeMonsterHudAnchor(
  sy: number,
  barH: number,
  northOccupied: boolean
): MonsterHudAnchor {
  if (northOccupied) {
    const barY = Math.floor(sy + 1);
    return { barY, tagY: barY + barH + 1, tagBaseline: "top" };
  }
  const barY = Math.floor(sy - barH - 4);
  return { barY, tagY: barY - 3, tagBaseline: "bottom" };
}

/**
 * Coalesce rapid same-turn combat bubbles sharing the same anchor so multi-attack
 * rounds display a crisp merged badge ("Hit Balrog ×2" or 2-line stacked combat card)
 * instead of spawning overlapping churn bubbles.
 */
export function coalesceCombatBubble(
  existing: WorldOverlayBubble,
  incoming: WorldOverlayBubble,
  windowMs = 420
): boolean {
  if (existing.tone !== "combat" || incoming.tone !== "combat") return false;
  if (existing.anchorKey !== incoming.anchorKey) return false;
  if (Math.abs(incoming.bornAt - existing.bornAt) > windowMs) return false;

  const baseOf = (s: string) => s.replace(/\s*×\d+$/, "").trim();
  const lines = existing.text.split("\n");
  const lastIdx = lines.length - 1;
  const lastLine = lines[lastIdx];
  const incomingBase = baseOf(incoming.text);

  if (baseOf(lastLine).toLowerCase() === incomingBase.toLowerCase()) {
    const m = lastLine.match(/×(\d+)$/);
    const nextCount = m ? parseInt(m[1], 10) + 1 : 2;
    lines[lastIdx] = `${baseOf(lastLine)} ×${nextCount}`;
    existing.text = lines.join("\n");
    existing.bornAt = incoming.bornAt;
    existing.durationMs = Math.max(existing.durationMs, incoming.durationMs);
    existing.priority = Math.max(existing.priority, incoming.priority);
    return true;
  }

  if (lines.length < 2) {
    existing.text = `${existing.text}\n${incoming.text}`;
    existing.bornAt = incoming.bornAt;
    existing.durationMs = Math.max(existing.durationMs, incoming.durationMs);
    existing.priority = Math.max(existing.priority, incoming.priority);
    return true;
  }

  return false;
}
