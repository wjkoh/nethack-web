import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import nodePath from "node:path";
import { BL_FIELD, LADDER_FLAG, MG_FLAGS, TERRAIN_TYP, WEB_OP, WEB_TILE_NONE } from "../src/engine/protocol.ts";
import { registerLocalePack } from "../src/i18n/index.ts";
import { koLocalePack } from "../src/i18n/locales/ko/index.ts";
registerLocalePack(koLocalePack);
import { buildDirectorTimeline, classifyReplayBeat } from "../src/replay/director.ts";
import { computeExportVideoSize } from "../src/replay/exporter.ts";
import { Mp4VideoMuxer, buildAvcC, splitAnnexBNalus } from "../src/replay/mp4Muxer.ts";
import { ReplayRecorder, createReplaySessionView, reconstructSessionViewAt } from "../src/replay/recorder.ts";
import type { ReplayFrame } from "../src/replay/types.ts";
import {
  MAP_COLS,
  MAP_ROWS,
  NetHackBrowserSession,
  syncHeroTelemFromStatusField,
  type MapCell,
} from "../src/engine/session.ts";
import {
  buildVisibleScreenSnapshot,
  findNearestSeenFeature,
  findReachableSeenFeature,
  isCellWalkable,
  resolveBlockedWalkMessage,
} from "../src/engine/pathfinding.ts";
import {
  computeFloorBarPosition,
  FLOOR_EAT_YN_AUTO,
  isHeroLevitating,
  shouldHideFloorBarForOverlay,
} from "../src/ui/contextBubble.ts";
import {
  buildVerbsForItem,
  findDuplicateItemSlots,
  parseInventoryItems,
  resolveSpriteIconTile,
} from "../src/ui/inventory.ts";
import {
  classifyMessageToWorldBubble,
  describeMovementRestriction,
  resolveBubbleCollisions,
} from "../src/ui/worldBubbles.ts";
import {
  classifyDoWhatOption,
  formatBubbleText,
  formatTileTargetBannerText,
  formatChargeBadge,
  formatItemStackLabel,
  formatLogLine,
  formatTileDisplayName,
  isEndgameDisclosurePrompt,
  parseItemDescription,
  parseVanquishedWindow,
  resolveEffectiveHudHP,
  resolveYnPreferredChoice,
  translateModernTutorialText,
  ynChoiceLabel,
} from "../src/ui/textParser.ts";
import {
  buildHoverPathPreview,
  classifyCellHazard,
  computeAnchoredZoomPan,
  computeRecenterArrow,
  isMaskedTrapCell,
  stepPanMomentum,
  traceLineOfFire,
} from "../src/ui/tacticalOverlays.ts";
import { checkMapClickHazard, getMonsterThreatProfile } from "../src/ui/threatGuide.ts";
import { parseTombstoneData } from "../src/ui/cinematicsDetect.ts";
import { resolveItemTileId } from "../src/ui/tileLookup.ts";
import { buildGetlinAssist, searchAllEntities } from "../src/ui/getlinAssist.ts";
import { deducePriceCandidates } from "../src/ui/priceId.ts";
import { buildHeroEquipmentSlots, inferObservedIntrinsics } from "../src/ui/heroSheet.ts";
import {
  classifyDungeonBranch,
  createEmptyAtlas,
  recordContainerStash,
  recordFloorStash,
  searchStashLedger,
  updateAtlasLevelFeatures,
} from "../src/ui/dungeonAtlas.ts";
import type { AtlasMeta } from "../src/render/webgl2.ts";

import { FLOOR_ID, WALL_ID, createFakeMonSession, createFakeSession, createSeededRoomGrid, makeGrid, fakeMeta, readAllAppSources } from "./helpers.ts";

