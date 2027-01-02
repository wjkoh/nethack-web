import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import nodePath from "node:path";
import { ALTAR_FLAG, MG_FLAGS, WEB_OP, WEB_TILE_NONE } from "../src/engine/protocol.ts";
import { registerLocalePack } from "../src/i18n/index.ts";
import { koLocalePack } from "../src/i18n/locales/ko/index.ts";
registerLocalePack(koLocalePack);
import { MAP_COLS, MAP_ROWS, NetHackBrowserSession, type MapCell } from "../src/engine/session.ts";
import {
  classifyTravelBlockMessage,
  findPathAStar,
  findAutoExploreTarget,
  getPathAbortReason,
  getRestAbortReason,
  hasAtomicPendingStep,
  hasNearbyLiveHostile,
  isRestHazardMessage,
  isSokobanLikeLevel,
  isTelemetryMonsterRevealed,
  shouldDeferPrefixedKey,
  shouldEmitTravelAbortBubble,
} from "../src/engine/pathfinding.ts";
import {
  buildInventoryQuickUseYnAuto,
  buildTileContextActions,
  classifyFloorContainers,
  computeFloorBarPosition,
  isCrossAlignedAltar,
  filterPickableFloorItems,
  findAdjacentDisarmableTrap,
  findLightSourceSlot,
  findStatusCureAction,
  findUnlockToolSlot,
  updateFaceDirtyFromMessage,
} from "../src/ui/contextBubble.ts";
import {
  buildVerbsForItem,
  classifyItemCategory,
  isCannibalisticCorpseName,
  isEdibleItemName,
  isHeroWearingGloves,
  isPetrifyingCorpseName,
  parseInventoryItems,
  selectQuickBeltItems,
  selectSafeMultiMenuIds,
} from "../src/ui/inventory.ts";
import {
  classifyMessageToWorldBubble,
  computeBubbleLiftMult,
  computeHeroBubbleLiftMult,
  computeMonsterHudAnchor,
  describeMovementRestriction,
  hasHeroOverheadStatusTag,
  isRestoreFinishedMessage,
  isStaleRestoreBubbleText,
  isWorldBubbleOutOfView,
  resolveBubbleCollisions,
} from "../src/ui/worldBubbles.ts";
import {
  classifyDoWhatOption,
  formatBubbleText,
  formatLogLine,
  classifyLogCategory,
  extractDeathCause,
  formatTileDisplayName,
  matchCachedShopFloorPrice,
  parseItemDescription,
  parseMorgueAttributes,
  rewriteIdentifyPrinv,
  parseShopFloorSaleMessage,
  resolveDisplayTileId,
  resolveEffectiveHudHP,
  resolveYnPreferredChoice,
  ynChoiceLabel,
} from "../src/ui/textParser.ts";
import { resolveMorgueGold } from "../src/ui/cinematics.ts";

import { FLOOR_ID, STONE_ID, WALL_ID, BOULDER_ID, NOOP_TEST_CB, createFakeSession, createSeededRoomGrid, fakeMeta } from "./helpers.ts";

