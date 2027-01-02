import type {
  DirectorPlan,
  DirectorSegment,
  ReplayBeatKind,
  ReplayFrame,
  ReplayPacingMode,
} from "./types";

const MILESTONE_RE =
  /excalibur|mjollnir|orb of fate|amulet of yendor|wish|welcome to|ascend|you die|you have been|sanctum|vibrating square|lord surtur|medusa|wizard of yendor|famine|pestilence|death|shelves of|high altar|converted|shimmers|you feel.*stronger|welcome to experience level/i;

const COMBAT_RE =
  /you hit|you kill|you destroy|slain|hits!|bites!|zaps|explodes|boom!|swings|shoots|casts|breathes|misses!/i;

/**
 * Classify a turn's dramatic weight from game state transitions and messages
 * so the adaptive director can collapse rest spam and slow down for clutch moments.
 */
export function classifyReplayBeat(
  prev: ReplayFrame | null,
  cur: Omit<ReplayFrame, "beat" | "caption">
): { beat: ReplayBeatKind; caption?: string } {
  const msgs = cur.messages ?? [];
  const joined = msgs.join(" ");

  if (!prev) {
    return { beat: "milestone", caption: `${cur.dlvl} · ${cur.heroTitle}` };
  }

  // Floor / branch transition
  if (cur.dlvl && cur.dlvl !== prev.dlvl) {
    return { beat: "milestone", caption: `Entered ${cur.dlvl}` };
  }

  // Level up
  if (cur.xpLvl > prev.xpLvl) {
    return { beat: "milestone", caption: `Reached Experience Level ${cur.xpLvl}!` };
  }

  // Death or clutch low-HP danger (< 30% HP drop or prayer full-heal jump)
  if (cur.hp <= 0 && prev.hp > 0) {
    return { beat: "milestone", caption: msgs[msgs.length - 1] || "Fallen in the dungeon" };
  }
  if (cur.hpMax > 0 && cur.hp / cur.hpMax <= 0.28 && cur.hp < prev.hp) {
    return { beat: "clutch", caption: `Critical HP (${cur.hp}/${cur.hpMax})!` };
  }
  if (cur.hpMax > 0 && cur.hp - prev.hp >= Math.max(25, Math.floor(cur.hpMax * 0.45))) {
    return { beat: "milestone", caption: `Clutch recovery (${prev.hp} → ${cur.hp} HP)!` };
  }

  // Major narrative milestone messages (keep full canonical text so i18n translates cleanly before slicing)
  const milestoneMsg = msgs.find((m) => MILESTONE_RE.test(m));
  if (milestoneMsg) {
    return { beat: "milestone", caption: milestoneMsg };
  }

  // Combat, damage callouts, or zaps
  if (
    (cur.callouts && cur.callouts.length > 0) ||
    (cur.zaps && cur.zaps.length > 0) ||
    cur.hp < prev.hp ||
    COMBAT_RE.test(joined)
  ) {
    const killMsg = msgs.find((m) => /you kill|you destroy|slain/i.test(m));
    return { beat: "combat", caption: killMsg || undefined };
  }

  // Pure waiting / resting on the same tile with no messages
  const moved = cur.heroX !== prev.heroX || cur.heroY !== prev.heroY;
  if (!moved && msgs.length === 0) {
    return { beat: "rest" };
  }

  if (moved && msgs.length === 0) {
    return { beat: "walk" };
  }

  return { beat: "action" };
}

/**
 * Build an adaptively-paced video timeline from recorded continuous turn frames.
 * - "smart": collapses long rest/wait runs into smooth fast HP fills, glides walks
 *   at ~10 turns/sec, plays combat at ~5–6 turns/sec, and holds milestones/clutch beats.
 * - "realtime": follows recorded wall-clock dtMs with AFK gaps capped at 1.2s and
 *   key-spam clamped to a readable minimum of 80ms/turn.
 * - "timelapse": high-speed overview (~20 turns/sec) with brief milestone pauses.
 */
export function buildDirectorTimeline(
  frames: readonly ReplayFrame[],
  mode: ReplayPacingMode = "smart",
  fps = 30
): DirectorPlan {
  if (frames.length === 0) {
    return { fps, totalVideoFrames: 0, durationSec: 0, segments: [] };
  }

  const segments: DirectorSegment[] = [];
  const msToFrames = (ms: number) => Math.max(1, Math.round((ms / 1000) * fps));

  let i = 0;
  while (i < frames.length) {
    const f = frames[i];

    // In smart / timelapse modes, collapse consecutive pure-rest turns into a smooth glide
    if ((mode === "smart" || mode === "timelapse") && f.beat === "rest") {
      let j = i;
      while (j < frames.length && frames[j].beat === "rest") j++;
      const runLen = j - i;
      if (runLen >= 4) {
        // Sample up to 6 evenly spaced keyframes across the rest burst so HP bar fills smoothly
        const samples = Math.min(6, Math.max(2, Math.ceil(runLen / 8)));
        for (let s = 0; s < samples; s++) {
          const idx = Math.min(j - 1, i + Math.round((s / (samples - 1)) * (runLen - 1)));
          segments.push({
            frameIndex: idx,
            videoFrames: mode === "smart" ? 2 : 1,
            caption: `Resting (${runLen} turns)…`,
            beat: "rest",
            collapsedCount: runLen,
          });
        }
        i = j;
        continue;
      }
    }

    let durMs: number;
    if (mode === "realtime") {
      const clampedDt = Math.max(85, Math.min(1200, f.dtMs || 160));
      durMs = f.beat === "milestone" ? Math.max(clampedDt, 700) : clampedDt;
    } else if (mode === "timelapse") {
      switch (f.beat) {
        case "milestone": durMs = 450; break;
        case "clutch": durMs = 280; break;
        case "combat": durMs = 90; break;
        case "action": durMs = 70; break;
        case "walk": durMs = 45; break;
        default: durMs = 35; break;
      }
    } else {
      // "smart" (default): readable, dramatic, spam-free gameplay flow
      switch (f.beat) {
        case "milestone": durMs = 950; break;
        case "clutch": durMs = 650; break;
        case "combat": durMs = 175; break;
        case "action": durMs = 140; break;
        case "walk": durMs = 95; break;
        default: durMs = 65; break;
      }
    }

    segments.push({
      frameIndex: i,
      videoFrames: msToFrames(durMs),
      caption: f.caption ?? null,
      beat: f.beat,
      collapsedCount: 1,
    });
    i++;
  }

  // Always hold the final segment cleanly (including when a replay ends on a collapsed rest burst)
  if (segments.length > 0) {
    const lastSeg = segments[segments.length - 1];
    lastSeg.videoFrames = Math.max(lastSeg.videoFrames, msToFrames(900));
  }

  let totalVideoFrames = 0;
  for (const seg of segments) totalVideoFrames += seg.videoFrames;
  return {
    fps,
    totalVideoFrames,
    durationSec: Number((totalVideoFrames / fps).toFixed(2)),
    segments,
  };
}