test("Replay Director, MP4 Muxer, Tactical Overlays, Atlas & Threat Guide (107-174)", () => {
  const mainSrc = readAllAppSources();
  const { cells: seededCells } = createSeededRoomGrid();
  const fakeSession = createFakeSession(seededCells);
  const fakeMonSession = createFakeMonSession(seededCells);
  // 107. Replay Director classifies beats and collapses rest spam while holding milestones/clutch moments
  const makeReplayFrame = (overrides: Partial<ReplayFrame>): ReplayFrame => ({
    seq: 0,
    dtMs: 120,
    turn: 1,
    dlvl: "Dlvl:1",
    levelEpoch: 0,
    heroTitle: "Astrid the Stripling",
    heroX: 10,
    heroY: 10,
    prevHeroX: 10,
    prevHeroY: 10,
    hp: 100,
    hpMax: 100,
    pw: 10,
    pwMax: 10,
    ac: 4,
    gold: 0,
    xpLvl: 1,
    condMask: 0,
    hunger: "",
    beat: "walk",
    cells: [],
    monsters: [],
    ...overrides,
  });
  const f0 = makeReplayFrame({ seq: 0, turn: 100, dlvl: "Dlvl:14", hp: 100, hpMax: 100 });
  assert.equal(
    classifyReplayBeat(f0, { ...f0, seq: 1, turn: 101, dlvl: "Dlvl:15" }).beat,
    "milestone",
    "Floor transitions must classify as milestone beats",
  );
  assert.equal(
    classifyReplayBeat(f0, { ...f0, seq: 2, turn: 102, hp: 18, hpMax: 100 }).beat,
    "clutch",
    "HP drops below 28% must classify as clutch beats",
  );
  assert.equal(
    classifyReplayBeat(f0, {
      ...f0,
      seq: 3,
      turn: 103,
      messages: ["From the murky depths, a hand reaches up to bless the sword — Excalibur!"],
    }).beat,
    "milestone",
    "Artifact forging messages must classify as milestone beats",
  );
  assert.equal(
    classifyReplayBeat(f0, { ...f0, seq: 4, turn: 104 }).beat,
    "rest",
    "Stationary silent wait turns must classify as rest",
  );

  const spamRun: ReplayFrame[] = [
    makeReplayFrame({ seq: 0, turn: 1, beat: "milestone", caption: "Entered Dlvl:14" }),
    ...Array.from({ length: 40 }, (_, i) => makeReplayFrame({ seq: i + 1, turn: 2 + i, beat: "rest", hp: 40 + i })),
    makeReplayFrame({ seq: 41, turn: 42, beat: "combat", caption: "You kill the wraith!" }),
  ];
  const smartPlan = buildDirectorTimeline(spamRun, "smart", 30);
  assert.ok(
    smartPlan.segments.length <= 10,
    `Smart pacing must collapse 40 rest turns into a compact glide (got ${smartPlan.segments.length} segments)`,
  );
  assert.ok(smartPlan.segments[0].videoFrames >= 25, "Smart pacing must hold milestone frames for ~0.9s+ readability");
  const rtPlan = buildDirectorTimeline(
    [makeReplayFrame({ seq: 0, dtMs: 10, beat: "walk" }), makeReplayFrame({ seq: 1, dtMs: 9000, beat: "walk" })],
    "realtime",
    30,
  );
  assert.ok(rtPlan.segments[0].videoFrames >= 2, "Realtime mode clamps key-spam to readable minimum");
  assert.ok(rtPlan.segments[1].videoFrames <= 40, "Realtime mode trims long AFK pauses");

  // 108. ReplayRecorder captures compact cell diffs + periodic keyframes and reconstructs exact tiles
  const rec = new ReplayRecorder();
  rec.reset("Astrid");
  const fakeRecCells: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
    x: i % MAP_COLS,
    y: Math.floor(i / MAP_COLS),
    fgTile: WEB_TILE_NONE,
    bgTile: WEB_TILE_NONE,
    ttyChar: 32,
    color: 7,
    mgFlags: 0,
    seen: false,
    visible: false,
  }));
  const fakeRecStatus = new Map<number, string>([
    [BL_FIELD.TIME, "100"],
    [BL_FIELD.LEVELDESC, "Dlvl:14"],
    [BL_FIELD.AC, "-4"],
    [BL_FIELD.GOLD, "500"],
    [BL_FIELD.XP, "11"],
    [BL_FIELD.TITLE, "Astrid the Woman-at-arms"],
  ]);
  const fakeRecSession = {
    running: true,
    cells: fakeRecCells,
    monsters: new Map(),
    status: fakeRecStatus,
    heroX: 20,
    heroY: 10,
    levelEpoch: 0,
    condMask: 0,
    getHP: (): [number, number] => [90, 118],
    getPw: (): [number, number] => [16, 16],
  } as unknown as NetHackBrowserSession;

  fakeRecCells[10 * MAP_COLS + 20].bgTile = FLOOR_ID;
  fakeRecCells[10 * MAP_COLS + 20].seen = true;
  fakeRecCells[10 * MAP_COLS + 20].visible = true;
  assert.equal(rec.captureIfChanged(fakeRecSession, 1000), true);
  assert.equal(rec.frames[0].keyframe, true, "First recorded frame must be a keyframe");

  fakeRecStatus.set(BL_FIELD.TIME, "101");
  fakeRecSession.heroX = 21;
  fakeRecCells[10 * MAP_COLS + 21].bgTile = FLOOR_ID;
  fakeRecCells[10 * MAP_COLS + 21].seen = true;
  fakeRecCells[10 * MAP_COLS + 21].visible = true;
  assert.equal(rec.captureIfChanged(fakeRecSession, 1150), true);
  assert.equal(rec.frames[1].cells.length, 1, "Incremental frame must only store changed cells");

  const reconView = createReplaySessionView();
  reconstructSessionViewAt(rec.frames, 1, reconView, 2000);
  assert.equal(reconView.getCell(20, 10)?.bgTile, FLOOR_ID);
  assert.equal(reconView.getCell(21, 10)?.bgTile, FLOOR_ID);
  assert.equal(reconView.heroX, 21);

  // 109. Pure-TS ISO-BMFF Mp4VideoMuxer builds valid fast-start ftyp -> moov -> mdat container
  const fakeSps = new Uint8Array([0x67, 0x42, 0x00, 0x28, 0xab, 0x40]);
  const fakePps = new Uint8Array([0x68, 0xce, 0x3c, 0x80]);
  const fakeIdr = new Uint8Array([0x65, 0x88, 0x84, 0x21, 0xa0]);
  const annexBFrame = new Uint8Array([0, 0, 0, 1, ...fakeSps, 0, 0, 0, 1, ...fakePps, 0, 0, 0, 1, ...fakeIdr]);
  const nalus = splitAnnexBNalus(annexBFrame);
  assert.equal(nalus?.length, 3, "Annex-B splitter must extract SPS, PPS, and IDR NALUs");
  const avcC = buildAvcC(fakeSps, fakePps);
  assert.equal(avcC[0], 1, "avcC configurationVersion must be 1");

  const muxer = new Mp4VideoMuxer(640, 410, 90000);
  muxer.addSample(annexBFrame, 3000, true);
  muxer.addSample(new Uint8Array([0, 0, 0, 1, 0x41, 0x9a, 0x22]), 3000, false);
  const mp4Bytes = muxer.finalize();
  const mp4Ascii = Buffer.from(mp4Bytes).toString("latin1");
  assert.equal(mp4Ascii.slice(4, 8), "ftyp", "MP4 must begin with ftyp box");
  assert.ok(
    mp4Ascii.includes("moov") && mp4Ascii.includes("avc1") && mp4Ascii.includes("avcC"),
    "MP4 must include moov/avc1/avcC",
  );
  assert.ok(mp4Ascii.indexOf("moov") < mp4Ascii.indexOf("mdat"), "MP4 must use fast-start moov-before-mdat layout");

  // 110. Native AVCC stream samples of length 256..511 (prefix 00 00 01 XX) must NOT be misparsed as Annex-B
  const avccMuxer = new Mp4VideoMuxer(1280, 732, 90000);
  avccMuxer.setAvcDecoderConfig(avcC);
  const pFrameLen = 393; // 0x00000189 -> starts with 00 00 01!
  const avccPFrame = new Uint8Array(4 + pFrameLen);
  new DataView(avccPFrame.buffer).setUint32(0, pFrameLen, false);
  avccPFrame[4] = 0x41; // non-IDR slice
  avccMuxer.addSample(avccPFrame, 3000, false);
  const avccOut = avccMuxer.finalize();
  // Verify the exact 397-byte sample appears intact inside mdat
  const mdatIdx = Buffer.from(avccOut).indexOf("mdat");
  assert.ok(mdatIdx > 0);
  assert.equal(
    avccOut.byteLength - (mdatIdx + 4),
    avccPFrame.byteLength,
    "AVCC 393-byte sample must be preserved byte-for-byte",
  );

  // 111. Reloading an earlier .nhsav checkpoint prunes the discarded future branch so replays stay chronological
  fakeRecStatus.set(BL_FIELD.TIME, "105");
  fakeRecSession.heroX = 22;
  assert.equal(rec.captureIfChanged(fakeRecSession, 1300), true);
  assert.equal(rec.frames.length, 3);
  // Now simulate reloading checkpoint at Turn 101 -> Turn 101..105 branch is pruned cleanly
  fakeRecStatus.set(BL_FIELD.TIME, "101");
  fakeRecSession.heroX = 20;
  assert.equal(rec.captureIfChanged(fakeRecSession, 1400), true);
  assert.equal(rec.frames.length, 2, "Reloading an earlier checkpoint must prune future turns from the replay");
  assert.equal(rec.frames[1].turn, 101);
  assert.equal(rec.frames[1].keyframe, true, "First frame after checkpoint rewind must be a clean keyframe");

  // 112. Bug #76: resolveBlockedWalkMessage must not blame boulders on solid rock or overloaded diagonal squeezes
  {
    const stoneMeta = {
      tiles: [{ name: "dark part of a room" }, { name: "stone" }, { name: "boulder" }],
    } as any;
    const cells76: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
      x: i % MAP_COLS,
      y: Math.floor(i / MAP_COLS),
      fgTile: 1, // stone
      bgTile: 1,
      ttyChar: 32,
      color: 7,
      mgFlags: 0,
      seen: true,
      visible: true,
    }));
    const setFloor = (x: number, y: number, fg = 0) => {
      cells76[y * MAP_COLS + x].fgTile = fg;
      cells76[y * MAP_COLS + x].bgTile = 0;
    };
    setFloor(5, 5);
    setFloor(6, 6);
    // Clicking solid stone while overloaded must return null (no false boulder bubble)
    assert.equal(
      resolveBlockedWalkMessage(cells76, { x: 5, y: 5 }, { x: 4, y: 5 }, stoneMeta, {
        overloaded: true,
        strictOrSokoban: false,
      }),
      null,
      "Clicking solid stone while overloaded must not emit a boulder bubble",
    );
    // Clicking diagonal floor blocked by stone walls while overloaded must cite carrying weight, not boulders
    assert.equal(
      resolveBlockedWalkMessage(cells76, { x: 5, y: 5 }, { x: 6, y: 6 }, stoneMeta, {
        overloaded: true,
        strictOrSokoban: false,
      }),
      "Carrying too much to squeeze diagonally.",
      "Overloaded diagonal squeeze between walls must explain carrying weight instead of boulders",
    );
    // Clicking diagonal floor blocked by an actual boulder must still mention boulders
    setFloor(6, 5, 2); // boulder corner
    assert.equal(
      resolveBlockedWalkMessage(cells76, { x: 5, y: 5 }, { x: 6, y: 6 }, stoneMeta, {
        overloaded: true,
        strictOrSokoban: true,
      }),
      "Path blocked by boulders — push one to pass.",
      "Diagonal squeeze blocked by a real boulder must still mention boulders",
    );
  }

  // 113. Export video size caps 5K Retina canvases (e.g. 4988x2704) to H.264-safe even HD <= 1280x720
  const retina5k = computeExportVideoSize(4988, 2704);
  assert.ok(
    retina5k.width <= 1280 && retina5k.height <= 720,
    `5K Retina must cap to <= 1280x720 (got ${retina5k.width}x${retina5k.height})`,
  );
  assert.equal(retina5k.width % 2, 0, "Export width must be even for H.264 4:2:0");
  assert.equal(retina5k.height % 2, 0, "Export height must be even for H.264 4:2:0");
  assert.deepEqual(
    computeExportVideoSize(1280, 720),
    { width: 1280, height: 720 },
    "Standard 1280x720 stays untouched",
  );

  // 114. #floor-bar must never overlap #status-panel when shifted south past adjacent monsters (Bug #77)
  {
    const statusRect = { left: 12, top: 624, right: 452, bottom: 808 };
    const barW = 452;
    const barH = 90;
    const pos77 = computeFloorBarPosition({
      heroScreenX: 640,
      heroScreenY: 468,
      tilePx: 48,
      barWidth: barW,
      barHeight: barH,
      viewportWidth: 1280,
      viewportHeight: 820,
      bottomSafe: 92,
      heroX: 10,
      heroY: 10,
      monsters: [{ x: 10, y: 11 }],
      avoidRects: [statusRect],
    });
    const barLeft = pos77.left - barW / 2;
    const barRight = pos77.left + barW / 2;
    const barTop = pos77.top;
    const barBottom = pos77.top + barH;
    const overlapsStatus =
      barLeft < statusRect.right &&
      barRight > statusRect.left &&
      barTop < statusRect.bottom &&
      barBottom > statusRect.top;
    assert.equal(overlapsStatus, false, "South-shifted #floor-bar must nudge clear of #status-panel");
  }

  // 115. resolveBubbleCollisions must shift horizontally instead of overlapping when clamped at minTopY (Bug #78)
  {
    const topRes = resolveBubbleCollisions(
      [
        { id: 910, x: 640, y: 92, w: 240, h: 36, priority: 3, bornAt: 200 },
        { id: 911, x: 640, y: 92, w: 240, h: 36, priority: 2, bornAt: 100 },
      ],
      56,
      8,
      [],
      1280,
    );
    const a = topRes.get(910)!;
    const b = topRes.get(911)!;
    const overlapTop = a.x - 120 < b.x + 120 && a.x + 120 > b.x - 120 && a.y - 36 < b.y && a.y > b.y - 36;
    assert.equal(
      overlapTop,
      false,
      "Two bubbles hitting minTopY must separate horizontally or vertically without overlapping",
    );
  }

  // 116. Terrain "ice" tile must not emit a stacked point light (prevents blinding white halo blowout on Home 1 / Medusa) (Bug #79)
  {
    const iceAtlasPath = nodePath.resolve(process.cwd(), "web/public/assets/atlas.json");
    const atlas = JSON.parse(fs.readFileSync(iceAtlasPath, "utf8")) as {
      tiles: Array<{ id: number; sheet: string; name: string; light: unknown }>;
    };
    const iceTile = atlas.tiles.find((t) => t.sheet === "other" && t.name.toLowerCase() === "ice");
    assert.ok(iceTile, "atlas.json must contain the other/ice terrain tile");
    assert.equal(iceTile.light, null, "ice floor tile must not emit a point light that blows out large glaciers");
  }

  // 117. findReachableSeenFeature must return null when discovered stairs sit behind a sealed wall (Bug #80)
  {
    const meta80: { tiles: Array<{ name: string }> } = {
      tiles: [
        { name: "stone" },
        { name: "floor of a room" },
        { name: "main walls vertical" },
        { name: "staircase down" },
      ],
    };
    const cells80: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, idx) => ({
      x: idx % MAP_COLS,
      y: Math.floor(idx / MAP_COLS),
      seen: false,
      visible: false,
      bgTile: WEB_TILE_NONE,
      fgTile: WEB_TILE_NONE,
      ttyChar: 32,
      color: 7,
      mgFlags: 0,
    }));
    const set80 = (x: number, y: number, bgTile: number) => {
      cells80[y * MAP_COLS + x] = { ...cells80[y * MAP_COLS + x], seen: true, bgTile };
    };
    // Hero room (x=5..7, y=5), solid wall at x=8, unreachable stairs at x=9
    set80(5, 5, 1);
    set80(6, 5, 1);
    set80(7, 5, 1);
    set80(8, 5, 2);
    set80(9, 5, 3);
    assert.deepEqual(
      findNearestSeenFeature(cells80, { x: 5, y: 5 }, meta80 as never, "stairs_down"),
      { x: 9, y: 5 },
      "findNearestSeenFeature should still locate seen stairs even when walled off",
    );
    assert.equal(
      findReachableSeenFeature(cells80, { x: 5, y: 5 }, meta80 as never, "stairs_down"),
      null,
      "findReachableSeenFeature must hide Go to Stairs Down when no A* path exists",
    );
    // Open the wall -> stairs become reachable
    set80(8, 5, 1);
    assert.deepEqual(
      findReachableSeenFeature(cells80, { x: 5, y: 5 }, meta80 as never, "stairs_down"),
      { x: 9, y: 5 },
      "findReachableSeenFeature must expose Go to Stairs Down once an A* path exists",
    );
  }

  // 118. Seamless water/pool tiles must exist without stacked point lights or harsh zebra-stripe edges (Bug #81)
  {
    const wAtlasPath = nodePath.resolve(process.cwd(), "web/public/assets/atlas.json");
    const atlas = JSON.parse(fs.readFileSync(wAtlasPath, "utf8")) as {
      tiles: Array<{ id: number; sheet: string; name: string; light: unknown }>;
    };
    for (const tName of ["water", "pool"]) {
      const t = atlas.tiles.find((entry) => entry.sheet === "other" && entry.name.toLowerCase() === tName);
      assert.ok(t, `atlas.json must contain the other/${tName} terrain tile`);
      assert.equal(t.light, null, `${tName} tile must not emit a stacked point light on oceans`);
    }
  }

  // 119. Redesigned world bubbles use 13.5px typography + left-accent card and suppress routine monster chatter
  {
    const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    const wb = css.match(/\.world-bubble\s*\{[^}]*\}/)?.[0] ?? "";
    assert.ok(wb.includes("font-size: 13.5px"), "World bubbles must use enlarged 13.5px font for Retina readability");
    assert.ok(wb.includes("border-left: 3px solid"), "World bubbles must use sleek 3px left accent bar");
    assert.equal(
      classifyMessageToWorldBubble("The bugbear picks up an orcish dagger.", fakeMonSession, 1000, fakeMeta, null),
      null,
      "Routine monster ground pickups belong in the open Event Chronicle rather than floating world bubbles",
    );
    assert.equal(
      classifyMessageToWorldBubble("The hobgoblin misses!", fakeMonSession, 1000, fakeMeta, null),
      null,
      "Routine monster misses stay in the Event Chronicle & MISS! callouts rather than stacking world bubbles",
    );
    const killBub = classifyMessageToWorldBubble("You kill the hobgoblin!", fakeMonSession, 1000, fakeMeta, null);
    assert.ok(killBub && killBub.tone === "combat", "Hero kills must still render prominent combat world bubbles");
  }

  // 120. Bottom-left #status-panel removes noisy #quick-belt and unifies Food into .bar-group like HP & Pw
  {
    const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
    assert.ok(!html.includes('id="quick-belt"'), "Bottom-left #quick-belt slots must be removed to keep HUD compact");
    const hungerTag = html.match(/<div id="hunger-pill"[^>]*>/)?.[0] ?? "";
    assert.ok(hungerTag.includes("bar-group"), "Food gauge must use unified .bar-group layout matching HP and Pw");
    assert.ok(html.includes('class="bar-fill food"'), "Food bar fill must share .bar-fill segmented pixel bar styling");
  }

  // 121. Event Chronicle uses 13px font and WebGL2 floating combat callouts stagger vertically per tile
  {
    const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    const logRule = css.match(/#msg-log\s*\{[^}]*\}/)?.[0] ?? "";
    assert.ok(logRule.includes("font-size: 13px"), "Event Chronicle #msg-log must use 13px readable font");
    const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");
    assert.ok(glSrc.includes("tileStackCount"), "Floating combat callouts must stagger vertically per tile");
  }

  // 122. User-called / named items keep their label inside display name so pickup bubbles never drop "water" (Bug #82)
  {
    const parsedWater = parseItemDescription("2 blessed potions called water");
    assert.equal(parsedWater.qty, 2);
    assert.equal(parsedWater.buc, "blessed");
    assert.ok(
      parsedWater.name.toLowerCase().includes("water"),
      `Called label must stay in item name (got ${parsedWater.name})`,
    );
    const pickupLine = formatLogLine("p - 2 blessed potions called water.");
    assert.ok(pickupLine.toLowerCase().includes("water"), `Pickup line must preserve called label (got ${pickupLine})`);
  }

  // 123. Direction pad exposes clickable Down (>) and Up (<) vertical buttons for mouse-only digging/zapping (Bug #83)
  assert.ok(
    mainSrc.includes('"Down (>)"') && mainSrc.includes('"Up (<)"'),
    "showDirectionPad must expose clickable Down (>) and Up (<) vertical direction buttons",
  );

  // 124. Tombstone metadata keeps Dlvl · Gold · Year on a single crisp non-wrapping line (Bug #85)
  {
    const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    const metaRule = css.match(/\.tombstone-meta\s*\{[^}]*\}/)?.[0] ?? "";
    assert.ok(
      metaRule.includes("white-space: nowrap"),
      ".tombstone-meta must stay on one line without orphan year wrap",
    );
  }

  // 125. Levitating heroes hide unreachable floor item, bag, and stair actions in #floor-bar (Bug #86)
  {
    assert.equal(isHeroLevitating(0x00004000), true, "LEVITATION_MASK (0x4000) must report levitating");
    assert.equal(isHeroLevitating(0x00000002), false, "Blind-only condMask must not report levitating");
    assert.ok(
      mainSrc.includes("const levitating = isHeroLevitating(session.condMask);") &&
        mainSrc.includes("if (items.length > 0 && !levitating)"),
      "renderFloorContextBar must gate floor items, bags, and stair actions when levitating",
    );
  }

  // 126. Auto-Explore labels cleared floors with reachable stairs 'Floor Explored' and falls back to Stairs Up (Bug #87)
  {
    assert.ok(
      mainSrc.includes('hasReachableDown || hasReachableUp ? "Floor Explored" : "Dead End"') &&
        mainSrc.includes('"Go to Stairs Up"'),
      "Auto-Explore stop bar must check stairs_up fallback and label reachable-stair floors 'Floor Explored'",
    );
  }

  // 127. #floor-bar hides when modals are open and positions immediately on reveal (Bug #88)
  {
    assert.equal(
      shouldHideFloorBarForOverlay({
        directionPromptActive: false,
        tileTargetMode: false,
        contextMenuOpen: false,
        modalOpen: true,
      }),
      true,
      "#floor-bar must stay hidden while a modal dialog is open",
    );
    assert.equal(
      shouldHideFloorBarForOverlay({
        directionPromptActive: false,
        tileTargetMode: false,
        contextMenuOpen: false,
        modalOpen: false,
      }),
      false,
      "#floor-bar must remain visible when no overlay or modal is open",
    );
    assert.ok(
      mainSrc.includes('floorBarEl.classList.remove("hidden");\n  positionFloorBar();'),
      "renderFloorContextBar must call positionFloorBar() immediately after removing hidden class",
    );
  }

  // 128. Bugle Improvise? focuses No and Play the passtune? focuses Yes instead of Cancel (Bug #89)
  {
    assert.equal(resolveYnPreferredChoice("Improvise?", "q"), "n");
    assert.equal(resolveYnPreferredChoice("Play the passtune?", "q"), "y");
    assert.equal(resolveYnPreferredChoice("Are you sure you want to pray?", "n"), "n");
    assert.equal(resolveYnPreferredChoice("Drink from the fountain?", "n"), "y");
    assert.equal(
      resolveYnPreferredChoice("Do you want your possessions identified?", "y", { isDisclosure: true }),
      "q",
    );
  }

  // 129. #floor-bar Eat auto-confirms safe single non-corpse rations without auto-eating corpses (Bug #90)
  {
    assert.equal(FLOOR_EAT_YN_AUTO.match.test("There is a tripe ration here; eat it?"), true);
    assert.equal(FLOOR_EAT_YN_AUTO.match.test("There is a food ration here; eat it?"), true);
    assert.equal(FLOOR_EAT_YN_AUTO.match.test("There is a C-ration here; eat it?"), true);
    assert.equal(FLOOR_EAT_YN_AUTO.match.test("There is a cockatrice corpse here; eat it?"), false);
    assert.equal(FLOOR_EAT_YN_AUTO.match.test("There is a soldier corpse here; eat it?"), false);
    assert.equal(FLOOR_EAT_YN_AUTO.key, "y");
    assert.ok(mainSrc.includes("ynAuto: FLOOR_EAT_YN_AUTO"), "floor_eat action must attach FLOOR_EAT_YN_AUTO");
  }

  // 130. Stacked safe floor rations focus Eat (y) while corpses keep No (n) (Bug #92 follow-up to #90)
  {
    assert.equal(resolveYnPreferredChoice("There are 2 K-rations here; eat one?", "n"), "y");
    assert.equal(resolveYnPreferredChoice("There are 3 food rations here; eat one?", "n"), "y");
    assert.equal(resolveYnPreferredChoice("There is a C-ration here; eat it?", "n"), "y");
    assert.equal(resolveYnPreferredChoice("There is a soldier corpse here; eat it?", "n"), "n");
    assert.equal(resolveYnPreferredChoice("There is a cockatrice corpse here; eat it?", "n"), "n");
    assert.equal(resolveYnPreferredChoice("There are 2 tripe rations here; eat one?", "n"), "n");
  }

  // 131. Instant-drowning death normalizes HUD HP to 0/hpMax immediately on disclosure (Bug #93)
  {
    const [hpDrown, maxDrown] = resolveEffectiveHudHP(
      99,
      136,
      ["The giant eel bites!", "The giant eel drowns you..."],
      "Do you want your possessions identified?",
    );
    assert.equal(hpDrown, 0);
    assert.equal(maxDrown, 136);
    const [hpDrownNoPrompt] = resolveEffectiveHudHP(99, 136, ["The giant eel drowns you..."], null);
    assert.equal(hpDrownNoPrompt, 0);
    assert.ok(
      mainSrc.includes("if (isDisclosure) {\n        renderHud();"),
      "disclosure modal must refresh HUD HP immediately",
    );
  }

  // 132. Inline trailing prinv() echo ("You catch the dagger! s - a dagger.") strips slot prefix (Bug #94)
  {
    assert.equal(formatBubbleText("You catch the dagger! s - a dagger."), "You catch the dagger!");
    assert.equal(formatLogLine("You catch the dagger! s - a dagger."), "You catch the dagger!");
    assert.equal(
      formatBubbleText("You catch the dagger! f - a blessed +2 dagger."),
      "You catch the dagger! Blessed +2 Dagger",
    );
    assert.equal(
      formatLogLine("You catch the potion! k - a blessed potion of healing."),
      "You catch the potion! Blessed Potion of Healing",
    );
    assert.equal(formatBubbleText('You read: "a - Elbereth".'), 'You read: "a - Elbereth".');
  }

  // 133. Petrification death ("You have turned to stone." / "You are a statue.") keeps HUD HP at 0/hpMax (Bug #95)
  {
    const [hpStone, maxStone] = resolveEffectiveHudHP(
      99,
      136,
      ["Your limbs have turned to stone.", "You have turned to stone.", "You are a statue."],
      "Dungeon Messages",
    );
    assert.equal(hpStone, 0);
    assert.equal(maxStone, 136);
  }

  // 134. Wall tile tooltips strip raw NetHack C enum tokens (Tuwall/Tlwall/Vertical/etc.) (Bug #96)
  {
    assert.equal(formatTileDisplayName("main walls tuwall"), "Stone Wall");
    assert.equal(formatTileDisplayName("main walls tlwall"), "Stone Wall");
    assert.equal(formatTileDisplayName("main walls vertical"), "Stone Wall");
    assert.equal(formatTileDisplayName("main walls cross wall"), "Stone Wall");
    assert.equal(formatTileDisplayName("mines walls tlcorn"), "Mine Wall");
    assert.equal(formatTileDisplayName("gehennom walls trwall"), "Gehennom Wall");
    assert.equal(formatTileDisplayName("knox walls brcorn"), "Fortress Wall");
    assert.equal(formatTileDisplayName("sokoban walls horizontal"), "Sokoban Wall");
    assert.equal(formatTileDisplayName("floor of a room"), "Floor of a Room");
  }

  // 135. Floating combat callout dedupes rapid MISS! spam and separates SLAIN! from -N damage (Bug #97)
  {
    const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");
    assert.ok(glSrc.includes('prev.text === "MISS!"'), "webgl2 addCallout must dedupe rapid MISS! spam per tile");
    assert.ok(glSrc.includes("Math.min(tileStackCount.get(key) ?? 0, 2)"), "callout vertical stack must be capped");
    assert.ok(
      glSrc.includes('c.text === "SLAIN!" ? -fontPx * 0.65'),
      "SLAIN! must offset horizontally from damage callouts",
    );
  }

  // 136. Gold piece stacks omit redundant multiplication sign ("3,075 Gold Pieces", not "3075× Gold Pieces") (Bug #98)
  {
    assert.equal(formatItemStackLabel({ qty: 3075, name: "Gold Pieces" }), "3,075 Gold Pieces");
    assert.equal(formatItemStackLabel({ qty: 1, name: "Gold Piece" }), "Gold Piece");
    assert.equal(formatItemStackLabel({ qty: 4, name: "Scrolls of Blank Paper" }), "4× Scrolls of Blank Paper");
  }

  // 137. Towel/blindfold "put this on to..." action avoids duplicated "Put On this on to" phrasing (Bug #99)
  {
    const towelOpt = classifyDoWhatOption("put this on to blindfold yourself", "P", "Do what with the towel?");
    assert.equal(towelOpt.label, "Put On to blindfold yourself");
    const ringOpt = classifyDoWhatOption("put this ring on", "P", "Do what with the ring?");
    assert.equal(ringOpt.label, "Put On this ring");
  }

  // 138. Modern mode binds `/` alongside `Q` to open the Dungeon Actions command palette (while Classic preserves `/`)
  {
    const mainSrc = readAllAppSources();
    assert.ok(mainSrc.includes('if (low === "q" || key === "/")'), "Modern mode must open Actions palette on `/`");
  }

  // 139. Item-labeling GETLIN modals render recent Event Chronicle lines for naming context
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('box.className = "modal-recent-log"'),
      "Item-labeling GETLIN must show recent events box",
    );
    assert.ok(mainSrc.includes('t("recent_log.hdr", "Recent Events")'), "Recent events box must include clear header");
  }

  // 140. Post-death Replay Studio never strands the user on a dead canvas (backdrop click / Done / Escape return cleanly)
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes("replayBtn.onclick = () => showReplayModal(renderMorgueModal)"),
      "Morgue Replay button must pass returnTo callback",
    );
    assert.ok(
      mainSrc.includes("else if (!session.running) showStartModal()"),
      "Closing Replay Studio after death must fall back to Start Modal if no returnTo",
    );
    assert.ok(
      mainSrc.includes("if (ev.target === modalBackdropEl) closeReplay()"),
      "Clicking outside Replay Studio must invoke closeReplay cleanly",
    );
  }

  // 141. Floor item bar uses frosted card polish, clickable item chips, and caps inline preview to 2 items + more pill
  {
    const mainSrc = readAllAppSources();
    const cssSrc = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    assert.ok(mainSrc.includes("const maxPreview = 2;"), "Floor bar should cap inline preview chips to 2 items");
    assert.ok(mainSrc.includes("floor-chip clickable"), "Floor item chips should be clickable");
    assert.ok(mainSrc.includes("floor-more-pill"), "Overflow items should render as a compact +N more pill");
    assert.ok(cssSrc.includes("floorBarPopIn"), "Floor bar CSS should include subtle pop-in animation");
  }

  // 142. Post-death Morgue automatically harvests NetHack's identified possessions and container contents
  {
    const mainSrc = readAllAppSources();
    const sessionSrc = fs.readFileSync(nodePath.resolve("web/src/engine/session.ts"), "utf8");
    assert.ok(sessionSrc.includes("finalIdentifiedItems"), "Session must store identified post-death inventory items");
    assert.ok(sessionSrc.includes("finalIdentifiedContainers"), "Session must store identified container contents");
    assert.ok(
      mainSrc.includes("collectingIdentifiedMorgue = true;"),
      "Opening Full Morgue must auto-collect identified possessions",
    );
    assert.ok(
      mainSrc.includes("Identified Possessions ("),
      "Morgue must display identified possessions header when captured",
    );
  }

  // 143. Statue icons in Bag / Floor Bar / Menus / Morgue map per-monster statue tileIds (1515..2310) back to base monster sprite + stone tint
  {
    assert.deepEqual(resolveSpriteIconTile(1515 + 42, 1515), { tileId: 42, isStatue: true });
    assert.deepEqual(resolveSpriteIconTile(1515, 1515), { tileId: 0, isStatue: true });
    assert.deepEqual(resolveSpriteIconTile(1900, 1515), { tileId: 385, isStatue: true });
    assert.deepEqual(resolveSpriteIconTile(699, 1515), { tileId: 699, isStatue: false });
    assert.deepEqual(resolveSpriteIconTile(0xffff, 1515), { tileId: 0xffff, isStatue: false });
  }

  // 144. Human-readable charge badges replace cryptic NetHack x:y notation while keeping recharge info
  {
    assert.deepEqual(formatChargeBadge("0:5"), {
      label: "5 charges",
      title: "5 charges remaining · Never recharged (0:5)",
      empty: false,
    });
    assert.deepEqual(formatChargeBadge("0:1"), {
      label: "1 charge",
      title: "1 charge remaining · Never recharged (0:1)",
      empty: false,
    });
    assert.deepEqual(formatChargeBadge("0:0"), {
      label: "0 charges",
      title: "0 charges remaining · Never recharged (0:0)",
      empty: true,
    });
    assert.deepEqual(formatChargeBadge("1:3"), {
      label: "3 charges · Recharged 1×",
      title: "3 charges remaining · Recharged 1 time (1:3)",
      empty: false,
    });
    assert.deepEqual(formatChargeBadge("-1:0"), {
      label: "0 charges",
      title: "0 charges remaining · Recharge history unknown (-1:0)",
      empty: true,
    });
    assert.deepEqual(formatChargeBadge("Empty"), {
      label: "0 charges",
      title: "No charges remaining",
      empty: true,
    });
    const negWand = parseItemDescription("d - a wand of wishing (-1:0)");
    assert.equal(negWand.charges, "-1:0");
  }

  // 145. Duplicate-item persistent slot disambiguation, named tag pill extraction, and 1-click Rename verb
  {
    const namedBag = parseItemDescription("H - an uncursed sack named Main Loot");
    assert.equal(namedBag.name, "Sack");
    assert.equal(namedBag.customLabel, "Main Loot");
    assert.equal(namedBag.buc, "uncursed");

    const dupSet = findDuplicateItemSlots([
      { slot: "a", name: "Excalibur", customLabel: null },
      { slot: "f", name: "Glass Wand", customLabel: null },
      { slot: "k", name: "Glass Wand", customLabel: null },
      { slot: "H", name: "Sack", customLabel: "Main Loot" },
      { slot: "M", name: "Sack", customLabel: null },
    ]);
    assert.equal(dupSet.has("a"), false, "Unique item should not show duplicate slot pill");
    assert.equal(dupSet.has("f"), true, "First duplicate glass wand must show persistent slot f");
    assert.equal(dupSet.has("k"), true, "Second duplicate glass wand must show persistent slot k");
    assert.equal(dupSet.has("H"), false, "Custom-named sack is distinct from unnamed sack");
    assert.equal(dupSet.has("M"), false, "Unnamed sack is distinct once the other sack is named");

    const sackVerbs = buildVerbsForItem("Tools", "an uncursed sack", "H");
    assert.ok(
      sackVerbs.some((v) => v.label === "Rename" && v.keys === "CiH"),
      "Bag items must include 1-click Rename verb",
    );

    const renameOpt = classifyDoWhatOption("Name this specific sack", "c", "Do what with the sack?");
    assert.equal(renameOpt.label, "Rename");
    assert.equal(renameOpt.tier, "secondary");
  }

  // 146. Line-of-Fire ray tracer computes wall reflection and flags self-hit bounce danger
  {
    const grid = makeGrid();
    for (let x = 10; x <= 13; x++) {
      grid[5 * 80 + x].seen = true;
      grid[5 * 80 + x].fgTile = FLOOR_ID;
    }
    grid[5 * 80 + 14].seen = true;
    grid[5 * 80 + 14].fgTile = WALL_ID;
    const ray = traceLineOfFire(grid, 11, 5, 1, 0, fakeMeta, { maxRange: 6, allowBounce: true });
    assert.ok(ray, "Ray must trace east");
    assert.equal(ray!.bounced, true, "Ray must bounce off east wall at x=14");
    assert.equal(ray!.selfHitWarning, true, "Orthogonal wall bounce back through hero must flag selfHitWarning");
    const throwRay = traceLineOfFire(grid, 11, 5, 1, 0, fakeMeta, { maxRange: 6, allowBounce: false });
    assert.equal(throwRay!.bounced, false, "Thrown weapon ray must stop at wall without bouncing");
  }

  // 147. Hover A* path preview flags visible traps and closed doors along the route
  {
    const grid = makeGrid();
    for (let x = 10; x <= 13; x++) {
      grid[6 * 80 + x].seen = true;
      grid[6 * 80 + x].fgTile = FLOOR_ID;
    }
    const trapMeta = {
      ...fakeMeta,
      tiles: {
        ...fakeMeta.tiles,
        1410: { id: 1410, sheet: "other", name: "spiked pit", x: 0, y: 0 },
      },
    } as unknown as AtlasMeta;
    grid[6 * 80 + 12].fgTile = 1410;
    assert.equal(classifyCellHazard(grid[6 * 80 + 12], trapMeta), "trap");
    const preview = buildHoverPathPreview(grid, { x: 10, y: 6 }, { x: 12, y: 6 }, trapMeta);
    assert.equal(preview.length, 2);
    assert.equal(preview[1].hazard, "trap");
  }

  // 148. Non-spoiler Monster Threat Cards and Map-Click Hazard Guardrail
  {
    const eye = getMonsterThreatProfile("floating eye");
    assert.ok(eye && eye.severity === "lethal", "Floating eye must have lethal threat card");
    const cock = getMonsterThreatProfile("cockatrice");
    assert.ok(cock && /petrif/i.test(cock.headline), "Cockatrice must warn of petrification");
    const rust = getMonsterThreatProfile("rust monster");
    assert.ok(rust && rust.severity === "warn", "Rust monster must warn of iron corrosion");
    assert.equal(getMonsterThreatProfile("newt"), null, "Harmless early newt should not spam a threat card");

    const trapWarn = checkMapClickHazard("Spiked Pit", "trap", false);
    assert.ok(trapWarn && trapWarn.title.includes("Spiked Pit"), "Clicking visible trap must confirm");
    assert.equal(checkMapClickHazard("Spiked Pit", "trap", true), null, "Levitating hero safely floats over traps");
  }

  // 149. Legal Shop Price-ID Deduction Helper (Charisma + base price + discovery filtering)
  {
    const idScroll = deducePriceCandidates("Scroll labeled KIRJE", 20, { charisma: 12 });
    assert.ok(idScroll && idScroll.candidates.includes("Identify"), "20 Au scroll at Ch 12 must deduce Identify");
    const enchScroll = deducePriceCandidates("Scroll labeled VELOX NEB", 80, { charisma: 12 });
    assert.ok(
      enchScroll && enchScroll.candidates.includes("Enchant Armor") && enchScroll.candidates.includes("Remove Curse"),
      "80 Au scroll at Ch 12 must deduce Enchant Armor / Remove Curse",
    );
    const narrowed = deducePriceCandidates("Scroll labeled VELOX NEB", 80, {
      charisma: 12,
      discoveredNames: new Set(["scroll:remove curse"]),
    });
    assert.ok(
      narrowed &&
        !narrowed.candidates.includes("Remove Curse") &&
        !narrowed.candidates.includes("Blank Paper") &&
        narrowed.candidates.includes("Enchant Armor") &&
        narrowed.candidates.includes("Enchant Weapon"),
      "Discovered items and unlabeled Blank Paper must be filtered out while keeping legal surcharge matches (60 * 4/3 = 80)",
    );
    assert.equal(
      deducePriceCandidates("Scroll of Identify", 20, { charisma: 12 }),
      null,
      "Already formally identified items must not show Price ID pills",
    );
  }

  // 150. Hero Gear Paperdoll & Observed Intrinsics (strictly from equipped gear + messages)
  {
    const inv = parseInventoryItems([
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 0xffff,
        id: 0,
        accel: 0,
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "Weapons",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 800,
        id: 1,
        accel: "a".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "a blessed rustproof +2 Excalibur (weapon in right hand)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 0xffff,
        id: 0,
        accel: 0,
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "Armor",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 810,
        id: 2,
        accel: "b".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "an uncursed +0 shield of reflection (being worn)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 811,
        id: 3,
        accel: "c".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "an uncursed +2 gray dragon scale mail (being worn)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 812,
        id: 4,
        accel: "d".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "an uncursed +1 pair of speed boots (being worn)",
      },
    ]);
    const slots = buildHeroEquipmentSlots(inv);
    assert.equal(slots.find((s) => s.id === "weapon")?.item?.parsed.name, "Rustproof Excalibur");
    assert.equal(slots.find((s) => s.id === "weapon")?.item?.parsed.enchant, "+2");
    assert.equal(slots.find((s) => s.id === "shield")?.item?.parsed.name, "Shield of Reflection");
    assert.equal(slots.find((s) => s.id === "armor")?.item?.parsed.name, "Gray Dragon Scale Mail");
    assert.equal(slots.find((s) => s.id === "boots")?.item?.parsed.name, "Pair of Speed Boots");
    assert.equal(slots.find((s) => s.id === "gloves")?.item, null);

    // BL_MASK_LEV = 0x4000 (not 0x2000 which is BL_MASK_INLAVA)
    const inLavaIntr = inferObservedIntrinsics(inv, 0x2000, []);
    assert.ok(!inLavaIntr.some((i) => i.label === "Levitation"), "BL_MASK_INLAVA must not report Levitation");
    const intr = inferObservedIntrinsics(inv, 0x4000, ["You feel warm."]);
    const labels = intr.map((i) => i.label);
    assert.ok(
      labels.includes("Reflection") &&
        labels.includes("Magic Res") &&
        labels.includes("Very Fast") &&
        labels.includes("Levitation") &&
        labels.includes("Fire Res") &&
        labels.includes("Drain Res"),
    );
  }

  // 151. Interactive Dungeon Branch Atlas & Cross-Floor Stash Ledger
  {
    const atlas = createEmptyAtlas("Astrid");
    assert.equal(classifyDungeonBranch("Dlvl:16"), "Main Dungeon");
    assert.equal(classifyDungeonBranch("Mines' End"), "Gnomish Mines");
    assert.equal(classifyDungeonBranch("Home 1"), "Quest");
    assert.equal(classifyDungeonBranch("Dlvl:25", "castle"), "Castle & Fort");

    updateAtlasLevelFeatures(atlas, "Dlvl:6", ["Altar", "Fountain"], 1200);
    recordContainerStash(atlas, "Dlvl:6", "Contents of the chest", ["2× Scrolls of Charging", "7× Candles"], 1205, {
      x: 20,
      y: 8,
    });
    recordFloorStash(atlas, "Dlvl:25", 34, 11, ["Wand of Wishing"], 28900);

    const hits = searchStashLedger(atlas, "charging", "Dlvl:25");
    assert.equal(hits.length, 1);
    assert.equal(hits[0].dlvl, "Dlvl:6");
    assert.equal(hits[0].spotTitle, "Contents of the chest");

    recordFloorStash(atlas, "Dlvl:25", 34, 11, [], 28905);
    assert.equal(searchStashLedger(atlas, "wishing", "Dlvl:25").length, 0);
  }

  // 152. Pressing F (Auto-Explore) on a fully explored floor still surfaces Go to Stairs Down & Search Walls even while standing on items
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      !mainSrc.includes("if (deadEndSearchPos && featureButtons.length === 0 && items.length === 0)"),
      "deadEndSearchPos floor-explored actions must not be suppressed when standing on floor items",
    );
    assert.ok(
      mainSrc.includes("if (deadEndSearchPos) {"),
      "deadEndSearchPos must surface Go to Stairs Down / Search Walls regardless of floor loot",
    );
  }

  // 153. Full Morgue auto-harvests Vanquished Creatures, Final Intrinsics, Conducts, and Genocides into 3 tabs
  {
    const parsedVanq = parseVanquishedWindow([
      "Vanquished creatures:",
      "",
      "  Lord Surtur",
      "  2 blue dragons",
      "  14 soldiers",
      "  a floating eye",
      "",
      "18 creatures vanquished.",
    ]);
    assert.equal(parsedVanq.total, 18);
    assert.equal(parsedVanq.entries.length, 4);
    assert.deepEqual(parsedVanq.entries[0], { name: "Lord Surtur", count: 1, raw: "Lord Surtur" });
    assert.deepEqual(parsedVanq.entries[1], { name: "Blue Dragons", count: 2, raw: "2 blue dragons" });
    assert.deepEqual(parsedVanq.entries[2], { name: "Soldiers", count: 14, raw: "14 soldiers" });
    assert.deepEqual(parsedVanq.entries[3], { name: "Floating Eye", count: 1, raw: "a floating eye" });

    const mainSrc = readAllAppSources();
    assert.ok(mainSrc.includes('mkTab("vanquished"'), "Morgue must include Vanquished tab");
    assert.ok(mainSrc.includes('mkTab("intrinsics"'), "Morgue must include Intrinsics & Conducts tab");
    assert.ok(mainSrc.includes('q.includes("vanquished")'), "Auto-morgue collector must harvest creatures vanquished");
    assert.equal(isEndgameDisclosurePrompt("Do you want an account of creatures vanquished?"), true);
    assert.equal(isEndgameDisclosurePrompt("Do you want a list of species genocided?"), true);
  }

  // 154. Suppress NPC-vs-NPC projectile bubble spam and coalesce reflected rays cleanly (Sprint 25 QA)
  {
    assert.equal(
      classifyMessageToWorldBubble("The knife misses the owlbear.", fakeSession, 1000, fakeMeta, null),
      null,
      "NPC-vs-NPC projectile misses belong in Event Chronicle, not overlapping world bubbles",
    );
    assert.equal(
      classifyMessageToWorldBubble("The knife hits the soldier.", fakeSession, 1000, fakeMeta, null),
      null,
      "NPC-vs-NPC projectile hits belong in Event Chronicle + damage callouts, not world bubbles",
    );
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('prev.text = isReflectedHit ? "Reflected off your shield!" : bubble.text;'),
      "Reflected rays must replace preceding 'hits you!' text cleanly",
    );
  }

  // 155. Clean WASM worker shutdown on pagehide/beforeunload prevents tab reload hangs + `-` fingertip hotkey works in Modern mode
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('window.addEventListener("pagehide", () => session.stop())'),
      "pagehide must terminate blocked WASM worker cleanly",
    );
    assert.ok(
      !mainSrc.includes('window.addEventListener("beforeunload", () => session.stop())'),
      "beforeunload must NOT kill the worker before the user confirms leaving",
    );
    assert.ok(
      mainSrc.includes('(controlMode === "classic" || key === "-")'),
      "'-' fingertip/bare-hands shortcut must work in Modern SELECT_MENU",
    );
  }

  // 156. Hero Gear Paperdoll recognizes left/right rings regardless of "hand" vs "finger" suffix (Sprint 33 QA)
  {
    const inv = parseInventoryItems([
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 0xffff,
        id: 0,
        accel: 0,
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "Rings",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 850,
        id: 1,
        accel: "o".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "an uncursed +1 ring of gain strength (on left ring-finger)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 2,
        tileId: 851,
        id: 2,
        accel: "O".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 0,
        itemFlags: 0,
        text: "an uncursed ring of levitation (on right)",
      },
    ]);
    const slots = buildHeroEquipmentSlots(inv);
    assert.equal(slots.find((s) => s.id === "ring_left")?.item?.parsed.name, "Ring of Gain Strength");
    assert.equal(slots.find((s) => s.id === "ring_right")?.item?.parsed.name, "Ring of Levitation");
  }

  // 157. Suppress off-screen NPC-vs-NPC shove & teleport-block bubbles while preserving hero teleport-block alerts (Sprint 34 QA)
  {
    const fakeSession = {
      heroX: 16,
      heroY: 9,
      levelEpoch: 25,
      cells: [],
      getCell: () => undefined,
    } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
    assert.equal(
      classifyMessageToWorldBubble("The displacer beast moves the black unicorn out of its way!", fakeSession, 1000),
      null,
    );
    assert.equal(
      classifyMessageToWorldBubble(
        "A mysterious force prevents the black unicorn from teleporting!",
        fakeSession,
        1000,
      ),
      null,
    );
    const heroTp = classifyMessageToWorldBubble("A mysterious force prevents you from teleporting!", fakeSession, 1000);
    assert.ok(
      heroTp && heroTp.text.includes("prevents you from teleporting"),
      "Hero teleport-block alert must stay visible",
    );
  }

  // 158. Duplicate bubble suppression & levitation read-only floor-bar preview wired in main.ts (Sprint 34 QA)
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes("const dupIdx = worldBubbles.findIndex("),
      "Identical floating bubbles must refresh in-place instead of stacking",
    );
    assert.ok(
      mainSrc.includes('formatDisplayTerrain("Floating Above")'),
      "Levitating over floor items must show read-only Floating Above preview",
    );
  }

  // 159. Floor-bar hidden when engulfed & shows honest 12+ count when floor telemetry hits 12-item cap (Sprint 37 QA)
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes("function isHeroEngulfed(") && mainSrc.includes('startsWith("swallow ")'),
      "Floor bar must hide while hero is engulfed",
    );
    assert.ok(
      mainSrc.includes("const floorListCapped = session.floorItems.length >= 12;"),
      "Floor bar must detect 12-item telemetry cap",
    );
    const htmlSrc = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
    assert.ok(
      htmlSrc.includes('rel="icon"'),
      "index.html must include inline favicon to avoid /favicon.ico 404 console errors",
    );
    assert.ok(
      mainSrc.includes(
        "const standaloneModal = modalVisible && (!session.currentReq || session.currentReq.reqType === WEB_REQ.POSKEY);",
      ),
      "Escape inside focused standalone modal inputs (e.g. Dungeon Atlas Stash Search) must dismiss the modal",
    );
  }

  // 160. Floating world bubbles clear top-right #minimap-panel and suppress routine NPC weapon-swing chatter (Sprint 40 QA)
  {
    const minimapRect = { left: 1008, top: 12, right: 1268, bottom: 132 };
    const resolved = resolveBubbleCollisions(
      [{ id: 1, x: 1120, y: 90, w: 220, h: 36, priority: 2, bornAt: 1000 }],
      56,
      8,
      [minimapRect],
      1280,
    );
    const p = resolved.get(1)!;
    const clearOfMinimap = p.x + 110 <= minimapRect.left || p.y - 36 >= minimapRect.bottom;
    assert.ok(clearOfMinimap, `Bubble at (${p.x}, ${p.y}) must stay clear of top-right minimap`);

    const fakeSession = {
      heroX: 16,
      heroY: 9,
      levelEpoch: 25,
      cells: [],
      getCell: () => undefined,
    } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
    assert.equal(classifyMessageToWorldBubble("The sergeant swings her mace.", fakeSession, 1000), null);
    assert.equal(classifyMessageToWorldBubble("The soldier thrusts her short sword.", fakeSession, 1000), null);
  }

  // 161. Masked trap indicator detects known traps occluded by dropped floor items (Sprint 41 QA)
  {
    const meta = {
      tiles: {
        100: { id: 100, x: 0, y: 0, sheet: "objects", name: "spear", light: null },
        200: { id: 200, x: 0, y: 0, sheet: "other", name: "trap door", light: null },
        201: { id: 201, x: 0, y: 0, sheet: "other", name: "floor of a room", light: null },
      },
    } as unknown as Parameters<typeof isMaskedTrapCell>[1];
    assert.equal(
      isMaskedTrapCell(
        { x: 5, y: 5, seen: true, visible: true, fgTile: 100, bgTile: 200, ttyChar: 41, color: 7, mgFlags: 0 },
        meta,
      ),
      true,
    );
    assert.equal(
      isMaskedTrapCell(
        { x: 5, y: 5, seen: true, visible: true, fgTile: 200, bgTile: 200, ttyChar: 94, color: 7, mgFlags: 0 },
        meta,
      ),
      false,
    );
    assert.equal(
      isMaskedTrapCell(
        { x: 5, y: 5, seen: true, visible: true, fgTile: 100, bgTile: 201, ttyChar: 41, color: 7, mgFlags: 0 },
        meta,
      ),
      false,
    );
  }

  // 162. Hallucinated trap prompts mentioning "chest" keep "No" instead of "Next Container" (Sprint 44 QA)
  {
    assert.equal(ynChoiceLabel("n", "Really float onto that trapped chest?"), "No");
    assert.equal(ynChoiceLabel("y", "Really float onto that trapped chest?"), "Yes");
    assert.equal(ynChoiceLabel("n", "What do you want to do with the chest?"), "Next Container");
  }

  // 163. Corner-clamped world bubbles never overlap each other + NPC potion/weld chatter suppressed + no double-plus overflow (Sprint 45 QA)
  {
    const minimapRect = { left: 1008, top: 12, right: 1268, bottom: 132 };
    const resolved = resolveBubbleCollisions(
      [
        { id: 1, x: 1040, y: 80, w: 260, h: 42, priority: 3, bornAt: 2000 },
        { id: 2, x: 1040, y: 82, w: 260, h: 42, priority: 2, bornAt: 1900 },
      ],
      56,
      8,
      [minimapRect],
      1280,
    );
    const a = resolved.get(1)!;
    const b = resolved.get(2)!;
    const overlapX = Math.min(a.x + 130, b.x + 130) - Math.max(a.x - 130, b.x - 130);
    const overlapY = Math.min(a.y, b.y) - Math.max(a.y - 42, b.y - 42);
    assert.ok(
      !(overlapX > 0 && overlapY > 0),
      `Two top-right bubbles must never overlap: a=(${a.x},${a.y}) b=(${b.x},${b.y})`,
    );

    const fakeSession = {
      heroX: 16,
      heroY: 9,
      levelEpoch: 25,
      cells: [],
      getCell: () => undefined,
    } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
    assert.equal(
      classifyMessageToWorldBubble("The mace welds itself to the sergeant's hand!", fakeSession, 1000),
      null,
    );
    assert.equal(
      classifyMessageToWorldBubble("The umber hulk hurls a potion called sleeping!", fakeSession, 1000),
      null,
    );

    const mainSrc = readAllAppSources();
    assert.ok(
      !mainSrc.includes("`+${items.length - maxPreview}+ more`"),
      "Floor bar overflow must not display double-plus '+10+ more'",
    );
  }

  // 164. Parenthetical titleCase capitalization + Modern search hint + multi-select slot toggle (Sprint 47 QA)
  {
    const parsedScare = parseItemDescription("a scroll called scare monster");
    assert.equal(parsedScare.name, "Scroll (Scare Monster)", "Parenthetical item labels must capitalize after '('");

    const searchHint = translateModernTutorialText(
      "You already found a monster. Use 'm' prefix to force another search.",
    );
    assert.ok(
      !searchHint.includes("'m' prefix"),
      `Modern search hint should avoid TTY 'm' prefix jargon: ${searchHint}`,
    );

    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('button[data-menu-id="${match.id}"]'),
      "Multi-select SELECT_MENU must toggle the checkbox button on slot-letter key press",
    );
  }

  // 165. GETLIN Enter submits tune modal instead of clicking piano-key or leaking ^M + Modern rest hint (Sprint 49 QA)
  {
    const restHint = translateModernTutorialText(
      "Are you waiting to get hit? Use 'm' prefix to force a no-op (to rest).",
    );
    assert.ok(!restHint.includes("'m' prefix"), `Modern rest hint should avoid TTY 'm' prefix jargon: ${restHint}`);

    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('!focused.classList.contains("piano-key")'),
      "GETLIN Enter must never click a piano-key instead of submitting the typed musical tune",
    );
    assert.ok(
      mainSrc.includes("if (req.reqType === WEB_REQ.GETLIN)"),
      "Window keydown handler must intercept GETLIN Enter/Escape instead of leaking ^M to POSKEY",
    );
  }

  // 166. Levitating heroes retain the Stairs Up / Ascend floor action bar while still suppressing floor pickups (Sprint 50 QA)
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes("Levitating heroes can still float up stairs/ladders"),
      "Floor bar must keep Stairs Up / Ascend available while levitating",
    );
  }

  // 167. NPC boulder-hit bubble suppression + final HUD-panel safety pass in resolveBubbleCollisions (Sprint 51 QA)
  {
    const fakeSession = {
      heroX: 16,
      heroY: 9,
      levelEpoch: 3,
      cells: [],
      getCell: () => undefined,
    } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
    assert.equal(classifyMessageToWorldBubble("The boulder hits the hill giant.", fakeSession, 1000), null);

    const msgPanel = { left: 12, top: 60, right: 400, bottom: 290 };
    const resolved = resolveBubbleCollisions(
      [
        { id: 1, x: 520, y: 240, w: 300, h: 42, priority: 3, bornAt: 2000 },
        { id: 2, x: 520, y: 245, w: 300, h: 42, priority: 2, bornAt: 1900 },
      ],
      56,
      8,
      [msgPanel],
      1280,
    );
    for (const pos of resolved.values()) {
      const l = pos.x - 150;
      const t = pos.y - 42;
      const overlapsLog =
        l < msgPanel.right && pos.x + 150 > msgPanel.left && t < msgPanel.bottom && pos.y > msgPanel.top;
      assert.equal(overlapsLog, false, `Resolved bubble (${l},${t}) must never overlap Event Chronicle`);
    }
  }

  // 168. Live HUD sync from STATUS_FIELD during multi-turn travel + getpos() Enter confirmation and banner routing (Sprint 52 QA)
  {
    const telem = {
      op: WEB_OP.HERO_TELEM,
      ux: 10,
      uy: 5,
      uhs: 1,
      cap: 0,
      hp: 45,
      hpmax: 148,
      pw: 36,
      pwmax: 36,
      ac: -8,
      ulevel: 14,
      uhunger: 500,
      terrainTyp: 25,
      terrainFlags: 0,
      gold: 1200,
      moves: 38529,
    };
    syncHeroTelemFromStatusField(telem, BL_FIELD.HP, "32");
    syncHeroTelemFromStatusField(telem, BL_FIELD.TIME, "T:38551");
    syncHeroTelemFromStatusField(telem, BL_FIELD.HUNGER, "Hungry");
    syncHeroTelemFromStatusField(telem, BL_FIELD.CAP, "Burdened");
    syncHeroTelemFromStatusField(telem, BL_FIELD.AC, "AC:-10");
    assert.equal(telem.hp, 32);
    assert.equal(telem.moves, 38551);
    assert.equal(telem.uhs, 2);
    assert.ok(telem.uhunger < 150, "Hunger bar should visibly drop when transitioning to Hungry");
    assert.equal(telem.cap, 1);
    assert.equal(telem.ac, -10);

    assert.equal(formatTileTargetBannerText("staircase up"), "Target: staircase up — Enter to confirm");
    assert.equal(
      formatTileTargetBannerText("Where do you want to travel to?"),
      "Click any tile (or press < / > then Enter) to travel",
    );
    assert.equal(
      formatTileTargetBannerText("Move cursor to teleport destination:"),
      "Click tile for teleport destination",
    );

    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes("NetHack getpos() confirms the highlighted cursor tile with '.', not '\\r'"),
      "Enter must confirm getpos() tile targeting with '.'",
    );
    assert.ok(
      mainSrc.includes(
        "if (req.reqType === WEB_REQ.POSKEY && req.arg0 === 1) {\n    hideModal();\n    clearActionQueue();\n    clearAllWorldBubbles();",
      ),
      "Entering or stepping in getpos() tileTargetMode must clear transient cursor-description bubbles from over the hero",
    );
  }

  // 169. A* auto-travel avoids level teleporters, magic portals, and anti-magic fields unless explicitly targeted + Atlas Go to Portal (Sprint 53/54 QA)
  {
    const hazardMeta = {
      tileW: 24,
      tileH: 24,
      tiles: {
        1300: { name: "floor of a room", sheet: "other" },
        1301: { name: "level teleporter", sheet: "other" },
        1302: { name: "magic portal", sheet: "other" },
        1303: { name: "anti-magic field", sheet: "other" },
      },
    } as unknown as Parameters<typeof isCellWalkable>[1];
    const makeCell = (x: number, y: number, fgTile: number): MapCell => ({
      x,
      y,
      fgTile,
      bgTile: WEB_TILE_NONE,
      ttyChar: 46,
      color: 7,
      mgFlags: 0,
      seen: true,
      visible: true,
    });
    assert.equal(
      isCellWalkable(makeCell(5, 5, 1301), hazardMeta, false),
      false,
      "Must avoid level teleporter on transit",
    );
    assert.equal(
      isCellWalkable(makeCell(5, 5, 1301), hazardMeta, true),
      true,
      "Must allow level teleporter when explicitly targeted",
    );
    assert.equal(isCellWalkable(makeCell(6, 5, 1302), hazardMeta, false), false, "Must avoid magic portal on transit");
    assert.equal(
      isCellWalkable(makeCell(6, 5, 1302), hazardMeta, true),
      true,
      "Must allow magic portal when explicitly targeted via Atlas Go to Portal",
    );
    assert.equal(
      isCellWalkable(makeCell(7, 5, 1303), hazardMeta, false),
      false,
      "Must avoid anti-magic field on transit",
    );

    const grid: MapCell[] = [];
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        grid.push(makeCell(x, y, x === 12 && y === 8 ? 1302 : 1300));
      }
    }
    const portal = findNearestSeenFeature(grid, { x: 10, y: 8 }, hazardMeta, "magic_portal");
    assert.deepEqual(portal, { x: 12, y: 8 }, "findNearestSeenFeature must locate Magic Portal");
  }

  // 170. Read-only visible screen snapshot omits unseen tiles and disguised/unrevealed monsters
  {
    const snapMeta = {
      tileW: 24,
      tileH: 24,
      tiles: {
        100: { name: "zombie", sheet: "monster" },
        1300: { name: "floor of a room", sheet: "other" },
        1305: { name: "staircase down", sheet: "other" },
        1306: { name: "boulder", sheet: "other" },
      },
    } as unknown as Parameters<typeof buildVisibleScreenSnapshot>[5];
    const grid: MapCell[] = [];
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        grid.push({
          x,
          y,
          fgTile: x === 5 && y === 5 ? 100 : x === 6 && y === 5 ? 1305 : x === 7 && y === 5 ? 1306 : 1300,
          bgTile: 1300,
          ttyChar: 46,
          color: 7,
          mgFlags: 0,
          seen: x >= 5 && x <= 7 && y === 5,
          visible: x >= 5 && x <= 7 && y === 5,
        });
      }
    }
    const snap = buildVisibleScreenSnapshot(
      grid,
      [
        { x: 5, y: 5, name: "zombie", flags: 0, hp: 10, hpmax: 10 },
        { x: 7, y: 5, name: "large mimic", flags: 0, hp: 30, hpmax: 30 }, // disguised as boulder -> must be omitted!
        { x: 20, y: 10, name: "orcus", flags: 0, hp: 120, hpmax: 120 }, // unseen -> must be omitted!
      ],
      4,
      5,
      1,
      snapMeta,
    );
    assert.equal(snap.seenCells.length, 3, "Only seen cells must appear in visible snapshot");
    assert.equal(snap.seenCells.find((c) => c.x === 6)?.stairsDown, true);
    assert.equal(snap.monsters.length, 1, "Unseen and disguised monsters must be omitted");
    assert.equal(snap.monsters[0].name, "zombie");

    // Also verify stairs directly beneath hero's feet are preserved via heroTerrain
    grid[5 * MAP_COLS + 5].fgTile = 100; // hero/monster sprite covering stairs
    grid[5 * MAP_COLS + 5].bgTile = 1300;
    const heroOnStairsSnap = buildVisibleScreenSnapshot(grid, [], 5, 5, 1, snapMeta, {
      typ: TERRAIN_TYP.STAIRS,
      flags: LADDER_FLAG.DOWN,
    });
    assert.equal(
      heroOnStairsSnap.seenCells.find((c) => c.x === 5 && c.y === 5)?.stairsDown,
      true,
      "Stairs directly beneath hero must remain visible in snapshot",
    );
  }

  // 171. Direction & tile-targeting banner (#dir-pad / .dir-banner) layers above Event Chronicle so prompts never clip (Sprint 59 QA)
  {
    const cssSrc = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    const dirPadMatch = cssSrc.match(/#dir-pad\s*\{[^}]*z-index:\s*(\d+)/);
    const msgPanelMatch = cssSrc.match(/#msg-panel\s*\{[^}]*z-index:\s*(\d+)/);
    assert.ok(dirPadMatch, "#dir-pad must declare z-index");
    const dirZ = Number(dirPadMatch[1]);
    const msgZ = msgPanelMatch ? Number(msgPanelMatch[1]) : 20;
    assert.ok(
      dirZ > msgZ,
      `#dir-pad z-index (${dirZ}) must layer above #msg-panel (${msgZ}) so direction prompts never tuck behind Event Chronicle`,
    );
  }

  // 172. Tearing through a spider web clears "Stuck in a spider web" restriction immediately, and Atlas Walk There reports unreachable tiles (Sprint 61 QA)
  {
    const tornWebSession = {
      condMask: 0,
      heroX: 10,
      heroY: 10,
      heroTelem: { cap: 0 },
      messages: ["You stumble into a spider web!", "You tear through a web!"],
      getCell: () => ({ fgTile: 0xffff, bgTile: 0xffff }),
    } as unknown as Parameters<typeof describeMovementRestriction>[0];
    assert.equal(
      describeMovementRestriction(tornWebSession, null, false),
      null,
      '"You tear through a web!" must clear the stuck-in-web trap banner immediately',
    );

    const stuckWebSession = {
      ...tornWebSession,
      messages: ["You stumble into a spider web!"],
    } as unknown as Parameters<typeof describeMovementRestriction>[0];
    assert.ok(
      /spider web/i.test(describeMovementRestriction(stuckWebSession, null, false) || ""),
      '"You stumble into a spider web!" alone must still show the web trap banner',
    );

    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('act.id === "atlas_walk_stash" || act.id === "mini_walk"'),
      "Atlas Walk There must surface a feedback bubble when the target stash tile is unreachable",
    );
  }

  // 173. WebGL2 overlay hit-flashes and search pulses guard against rAF timestamp skew so ctx.arc never throws negative-radius IndexSizeError (Sprint 63 QA)
  {
    const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");
    assert.ok(glSrc.includes("if (nowMs < hf.bornAt) continue;"), "hitFlashes must skip frames before bornAt");
    assert.ok(glSrc.includes("if (nowMs < sp.bornAt) continue;"), "searchPulses must skip frames before bornAt");
    assert.ok(
      glSrc.includes("const rad = Math.max(1, tilePx * (0.35 + age * 1.85));"),
      "searchPulses must clamp arc radius to >= 1",
    );
  }

  // 174. Hero levitating over molten lava or water preserves true liquid terrain beneath hero sprite and visible snapshot (Sprint 67 QA)
  {
    const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");
    assert.ok(
      glSrc.includes("heroTerrainTyp === TERRAIN_TYP.LAVAPOOL"),
      "WebGL2 Pass A must force lavaTileId under hero over LAVAPOOL",
    );
    assert.ok(
      glSrc.includes("heroTerrainTyp === TERRAIN_TYP.WATER"),
      "WebGL2 Pass A must force waterTileId under hero over WATER",
    );

    const snapMeta = {
      tileW: 24,
      tileH: 24,
      tiles: {
        699: { name: "valkyrie", sheet: "monster" },
        1300: { name: "floor of a room", sheet: "other" },
      },
    } as unknown as Parameters<typeof buildVisibleScreenSnapshot>[5];
    const grid: MapCell[] = [];
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        grid.push({
          x,
          y,
          fgTile: x === 10 && y === 10 ? 699 : 1300,
          bgTile: 1300,
          ttyChar: 64,
          color: 7,
          mgFlags: x === 10 && y === 10 ? MG_FLAGS.HERO : 0,
          seen: x === 10 && y === 10,
          visible: x === 10 && y === 10,
        });
      }
    }
    const lavaSnap = buildVisibleScreenSnapshot(grid, [], 10, 10, 1, snapMeta, {
      typ: TERRAIN_TYP.LAVAPOOL,
      flags: 0,
    });
    assert.equal(
      lavaSnap.seenCells[0].lava,
      true,
      "Visible snapshot must mark hero tile as lava when heroTerrain is LAVAPOOL",
    );
    const waterSnap = buildVisibleScreenSnapshot(grid, [], 10, 10, 1, snapMeta, {
      typ: TERRAIN_TYP.MOAT,
      flags: 0,
    });
    assert.equal(
      waterSnap.seenCells[0].water,
      true,
      "Visible snapshot must mark hero tile as water when heroTerrain is MOAT",
    );
  }

  // 175. Camera UX polish: directional recenter arrow, midpoint/cursor-anchored zoom, pan momentum, safe-area insets & modal a11y
  {
    assert.equal(computeRecenterArrow(0, 0), "◎");
    assert.equal(computeRecenterArrow(0.2, -0.2), "◎");
    assert.equal(computeRecenterArrow(5, 0), "←", "Panned east -> hero is to the west");
    assert.equal(computeRecenterArrow(-5, 0), "→", "Panned west -> hero is to the east");
    assert.equal(computeRecenterArrow(0, 5), "↑", "Panned south -> hero is to the north");
    assert.equal(computeRecenterArrow(0, -5), "↓", "Panned north -> hero is to the south");
    assert.equal(computeRecenterArrow(5, 5), "↖", "Panned southeast -> hero is to the northwest");
    assert.equal(computeRecenterArrow(-5, 5), "↗", "Panned southwest -> hero is to the northeast");
    assert.equal(computeRecenterArrow(5, -5), "↙", "Panned northeast -> hero is to the southwest");
    assert.equal(computeRecenterArrow(-5, -5), "↘", "Panned northwest -> hero is to the southeast");

    // Anchored zoom keeps the dungeon world tile under the anchor pixel stationary
    const tileSize = 24;
    const anchorX = 144;
    const anchorY = -96;
    const startPanX = 2;
    const startPanY = -1;
    const worldBeforeX = startPanX + anchorX / (tileSize * 2);
    const worldBeforeY = startPanY + anchorY / (tileSize * 2);
    const zoomed = computeAnchoredZoomPan(startPanX, startPanY, 2, 3, anchorX, anchorY, tileSize);
    const worldAfterX = zoomed.panX + anchorX / (tileSize * 3);
    const worldAfterY = zoomed.panY + anchorY / (tileSize * 3);
    assert.ok(Math.abs(worldAfterX - worldBeforeX) < 1e-9, "Anchored zoom X must preserve world tile under cursor/midpoint");
    assert.ok(Math.abs(worldAfterY - worldBeforeY) < 1e-9, "Anchored zoom Y must preserve world tile under cursor/midpoint");

    // Momentum decelerates exponentially and stops cleanly below stopSpeed
    const step1 = stepPanMomentum(12, -6, 0.016);
    assert.equal(step1.moving, true);
    assert.ok(step1.dxTiles > 0 && step1.dyTiles < 0);
    assert.ok(Math.hypot(step1.nextVelX, step1.nextVelY) < Math.hypot(12, -6));
    const stopped = stepPanMomentum(0.05, 0.02, 0.016);
    assert.equal(stopped.moving, false);
    assert.equal(stopped.nextVelX, 0);
    assert.equal(stopped.nextVelY, 0);

    // Safe-area insets, >=44px mobile targets, :focus-visible, zoom toast, and modal focus trap
    const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    const camSrc = fs.readFileSync(nodePath.resolve("web/src/ui/cameraControls.ts"), "utf8");
    const mainSrc = readAllAppSources();
    assert.ok(css.includes("env(safe-area-inset-top"), "CSS must apply safe-area-inset-top");
    assert.ok(css.includes("env(safe-area-inset-bottom"), "CSS must apply safe-area-inset-bottom");
    assert.ok(css.includes(":focus-visible"), "CSS must style :focus-visible rings");
    assert.ok(css.includes("#zoom-toast"), "CSS must style #zoom-toast magnification badge");
    assert.ok(css.includes("min-height: 44px"), "Mobile CSS must enforce >=44px touch targets");
    assert.ok(camSrc.includes("if (!e.ctrlKey && !e.metaKey) return;"), "Wheel zoom must require Ctrl/Meta so bare scroll stays ignored");
    assert.ok(camSrc.includes("e.button === 1"), "Desktop navigation must support middle-mouse drag panning");
    assert.ok(mainSrc.includes("trapModalTabFocus") && mainSrc.includes("modalReturnFocusEl"), "Modals must trap Tab focus and restore focus on Escape/close");
  }

  // 174b. Overnight hardening regressions: MP4 muxer stack safety & High-profile avcC, director trailing rest, bounce warning, priceId, tombstone wrap, tileLookup/getlinAssist
  {
    // MP4 muxer: strips in-band SPS/PPS, High-profile avcC 4-byte ext, leading-zero Annex-B, and 20k samples without RangeError
    const highSps = new Uint8Array([0x67, 0x64, 0x00, 0x28, 0xac, 0xd9]);
    const pps = new Uint8Array([0x68, 0xeb, 0xe3, 0xcb]);
    const avcC = buildAvcC(highSps, pps);
    assert.deepEqual(Array.from(avcC.slice(-4)), [0xfd, 0xf8, 0xf8, 0x00], "High-profile avcC must append 4-byte extension");
    const leadingZeroAnnexB = new Uint8Array([0, 0, 0, 0, 1, 0x67, 0x42, 0x00, 0x1f, 0, 0, 0, 1, 0x68, 0xce, 0, 0, 0, 1, 0x65, 0x88]);
    const split = splitAnnexBNalus(leadingZeroAnnexB);
    assert.equal(split?.length, 3, "splitAnnexBNalus must tolerate legal leading zero bytes");

    const bigMux = new Mp4VideoMuxer(320, 240, 90000, true);
    bigMux.setAvcDecoderConfig(avcC);
    const tinyFrame = new Uint8Array([0, 0, 0, 2, 0x65, 0x88]);
    for (let i = 0; i < 20000; i++) {
      bigMux.addSample(tinyFrame, 3000, i % 60 === 0);
    }
    const mp4 = bigMux.finalize();
    assert.ok(mp4.byteLength > 80000, "20,000-frame MP4 must finalize without call-stack overflow");

    const missingCfgMux = new Mp4VideoMuxer(320, 240, 90000, true);
    missingCfgMux.addSample(tinyFrame, 3000, true);
    assert.throws(() => missingCfgMux.finalize(), /missing H\.264 decoder configuration/i);

    // Director: trailing collapsed rest burst must still hold final segment >= 900ms
    const restFrames: ReplayFrame[] = Array.from({ length: 8 }, (_, idx) => ({
      seq: idx, dtMs: 100, turn: idx + 1, dlvl: "Dlvl:1", levelEpoch: 0,
      heroTitle: "Astrid", heroX: 10, heroY: 10, prevHeroX: 10, prevHeroY: 10,
      hp: 10 + idx, hpMax: 20, pw: 1, pwMax: 1, ac: 6, gold: 0, xpLvl: 1, condMask: 0, hunger: "",
      keyframe: idx === 0, cells: [], monsters: [], beat: "rest",
    }));
    const restPlan = buildDirectorTimeline(restFrames, "smart", 30);
    const lastRestSeg = restPlan.segments[restPlan.segments.length - 1];
    assert.ok(lastRestSeg.videoFrames >= 27, "Final segment must hold >= 900ms even when ending on collapsed rest");

    // traceLineOfFire: distance-1 wall bounce must land back on hero and trigger selfHitWarning
    const bGrid = makeGrid();
    for (let y = 2; y <= 8; y++) {
      for (let x = 2; x <= 8; x++) {
        bGrid[y * MAP_COLS + x] = { x, y, fgTile: FLOOR_ID, bgTile: FLOOR_ID, ttyChar: 46, color: 7, mgFlags: 0, seen: true, visible: true };
      }
    }
    bGrid[5 * MAP_COLS + 6] = { x: 6, y: 5, fgTile: WALL_ID, bgTile: WALL_ID, ttyChar: 124, color: 7, mgFlags: 0, seen: true, visible: true };
    const ray = traceLineOfFire(bGrid, 5, 5, 1, 0, fakeMeta, { maxRange: 6, allowBounce: true });
    assert.ok(ray && ray.selfHitWarning, "Firing at an adjacent distance-1 wall must flag selfHitWarning");
    assert.ok(ray!.points.some((p) => p.x === 5 && p.y === 5 && p.hitHero && p.bounced));

    // Tombstone line-3 wrap must not truncate after a single word
    const stone = parseTombstoneData([], "Astrid", 100, "petrified by tasting a fresh cockatrice corpse in the Gnomish Mines");
    assert.ok(stone.causeLines[2] && stone.causeLines[2].includes(" "), "Line 3 of tombstone must keep multiple words that fit");

    // NetHack 5.0.1 shop priceId accuracy
    const heal20 = deducePriceCandidates("a smoky potion", 20, { charisma: 12 });
    assert.ok(heal20?.candidates.includes("Healing"), "NetHack 5.0.1 Potion of Healing base price is 20 Au");
    assert.equal(deducePriceCandidates("an amulet versus poison", 150, { charisma: 12 }), null, "Identified amulet versus poison must not be price-ID'd");

    // tileLookup split-alias & getlinAssist canonical encyclopedia + vault guard hero name
    const splitMeta = {
      ...fakeMeta,
      tiles: [
        { id: 1088, name: "ruby / gain ability", sheet: "objects", x: 0, y: 0, light: null },
        { id: 1010, name: "bag / bag of holding", sheet: "objects", x: 24, y: 0, light: null },
      ],
    };
    assert.equal(resolveItemTileId(splitMeta, "a potion of gain ability"), 1088);
    const encHits = searchAllEntities(splitMeta, "holding");
    assert.equal(encHits[0]?.value, "bag of holding");
    const guardAssist = buildGetlinAssist("Hello stranger, who are you?", "dwarf Valkyrie Astrid the Stripling", "Astrid");
    assert.equal(guardAssist.options[0]?.value, "Astrid", "Vault guard must offer hero name Astrid, not rank Stripling");
  }
});