test("Gameplay Regressions, Quick-Belt, Traps, Shops & HUD (51-106)", () => {
  const { cells } = createSeededRoomGrid();
  const fakeSession = createFakeSession(cells);
  // 51. Broken / unlocked chest or large box clears locked state and restores Open / Loot
  const brokenBoxInfo = classifyFloorContainers([{ name: "a broken large box" }]);
  assert.equal(brokenBoxInfo.hasRigidContainer, true);
  assert.equal(brokenBoxInfo.hasLockedRigidContainer, false);
  assert.equal(brokenBoxInfo.hasUnlockedRigidContainer, true, "Broken box must clear cached locked-container state");
  const unlockedChest2 = classifyFloorContainers([{ name: "an unlocked chest" }]);
  assert.equal(unlockedChest2.hasUnlockedRigidContainer, true);

  // 52. Quick-Belt skips blank/unlabeled scrolls, promotes throwables/quivered ammo, and formats "just misses" cleanly
  const beltItems = parseInventoryItems([
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 0,
      accel: 0,
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: WEB_TILE_NONE,
      text: "Weapons",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 1,
      accel: "d".charCodeAt(0),
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: 100,
      text: "2 shuriken",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 0,
      accel: 0,
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: WEB_TILE_NONE,
      text: "Comestibles",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 2,
      accel: "m".charCodeAt(0),
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: 101,
      text: "2 food rations",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 0,
      accel: 0,
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: WEB_TILE_NONE,
      text: "Scrolls",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 3,
      accel: "p".charCodeAt(0),
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: 102,
      text: "an unlabeled scroll",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 0,
      accel: 0,
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: WEB_TILE_NONE,
      text: "Potions",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 4,
      accel: "f".charCodeAt(0),
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: 103,
      text: "a yellow potion",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 0,
      accel: 0,
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: WEB_TILE_NONE,
      text: "Wands",
    },
    {
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      id: 5,
      accel: "g".charCodeAt(0),
      groupAcc: 0,
      attr: 0,
      color: 7,
      itemFlags: 0,
      tileId: 104,
      text: "a wand of cold",
    },
  ]);
  const beltPicks = selectQuickBeltItems(beltItems);
  assert.equal(beltPicks.length, 4);
  assert.equal(
    beltPicks.some((p) => /unlabeled/i.test(p.item.text)),
    false,
    "Blank/unlabeled scroll must not waste a Quick-Belt Read slot",
  );
  assert.equal(
    beltPicks[3].tag,
    "Throw",
    "Shuriken should fill the 4th Quick-Belt slot when no readable scroll is carried",
  );
  assert.equal(
    formatBubbleText("The dog just misses!"),
    "Dog just missed",
    "Adverb 'just' must stay lowercase in miss bubbles",
  );

  // 53. Sokoban level detection enforces strict diagonal squeeze blocking so click-to-move never spams "You cannot pass that way."
  const sokoGrid: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
    x: i % MAP_COLS,
    y: Math.floor(i / MAP_COLS),
    seen: false,
    fgTile: WEB_TILE_NONE,
    bgTile: WEB_TILE_NONE,
    mgFlags: 0,
    ttyChar: 32,
    color: 7,
    visible: true,
  }));
  const setSG = (x: number, y: number, tile: number) => {
    const c = sokoGrid[y * MAP_COLS + x];
    c.seen = true;
    c.fgTile = tile;
    c.bgTile = tile;
  };
  const SOKO_PIT_ID = 1405;
  fakeMeta.tiles[SOKO_PIT_ID] = { id: SOKO_PIT_ID, x: 0, y: 0, sheet: "other", name: "pit", light: null };
  for (let x = 8; x <= 14; x++) {
    for (let y = 4; y <= 7; y++) setSG(x, y, FLOOR_ID);
  }
  setSG(8, 4, SOKO_PIT_ID);
  setSG(9, 4, SOKO_PIT_ID);
  setSG(11, 5, BOULDER_ID);
  setSG(12, 5, BOULDER_ID);
  setSG(13, 5, BOULDER_ID);
  setSG(10, 6, WALL_ID);
  assert.equal(
    isSokobanLikeLevel(sokoGrid, fakeMeta),
    true,
    "Must detect Sokoban puzzle levels with boulders and pits",
  );
  assert.equal(isSokobanLikeLevel(cells, fakeMeta), false, "Normal dungeon floor must not trigger Sokoban strict mode");
  // Hero at (10,5) blocked east by boulder (11,5) and south by wall (10,6): must not squeeze diagonally to (11,6)
  setSG(10, 4, WALL_ID);
  setSG(9, 5, WALL_ID);
  setSG(9, 6, WALL_ID);
  assert.deepEqual(
    findPathAStar(sokoGrid, { x: 10, y: 5 }, { x: 11, y: 6 }, fakeMeta, false, isSokobanLikeLevel(sokoGrid, fakeMeta)),
    [],
    "Sokoban strict A* must refuse illegal diagonal squeezes between a boulder and a wall",
  );

  // 54. Floor context bar filters out unpickable boulders (e.g. from Scroll of Earth) and iron chains while keeping normal items & statues
  const filteredFloor = filterPickableFloorItems([
    { oclass: 14, name: "a boulder" },
    { oclass: 16, name: "an iron chain" },
    { oclass: 14, name: "a statue of a newt" },
    { oclass: 7, name: "a food ration" },
  ]);
  assert.deepEqual(
    filteredFloor.map((it) => it.name),
    ["a statue of a newt", "a food ration"],
    "Boulders and iron chains must be excluded from floor Pick Up bar while statues and real items remain",
  );

  // 55. Morgue attribute parser turns raw NetHack St/Dx/Co/In/Wi/Ch line into structured stat pills
  assert.deepEqual(
    parseMorgueAttributes("St:18/05 Dx:13 Co:20 In:8 Wi:10 Ch:9"),
    [
      { label: "STR", value: "18/05" },
      { label: "DEX", value: "13" },
      { label: "CON", value: "20" },
      { label: "INT", value: "8" },
      { label: "WIS", value: "10" },
      { label: "CHA", value: "9" },
    ],
    "Morgue attributes must parse cleanly including percentile Strength",
  );

  // 56. Rapid Wait/Search presses beside a hostile must not clobber a pending 'm.'/'ms' action queue
  assert.equal(shouldDeferPrefixedKey(1, "m."), true, "Must defer overlapping m. while previous m. is still pending");
  assert.equal(shouldDeferPrefixedKey(0, "m."), false, "Must allow m. when action queue is empty");
  assert.equal(shouldDeferPrefixedKey(1, "."), false, "Single-key wait does not use m prefix");

  // 57. HUD HP normalizes to 0/hpMax during death disclosure prompt before C emits final bot()
  assert.deepEqual(
    resolveEffectiveHudHP(6, 81, ["The Grey-elf hits!", "You die..."], "Do you want your possessions identified?"),
    [0, 81],
    "Death disclosure prompt must show 0/hpMax on HUD instead of stale pre-death HP",
  );
  assert.deepEqual(
    resolveEffectiveHudHP(
      45,
      81,
      ["You ascend to the status of Demigod..."],
      "Do you want your possessions identified?",
    ),
    [45, 81],
    "Ascension disclosure prompt must preserve live HP",
  );
  assert.deepEqual(
    resolveEffectiveHudHP(42, 81, ["You feel much better!"], "Do you want to quit?"),
    [42, 81],
    "Life-saved or quit prompt must preserve live HP",
  );

  // 58. Atomic follow-up keys after an 'm' prefix must shield actionQueue from keydown clearActionQueue()
  assert.equal(hasAtomicPendingStep([]), false, "Empty queue has no atomic pending step");
  assert.equal(hasAtomicPendingStep([{ atomic: false }]), false, "Normal queued steps are interruptible");
  assert.equal(
    hasAtomicPendingStep([{ atomic: true }]),
    true,
    "Follow-up key after 'm' prefix must be shielded until flushed",
  );

  // 59. Disguised mimics (appearing as boulders/objects) and hidden hiders must not leak HP bars or hostile pauses
  const mimicCell = cells[5 * MAP_COLS + 14];
  mimicCell.seen = true;
  mimicCell.fgTile = BOULDER_ID; // disguised as a boulder (>= 789)
  mimicCell.mgFlags = 0;
  assert.equal(
    isTelemetryMonsterRevealed(mimicCell),
    false,
    "Disguised mimic boulder must not count as a revealed monster",
  );
  assert.equal(
    hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 14, y: 5, flags: 0 }], 7, cells, true),
    false,
    "Disguised mimic must not spoil itself by pausing Auto-Explore or Rest",
  );
  mimicCell.fgTile = 210; // revealed giant mimic monster tile (< 789)
  assert.equal(isTelemetryMonsterRevealed(mimicCell), true, "Revealed mimic must show HP bar and hostile telemetry");
  assert.equal(
    hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 14, y: 5, flags: 0 }], 7, cells, true),
    true,
    "Revealed mimic must trigger hostile awareness",
  );
  mimicCell.fgTile = WEB_TILE_NONE;
  mimicCell.mgFlags = MG_FLAGS.INVIS;
  assert.equal(isTelemetryMonsterRevealed(mimicCell), true, "Sensed invisible monster must remain revealed");
  mimicCell.fgTile = FLOOR_ID;
  mimicCell.mgFlags = 0;

  // 60. prinv() formatting distinguishes Wield / Quiver / Wear / Equip from Pick Up
  assert.equal(formatBubbleText("a - a +1 dwarvish spear (weapon in hand)."), "Wielded Dwarvish Spear");
  assert.equal(formatLogLine("y - 3 elven daggers (weapon in hand)."), "Wielded 3× Elven Daggers");
  assert.equal(formatBubbleText("d - 5 elven daggers (in quiver)."), "Quivered 5× Elven Daggers");
  assert.equal(formatBubbleText("e - a +3 small shield (being worn)."), "Wearing Small Shield");
  assert.equal(formatBubbleText("f - a large box."), "Picked up Large Box");
  assert.equal(formatLogLine("g - 2 scrolls of identify."), "Picked up 2× Scrolls of Identify");
  // Sprint 13 regression: Identify menu prinv() responses must read "Identified ...", not "Picked up ..."
  assert.equal(rewriteIdentifyPrinv("O - an uncursed ring of levitation."), "Identified Ring of Levitation");
  assert.equal(rewriteIdentifyPrinv("K - an uncursed +0 pair of low boots."), "Identified Pair of Low Boots");
  assert.equal(rewriteIdentifyPrinv("g - 2 scrolls of identify."), "Identified 2× Scrolls of Identify");
  assert.equal(rewriteIdentifyPrinv("Not an inventory echo."), null);
  const idSession = new NetHackBrowserSession(NOOP_TEST_CB);
  const idBubble = classifyMessageToWorldBubble("Identified Ring of Levitation", idSession, 100);
  assert.ok(
    idBubble && idBubble.tone === "lore" && idBubble.text === "Identified Ring of Levitation",
    "Identify bubble must use lore tone",
  );

  // 61. Petrifying corpses (cockatrice, chickatrice, medusa) must never be offered as edible and detect gloves accurately
  assert.equal(isPetrifyingCorpseName("a cockatrice corpse"), true);
  assert.equal(isPetrifyingCorpseName("a chickatrice corpse"), true);
  assert.equal(isPetrifyingCorpseName("a Medusa corpse"), true);
  assert.equal(isPetrifyingCorpseName("a lizard corpse"), false);
  assert.equal(isEdibleItemName("a cockatrice corpse"), false, "Cockatrice corpse must never offer Eat");
  assert.equal(isEdibleItemName("a chickatrice corpse"), false, "Chickatrice corpse must never offer Eat");
  assert.equal(isEdibleItemName("a lizard corpse"), true, "Safe lizard corpse remains edible");
  const cockatriceVerbs = buildVerbsForItem("Food", "a cockatrice corpse", "c");
  assert.ok(!cockatriceVerbs.some((v) => v.label === "Eat"), "Bag drawer must not offer Eat on a cockatrice corpse");
  assert.ok(
    cockatriceVerbs.some((v) => v.label === "Wield"),
    "Bag drawer should offer Wield on a carried cockatrice corpse",
  );
  const bareInv = parseInventoryItems([
    {
      id: 1,
      accel: "a".charCodeAt(0),
      tileId: 0,
      text: "a +1 dwarvish spear (weapon in hand)",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 2,
      accel: "b".charCodeAt(0),
      tileId: 0,
      text: "a pair of leather gloves",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  assert.equal(isHeroWearingGloves(bareInv), false, "Unworn gloves in bag do not protect bare hands");
  const glovedInv = parseInventoryItems([
    {
      id: 1,
      accel: "b".charCodeAt(0),
      tileId: 0,
      text: "a +0 pair of leather gloves (being worn)",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  assert.equal(isHeroWearingGloves(glovedInv), true, "Worn leather gloves protect hands");

  // 62. Untrap-triggered spider web ("You are caught by a spider web!") restores Struggle Free and "You ready: d - a shuriken." strips slot prefix
  assert.equal(formatBubbleText("You ready: d - a shuriken."), "Readied Shuriken");
  assert.equal(formatLogLine("You ready: y - 3 elven daggers."), "Readied 3× Elven Daggers");
  const webTrapSession = {
    heroX: 10,
    heroY: 5,
    condMask: 0,
    messages: ["You disentangle yourself.", "Whoops...", "You are caught by a spider web!"],
    getCell: () => cells[5 * MAP_COLS + 10],
  };
  assert.ok(
    describeMovementRestriction(webTrapSession as unknown as NetHackBrowserSession, fakeMeta, false)?.includes(
      "Stuck in a spider web",
    ),
    "Caught by a spider web after failed untrap must surface Stuck in a spider web",
  );

  // 63. Missed venom splashes must not trigger Blinded Face / Wipe Face, and "already clean" must clear it
  assert.equal(
    updateFaceDirtyFromMessage(false, "A splash of venom misses you."),
    false,
    "Missed venom splash must not set faceDirty",
  );
  assert.equal(
    updateFaceDirtyFromMessage(false, "The spitting cobra spits venom into your eyes!"),
    true,
    "Venom hitting eyes must set faceDirty",
  );
  assert.equal(
    updateFaceDirtyFromMessage(false, "The cream pie hits you in the face!"),
    true,
    "Cream pie hitting face must set faceDirty",
  );
  assert.equal(
    updateFaceDirtyFromMessage(true, "Your face is already clean."),
    false,
    "Already clean message must clear stuck faceDirty",
  );

  // 64. Multi-select Pick Up / Loot Select All excludes petrifying corpses when bare-handed
  const lootPile = [
    { id: 1, text: "a - an elven arrow" },
    { id: 2, text: "b - 2 elven daggers" },
    { id: 3, text: "c - a cockatrice corpse" },
  ];
  const bareSafe = selectSafeMultiMenuIds(lootPile, false);
  assert.deepEqual(bareSafe.safeIds, [1, 2], "Bare-handed Select Safe must exclude cockatrice corpse");
  assert.equal(bareSafe.skippedHazardous, 1, "Bare-handed Select Safe must count skipped petrifying corpse");
  const glovedSafe = selectSafeMultiMenuIds(lootPile, true);
  assert.deepEqual(glovedSafe.safeIds, [1, 2, 3], "Gloved Select All includes all items");
  assert.equal(glovedSafe.skippedHazardous, 0);

  // 65. Quivered throwables "(at the ready)" appear on Quick-Belt as Fire, and "Do what?" distinguishes f (Fire Quivered) from t (Throw)
  const readyInv = parseInventoryItems([
    {
      id: 1,
      accel: "q".charCodeAt(0),
      tileId: 0,
      text: "an apple",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 2,
      accel: "y".charCodeAt(0),
      tileId: 0,
      text: "4 elven daggers (at the ready)",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 3,
      accel: "f".charCodeAt(0),
      tileId: 0,
      text: "a yellow potion",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 4,
      accel: "g".charCodeAt(0),
      tileId: 0,
      text: "a wand of cold",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 5,
      accel: "m".charCodeAt(0),
      tileId: 0,
      text: "a scroll labeled LOREM IPSUM",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  const readyBelt = selectQuickBeltItems(readyInv);
  assert.ok(
    readyBelt.some((p) => p.item.slot === "y" && p.tag === "Fire" && p.keys === "f"),
    "At-the-ready elven daggers must appear on Quick-Belt with Fire hotkey",
  );
  const fireOpt = classifyDoWhatOption("throw one of these elven daggers", "f", "Do what with the elven daggers?");
  const throwOpt = classifyDoWhatOption("throw one of these elven daggers", "t", "Do what with the elven daggers?");
  assert.equal(fireOpt.label, "Fire Quivered");
  assert.equal(throwOpt.label, "Throw");
  assert.notEqual(fireOpt.label, throwOpt.label, "Do what menu must not show duplicate Throw rows");

  // 66. Off-screen tile-anchored bubbles dismiss cleanly instead of squishing on viewport edges, and "carrying too much to get through" aborts A* travel
  assert.equal(
    isWorldBubbleOutOfView({ followHero: false, wx: 50, wy: 10 }, 15, 10, 1275, 200, 1280, 820),
    true,
    "Distant off-screen tile bubble must dismiss instead of clamping to edge",
  );
  assert.equal(
    isWorldBubbleOutOfView({ followHero: false, wx: 18, wy: 10 }, 15, 10, 740, 410, 1280, 820),
    false,
    "Nearby visible tile bubble remains displayed",
  );
  assert.equal(
    isWorldBubbleOutOfView({ followHero: true, wx: 50, wy: 10 }, 15, 10, 1275, 200, 1280, 820),
    false,
    "Hero-following bubbles are never dismissed as off-screen",
  );
  assert.equal(classifyTravelBlockMessage("You cannot pass that way."), "strict_diag");
  assert.equal(classifyTravelBlockMessage("You are carrying too much to get through."), "abort");
  assert.equal(classifyTravelBlockMessage("You see here a gold piece."), null);

  // 67. Quick-Belt Food slot prefers safe ready-to-eat food over tripe rations and emergency corpses
  const tripeInv = parseInventoryItems([
    {
      id: 1,
      accel: "u".charCodeAt(0),
      tileId: 0,
      text: "5 tripe rations",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 2,
      accel: "z".charCodeAt(0),
      tileId: 0,
      text: "a lizard corpse",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 3,
      accel: "C".charCodeAt(0),
      tileId: 0,
      text: "a slime mold",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  const tripeBelt = selectQuickBeltItems(tripeInv);
  assert.equal(
    tripeBelt[0]?.item.slot,
    "C",
    "Quick-Belt Food slot must pick Slime Mold over Tripe Rations and Lizard Corpse",
  );

  const tinOnlyInv = parseInventoryItems([
    {
      id: 1,
      accel: "u".charCodeAt(0),
      tileId: 0,
      text: "a tripe ration",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 2,
      accel: "v".charCodeAt(0),
      tileId: 0,
      text: "a tin of spinach",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  const tinBelt = selectQuickBeltItems(tinOnlyInv);
  assert.equal(tinBelt[0]?.item.slot, "v", "Quick-Belt Food slot must prefer a tin over a tripe ration");

  // 68. Trap door / hole falls must follow the hero so bubbles survive levelEpoch changes instead of matching "door" as an old-floor tile bubble
  const trapDoorBubble = classifyMessageToWorldBubble(
    "A trap door opens up under you!",
    {
      heroX: 10,
      heroY: 5,
      levelEpoch: 4,
      cells,
      getCell: (x: number, y: number) => cells[y * MAP_COLS + x],
    } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1],
    1000,
    fakeMeta,
    null,
  );
  assert.ok(trapDoorBubble, "Trap door message must produce a bubble");
  assert.equal(trapDoorBubble.followHero, true, "Trap door bubble must follow hero across level transitions");
  assert.equal(trapDoorBubble.tone, "alert");
  assert.equal(
    isWorldBubbleOutOfView(trapDoorBubble, 30, 15, 1275, 200, 1280, 820),
    false,
    "Hero-following trap door bubble must not be dismissed as off-screen on the new floor",
  );

  // 69. Third-person monster trap messages ("The gnome is caught in a spider web.") must not mark the hero as trapped
  const gnomeWebSession = {
    heroX: 10,
    heroY: 5,
    condMask: 0,
    messages: ["The gnome is caught in a spider web.", "The orc is caught in a bear trap!"],
    getCell: () => cells[5 * MAP_COLS + 10],
  };
  assert.equal(
    describeMovementRestriction(gnomeWebSession as unknown as NetHackBrowserSession, fakeMeta, false),
    null,
    "Monster trap messages must never show Stuck/Struggle Free on the hero",
  );

  // 70. Quick-Belt / Bag inventory Eat (e<slot>) and Drink (q<slot>) must auto-decline floor corpse/fountain YN prompts
  const eatYnAuto = buildInventoryQuickUseYnAuto("ex");
  assert.ok(eatYnAuto, "Inventory eat keys must attach floor-corpse decline ynAuto");
  assert.equal(eatYnAuto.key, "n");
  assert.equal(eatYnAuto.repeat, true);
  assert.equal(eatYnAuto.match.test("There are 2 rothe corpses here; eat one?"), true);
  assert.equal(eatYnAuto.match.test("There is a cockatrice corpse here; eat it?"), true);
  assert.equal(eatYnAuto.match.test("Drink from the fountain?"), false);

  const drinkYnAuto = buildInventoryQuickUseYnAuto("qf");
  assert.ok(drinkYnAuto, "Inventory drink keys must attach fountain/sink decline ynAuto");
  assert.equal(drinkYnAuto.key, "n");
  assert.equal(drinkYnAuto.match.test("Drink from the fountain?"), true);
  assert.equal(drinkYnAuto.match.test("Drink from the sink?"), true);
  assert.equal(buildInventoryQuickUseYnAuto("e"), null, "Bare floor eat command must not auto-decline floor food");
  assert.equal(buildInventoryQuickUseYnAuto("q"), null, "Bare drink command must not auto-decline fountains");

  // 71. Mid-path travel/auto-explore aborts must surface a clear hero alert bubble instead of silently stopping
  assert.equal(
    getPathAbortReason({ hp: 103, hpMax: 103, peakHp: 103, uhs: 2, hostileNearby: true, stopOnHostile: true }),
    "Hostile monster nearby — travel paused.",
  );
  assert.equal(
    getPathAbortReason({
      hp: 103,
      hpMax: 103,
      peakHp: 103,
      uhs: 2,
      hostileNearby: true,
      stopOnHostile: true,
      isExplore: true,
    }),
    "Hostile monster nearby — Auto-Explore paused.",
  );
  assert.equal(
    getPathAbortReason({ hp: 103, hpMax: 103, peakHp: 103, uhs: 3, hostileNearby: false, stopOnHostile: true }),
    "Weak from hunger — travel paused.",
  );
  assert.equal(
    getPathAbortReason({ hp: 98, hpMax: 103, peakHp: 103, uhs: 1, hostileNearby: false, stopOnHostile: true }),
    "Took damage — travel paused.",
  );
  assert.equal(
    getPathAbortReason({ hp: 103, hpMax: 103, peakHp: 103, uhs: 2, hostileNearby: false, stopOnHostile: true }),
    null,
    "Merely Hungry (uhs=2) with no hostile nearby must continue traveling cleanly",
  );

  // 72. Travel/Auto-Explore abort bubbles must not overwrite fresh NetHack trap/hazard hero bubbles
  assert.equal(
    shouldEmitTravelAbortBubble("You fall into a pit! You land on a set of sharp iron spikes!", 120),
    false,
    "Fresh spiked pit message must not be overwritten by generic 'Took damage — Auto-Explore paused.'",
  );
  assert.equal(
    shouldEmitTravelAbortBubble(null, Infinity),
    true,
    "Silent hostile sighting with no active hero bubble must emit the travel-paused alert",
  );
  assert.equal(
    shouldEmitTravelAbortBubble("You fall into a pit!", 2500),
    true,
    "Stale hero bubble older than 1.8s may be replaced by a new travel abort alert",
  );
  assert.equal(
    shouldEmitTravelAbortBubble("Hostile monster nearby — Auto-Explore paused.", 200),
    true,
    "Previous synthetic travel-paused bubble may be updated cleanly",
  );

  // 73. Cannibalistic same-race corpses must never be promoted on Quick-Belt or offered as Floor Eat, and lifting messages strip slot prefixes
  assert.equal(isCannibalisticCorpseName("a dwarf corpse", "dwarf Valkyrie"), true);
  assert.equal(isCannibalisticCorpseName("a gnome corpse", "dwarf Valkyrie"), false);
  assert.equal(isCannibalisticCorpseName("an elf lord corpse", "elf Ranger"), true);
  assert.equal(
    isCannibalisticCorpseName("an orc corpse", "orc Barbarian"),
    false,
    "Orcs do not suffer cannibalism penalties",
  );
  assert.equal(isEdibleItemName("a dwarf corpse", "dwarf Valkyrie"), false);
  assert.equal(isEdibleItemName("a giant ant corpse", "dwarf Valkyrie"), true);
  const dwarfPack = parseInventoryItems([
    {
      id: 0,
      accel: 0,
      tileId: 0,
      text: "Comestibles",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 1,
      accel: "m".charCodeAt(0),
      tileId: 0,
      text: "a dwarf corpse",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 2,
      accel: "u".charCodeAt(0),
      tileId: 0,
      text: "2 tripe rations",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 3,
      accel: "z".charCodeAt(0),
      tileId: 0,
      text: "a lizard corpse",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  const dwarfBelt = selectQuickBeltItems(dwarfPack, "dwarf Valkyrie");
  assert.equal(
    dwarfBelt[0]?.item.slot,
    "u",
    "Quick-Belt must skip cannibalistic dwarf corpse and prefer non-corpse food",
  );
  assert.equal(
    selectQuickBeltItems([dwarfPack[0]], "dwarf Valkyrie").length,
    0,
    "Quick-Belt must omit the Food slot entirely when the only comestible is a cannibalistic corpse",
  );
  assert.equal(
    formatLogLine("You have trouble lifting m - a dwarf corpse."),
    "You have trouble lifting a dwarf corpse.",
  );
  assert.equal(
    formatBubbleText("You have trouble lifting m - a dwarf corpse."),
    "You have trouble lifting a dwarf corpse.",
  );

  // 74. Hover tooltips and right-click titles must never leak hidden unidentified-item identities from atlas.json
  assert.equal(formatTileDisplayName("gray / luckstone", 1261), "Gray Stone");
  assert.equal(formatTileDisplayName("gray / loadstone", 1262), "Gray Stone");
  assert.equal(formatTileDisplayName("lamp / magic lamp", 1019), "Lamp");
  assert.equal(formatTileDisplayName("bag / bag of holding", 1010), "Bag");
  assert.equal(
    formatTileDisplayName("Amulet of Yendor / cheap plastic imitation of the Amulet of Yendor", 1003),
    "Amulet of Yendor",
  );
  assert.equal(formatTileDisplayName("ruby / gain ability", 1088), "Ruby Potion");
  assert.equal(formatTileDisplayName("ruby / conflict", 977), "Ruby Ring");
  assert.equal(formatTileDisplayName("ZELGO MER / enchant armor", 1114), "Scroll Labeled ZELGO MER");
  assert.equal(formatTileDisplayName("unlabeled / blank paper", 1156), "Unlabeled Scroll");
  assert.equal(formatTileDisplayName("copper / undead turning", 1212), "Copper Wand");
  assert.equal(formatTileDisplayName("white / worthless piece of white glass", 1252), "White Gem");
  assert.equal(formatTileDisplayName("circular / amulet of ESP", 992), "Circular Amulet");
  assert.equal(formatTileDisplayName("combat boots / speed boots", 957), "Combat Boots");
  const atlasPath = nodePath.resolve(process.cwd(), "web/public/assets/atlas.json");
  const atlasData = JSON.parse(fs.readFileSync(atlasPath, "utf8")) as {
    tiles: Array<{ id: number; sheet: string; name: string }>;
  };
  for (const tile of atlasData.tiles) {
    const formatted = formatTileDisplayName(tile.name, tile.id);
    assert.ok(!formatted.includes("/"), `Tile ${tile.id} (${tile.name}) leaked slash spoiler: ${formatted}`);
  }

  // 75. Third-person monster trap/sleep/spell messages must anchor to revealed monsters only (never leak hidden coordinates)
  const fakeMonSession = {
    ...fakeSession,
    getCell(x: number, y: number) {
      if ((x === 14 && y === 11) || (x === 16 && y === 9)) {
        return { x, y, fgTile: 44, bgTile: FLOOR_ID, ttyChar: 71, color: 7, mgFlags: 0, seen: true, visible: true };
      }
      return fakeSession.getCell(x, y);
    },
    monsters: new Map([
      [1, { m_id: 1, x: 14, y: 11, name: "gnome", level: 1, hp: 6, hpmax: 6, flags: 0 }],
      [2, { m_id: 2, x: 16, y: 9, name: "gnomish wizard", level: 3, hp: 14, hpmax: 14, flags: 0 }],
      [3, { m_id: 3, x: 18, y: 9, name: "minotaur", level: 15, hp: 80, hpmax: 80, flags: 0 }],
    ]),
  } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
  const gnomePit = classifyMessageToWorldBubble("The gnome falls into a pit!", fakeMonSession, 1000, fakeMeta, null);
  assert.ok(gnomePit);
  assert.equal(gnomePit.followHero, false, "Third-person monster pit fall must not follow the hero");
  assert.equal(gnomePit.persistent, false, "Third-person monster pit fall must not persist across turns");
  assert.equal(gnomePit.wx, 14);
  assert.equal(gnomePit.wy, 11);
  const wizSleep = classifyMessageToWorldBubble(
    "The gnomish wizard suddenly falls asleep!",
    fakeMonSession,
    1000,
    fakeMeta,
    null,
  );
  assert.ok(wizSleep);
  assert.equal(wizSleep.followHero, false);
  assert.equal(wizSleep.wx, 16);
  assert.equal(wizSleep.wy, 9);
  const heroPit = classifyMessageToWorldBubble("You fall into a pit!", fakeMonSession, 1000, fakeMeta, null);
  assert.ok(heroPit);
  assert.equal(heroPit.followHero, true, "Hero pit fall must still follow the hero");

  // 76. Shop floor price cache must match exact item name & qty and never leak stale prices onto replaced items (Bug #43)
  const cachedCandles = parseShopFloorSaleMessage("You see here 3 candles (for sale, 39 zorkmids).");
  assert.deepEqual(cachedCandles, { itemName: "candles", qty: 3, price: 39 });
  assert.equal(matchCachedShopFloorPrice(cachedCandles!, parseItemDescription("3 candles")), 39);
  assert.equal(
    matchCachedShopFloorPrice(cachedCandles!, parseItemDescription("a lamp")),
    null,
    "Dropping a different item on the same shop tile must not inherit the old item's cached price",
  );
  assert.equal(
    matchCachedShopFloorPrice(cachedCandles!, parseItemDescription("a candle")),
    null,
    "Changed stack size must not inherit the old stack's cached price",
  );
  assert.equal(
    matchCachedShopFloorPrice(cachedCandles!, parseItemDescription("3 candles (no charge)")),
    null,
    "Free/no-charge items must never inherit a shop price tag",
  );

  // 77. #floor-bar must shift cleanly clear of monsters occupying the south-adjacent row (Bug #44)
  const clearFloorPos = computeFloorBarPosition({
    heroScreenX: 640,
    heroScreenY: 410,
    tilePx: 48,
    barWidth: 220,
    barHeight: 40,
    viewportWidth: 1280,
    viewportHeight: 820,
    bottomSafe: 92,
    heroX: 10,
    heroY: 10,
    monsters: [{ x: 10, y: 9 }],
  });
  assert.equal(Math.round(clearFloorPos.top), Math.round(410 + 48 * 0.65), "No south monster keeps default anchor");
  const combatFloorPos = computeFloorBarPosition({
    heroScreenX: 640,
    heroScreenY: 410,
    tilePx: 48,
    barWidth: 220,
    barHeight: 40,
    viewportWidth: 1280,
    viewportHeight: 820,
    bottomSafe: 92,
    heroX: 10,
    heroY: 10,
    monsters: [{ x: 10, y: 11 }],
  });
  assert.ok(
    combatFloorPos.top >= 410 + 48 * 1.5,
    `Floor bar (${combatFloorPos.top}) must clear the entire south-adjacent monster tile`,
  );
  const bottomEdgeCombatPos = computeFloorBarPosition({
    heroScreenX: 640,
    heroScreenY: 670,
    tilePx: 48,
    barWidth: 220,
    barHeight: 40,
    viewportWidth: 1280,
    viewportHeight: 820,
    bottomSafe: 92,
    heroX: 10,
    heroY: 10,
    monsters: [{ x: 10, y: 11 }],
  });
  assert.ok(
    bottomEdgeCombatPos.top < 670 - 48 * 0.5,
    `Near bottom edge, floor bar (${bottomEdgeCombatPos.top}) should shift above the hero rather than cover the south monster`,
  );

  // 78. Shop floor "(no charge)" must parse as Free status, never "Charges no charge" (Bug #45)
  const freeSword = parseItemDescription("a short sword (no charge)");
  assert.equal(freeSword.charges, null, "Shop '(no charge)' must not populate wand charges");
  assert.equal(freeSword.statusTag, "Free");
  const emptyWand = parseItemDescription("a wand of striking (no charges)");
  assert.equal(emptyWand.charges, "Empty", "Plural '(no charges)' should normalize to Empty");
  const chargedWand = parseItemDescription("a wand of striking (0:5)");
  assert.equal(chargedWand.charges, "0:5");

  // 79. All four encumbered pickup/remove variants must strip inventory slot prefixes (Bug #46)
  assert.equal(
    formatLogLine("You have a little trouble lifting g - a jackal corpse."),
    "You have a little trouble lifting a jackal corpse.",
  );
  assert.equal(
    formatBubbleText("You have a little trouble lifting g - a jackal corpse."),
    "You have a little trouble lifting a jackal corpse.",
  );
  assert.equal(
    formatLogLine("You have much trouble removing b - a crystal plate mail."),
    "You have much trouble removing a crystal plate mail.",
  );
  assert.equal(
    formatBubbleText("You have extreme difficulty lifting z - a heavy iron ball."),
    "You have extreme difficulty lifting a heavy iron ball.",
  );

  // 80. findAdjacentDisarmableTrap must ignore non-disarmable traps such as rust/fire/falling rock traps (Bug #47)
  const RUST_TRAP_ID = 1410;
  const FIRE_TRAP_ID = 1411;
  const BEAR_TRAP_ID = 1412;
  fakeMeta.tiles[RUST_TRAP_ID] = { id: RUST_TRAP_ID, x: 0, y: 0, sheet: "other", name: "rust trap", light: null };
  fakeMeta.tiles[FIRE_TRAP_ID] = { id: FIRE_TRAP_ID, x: 0, y: 0, sheet: "other", name: "fire trap", light: null };
  fakeMeta.tiles[BEAR_TRAP_ID] = { id: BEAR_TRAP_ID, x: 0, y: 0, sheet: "other", name: "bear trap", light: null };
  const trapCellAt = (tileId: number): MapCell => ({
    x: 11,
    y: 10,
    seen: true,
    fgTile: tileId,
    bgTile: FLOOR_ID,
    mgFlags: 0,
    ttyChar: 94,
    color: 7,
    visible: true,
  });
  assert.equal(
    findAdjacentDisarmableTrap(10, 10, (x, y) => (x === 11 && y === 10 ? trapCellAt(RUST_TRAP_ID) : null), fakeMeta),
    null,
    "Rust traps cannot be disarmed in NetHack and must not offer Untrap",
  );
  assert.equal(
    findAdjacentDisarmableTrap(10, 10, (x, y) => (x === 11 && y === 10 ? trapCellAt(FIRE_TRAP_ID) : null), fakeMeta),
    null,
    "Fire traps cannot be disarmed in NetHack and must not offer Untrap",
  );
  const disarmBear = findAdjacentDisarmableTrap(
    10,
    10,
    (x, y) => (x === 11 && y === 10 ? trapCellAt(BEAR_TRAP_ID) : null),
    fakeMeta,
  );
  assert.ok(disarmBear && disarmBear.name === "Bear Trap", "Bear traps remain disarmable via one-press Untrap");

  // 81. findUnlockToolSlot must recognize unidentified "key" as well as "skeleton key" (Bug #48)
  const unidKey = findUnlockToolSlot([{ slot: "f", name: "Key", text: "f - a key" }]);
  assert.deepEqual(unidKey, { slot: "f", name: "Key" }, "Unidentified skeleton key ('a key') must enable Unlock Door");
  const monkeyFalsePos = findUnlockToolSlot([{ slot: "m", name: "Monkey Corpse", text: "m - a monkey corpse" }]);
  assert.equal(monkeyFalsePos, null, "Word boundary must prevent false positives like 'monkey'");

  // 82. Hero-anchored world bubbles must lift clear above monsters standing directly north of the hero (Bug #49)
  assert.equal(
    computeHeroBubbleLiftMult(10, 10, [
      { x: 10, y: 11 },
      { x: 12, y: 9 },
    ]),
    0.96,
    "Without a monster on the north-adjacent row, hero bubbles keep the compact 0.96 lift",
  );
  assert.ok(
    computeHeroBubbleLiftMult(10, 10, [{ x: 10, y: 9 }]) >= 1.8,
    "A monster directly north of the hero must lift hero bubbles clear of its sprite and HP bar",
  );
  assert.ok(
    computeHeroBubbleLiftMult(10, 10, [{ x: 11, y: 9 }]) >= 1.8,
    "A monster diagonally north-east of the hero must also lift hero bubbles clear",
  );

  // 83. Meatballs and meat rings must be recognized as edible floor/pack food (Bug #51)
  assert.equal(isEdibleItemName("2 enormous meatballs"), true, "Enormous meatballs must offer Eat");
  assert.equal(isEdibleItemName("a meatball"), true, "Meatball must offer Eat");
  assert.equal(isEdibleItemName("a meat ring"), true, "Meat ring must not be rejected by jewelry 'ring' noun filter");
  assert.equal(isEdibleItemName("a diamond ring"), false, "Actual rings remain non-edible");
  assert.equal(isEdibleItemName("a kelp frond"), true, "Kelp frond must offer Eat");

  // 84. Morgue gold must reconcile pocket gold with NetHack tombstone total gold including bagged coins (Bug #52)
  assert.equal(
    resolveMorgueGold(92, "3075 Au"),
    3075,
    "Tombstone total gold must take precedence over pocket-only gold",
  );
  assert.equal(resolveMorgueGold(500, "200 Au"), 500, "Pocket gold is preserved if higher than tombstone fallback");
  assert.equal(resolveMorgueGold(42, undefined), 42, "Missing tombstone gold falls back cleanly to pocket gold");

  // 85. Vertically adjacent monsters must tuck HP bar and Zzz/RUN tags inside their own tile instead of stamping over the sprite directly north (Bug #53)
  const clearNorthHud = computeMonsterHudAnchor(200, 6, false);
  assert.ok(
    clearNorthHud.barY < 200 && clearNorthHud.tagBaseline === "bottom",
    "Clear north cell keeps floating HP bar and tag above the tile",
  );
  const packedNorthHud = computeMonsterHudAnchor(200, 6, true);
  assert.ok(
    packedNorthHud.barY >= 200 &&
      packedNorthHud.tagY >= packedNorthHud.barY + 6 &&
      packedNorthHud.tagBaseline === "top",
    "Occupied north cell tucks HP bar and status tags inside the monster's own tile",
  );

  // 86. Generated per-monster statue tile indices (1515..2310) must remap to base monster sprites (Bug #54)
  assert.equal(
    resolveDisplayTileId(1515, MG_FLAGS.STATUE, 1515),
    0,
    "Statue of male giant ant (1515) remaps to monster tile 0",
  );
  assert.equal(resolveDisplayTileId(1665, MG_FLAGS.STATUE, 1515), 150, "Generated monster statue index remaps cleanly");
  assert.equal(resolveDisplayTileId(1515, 0, 1515), 1515, "Non-statue decal tile 1515 is left untouched");
  assert.equal(resolveDisplayTileId(1267, MG_FLAGS.STATUE, 1515), 1267, "Generic object statue tile 1267 stays 1267");
  const CENTAUR_TILE_ID = 150;
  fakeMeta.tiles[CENTAUR_TILE_ID] = {
    id: CENTAUR_TILE_ID,
    x: 0,
    y: 0,
    sheet: "monsters",
    name: "forest centaur,male",
    light: null,
  };
  const statueCtx = buildTileContextActions(
    {
      x: 11,
      y: 10,
      seen: true,
      fgTile: 1515 + CENTAUR_TILE_ID,
      bgTile: FLOOR_ID,
      mgFlags: MG_FLAGS.STATUE,
      ttyChar: 96,
      color: 7,
      visible: true,
    },
    10,
    10,
    fakeMeta,
  );
  assert.equal(
    statueCtx.title,
    "Forest Centaur · Statue",
    "Right-clicking a generated monster statue resolves its clean species name + Statue tag",
  );

  // 87. Engraving refresh prompt must label No as Wipe & Rewrite and Yes as Append (Bug #57)
  assert.equal(ynChoiceLabel("n", "Do you want to add to the current engraving?"), "No (Wipe & Rewrite)");
  assert.equal(ynChoiceLabel("y", "Do you want to add to the current engraving?"), "Yes (Append)");

  // 88. HUD declutter: Hunger & Encumbrance live inside #status-panel and Settings live behind #btn-settings (Bug #56)
  const htmlSrc = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
  const topLeftSlice = htmlSrc.slice(htmlSrc.indexOf('id="top-left-bar"'), htmlSrc.indexOf('id="msg-panel"'));
  const statusPanelSlice = htmlSrc.slice(htmlSrc.indexOf('id="status-panel"'), htmlSrc.indexOf('id="touch-dpad"'));
  const dockSlice = htmlSrc.slice(htmlSrc.indexOf('id="dock-panel"'), htmlSrc.indexOf('id="modal-backdrop"'));
  assert.ok(!topLeftSlice.includes('id="hunger-pill"'), "Hunger gauge must no longer float in top-left bar");
  assert.ok(
    statusPanelSlice.includes('id="hunger-pill"') && statusPanelSlice.includes('id="cap-pill"'),
    "Hunger and encumbrance gauges live inside bottom-left #status-panel",
  );
  assert.ok(
    dockSlice.includes('id="btn-settings"') && !dockSlice.includes('id="btn-mode-crt"'),
    "Display and key toggles are consolidated behind #btn-settings",
  );

  // 89. Event Chronicle (#msg-panel) stays open by default while remaining collapsible
  const msgPanelTag = htmlSrc.match(/<section[^>]*id="msg-panel"[^>]*>/)?.[0] ?? "";
  assert.ok(
    msgPanelTag.includes('class="hud-card"') && !msgPanelTag.includes("hidden"),
    "Event Chronicle (#msg-panel) must be open by default",
  );

  // 90. Non-hero monster bubbles must lift clear above the hero or monsters inside their horizontal span on the north row
  assert.equal(
    computeBubbleLiftMult(10, 11, 12, 10, [{ x: 10, y: 12 }], 1, false),
    0.62,
    "Unobstructed monster bubble keeps compact 0.62 lift",
  );
  assert.ok(
    computeBubbleLiftMult(11, 11, 10, 10, [], 2, false) >= 1.8,
    "Monster bubble south-east of hero must lift clear so it never covers the hero sprite",
  );
  assert.ok(
    computeBubbleLiftMult(10, 10, 8, 12, [{ x: 12, y: 9 }], 3, false) >= 1.8,
    "Wide monster bubble must lift clear of monsters within its horizontal span on the row above",
  );

  // 91. Wide multi-chip #floor-bar must shift clear of monsters underneath its full horizontal footprint on the south row
  const wideLootClear = computeFloorBarPosition({
    heroScreenX: 640,
    heroScreenY: 410,
    tilePx: 48,
    barWidth: 480,
    barHeight: 40,
    viewportWidth: 1280,
    viewportHeight: 820,
    bottomSafe: 92,
    heroX: 10,
    heroY: 10,
    monsters: [{ x: 12, y: 11 }],
  });
  assert.ok(
    wideLootClear.top >= 410 + 48 * 1.5,
    `Wide floor bar (${wideLootClear.top}) must shift below south-row monster at x=heroX+2`,
  );

  // 92. Coalesced multiline bubble updates must re-run syncWorldBubbles(now) immediately to avoid 1-frame overlaps
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  const syncCallCount = (mainSrc.match(/syncWorldBubbles\(now\);/g) ?? []).length;
  assert.ok(
    syncCallCount >= 3,
    `Expected syncWorldBubbles(now) immediately after preamble replace, coalesce append, and push (found ${syncCallCount})`,
  );

  // 93. Quick-Belt must deprioritize emergency lizard corpse behind other safe food including other corpses (Bug #62)
  const lizardVsOtherCorpse = parseInventoryItems([
    {
      id: 0,
      accel: 0,
      tileId: 0,
      text: "Comestibles",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 1,
      accel: "a".charCodeAt(0),
      tileId: 0,
      text: "a lizard corpse",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 2,
      accel: "b".charCodeAt(0),
      tileId: 0,
      text: "a kobold corpse",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  assert.equal(
    selectQuickBeltItems(lizardVsOtherCorpse, "dwarf Valkyrie")[0]?.item.slot,
    "b",
    "Quick-Belt must prefer ordinary safe corpses over anti-stoning lizard corpse",
  );
  const lizardOnlyPack = parseInventoryItems([
    {
      id: 0,
      accel: 0,
      tileId: 0,
      text: "Comestibles",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
    {
      id: 1,
      accel: "a".charCodeAt(0),
      tileId: 0,
      text: "a lizard corpse",
      groupAcc: 0,
      attr: 0,
      op: WEB_OP.MENU_ITEM,
      winid: 1,
      color: 7,
      itemFlags: 0,
    },
  ]);
  assert.equal(
    selectQuickBeltItems(lizardOnlyPack, "dwarf Valkyrie")[0]?.item.slot,
    "a",
    "Quick-Belt may still offer lizard corpse when it is the only safe food left",
  );

  // 94. Transient 'Restoring save file...' bubble must not stay pinned after .nhsav load finishes (Bug #63)
  const restoreBubble = classifyMessageToWorldBubble("Restoring save file...", fakeMonSession, 1000, fakeMeta, null);
  assert.ok(restoreBubble);
  assert.equal(restoreBubble.persistent, false, "'Restoring save file...' must never be persistent");
  assert.equal(isStaleRestoreBubbleText("Restoring save file..."), true);
  assert.equal(isRestoreFinishedMessage("Velkommen Astrid, the dwarven Valkyrie, welcome back to NetHack!"), true);
  assert.equal(isRestoreFinishedMessage("You enter a damp corridor."), false);

  // 95. Hero world bubbles must lift clear above overhead status tags like HUNGRY / WEAK / TRAPPED (Bug #64)
  assert.equal(hasHeroOverheadStatusTag(0, 1), false, "Normal/Fed hero with no conditions has no overhead tag");
  assert.equal(hasHeroOverheadStatusTag(0, 2), true, "HUNGRY (uhs=2) draws an overhead status tag");
  assert.equal(hasHeroOverheadStatusTag(0x04000000, 1), true, "TRAPPED condition draws an overhead status tag");
  assert.ok(
    computeHeroBubbleLiftMult(10, 10, [], true) >= 1.32,
    "Hero bubble with overhead status tag must lift higher than default 0.96",
  );
  assert.ok(
    computeBubbleLiftMult(10, 10, 10, 10, [], 1, true, true) >= 1.32,
    "computeBubbleLiftMult must lift hero bubble clear of overhead status tags",
  );
  assert.equal(
    computeBubbleLiftMult(10, 10, 10, 10, [], 1, true, false),
    0.96,
    "Hero bubble without overhead tags keeps compact 0.96 lift",
  );

  // 96. Auto-Explore must skip tight diagonal squeezes when forbidDiagonalSqueeze is active (Bug #65)
  const squeezeCells = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
    x: i % MAP_COLS,
    y: Math.floor(i / MAP_COLS),
    seen: true,
    fgTile: STONE_ID,
    bgTile: STONE_ID,
    mgFlags: 0,
    ttyChar: 32,
    color: 7,
    visible: true,
  }));
  const setFloor = (x: number, y: number, seen = true) => {
    const c = squeezeCells[y * MAP_COLS + x];
    c.fgTile = FLOOR_ID;
    c.bgTile = FLOOR_ID;
    c.seen = seen;
  };
  setFloor(10, 10);
  setFloor(11, 11);
  setFloor(12, 11, false);
  assert.ok(
    findAutoExploreTarget(squeezeCells, { x: 10, y: 10 }, fakeMeta, undefined, false),
    "Unencumbered Auto-Explore may still consider diagonal stone squeeze",
  );
  assert.equal(
    findAutoExploreTarget(squeezeCells, { x: 10, y: 10 }, fakeMeta, undefined, true),
    null,
    "Overloaded/strict-diagonal Auto-Explore must skip tight diagonal squeezes instead of retrying forever",
  );

  // 97. .world-bubble CSS must keep width: max-content so edge-clamped teleport bubbles never squish and clip vertically (Bug #66)
  const cssSrc = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  const bubbleRule = cssSrc.match(/\.world-bubble\s*\{[^}]*\}/)?.[0] ?? "";
  assert.ok(
    bubbleRule.includes("width: max-content"),
    ".world-bubble must set width: max-content alongside max-width: 280px",
  );

  // 98. Dead-end Auto-Explore bubble must deduplicate via pushSyntheticHeroBubble instead of stacking 3x identical bubbles (Bug #67)
  assert.ok(
    !mainSrc.includes('text: "No unexplored floor visible — search walls or take stairs!"'),
    "Auto-Explore dead-end message must go through pushSyntheticHeroBubble so repeated presses replace instead of stacking",
  );

  // 99. Red naga and hatchling bespoke sprite branch must paint crimson/red, never bright green (Bug #68)
  const spriteSrc = fs.readFileSync(nodePath.resolve("scripts/bespoke_sprites.py"), "utf8");
  assert.ok(
    spriteSrc.includes('if "red naga" in low:') && spriteSrc.includes("(198, 48, 48)"),
    "scripts/bespoke_sprites.py must paint red naga / red naga hatchling crimson red",
  );

  // 100. Named empty wands must not waste a Quick-Belt slot (Bug #69)
  const wandBelt = selectQuickBeltItems(
    parseInventoryItems([
      {
        op: WEB_OP.MENU_ITEM,
        winid: 1,
        id: 0,
        accel: 0,
        groupAcc: 0,
        attr: 0,
        color: 7,
        itemFlags: 0,
        tileId: WEB_TILE_NONE,
        text: "Wands",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 1,
        id: 1,
        accel: "a".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 7,
        itemFlags: 0,
        tileId: 100,
        text: "a wand of cold (empty)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 1,
        id: 2,
        accel: "b".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 7,
        itemFlags: 0,
        tileId: 101,
        text: "a wand of light (0)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 1,
        id: 3,
        accel: "c".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 7,
        itemFlags: 0,
        tileId: 102,
        text: "a wand of digging (0:0)",
      },
      {
        op: WEB_OP.MENU_ITEM,
        winid: 1,
        id: 4,
        accel: "d".charCodeAt(0),
        groupAcc: 0,
        attr: 0,
        color: 7,
        itemFlags: 0,
        tileId: 103,
        text: "a wand of magic missile (0:4)",
      },
    ]),
  );
  assert.equal(wandBelt.length, 1, "Quick-Belt should pick only the charged wand");
  assert.equal(wandBelt[0].item.slot, "d", "Empty named wands ((empty), (0), :0)) must be skipped");

  // 101. Unlock/lock prompts default to Yes and cross-aligned altars promote Offer ahead of Pray (Bug #70)
  assert.ok(
    mainSrc.includes("resolveYnPreferredChoice(") &&
      resolveYnPreferredChoice("Unlock it with your key?", "n") === "y" &&
      resolveYnPreferredChoice("Lock it with your key?", "n") === "y" &&
      resolveYnPreferredChoice("Pick the lock?", "n") === "y",
    "Unlock/lock/pick-lock prompts must default focus to Yes",
  );
  assert.equal(
    isCrossAlignedAltar(ALTAR_FLAG.NEUTRAL, "Lawful"),
    true,
    "Neutral altar is cross-aligned for Lawful hero",
  );
  assert.equal(
    isCrossAlignedAltar(ALTAR_FLAG.CHAOTIC, "Lawful"),
    true,
    "Chaotic altar is cross-aligned for Lawful hero",
  );
  assert.equal(isCrossAlignedAltar(ALTAR_FLAG.LAWFUL, "Lawful"), false, "Lawful altar matches Lawful hero");
  assert.equal(
    isCrossAlignedAltar(ALTAR_FLAG.LAWFUL, ""),
    false,
    "Unknown hero alignment does not falsely trigger cross-aligned",
  );

  // 102. World bubbles intersecting open #msg-panel nudge cleanly right or below it (Bug #71)
  const msgPanelRect = { left: 12, top: 52, right: 402, bottom: 257 };
  const cleared = resolveBubbleCollisions(
    [{ id: 901, x: 200, y: 120, w: 180, h: 32, priority: 2, bornAt: 100 }],
    56,
    8,
    [msgPanelRect],
    1280,
  );
  const pos901 = cleared.get(901)!;
  const overlapsMsgPanel =
    pos901.x - 90 < msgPanelRect.right + 8 &&
    pos901.x + 90 > msgPanelRect.left - 8 &&
    pos901.y - 32 < msgPanelRect.bottom + 8 &&
    pos901.y > msgPanelRect.top - 8;
  assert.equal(overlapsMsgPanel, false, "World bubble intersecting open #msg-panel must be nudged clear of the panel");

  // 103. Death disclosure modal header uses resolveMorgueGold total gold (Bug #72)
  const disclosureBlock = mainSrc.slice(
    mainSrc.indexOf("const isDisclosure ="),
    mainSrc.indexOf("const isAddEngraving ="),
  );
  assert.ok(
    disclosureBlock.includes("resolveMorgueGold(gold, stoneInfo?.gold)") && disclosureBlock.includes("${totalGold} Au"),
    "Death disclosure prompt banner must display resolveMorgueGold totalGold including BoH coins",
  );

  // 104. Blindfold / Towel solely causing blindness offers Remove instead of Apply Unicorn Horn (Bug #73)
  const blindOnly = 0x00000002;
  const blindfoldCure = findStatusCureAction(blindOnly, false, [
    { slot: "u", name: "unicorn horn", text: "a blessed unicorn horn" },
    { slot: "b", name: "blindfold", text: "a blindfold (being worn)" },
  ]);
  assert.equal(blindfoldCure?.id, "remove_blindfold", "Wearing a blindfold alone should promote Remove Blindfold");
  assert.equal(blindfoldCure?.label, "Remove Blindfold");
  assert.equal(blindfoldCure?.act.keys, "Rb");

  const towelCure = findStatusCureAction(blindOnly, false, [
    { slot: "u", name: "unicorn horn", text: "an uncursed unicorn horn" },
    { slot: "t", name: "towel", text: "a towel (wrapped around your eyes)" },
  ]);
  assert.equal(towelCure?.label, "Remove Towel");
  assert.equal(towelCure?.act.keys, "Rt");

  const blindPlusConfused = findStatusCureAction(blindOnly | 0x00000008, false, [
    { slot: "u", name: "unicorn horn", text: "an uncursed unicorn horn" },
    { slot: "b", name: "blindfold", text: "a blindfold (being worn)" },
  ]);
  assert.equal(blindPlusConfused?.id, "apply_unihorn", "Blind + confused should still offer Apply Unicorn Horn");

  // 105. Tall hero bubbles lift extra clear of actors standing on heroY - 2 (Bug #74)
  assert.equal(
    computeBubbleLiftMult(10, 10, 10, 10, [{ x: 10, y: 8 }], 2, true, false, false),
    0.96,
    "Short bubbles keep normal lift when only heroY - 2 is occupied",
  );
  assert.ok(
    computeBubbleLiftMult(10, 10, 10, 10, [{ x: 10, y: 8 }], 2, true, false, true) >= 2.5,
    "Tall/multiline bubbles must lift clear of actors on heroY - 2",
  );
  assert.ok(
    mainSrc.includes('h > 42 || b.text.includes("\\n")'),
    "syncWorldBubbles must pass tall-bubble flag to computeBubbleLiftMult",
  );

  // 106. 0-HP corrosion/rust/rot/theft/attack messages abort queued rest (Bug #75)
  assert.equal(isRestHazardMessage("Your leather armor rots!"), true);
  assert.equal(isRestHazardMessage("The brown pudding corrodes your helm!"), true);
  assert.equal(isRestHazardMessage("The rust monster rusts your sword!"), true);
  assert.equal(isRestHazardMessage("The nymph steals your ring!"), true);
  assert.equal(isRestHazardMessage("The grid bug bites!"), true);
  assert.equal(isRestHazardMessage("The giant ant hits!"), true);
  assert.equal(isRestHazardMessage("Your scroll smoulders!"), true);
  assert.equal(isRestHazardMessage("You feel better."), false);
  assert.equal(
    getRestAbortReason({ hp: 50, peakHp: 50, uhs: 0, hostileNearby: false, hazardMessage: "Your armor rots!" }),
    "Hazard detected — rest paused.",
  );
  assert.equal(
    getRestAbortReason({ hp: 50, peakHp: 50, uhs: 0, hostileNearby: false, hazardMessage: "You wait calmly." }),
    null,
  );

  // 106b. Stacked cockatrice/cannibalistic corpses, locked door/chest unlocking, parser word boundaries, and tactical step near hostiles
  {
    assert.equal(isPetrifyingCorpseName("2 cockatrice corpses"), true);
    assert.equal(isPetrifyingCorpseName("2 chickatrice corpses"), true);
    assert.equal(isCannibalisticCorpseName("2 dwarf corpses", "dwarf Valkyrie"), true);
    assert.equal(isEdibleItemName("2 cockatrice corpses"), false);
    const stackedVerbs = buildVerbsForItem("Food", "2 cockatrice corpses", "g");
    assert.equal(stackedVerbs[0]?.label, "Wield", "Stacked cockatrice corpses must offer Wield, never Eat");
    const safeStacked = selectSafeMultiMenuIds(
      [
        { id: 1, text: "2 cockatrice corpses" },
        { id: 2, text: "a food ration" },
      ],
      false,
    );
    assert.deepEqual(safeStacked.safeIds, [2]);
    assert.equal(safeStacked.skippedHazardous, 1);

    // Unpaid container contents + greased/erosion before +N + word-boundary log/death classification
    const unpaidBag = parseItemDescription("a sack (contents, 150 zorkmids)");
    assert.equal(unpaidBag.unpaid, true);
    assert.equal(unpaidBag.price, 150);
    const greasedArmor = parseItemDescription("a blessed greased +2 silver dragon scale mail (being worn)");
    assert.equal(greasedArmor.enchant, "+2");
    assert.equal(classifyLogCategory("You see here a white potion."), "loot");
    assert.notEqual(classifyLogCategory("Your armor is rusting."), "combat");
    assert.equal(extractDeathCause(["The soldier misses!", "You quit."]), "You quit.");

    // Unidentified lamp + altar single Pray + headerless plural/priority categories
    assert.equal(findLightSourceSlot([{ slot: "c", text: "a lamp" }])?.slot, "c");
    const altarCell = { x: 10, y: 10, fgTile: FLOOR_ID, bgTile: FLOOR_ID, ttyChar: 95, color: 7, mgFlags: 0, seen: true, visible: true };
    const heroAltar = buildTileContextActions(altarCell, 10, 10, fakeMeta, 19 /* ALTAR */, 0);
    assert.equal(heroAltar.actions.filter((a) => a.extcmd === "pray").length, 1, "Altar hero menu must not duplicate Pray");
    assert.equal(classifyItemCategory("", "2 ruby potions"), "Potions");
    assert.equal(classifyItemCategory("", "a scroll of mail"), "Scrolls");
    assert.equal(classifyItemCategory("", "a pick-axe"), "Tools");
    assert.equal(classifyItemCategory("", "a meat ring"), "Food");

    // Locked door (credit card/lock pick/knock) & chest (key) clearing + tactical 1-step touch walk near hostiles
    assert.ok(mainSrc.includes("succeed in picking the lock"), "Credit card/lock pick must clear knownLockedDoors");
    assert.ok(mainSrc.includes("the door unlocks"), "Wand of opening/knock must clear knownLockedDoors");
    assert.ok(mainSrc.includes("unlock it|pick its lock"), "floor_unlock_box ynAuto must match lock pick prompt");
    assert.ok(mainSrc.includes("takeSingleTacticalStep"), "Tapping a corridor tile near hostiles must take 1 tactical step");
  }
});
