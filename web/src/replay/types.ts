export type ReplayPacingMode = "smart" | "realtime" | "timelapse";

export type ReplayBeatKind =
  | "rest"
  | "walk"
  | "action"
  | "combat"
  | "clutch"
  | "milestone";

/**
 * Compact changed-cell tuple:
 * [cellIdx, fgTile, bgTile, ttyChar, color, mgFlags, visBits]
 * where visBits: bit 0 = seen, bit 1 = visible.
 */
export type ReplayCellTuple = [number, number, number, number, number, number, number];

/**
 * Compact monster telemetry tuple:
 * [id, x, y, hp, hpMax, tile, flags]
 */
export type ReplayMonsterTuple = [number, number, number, number, number, number, number];

export interface ReplayCalloutSnap {
  x: number;
  y: number;
  text: string;
  color: string;
}

export interface ReplayZapSnap {
  x: number;
  y: number;
  tileId: number;
  kind: "beam" | "explosion" | "shield" | "projectile";
  label: string;
  color: string;
}

export interface ReplayFrame {
  seq: number;
  dtMs: number;
  input?: string;
  turn: number;
  dlvl: string;
  levelEpoch: number;
  heroTitle: string;
  heroX: number;
  heroY: number;
  prevHeroX: number;
  prevHeroY: number;
  hp: number;
  hpMax: number;
  pw: number;
  pwMax: number;
  ac: number;
  gold: number;
  xpLvl: number;
  condMask: number;
  hunger: string;
  beat: ReplayBeatKind;
  caption?: string;
  /** Keyframe full non-empty cells (stored every N frames or on floor change). */
  keyframe?: boolean;
  cells: ReplayCellTuple[];
  monsters: ReplayMonsterTuple[];
  messages?: string[];
  callouts?: ReplayCalloutSnap[];
  zaps?: ReplayZapSnap[];
}

export interface ReplayFile {
  format: "nethack-web-replay";
  version: 1;
  engine: "NetHack-5.0.1";
  hero: string;
  createdAt: string;
  updatedAt: string;
  frames: ReplayFrame[];
}

export interface DirectorSegment {
  frameIndex: number;
  /** Number of output video frames allocated to this game turn. */
  videoFrames: number;
  /** Dramatic caption banner to show during this segment (if any). */
  caption: string | null;
  /** Beat kind after collapsing rest/spam runs. */
  beat: ReplayBeatKind;
  /** Optional collapsed count (e.g., "Resting 48 turns..."). */
  collapsedCount: number;
}

export interface DirectorPlan {
  fps: number;
  totalVideoFrames: number;
  durationSec: number;
  segments: DirectorSegment[];
}
