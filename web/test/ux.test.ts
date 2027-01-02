import assert from "node:assert/strict";
import fs from "node:fs";
import nodePath from "node:path";
import { ALTAR_FLAG, BL_COND_NAMES, BL_FIELD, LADDER_FLAG, MG_FLAGS, TERRAIN_TYP, WEB_MON, WEB_OP, WEB_REQ, WEB_TILE_NONE } from "../src/engine/protocol.ts";
import {
  buildLocalizedUrl,
  formatDisplayChargeBadge,
  formatDisplayHeroTitle,
  formatDisplayIntrinsicSource,
  formatDisplayItem,
  formatDisplayMisclickWarning,
  formatDisplayMonster,
  formatDisplayPriceId,
  formatDisplayReplayError,
  formatDisplayReplayProgress,
  formatDisplayStashSpot,
  getSupportedLocales,
  isLocalized,
  localizeGetlinAssist,
  registerLocalePack,
  resolveInitialLocale,
  setLocale,
  t,
  tf,
  tActionLabel,
  tAlignmentLabel,
  tAtlasFeature,
  tBranchName,
  tCanvasBounceWarning,
  tCanvasCallout,
  tCanvasHeroTag,
  tCanvasMonTag,
  tContextActionLabel,
  tCoopStatus,
  tCrystalBallLabel,
  tFloorLabel,
  tGearSlot,
  tIntrinsicLabel,
  tItemStatusTag,
  tMenuOptionLabel,
  tSpellSchool,
  tStatAbbrev,
  tVerbLabel,
} from "../src/i18n/index.ts";
import {
  koLocalePack,
  translateConductLineKo,
  translateDeathCauseKo,
  translateEngineMessageKo,
  translateEnginePromptKo,
  translateItemNameKo,
  translateLevelDescKo,
  translateMonsterNameKo,
  translateOverviewBranchKo,
  translateOverviewLevelKo,
  translateOverviewNoteKo,
  translatePrologueKo,
  translateSpellNameKo,
  translateTerrainNameKo,
  translateThreatProfileKo,
  withJosa,
} from "../src/i18n/locales/ko/index.ts";
registerLocalePack(koLocalePack);
import { buildCoopVisibleSnapshot, canCoopExecute, canCoopSuggest } from "../src/ui/coopClient.ts";
import { buildDirectorTimeline, classifyReplayBeat } from "../src/replay/director.ts";
import { computeExportVideoSize } from "../src/replay/exporter.ts";
import { Mp4VideoMuxer, buildAvcC, splitAnnexBNalus } from "../src/replay/mp4Muxer.ts";
import {
  ReplayRecorder,
  createReplaySessionView,
  reconstructSessionViewAt,
} from "../src/replay/recorder.ts";
import type { ReplayFrame } from "../src/replay/types.ts";
import {
  classifyZapTile,
  diffConditionMask,
  diffMonsterTelemetry,
  MAP_COLS,
  MAP_ROWS,
  NetHackBrowserSession,
  syncHeroTelemFromStatusField,
  type MapCell,
} from "../src/engine/session.ts";
import {
  buildVisibleScreenSnapshot,
  buildWaitOrSearchKeys,
  classifyTravelBlockMessage,
  findPathAStar,
  findAutoExploreTarget,
  findNearestSeenFeature,
  findReachableSeenFeature,
  getPathAbortReason,
  getRestAbortReason,
  hasAtomicPendingStep,
  hasNearbyLiveHostile,
  isCellWalkable,
  isDoorCell,
  isExploreInterestingCell,
  isMonsterHostileAt,
  resolveBlockedWalkMessage,
  isRestHazardMessage,
  isSokobanLikeLevel,
  isTelemetryMonsterRevealed,
  pickStruggleDirectionKey,
  shouldDeferPrefixedKey,
  shouldEmitTravelAbortBubble,
  snapToNearestWalkable,
} from "../src/engine/pathfinding.ts";
import {
  buildInventoryQuickUseYnAuto,
  buildTileContextActions,
  canOfferQuickElbereth,
  classifyFloorContainers,
  computeFloorBarPosition,
  describeAltar,
  isCrossAlignedAltar,
  resolveAltarFloorActionMode,
  resolveElberethPromptAutoResponse,
  filterPickableFloorItems,
  findAdjacentDisarmableTrap,
  findAdjacentKnownLockedDoor,
  findAdjacentStuckBoulder,
  findBoulderBreakerSlot,
  findLightSourceSlot,
  findStashBagSlot,
  findStatusCureAction,
  findUnlockToolSlot,
  FLOOR_EAT_YN_AUTO,
  hasNearbyShopkeeper,
  isHeroLevitating,
  shouldHideFloorBarForOverlay,
  summarizeUnpaidItems,
  updateFaceDirtyFromMessage,
} from "../src/ui/contextBubble.ts";
import {
  buildVerbsForItem,
  classifyItemCategory,
  findDuplicateItemSlots,
  isCannibalisticCorpseName,
  isEdibleItemName,
  isHeroWearingGloves,
  isPetrifyingCorpseName,
  parseInventoryItems,
  resolveSpriteIconTile,
  selectQuickBeltItems,
  selectSafeMultiMenuIds,
} from "../src/ui/inventory.ts";
import {
  classifyMessageToWorldBubble,
  coalesceCombatBubble,
  computeBubbleLiftMult,
  computeHeroBubbleLiftMult,
  computeMonsterHudAnchor,
  describeMovementRestriction,
  hasHeroOverheadStatusTag,
  isRestoreFinishedMessage,
  isStaleRestoreBubbleText,
  isWorldBubbleOutOfView,
  describeSilentZapOutcome,
  resolveBubbleCollisions,
} from "../src/ui/worldBubbles.ts";
import {
  classifyDoWhatOption,
  classifyEndgameDisclosureWindow,
  cleanMenuOption,
  extractDeathCause,
  extractFinalScore,
  formatBubbleText,
  formatTileTargetBannerText,
  clampUtf8Bytes,
  formatChargeBadge,
  formatItemStackLabel,
  formatLogLine,
  formatTileDisplayName,
  isAttributesWindow,
  isAutoFloorListWindow,
  isConductsWindow,
  isDiscoveriesWindow,
  isDoWhatMenuPrompt,
  isDungeonOverviewWindow,
  isEndgameDisclosurePrompt,
  isEngineNoiseMessage,
  isItemListWindowTitle,
  isSpellMenuPrompt,
  looksLikeItemLine,
  matchCachedShopFloorPrice,
  parseAttributesWindow,
  parseConductsWindow,
  parseDiscoveriesLines,
  parseDungeonOverviewWindow,
  parseGenocidedWindow,
  parseItemDescription,
  parseMorgueAttributes,
  rewriteIdentifyPrinv,
  parseShopFloorSaleMessage,
  parseSpellMenuRow,
  parseTextWindowContent,
  parseVanquishedWindow,
  parseYnPromptMeta,
  resolveDisplayTileId,
  resolveEffectiveHudHP,
  resolveYnPreferredChoice,
  shouldHideTerminalHint,
  shouldShowVanquishedCountBadge,
  stripKeyPrefix,
  translateModernTutorialText,
  upsertHallOfFameEntry,
  ynChoiceLabel,
} from "../src/ui/textParser.ts";
import { formatAscensionCrestLines } from "../src/ui/cinematics.ts";
import { buildGetlinAssist, findTileIdByName, resolveItemTileId, searchAllMonsters } from "../src/ui/getlinAssist.ts";
import {
  buildHoverPathPreview,
  clampCameraPanOffset,
  classifyCellHazard,
  isHoverPathAlignedWithHero,
  isMaskedTrapCell,
  resolveCellHazardTile,
  traceLineOfFire,
} from "../src/ui/tacticalOverlays.ts";
import {
  buildVisibleHostileChips,
  checkItemActionSafety,
  checkMapClickHazard,
  checkPrayerSafety,
  getMonsterThreatProfile,
} from "../src/ui/threatGuide.ts";
import { isImeComposingCommit, resolveEffectiveKey } from "../src/ui/keyboardIme.ts";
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
import {
  isAscensionNarration,
  isPrologueWindow,
  isTombstoneWindow,
  parseTombstoneData,
  resolveMorgueGold,
} from "../src/ui/cinematics.ts";
import type { AtlasMeta } from "../src/render/webgl2.ts";

function makeGrid(): MapCell[] {
  const cells: MapCell[] = [];
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      cells.push({
        x,
        y,
        fgTile: WEB_TILE_NONE,
        bgTile: WEB_TILE_NONE,
        ttyChar: 0,
        color: 7,
        mgFlags: MG_FLAGS.UNEXPL,
        seen: false,
        visible: false,
      });
    }
  }
  return cells;
}

const FLOOR_ID = 1291;
const WALL_ID = 1274;
const OPEN_DOOR_ID = 1285;
const CLOSED_DOOR_ID = 1287;
const FOUNTAIN_ID = 1313;
const BOULDER_ID = 1265;
const CHEST_ID = 1150;
const POTION_ID = 1088;
const FOOD_ID = 1010;
const KOBOLD_ID = 44;

const fakeMeta: AtlasMeta = {
  version: "test",
  atlasWidth: 2048,
  atlasHeight: 2048,
  tileSize: 24,
  pad: 2,
  stride: 28,
  cols: 73,
  tileCount: 1522,
  decalOffset: 1515,
  tiles: Array.from({ length: 1522 }, (_, id) => ({
    id,
    x: 0,
    y: 0,
    sheet: id < 789 ? "monsters" : id < 1272 ? "objects" : "other",
    name:
      id === FLOOR_ID
        ? "floor of a room"
        : id === WALL_ID
        ? "main walls horizontal"
        : id === OPEN_DOOR_ID
        ? "vertical open door"
        : id === CLOSED_DOOR_ID
        ? "vertical closed door"
        : id === FOUNTAIN_ID
        ? "fountain"
        : id === BOULDER_ID
        ? "boulder"
        : id === CHEST_ID
        ? "large box"
        : id === POTION_ID
        ? "ruby potion"
        : id === FOOD_ID
        ? "food ration"
        : id === KOBOLD_ID
        ? "kobold,male"
        : "stone",
    light: null,
  })),
};

// 1. A* pathfinding respects walls AND NetHack's no-diagonal doorway rule!
const cells = makeGrid();
const setTile = (x: number, y: number, fgTile: number, mgFlags = 0) => {
  const c = cells[y * MAP_COLS + x];
  c.fgTile = fgTile;
  c.bgTile = FLOOR_ID;
  c.seen = true;
  c.mgFlags = mgFlags;
};

// Small 5x3 room with an open doorway at (12, 5)
for (let y = 4; y <= 6; y++) {
  for (let x = 9; x <= 14; x++) {
    setTile(x, y, FLOOR_ID);
  }
}
// Wall column at x=12 except open doorway at (12, 5)
setTile(12, 4, WALL_ID);
setTile(12, 5, OPEN_DOOR_ID);
setTile(12, 6, WALL_ID);

const path = findPathAStar(cells, { x: 11, y: 4 }, { x: 13, y: 6 }, fakeMeta, false);
assert.ok(path.length >= 4, `Expected orthogonal doorway path, got length ${path.length}`);
// Must step orthogonally into (12, 5) via (11, 5) and exit orthogonally via (13, 5)
const doorStepIdx = path.findIndex((p) => p.x === 12 && p.y === 5);
assert.ok(doorStepIdx > 0, "Path must pass through open doorway (12,5)");
const beforeDoor = path[doorStepIdx - 1];
assert.equal(beforeDoor.y, 5, "Must enter doorway orthogonally (no diagonal squeeze)");

// 2. Auto-explore detects closed door frontier
setTile(14, 5, CLOSED_DOOR_ID);
const frontier = findAutoExploreTarget(cells, { x: 10, y: 5 }, fakeMeta);
assert.ok(frontier, "Expected auto-explore frontier target");

// 3. Context-aware tile bubbles
const closedDoorMenu = buildTileContextActions(cells[5 * MAP_COLS + 14], 13, 5, fakeMeta);
assert.equal(closedDoorMenu.title, "Closed Door");
assert.ok(closedDoorMenu.actions.some((a) => a.id === "open" && a.primary), "Closed door should offer Open as primary");
assert.ok(closedDoorMenu.actions.some((a) => a.id === "kick"), "Closed door should offer Kick");

setTile(11, 5, KOBOLD_ID);
const koboldMenu = buildTileContextActions(cells[5 * MAP_COLS + 11], 10, 5, fakeMeta);
assert.equal(koboldMenu.title, "kobold");
assert.ok(koboldMenu.actions.some((a) => a.id === "attack" && a.primary), "Adjacent kobold should offer Attack as primary");

// 4. Visual inventory categorization + valid verbs
const parsedInv = parseInventoryItems([
  { op: 0x0d, winid: 3, tileId: WEB_TILE_NONE, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "Weapons" },
  { op: 0x0d, winid: 3, tileId: 805, id: 97, accel: 97, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "a +1 dwarvish spear (weapon in right hand)" },
  { op: 0x0d, winid: 3, tileId: WEB_TILE_NONE, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "Potions" },
  { op: 0x0d, winid: 3, tileId: 1088, id: 98, accel: 98, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "a ruby potion" },
]);
assert.equal(parsedInv.length, 2);
assert.equal(parsedInv[0].category, "Weapons");
assert.equal(parsedInv[0].equipped, true);
assert.ok(parsedInv[0].verbs.some((v) => v.label === "Throw" && v.keys === "ta"));
assert.equal(parsedInv[1].category, "Potions");
assert.ok(parsedInv[1].verbs.some((v) => v.label === "Drink" && v.keys === "qb" && v.primary));

// 5. World-anchored message bubble pins boulder push failure directly over the boulder tile!
setTile(10, 6, BOULDER_ID);
const fakeSession = {
  heroX: 10,
  heroY: 5,
  cells,
  getCell: (x: number, y: number) => cells[y * MAP_COLS + x] || null,
} as unknown as import("../src/engine/session.ts").NetHackBrowserSession;
const boulderBubble = classifyMessageToWorldBubble(
  "You try to move the boulder, but in vain.",
  fakeSession,
  1000,
  fakeMeta,
  { x: 10, y: 6 }
);
assert.ok(boulderBubble, "Expected world bubble for failed boulder push");
assert.equal(boulderBubble.wx, 10);
assert.equal(boulderBubble.wy, 6, "Bubble should anchor directly over the boulder tile (10,6)");
assert.equal(boulderBubble.tone, "alert");

// 6. Routine pet-swap message stays in log (no bubble clutter during combat)
const swapBubble = classifyMessageToWorldBubble("You displaced your little dog.", fakeSession, 1000, fakeMeta, null);
assert.equal(swapBubble, null, "Routine pet displacement should stay in log instead of overlapping combat");

// 7. 2D AABB collision resolver separates overlapping bubbles cleanly
const resolved = resolveBubbleCollisions([
  { id: 1, x: 400, y: 300, w: 200, h: 36, priority: 3, bornAt: 1000 },
  { id: 2, x: 420, y: 295, w: 200, h: 36, priority: 1, bornAt: 900 },
]);
const p1 = resolved.get(1)!;
const p2 = resolved.get(2)!;
assert.equal(p1.y, 300, "Highest-priority combat bubble keeps exact tile anchor");
assert.ok(p2.y <= p1.y - 36 - 6, `Lower-priority bubble must shift cleanly above (p1.y=${p1.y}, p2.y=${p2.y})`);

// 8. Hunger fainting alert gets Priority 3 alert tone (never dropped by lower-priority messages)
const faintBubble = classifyMessageToWorldBubble("You faint from lack of food.", fakeSession, 1000, fakeMeta, null);
assert.ok(faintBubble, "Expected world bubble for hunger fainting");
assert.equal(faintBubble.priority, 3);
assert.equal(faintBubble.tone, "alert");
assert.equal(faintBubble.text, "Fainted — starving!");

// 9. Structured item & menu parser removes key prefixes and extracts BUC/enchant/charges/equipped
assert.equal(stripKeyPrefix("y - Yes, do a tutorial"), "Yes, do a tutorial");
assert.equal(shouldHideTerminalHint('Put "OPTIONS=!tutorial" in .nethackrc to skip this query.'), true);
const spear = parseItemDescription("a - a +1 dwarvish spear (weapon in right hand)");
assert.equal(spear.name, "Dwarvish Spear");
assert.equal(spear.enchant, "+1");
assert.equal(spear.statusTag, "Wielded");
assert.equal(spear.isEquipped, true);
const wand = parseItemDescription("c - an uncursed wand of striking (0:5)");
assert.equal(wand.name, "Wand of Striking");
assert.equal(wand.buc, "uncursed");
assert.equal(wand.charges, "0:5");
const tutOpt = cleanMenuOption("y - Yes, do a tutorial", false);
assert.equal(tutOpt.label, "Interactive Tutorial");
assert.equal(ynChoiceLabel("y", "Really save?"), "Save & Exit");
assert.equal(formatBubbleText("You try to move the boulder, but in vain."), "Boulder won't budge");

// 10. Direct C struct monster HP diffing emits exact numeric damage callouts
const prevMons = new Map([
  [101, { m_id: 101, x: 11, y: 5, level: 1, flags: 0, hp: 10, hpmax: 10, name: "kobold" }],
  [102, { m_id: 102, x: 9, y: 5, level: 2, flags: WEB_MON.TAME, hp: 12, hpmax: 12, name: "little dog" }],
]);
const callouts = diffMonsterTelemetry(prevMons, [
  { m_id: 101, x: 11, y: 5, level: 1, flags: 0, hp: 4, hpmax: 10, name: "kobold" },
  { m_id: 102, x: 9, y: 5, level: 2, flags: WEB_MON.TAME, hp: 9, hpmax: 12, name: "little dog" },
]);
assert.equal(callouts.length, 2);
assert.equal(callouts[0].text, "-6");
assert.equal(callouts[0].color, "#ff5a6e");
assert.equal(callouts[1].text, "-3");
assert.equal(callouts[1].color, "#ff9c42");

// 11. YN item-slot & force_invmenu option parsing (never falls back to bogus Yes/No!)
const dipPrompt = parseYnPromptMeta("What do you want to dip? [a-ce or ?*]", "");
assert.equal(dipPrompt.kind, "item");
assert.equal(dipPrompt.title, "What do you want to dip?");
assert.ok(dipPrompt.allowedSlots?.has("a") && dipPrompt.allowedSlots?.has("b") && dipPrompt.allowedSlots?.has("c") && dipPrompt.allowedSlots?.has("e"));
assert.equal(dipPrompt.allowAll, true);
const qtyPrompt = parseYnPromptMeta("Split off how many?", "");
assert.equal(qtyPrompt.kind, "number");
const listAllOpt = cleanMenuOption("(list everything)", false);
assert.equal(listAllOpt.label, "Show All Items in Pack");

// 12. Direction prompts via WEB_REQ_YN, engine sysconf noise filtering, and RPG lore reflow
assert.equal(parseYnPromptMeta("In what direction?", "").kind, "direction");
assert.equal(parseYnPromptMeta("Loot in what direction?", "").kind, "direction");
assert.equal(isEngineNoiseMessage("MAXPLAYERS are set in sysconf file."), true);
const lore = parseTextWindowContent([
  "It is written in the Book of Tyr:",
  "    After the Creation, the cruel god Moloch rebelled",
  "    against the authority of Marduk the Creator.",
  "Your god Tyr seeks to possess the Amulet.",
]);
assert.equal(lore.title, "It is written in the Book of Tyr");
assert.equal(lore.mode, "prose");
assert.equal(lore.paragraphs.length, 2);

// 13. Genocide class/species & Wish visual assist pickers + dwarf self-genocide safety warning
const classGeno = buildGetlinAssist(
  "What class of monsters do you want to genocide? (or 'none' / '?' to see previous genocides)",
  "dwarf Valkyrie"
);
assert.equal(classGeno.kind, "genocide_class");
const lichOpt = classGeno.options.find((o) => o.value === "L");
assert.ok(lichOpt && lichOpt.label === "Liches", "Blessed genocide must offer Liches (L) with sprite assist");
const hOpt = classGeno.options.find((o) => o.value === "h");
assert.ok(hOpt && hOpt.danger, "Class 'h' must warn dwarven heroes against fatal self-genocide");

const speciesGeno = buildGetlinAssist("What type of monster do you want to genocide?", "dwarf Valkyrie");
assert.equal(speciesGeno.kind, "genocide_species");
assert.ok(speciesGeno.options.some((o) => o.value === "master mind flayer"));
assert.ok(speciesGeno.options.some((o) => o.value === "arch-lich"));
assert.ok(speciesGeno.options.some((o) => o.value === "nurse"));
assert.ok(searchAllMonsters(fakeMeta, "kobold").some((m) => m.value === "kobold"));

const wishAssist = buildGetlinAssist("For what do you wish?", "dwarf Valkyrie");
assert.equal(wishAssist.kind, "wish");
assert.ok(wishAssist.options.some((o) => o.value.includes("silver dragon scale mail")));

// 14. Post-death disclosure banner & cause-of-death extraction
assert.equal(isEndgameDisclosurePrompt("Do you want your possessions identified?"), true);
assert.equal(isEndgameDisclosurePrompt("Do you want to see your attributes?"), true);
assert.equal(ynChoiceLabel("q", "Do you want your possessions identified?"), "Open Full Morgue");
assert.equal(
  extractDeathCause(["You feel dead inside.", "You die..."]),
  "You feel dead inside. You die..."
);

// 15. Complete audit coverage: ESC-hidden YN stripping, container/ring/class labels, polymorph/music/write/vault/teleport/encyclopedia
const bagPrompt = parseYnPromptMeta("What do you want to do with the sack?", ":oibrs nq or ?\x1bx");
assert.equal(bagPrompt.kind, "choices");
assert.ok(!bagPrompt.choices.includes("x"), "Must strip hidden disabled keys after ESC (\\x1b)");
assert.ok(!bagPrompt.choices.includes(" "), "Must strip whitespace separators");
assert.equal(ynChoiceLabel("o", "What do you want to do with the sack?"), "Take Out");
assert.equal(ynChoiceLabel("i", "What do you want to do with the sack?"), "Put In");
assert.equal(ynChoiceLabel("r", "Which ring-finger, Right or Left?"), "Right Hand");
assert.equal(ynChoiceLabel("l", "Which ring-finger, Right or Left?"), "Left Hand");
assert.equal(ynChoiceLabel(")", "What type of object do you want to drop?"), "Weapons");
assert.equal(ynChoiceLabel("!", "What type of object do you want to drop?"), "Potions");
assert.equal(buildGetlinAssist("What tune are you playing? [5 notes, A-G]").kind, "music_tune");
assert.equal(buildGetlinAssist("Become what kind of monster? [type the name]").kind, "polyself");
assert.equal(buildGetlinAssist("What type of scroll do you want to write?").kind, "write_scroll");
assert.equal(buildGetlinAssist("To what level do you want to teleport?").kind, "level_teleport");
assert.equal(buildGetlinAssist('"Hello stranger, who are you?" -', "dwarf Valkyrie").kind, "vault_guard");
assert.equal(buildGetlinAssist("Specify what? (type the word)").kind, "encyclopedia");

// 16. Prayer feedback bubbles & prinv pickup prefix stripping ("f - a large box." -> "Picked up Large Box")
assert.equal(formatBubbleText("f - a large box."), "Picked up Large Box");
assert.equal(formatLogLine("f - a large box."), "Picked up Large Box");
const prayB = classifyMessageToWorldBubble("You feel that Tyr is pleased.", fakeSession, 1000, fakeMeta, null);
assert.ok(prayB && prayB.priority === 3 && prayB.tone === "lore", "Prayer blessing must show Priority 3 lore bubble");
const wrathB = classifyMessageToWorldBubble("Tyr is angry with you!", fakeSession, 1000, fakeMeta, null);
assert.ok(wrathB && wrathB.priority === 3 && wrathB.tone === "alert", "Divine wrath must show Priority 3 alert bubble");
const pickB = classifyMessageToWorldBubble("f - a large box.", fakeSession, 1000, fakeMeta, null);
assert.ok(pickB && pickB.text === "Picked up Large Box", "Pickup bubble must strip slot prefix cleanly");
const rustB = classifyMessageToWorldBubble("Your dwarvish spear rusts!", fakeSession, 1000, fakeMeta, null);
assert.ok(rustB && rustB.priority === 3 && rustB.tone === "alert", "Weapon rusting must show Priority 3 alert bubble");
assert.equal(isAutoFloorListWindow(["Things that are here:", "a food ration", "a dagger"]), true);
assert.equal(isAutoFloorListWindow(["Other things that are here:", "a key"]), true);
assert.equal(isAutoFloorListWindow(["It is written in the Book of Tyr:"]), false);

// 17. Chest / Large Box context menu offers Open / Loot, Check / Untrap, Force Lock, and Unlock!
setTile(12, 5, CHEST_ID);
const boxMenu = buildTileContextActions(cells[5 * MAP_COLS + 12], 10, 5, fakeMeta);
assert.equal(boxMenu.title, "Large Box");
assert.ok(boxMenu.actions.some((a) => a.id === "open_container" && a.primary && a.onArrive?.extcmd === "loot"));
assert.ok(boxMenu.actions.some((a) => a.id === "untrap_container"));
assert.ok(boxMenu.actions.some((a) => a.id === "force_container"));
assert.ok(boxMenu.actions.some((a) => a.id === "unlock_container"));

// 18. Container contents ("Contents of the large box:") & glyphless menu items resolve 24x24 sprites!
assert.equal(isItemListWindowTitle("Contents of the large box"), true);
assert.equal(looksLikeItemLine("an uncursed potion of healing"), true);
assert.equal(resolveItemTileId(fakeMeta, "an uncursed potion of healing"), POTION_ID);
assert.equal(resolveItemTileId(fakeMeta, "3 blessed food rations"), FOOD_ID);
assert.equal(resolveItemTileId(fakeMeta, "a large box"), CHEST_ID);

// 19. Frameless Cinematic Prologue & Carved Tombstone RIP parser
assert.equal(isPrologueWindow("It is written in the Book of Tyr"), true);
const ripLines = [
  "          ----------",
  "         /          \\",
  "        /    REST    \\",
  "       /   IN PEACE   \\",
  "      |     Astrid     |",
  "      |      42 Au     |",
  "      |   killed by a  |",
  "      |     kobold     |",
  "      |      2026      |",
];
assert.equal(isTombstoneWindow(ripLines), true);
const parsedStone = parseTombstoneData(ripLines, "Astrid", 0, "died", "Dlvl:3");
assert.equal(parsedStone.name, "Astrid");
assert.equal(parsedStone.gold, "42 Au");
assert.ok(parsedStone.causeLines.join(" ").includes("killed by a kobold"));

// 20. Pit, traps, movement restrictions, damage, and status-change alerts + BL_CONDITION bitmask diffing
for (const hazardMsg of [
  "You fall into a pit!",
  "You land on a set of sharp iron spikes!",
  "You are still in a pit.",
  "You crawl to the edge of the pit.",
  "A bear trap closes on your foot!",
  "You stumble into a spider web!",
  "A cloud of gas puts you to sleep!",
  "A trap door opens up under you!",
  "A rock falls on your head!",
  "You are grabbed by the gelatinous cube!",
  "You feel your life force draining away!",
]) {
  const b = classifyMessageToWorldBubble(hazardMsg, fakeSession, 1000, fakeMeta, null);
  assert.ok(b && b.priority === 3 && b.tone === "alert", `Hazard/restriction must show Priority 3 alert bubble: ${hazardMsg}`);
}
const condAlerts = diffConditionMask(0, 0x04000000 | 0x00000080, 10, 5);
assert.ok(condAlerts.some((c) => c.text === "TRAPPED!"), "BL_CONDITION Trapped bit must fire TRAPPED! callout");
assert.ok(condAlerts.some((c) => c.text === "FOOD POISON!"), "BL_CONDITION FoodPois bit must fire FOOD POISON! callout");

// 21. Invisible / blind / hidden hero tracking via HERO_TELEM (no MG_FLAGS.HERO glyph!) + pre-PUTSTR sync
let bubbleHeroX = -1;
const testSess = new NetHackBrowserSession({
  onUpdate() {},
  onMessage() {
    bubbleHeroX = testSess.heroX;
  },
  onPrompt() {},
  onCallout() {},
  onHeroStep() {},
  onExit() {},
  onError() {},
});
// First move via HERO_TELEM without any MG_FLAGS.HERO glyph (simulates invisible hero!)
testSess.applyEvents([
  { op: WEB_OP.PUTSTR, winid: 1, attr: 0, text: "You bump into a wall." },
  {
    op: WEB_OP.HERO_TELEM,
    ux: 25,
    uy: 11,
    uhs: 1,
    cap: 0,
    hp: 18,
    hpmax: 18,
    pw: 2,
    pwmax: 2,
    ac: 6,
    ulevel: 1,
    uhunger: 880,
    terrainTyp: 25,
    terrainFlags: 0,
    gold: 0,
    moves: 4,
  },
]);
assert.equal(testSess.heroX, 25, "Invisible hero X must update from HERO_TELEM even without MG_FLAGS.HERO");
assert.equal(testSess.heroY, 11, "Invisible hero Y must update from HERO_TELEM even without MG_FLAGS.HERO");
assert.equal(bubbleHeroX, 25, "PUTSTR bubble in the same flush must see updated heroX (25), not stale position");
// Teleport jump > 2 tiles snaps prevHeroX cleanly (no cross-map sliding)
assert.equal(testSess.prevHeroX, 25, "Large jump must snap prevHeroX to prevent sliding across map");

// 22. Stairs/level-transition bubbles dynamically follow hero onto the new floor!
const stairsB = classifyMessageToWorldBubble("You descend the stairs.", fakeSession, 1000, fakeMeta, null);
assert.ok(stairsB && stairsB.followHero === true, "Stair descent bubble must follow hero onto new floor coordinates");
const boulderStay = classifyMessageToWorldBubble(
  "You try to move the boulder, but in vain.",
  fakeSession,
  1000,
  fakeMeta,
  { x: 10, y: 6 }
);
assert.ok(boulderStay && !boulderStay.followHero, "World-object bubbles stay pinned to the object tile");

// 23. Beginning-to-Ascension QA regressions: altar alignment, item category word boundaries, assist sprites, Ascension narration
assert.equal(describeAltar(ALTAR_FLAG.LAWFUL | ALTAR_FLAG.SANCTUM), "Lawful High Altar");
assert.equal(describeAltar(ALTAR_FLAG.NEUTRAL | ALTAR_FLAG.SANCTUM), "Neutral High Altar");
assert.equal(describeAltar(ALTAR_FLAG.CHAOTIC), "Chaotic Altar");
assert.equal(classifyItemCategory("Wands", "a platinum wand"), "Wands", "platinum wand must never match food 'tin'");
assert.equal(classifyItemCategory("", "a platinum wand"), "Wands", "headerless platinum wand must classify as Wands");
assert.equal(classifyItemCategory("Weapons", "a +1 dwarvish spear"), "Weapons");
assert.equal(isAscensionNarration(["You ascend to the status of Demigoddess..."]), true);
assert.equal(isAscensionNarration(["Saving...", "Be seeing you..."]), false);
assert.equal(isAscensionNarration(["It is written in the Book of Tyr: your god seeks the Amulet."]), false);

// 24. Fountain direct drinking & persistent post-action message bubbles (e.g. rubbing a brass lantern)
assert.equal(ynChoiceLabel("y", "Drink from the fountain?"), "Drink from Fountain");
assert.equal(ynChoiceLabel("n", "Drink from the fountain?"), "Drink a Potion Instead");
const realAtlasPath = nodePath.resolve(process.cwd(), "web/public/assets/atlas.json");
const realAtlas = JSON.parse(fs.readFileSync(realAtlasPath, "utf8")) as AtlasMeta;
const realFountainTile = realAtlas.tiles.find((t) => t.name.toLowerCase() === "fountain");
assert.ok(realFountainTile, "atlas.json must contain fountain tile");
const fntCell = { ...cells[5 * MAP_COLS + 12], fgTile: realFountainTile.id, seen: true };
const fntMenu = buildTileContextActions(fntCell, 10, 5, realAtlas);
const fntDrink = fntMenu.actions.find((a) => a.id === "drink_fountain");
assert.ok(
  fntDrink && fntDrink.primary && fntDrink.onArrive?.ynAuto?.key === "y",
  "Fountain menu must offer 1-click Drink from Fountain that auto-confirms drinking from the fountain"
);
const rubBubble = classifyMessageToWorldBubble("Nothing happens.", fakeSession, 1000, fakeMeta, null);
assert.ok(
  rubBubble && rubBubble.persistent === true,
  "Post-action feedback like 'Nothing happens.' after rubbing a lantern must persist until dismissed or next move"
);
const petAmbient = classifyMessageToWorldBubble("Your kitten mews.", fakeSession, 1000, fakeMeta, null);
assert.ok(petAmbient && petAmbient.persistent === false, "Ambient pet barks remain non-persistent");

// 25. Simplified "Do what with ...?" item & container action menus (primary verbs first, TTY noise hidden, rare actions collapsed)
assert.equal(isDoWhatMenuPrompt("Do what with the scroll labeled KIRJE?"), true);
assert.equal(isDoWhatMenuPrompt("The large box is empty.  Do what with it?"), true);
assert.equal(classifyDoWhatOption("Read this scroll", "r", "Do what with the scroll?").tier, "primary");
assert.equal(classifyDoWhatOption("Quaff (drink) this potion", "q", "Do what with the potion?").label, "Drink Potion");
assert.equal(classifyDoWhatOption("Adjust inventory by assigning new letter", "i", "Do what with the scroll?").tier, "hide");
assert.equal(classifyDoWhatOption("Wield this item in your hands", "w", "Do what with the scroll?").tier, "more");
assert.equal(classifyDoWhatOption("Take something out", "o", "Do what with the large box?").tier, "primary");
assert.equal(classifyDoWhatOption("Both; take out, then put in", "b", "Do what with the large box?").tier, "more");
assert.equal(classifyDoWhatOption("Do nothing", "q", "Do what with the large box?").tier, "hide");

// 26. Visual Discoveries Codex parser & Bag 1-click Call/Name identification verb
const discoSample = [
  "Discoveries, by order of discovery within each class",
  "Weapons",
  "  * elven arrow (runed arrow)",
  "Scrolls",
  "  scroll of light (JUYED AWK YACC)",
  "Potions",
  "  potion of speed (black)",
];
assert.equal(isDiscoveriesWindow("Discoveries, by order of discovery within each class", discoSample), true);
const parsedDisco = parseDiscoveriesLines(discoSample);
assert.equal(parsedDisco.length, 3);
assert.equal(parsedDisco[0].roleKnown, true);
assert.equal(parsedDisco[1].category, "Scrolls");
assert.equal(parsedDisco[1].name, "Scroll of Light");
assert.equal(parsedDisco[1].appearance, "JUYED AWK YACC");
assert.equal(parsedDisco[1].roleKnown, false);
const potionBag = parseInventoryItems([
  { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 0xffff, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "Potions" },
  { op: WEB_OP.MENU_ITEM, winid: 2, tileId: POTION_ID, id: 9, accel: "g".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "a black potion" },
]);
assert.ok(potionBag[0].verbs.some((v) => v.label === "Call / Name" && v.keys === "Cog"));
assert.equal(
  buildGetlinAssist("What do you want to burn into the stairs here?").kind,
  "engrave",
  "Wand of Fire 'burn into' prompt must show Elbereth & wand-ID engraving presets"
);

// 27. Repeated blocked-movement explanation when Norep() silences bear trap / web / pit / overloaded messages
const bearTrapSession = {
  ...fakeSession,
  condMask: 0x04000000,
  messages: ["A bear trap closes on your foot!", "You are caught in a bear trap."],
  heroTelem: { cap: 0 },
} as unknown as NetHackBrowserSession;
const bearReason = describeMovementRestriction(bearTrapSession, fakeMeta);
assert.ok(bearReason && /bear trap/i.test(bearReason), "Blocked move in bear trap must explain why every time");

const overloadedSession = {
  ...fakeSession,
  condMask: 0,
  messages: [],
  heroTelem: { cap: 5 },
} as unknown as NetHackBrowserSession;
const overReason = describeMovementRestriction(overloadedSession, fakeMeta);
assert.ok(overReason && /overloaded/i.test(overReason), "Overloaded hero must explain why movement failed");

// 28. Modern-mode tutorial floor engraving translation (tut-1.lua / tut-2.lua)
assert.equal(
  translateModernTutorialText('You read: "Move around with h j k l".'),
  'You read: "Move around with WASD, Arrow keys, or click any tile".'
);
assert.equal(
  translateModernTutorialText('You read: "Pick up items with \',\'".'),
  'You read: "Pick up items with Space (or click Pick Up below your hero)".'
);
assert.equal(
  translateModernTutorialText('You read: "Use \'>\' to go down the stairs".'),
  'You read: "Stand on Stairs Down and press Space (Descend)".'
);
assert.equal(
  translateModernTutorialText('You read: "You loot containers with \'#loot\'".'),
  'You read: "Stand on a box or chest and press Space (Open / Loot)".'
);

for (const q of [
  "For what do you wish?",
  "What class of monsters do you want to genocide?",
  "What type of monster do you want to genocide?",
  "Become what kind of monster?",
  "What type of scroll do you want to write?",
  "What type of spellbook do you want to write?",
  "To what level do you want to teleport?",
  '"Hello stranger, who are you?" -',
]) {
  const assist = buildGetlinAssist(q, "dwarf Valkyrie");
  for (const opt of assist.options) {
    assert.notEqual(
      findTileIdByName(realAtlas, opt.spriteLookup),
      null,
      `Assist option "${opt.label}" spriteLookup "${opt.spriteLookup}" must resolve in atlas.json`
    );
  }
}

assert.equal(
  translateModernTutorialText('You read: "Use \'s\' to search for secret doors".'),
  'You read: "Press R (or click Search) a few times to search for secret doors".'
);

// 29. Wand zap feedback: action sounds unblocked, ambient chatter filtered, zap tiles & silent outcomes classified
const clickBubble = classifyMessageToWorldBubble("You hear a click.", fakeSession, 1000, fakeMeta);
assert.ok(clickBubble && /click/i.test(clickBubble.text), "Wand of opening/locking 'You hear a click.' must render a bubble");
const crumbleBubble = classifyMessageToWorldBubble("You hear a crumbling sound.", fakeSession, 1000, fakeMeta);
assert.ok(crumbleBubble && /crumbling/i.test(crumbleBubble.text), "Wand of striking 'You hear a crumbling sound.' must render a bubble");
const crackleBubble = classifyMessageToWorldBubble("You hear a crackling sound.", fakeSession, 1000, fakeMeta);
assert.ok(crackleBubble && /crackling/i.test(crackleBubble.text), "Elemental wand 'You hear a crackling sound.' must render a bubble");
assert.equal(
  classifyMessageToWorldBubble("You hear someone counting money.", fakeSession, 1000, fakeMeta),
  null,
  "Repetitive ambient dungeon chatter must stay out of floating bubbles"
);

assert.equal(classifyZapTile(1354)?.label, "bolt of fire");
assert.equal(classifyZapTile(1358)?.label, "bolt of cold");
assert.equal(classifyZapTile(1382)?.label, "digging beam");
assert.equal(classifyZapTile(1386)?.kind, "shield");
assert.equal(classifyZapTile(1445)?.kind, "explosion");
assert.equal(classifyZapTile(10), null);

const emptyMonMap = new Map();
assert.match(
  describeSilentZapOutcome(
    { dirKey: "l", hadBeam: false, beamLabel: null, heroX: 10, heroY: 10, levelEpoch: 1, monIdsBefore: new Set() },
    { heroX: 10, heroY: 10, levelEpoch: 1, monsters: emptyMonMap }
  ).text,
  /nothing obvious happens/i
);
assert.match(
  describeSilentZapOutcome(
    { dirKey: "l", hadBeam: true, beamLabel: "bolt of fire", heroX: 10, heroY: 10, levelEpoch: 1, monIdsBefore: new Set() },
    { heroX: 10, heroY: 10, levelEpoch: 1, monsters: emptyMonMap }
  ).text,
  /bolt of fire streaks out and fades/i
);
assert.match(
  describeSilentZapOutcome(
    { dirKey: null, hadBeam: false, beamLabel: null, heroX: 10, heroY: 10, levelEpoch: 1, monIdsBefore: new Set() },
    {
      heroX: 10,
      heroY: 10,
      levelEpoch: 1,
      monsters: new Map([[42, { m_id: 42, x: 11, y: 10, level: 1, flags: 0, hp: 5, hpmax: 5, name: "newt" }]]),
    }
  ).text,
  /A newt suddenly appears!/i
);
assert.match(
  describeSilentZapOutcome(
    { dirKey: ".", hadBeam: false, beamLabel: null, heroX: 10, heroY: 10, levelEpoch: 1, monIdsBefore: new Set() },
    { heroX: 40, heroY: 12, levelEpoch: 1, monsters: emptyMonMap }
  ).text,
  /teleport/i
);

// 30. Tutorial Kick Door & all floor engravings must NEVER truncate or misroute as object alerts
const classicKickEngr = 'You read: "This door is locked. Kick it with \'Ctrl-D\'".';
const classicKickBubble = classifyMessageToWorldBubble(classicKickEngr, fakeSession, 1000, fakeMeta);
assert.ok(classicKickBubble, "Classic kick-door engraving must produce a bubble");
assert.equal(classicKickBubble.tone, "lore", "Kick-door engraving must stay lore tone, not door alert");
assert.equal(
  classicKickBubble.text,
  classicKickEngr,
  "formatBubbleText must not truncate kick-door engraving to 'Door is locked'"
);

const modernKickEngr = translateModernTutorialText(classicKickEngr);
const modernKickBubble = classifyMessageToWorldBubble(modernKickEngr, fakeSession, 1000, fakeMeta);
assert.ok(modernKickBubble, "Modern kick-door engraving must produce a bubble");
assert.equal(modernKickBubble.tone, "lore");
assert.match(modernKickBubble.text, /This door is locked\. Try opening it, then press Space \(Kick Door\) or right-click it/);

const burnedEngrBubble = classifyMessageToWorldBubble(
  "Some text has been burned into the floor here.",
  fakeSession,
  1000,
  fakeMeta
);
assert.equal(burnedEngrBubble?.tone, "lore", "Burned floor engraving preamble must be lore, not fire alert");

// 31. Native Spell Cards, Unpaid Shop Tags, Attributes, Conducts, and Dungeon Overview parsers
assert.equal(isSpellMenuPrompt("Choose which spell to cast"), true);
assert.equal(isSpellMenuPrompt("Currently known spells"), true);
const spForce = parseSpellMenuRow("a - force bolt            1   attack         0%     100%");
assert.ok(spForce);
assert.equal(spForce.name, "Force Bolt");
assert.equal(spForce.level, 1);
assert.equal(spForce.energyCost, 5);
assert.equal(spForce.category, "Attack");
assert.equal(spForce.failPct, 0);
assert.equal(spForce.retentionPct, 100);
const spForgot = parseSpellMenuRow("b - healing               1   healing       25%  Forgotten");
assert.ok(spForgot);
assert.equal(spForgot.retentionPct, 0);
assert.equal(spForgot.retentionLabel, "Forgotten");

const unpaidPotion = parseItemDescription("a ruby potion (unpaid, 150 zorkmids)");
assert.equal(unpaidPotion.name, "Ruby Potion");
assert.equal(unpaidPotion.unpaid, true);
assert.equal(unpaidPotion.price, 150);

const forSaleScroll = parseItemDescription("a scroll labeled ZELGO MER (for sale, 80 zorkmids)");
assert.equal(forSaleScroll.unpaid, false);
assert.equal(forSaleScroll.price, 80);

const attrLines = [
  "Base Attributes:",
  "You are piously aligned.",
  "You are fire resistant.",
  "You are stealthy.",
];
assert.equal(isAttributesWindow(attrLines), true);
assert.equal(parseAttributesWindow(attrLines).sections[0].items.length, 3);

const conductLines = ["Voluntary challenges:", "You have never eaten anything.", "You have been an atheist."];
assert.equal(isConductsWindow(conductLines), true);
assert.equal(parseConductsWindow(conductLines).length, 2);

const overviewLines = [
  "The Dungeons of Doom",
  "  Level 1:  stairs up, general store",
  "  Level 2:  altar (lawful), fountain",
  "The Gnomish Mines",
  "  Level 5:  Minetown",
];
assert.equal(isDungeonOverviewWindow(overviewLines), true);
const parsedOv = parseDungeonOverviewWindow(overviewLines);
assert.equal(parsedOv.length, 2);
assert.equal(parsedOv[0].levels.length, 2);

assert.match(
  describeSilentZapOutcome(
    { source: "spell", dirKey: "l", hadBeam: false, beamLabel: null, heroX: 10, heroY: 10, levelEpoch: 1, monIdsBefore: new Set() },
    { heroX: 10, heroY: 10, levelEpoch: 1, monsters: emptyMonMap }
  ).text,
  /You cast the spell: nothing obvious happens/i
);

// 32. Exhaustive audit of EVERY floor engraving in upstream/nethack/dat/tut-1.lua & tut-2.lua
const tutDir = nodePath.resolve(process.cwd(), "upstream/nethack/dat");
const tutFiles = ["tut-1.lua", "tut-2.lua"].map((f) => fs.readFileSync(nodePath.join(tutDir, f), "utf8"));
const sampleKeyForCmd: Record<string, string> = {
  jump: "#jump", close: "c", kick: "Ctrl-D", glance: ";", search: "s", untrap: "#untrap",
  pickup: ",", wear: "W", wield: "w", takeoff: "T", read: "r", drop: "d", droptype: "D",
  throw: "t", fire: "f", quiver: "Q", wait: ".", loot: "#loot", tip: "#tip", zap: "z",
  run: "g", travel: "_", eat: "e", twoweapon: "#twoweapon", swap: "x", puton: "P",
  remove: "R", down: ">", up: "<", showspells: "+", cast: "Z", quaff: "q",
};
const extractedEngravings: string[] = [];
for (const src of tutFiles) {
  for (const m of src.matchAll(/des\.engraving\(\{[\s\S]*?text\s*=\s*([^\n]+?),\s*degrade/g)) {
    let expr = m[1].trim();
    expr = expr
      .replace(/"\s*\.\.\s*movekeys/g, 'h j k l"')
      .replace(/"\s*\.\.\s*diagmovekeys/g, 'y u b n"')
      .replace(/"\s*\.\.\s*(?:tut_key|nh\.eckey)\("([^"]+)"\)\s*\.\.\s*"/g, (_, k) => sampleKeyForCmd[k] || k)
      .replace(/"\s*\.\.\s*tut_ctrl_key\s*\.\.\s*"/g, "D")
      .replace(/\\"/g, '"');
    if (expr.startsWith('"') && expr.endsWith('"')) expr = expr.slice(1, -1);
    if (expr.length >= 3) extractedEngravings.push(expr);
  }
}
assert.ok(extractedEngravings.length >= 40, `Expected >=40 upstream tutorial engravings, found ${extractedEngravings.length}`);
for (const rawEngr of extractedEngravings) {
  const fullLine = `You read: "${rawEngr}".`;
  const modern = translateModernTutorialText(fullLine);
  const bubble = classifyMessageToWorldBubble(modern, fakeSession, 1000, fakeMeta);
  assert.ok(bubble, `Tutorial engraving dropped: ${modern}`);
  assert.equal(bubble.tone, "lore", `Tutorial engraving misrouted as ${bubble.tone}: ${modern}`);
  assert.equal(bubble.text, modern, `Tutorial engraving was unexpectedly truncated: ${modern} -> ${bubble.text}`);
  assert.doesNotMatch(
    modern,
    /'(?:Ctrl-D|\^D|,|#loot|#tip|#untrap|#jump|#twoweapon|h j k l|[cswWrtdDfQzg_exPR><+Zq])'/,
    `Modern tutorial engraving leaked raw TTY keystroke: ${modern}`
  );
}

// 33. Context-aware locked door detection, unlocking tool priority, and auto-pruning
assert.equal(
  findUnlockToolSlot([
    { slot: "a", name: "a +1 long sword" },
    { slot: "d", name: "a credit card" },
    { slot: "f", name: "a skeleton key" },
  ])?.slot,
  "f",
  "Skeleton key must take priority over credit card"
);
assert.equal(
  findUnlockToolSlot([
    { slot: "a", name: "a lock pick" },
    { slot: "b", name: "a credit card" },
  ])?.slot,
  "a",
  "Lock pick must take priority over credit card"
);
assert.equal(findUnlockToolSlot([{ slot: "a", name: "a food ration" }]), null);

setTile(14, 5, CLOSED_DOOR_ID);
const lockedSet = new Set<string>(["1:14,5"]);
const foundLocked = findAdjacentKnownLockedDoor(
  13,
  5,
  1,
  lockedSet,
  (x, y) => cells[y * MAP_COLS + x] || null,
  fakeMeta
);
assert.ok(foundLocked, "Adjacent known locked door must be detected");
assert.equal(foundLocked.dirKey, "l");
assert.equal(foundLocked.x, 14);
assert.equal(foundLocked.y, 5);

const lockedDoorMenuNoKey = buildTileContextActions(
  cells[5 * MAP_COLS + 14],
  13,
  5,
  fakeMeta,
  undefined,
  0,
  true,
  null
);
assert.equal(lockedDoorMenuNoKey.title, "Locked Door");
assert.equal(lockedDoorMenuNoKey.actions[0].id, "kick", "Known locked door without key must promote Kick Door first");
assert.equal(lockedDoorMenuNoKey.actions[0].primary, true);

const lockedDoorMenuWithKey = buildTileContextActions(
  cells[5 * MAP_COLS + 14],
  13,
  5,
  fakeMeta,
  undefined,
  0,
  true,
  { slot: "f", name: "skeleton key" }
);
assert.equal(lockedDoorMenuWithKey.actions[0].id, "unlock_door", "Known locked door with key must promote Unlock Door first");
assert.equal(lockedDoorMenuWithKey.actions[0].keys, "af");
assert.equal(lockedDoorMenuWithKey.actions[1].id, "kick");

// Once door opens/breaks down, findAdjacentKnownLockedDoor auto-prunes it
setTile(14, 5, FLOOR_ID);
assert.equal(
  findAdjacentKnownLockedDoor(13, 5, 1, lockedSet, (x, y) => cells[y * MAP_COLS + x] || null, fakeMeta),
  null
);
assert.equal(lockedSet.size, 0, "Resolved locked door must be pruned automatically");

// 34. All eight context-aware hero actions unit tests
// 34.1 Shopkeeper Pay Bill
const unpaidSum = summarizeUnpaidItems([
  { parsed: { unpaid: true, price: 150 }, text: "a ruby potion (unpaid, 150 zorkmids)" },
  { parsed: { unpaid: true, price: 80 }, text: "a scroll labeled ZELGO MER (unpaid, 80 zorkmids)" },
  { parsed: { unpaid: false, price: null }, text: "a food ration" },
]);
assert.equal(unpaidSum.count, 2);
assert.equal(unpaidSum.totalGold, 230);
assert.equal(hasNearbyShopkeeper(10, 10, [{ x: 12, y: 11, name: "shopkeeper Izchak" }]), true);
assert.equal(hasNearbyShopkeeper(10, 10, [{ x: 25, y: 10, name: "shopkeeper Izchak" }]), false);

// 34.2 & 34.3 Smart Containers & Altar Corpse Detection
const sackInfo = classifyFloorContainers([{ name: "an uncursed sack" }]);
assert.equal(sackInfo.hasSoftBag, true);
assert.equal(sackInfo.hasRigidContainer, false);
const chestCorpseInfo = classifyFloorContainers([{ name: "a large box" }, { name: "a kobold corpse" }]);
assert.equal(chestCorpseInfo.hasRigidContainer, true);
assert.equal(chestCorpseInfo.hasCorpse, true);

// 34.4 Unlit Room Lamp Toggle
assert.equal(
  findLightSourceSlot([
    { slot: "c", text: "c - an oil lamp" },
    { slot: "d", text: "d - a brass lantern" },
  ])?.slot,
  "d",
  "Brass lantern should take priority over oil lamp when unlit"
);
assert.equal(
  findLightSourceSlot([
    { slot: "c", text: "c - an oil lamp (lit)" },
    { slot: "d", text: "d - a magic lamp" },
  ])?.lit,
  true,
  "Already lit lamp should be returned first"
);
assert.equal(findLightSourceSlot([{ slot: "c", text: "c - a cursed oil lamp" }]), null);

// 34.5 Status Cure Shortcut (Wipe Face & Unicorn Horn)
assert.equal(findStatusCureAction(0x00000002, true, [])?.id, "wipe_face");
assert.equal(
  findStatusCureAction(0x00000008, false, [{ slot: "h", text: "h - an uncursed unicorn horn" }])?.id,
  "apply_unihorn"
);
assert.equal(
  findStatusCureAction(0x00000008, false, [{ slot: "h", text: "h - a cursed unicorn horn" }]),
  null,
  "Must never auto-suggest applying a cursed unicorn horn"
);
assert.equal(findStatusCureAction(0, false, [{ slot: "h", text: "h - a blessed unicorn horn" }]), null);

// 34.6 Stuck Boulder Breaker
assert.equal(
  findBoulderBreakerSlot([{ slot: "p", text: "p - a +0 pick-axe" }])?.commandKey,
  "a"
);
assert.equal(
  findBoulderBreakerSlot([{ slot: "z", text: "z - a wand of striking (0:5)" }])?.commandKey,
  "z"
);
assert.equal(
  findBoulderBreakerSlot([{ slot: "z", text: "z - a wand of striking (0:0)" }]),
  null,
  "Empty wand of striking must not be suggested"
);
const DART_TRAP_ID = 1351;
fakeMeta.tiles[DART_TRAP_ID] = { id: DART_TRAP_ID, x: 0, y: 0, sheet: "other", name: "dart trap", light: null };
setTile(12, 5, BOULDER_ID);
const stuckB = findAdjacentStuckBoulder(
  13,
  5,
  1,
  { levelEpoch: 1, x: 12, y: 5 },
  (x, y) => cells[y * MAP_COLS + x] || null,
  fakeMeta
);
assert.ok(stuckB && stuckB.dirKey === "h");
setTile(12, 5, FLOOR_ID);
assert.equal(
  findAdjacentStuckBoulder(13, 5, 1, { levelEpoch: 1, x: 12, y: 5 }, (x, y) => cells[y * MAP_COLS + x] || null, fakeMeta),
  null
);

// 34.7 Adjacent Disarmable Trap
setTile(13, 4, DART_TRAP_ID);
const adjTrap = findAdjacentDisarmableTrap(13, 5, (x, y) => cells[y * MAP_COLS + x] || null, fakeMeta);
assert.ok(adjTrap && adjTrap.dirKey === "k" && /dart trap/i.test(adjTrap.name));
setTile(13, 4, FLOOR_ID);

// 34.8 Encumbrance Relief Bag Priority
assert.equal(
  findStashBagSlot([
    { slot: "b", text: "b - a sack" },
    { slot: "c", text: "c - an uncursed bag of holding" },
  ])?.slot,
  "c",
  "Bag of holding must take priority over plain sack"
);
assert.equal(findStashBagSlot([{ slot: "b", text: "b - a cursed bag of holding" }]), null);

// 35. Regression tests for full Tutorial 1/2 & 13-Class Ascension QA findings
// 35.1 Spider web must trigger adjacent disarmable trap Untrap
const WEB_TRAP_ID = 1352;
fakeMeta.tiles[WEB_TRAP_ID] = { id: WEB_TRAP_ID, x: 0, y: 0, sheet: "other", name: "web", light: null };
setTile(13, 6, WEB_TRAP_ID);
const adjWeb = findAdjacentDisarmableTrap(13, 5, (x, y) => cells[y * MAP_COLS + x] || null, fakeMeta);
assert.ok(adjWeb && adjWeb.dirKey === "j" && /web/i.test(adjWeb.name), "Spider web must surface pre-aimed Untrap");
setTile(13, 6, FLOOR_ID);

// 35.2 extractDeathCause must filter wizard-mode score boilerplate & capture Ascension / Astral survival
assert.equal(
  extractDeathCause([
    "You offer the Amulet of Yendor to Anhur...",
    "You ascend to the status of Demigod...",
    "Since you were in wizard mode, the score list will not be checked.",
  ]),
  "You ascend to the status of Demigod..."
);
assert.match(
  extractDeathCause([
    "Manannan Mac Lir accepts your gift, and gains dominion over Lugh...",
    "Fortunately, Manannan Mac Lir permits you to live...",
    "Since you were in wizard mode, the score list will not be checked.",
  ]),
  /permits you to live/i
);

// 35.3 Container menu raw NetHack strings cleaned
assert.equal(
  classifyDoWhatOption("r - both reversed; put in, then take out", "r", "Do what with the large box?").label,
  "Put In, Then Take Out"
);
assert.equal(
  classifyDoWhatOption("s - stash one item into the large box", "s", "Do what with the large box?").label,
  "Stash One Item"
);

// 35.4 Spellbook verb & missile Quiver verb in Bag
const bookVerbs = buildVerbsForItem("Spellbooks", "a spellbook of light", "c");
assert.equal(bookVerbs[0].label, "Read Spellbook");
const arrowVerbs = buildVerbsForItem("Weapons", "12 +0 arrows", "d");
assert.ok(arrowVerbs.some((v) => v.label === "Quiver" && v.keys === "Qd"), "Missiles must offer Quiver verb");
const rockVerbs = buildVerbsForItem("Other", "15 rocks", "e");
assert.ok(rockVerbs.some((v) => v.label === "Quiver" && v.keys === "Qe"), "Rocks must offer Quiver verb");

// 36. Continuous Auto-Explore, boulder safety, and peaceful-monster awareness
setTile(11, 5, BOULDER_ID);
assert.equal(isCellWalkable(cells[5 * MAP_COLS + 11], fakeMeta, false), false, "Auto-travel must not walk into boulders");
assert.equal(isCellWalkable(cells[5 * MAP_COLS + 11], fakeMeta, true), true, "Explicit click on boulder may target it");
setTile(11, 5, FLOOR_ID);

const monsterCell = cells[5 * MAP_COLS + 12];
monsterCell.seen = true;
monsterCell.fgTile = 120;
monsterCell.mgFlags = 0;
assert.equal(isMonsterHostileAt(monsterCell, []), true, "Unknown monster defaults to hostile");
assert.equal(
  isMonsterHostileAt(monsterCell, [{ x: 12, y: 5, flags: WEB_MON.PEACEFUL }]),
  false,
  "Peaceful dwarf or shopkeeper must not block auto-explore"
);
assert.equal(
  isMonsterHostileAt(monsterCell, [{ x: 12, y: 5, flags: WEB_MON.TAME }]),
  false,
  "Tame pet must not block auto-explore"
);
monsterCell.fgTile = FLOOR_ID;

const ALTAR_ID = 1353;
fakeMeta.tiles[ALTAR_ID] = { id: ALTAR_ID, x: 0, y: 0, sheet: "other", name: "altar", light: null };
setTile(12, 5, ALTAR_ID);
assert.equal(isExploreInterestingCell(cells[5 * MAP_COLS + 12], fakeMeta, 0), true, "Continuous explore pauses on altar");
setTile(12, 5, FLOOR_ID);
assert.equal(isExploreInterestingCell(cells[5 * MAP_COLS + 12], fakeMeta, 0), false, "Continuous explore continues across plain floor");
assert.equal(isExploreInterestingCell(cells[5 * MAP_COLS + 12], fakeMeta, 1), true, "Continuous explore pauses on floor loot");

// 37. Locked chest detection via item name and one-click self Untrap
const lockedChestInfo = classifyFloorContainers([{ name: "a locked chest" }]);
assert.equal(lockedChestInfo.hasRigidContainer, true);
assert.equal(lockedChestInfo.hasLockedRigidContainer, true, "Locked chest name must trigger Unlock / Force Lock even across save reloads");
const unlockedChestInfo = classifyFloorContainers([{ name: "a chest" }]);
assert.equal(unlockedChestInfo.hasLockedRigidContainer, false);

const CHEST_TILE_ID = 1090;
fakeMeta.tiles[CHEST_TILE_ID] = { id: CHEST_TILE_ID, x: 0, y: 0, sheet: "objects", name: "chest", light: null };
setTile(14, 5, CHEST_TILE_ID);
const chestTileMenu = buildTileContextActions(cells[5 * MAP_COLS + 14], 13, 5, fakeMeta);
const untrapAct = chestTileMenu.actions.find((a) => a.id === "untrap_container");
assert.equal(untrapAct?.onArrive?.dirKey, ".", "Container Untrap must pre-aim self '.' without opening compass");
assert.ok(untrapAct?.onArrive?.ynAuto?.match.test("There is a chest here.  Check it for traps?"), "Container Untrap must auto-confirm trap check");
setTile(14, 5, FLOOR_ID);

// 38. Nearest seen feature travel (Stairs Down / Up) and minimap click snapping
const STAIRS_DOWN_ID = 1354;
fakeMeta.tiles[STAIRS_DOWN_ID] = { id: STAIRS_DOWN_ID, x: 0, y: 0, sheet: "other", name: "staircase down", light: null };
setTile(15, 5, STAIRS_DOWN_ID);
const foundStairs = findNearestSeenFeature(cells, { x: 10, y: 5 }, fakeMeta, "stairs_down");
assert.deepEqual(foundStairs, { x: 15, y: 5 }, "Must locate explored staircase down");
setTile(15, 5, FLOOR_ID);

// Clicking a wall next to seen floor on the compact minimap snaps to the nearest walkable floor
setTile(16, 5, WALL_ID);
setTile(15, 5, FLOOR_ID);
const snappedClick = snapToNearestWalkable(cells, { x: 16, y: 5 }, fakeMeta, 2);
assert.ok(snappedClick && snappedClick.x === 15 && snappedClick.y === 5, "Minimap click on wall must snap to adjacent floor");

// 39. findAutoExploreTarget respects doorway diagonal rules consistently with findPathAStar
const dCells: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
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
const setD = (x: number, y: number, tile: number) => {
  const c = dCells[y * MAP_COLS + x];
  c.seen = true;
  c.fgTile = tile;
  c.bgTile = tile;
};
setD(10, 5, OPEN_DOOR_ID);
setD(11, 5, FLOOR_ID);
setD(11, 4, FLOOR_ID); // diagonally adjacent to doorway (10,5), only reachable orthogonally via (11,5)
const expTarget = findAutoExploreTarget(dCells, { x: 10, y: 5 }, fakeMeta);
assert.ok(expTarget, "Must find reachable frontier through doorway");
const expPath = findPathAStar(dCells, { x: 10, y: 5 }, expTarget, fakeMeta, false);
assert.ok(expPath.length > 0, "Auto-Explore target from doorway must always have a valid A* path");

// 40. Floor items sitting on placeholder stone/unexplored bgTile must remain walkable for Auto-Explore & A*
const SHURIKEN_ID = 820;
const STONE_ID = 1469;
fakeMeta.tiles[SHURIKEN_ID] = { id: SHURIKEN_ID, x: 0, y: 0, sheet: "objects", name: "shuriken", light: null };
fakeMeta.tiles[STONE_ID] = { id: STONE_ID, x: 0, y: 0, sheet: "other", name: "stone", light: null };
const itemCorridorCell: MapCell = {
  x: 12,
  y: 5,
  seen: true,
  fgTile: SHURIKEN_ID,
  bgTile: STONE_ID,
  mgFlags: 0,
  ttyChar: 41,
  color: 7,
  visible: true,
};
assert.equal(
  isCellWalkable(itemCorridorCell, fakeMeta, false),
  true,
  "An item on placeholder stone bgTile must never block corridors for Auto-Explore or A*"
);

// 41. Item sitting inside an open doorway (flanked by walls) is still detected as a doorway so A* enters orthogonally
const doorGrid: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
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
const setDG = (x: number, y: number, fg: number, bg = fg) => {
  const c = doorGrid[y * MAP_COLS + x];
  c.seen = true;
  c.fgTile = fg;
  c.bgTile = bg;
};
setDG(10, 4, WALL_ID);
setDG(10, 6, WALL_ID);
setDG(9, 5, FLOOR_ID);
setDG(11, 5, FLOOR_ID);
setDG(11, 6, FLOOR_ID);
setDG(10, 5, SHURIKEN_ID, STONE_ID); // dagger/shuriken lying in the doorway
assert.equal(isDoorCell(doorGrid, 10, 5, fakeMeta), true, "Item flanked by N/S walls must be detected as a doorway");
const doorPath = findPathAStar(doorGrid, { x: 11, y: 6 }, { x: 9, y: 5 }, fakeMeta, false);
assert.ok(doorPath.length === 3 && doorPath[0].x === 11 && doorPath[0].y === 5, "A* must step orthogonally before entering item-covered doorway");

// 42. Out-of-LOS remembered peaceful monster cell must not trigger Auto-Explore hostile pause when live telemetry is active
const staleDwarfCell = cells[5 * MAP_COLS + 13];
staleDwarfCell.seen = true;
staleDwarfCell.fgTile = 120; // remembered dwarf behind a wall (absent from live MON_LIST)
staleDwarfCell.mgFlags = 0;
assert.equal(
  hasNearbyLiveHostile({ x: 10, y: 5 }, [], 7, cells, true),
  false,
  "Out-of-LOS remembered peaceful dwarf must not block Auto-Explore when MON_LIST telemetry is active"
);
assert.equal(
  hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 13, y: 5, flags: WEB_MON.PEACEFUL }], 7, cells, true),
  false,
  "Visible peaceful monster must not block Auto-Explore"
);
assert.equal(
  hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 13, y: 5, flags: 0 }], 7, cells, true),
  true,
  "Live visible hostile monster within radius must pause Auto-Explore"
);
assert.equal(
  hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 25, y: 5, flags: 0 }], 7, cells, true),
  false,
  "Distant hostile beyond radius must not pause Auto-Explore"
);
staleDwarfCell.fgTile = FLOOR_ID;

// 43. Non-edible items containing "orange" or "tin" must never show Eat or classify as Food
assert.equal(isEdibleItemName("an orange gem"), false, "Orange gem is not edible");
assert.equal(isEdibleItemName("an orange potion"), false, "Orange potion is not edible");
assert.equal(isEdibleItemName("a tin whistle"), false, "Tin whistle is not edible");
assert.equal(isEdibleItemName("a tinning kit"), false, "Tinning kit is not edible");
assert.equal(isEdibleItemName("an orange"), true, "Actual orange fruit is edible");
assert.equal(isEdibleItemName("a tin of spinach"), true, "Tin of spinach is edible");
assert.equal(isEdibleItemName("a food ration"), true, "Food ration is edible");
assert.equal(isEdibleItemName("a stone giant corpse"), true, "Corpse containing 'stone' is still edible");
assert.equal(classifyItemCategory("", "an orange gem"), "Other", "Headerless orange gem must not classify as Food");
assert.equal(classifyItemCategory("", "a tin whistle"), "Tools", "Headerless tin whistle must classify as Tools");

// 44. Auto-Explore skips known locked doors and avoids gas/vapor clouds
const CLOUD_ID = 1390;
fakeMeta.tiles[CLOUD_ID] = { id: CLOUD_ID, x: 0, y: 0, sheet: "other", name: "cloud", light: null };
const cloudCell: MapCell = {
  x: 12,
  y: 6,
  seen: true,
  fgTile: CLOUD_ID,
  bgTile: CLOUD_ID,
  mgFlags: 0,
  ttyChar: 35,
  color: 7,
  visible: true,
};
assert.equal(isCellWalkable(cloudCell, fakeMeta, false), false, "Auto-travel must avoid gas/vapor clouds");
assert.equal(isCellWalkable(cloudCell, fakeMeta, true), true, "Explicit click on cloud may still target it");

const lockGrid: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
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
const setLG = (x: number, y: number, tile: number) => {
  const c = lockGrid[y * MAP_COLS + x];
  c.seen = true;
  c.fgTile = tile;
  c.bgTile = tile;
};
setLG(10, 5, FLOOR_ID);
setLG(11, 5, CLOSED_DOOR_ID); // known locked door east of hero
setLG(9, 5, FLOOR_ID);
const exploreWithDoor = findAutoExploreTarget(lockGrid, { x: 10, y: 5 }, fakeMeta);
assert.deepEqual(exploreWithDoor, { x: 11, y: 5 }, "Auto-Explore targets unknown closed door first");
const exploreSkippingLock = findAutoExploreTarget(lockGrid, { x: 10, y: 5 }, fakeMeta, new Set(["11,5"]));
assert.deepEqual(exploreSkippingLock, { x: 9, y: 5 }, "Auto-Explore must skip known locked doors and continue to unexplored frontier");

// 45. Shop billing menu rows ("16 zm, a brass lantern") parse price into badge instead of "16× Zm, ..."
const billRow = parseItemDescription("16 zm, a brass lantern");
assert.equal(billRow.qty, 1, "Shop bill price must not be parsed as item quantity");
assert.equal(billRow.name, "Brass Lantern", "Shop bill item name must strip leading price prefix");
assert.equal(billRow.price, 16, "Shop bill price must populate price badge");
assert.equal(billRow.unpaid, true, "Shop bill row must mark unpaid");
const multiBillRow = parseItemDescription("200 zorkmids, 2 scrolls of identify");
assert.equal(multiBillRow.qty, 2);
assert.equal(multiBillRow.price, 200);
assert.equal(multiBillRow.name, "Scrolls of Identify");

// 46. Reinforcing an existing engraving ("add to the writing in the dust") keeps Elbereth quick-assist
const reinforceEngrave = buildGetlinAssist("What do you want to add to the writing in the dust here?");
assert.equal(reinforceEngrave.kind, "engrave", "Adding to dust writing must trigger engrave assist");
assert.ok(reinforceEngrave.options.some((o) => o.value === "Elbereth"), "Elbereth quick-button must appear when reinforcing");

// 47. Wait and Search prefix 'm' when a hostile is adjacent (NetHack 5.0.1 Elbereth resting)
assert.equal(buildWaitOrSearchKeys(".", false), ".");
assert.equal(buildWaitOrSearchKeys(".", true), "m.");
assert.equal(buildWaitOrSearchKeys("s", false), "s");
assert.equal(buildWaitOrSearchKeys("s", true), "ms");

// 48. A* penalizes tight wall/boulder diagonal squeezes (rounding corners cleanly) while still crossing legal diagonal corridors unless forbidden (Sokoban)
const cornerGrid: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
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
const setCG = (x: number, y: number, tile: number) => {
  const c = cornerGrid[y * MAP_COLS + x];
  c.seen = true;
  c.fgTile = tile;
  c.bgTile = tile;
};
// Layout:
//   (9,4)=floor  (10,4)=WALL
//   (9,5)=WALL   (10,5)=start
//   Detour south via (10,6)->(9,6)->(8,6)->(8,5)->(8,4)->(9,4)
setCG(10, 5, FLOOR_ID);
setCG(9, 4, FLOOR_ID);
setCG(9, 5, WALL_ID);
setCG(10, 4, WALL_ID);
assert.equal(
  findPathAStar(cornerGrid, { x: 10, y: 5 }, { x: 9, y: 4 }, fakeMeta, false, true).length,
  0,
  "A* must strictly block diagonal squeezes when forbidDiagonalSqueeze is enabled (e.g. Sokoban)"
);
assert.equal(
  findPathAStar(cornerGrid, { x: 10, y: 5 }, { x: 9, y: 4 }, fakeMeta).length,
  1,
  "A* may cross a sole legal diagonal corridor when no open detour exists"
);
setCG(10, 6, FLOOR_ID);
setCG(9, 6, FLOOR_ID);
setCG(8, 6, FLOOR_ID);
setCG(8, 5, FLOOR_ID);
setCG(8, 4, FLOOR_ID);
const detourPath = findPathAStar(cornerGrid, { x: 10, y: 5 }, { x: 9, y: 4 }, fakeMeta);
assert.equal(detourPath.length, 3, "A* must legally round the corner in 3 steps instead of squeezing diagonally");
assert.ok(
  !(detourPath[0].x === 9 && detourPath[0].y === 4),
  "First step must not jump diagonally across the blocked corner"
);

// 49. Struggle Free picks an open, monster-free walkable direction instead of hardcoding NW ('y')
const pitGrid: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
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
const setPG = (x: number, y: number, tile: number) => {
  const c = pitGrid[y * MAP_COLS + x];
  c.seen = true;
  c.fgTile = tile;
  c.bgTile = tile;
};
setPG(10, 5, FLOOR_ID); // hero in pit
setPG(9, 4, WALL_ID);   // NW wall (old hardcoded 'y' would bang into this forever!)
setPG(10, 4, WALL_ID);  // N wall
setPG(11, 4, WALL_ID);  // NE wall
setPG(9, 5, FLOOR_ID);  // W open
setPG(11, 5, FLOOR_ID); // E open
setPG(9, 6, FLOOR_ID);  // SW open ('b')
setPG(10, 6, FLOOR_ID); // S open
setPG(11, 6, FLOOR_ID); // SE open ('n')
assert.equal(
  pickStruggleDirectionKey(pitGrid, { x: 10, y: 5 }, fakeMeta, []),
  "b",
  "Struggle Free must pick an open diagonal ('b') when NW ('y') is a wall"
);
assert.equal(
  pickStruggleDirectionKey(pitGrid, { x: 10, y: 5 }, fakeMeta, [{ x: 9, y: 6, flags: WEB_MON.PEACEFUL }]),
  "n",
  "Struggle Free must avoid peaceful monsters when picking an escape tile"
);
setPG(9, 6, WALL_ID);
setPG(11, 6, WALL_ID);
assert.equal(
  pickStruggleDirectionKey(pitGrid, { x: 10, y: 5 }, fakeMeta, []),
  "h",
  "Struggle Free must fall back to an open orthogonal direction when all diagonals are walled"
);

// 50. Rest 15 Turns must allow resting at low HP (e.g. 11/56) and only abort with a message on fresh damage, hostiles, or hunger
assert.equal(
  getRestAbortReason({ hp: 11, peakHp: 11, uhs: 1, hostileNearby: false }),
  null,
  "Low starting HP must not block Rest 15 Turns"
);
assert.equal(
  getRestAbortReason({ hp: 14, peakHp: 18, uhs: 1, hostileNearby: false }),
  "Took damage — rest paused.",
  "Fresh HP drop during rest must abort with a clear message"
);
assert.equal(
  getRestAbortReason({ hp: 11, peakHp: 11, uhs: 1, hostileNearby: true }),
  "Hostile monster nearby — rest paused."
);
assert.equal(
  getRestAbortReason({ hp: 11, peakHp: 11, uhs: 3, hostileNearby: false }),
  "Too hungry to rest."
);

// 51. Broken / unlocked chest or large box clears locked state and restores Open / Loot
const brokenBoxInfo = classifyFloorContainers([{ name: "a broken large box" }]);
assert.equal(brokenBoxInfo.hasRigidContainer, true);
assert.equal(brokenBoxInfo.hasLockedRigidContainer, false);
assert.equal(brokenBoxInfo.hasUnlockedRigidContainer, true, "Broken box must clear cached locked-container state");
const unlockedChest2 = classifyFloorContainers([{ name: "an unlocked chest" }]);
assert.equal(unlockedChest2.hasUnlockedRigidContainer, true);

// 52. Quick-Belt skips blank/unlabeled scrolls, promotes throwables/quivered ammo, and formats "just misses" cleanly
const beltItems = parseInventoryItems([
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: WEB_TILE_NONE, text: "Weapons" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 1, accel: "d".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 100, text: "2 shuriken" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: WEB_TILE_NONE, text: "Comestibles" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 2, accel: "m".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 101, text: "2 food rations" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: WEB_TILE_NONE, text: "Scrolls" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 3, accel: "p".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 102, text: "an unlabeled scroll" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: WEB_TILE_NONE, text: "Potions" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 4, accel: "f".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 103, text: "a yellow potion" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: WEB_TILE_NONE, text: "Wands" },
  { op: WEB_OP.MENU_ITEM, winid: 1, id: 5, accel: "g".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 104, text: "a wand of cold" },
]);
const beltPicks = selectQuickBeltItems(beltItems);
assert.equal(beltPicks.length, 4);
assert.equal(beltPicks.some((p) => /unlabeled/i.test(p.item.text)), false, "Blank/unlabeled scroll must not waste a Quick-Belt Read slot");
assert.equal(beltPicks[3].tag, "Throw", "Shuriken should fill the 4th Quick-Belt slot when no readable scroll is carried");
assert.equal(formatBubbleText("The dog just misses!"), "Dog just missed", "Adverb 'just' must stay lowercase in miss bubbles");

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
assert.equal(isSokobanLikeLevel(sokoGrid, fakeMeta), true, "Must detect Sokoban puzzle levels with boulders and pits");
assert.equal(isSokobanLikeLevel(cells, fakeMeta), false, "Normal dungeon floor must not trigger Sokoban strict mode");
// Hero at (10,5) blocked east by boulder (11,5) and south by wall (10,6): must not squeeze diagonally to (11,6)
setSG(10, 4, WALL_ID);
setSG(9, 5, WALL_ID);
setSG(9, 6, WALL_ID);
assert.deepEqual(
  findPathAStar(sokoGrid, { x: 10, y: 5 }, { x: 11, y: 6 }, fakeMeta, false, isSokobanLikeLevel(sokoGrid, fakeMeta)),
  [],
  "Sokoban strict A* must refuse illegal diagonal squeezes between a boulder and a wall"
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
  "Boulders and iron chains must be excluded from floor Pick Up bar while statues and real items remain"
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
  "Morgue attributes must parse cleanly including percentile Strength"
);

// 56. Rapid Wait/Search presses beside a hostile must not clobber a pending 'm.'/'ms' action queue
assert.equal(shouldDeferPrefixedKey(1, "m."), true, "Must defer overlapping m. while previous m. is still pending");
assert.equal(shouldDeferPrefixedKey(0, "m."), false, "Must allow m. when action queue is empty");
assert.equal(shouldDeferPrefixedKey(1, "."), false, "Single-key wait does not use m prefix");

// 57. HUD HP normalizes to 0/hpMax during death disclosure prompt before C emits final bot()
assert.deepEqual(
  resolveEffectiveHudHP(6, 81, ["The Grey-elf hits!", "You die..."], "Do you want your possessions identified?"),
  [0, 81],
  "Death disclosure prompt must show 0/hpMax on HUD instead of stale pre-death HP"
);
assert.deepEqual(
  resolveEffectiveHudHP(45, 81, ["You ascend to the status of Demigod..."], "Do you want your possessions identified?"),
  [45, 81],
  "Ascension disclosure prompt must preserve live HP"
);
assert.deepEqual(
  resolveEffectiveHudHP(42, 81, ["You feel much better!"], "Do you want to quit?"),
  [42, 81],
  "Life-saved or quit prompt must preserve live HP"
);

// 58. Atomic follow-up keys after an 'm' prefix must shield actionQueue from keydown clearActionQueue()
assert.equal(hasAtomicPendingStep([]), false, "Empty queue has no atomic pending step");
assert.equal(hasAtomicPendingStep([{ atomic: false }]), false, "Normal queued steps are interruptible");
assert.equal(hasAtomicPendingStep([{ atomic: true }]), true, "Follow-up key after 'm' prefix must be shielded until flushed");

// 59. Disguised mimics (appearing as boulders/objects) and hidden hiders must not leak HP bars or hostile pauses
const mimicCell = cells[5 * MAP_COLS + 14];
mimicCell.seen = true;
mimicCell.fgTile = BOULDER_ID; // disguised as a boulder (>= 789)
mimicCell.mgFlags = 0;
assert.equal(isTelemetryMonsterRevealed(mimicCell), false, "Disguised mimic boulder must not count as a revealed monster");
assert.equal(
  hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 14, y: 5, flags: 0 }], 7, cells, true),
  false,
  "Disguised mimic must not spoil itself by pausing Auto-Explore or Rest"
);
mimicCell.fgTile = 210; // revealed giant mimic monster tile (< 789)
assert.equal(isTelemetryMonsterRevealed(mimicCell), true, "Revealed mimic must show HP bar and hostile telemetry");
assert.equal(
  hasNearbyLiveHostile({ x: 10, y: 5 }, [{ x: 14, y: 5, flags: 0 }], 7, cells, true),
  true,
  "Revealed mimic must trigger hostile awareness"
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
const NOOP_TEST_CB = {
  onUpdate() {},
  onPrompt() {},
  onCallout() {},
  onHeroStep() {},
  onExit() {},
  onError() {},
};
const idSession = new NetHackBrowserSession(NOOP_TEST_CB);
const idBubble = classifyMessageToWorldBubble("Identified Ring of Levitation", idSession, 100);
assert.ok(idBubble && idBubble.tone === "lore" && idBubble.text === "Identified Ring of Levitation", "Identify bubble must use lore tone");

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
assert.ok(cockatriceVerbs.some((v) => v.label === "Wield"), "Bag drawer should offer Wield on a carried cockatrice corpse");
const bareInv = parseInventoryItems([
  { id: 1, accel: "a".charCodeAt(0), tileId: 0, text: "a +1 dwarvish spear (weapon in hand)", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 2, accel: "b".charCodeAt(0), tileId: 0, text: "a pair of leather gloves", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
]);
assert.equal(isHeroWearingGloves(bareInv), false, "Unworn gloves in bag do not protect bare hands");
const glovedInv = parseInventoryItems([
  { id: 1, accel: "b".charCodeAt(0), tileId: 0, text: "a +0 pair of leather gloves (being worn)", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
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
  describeMovementRestriction(webTrapSession as unknown as NetHackBrowserSession, fakeMeta, false)?.includes("Stuck in a spider web"),
  "Caught by a spider web after failed untrap must surface Stuck in a spider web"
);

// 63. Missed venom splashes must not trigger Blinded Face / Wipe Face, and "already clean" must clear it
assert.equal(
  updateFaceDirtyFromMessage(false, "A splash of venom misses you."),
  false,
  "Missed venom splash must not set faceDirty"
);
assert.equal(
  updateFaceDirtyFromMessage(false, "The spitting cobra spits venom into your eyes!"),
  true,
  "Venom hitting eyes must set faceDirty"
);
assert.equal(
  updateFaceDirtyFromMessage(false, "The cream pie hits you in the face!"),
  true,
  "Cream pie hitting face must set faceDirty"
);
assert.equal(
  updateFaceDirtyFromMessage(true, "Your face is already clean."),
  false,
  "Already clean message must clear stuck faceDirty"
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
  { id: 1, accel: "q".charCodeAt(0), tileId: 0, text: "an apple", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 2, accel: "y".charCodeAt(0), tileId: 0, text: "4 elven daggers (at the ready)", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 3, accel: "f".charCodeAt(0), tileId: 0, text: "a yellow potion", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 4, accel: "g".charCodeAt(0), tileId: 0, text: "a wand of cold", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 5, accel: "m".charCodeAt(0), tileId: 0, text: "a scroll labeled LOREM IPSUM", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
]);
const readyBelt = selectQuickBeltItems(readyInv);
assert.ok(
  readyBelt.some((p) => p.item.slot === "y" && p.tag === "Fire" && p.keys === "f"),
  "At-the-ready elven daggers must appear on Quick-Belt with Fire hotkey"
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
  "Distant off-screen tile bubble must dismiss instead of clamping to edge"
);
assert.equal(
  isWorldBubbleOutOfView({ followHero: false, wx: 18, wy: 10 }, 15, 10, 740, 410, 1280, 820),
  false,
  "Nearby visible tile bubble remains displayed"
);
assert.equal(
  isWorldBubbleOutOfView({ followHero: true, wx: 50, wy: 10 }, 15, 10, 1275, 200, 1280, 820),
  false,
  "Hero-following bubbles are never dismissed as off-screen"
);
assert.equal(classifyTravelBlockMessage("You cannot pass that way."), "strict_diag");
assert.equal(classifyTravelBlockMessage("You are carrying too much to get through."), "abort");
assert.equal(classifyTravelBlockMessage("You see here a gold piece."), null);

// 67. Quick-Belt Food slot prefers safe ready-to-eat food over tripe rations and emergency corpses
const tripeInv = parseInventoryItems([
  { id: 1, accel: "u".charCodeAt(0), tileId: 0, text: "5 tripe rations", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 2, accel: "z".charCodeAt(0), tileId: 0, text: "a lizard corpse", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 3, accel: "C".charCodeAt(0), tileId: 0, text: "a slime mold", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
]);
const tripeBelt = selectQuickBeltItems(tripeInv);
assert.equal(tripeBelt[0]?.item.slot, "C", "Quick-Belt Food slot must pick Slime Mold over Tripe Rations and Lizard Corpse");

const tinOnlyInv = parseInventoryItems([
  { id: 1, accel: "u".charCodeAt(0), tileId: 0, text: "a tripe ration", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 2, accel: "v".charCodeAt(0), tileId: 0, text: "a tin of spinach", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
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
  null
);
assert.ok(trapDoorBubble, "Trap door message must produce a bubble");
assert.equal(trapDoorBubble.followHero, true, "Trap door bubble must follow hero across level transitions");
assert.equal(trapDoorBubble.tone, "alert");
assert.equal(
  isWorldBubbleOutOfView(trapDoorBubble, 30, 15, 1275, 200, 1280, 820),
  false,
  "Hero-following trap door bubble must not be dismissed as off-screen on the new floor"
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
  "Monster trap messages must never show Stuck/Struggle Free on the hero"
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
  "Hostile monster nearby — travel paused."
);
assert.equal(
  getPathAbortReason({ hp: 103, hpMax: 103, peakHp: 103, uhs: 2, hostileNearby: true, stopOnHostile: true, isExplore: true }),
  "Hostile monster nearby — Auto-Explore paused."
);
assert.equal(
  getPathAbortReason({ hp: 103, hpMax: 103, peakHp: 103, uhs: 3, hostileNearby: false, stopOnHostile: true }),
  "Weak from hunger — travel paused."
);
assert.equal(
  getPathAbortReason({ hp: 98, hpMax: 103, peakHp: 103, uhs: 1, hostileNearby: false, stopOnHostile: true }),
  "Took damage — travel paused."
);
assert.equal(
  getPathAbortReason({ hp: 103, hpMax: 103, peakHp: 103, uhs: 2, hostileNearby: false, stopOnHostile: true }),
  null,
  "Merely Hungry (uhs=2) with no hostile nearby must continue traveling cleanly"
);

// 72. Travel/Auto-Explore abort bubbles must not overwrite fresh NetHack trap/hazard hero bubbles
assert.equal(
  shouldEmitTravelAbortBubble("You fall into a pit! You land on a set of sharp iron spikes!", 120),
  false,
  "Fresh spiked pit message must not be overwritten by generic 'Took damage — Auto-Explore paused.'"
);
assert.equal(
  shouldEmitTravelAbortBubble(null, Infinity),
  true,
  "Silent hostile sighting with no active hero bubble must emit the travel-paused alert"
);
assert.equal(
  shouldEmitTravelAbortBubble("You fall into a pit!", 2500),
  true,
  "Stale hero bubble older than 1.8s may be replaced by a new travel abort alert"
);
assert.equal(
  shouldEmitTravelAbortBubble("Hostile monster nearby — Auto-Explore paused.", 200),
  true,
  "Previous synthetic travel-paused bubble may be updated cleanly"
);

// 73. Cannibalistic same-race corpses must never be promoted on Quick-Belt or offered as Floor Eat, and lifting messages strip slot prefixes
assert.equal(isCannibalisticCorpseName("a dwarf corpse", "dwarf Valkyrie"), true);
assert.equal(isCannibalisticCorpseName("a gnome corpse", "dwarf Valkyrie"), false);
assert.equal(isCannibalisticCorpseName("an elf lord corpse", "elf Ranger"), true);
assert.equal(isCannibalisticCorpseName("an orc corpse", "orc Barbarian"), false, "Orcs do not suffer cannibalism penalties");
assert.equal(isEdibleItemName("a dwarf corpse", "dwarf Valkyrie"), false);
assert.equal(isEdibleItemName("a giant ant corpse", "dwarf Valkyrie"), true);
const dwarfPack = parseInventoryItems([
  { id: 0, accel: 0, tileId: 0, text: "Comestibles", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 1, accel: "m".charCodeAt(0), tileId: 0, text: "a dwarf corpse", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 2, accel: "u".charCodeAt(0), tileId: 0, text: "2 tripe rations", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 3, accel: "z".charCodeAt(0), tileId: 0, text: "a lizard corpse", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
]);
const dwarfBelt = selectQuickBeltItems(dwarfPack, "dwarf Valkyrie");
assert.equal(dwarfBelt[0]?.item.slot, "u", "Quick-Belt must skip cannibalistic dwarf corpse and prefer non-corpse food");
assert.equal(
  selectQuickBeltItems([dwarfPack[0]], "dwarf Valkyrie").length,
  0,
  "Quick-Belt must omit the Food slot entirely when the only comestible is a cannibalistic corpse"
);
assert.equal(
  formatLogLine("You have trouble lifting m - a dwarf corpse."),
  "You have trouble lifting a dwarf corpse."
);
assert.equal(
  formatBubbleText("You have trouble lifting m - a dwarf corpse."),
  "You have trouble lifting a dwarf corpse."
);

// 74. Hover tooltips and right-click titles must never leak hidden unidentified-item identities from atlas.json
assert.equal(formatTileDisplayName("gray / luckstone", 1261), "Gray Stone");
assert.equal(formatTileDisplayName("gray / loadstone", 1262), "Gray Stone");
assert.equal(formatTileDisplayName("lamp / magic lamp", 1019), "Lamp");
assert.equal(formatTileDisplayName("bag / bag of holding", 1010), "Bag");
assert.equal(formatTileDisplayName("Amulet of Yendor / cheap plastic imitation of the Amulet of Yendor", 1003), "Amulet of Yendor");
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

// 75. Third-person monster trap/sleep/spell messages must anchor to the monster (or non-following tile) and never follow the hero
const fakeMonSession = {
  ...fakeSession,
  monsters: new Map([
    [1, { m_id: 1, x: 14, y: 11, name: "gnome", level: 1, hp: 6, hpmax: 6, flags: 0 }],
    [2, { m_id: 2, x: 16, y: 9, name: "gnomish wizard", level: 3, hp: 14, hpmax: 14, flags: 0 }],
  ]),
} as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
const gnomePit = classifyMessageToWorldBubble("The gnome falls into a pit!", fakeMonSession, 1000, fakeMeta, null);
assert.ok(gnomePit);
assert.equal(gnomePit.followHero, false, "Third-person monster pit fall must not follow the hero");
assert.equal(gnomePit.persistent, false, "Third-person monster pit fall must not persist across turns");
assert.equal(gnomePit.wx, 14);
assert.equal(gnomePit.wy, 11);
const wizSleep = classifyMessageToWorldBubble("The gnomish wizard suddenly falls asleep!", fakeMonSession, 1000, fakeMeta, null);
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
  "Dropping a different item on the same shop tile must not inherit the old item's cached price"
);
assert.equal(
  matchCachedShopFloorPrice(cachedCandles!, parseItemDescription("a candle")),
  null,
  "Changed stack size must not inherit the old stack's cached price"
);
assert.equal(
  matchCachedShopFloorPrice(cachedCandles!, parseItemDescription("3 candles (no charge)")),
  null,
  "Free/no-charge items must never inherit a shop price tag"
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
  `Floor bar (${combatFloorPos.top}) must clear the entire south-adjacent monster tile`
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
  `Near bottom edge, floor bar (${bottomEdgeCombatPos.top}) should shift above the hero rather than cover the south monster`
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
  "You have a little trouble lifting a jackal corpse."
);
assert.equal(
  formatBubbleText("You have a little trouble lifting g - a jackal corpse."),
  "You have a little trouble lifting a jackal corpse."
);
assert.equal(
  formatLogLine("You have much trouble removing b - a crystal plate mail."),
  "You have much trouble removing a crystal plate mail."
);
assert.equal(
  formatBubbleText("You have extreme difficulty lifting z - a heavy iron ball."),
  "You have extreme difficulty lifting a heavy iron ball."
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
  "Rust traps cannot be disarmed in NetHack and must not offer Untrap"
);
assert.equal(
  findAdjacentDisarmableTrap(10, 10, (x, y) => (x === 11 && y === 10 ? trapCellAt(FIRE_TRAP_ID) : null), fakeMeta),
  null,
  "Fire traps cannot be disarmed in NetHack and must not offer Untrap"
);
const disarmBear = findAdjacentDisarmableTrap(
  10,
  10,
  (x, y) => (x === 11 && y === 10 ? trapCellAt(BEAR_TRAP_ID) : null),
  fakeMeta
);
assert.ok(disarmBear && disarmBear.name === "Bear Trap", "Bear traps remain disarmable via one-press Untrap");

// 81. findUnlockToolSlot must recognize unidentified "key" as well as "skeleton key" (Bug #48)
const unidKey = findUnlockToolSlot([{ slot: "f", name: "Key", text: "f - a key" }]);
assert.deepEqual(unidKey, { slot: "f", name: "Key" }, "Unidentified skeleton key ('a key') must enable Unlock Door");
const monkeyFalsePos = findUnlockToolSlot([{ slot: "m", name: "Monkey Corpse", text: "m - a monkey corpse" }]);
assert.equal(monkeyFalsePos, null, "Word boundary must prevent false positives like 'monkey'");

// 82. Hero-anchored world bubbles must lift clear above monsters standing directly north of the hero (Bug #49)
assert.equal(
  computeHeroBubbleLiftMult(10, 10, [{ x: 10, y: 11 }, { x: 12, y: 9 }]),
  0.96,
  "Without a monster on the north-adjacent row, hero bubbles keep the compact 0.96 lift"
);
assert.ok(
  computeHeroBubbleLiftMult(10, 10, [{ x: 10, y: 9 }]) >= 1.8,
  "A monster directly north of the hero must lift hero bubbles clear of its sprite and HP bar"
);
assert.ok(
  computeHeroBubbleLiftMult(10, 10, [{ x: 11, y: 9 }]) >= 1.8,
  "A monster diagonally north-east of the hero must also lift hero bubbles clear"
);

// 83. Meatballs and meat rings must be recognized as edible floor/pack food (Bug #51)
assert.equal(isEdibleItemName("2 enormous meatballs"), true, "Enormous meatballs must offer Eat");
assert.equal(isEdibleItemName("a meatball"), true, "Meatball must offer Eat");
assert.equal(isEdibleItemName("a meat ring"), true, "Meat ring must not be rejected by jewelry 'ring' noun filter");
assert.equal(isEdibleItemName("a diamond ring"), false, "Actual rings remain non-edible");
assert.equal(isEdibleItemName("a kelp frond"), true, "Kelp frond must offer Eat");

// 84. Morgue gold must reconcile pocket gold with NetHack tombstone total gold including bagged coins (Bug #52)
assert.equal(resolveMorgueGold(92, "3075 Au"), 3075, "Tombstone total gold must take precedence over pocket-only gold");
assert.equal(resolveMorgueGold(500, "200 Au"), 500, "Pocket gold is preserved if higher than tombstone fallback");
assert.equal(resolveMorgueGold(42, undefined), 42, "Missing tombstone gold falls back cleanly to pocket gold");

// 85. Vertically adjacent monsters must tuck HP bar and Zzz/RUN tags inside their own tile instead of stamping over the sprite directly north (Bug #53)
const clearNorthHud = computeMonsterHudAnchor(200, 6, false);
assert.ok(clearNorthHud.barY < 200 && clearNorthHud.tagBaseline === "bottom", "Clear north cell keeps floating HP bar and tag above the tile");
const packedNorthHud = computeMonsterHudAnchor(200, 6, true);
assert.ok(packedNorthHud.barY >= 200 && packedNorthHud.tagY >= packedNorthHud.barY + 6 && packedNorthHud.tagBaseline === "top", "Occupied north cell tucks HP bar and status tags inside the monster's own tile");

// 86. Generated per-monster statue tile indices (1515..2310) must remap to base monster sprites (Bug #54)
assert.equal(resolveDisplayTileId(1515, MG_FLAGS.STATUE, 1515), 0, "Statue of male giant ant (1515) remaps to monster tile 0");
assert.equal(resolveDisplayTileId(1665, MG_FLAGS.STATUE, 1515), 150, "Generated monster statue index remaps cleanly");
assert.equal(resolveDisplayTileId(1515, 0, 1515), 1515, "Non-statue decal tile 1515 is left untouched");
assert.equal(resolveDisplayTileId(1267, MG_FLAGS.STATUE, 1515), 1267, "Generic object statue tile 1267 stays 1267");
const CENTAUR_TILE_ID = 150;
fakeMeta.tiles[CENTAUR_TILE_ID] = { id: CENTAUR_TILE_ID, x: 0, y: 0, sheet: "monsters", name: "forest centaur,male", light: null };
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
  fakeMeta
);
assert.equal(statueCtx.title, "Forest Centaur · Statue", "Right-clicking a generated monster statue resolves its clean species name + Statue tag");

// 87. Engraving refresh prompt must label No as Wipe & Rewrite and Yes as Append (Bug #57)
assert.equal(ynChoiceLabel("n", "Do you want to add to the current engraving?"), "No (Wipe & Rewrite)");
assert.equal(ynChoiceLabel("y", "Do you want to add to the current engraving?"), "Yes (Append)");

// 88. HUD declutter: Hunger & Encumbrance live inside #status-panel and Settings live behind #btn-settings (Bug #56)
const htmlSrc = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
const topLeftSlice = htmlSrc.slice(htmlSrc.indexOf('id="top-left-bar"'), htmlSrc.indexOf('id="msg-panel"'));
const statusPanelSlice = htmlSrc.slice(htmlSrc.indexOf('id="status-panel"'), htmlSrc.indexOf('id="touch-dpad"'));
const dockSlice = htmlSrc.slice(htmlSrc.indexOf('id="dock-panel"'), htmlSrc.indexOf('id="modal-backdrop"'));
assert.ok(!topLeftSlice.includes('id="hunger-pill"'), "Hunger gauge must no longer float in top-left bar");
assert.ok(statusPanelSlice.includes('id="hunger-pill"') && statusPanelSlice.includes('id="cap-pill"'), "Hunger and encumbrance gauges live inside bottom-left #status-panel");
assert.ok(dockSlice.includes('id="btn-settings"') && !dockSlice.includes('id="btn-mode-crt"'), "Display and key toggles are consolidated behind #btn-settings");

// 89. Event Chronicle (#msg-panel) stays open by default while remaining collapsible
const msgPanelTag = htmlSrc.match(/<section[^>]*id="msg-panel"[^>]*>/)?.[0] ?? "";
assert.ok(msgPanelTag.includes('class="hud-card"') && !msgPanelTag.includes("hidden"), "Event Chronicle (#msg-panel) must be open by default");

// 90. Non-hero monster bubbles must lift clear above the hero or monsters inside their horizontal span on the north row
assert.equal(
  computeBubbleLiftMult(10, 11, 12, 10, [{ x: 10, y: 12 }], 1, false),
  0.62,
  "Unobstructed monster bubble keeps compact 0.62 lift"
);
assert.ok(
  computeBubbleLiftMult(11, 11, 10, 10, [], 2, false) >= 1.8,
  "Monster bubble south-east of hero must lift clear so it never covers the hero sprite"
);
assert.ok(
  computeBubbleLiftMult(10, 10, 8, 12, [{ x: 12, y: 9 }], 3, false) >= 1.8,
  "Wide monster bubble must lift clear of monsters within its horizontal span on the row above"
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
  `Wide floor bar (${wideLootClear.top}) must shift below south-row monster at x=heroX+2`
);

// 92. Coalesced multiline bubble updates must re-run syncWorldBubbles(now) immediately to avoid 1-frame overlaps
const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
const syncCallCount = (mainSrc.match(/syncWorldBubbles\(now\);/g) ?? []).length;
assert.ok(
  syncCallCount >= 3,
  `Expected syncWorldBubbles(now) immediately after preamble replace, coalesce append, and push (found ${syncCallCount})`
);

// 93. Quick-Belt must deprioritize emergency lizard corpse behind other safe food including other corpses (Bug #62)
const lizardVsOtherCorpse = parseInventoryItems([
  { id: 0, accel: 0, tileId: 0, text: "Comestibles", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 1, accel: "a".charCodeAt(0), tileId: 0, text: "a lizard corpse", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 2, accel: "b".charCodeAt(0), tileId: 0, text: "a kobold corpse", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
]);
assert.equal(
  selectQuickBeltItems(lizardVsOtherCorpse, "dwarf Valkyrie")[0]?.item.slot,
  "b",
  "Quick-Belt must prefer ordinary safe corpses over anti-stoning lizard corpse"
);
const lizardOnlyPack = parseInventoryItems([
  { id: 0, accel: 0, tileId: 0, text: "Comestibles", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
  { id: 1, accel: "a".charCodeAt(0), tileId: 0, text: "a lizard corpse", groupAcc: 0, attr: 0, op: WEB_OP.MENU_ITEM, winid: 1, color: 7, itemFlags: 0 },
]);
assert.equal(
  selectQuickBeltItems(lizardOnlyPack, "dwarf Valkyrie")[0]?.item.slot,
  "a",
  "Quick-Belt may still offer lizard corpse when it is the only safe food left"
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
  "Hero bubble with overhead status tag must lift higher than default 0.96"
);
assert.ok(
  computeBubbleLiftMult(10, 10, 10, 10, [], 1, true, true) >= 1.32,
  "computeBubbleLiftMult must lift hero bubble clear of overhead status tags"
);
assert.equal(
  computeBubbleLiftMult(10, 10, 10, 10, [], 1, true, false),
  0.96,
  "Hero bubble without overhead tags keeps compact 0.96 lift"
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
  "Unencumbered Auto-Explore may still consider diagonal stone squeeze"
);
assert.equal(
  findAutoExploreTarget(squeezeCells, { x: 10, y: 10 }, fakeMeta, undefined, true),
  null,
  "Overloaded/strict-diagonal Auto-Explore must skip tight diagonal squeezes instead of retrying forever"
);

// 97. .world-bubble CSS must keep width: max-content so edge-clamped teleport bubbles never squish and clip vertically (Bug #66)
const cssSrc = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
const bubbleRule = cssSrc.match(/\.world-bubble\s*\{[^}]*\}/)?.[0] ?? "";
assert.ok(
  bubbleRule.includes("width: max-content"),
  ".world-bubble must set width: max-content alongside max-width: 280px"
);

// 98. Dead-end Auto-Explore bubble must deduplicate via pushSyntheticHeroBubble instead of stacking 3x identical bubbles (Bug #67)
assert.ok(
  !mainSrc.includes('text: "No unexplored floor visible — search walls or take stairs!"'),
  "Auto-Explore dead-end message must go through pushSyntheticHeroBubble so repeated presses replace instead of stacking"
);

// 99. Red naga and hatchling bespoke sprite branch must paint crimson/red, never bright green (Bug #68)
const spriteSrc = fs.readFileSync(nodePath.resolve("scripts/bespoke_sprites.py"), "utf8");
assert.ok(
  spriteSrc.includes('if "red naga" in low:') && spriteSrc.includes("(198, 48, 48)"),
  "scripts/bespoke_sprites.py must paint red naga / red naga hatchling crimson red"
);

// 100. Named empty wands must not waste a Quick-Belt slot (Bug #69)
const wandBelt = selectQuickBeltItems(
  parseInventoryItems([
    { op: WEB_OP.MENU_ITEM, winid: 1, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: WEB_TILE_NONE, text: "Wands" },
    { op: WEB_OP.MENU_ITEM, winid: 1, id: 1, accel: "a".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 100, text: "a wand of cold (empty)" },
    { op: WEB_OP.MENU_ITEM, winid: 1, id: 2, accel: "b".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 101, text: "a wand of light (0)" },
    { op: WEB_OP.MENU_ITEM, winid: 1, id: 3, accel: "c".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 102, text: "a wand of digging (0:0)" },
    { op: WEB_OP.MENU_ITEM, winid: 1, id: 4, accel: "d".charCodeAt(0), groupAcc: 0, attr: 0, color: 7, itemFlags: 0, tileId: 103, text: "a wand of magic missile (0:4)" },
  ])
);
assert.equal(wandBelt.length, 1, "Quick-Belt should pick only the charged wand");
assert.equal(wandBelt[0].item.slot, "d", "Empty named wands ((empty), (0), :0)) must be skipped");

// 101. Unlock/lock prompts default to Yes and cross-aligned altars promote Offer ahead of Pray (Bug #70)
assert.ok(
  mainSrc.includes("resolveYnPreferredChoice(") &&
    resolveYnPreferredChoice("Unlock it with your key?", "n") === "y" &&
    resolveYnPreferredChoice("Lock it with your key?", "n") === "y" &&
    resolveYnPreferredChoice("Pick the lock?", "n") === "y",
  "Unlock/lock/pick-lock prompts must default focus to Yes"
);
assert.equal(isCrossAlignedAltar(ALTAR_FLAG.NEUTRAL, "Lawful"), true, "Neutral altar is cross-aligned for Lawful hero");
assert.equal(isCrossAlignedAltar(ALTAR_FLAG.CHAOTIC, "Lawful"), true, "Chaotic altar is cross-aligned for Lawful hero");
assert.equal(isCrossAlignedAltar(ALTAR_FLAG.LAWFUL, "Lawful"), false, "Lawful altar matches Lawful hero");
assert.equal(isCrossAlignedAltar(ALTAR_FLAG.LAWFUL, ""), false, "Unknown hero alignment does not falsely trigger cross-aligned");

// 102. World bubbles intersecting open #msg-panel nudge cleanly right or below it (Bug #71)
const msgPanelRect = { left: 12, top: 52, right: 402, bottom: 257 };
const cleared = resolveBubbleCollisions(
  [{ id: 901, x: 200, y: 120, w: 180, h: 32, priority: 2, bornAt: 100 }],
  56,
  8,
  [msgPanelRect],
  1280
);
const pos901 = cleared.get(901)!;
const overlapsMsgPanel =
  pos901.x - 90 < msgPanelRect.right + 8 &&
  pos901.x + 90 > msgPanelRect.left - 8 &&
  pos901.y - 32 < msgPanelRect.bottom + 8 &&
  pos901.y > msgPanelRect.top - 8;
assert.equal(overlapsMsgPanel, false, "World bubble intersecting open #msg-panel must be nudged clear of the panel");

// 103. Death disclosure modal header uses resolveMorgueGold total gold (Bug #72)
const disclosureBlock = mainSrc.slice(mainSrc.indexOf("const isDisclosure ="), mainSrc.indexOf("const isAddEngraving ="));
assert.ok(
  disclosureBlock.includes("resolveMorgueGold(gold, stoneInfo?.gold)") && disclosureBlock.includes("${totalGold} Au"),
  "Death disclosure prompt banner must display resolveMorgueGold totalGold including BoH coins"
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
  "Short bubbles keep normal lift when only heroY - 2 is occupied"
);
assert.ok(
  computeBubbleLiftMult(10, 10, 10, 10, [{ x: 10, y: 8 }], 2, true, false, true) >= 2.5,
  "Tall/multiline bubbles must lift clear of actors on heroY - 2"
);
assert.ok(
  mainSrc.includes('h > 42 || b.text.includes("\\n")'),
  "syncWorldBubbles must pass tall-bubble flag to computeBubbleLiftMult"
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
  "Hazard detected — rest paused."
);
assert.equal(
  getRestAbortReason({ hp: 50, peakHp: 50, uhs: 0, hostileNearby: false, hazardMessage: "You wait calmly." }),
  null
);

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
  "Floor transitions must classify as milestone beats"
);
assert.equal(
  classifyReplayBeat(f0, { ...f0, seq: 2, turn: 102, hp: 18, hpMax: 100 }).beat,
  "clutch",
  "HP drops below 28% must classify as clutch beats"
);
assert.equal(
  classifyReplayBeat(f0, { ...f0, seq: 3, turn: 103, messages: ["From the murky depths, a hand reaches up to bless the sword — Excalibur!"] }).beat,
  "milestone",
  "Artifact forging messages must classify as milestone beats"
);
assert.equal(
  classifyReplayBeat(f0, { ...f0, seq: 4, turn: 104 }).beat,
  "rest",
  "Stationary silent wait turns must classify as rest"
);

const spamRun: ReplayFrame[] = [
  makeReplayFrame({ seq: 0, turn: 1, beat: "milestone", caption: "Entered Dlvl:14" }),
  ...Array.from({ length: 40 }, (_, i) => makeReplayFrame({ seq: i + 1, turn: 2 + i, beat: "rest", hp: 40 + i })),
  makeReplayFrame({ seq: 41, turn: 42, beat: "combat", caption: "You kill the wraith!" }),
];
const smartPlan = buildDirectorTimeline(spamRun, "smart", 30);
assert.ok(
  smartPlan.segments.length <= 10,
  `Smart pacing must collapse 40 rest turns into a compact glide (got ${smartPlan.segments.length} segments)`
);
assert.ok(
  smartPlan.segments[0].videoFrames >= 25,
  "Smart pacing must hold milestone frames for ~0.9s+ readability"
);
const rtPlan = buildDirectorTimeline(
  [makeReplayFrame({ seq: 0, dtMs: 10, beat: "walk" }), makeReplayFrame({ seq: 1, dtMs: 9000, beat: "walk" })],
  "realtime",
  30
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
const annexBFrame = new Uint8Array([
  0, 0, 0, 1, ...fakeSps,
  0, 0, 0, 1, ...fakePps,
  0, 0, 0, 1, ...fakeIdr,
]);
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
assert.ok(mp4Ascii.includes("moov") && mp4Ascii.includes("avc1") && mp4Ascii.includes("avcC"), "MP4 must include moov/avc1/avcC");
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
assert.equal(avccOut.byteLength - (mdatIdx + 4), avccPFrame.byteLength, "AVCC 393-byte sample must be preserved byte-for-byte");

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
    tiles: [
      { name: "dark part of a room" },
      { name: "stone" },
      { name: "boulder" },
    ],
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
    "Clicking solid stone while overloaded must not emit a boulder bubble"
  );
  // Clicking diagonal floor blocked by stone walls while overloaded must cite carrying weight, not boulders
  assert.equal(
    resolveBlockedWalkMessage(cells76, { x: 5, y: 5 }, { x: 6, y: 6 }, stoneMeta, {
      overloaded: true,
      strictOrSokoban: false,
    }),
    "Carrying too much to squeeze diagonally.",
    "Overloaded diagonal squeeze between walls must explain carrying weight instead of boulders"
  );
  // Clicking diagonal floor blocked by an actual boulder must still mention boulders
  setFloor(6, 5, 2); // boulder corner
  assert.equal(
    resolveBlockedWalkMessage(cells76, { x: 5, y: 5 }, { x: 6, y: 6 }, stoneMeta, {
      overloaded: true,
      strictOrSokoban: true,
    }),
    "Path blocked by boulders — push one to pass.",
    "Diagonal squeeze blocked by a real boulder must still mention boulders"
  );
}

// 113. Export video size caps 5K Retina canvases (e.g. 4988x2704) to H.264-safe even HD <= 1280x720
const retina5k = computeExportVideoSize(4988, 2704);
assert.ok(
  retina5k.width <= 1280 && retina5k.height <= 720,
  `5K Retina must cap to <= 1280x720 (got ${retina5k.width}x${retina5k.height})`
);
assert.equal(retina5k.width % 2, 0, "Export width must be even for H.264 4:2:0");
assert.equal(retina5k.height % 2, 0, "Export height must be even for H.264 4:2:0");
assert.deepEqual(
  computeExportVideoSize(1280, 720),
  { width: 1280, height: 720 },
  "Standard 1280x720 stays untouched"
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
    1280
  );
  const a = topRes.get(910)!;
  const b = topRes.get(911)!;
  const overlapTop =
    a.x - 120 < b.x + 120 &&
    a.x + 120 > b.x - 120 &&
    a.y - 36 < b.y &&
    a.y > b.y - 36;
  assert.equal(overlapTop, false, "Two bubbles hitting minTopY must separate horizontally or vertically without overlapping");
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
    "findNearestSeenFeature should still locate seen stairs even when walled off"
  );
  assert.equal(
    findReachableSeenFeature(cells80, { x: 5, y: 5 }, meta80 as never, "stairs_down"),
    null,
    "findReachableSeenFeature must hide Go to Stairs Down when no A* path exists"
  );
  // Open the wall -> stairs become reachable
  set80(8, 5, 1);
  assert.deepEqual(
    findReachableSeenFeature(cells80, { x: 5, y: 5 }, meta80 as never, "stairs_down"),
    { x: 9, y: 5 },
    "findReachableSeenFeature must expose Go to Stairs Down once an A* path exists"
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
    "Routine monster ground pickups belong in the open Event Chronicle rather than floating world bubbles"
  );
  assert.equal(
    classifyMessageToWorldBubble("The hobgoblin misses!", fakeMonSession, 1000, fakeMeta, null),
    null,
    "Routine monster misses stay in the Event Chronicle & MISS! callouts rather than stacking world bubbles"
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
  assert.ok(parsedWater.name.toLowerCase().includes("water"), `Called label must stay in item name (got ${parsedWater.name})`);
  const pickupLine = formatLogLine("p - 2 blessed potions called water.");
  assert.ok(pickupLine.toLowerCase().includes("water"), `Pickup line must preserve called label (got ${pickupLine})`);
}

// 123. Direction pad exposes clickable Down (>) and Up (<) vertical buttons for mouse-only digging/zapping (Bug #83)
assert.ok(
  mainSrc.includes('"Down (>)"') && mainSrc.includes('"Up (<)"'),
  "showDirectionPad must expose clickable Down (>) and Up (<) vertical direction buttons"
);

// 124. Tombstone metadata keeps Dlvl · Gold · Year on a single crisp non-wrapping line (Bug #85)
{
  const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  const metaRule = css.match(/\.tombstone-meta\s*\{[^}]*\}/)?.[0] ?? "";
  assert.ok(metaRule.includes("white-space: nowrap"), ".tombstone-meta must stay on one line without orphan year wrap");
}

// 125. Levitating heroes hide unreachable floor item, bag, and stair actions in #floor-bar (Bug #86)
{
  assert.equal(isHeroLevitating(0x00004000), true, "LEVITATION_MASK (0x4000) must report levitating");
  assert.equal(isHeroLevitating(0x00000002), false, "Blind-only condMask must not report levitating");
  assert.ok(
    mainSrc.includes("const levitating = isHeroLevitating(session.condMask);") &&
      mainSrc.includes("if (items.length > 0 && !levitating)"),
    "renderFloorContextBar must gate floor items, bags, and stair actions when levitating"
  );
}

// 126. Auto-Explore labels cleared floors with reachable stairs 'Floor Explored' and falls back to Stairs Up (Bug #87)
{
  assert.ok(
    mainSrc.includes('hasReachableDown || hasReachableUp ? "Floor Explored" : "Dead End"') &&
      mainSrc.includes('"Go to Stairs Up"'),
    "Auto-Explore stop bar must check stairs_up fallback and label reachable-stair floors 'Floor Explored'"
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
    "#floor-bar must stay hidden while a modal dialog is open"
  );
  assert.equal(
    shouldHideFloorBarForOverlay({
      directionPromptActive: false,
      tileTargetMode: false,
      contextMenuOpen: false,
      modalOpen: false,
    }),
    false,
    "#floor-bar must remain visible when no overlay or modal is open"
  );
  assert.ok(
    mainSrc.includes("floorBarEl.classList.remove(\"hidden\");\n  positionFloorBar();"),
    "renderFloorContextBar must call positionFloorBar() immediately after removing hidden class"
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
    "q"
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
  assert.ok(
    mainSrc.includes("ynAuto: FLOOR_EAT_YN_AUTO"),
    "floor_eat action must attach FLOOR_EAT_YN_AUTO"
  );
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
    "Do you want your possessions identified?"
  );
  assert.equal(hpDrown, 0);
  assert.equal(maxDrown, 136);
  const [hpDrownNoPrompt] = resolveEffectiveHudHP(
    99,
    136,
    ["The giant eel drowns you..."],
    null
  );
  assert.equal(hpDrownNoPrompt, 0);
  assert.ok(
    mainSrc.includes("if (isDisclosure) {\n        renderHud();"),
    "disclosure modal must refresh HUD HP immediately"
  );
}

// 132. Inline trailing prinv() echo ("You catch the dagger! s - a dagger.") strips slot prefix (Bug #94)
{
  assert.equal(formatBubbleText("You catch the dagger! s - a dagger."), "You catch the dagger!");
  assert.equal(formatLogLine("You catch the dagger! s - a dagger."), "You catch the dagger!");
  assert.equal(
    formatBubbleText("You catch the dagger! f - a blessed +2 dagger."),
    "You catch the dagger! Blessed +2 Dagger"
  );
  assert.equal(
    formatLogLine("You catch the potion! k - a blessed potion of healing."),
    "You catch the potion! Blessed Potion of Healing"
  );
  assert.equal(
    formatBubbleText("You read: \"a - Elbereth\"."),
    "You read: \"a - Elbereth\"."
  );
}

// 133. Petrification death ("You have turned to stone." / "You are a statue.") keeps HUD HP at 0/hpMax (Bug #95)
{
  const [hpStone, maxStone] = resolveEffectiveHudHP(
    99,
    136,
    ["Your limbs have turned to stone.", "You have turned to stone.", "You are a statue."],
    "Dungeon Messages"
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
  assert.ok(glSrc.includes('c.text === "SLAIN!" ? -fontPx * 0.65'), "SLAIN! must offset horizontally from damage callouts");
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
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes('if (low === "q" || key === "/")'), "Modern mode must open Actions palette on `/`");
}

// 139. Item-labeling GETLIN modals render recent Event Chronicle lines for naming context
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes('box.className = "modal-recent-log"'), "Item-labeling GETLIN must show recent events box");
  assert.ok(mainSrc.includes('t("recent_log.hdr", "Recent Events")'), "Recent events box must include clear header");
}

// 140. Post-death Replay Studio never strands the user on a dead canvas (backdrop click / Done / Escape return cleanly)
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes("replayBtn.onclick = () => showReplayModal(renderMorgueModal)"), "Morgue Replay button must pass returnTo callback");
  assert.ok(mainSrc.includes("else if (!session.running) showStartModal()"), "Closing Replay Studio after death must fall back to Start Modal if no returnTo");
  assert.ok(mainSrc.includes("if (ev.target === modalBackdropEl) closeReplay()"), "Clicking outside Replay Studio must invoke closeReplay cleanly");
}

// 141. Floor item bar uses frosted card polish, clickable item chips, and caps inline preview to 2 items + more pill
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  const cssSrc = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  assert.ok(mainSrc.includes("const maxPreview = 2;"), "Floor bar should cap inline preview chips to 2 items");
  assert.ok(mainSrc.includes("floor-chip clickable"), "Floor item chips should be clickable");
  assert.ok(mainSrc.includes("floor-more-pill"), "Overflow items should render as a compact +N more pill");
  assert.ok(cssSrc.includes("floorBarPopIn"), "Floor bar CSS should include subtle pop-in animation");
}

// 142. Post-death Morgue automatically harvests NetHack's identified possessions and container contents
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  const sessionSrc = fs.readFileSync(nodePath.resolve("web/src/engine/session.ts"), "utf8");
  assert.ok(sessionSrc.includes("finalIdentifiedItems"), "Session must store identified post-death inventory items");
  assert.ok(sessionSrc.includes("finalIdentifiedContainers"), "Session must store identified container contents");
  assert.ok(mainSrc.includes("collectingIdentifiedMorgue = true;"), "Opening Full Morgue must auto-collect identified possessions");
  assert.ok(mainSrc.includes("Identified Possessions ("), "Morgue must display identified possessions header when captured");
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
  assert.ok(sackVerbs.some((v) => v.label === "Rename" && v.keys === "CiH"), "Bag items must include 1-click Rename verb");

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
    "80 Au scroll at Ch 12 must deduce Enchant Armor / Remove Curse"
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
    "Discovered items and unlabeled Blank Paper must be filtered out while keeping legal surcharge matches (60 * 4/3 = 80)"
  );
  assert.equal(
    deducePriceCandidates("Scroll of Identify", 20, { charisma: 12 }),
    null,
    "Already formally identified items must not show Price ID pills"
  );
}

// 150. Hero Gear Paperdoll & Observed Intrinsics (strictly from equipped gear + messages)
{
  const inv = parseInventoryItems([
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 0xffff, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "Weapons" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 800, id: 1, accel: "a".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "a blessed rustproof +2 Excalibur (weapon in right hand)" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 0xffff, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "Armor" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 810, id: 2, accel: "b".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "an uncursed +0 shield of reflection (being worn)" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 811, id: 3, accel: "c".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "an uncursed +2 gray dragon scale mail (being worn)" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 812, id: 4, accel: "d".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "an uncursed +1 pair of speed boots (being worn)" },
  ]);
  const slots = buildHeroEquipmentSlots(inv);
  assert.equal(slots.find((s) => s.id === "weapon")?.item?.parsed.name, "Rustproof +2 Excalibur");
  assert.equal(slots.find((s) => s.id === "shield")?.item?.parsed.name, "Shield of Reflection");
  assert.equal(slots.find((s) => s.id === "armor")?.item?.parsed.name, "Gray Dragon Scale Mail");
  assert.equal(slots.find((s) => s.id === "boots")?.item?.parsed.name, "Pair of Speed Boots");
  assert.equal(slots.find((s) => s.id === "gloves")?.item, null);

  const intr = inferObservedIntrinsics(inv, 0x2000, ["You feel warm."]);
  const labels = intr.map((i) => i.label);
  assert.ok(labels.includes("Reflection") && labels.includes("Magic Res") && labels.includes("Very Fast") && labels.includes("Levitation") && labels.includes("Fire Res") && labels.includes("Drain Res"));
}

// 151. Interactive Dungeon Branch Atlas & Cross-Floor Stash Ledger
{
  const atlas = createEmptyAtlas("Astrid");
  assert.equal(classifyDungeonBranch("Dlvl:16"), "Main Dungeon");
  assert.equal(classifyDungeonBranch("Mines' End"), "Gnomish Mines");
  assert.equal(classifyDungeonBranch("Home 1"), "Quest");
  assert.equal(classifyDungeonBranch("Dlvl:25", "castle"), "Castle & Fort");

  updateAtlasLevelFeatures(atlas, "Dlvl:6", ["Altar", "Fountain"], 1200);
  recordContainerStash(atlas, "Dlvl:6", "Contents of the chest", ["2× Scrolls of Charging", "7× Candles"], 1205, { x: 20, y: 8 });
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
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    !mainSrc.includes("if (deadEndSearchPos && featureButtons.length === 0 && items.length === 0)"),
    "deadEndSearchPos floor-explored actions must not be suppressed when standing on floor items"
  );
  assert.ok(
    mainSrc.includes("if (deadEndSearchPos) {"),
    "deadEndSearchPos must surface Go to Stairs Down / Search Walls regardless of floor loot"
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

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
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
    "NPC-vs-NPC projectile misses belong in Event Chronicle, not overlapping world bubbles"
  );
  assert.equal(
    classifyMessageToWorldBubble("The knife hits the soldier.", fakeSession, 1000, fakeMeta, null),
    null,
    "NPC-vs-NPC projectile hits belong in Event Chronicle + damage callouts, not world bubbles"
  );
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes('prev.text = isReflectedHit ? "Reflected off your shield!" : bubble.text;'),
    "Reflected rays must replace preceding 'hits you!' text cleanly"
  );
}

// 155. Clean WASM worker shutdown on pagehide/beforeunload prevents tab reload hangs + `-` fingertip hotkey works in Modern mode
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes('window.addEventListener("pagehide", () => session.stop())'), "pagehide must terminate blocked WASM worker cleanly");
  assert.ok(mainSrc.includes('window.addEventListener("beforeunload", () => session.stop())'), "beforeunload must terminate blocked WASM worker cleanly");
  assert.ok(mainSrc.includes('(controlMode === "classic" || key === "-")'), "'-' fingertip/bare-hands shortcut must work in Modern SELECT_MENU");
}

// 156. Hero Gear Paperdoll recognizes left/right rings regardless of "hand" vs "finger" suffix (Sprint 33 QA)
{
  const inv = parseInventoryItems([
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 0xffff, id: 0, accel: 0, groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "Rings" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 850, id: 1, accel: "o".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "an uncursed +1 ring of gain strength (on left ring-finger)" },
    { op: WEB_OP.MENU_ITEM, winid: 2, tileId: 851, id: 2, accel: "O".charCodeAt(0), groupAcc: 0, attr: 0, color: 0, itemFlags: 0, text: "an uncursed ring of levitation (on right)" },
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
    null
  );
  assert.equal(
    classifyMessageToWorldBubble("A mysterious force prevents the black unicorn from teleporting!", fakeSession, 1000),
    null
  );
  const heroTp = classifyMessageToWorldBubble(
    "A mysterious force prevents you from teleporting!",
    fakeSession,
    1000
  );
  assert.ok(heroTp && heroTp.text.includes("prevents you from teleporting"), "Hero teleport-block alert must stay visible");
}

// 158. Duplicate bubble suppression & levitation read-only floor-bar preview wired in main.ts (Sprint 34 QA)
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes("const dupIdx = worldBubbles.findIndex("), "Identical floating bubbles must refresh in-place instead of stacking");
  assert.ok(mainSrc.includes('formatDisplayTerrain("Floating Above")'), "Levitating over floor items must show read-only Floating Above preview");
}

// 159. Floor-bar hidden when engulfed & shows honest 12+ count when floor telemetry hits 12-item cap (Sprint 37 QA)
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes("function isHeroEngulfed(") && mainSrc.includes('startsWith("swallow ")'), "Floor bar must hide while hero is engulfed");
  assert.ok(mainSrc.includes("const floorListCapped = session.floorItems.length >= 12;"), "Floor bar must detect 12-item telemetry cap");
  const htmlSrc = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
  assert.ok(htmlSrc.includes('rel="icon"'), "index.html must include inline favicon to avoid /favicon.ico 404 console errors");
  assert.ok(
    mainSrc.includes("const standaloneModal = modalVisible && (!session.currentReq || session.currentReq.reqType === WEB_REQ.POSKEY);"),
    "Escape inside focused standalone modal inputs (e.g. Dungeon Atlas Stash Search) must dismiss the modal"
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
    1280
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
    isMaskedTrapCell({ x: 5, y: 5, seen: true, visible: true, fgTile: 100, bgTile: 200, ttyChar: 41, color: 7, mgFlags: 0 }, meta),
    true
  );
  assert.equal(
    isMaskedTrapCell({ x: 5, y: 5, seen: true, visible: true, fgTile: 200, bgTile: 200, ttyChar: 94, color: 7, mgFlags: 0 }, meta),
    false
  );
  assert.equal(
    isMaskedTrapCell({ x: 5, y: 5, seen: true, visible: true, fgTile: 100, bgTile: 201, ttyChar: 41, color: 7, mgFlags: 0 }, meta),
    false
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
    1280
  );
  const a = resolved.get(1)!;
  const b = resolved.get(2)!;
  const overlapX = Math.min(a.x + 130, b.x + 130) - Math.max(a.x - 130, b.x - 130);
  const overlapY = Math.min(a.y, b.y) - Math.max(a.y - 42, b.y - 42);
  assert.ok(!(overlapX > 0 && overlapY > 0), `Two top-right bubbles must never overlap: a=(${a.x},${a.y}) b=(${b.x},${b.y})`);

  const fakeSession = {
    heroX: 16,
    heroY: 9,
    levelEpoch: 25,
    cells: [],
    getCell: () => undefined,
  } as unknown as Parameters<typeof classifyMessageToWorldBubble>[1];
  assert.equal(classifyMessageToWorldBubble("The mace welds itself to the sergeant's hand!", fakeSession, 1000), null);
  assert.equal(classifyMessageToWorldBubble("The umber hulk hurls a potion called sleeping!", fakeSession, 1000), null);

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(!mainSrc.includes('`+${items.length - maxPreview}+ more`'), "Floor bar overflow must not display double-plus '+10+ more'");
}

// 164. Parenthetical titleCase capitalization + Modern search hint + multi-select slot toggle (Sprint 47 QA)
{
  const parsedScare = parseItemDescription("a scroll called scare monster");
  assert.equal(parsedScare.name, "Scroll (Scare Monster)", "Parenthetical item labels must capitalize after '('");

  const searchHint = translateModernTutorialText(
    "You already found a monster. Use 'm' prefix to force another search."
  );
  assert.ok(!searchHint.includes("'m' prefix"), `Modern search hint should avoid TTY 'm' prefix jargon: ${searchHint}`);

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes('button[data-menu-id="${match.id}"]'),
    "Multi-select SELECT_MENU must toggle the checkbox button on slot-letter key press"
  );
}

// 165. GETLIN Enter submits tune modal instead of clicking piano-key or leaking ^M + Modern rest hint (Sprint 49 QA)
{
  const restHint = translateModernTutorialText(
    "Are you waiting to get hit? Use 'm' prefix to force a no-op (to rest)."
  );
  assert.ok(!restHint.includes("'m' prefix"), `Modern rest hint should avoid TTY 'm' prefix jargon: ${restHint}`);

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes('!focused.classList.contains("piano-key")'),
    "GETLIN Enter must never click a piano-key instead of submitting the typed musical tune"
  );
  assert.ok(
    mainSrc.includes("if (req.reqType === WEB_REQ.GETLIN)"),
    "Window keydown handler must intercept GETLIN Enter/Escape instead of leaking ^M to POSKEY"
  );
}

// 166. Levitating heroes retain the Stairs Up / Ascend floor action bar while still suppressing floor pickups (Sprint 50 QA)
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes("Levitating heroes can still float up stairs/ladders"),
    "Floor bar must keep Stairs Up / Ascend available while levitating"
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
    1280
  );
  for (const pos of resolved.values()) {
    const l = pos.x - 150;
    const t = pos.y - 42;
    const overlapsLog = l < msgPanel.right && pos.x + 150 > msgPanel.left && t < msgPanel.bottom && pos.y > msgPanel.top;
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

  assert.equal(
    formatTileTargetBannerText("staircase up"),
    "Target: staircase up — Enter to confirm"
  );
  assert.equal(
    formatTileTargetBannerText("Where do you want to travel to?"),
    "Click any tile (or press < / > then Enter) to travel"
  );
  assert.equal(
    formatTileTargetBannerText("Move cursor to teleport destination:"),
    "Click tile for teleport destination"
  );

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes("NetHack getpos() confirms the highlighted cursor tile with '.', not '\\r'"),
    "Enter must confirm getpos() tile targeting with '.'"
  );
  assert.ok(
    mainSrc.includes("if (req.reqType === WEB_REQ.POSKEY && req.arg0 === 1) {\n    hideModal();\n    clearActionQueue();\n    clearAllWorldBubbles();"),
    "Entering or stepping in getpos() tileTargetMode must clear transient cursor-description bubbles from over the hero"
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
  assert.equal(isCellWalkable(makeCell(5, 5, 1301), hazardMeta, false), false, "Must avoid level teleporter on transit");
  assert.equal(isCellWalkable(makeCell(5, 5, 1301), hazardMeta, true), true, "Must allow level teleporter when explicitly targeted");
  assert.equal(isCellWalkable(makeCell(6, 5, 1302), hazardMeta, false), false, "Must avoid magic portal on transit");
  assert.equal(isCellWalkable(makeCell(6, 5, 1302), hazardMeta, true), true, "Must allow magic portal when explicitly targeted via Atlas Go to Portal");
  assert.equal(isCellWalkable(makeCell(7, 5, 1303), hazardMeta, false), false, "Must avoid anti-magic field on transit");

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
        seen: (x >= 5 && x <= 7 && y === 5),
        visible: (x >= 5 && x <= 7 && y === 5),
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
    snapMeta
  );
  assert.equal(snap.seenCells.length, 3, "Only seen cells must appear in visible snapshot");
  assert.equal(snap.seenCells.find((c) => c.x === 6)?.stairsDown, true);
  assert.equal(snap.monsters.length, 1, "Unseen and disguised monsters must be omitted");
  assert.equal(snap.monsters[0].name, "zombie");

  // Also verify stairs directly beneath hero's feet are preserved via heroTerrain
  grid[5 * MAP_COLS + 5].fgTile = 100; // hero/monster sprite covering stairs
  grid[5 * MAP_COLS + 5].bgTile = 1300;
  const heroOnStairsSnap = buildVisibleScreenSnapshot(
    grid,
    [],
    5,
    5,
    1,
    snapMeta,
    { typ: TERRAIN_TYP.STAIRS, flags: LADDER_FLAG.DOWN }
  );
  assert.equal(heroOnStairsSnap.seenCells.find((c) => c.x === 5 && c.y === 5)?.stairsDown, true, "Stairs directly beneath hero must remain visible in snapshot");
}

// 171. Direction & tile-targeting banner (#dir-pad / .dir-banner) layers above Event Chronicle so prompts never clip (Sprint 59 QA)
{
  const cssSrc = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  const dirPadMatch = cssSrc.match(/#dir-pad\s*\{[^}]*z-index:\s*(\d+)/);
  const msgPanelMatch = cssSrc.match(/#msg-panel\s*\{[^}]*z-index:\s*(\d+)/);
  assert.ok(dirPadMatch, "#dir-pad must declare z-index");
  const dirZ = Number(dirPadMatch[1]);
  const msgZ = msgPanelMatch ? Number(msgPanelMatch[1]) : 20;
  assert.ok(dirZ > msgZ, `#dir-pad z-index (${dirZ}) must layer above #msg-panel (${msgZ}) so direction prompts never tuck behind Event Chronicle`);
}

// 172. Tearing through a spider web clears "Stuck in a spider web" restriction immediately, and Atlas Walk There reports unreachable tiles (Sprint 61 QA)
{
  const tornWebSession = {
    condMask: 0,
    heroX: 10,
    heroY: 10,
    heroTelem: { cap: 0 },
    messages: [
      "You stumble into a spider web!",
      "You tear through a web!",
    ],
    getCell: () => ({ fgTile: 0xffff, bgTile: 0xffff }),
  } as unknown as Parameters<typeof describeMovementRestriction>[0];
  assert.equal(
    describeMovementRestriction(tornWebSession, null, false),
    null,
    '"You tear through a web!" must clear the stuck-in-web trap banner immediately'
  );

  const stuckWebSession = {
    ...tornWebSession,
    messages: ["You stumble into a spider web!"],
  } as unknown as Parameters<typeof describeMovementRestriction>[0];
  assert.ok(
    /spider web/i.test(describeMovementRestriction(stuckWebSession, null, false) || ""),
    '"You stumble into a spider web!" alone must still show the web trap banner'
  );

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes('act.id === "atlas_walk_stash" || act.id === "mini_walk"'),
    "Atlas Walk There must surface a feedback bubble when the target stash tile is unreachable"
  );
}

// 173. WebGL2 overlay hit-flashes and search pulses guard against rAF timestamp skew so ctx.arc never throws negative-radius IndexSizeError (Sprint 63 QA)
{
  const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");
  assert.ok(glSrc.includes("if (nowMs < hf.bornAt) continue;"), "hitFlashes must skip frames before bornAt");
  assert.ok(glSrc.includes("if (nowMs < sp.bornAt) continue;"), "searchPulses must skip frames before bornAt");
  assert.ok(
    glSrc.includes("const rad = Math.max(1, tilePx * (0.35 + age * 1.85));"),
    "searchPulses must clamp arc radius to >= 1"
  );
}

// 174. Hero levitating over molten lava or water preserves true liquid terrain beneath hero sprite and visible snapshot (Sprint 67 QA)
{
  const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");
  assert.ok(glSrc.includes("heroTerrainTyp === TERRAIN_TYP.LAVAPOOL"), "WebGL2 Pass A must force lavaTileId under hero over LAVAPOOL");
  assert.ok(glSrc.includes("heroTerrainTyp === TERRAIN_TYP.WATER"), "WebGL2 Pass A must force waterTileId under hero over WATER");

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
  assert.equal(lavaSnap.seenCells[0].lava, true, "Visible snapshot must mark hero tile as lava when heroTerrain is LAVAPOOL");
  const waterSnap = buildVisibleScreenSnapshot(grid, [], 10, 10, 1, snapMeta, {
    typ: TERRAIN_TYP.MOAT,
    flags: 0,
  });
  assert.equal(waterSnap.seenCells[0].water, true, "Visible snapshot must mark hero tile as water when heroTerrain is MOAT");
}

// 175. Physical-key fallback (e.code) maps Korean IME "ㄹ" / "Process" cleanly and guards text-input IME composition
{
  const krF = resolveEffectiveKey({ key: "ㄹ", code: "KeyF", shiftKey: false });
  assert.deepEqual(krF, { key: "f", mappedFromIme: true, isNonAscii: true });

  const macProcShiftR = resolveEffectiveKey({ key: "Process", code: "KeyR", shiftKey: true, isComposing: true });
  assert.deepEqual(macProcShiftR, { key: "R", mappedFromIme: true, isNonAscii: true });

  const macProcSlash = resolveEffectiveKey({ key: "Process", code: "Slash", shiftKey: false });
  assert.deepEqual(macProcSlash, { key: "/", mappedFromIme: true, isNonAscii: true });

  const macProcQuest = resolveEffectiveKey({ key: "Process", code: "Slash", shiftKey: true });
  assert.deepEqual(macProcQuest, { key: "?", mappedFromIme: true, isNonAscii: true });

  const unmappedKr = resolveEffectiveKey({ key: "ㄹ" });
  assert.deepEqual(unmappedKr, { key: "ㄹ", mappedFromIme: false, isNonAscii: true });

  const normalW = resolveEffectiveKey({ key: "w", code: "KeyW" });
  assert.deepEqual(normalW, { key: "w", mappedFromIme: false, isNonAscii: false });

  assert.equal(isImeComposingCommit({ key: "Enter", isComposing: true }), true);
  assert.equal(isImeComposingCommit({ key: "Process", keyCode: 229 }), true);
  assert.equal(isImeComposingCommit({ key: "Enter", isComposing: false, keyCode: 13 }), false);

  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes("resolveEffectiveKey(e)"), "Global keydown handler must resolve IME physical keys");
  assert.ok(mainSrc.includes("is not bound in Modern mode"), "Unbound keys in Modern mode must emit a helpful bubble instead of silently failing");
}

// 176. Safety guardrails protect against cursed Bag of Holding, BoH implosion items, cursed gear, and praying in Gehennom
{
  const cursedBoH = checkItemActionSafety("Open / Loot", "a cursed bag of holding");
  assert.ok(cursedBoH && /Cursed Bag of Holding/i.test(cursedBoH.title), "Opening cursed BoH must warn");

  const bohCancel = checkItemActionSafety("put in", "a wand of cancellation (0:3)", { isBagOfHoldingPut: true });
  assert.ok(bohCancel && /Explosion/i.test(bohCancel.title), "Putting Wand of Cancellation into BoH must warn");

  const bohNested = checkItemActionSafety("put in", "an uncursed bag of tricks", { isBagOfHoldingPut: true });
  assert.ok(bohNested && /Explosion/i.test(bohNested.title), "Putting Bag of Tricks into BoH must warn");

  const safePut = checkItemActionSafety("put in", "a food ration", { isBagOfHoldingPut: true });
  assert.equal(safePut, null, "Putting normal food into BoH must not warn");

  const cursedRing = checkItemActionSafety("Put On", "a cursed ring of levitation");
  assert.ok(cursedRing && /Equip Cursed Item/i.test(cursedRing.title), "Putting on known-cursed ring must warn");

  const uncursedRing = checkItemActionSafety("Put On", "an uncursed ring of levitation");
  assert.equal(uncursedRing, null, "Putting on uncursed ring must not warn");

  assert.ok(checkPrayerSafety("Dlvl:47"), "Praying on Dlvl:47 must warn");
  assert.ok(checkPrayerSafety("Dlvl:26"), "Praying on Dlvl:26 (Valley) must warn");
  assert.ok(checkPrayerSafety("Moloch's Sanctum"), "Praying in Sanctum must warn");
  assert.equal(checkPrayerSafety("Dlvl:16"), null, "Praying on Dlvl:16 Tyr Altar must not warn");
  assert.equal(checkPrayerSafety("Dlvl:25"), null, "Praying in Castle (Dlvl:25) must not warn");
}

// 177. Visible Hostiles Threat Strip strictly excludes unseen monsters, pets, and peaceful NPCs while sorting lethal/adjacent threats first
{
  const grid = makeGrid();
  grid[10 * MAP_COLS + 11].seen = true;
  grid[10 * MAP_COLS + 11].visible = true;
  grid[10 * MAP_COLS + 11].fgTile = 42;
  grid[10 * MAP_COLS + 14].seen = true;
  grid[10 * MAP_COLS + 14].visible = true;
  grid[10 * MAP_COLS + 14].fgTile = 99;
  // Unseen cell at (15, 10) must NEVER leak
  grid[10 * MAP_COLS + 15].seen = false;
  grid[10 * MAP_COLS + 15].visible = false;

  const chips = buildVisibleHostileChips(
    [
      { m_id: 1, x: 11, y: 10, hp: 50, hpmax: 80, flags: 0, name: "balrog" },
      { m_id: 2, x: 14, y: 10, hp: 70, hpmax: 70, flags: 0, name: "Wizard of Yendor" },
      { m_id: 3, x: 15, y: 10, hp: 90, hpmax: 90, flags: 0, name: "High Priest of Moloch" },
      { m_id: 4, x: 11, y: 10, hp: 30, hpmax: 30, flags: WEB_MON.TAME, name: "large dog" },
      { m_id: 5, x: 11, y: 10, hp: 60, hpmax: 60, flags: WEB_MON.PEACEFUL, name: "shopkeeper" },
    ],
    grid,
    10,
    10,
    4
  );
  assert.equal(chips.length, 2, "Only visible hostile monsters may appear in threat strip");
  assert.equal(chips[0].name, "Balrog", "Adjacent hostile must sort first");
  assert.equal(chips[1].name, "Wizard Of Yendor");
  assert.equal(chips[1].severity, "lethal", "Wizard of Yendor must be tagged lethal");
}

// 178. Same-turn combat bubble coalescing merges repeated hits into ×N and stacks 2 distinct combat lines cleanly
{
  const b1 = {
    id: 1,
    wx: 12,
    wy: 8,
    anchorKey: "12,8",
    priority: 3,
    text: "You hit the balrog!",
    tone: "combat" as const,
    bornAt: 1000,
    durationMs: 2600,
  };
  const b2 = { ...b1, id: 2, bornAt: 1120 };
  assert.equal(coalesceCombatBubble(b1, b2), true);
  assert.equal(b1.text, "You hit the balrog! ×2");

  const b3 = { ...b1, id: 3, text: "The balrog slashes!", bornAt: 1240 };
  assert.equal(coalesceCombatBubble(b1, b3), true);
  assert.equal(b1.text, "You hit the balrog! ×2\nThe balrog slashes!");

  const b4 = { ...b1, id: 4, text: "You miss the balrog.", bornAt: 1300 };
  assert.equal(coalesceCombatBubble(b1, b4), false, "Should cap combat coalescing at 2 lines");
}

// 179. Floor bar pins structural features (Stairs/Altar/Fountain) ahead of floor loot and promotes Offer Corpse for carried corpses
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(
    mainSrc.includes("const hasCarriedCorpse = invItems.some((it) => /\\bcorpse\\b/i.test(it.text));"),
    "Altar floor bar must detect carried corpses for one-click Offer Corpse"
  );
  assert.ok(
    mainSrc.includes("espVignetteEl.classList.toggle"),
    "Blind/ESP state must drive #esp-vignette visual indicator"
  );
}

// 180. ynChoiceLabel uses word boundaries so "wand of create monster. Sell it?" renders "Sell" instead of "Eat" (Sprint 74 QA)
{
  assert.equal(
    ynChoiceLabel("y", "Budereyri offers 100 gold pieces for your wand of create monster. Sell it?"),
    "Sell",
    "Substring 'eat' inside 'create' must never turn shop sell prompts into 'Eat'"
  );
  assert.equal(
    ynChoiceLabel("y", "There is a tripe ration here; eat it?"),
    "Eat",
    "Actual eat prompts must still label 'y' as 'Eat'"
  );
  assert.equal(
    ynChoiceLabel("y", "Really save?"),
    "Save & Exit"
  );
  assert.equal(
    ynChoiceLabel("y", "Buy an amulet of life saving for 150 zorkmids?"),
    "Buy"
  );
}

// 181. "Adjust letter to what [a-cF] (? see used letters)?" renders clickable letter chips instead of bogus Yes/No buttons (Sprint 76 QA)
{
  const meta = parseYnPromptMeta("Adjust letter to what [a-cF] (? see used letters)?", "");
  assert.equal(meta.kind, "letter");
  assert.equal(meta.title, "Adjust inventory letter to what?");
  assert.deepEqual(meta.choices, ["a", "b", "c", "F"]);
  assert.equal(meta.allowAll, true);
}

// 182. Vampire bats are not falsely tagged with "Level Drain Attack" in #threat-strip (Sprint 78 QA)
{
  assert.equal(getMonsterThreatProfile("vampire bat"), null, "Vampire bat must not be tagged with Level Drain Attack");
  assert.equal(getMonsterThreatProfile("vampire lord")?.headline, "Level Drain Attack");
  assert.equal(getMonsterThreatProfile("vampire")?.headline, "Level Drain Attack");
}

// 183. Threat strip never clips Soldier Ant mid-word and tags hostile Moloch priests accurately instead of "Lawful" (Sprint 79 QA)
{
  const grid = makeGrid();
  grid[10 * MAP_COLS + 11].seen = true;
  grid[10 * MAP_COLS + 11].visible = true;
  grid[10 * MAP_COLS + 11].fgTile = 42;
  grid[10 * MAP_COLS + 12].seen = true;
  grid[10 * MAP_COLS + 12].visible = true;
  grid[10 * MAP_COLS + 12].fgTile = 43;
  const chips = buildVisibleHostileChips(
    [
      { m_id: 1, x: 11, y: 10, hp: 30, hpmax: 30, flags: 0, name: "soldier ant" },
      { m_id: 2, x: 12, y: 10, hp: 80, hpmax: 80, flags: 0, name: "priest" },
    ],
    grid,
    10,
    10,
    4
  );
  const ant = chips.find((c) => c.name === "Soldier Ant");
  const priest = chips.find((c) => c.name === "Priest");
  assert.equal(ant?.tag, "Fast & Poisonous", "Soldier Ant tag must not truncate mid-word");
  assert.equal(priest?.tag, "Cleric Spells & Curses", "Hostile Sanctum priest must not be labeled Lawful");
  assert.equal(priest?.severity, "warn");
}

// 184. Crystal ball / Orb of Fate "What do you look for?" renders symbol picker chips instead of bogus Yes/No (Sprint 86 QA)
{
  const meta = parseYnPromptMeta("What do you look for?", "");
  assert.equal(meta.kind, "symbol", "Crystal ball prompt must classify as symbol picker, not Yes/No");
  assert.ok(meta.choices.includes("^"), "Symbol picker must include ^ for traps and portals");
  assert.ok(meta.choices.includes("/"), "Symbol picker must include / for wands");
  assert.ok(!meta.choices.includes("y") && !meta.choices.includes("n"), "Symbol picker must not offer bogus y/n choices");
}

// 185. Threat strip skips stale remembered fog-of-war monster sprites, resolves mismatched visible sprites, and prioritizes close Riders over trash insects (Sprint 91 QA)
{
  const tileNames = new Array(800).fill("");
  tileNames[10] = "giant beetle";
  tileNames[20] = "priest";
  tileNames[30] = "Angel";
  tileNames[40] = "Famine";
  tileNames[50] = "giant ant";

  const grid = makeGrid();
  // Stale fog-of-war tile (seen=true, visible=false) remembering a giant beetle while an Angel moved there
  grid[10 * MAP_COLS + 13].seen = true;
  grid[10 * MAP_COLS + 13].visible = false;
  grid[10 * MAP_COLS + 13].fgTile = 10;
  // Visible tile where cell.fgTile temporarily still holds priest while Angel is present
  grid[10 * MAP_COLS + 12].seen = true;
  grid[10 * MAP_COLS + 12].visible = true;
  grid[10 * MAP_COLS + 12].fgTile = 20;
  // Close lethal Rider Famine at dist 3, plus 4 ants at dist 2
  grid[10 * MAP_COLS + 14].seen = true;
  grid[10 * MAP_COLS + 14].visible = true;
  grid[10 * MAP_COLS + 14].fgTile = 40;
  for (let i = 0; i < 4; i++) {
    const x = 8;
    const y = 8 + i;
    grid[y * MAP_COLS + x].seen = true;
    grid[y * MAP_COLS + x].visible = true;
    grid[y * MAP_COLS + x].fgTile = 50;
  }

  const chips = buildVisibleHostileChips(
    [
      { m_id: 1, x: 13, y: 10, hp: 80, hpmax: 80, flags: 0, name: "Angel" },
      { m_id: 2, x: 12, y: 10, hp: 80, hpmax: 80, flags: 0, name: "Angel" },
      { m_id: 3, x: 14, y: 10, hp: 100, hpmax: 100, flags: 0, name: "Famine" },
      { m_id: 4, x: 8, y: 8, hp: 12, hpmax: 12, flags: 0, name: "giant ant" },
      { m_id: 5, x: 8, y: 9, hp: 12, hpmax: 12, flags: 0, name: "giant ant" },
      { m_id: 6, x: 8, y: 10, hp: 12, hpmax: 12, flags: 0, name: "giant ant" },
      { m_id: 7, x: 8, y: 11, hp: 12, hpmax: 12, flags: 0, name: "giant ant" },
    ],
    grid,
    10,
    10,
    4,
    tileNames
  );
  assert.equal(chips.find((c) => c.id === 1), undefined, "Stale fog-of-war monster with mismatched remembered tile must not leak into threat strip");
  assert.equal(chips.find((c) => c.id === 2)?.tileId, 30, "Visible Angel with stale cell.fgTile must resolve to Angel atlas sprite (30), not Priest (20)");
  assert.equal(chips[0]?.name, "Famine", "Close lethal Rider Famine at dist 4 must outrank distant/dist-2 ants in threat strip");
}

// 186. Threat strip matches NetHack 3.7/5.0 cleric atlas tile names ("aligned cleric,male", "cleric,female", "high cleric") against priest/priestess monster telemetry (Sprint 94 QA)
{
  const tileNames = new Array(800).fill("");
  tileNames[562] = "aligned cleric,male";
  tileNames[563] = "aligned cleric,female";
  tileNames[564] = "high cleric,male";
  tileNames[688] = "cleric,male";

  const grid = makeGrid();
  grid[10 * MAP_COLS + 11].seen = true;
  grid[10 * MAP_COLS + 11].visible = false;
  grid[10 * MAP_COLS + 11].fgTile = 562;
  grid[10 * MAP_COLS + 12].seen = true;
  grid[10 * MAP_COLS + 12].visible = true;
  grid[10 * MAP_COLS + 12].fgTile = 563;
  grid[10 * MAP_COLS + 13].seen = true;
  grid[10 * MAP_COLS + 13].visible = true;
  grid[10 * MAP_COLS + 13].fgTile = 564;

  const chips = buildVisibleHostileChips(
    [
      { m_id: 1, x: 11, y: 10, hp: 70, hpmax: 70, flags: 0, name: "priest" },
      { m_id: 2, x: 12, y: 10, hp: 70, hpmax: 70, flags: 0, name: "priestess" },
      { m_id: 3, x: 13, y: 10, hp: 130, hpmax: 130, flags: 0, name: "high priest" },
    ],
    grid,
    10,
    10,
    4,
    tileNames
  );
  assert.equal(chips.find((c) => c.id === 1)?.tileId, 562, "Hostile priest on aligned cleric tile must stay visible in threat strip even on restored cells");
  assert.equal(chips.find((c) => c.id === 2)?.tileId, 563, "Hostile priestess on aligned cleric,female tile must match its sprite");
  assert.equal(chips.find((c) => c.id === 3)?.severity, "lethal", "Hostile high priest on high cleric tile must remain lethal severity");
}

// 187. Threat strip supplements nearby ESP/visible hostile cells when 32-entry C monster telemetry cap saturates (Sprint 95 QA)
{
  const tileNames = new Array(800).fill("");
  tileNames[250] = "Angel,male";
  tileNames[640] = "Famine,male";
  tileNames[562] = "aligned cleric,male";

  const grid = makeGrid();
  // 32 distant ESP priests at x=45..76, y=5 saturating telemetry cap
  const distantMons = [];
  for (let i = 0; i < 32; i++) {
    const x = 45 + i;
    const y = 5;
    grid[y * MAP_COLS + x].seen = true;
    grid[y * MAP_COLS + x].mgFlags = MG_FLAGS.DETECT;
    grid[y * MAP_COLS + x].fgTile = 562;
    distantMons.push({ m_id: i + 1, x, y, hp: 70, hpmax: 70, flags: 0, name: "priest" });
  }
  // Adjacent Famine at (11, 10) and Angel at (9, 10) missing from capped telemetry but present on map grid via Blind+ESP (visible=false, MG_FLAGS.MON only)
  grid[10 * MAP_COLS + 11].seen = true;
  grid[10 * MAP_COLS + 11].mgFlags = 0;
  grid[10 * MAP_COLS + 11].fgTile = 640;
  grid[10 * MAP_COLS + 9].seen = true;
  grid[10 * MAP_COLS + 9].mgFlags = 0;
  grid[10 * MAP_COLS + 9].fgTile = 250;

  const chips = buildVisibleHostileChips(distantMons, grid, 10, 10, 4, tileNames);
  assert.equal(chips[0]?.name, "Famine", "Adjacent ESP Rider Famine must top threat strip even when 32-slot telemetry is saturated");
  assert.equal(chips[0]?.dist, 1);
  assert.equal(chips[1]?.name, "Angel", "Adjacent ESP Angel must appear ahead of 40-tile-away priests");
  assert.equal(chips[1]?.dist, 1);
}

// 188. extractDeathCause ignores raw top-ten score rows and extractFinalScore parses official numeric score (Sprint 99 Ascension QA)
{
  const msgs = [
    "You offer the Amulet of Yendor to Tyr...",
    "You ascend to the status of Demigoddess...",
    "You made the top ten list!",
    "No  Points     Name                                                   Hp [max]",
    " 1 3014748 Astrid-Val-Dwa-Fem-Law ascended to demigoddess-hood.       33 [216]",
  ];
  assert.equal(
    extractDeathCause(msgs),
    "You ascend to the status of Demigoddess...",
    "Morgue/Hall of Fame outcome must keep narrative Ascension line instead of raw top-ten table row"
  );
  assert.equal(
    extractFinalScore(msgs),
    3014748,
    "extractFinalScore must parse numeric score from top-ten table row"
  );
}

// 189. Post-Ascension disclosure harvesting handles BOTH SELECT_MENU and WAIT_DISPLAY plus keyboard y/q, shield splits rank cleanly, and co-aligned High Altar promotes Offer Amulet (Sprint 99 Ascension QA)
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  const cinSrc = fs.readFileSync(nodePath.resolve("web/src/ui/cinematics.ts"), "utf8");
  assert.ok(
    mainSrc.includes("const harvestDisclosureLines = ("),
    "main.ts must route both SELECT_MENU and WAIT_DISPLAY disclosures through unified harvestDisclosureLines"
  );
  assert.ok(
    mainSrc.includes('label: "Offer Amulet"'),
    "Co-aligned High Altar floor bar must promote Offer Amulet ahead of Pray when carrying Amulet of Yendor"
  );
  assert.ok(
    mainSrc.includes('hofBtn.id = "btn-hall-of-fame"'),
    "Start modal must expose a standalone Hall of Fame button when local runs exist"
  );
  assert.ok(
    cinSrc.includes("splitDisplayHeroTitle("),
    "Ascension crest shield must delegate hero/rank splitting to language-agnostic splitDisplayHeroTitle"
  );
  const enCrest = formatAscensionCrestLines({ name: "Astrid the Striker", gold: 1200, turns: 15000, year: "2026" });
  assert.equal(enCrest.heroLine, "Astrid");
  assert.equal(enCrest.rankLine, "the Striker");
  setLocale("ko", { syncUrl: false });
  try {
    const koCrest = formatAscensionCrestLines({ name: "Astrid the Striker", gold: 1200, turns: 15000, year: "2026" });
    assert.equal(koCrest.heroLine, "Astrid");
    assert.ok(koCrest.rankLine.length > 0, "Korean Ascension crest must split rank subtitle cleanly");
    assert.ok(koCrest.metaLine.includes("턴"), "Korean Ascension crest must localize turn count");
  } finally {
    setLocale("en", { syncUrl: false });
  }
}

// 190. Complete endgame disclosure classification & parsing matrix (SELECT_MENU + WAIT_DISPLAY + Genocided or extinct + Vanquished inline counts)
{
  assert.equal(classifyEndgameDisclosureWindow(["Contents of the bag of holding:", "a blessed wand of striking"]), "container");
  assert.equal(classifyEndgameDisclosureWindow(["Contents of a large box:", "3 scrolls of blank paper"]), "container");
  assert.equal(
    classifyEndgameDisclosureWindow(["Vanquished creatures:", "  Orcus", "  2382 creatures vanquished."]),
    "vanquished"
  );
  assert.equal(
    classifyEndgameDisclosureWindow(["Genocided or extinct species:", "  liches", "  5 species genocided, 1 species extinct."]),
    "genocided",
    "Must recognize NetHack 5.0.1 'Genocided or extinct species:' header"
  );
  assert.equal(classifyEndgameDisclosureWindow(["Extinct species:", "  erinyes", "  1 species extinct."]), "genocided");
  assert.deepEqual(
    parseGenocidedWindow([
      "Genocided or extinct species:",
      "  arch-liches",
      "  master liches",
      "  5 species genocided, 1 species extinct.",
    ]),
    ["arch-liches", "master liches"],
    "parseGenocidedWindow must strip both header and combined genocided/extinct summary line"
  );
  assert.equal(
    classifyEndgameDisclosureWindow(["Voluntary challenges:", "  You never polymorphed an object."]),
    "conducts"
  );
  assert.equal(
    classifyEndgameDisclosureWindow(["Final Attributes:", "  You were a Swashbuckler, a level 20 dwarven Valkyrie."]),
    "attributes"
  );
  assert.equal(
    classifyEndgameDisclosureWindow(["Weapons", "g - a blessed rustproof +0 Excalibur (weapon in hand)"], true),
    "possessions"
  );
  assert.equal(
    classifyEndgameDisclosureWindow(["Dungeon Overview", "The Dungeons of Doom: levels 1 to 29"], true),
    null,
    "Dungeon Overview must NEVER be misclassified as Identified Possessions"
  );
  assert.equal(
    shouldShowVanquishedCountBadge({ name: "Wizard of Yendor (5 Times)", count: 1 }),
    false,
    "Should omit redundant x1 badge when creature name already includes (N Times)"
  );
  assert.equal(shouldShowVanquishedCountBadge({ name: "Orcus", count: 1 }), true);
  assert.equal(shouldShowVanquishedCountBadge({ name: "minotaurs", count: 20 }), true);
}

// 191. Ascension crest shield text formatting guarantees zero horizontal edge overflow across hero names and rank titles
{
  const std = formatAscensionCrestLines({ name: "Astrid the Swashbuckler", gold: 7, turns: 68546, year: "2027" });
  assert.equal(std.heroLine, "Astrid");
  assert.equal(std.rankLine, "the Swashbuckler");
  assert.equal(std.metaLine, "7 Au · 68,546 Turns");
  assert.ok(std.heroLine.length <= 16 && std.rankLine.length <= 20);

  const longName = formatAscensionCrestLines({
    name: "AlexandriaTheUnconquered the Grand Archeologist",
    gold: 123456,
    turns: 99999,
    year: "2027",
  });
  assert.ok(longName.heroLine.length <= 16 && longName.heroLine.endsWith("…"));
  assert.ok(longName.rankLine.length <= 20 && longName.rankLine.endsWith("…"));
  assert.equal(longName.heroFontSize, 12.5, "Long hero names must step down to compact font size");

  const plain = formatAscensionCrestLines({ name: "Astrid", gold: 0, turns: 1200, year: "2027" });
  assert.equal(plain.heroLine, "Astrid");
  assert.equal(plain.rankLine, "");
}

// 192. Hall of Fame ranks Ascensions first, deduplicates identical turns, and collapses repeated reload deaths within 10 turns
{
  const existing = [
    { hero: "Astrid the Swashbuckler", dlvl: "Astral Plane", turns: 68474, gold: 7, xp: 20, cause: "Famine touches you! You die...", date: "2027-01-01" },
    { hero: "Astrid the Swashbuckler", dlvl: "Dlvl:25", turns: 28800, gold: 500, xp: 14, cause: "Killed by a silver dragon", date: "2026-12-30" },
  ];
  // Reload death 1 turn earlier on same depth collapses into latest entry instead of spamming table
  const afterRetry = upsertHallOfFameEntry(existing, {
    hero: "Astrid the Swashbuckler",
    dlvl: "Astral Plane",
    turns: 68473,
    gold: 7,
    xp: 20,
    cause: "The priest of Moloch hits! You die...",
    date: "2027-01-01",
  });
  assert.equal(afterRetry.filter((r) => r.dlvl === "Astral Plane").length, 1, "Repeated deaths within 10 turns on same depth must collapse");
  assert.equal(afterRetry.length, 2, "Distinct earlier depth death must remain preserved");

  // Ascension entry always ranks #1 and is preserved separately from deaths
  const afterAscend = upsertHallOfFameEntry(afterRetry, {
    hero: "Astrid the Swashbuckler",
    dlvl: "Astral Plane",
    turns: 68546,
    gold: 7,
    xp: 20,
    score: 3014748,
    ascended: true,
    cause: "You ascend to the status of Demigoddess...",
    date: "2027-01-01",
  });
  assert.equal(afterAscend[0].score, 3014748);
  assert.equal(afterAscend[0].ascended, true);
  assert.equal(afterAscend.length, 3);
}

// 193. extractDeathCause and extractFinalScore handle all NetHack endings and multi-row top-ten score tables
{
  const endings: Array<{ msgs: string[]; expectedCause: string; expectedScore: number | null }> = [
    {
      msgs: [
        "You ascend to the status of Demigod...",
        "You made the top ten list!",
        "No  Points     Name                                                   Hp [max]",
        " 1 4123456 Conan-Bar-Hum-Mal-Neu ascended to demigod-hood.           250 [250]",
        " 2 3014748 Astrid-Val-Dwa-Fem-Law ascended to demigoddess-hood.       33 [216]",
      ],
      expectedCause: "You ascend to the status of Demigod...",
      expectedScore: 3014748,
    },
    {
      msgs: [
        "The killer bee stings!",
        "The sting was poisoned!",
        "You die...",
        "12  45210 Astrid-Val-Dwa-Fem-Law died in The Dungeons of Doom on level 9. 0 [85]",
      ],
      expectedCause: "The sting was poisoned! You die...",
      expectedScore: 45210,
    },
    {
      msgs: [
        "You have turned to stone.",
        "You are a statue.",
        " 3 190000 Astrid-Val-Dwa-Fem-Law petrified by a cockatrice.           0 [140]",
      ],
      expectedCause: "You have turned to stone.",
      expectedScore: 190000,
    },
  ];
  for (const tc of endings) {
    assert.equal(extractDeathCause(tc.msgs), tc.expectedCause);
    assert.equal(extractFinalScore(tc.msgs), tc.expectedScore);
  }
}

// 194. Word-boundary ynChoiceLabel matrix prevents substring collisions across all NetHack shop & interaction prompts
{
  const sellPrompts = [
    "Izchak offers 150 gold pieces for your wand of create monster. Sell it?",
    "Budereyri offers 40 gold pieces for your leather gloves. Sell them?",
    "Budereyri offers 80 gold pieces for your feathered hat. Sell it?",
    "Budereyri offers 120 gold pieces for your great dagger. Sell it?",
  ];
  for (const p of sellPrompts) {
    assert.equal(ynChoiceLabel("y", p), "Sell", `Substring collision in sell prompt: ${p}`);
  }
  assert.equal(ynChoiceLabel("y", "Buy a wand of create monster for 250 zorkmids?"), "Buy");
  assert.equal(ynChoiceLabel("y", "Buy leather armor for 100 zorkmids?"), "Buy");
  assert.equal(ynChoiceLabel("y", "There is a food ration here; eat it?"), "Eat");
  assert.equal(ynChoiceLabel("n", "You trigger a hallucinatory chest trap! Continue?"), "No");
}

// 195. parseYnPromptMeta classifies symbol pickers, letter pickers, directions, and standard Y/N without leaking y/n
{
  const crystal = parseYnPromptMeta("What do you look for?", "");
  assert.equal(crystal.kind, "symbol");
  assert.ok(crystal.choices.length >= 10 && !crystal.choices.includes("y"));

  const adjust = parseYnPromptMeta("Adjust letter to what [a-cF] (? see used letters)?", "");
  assert.equal(adjust.kind, "letter");
  assert.deepEqual(adjust.choices, ["a", "b", "c", "F"]);

  const dir = parseYnPromptMeta("In what direction?", "");
  assert.equal(dir.kind, "direction");

  const attack = parseYnPromptMeta("Really attack the peaceful shopkeeper?", "yn");
  assert.equal(attack.kind, "choices");
  assert.deepEqual(attack.choices, ["y", "n"]);
}

// 196. Threat strip matrix verifies cleric variants, vampire bats, stale fog isolation, and 32-mon Blind+ESP cap exclusion of pets/peacefuls
{
  const tileNames = new Array(800).fill("");
  tileNames[250] = "Angel,male";
  tileNames[562] = "aligned cleric,male";
  tileNames[563] = "aligned cleric,female";
  tileNames[564] = "high cleric,male";
  tileNames[636] = "Death,male";
  tileNames[638] = "Pestilence,male";
  tileNames[688] = "cleric,male";

  const grid = makeGrid();
  const mons = [];
  // 31 distant hostile priests + 1 adjacent peaceful Angel = 32 total telemetry entries (cap saturated!)
  for (let i = 0; i < 31; i++) {
    const x = 45 + i;
    grid[5 * MAP_COLS + x].seen = true;
    grid[5 * MAP_COLS + x].mgFlags = 0;
    grid[5 * MAP_COLS + x].fgTile = 562;
    mons.push({ m_id: i + 1, x, y: 5, hp: 70, hpmax: 70, flags: 0, name: "priest" });
  }
  // Peaceful Angel at (10, 9) already tracked in telemetry must NOT be re-added by synthetic ESP fallback
  grid[9 * MAP_COLS + 10].seen = true;
  grid[9 * MAP_COLS + 10].mgFlags = 0;
  grid[9 * MAP_COLS + 10].fgTile = 250;
  mons.push({ m_id: 32, x: 10, y: 9, hp: 90, hpmax: 90, flags: WEB_MON.PEACEFUL, name: "Angel" });

  // Tame pet Angel at (10, 11) with MG_FLAGS.PET must NEVER be added
  grid[11 * MAP_COLS + 10].seen = true;
  grid[11 * MAP_COLS + 10].mgFlags = MG_FLAGS.PET;
  grid[11 * MAP_COLS + 10].fgTile = 250;

  // Adjacent hostile Pestilence (11, 10) and Death (9, 10) truncated from 32-slot telemetry
  grid[10 * MAP_COLS + 11].seen = true;
  grid[10 * MAP_COLS + 11].mgFlags = 0;
  grid[10 * MAP_COLS + 11].fgTile = 638;
  grid[10 * MAP_COLS + 9].seen = true;
  grid[10 * MAP_COLS + 9].mgFlags = 0;
  grid[10 * MAP_COLS + 9].fgTile = 636;

  const chips = buildVisibleHostileChips(mons, grid, 10, 10, 4, tileNames);
  assert.equal(chips[0]?.name, "Death");
  assert.equal(chips[1]?.name, "Pestilence");
  assert.equal(chips.some((c) => c.x === 10 && c.y === 9), false, "Peaceful Angel already in telemetry must not appear as hostile");
  assert.equal(chips.some((c) => c.x === 10 && c.y === 11), false, "Tame pet Angel (MG_FLAGS.PET) must never appear as hostile");
  assert.equal(getMonsterThreatProfile("vampire bat"), null);
  assert.equal(getMonsterThreatProfile("vampire lord")?.severity, "warn");
  assert.equal(getMonsterThreatProfile("high cleric")?.severity, "lethal");
}

// 197. Altar & High Altar floor-bar action priority promotes Offer Amulet ONLY on co-aligned High Altars (never on rival gods!)
{
  const lawfulHigh = ALTAR_FLAG.SANCTUM | ALTAR_FLAG.LAWFUL;
  const neutralHigh = ALTAR_FLAG.SANCTUM | ALTAR_FLAG.NEUTRAL;
  const chaoticHigh = ALTAR_FLAG.SANCTUM | ALTAR_FLAG.CHAOTIC;
  const lawfulRegular = ALTAR_FLAG.LAWFUL;

  assert.equal(
    resolveAltarFloorActionMode({ terrainFlags: lawfulHigh, heroAlign: "Lawful", hasAmuletOfYendor: true, hasFloorCorpse: false, hasCarriedCorpse: false }),
    "offer_amulet",
    "Co-aligned High Altar + Amulet of Yendor must promote Offer Amulet"
  );
  assert.equal(
    resolveAltarFloorActionMode({ terrainFlags: neutralHigh, heroAlign: "Lawful", hasAmuletOfYendor: true, hasFloorCorpse: false, hasCarriedCorpse: false }),
    "offer_cross",
    "Cross-aligned High Altar (Odin) must NEVER promote Offer Amulet for a Lawful hero"
  );
  assert.equal(
    resolveAltarFloorActionMode({ terrainFlags: chaoticHigh, heroAlign: "Lawful", hasAmuletOfYendor: true, hasFloorCorpse: false, hasCarriedCorpse: false }),
    "offer_cross",
    "Cross-aligned High Altar (Loki) must NEVER promote Offer Amulet for a Lawful hero"
  );
  assert.equal(
    resolveAltarFloorActionMode({ terrainFlags: lawfulRegular, heroAlign: "Lawful", hasAmuletOfYendor: true, hasFloorCorpse: false, hasCarriedCorpse: false }),
    "pray",
    "Regular co-aligned altar without corpse must default to Pray even while carrying Amulet"
  );
  assert.equal(
    resolveAltarFloorActionMode({ terrainFlags: lawfulRegular, heroAlign: "Lawful", hasAmuletOfYendor: false, hasFloorCorpse: true, hasCarriedCorpse: false }),
    "offer_corpse"
  );
  assert.equal(
    resolveAltarFloorActionMode({ terrainFlags: lawfulRegular, heroAlign: "Lawful", hasAmuletOfYendor: false, hasFloorCorpse: false, hasCarriedCorpse: true }),
    "offer_corpse"
  );
}

// 198. computeFloorBarPosition flips cleanly above the hero when a 2-row southern combat swarm occupies heroY+1 and heroY+2
{
  const pos = computeFloorBarPosition({
    heroScreenX: 640,
    heroScreenY: 380,
    tilePx: 40,
    barWidth: 260,
    barHeight: 54,
    viewportWidth: 1280,
    viewportHeight: 820,
    bottomSafe: 90,
    heroX: 20,
    heroY: 10,
    monsters: [
      { x: 20, y: 11 },
      { x: 20, y: 12 },
    ],
  });
  assert.ok(pos.top < 380 - 40 * 0.65, `Floor bar must flip above hero during 2-row southern swarm (got top=${pos.top})`);
}

// 199. ReplayRecorder rolling retention window keeps late-game frames (Elemental & Astral Planes) instead of dropping turns past maxFrames
{
  const rec = new ReplayRecorder();
  rec.maxFrames = 18;
  const mockSession = new NetHackBrowserSession(NOOP_TEST_CB);
  mockSession.running = true;
  mockSession.cells[10 * MAP_COLS + 10].seen = true;
  mockSession.cells[10 * MAP_COLS + 10].visible = true;
  for (let t = 1; t <= 42; t++) {
    mockSession.status.set(BL_FIELD.TIME, String(t));
    mockSession.status.set(BL_FIELD.LEVELDESC, t >= 35 ? "Astral Plane" : t >= 25 ? "Plane of Fire" : "Dlvl:25");
    mockSession.status.set(BL_FIELD.HP, "200");
    mockSession.status.set(BL_FIELD.HPMAX, "216");
    mockSession.heroX = 10 + (t % 5);
    mockSession.heroY = 10;
    if (t === 15 || t === 25 || t === 35) mockSession.levelEpoch++;
    rec.recordInput("l");
    rec.captureIfChanged(mockSession, t * 200);
  }
  assert.ok(rec.frames.length <= 18, `Rolling buffer must stay <= maxFrames (got ${rec.frames.length})`);
  assert.equal(rec.frames[0].keyframe, true, "First retained frame after roll must be a valid keyframe");
  assert.equal(rec.frames[rec.frames.length - 1].turn, 42, "Latest Astral turn must be preserved");
  assert.equal(rec.frames[rec.frames.length - 1].dlvl, "Astral Plane", "Endgame Astral Plane floor must be retained");
}

// 200. Complete Korean 2-Bulsik IME matrix & full Safety Guardrails matrix (Gehennom branches, BoH implosion, cursed gear)
{
  const hangulPairs: Array<[string, string, string, boolean?]> = [
    ["ㄹ", "KeyF", "f"],
    ["ㅁ", "KeyA", "a"],
    ["ㄴ", "KeyS", "s"],
    ["ㅇ", "KeyD", "d"],
    ["ㅈ", "KeyW", "w"],
    ["ㅂ", "KeyQ", "q"],
    ["ㄷ", "KeyE", "e"],
    ["ㄱ", "KeyR", "r"],
    ["ㅑ", "KeyI", "i"],
    ["ㅗ", "KeyH", "h"],
    ["ㅓ", "KeyJ", "j"],
    ["ㅏ", "KeyK", "k"],
    ["ㅣ", "KeyL", "l"],
    ["ㅛ", "KeyY", "y"],
    ["ㅕ", "KeyU", "u"],
    ["ㅠ", "KeyB", "b"],
    ["ㅜ", "KeyN", "n"],
    ["ㅆ", "KeyT", "T", true],
    ["Process", "KeyF", "f"],
  ];
  for (const [key, code, expected, shiftKey] of hangulPairs) {
    const res = resolveEffectiveKey({ key, code, shiftKey: Boolean(shiftKey) });
    assert.equal(res.key, expected, `IME key ${key} (${code}) must resolve to ${expected}`);
    assert.equal(res.mappedFromIme, true, `IME key ${key} (${code}) must flag mappedFromIme`);
  }
  assert.equal(isImeComposingCommit({ key: "Process", isComposing: true, keyCode: 229 }), true);
  assert.equal(isImeComposingCommit({ key: "Enter", isComposing: false, keyCode: 13 }), false);

  for (const dangerous of ["Dlvl:26", "Dlvl:47", "Valley of the Dead", "Vlad's Tower", "Moloch's Sanctum", "Orcus-town", "Asmodeus' Lair"]) {
    assert.ok(checkPrayerSafety(dangerous), `Must warn before praying in ${dangerous}`);
  }
  for (const safe of ["Dlvl:1", "Dlvl:16", "Dlvl:25", "Minetown", "Astral Plane"]) {
    assert.equal(checkPrayerSafety(safe), null, `Must allow praying on ${safe}`);
  }
  for (const bomb of ["a wand of cancellation", "a bag of holding", "a bag of tricks"]) {
    assert.ok(checkItemActionSafety("Put In", bomb, { isBagOfHoldingPut: true }), `Must block BoH explosion with ${bomb}`);
  }
  assert.ok(checkItemActionSafety("Open", "a cursed bag of holding"));
  assert.ok(checkItemActionSafety("Wear", "cursed +0 leather gloves"));
  assert.equal(checkItemActionSafety("Drop", "cursed +0 leather gloves"), null);
  assert.ok(checkMapClickHazard("Bear Trap", "trap", false));
  assert.equal(checkMapClickHazard("Bear Trap", "trap", true), null);
}

// 201. Full UI polish structural verification (single-row vitals, clean dock, hidden Log pill, Gear/floor-bar isolation, compact Bag, unified Morgue scroll)
{
  const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
  const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");

  assert.ok(css.includes(".status-bars {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  flex-wrap: nowrap;"), "Desktop HP/Pw/Food bars must stay on one single line");
  assert.ok(html.includes('id="btn-log-toggle" class="hud-card top-pill log-pill hidden"'), "Log toggle pill must stay hidden while Event Chronicle starts open");
  assert.ok(css.includes("#msg-panel {\n  position: absolute;\n  top: 12px;"), "Event Chronicle must anchor cleanly at top: 12px with zero dead gap");
  assert.ok(html.includes('<div class="zoom-pill"'), "Minimap zoom buttons must be grouped inside .zoom-pill");
  assert.ok(!html.includes('id="btn-actions" class="primary-btn"'), "Dock Actions button must not wear a permanent selected orange border");
  assert.ok(!html.includes('id="kbd-actions"'), "Desktop dock buttons must not show uneven inline keycap badges");
  assert.ok(mainSrc.includes('!heroSheetEl.classList.contains("hidden")'), "Floor bar must hide automatically while Hero Gear sheet is open");
  assert.ok(css.includes(".inv-item-text {\n  font-size: 12.5px;\n  line-height: 1.25;\n  flex: 1;\n  display: flex;\n  flex-direction: row;"), "Inventory rows must use compact single-line horizontal layout");
  assert.ok(css.includes(".morgue-inv-grid {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  max-height: none;"), "Morgue sections must scroll cleanly as one unified container");
  assert.ok(!glSrc.includes('heroTags.push("BLIND")') && !glSrc.includes('heroTags.push("HUNGRY")'), "Routine BLIND/HUNGRY canvas tags must not clutter above hero sprite");
}

// 202. Portrait-phone mobile polish: collapse Event Chronicle below 640px, expose slim Dlvl · Atlas pill, and dock #threat-strip capped to 2 cards
{
  const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
  const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");

  assert.ok(html.includes('id="mobile-top-right"') && html.includes('id="mobile-dlvl-badge"') && html.includes('id="btn-mobile-atlas"'), "Narrow phones must expose top-right Dlvl · Atlas pill");
  assert.ok(mainSrc.includes("if (window.innerWidth < 640)") && mainSrc.includes('msgPanelEl.classList.add("hidden")'), "Event Chronicle must default collapsed on portrait phones below 640px");
  assert.ok(mainSrc.includes("window.innerWidth < 768 ? 2 :"), "Threat strip must cap to 2 cards on mobile portrait widths");
  assert.ok(css.includes("#threat-strip {\n    top: 46px;"), "Mobile threat strip must dock directly beneath #mobile-top-right");
}

// 203. Ambient oscillator drone removed from audio.ts and bare scroll-wheel zoom removed from glCanvas
{
  const audioSrc = fs.readFileSync(nodePath.resolve("web/src/render/audio.ts"), "utf8");
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(!audioSrc.includes("ensureAmbience") && !audioSrc.includes("ambOscA"), "Continuous ambient oscillator drone must be removed");
  assert.ok(audioSrc.includes("playStep(") && audioSrc.includes("playHit("), "Procedural SFX must remain intact");
  assert.ok(mainSrc.includes('t("settings.sound", "Sound Effects")'), "Settings modal must label audio row as Sound Effects");
  assert.ok(!mainSrc.includes('glCanvas.addEventListener(\n  "wheel"'), "Bare scroll-wheel zoom listener must be removed from glCanvas");
}

// 204. One-click Write Elbereth shortcut (command palette + low-HP context bar + prompt macro auto-responder)
{
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes('label: "Write Elbereth (Dust)"') && mainSrc.includes('kind: "write_elbereth"'), "Actions palette must expose Write Elbereth (Dust)");
  assert.equal(canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: false, terrainTyp: 25, hasNearbyHostile: true }), true);
  assert.equal(canOfferQuickElbereth({ hp: 35, hpMax: 40, levitating: false, terrainTyp: 25, hasNearbyHostile: true }), false);
  assert.equal(canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: true, terrainTyp: 25, hasNearbyHostile: true }), false);
  assert.equal(canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: false, terrainTyp: TERRAIN_TYP.POOL, hasNearbyHostile: true }), false);
  assert.equal(canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: false, terrainTyp: 25, hasNearbyHostile: false }), false);

  assert.deepEqual(
    resolveElberethPromptAutoResponse(WEB_REQ.SELECT_MENU, "What do you want to write with?"),
    { kind: "menu_accel", value: "-", done: false }
  );
  assert.deepEqual(
    resolveElberethPromptAutoResponse(WEB_REQ.YN, "What do you want to write with? [- abc...?*]"),
    { kind: "key", value: "-", done: false }
  );
  assert.deepEqual(
    resolveElberethPromptAutoResponse(WEB_REQ.YN, "Do you want to add to the current engraving? [ynq] (y)"),
    { kind: "key", value: "n", done: false }
  );
  assert.deepEqual(
    resolveElberethPromptAutoResponse(WEB_REQ.GETLIN, "What do you want to write in the dust here?"),
    { kind: "line", value: "Elbereth", done: true }
  );
  assert.equal(resolveElberethPromptAutoResponse(WEB_REQ.YN, "Really attack the watchman? [yn]"), null);
}

// 205. Browser-attached Human + AI Co-op MCP client permissions and fair-play visible-only snapshot
{
  assert.equal(canCoopSuggest("off"), false);
  assert.equal(canCoopSuggest("observe"), false);
  assert.equal(canCoopSuggest("suggest"), true);
  assert.equal(canCoopSuggest("coplay"), true);
  assert.equal(canCoopExecute("off"), false);
  assert.equal(canCoopExecute("observe"), false);
  assert.equal(canCoopExecute("suggest"), false);
  assert.equal(canCoopExecute("coplay"), true);

  const sess = new NetHackBrowserSession(NOOP_TEST_CB);
  sess.heroX = 5;
  sess.heroY = 5;
  sess.status.set(BL_FIELD.LEVELDESC, "Dlvl:4");
  sess.status.set(BL_FIELD.HP, "22");
  sess.status.set(BL_FIELD.HPMAX, "30");
  // Seen floor tile at (5,5) and (6,5), unseen secret monster at (7,5)
  sess.cells[5 * MAP_COLS + 5] = { x: 5, y: 5, fgTile: 100, bgTile: 1291, ttyChar: 64, color: 15, mgFlags: 0, seen: true, visible: true };
  sess.cells[5 * MAP_COLS + 6] = { x: 6, y: 5, fgTile: 1291, bgTile: 1291, ttyChar: 46, color: 7, mgFlags: 0, seen: true, visible: true };
  sess.cells[5 * MAP_COLS + 7] = { x: 7, y: 5, fgTile: 50, bgTile: 1291, ttyChar: 68, color: 9, mgFlags: 0, seen: false, visible: false };
  const snap = buildCoopVisibleSnapshot(sess, "Astrid", null);
  assert.equal(snap.hero.dlvl, "Dlvl:4");
  assert.equal(snap.hero.hp, 22);
  assert.ok(snap.ascii_map.includes("@."), "Seen cells must appear in Co-op visible snapshot");
  assert.ok(!snap.ascii_map.includes("D"), "Unseen cells must never leak into Co-op visible snapshot");

  const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(html.includes('id="coop-hud"') && html.includes('id="coop-suggestion"'), "Co-op HUD pill and suggestion card must exist");
  assert.ok(mainSrc.includes('t("settings.coop", "AI Co-op Bridge")'), "Settings modal must expose AI Co-op Bridge controls");
}

// 206. Sanitized QA playthrough harness scripts committed and free of hardcoded personal paths
{
  for (const rel of [
    "scripts/qa/nh_daemon.mjs",
    "scripts/qa/nh_cli.py",
    "scripts/qa/render_highlights.mjs",
    "docs/PLAYTHROUGH-HARNESS.md",
  ]) {
    const body = fs.readFileSync(nodePath.resolve(rel), "utf8");
    assert.ok(body.length > 200, `${rel} must be non-empty`);
    assert.ok(!body.includes("/Users/wjkoh/.gemini"), `${rel} must not contain local scratch paths`);
  }
}

// 207. Korean i18n URL query parameter resolution (?lang=ko|en > localStorage > en) and URL sharing
{
  assert.equal(resolveInitialLocale("?lang=ko", "en"), "ko", "Explicit ?lang=ko must override stored preference");
  assert.equal(resolveInitialLocale("?lang=en", "ko"), "en", "Explicit ?lang=en must override stored preference");
  assert.equal(resolveInitialLocale("", "ko"), "ko", "Stored Korean preference must apply when no query param is present");
  assert.equal(resolveInitialLocale("", null), "en", "Default locale must stay English");
  assert.equal(buildLocalizedUrl("http://localhost:5173/", "ko"), "/?lang=ko");
  assert.equal(buildLocalizedUrl("http://localhost:5173/?lang=ko", "en"), "/?lang=en");
  assert.equal(buildLocalizedUrl("http://localhost:5173/", "en"), "/");
}

// 208. Korean Hangul postpositions (조사) and NetHack 5.0.1 display-layer engine translations
{
  assert.equal(withJosa("고블린", "을/를"), "고블린을");
  assert.equal(withJosa("코카트리스", "을/를"), "코카트리스를");
  assert.equal(withJosa("드래곤", "이/가"), "드래곤이");
  assert.equal(withJosa("메두사", "이/가"), "메두사가");
  assert.equal(withJosa("검", "으로/로"), "검으로");
  assert.equal(withJosa("물", "으로/로"), "물로");

  assert.equal(translateMonsterNameKo("floating eye"), "떠다니는 눈");
  assert.equal(translateMonsterNameKo("Wizard of Yendor"), "옌도르의 마법사");
  assert.equal(translateTerrainNameKo("Lawful Altar"), "질서의 제단");
  assert.equal(translateLevelDescKo("Dlvl:16"), "지하 16층");
  assert.equal(translateLevelDescKo("Astral Plane"), "아스트랄 차원");

  const excalKo = translateItemNameKo("blessed rustproof +2 Excalibur (weapon in hand)");
  assert.ok(excalKo.includes("축복받은") && excalKo.includes("녹방지") && excalKo.includes("+2") && excalKo.includes("엑스칼리버") && excalKo.includes("장착 중"));
  assert.equal(translateItemNameKo("an uncursed smoky potion"), "일반 연기빛 물약");
  assert.equal(translateEnginePromptKo("For what do you wish?"), "무엇을 소원하시겠습니까?");
  assert.equal(translateEnginePromptKo("For 150 zorkmids, buy a clear potion?"), "150 조크미드로 투명한 물약을 구매하시겠습니까?");
  assert.equal(translateEngineMessageKo("You hit the goblin!"), "고블린을 명중시켰습니다!");
  assert.equal(translateEngineMessageKo("The cockatrice misses."), "코카트리스의 공격이 빗나갔습니다.");
  assert.equal(translateDeathCauseKo("killed by a floating eye, while paralyzed."), "마비된 상태에서 떠다니는 눈에게 사망");
}

// 209. Full Korean mode exposes English hover tooltips, bilingual Actions search, and Start/Settings language switchers
{
  setLocale("ko", { syncUrl: false });
  try {
    const itemDisp = formatDisplayItem("a blessed +2 long sword");
    assert.ok(itemDisp.text.includes("롱소드"), "Item must render in Korean");
    assert.equal(itemDisp.hoverEn, "a blessed +2 long sword", "Korean item must preserve canonical English hover text");
    const monDisp = formatDisplayMonster("Cockatrice");
    assert.equal(monDisp.text, "코카트리스");
    assert.equal(monDisp.hoverEn, "Cockatrice");
    assert.equal(tActionLabel("Write Elbereth (Dust)"), "엘베레스 새기기 (먼지)");
  } finally {
    setLocale("en", { syncUrl: false });
  }
  const mainSrc = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
  assert.ok(mainSrc.includes('langBar.id = "start-lang-switcher"'), "Start Modal must include header language switcher");
  assert.ok(
    mainSrc.includes("getSupportedLocales()") && mainSrc.includes("`btn-lang-${loc.code}`"),
    "Settings modal must build Language switcher buttons dynamically from getSupportedLocales()"
  );
  const codes = getSupportedLocales().map((l) => l.code);
  assert.ok(codes.includes("en") && codes.includes("ko"), "SUPPORTED_LOCALES must register en and ko");
}

// 210. Korean Prologue, Hero Rank Titles, Tutorial Choice, Gear Sheet, Atlas, and Context Bubble translations
{
  setLocale("ko", { syncUrl: false });
  try {
    const pro = translatePrologueKo("It is written in the Book of Tyr", [
      "After the Creation, the cruel god Moloch rebelled...",
      "Your god Tyr seeks to possess the Amulet...",
      "You are destined to recover the Amulet... Go bravely with Tyr!",
    ]);
    assert.equal(pro.title, "티르의 성서");
    assert.ok(pro.paragraphs[0].includes("몰로크") && pro.paragraphs[1].includes("티르는"));
    assert.equal(formatDisplayHeroTitle("Astrid the Stripling"), "Astrid · 초보 발키리");
    assert.equal(formatDisplayHeroTitle("Astrid the Woman-at-arms"), "Astrid · 무장 여전사");
    assert.equal(tMenuOptionLabel("Interactive Tutorial").label, "인터랙티브 튜토리얼");
    assert.equal(tMenuOptionLabel("Enter the Dungeons of Doom").label, "운명의 던전 바로 입장");
    assert.equal(tGearSlot("Weapon"), "무기");
    assert.equal(tBranchName("Gnomish Mines"), "노움 광산");
    assert.equal(tContextActionLabel("Walk Here"), "여기로 이동");
    assert.equal(tContextActionLabel("Walk Through"), "통과하기");
    assert.equal(tContextActionLabel("Search for Secret Doors"), "비밀문 탐색");
    assert.equal(tContextActionLabel("Attack Grid Bug"), "그리드 버그 공격");
    assert.equal(translateEngineMessageKo("Hostile · Distance 3"), "적대 · 거리 3칸");
    assert.equal(translateEngineMessageKo("Distance 2"), "거리 2칸");
    assert.equal(translateMonsterNameKo("Little Dog (Pet)"), "강아지 (동료)");
    assert.equal(tContextActionLabel("Look Inside"), "안 들여다보기");
    assert.equal(tContextActionLabel("Put In"), "넣기");
    assert.equal(tContextActionLabel("Take Out"), "꺼내기");
    assert.equal(tContextActionLabel("put in, then take out"), "넣은 뒤 꺼내기");
    assert.equal(tContextActionLabel("Read Scroll"), "두루마리 읽기");
    assert.equal(tContextActionLabel("Hold in Hands"), "손에 들기");
    assert.equal(tContextActionLabel("Encyclopedia Info"), "백과사전 정보");
    assert.equal(tContextActionLabel("Rename"), "이름·별칭 붙이기");
    assert.equal(tContextActionLabel("read this scroll"), "두루마리 읽기");
    assert.equal(tActionLabel("Apply Tool"), "도구 사용");
    assert.equal(translateEnginePromptKo("Do what with the chest?"), "상자에 무엇을 하시겠습니까?");
    assert.equal(
      translateEnginePromptKo("Beware, there will be no return!  Still climb?"),
      "주의하세요, 던전을 떠나면 다시 돌아올 수 없습니다! 그래도 올라가시겠습니까?"
    );
    assert.equal(
      translateEnginePromptKo("Switch from the tutorial back to regular play?"),
      "튜토리얼을 마치고 일반 모험으로 전환하시겠습니까?"
    );
    assert.equal(
      translateEnginePromptKo("Check this door for a trap?"),
      "이 문에 함정이 있는지 확인하시겠습니까?"
    );
    assert.equal(
      translateEnginePromptKo("Which ring-finger, Right or Left?"),
      "어느 손에 반지를 끼시겠습니까?"
    );
    assert.equal(tContextActionLabel("Right Hand"), "오른손");
    assert.equal(tContextActionLabel("Left Hand"), "왼손");
    assert.equal(tContextActionLabel("Put On this ring"), "착용하기");
    assert.equal(
      translateEnginePromptKo("The chest is empty.  Do what with it?"),
      "상자가 비어 있습니다. 무엇을 하시겠습니까?"
    );
    assert.equal(translateEnginePromptKo("Contents of the large box:"), "큰 상자 내용물");
    assert.equal(translateItemNameKo("Scroll · Scare Monster"), "몬스터 공포의 두루마리");
    assert.equal(translateItemNameKo("Plain Spellbook"), "무지 마법서");
    assert.equal(translateItemNameKo("dog eared spellbook"), "귀가 접힌 마법서");
    assert.equal(translateItemNameKo("spellbook of force bolt"), "역장 화살의 마법서");
    assert.equal(translateItemNameKo("plumed helmet"), "깃털 투구");
    assert.equal(translateItemNameKo("empty unlocked chest"), "빈 열린 상자");
    // Guardrail: SELECT_MENU must test canonical promptTitle, never translated h.textContent!
    const mainSrcCheck = fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8");
    assert.ok(
      mainSrcCheck.includes("isDoWhatMenuPrompt(promptTitle)") &&
        mainSrcCheck.includes("isSpellMenuPrompt(promptTitle)") &&
        !mainSrcCheck.includes("isDoWhatMenuPrompt(h.textContent"),
      "SELECT_MENU must pass canonical English promptTitle to isDoWhatMenuPrompt/isSpellMenuPrompt so Korean menus still classify actions"
    );
  } finally {
    setLocale("en", { syncUrl: false });
  }
}

// 211. Event Chronicle is text-selectable & copyable (#btn-log-copy), and Modern tutorial + prinv lines translate cleanly to Korean
{
  const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
  const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
  assert.ok(html.includes('id="btn-log-copy"'), "Event Chronicle header must expose Copy button");
  assert.ok(css.includes("#msg-log {") && css.includes("user-select: text;"), "Event Chronicle log must allow drag-selection");
  assert.equal(withJosa("강아지", "와/과"), "강아지와");
  assert.equal(withJosa("고블린", "와/과"), "고블린과");
  assert.equal(translateEngineMessageKo("You displace your little dog."), "동료 강아지와 자리를 바꿨습니다.");
  assert.equal(
    translateEngineMessageKo("You stop. Your little dog is in the way!"),
    "발걸음을 멈췄습니다. 동료 강아지가 길을 막고 있습니다!"
  );
  assert.equal(
    translateEngineMessageKo("Hmmm, the chest turns out to be locked."),
    "흠, 상자가 잠겨 있습니다."
  );
  assert.equal(
    translateEngineMessageKo("You start bashing it with your dwarvish spear."),
    "드워프 창으로 자물쇠를 내리쳐 부수기 시작합니다."
  );
  assert.equal(
    translateEngineMessageKo("You succeed in forcing the lock."),
    "자물쇠를 강제로 부수는 데 성공했습니다."
  );
  assert.equal(
    translateEngineMessageKo("Your dwarvish spear glows blue for a moment."),
    "드워프 창이 잠시 푸른 빛을 발했습니다."
  );
  assert.equal(
    translateEngineMessageKo("Your iron shoes glow silver for a while."),
    "철 신발이 한동안 은빛을 발했습니다."
  );
  assert.equal(
    translateEngineMessageKo("Your dwarvish spear violently glows blue for a while and then evaporates."),
    "드워프 창이 한동안 격렬하게 푸른 빛을 발하더니 증발해 사라졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("Your plate mail is covered by a shimmering golden shield!"),
    "판금 갑옷이 찬란한 황금빛 보호막으로 감싸였습니다!"
  );
  assert.equal(
    translateEngineMessageKo("Your dwarvish spear suddenly vibrates unexpectedly."),
    "드워프 창이 갑자기 불안하게 진동했습니다."
  );
  assert.equal(translateEngineMessageKo("This is an identify scroll."), "감정의 두루마리입니다.");
  assert.equal(translateEngineMessageKo("A map coalesces in your mind!"), "머릿속에 이 층의 지도가 선명하게 떠올랐습니다!");
  assert.equal(translateEngineMessageKo("You get zapped!"), "전격에 감전되었습니다!");
  assert.equal(
    translateEngineMessageKo("The grid bug bites! You get zapped!"),
    "그리드 버그가 당신을 물었습니다! 전격에 감전되었습니다!"
  );
  assert.equal(translateEngineMessageKo("The zap doesn't shock you!"), "전격 저항 덕분에 감전되지 않았습니다!");
  assert.equal(translateEngineMessageKo("The newt is zapped!"), "도롱뇽이 전격에 감전되었습니다!");
  assert.equal(translateEngineMessageKo("Slain Grid Bug!"), "그리드 버그 처치!");
  assert.equal(translateEngineMessageKo("Hit Balrog! ×2"), "발록 명중! ×2");
  assert.equal(translateEngineMessageKo("Grid Bug missed"), "그리드 버그 공격 빗나감");
  assert.equal(translateEngineMessageKo("Door is locked"), "문이 잠겨 있습니다");
  assert.equal(
    translateEngineMessageKo("You hear someone counting gold coins."),
    "어디선가 금화 세는 소리가 들립니다."
  );
  assert.equal(
    translateEngineMessageKo("You hear the chime of a cash register."),
    "금전 등록기 종소리가 들립니다."
  );
  assert.equal(
    translateEngineMessageKo("You hear someone praising Tyr."),
    "어디선가 티르를 찬양하는 소리가 들립니다."
  );
  assert.equal(
    translateEngineMessageKo('The voice of Tyr booms: "Mortal, thou hast done well!"'),
    '티르의 장엄한 음성이 울려 퍼집니다: "필멸자여, 참으로 훌륭히 해냈노라!"'
  );
  assert.equal(
    translateEngineMessageKo('The voice of Tyr thunders: "Mortal, thou hast done well!"'),
    '티르의 장엄한 음성이 울려 퍼집니다: "필멸자여, 참으로 훌륭히 해냈노라!"'
  );
  assert.equal(translateThreatProfileKo("Astral Rider", "").headline, "종말의 기수");
  assert.equal(translateThreatProfileKo("Fast & Poisonous", "").headline, "고속 이동 · 맹독");
  assert.equal(
    translateEngineMessageKo("With great effort you move the boulder."),
    "온 힘을 다해 바위를 밀어 움직였습니다."
  );
  assert.equal(
    translateEngineMessageKo("The boulder falls into and plugs a hole in the floor!"),
    "바위가 떨어져 바닥의 구멍을 메웠습니다!"
  );
  assert.equal(
    translateEngineMessageKo('"In return for thy service, I grant thee the gift of Immortality!"'),
    '"그대의 충성에 보답하여 불멸의 축복을 내리노라!"'
  );
  assert.equal(
    translateEngineMessageKo("You ascend to the status of Demigoddess..."),
    "당신은 반신의 경지에 올랐습니다..."
  );
  assert.equal(
    translateEngineMessageKo("You offer the Amulet of Yendor to Tyr..."),
    "티르에게 옌도르의 아뮬렛을 제물로 바쳤습니다..."
  );
  assert.equal(translateItemNameKo("Bag of Holding Containing 11 Items"), "차원의 가방 · 11개 보관 중");
  assert.equal(translateItemNameKo("Excalibur [Lawful Long Sword]"), "엑스칼리버 · 질서 롱소드");
  assert.equal(translateItemNameKo("Potion of Healing (Emerald) {buy 27}"), "치유의 물약 · 에메랄드빛 · 구매 27");
  assert.equal(translateItemNameKo("0 of 7 Candles Attached"), "양초 0/7개 장착");
  assert.equal(translateEngineMessageKo("Reflected off your shield!"), "방패에서 튕겨 나갔습니다!");
  assert.equal(
    translateEngineMessageKo("Overloaded — drop items before you can move!"),
    "짐이 너무 무겁습니다. 물건을 버려야 움직일 수 있습니다!"
  );
  assert.equal(translateEngineMessageKo("You can move again."), "마비가 풀려 다시 움직일 수 있습니다.");
  assert.equal(translateEngineMessageKo("Picked up 3 Gold Pieces"), "금화 3개를 주웠습니다.");
  assert.equal(translateEngineMessageKo("The little dog misses the lichen."), "강아지가 이끼 괴물 공격에 빗나갔습니다.");
  assert.equal(translateEngineMessageKo("The kitten misses it."), "아기 고양이가 상대 공격에 빗나갔습니다.");
  assert.equal(translateEngineMessageKo("The kitten bites it."), "아기 고양이가 상대를 물었습니다.");
  assert.equal(
    translateEngineMessageKo("There's some graffiti on the floor here."),
    "바닥에 누군가 남긴 낙서가 있습니다."
  );
  assert.equal(
    translateEngineMessageKo("You see a message scrawled in blood here."),
    "이곳에 피로 휘갈겨 쓴 글씨가 보입니다."
  );
  assert.equal(
    translateEngineMessageKo("As you kick the door, it crashes open!"),
    "문을 발로 차자 요란하게 부서지며 열렸습니다!"
  );
  assert.equal(translateEngineMessageKo("Whammm!!"), "쾅!!");
  assert.equal(translateEngineMessageKo("Thwack!!"), "퍽!!");
  assert.equal(translateEngineMessageKo("Entering the tutorial."), "인터랙티브 튜토리얼에 입장했습니다.");
  assert.equal(
    translateEngineMessageKo("Note that your AC changed because your armor has been removed for the tutorial."),
    "튜토리얼 진행을 위해 갑옷이 해제되어 방어도(AC)가 변경되었습니다."
  );
  assert.equal(
    translateEngineMessageKo("You wobble unsteadily in the air."),
    "공중에서 몸이 불안정하게 흔들립니다."
  );
  assert.equal(
    translateEngineMessageKo("You float gently to the floor."),
    "바닥으로 부드럽게 내려앉았습니다."
  );
  assert.equal(
    translateEngineMessageKo("Your limbs are stiffening."),
    "사지가 점점 굳어지고 있습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You see an image of someone stalking you."),
    "누군가 당신을 뒤쫓는 환영이 보입니다."
  );
  assert.equal(translateEngineMessageKo("But it disappears."), "하지만 이내 사라졌습니다.");
  assert.equal(translateEngineMessageKo("The fountain dries up!"), "분수가 말라 버렸습니다!");
  assert.equal(translateEngineMessageKo("You feel a strange sensation."), "기이한 감각이 온몸을 스칩니다.");
  assert.equal(translateEngineMessageKo("The kitten drops a gold piece."), "아기 고양이가 금화를 내려놓습니다.");
  assert.equal(translateEngineMessageKo("The kitten mews!"), "아기 고양이가 울음소리를 냅니다.");
  assert.equal(
    translateEngineMessageKo("This lichen corpse tastes terrible!"),
    "이끼 괴물 시체는 맛이 끔찍합니다!"
  );
  assert.equal(
    translateEngineMessageKo("This newt corpse tastes okay."),
    "도롱뇽 시체는 그럭저럭 먹을 만합니다."
  );
  assert.equal(
    translateEngineMessageKo("This jackal corpse is tough."),
    "자칼 시체는 꽤 질깁니다."
  );
  assert.equal(
    translateEngineMessageKo("You miss Shadowhawk's ghost."),
    "Shadowhawk의 유령 공격이 빗나갔습니다."
  );
  assert.equal(translateMonsterNameKo("Izchak the shopkeeper"), "상점 주인 Izchak");
  assert.equal(translateEngineMessageKo("The little dog drops a tin."), "강아지가 통조림을 내려놓습니다.");
  assert.equal(translateEngineMessageKo("You attack thin air."), "허공을 향해 공격했습니다.");
  assert.equal(
    translateEngineMessageKo("The goblin doesn't seem harmed."),
    "고블린은 전혀 다치지 않은 듯합니다."
  );
  assert.equal(
    translateEngineMessageKo("This water gives you bad breath!"),
    "이 물을 마시자 입에서 지독한 냄새가 납니다!"
  );
  assert.equal(
    translateEngineMessageKo("You dream that you hear the splashing of a naiad."),
    "꿈속에서 물보라 치는 소리가 들립니다."
  );
  assert.equal(
    translateEngineMessageKo("No unexplored floor visible — search walls or take stairs!"),
    "더 이상 탐험할 곳이 보이지 않습니다. 벽을 탐색하거나 계단을 이용하세요!"
  );
  assert.equal(
    translateEngineMessageKo("Took damage — Auto-Explore paused."),
    "피해를 입어 자동 탐험을 중단했습니다."
  );
  assert.equal(
    translateEngineMessageKo("No stairs down discovered on this floor yet."),
    "이 층에서 아직 내려가는 계단을 발견하지 못했습니다."
  );
  assert.equal(
    translateEngineMessageKo("You avoid stepping into the pool of water."),
    "물웅덩이에 빠지지 않도록 발걸음을 피했습니다."
  );
  assert.equal(
    translateEngineMessageKo("You stop at the edge of the lava."),
    "용암 가장자리에서 발걸음을 멈췄습니다."
  );
  // Korean item labels (Call / Name) clamp safely on UTF-8 codepoint boundaries within PL_PSIZ (62 bytes)
  const longKo = "가나다라마바사아자차카타파하가나다라마바사아자차"; // 24 Hangul chars = 72 bytes
  const clampedKo = clampUtf8Bytes(longKo, 62);
  assert.equal(clampedKo.length, 20, "20 Hangul chars = 60 bytes <= 62 without mid-char UTF-8 truncation");
  assert.equal(new TextEncoder().encode(clampedKo).byteLength, 60);
  const parsedKoCall = parseItemDescription("a ruby potion called 치유물약");
  assert.equal(translateItemNameKo(formatItemStackLabel(parsedKoCall)), "루비빛 물약 · 치유물약");
  assert.equal(translateEngineMessageKo("You hear some noises."), "어디선가 소란스러운 소리가 들립니다.");
  assert.equal(translateEngineMessageKo("You finish your dressing maneuver."), "방어구 착용을 마쳤습니다.");
  assert.equal(translateEngineMessageKo("You finish taking off your leather armor."), "가죽 갑옷을 벗었습니다.");
  // 10,000-turn multi-role Korean playthrough sweep regressions
  assert.equal(translateEngineMessageKo("It's a wall."), "단단한 벽입니다.");
  assert.equal(translateEngineMessageKo("Not carrying anything."), "소지한 물건이 없습니다.");
  assert.equal(
    translateEngineMessageKo("This food really hits the spot!"),
    "든든하게 배를 채웠습니다!"
  );
  assert.equal(
    translateEngineMessageKo("Your wand of wishing glows feebly blue for a moment."),
    "소원의 마법봉이 잠시 희미하게 푸른 빛을 발했습니다."
  );
  assert.equal(
    translateEngineMessageKo("The Wizard of Yendor suddenly appears next to you!"),
    "옌도르의 마법사가 갑자기 바로 옆에 나타났습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You drop 3 potions of holy water."),
    "성수 3개를 버렸습니다."
  );
  assert.equal(
    translateEngineMessageKo("Konnichi wa Sam, welcome to NetHack! You are a lawful male human Samurai."),
    "Sam님, NetHack의 세계에 오신 것을 환영합니다!"
  );
  assert.equal(translateEnginePromptKo("Do what with your sack?"), "자루에 무엇을 하시겠습니까?");
  assert.equal(translateEnginePromptKo("Call an orange potion:"), "주황빛 물약 별칭 입력");
  assert.equal(
    translateEnginePromptKo("Really step into that magic portal?"),
    "정말로 마법 포털 쪽으로 들어가시겠습니까?"
  );
  assert.equal(translateEngineMessageKo("Boom!"), "콰광!");
  assert.equal(
    translateEngineMessageKo("Where do you want to center the explosion?"),
    "폭발의 중심을 어디로 지정하시겠습니까?"
  );
  assert.equal(
    translateEngineMessageKo("The kitten is caught in the tower of flame!"),
    "아기 고양이가 화염 기둥에 휩싸였습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You kill the poor kitten!"),
    "불쌍한 아기 고양이를 처치했습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You are suddenly very masculine!"),
    "갑자기 매우 남성적인 모습이 되었습니다!"
  );
  assert.equal(translateEngineMessageKo("The amulet disintegrates!"), "아뮬렛이 바스라져 사라졌습니다!");
  assert.equal(translateItemNameKo("empty broken large box"), "빈 부서진 큰 상자");
  assert.equal(
    translateEngineMessageKo("You see here an empty broken large box."),
    "바닥에 빈 부서진 큰 상자가 있습니다."
  );
  assert.equal(
    translateEngineMessageKo("Suddenly, the kitten falls through a trap door."),
    "갑자기 아기 고양이가 함정 문 아래로 떨어졌습니다."
  );
  assert.equal(
    translateEngineMessageKo("Suddenly, the grid bug disappears out of sight."),
    "갑자기 그리드 버그가 시야에서 사라졌습니다."
  );
  assert.equal(
    translateEngineMessageKo("The goblin falls into a pit!"),
    "고블린이 구덩이에 빠졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("The goblin is caught in your bear trap!"),
    "고블린이 곰 덫에 걸렸습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You escape a trap door."),
    "함정 문을 피해 지나갔습니다."
  );
  assert.equal(
    translateEngineMessageKo("You fall down a deep shaft!"),
    "깊은 수직 통로 아래로 떨어졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You find a hidden passage."),
    "숨겨진 비밀 통로를 발견했습니다."
  );
  assert.equal(
    translateEngineMessageKo("Unknown command '^M'."),
    "알 수 없는 명령 '^M'입니다."
  );
  assert.equal(translateEngineMessageKo("You miss the newt"), "도롱뇽 공격이 빗나갔습니다.");
  assert.equal(translateEngineMessageKo("Slain the Newt!"), "도롱뇽 처치!");
  assert.equal(translateEngineMessageKo("Hit Newt! ×2"), "도롱뇽 명중! ×2");
  // Regression guardrail: coalesced world bubbles in main.ts must never assign raw prev.text to span.textContent
  assert.ok(
    !mainSrc.includes("span.textContent = prev.text"),
    "coalesceCombatBubble in main.ts must render localized lines via updateWorldBubbleDomText"
  );

  // Full codebase line-by-line audit regression tests
  setLocale("ko");
  try {
  // 1. Every single one of the 24 BL_COND_NAMES HUD pills must translate in Korean
  for (const [, condLabel] of BL_COND_NAMES) {
    const koCond = t(`cond.${condLabel}`, condLabel);
    assert.notEqual(koCond, condLabel, `Missing Korean translation for cond.${condLabel}`);
  }
  // 2. Inventory category & verbs + Floor Bar actions & headers
  assert.equal(t("inv.Jewelry", "Jewelry"), "장신구");
  for (const verb of ["Unwield", "Read Spellbook", "Open / Loot", "Use / Apply", "Call / Name", "Rename"]) {
    assert.notEqual(tVerbLabel(verb), verb, `Missing Korean verb translation for ${verb}`);
  }
  for (const fl of ["Drink Sink", "Read", "Struggle Free", "Remove Towel", "Remove Blindfold", "Apply Unicorn Horn"]) {
    assert.notEqual(tFloorLabel(fl), fl, `Missing Korean floor button translation for ${fl}`);
  }
  assert.equal(translateTerrainNameKo("Caught in a bear trap"), "곰 덫에 걸림");
  assert.equal(translateTerrainNameKo("Dark Area"), "어두운 구역");
  assert.equal(translateTerrainNameKo("Strained"), "과적");
  assert.equal(translateTerrainNameKo("Hero Actions"), "영웅 행동");
  assert.equal(translateTerrainNameKo("Mine Wall"), "광산 벽");
  assert.equal(translateEngineMessageKo("Standing on Dungeon Floor"), "던전 바닥 위에 서 있음");
  assert.equal(translateEngineMessageKo("Solid rock"), "단단한 바위 벽");
  assert.equal(tContextActionLabel("Walk to Stairs Down"), "내려가는 계단으로 이동");
  // 3. Canvas callouts & tags
  assert.equal(tCanvasCallout("MISS!"), "빗나감!");
  assert.equal(tCanvasCallout("SLAIN!"), "처치!");
  assert.equal(tCanvasCallout("LEVEL UP!"), "레벨 업!");
  assert.equal(tCanvasCallout("PETRIFYING!"), "석화 위험!");
  assert.equal(tCanvasHeroTag("STONE!"), "석화!");
  assert.equal(tCanvasHeroTag("STARVING!"), "아사!");
  assert.equal(tCanvasMonTag("STN"), "기절");
  assert.equal(tCanvasBounceWarning(), "반사 피격!");
  // 4. Item status tags, charge badges, and Price ID
  assert.equal(tItemStatusTag("Offhand"), "보조 무기");
  assert.equal(tItemStatusTag("Free"), "무료");
  assert.equal(tItemStatusTag("In Quiver"), "화살통");
  const rechBadge = formatDisplayChargeBadge("3 charges · Recharged 1×", "3 charges remaining · Recharged 1 time (1:3)");
  assert.equal(rechBadge.label, "충전 3회 · 재충전 1회");
  assert.ok(rechBadge.title.includes("1회 재충전됨"), `Charge tooltip should translate recharged text: ${rechBadge.title}`);
  const pidHint = deducePriceCandidates("scroll labeled READ ME", 20, { charisma: 12 });
  assert.ok(pidHint, "20 Au scroll should yield Price ID hint");
  const koPid = formatDisplayPriceId(pidHint!);
  assert.ok(koPid.summary.startsWith("가격 감정:"), `Price ID summary must be localized: ${koPid.summary}`);
  assert.ok(koPid.tooltip.startsWith("기본가 "), `Price ID tooltip must be localized: ${koPid.tooltip}`);
  // 5. Threat Guide short tags & all 13 previously-leaking monster hover tips
  for (const shortTag of ["Curse", "Demon Lord", "Major Demon", "Heavy Melee", "Corrosive", "Lawful", "Cleric Spells & Curses"]) {
    const tp = translateThreatProfileKo(shortTag, "");
    assert.notEqual(tp.headline, shortTag, `Threat tag leaked in English: ${shortTag}`);
  }
  const lichProfile = getMonsterThreatProfile("arch-lich");
  assert.ok(lichProfile);
  const koLich = translateThreatProfileKo(lichProfile!.headline, lichProfile!.tip);
  assert.notEqual(koLich.tip, lichProfile!.tip, "Lich hover tip must be translated");
  // 6. Hero Sheet intrinsics & sources, Dungeon Atlas Drawbridge & Stash Spot
  for (const intr of ["Drain Res", "Auto-Search", "See Invis", "Invisible", "Teleport Ctrl", "Water Walk", "Flying", "Teleportitis"]) {
    assert.notEqual(tIntrinsicLabel(intr), intr, `Intrinsic pill leaked in English: ${intr}`);
  }
  assert.equal(formatDisplayIntrinsicSource("Observed"), "관찰됨");
  assert.equal(formatDisplayIntrinsicSource("Active status"), "현재 상태");
  assert.equal(tAtlasFeature("Drawbridge"), "도개교");
  assert.equal(formatDisplayStashSpot("Floor (12, 8)"), "바닥 (12, 8)");
  // 7. GETLIN Assist, Misclick Modals, Spell Cards, Crystal Ball, Conducts, Overview, IME hint, Co-op, Replay
  const koWish = localizeGetlinAssist(buildGetlinAssist("For what do you wish?"));
  assert.equal(koWish.title, "소원 빌기");
  assert.ok(koWish.options[0].label.includes("은룡 비늘 갑옷"), `Wish preset must localize: ${koWish.options[0].label}`);
  const koWarn = formatDisplayMisclickWarning({
    title: "Bag of Holding Explosion Risk!",
    body: "...",
    confirmLabel: "Put In Anyway",
  });
  assert.equal(koWarn.title, "보관의 가방 폭발 위험!");
  assert.equal(koWarn.confirmLabel, "그래도 넣기");
  assert.equal(translateSpellNameKo("force bolt"), "역장 화살");
  assert.equal(translateSpellNameKo("magic missile"), "마법 화살");
  assert.equal(tSpellSchool("Attack"), "공격");
  assert.equal(tCrystalBallLabel("Traps & Portals"), "함정 및 포털");
  assert.equal(translateConductLineKo("You have been an atheist."), "신을 믿거나 기도하지 않았습니다 (무신론).");
  assert.equal(translateOverviewBranchKo("The Gnomish Mines"), "노움 광산");
  assert.equal(translateOverviewLevelKo("Level 3"), "지하 3층");
  assert.equal(translateOverviewNoteKo("altar (lawful)"), "질서의 제단");
  assert.equal(
    translateEngineMessageKo("Switch to English keyboard or press / for Actions."),
    "영문 키보드로 전환하거나 / 키로 행동 메뉴를 여세요."
  );
  assert.equal(tCoopStatus("Waiting for MCP server..."), "MCP 서버 대기 중...");
  assert.equal(tAlignmentLabel("Lawful"), "질서");
  assert.equal(tStatAbbrev("STR"), "힘");
  assert.equal(formatDisplayReplayProgress("Encoding MP4 (10/100 frames)…"), "MP4 인코딩 중 (10/100 프레임)…");
  assert.equal(formatDisplayReplayError("Export cancelled"), "내보내기가 취소되었습니다.");
  assert.equal(translateEnginePromptKo("Adjust inventory letter to what?"), "아이템 슬롯을 어떤 문자로 변경할까요?");
  assert.equal(
    translateEngineMessageKo("Wait!  There's something there you can't see!"),
    "잠깐! 보이지 않는 무언가가 거기에 있습니다!"
  );
  assert.equal(
    translateEngineMessageKo("Wait!  There's a hidden monster there!"),
    "잠깐! 거기에 몬스터가 숨어 있습니다!"
  );
  assert.equal(
    translateEngineMessageKo("Wait!  That chest is really a small mimic!"),
    "잠깐! 저 상자는 사실 소형 미믹입니다!"
  );
  assert.equal(
    translateEngineMessageKo("You cannot auto-explore while blind."),
    "실명 상태에서는 자동 탐험을 할 수 없습니다."
  );
  assert.equal(
    translateEngineMessageKo("Blinded — Auto-Explore paused."),
    "실명 상태가 되어 자동 탐험을 중단했습니다."
  );
  assert.equal(
    translateEngineMessageKo("A gush of water hits you!"),
    "물줄기가 당신에게 쏟아졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("A gush of water hits the kitten!"),
    "물줄기가 아기 고양이에게 쏟아졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("A gush of water hits you on the head!"),
    "물줄기가 당신의 머리에 쏟아졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("A gush of water hits your right arm!"),
    "물줄기가 당신의 오른팔에 쏟아졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You are caught in a bear trap."),
    "곰 덫에 발이 잡혀 있습니다."
  );
  assert.equal(
    translateEngineMessageKo("You finally wriggle free."),
    "마침내 몸을 비틀어 빠져나왔습니다!"
  );
  assert.equal(
    translateEngineMessageKo("You crawl to the edge of the pit."),
    "구덩이 가장자리로 기어 올라왔습니다."
  );
  assert.equal(
    translateEngineMessageKo("You produce a strange whistling sound."),
    "기묘한 휘파람 소리를 냈습니다."
  );
  assert.equal(
    translateEngineMessageKo("Your kitten shifts location."),
    "아기 고양이가 위치를 옮겼습니다."
  );
  assert.equal(
    translateEngineMessageKo("You hear an A note squeak in the distance."),
    "멀리서 A음으로 삐걱거리는 소리가 들립니다."
  );
  assert.equal(
    translateEngineMessageKo("A board beneath you squeaks a C note loudly."),
    "발밑의 널빤지가 C음으로 크게 삐걱거렸습니다."
  );
  assert.equal(
    translateEngineMessageKo("A board beneath the kitten squeaks an E note loudly."),
    "아기 고양이 발밑의 널빤지가 E음으로 크게 삐걱거렸습니다."
  );
  assert.equal(
    translateEngineMessageKo("You succeed in unlocking the chest."),
    "상자의 잠금을 해제했습니다."
  );
  assert.equal(
    translateEnginePromptKo("Unlock it with your key?"),
    "열쇠로 잠금을 해제하시겠습니까?"
  );
  assert.equal(
    translateEnginePromptKo("There is a large box here; unlock it?"),
    "이곳에 큰 상자가 있습니다. 잠금을 해제하시겠습니까?"
  );
  assert.equal(
    translateEngineMessageKo("The book was coated with contact poison!"),
    "마법서에 접촉 독이 발려 있었습니다!"
  );
  assert.equal(
    translateEngineMessageKo("The spellbook crumbles to dust!"),
    "마법서가 가루가 되어 부서졌습니다!"
  );
  assert.equal(
    translateEngineMessageKo('You know "force bolt" quite well already.'),
    '"역장 화살" 주문은 이미 충분히 잘 알고 있습니다.'
  );
  // Plural singularization matrix (-ies vs -ie+s, -ves vs -fe/-ff, "X of Y" plurals)
  assert.equal(translateItemNameKo("2 cream pies"), "크림 파이 2개");
  assert.equal(translateEngineMessageKo("You see here 2 cream pies."), "바닥에 크림 파이 2개가 있습니다.");
  assert.equal(translateEngineMessageKo("Picked up 2× Cream Pies"), "크림 파이 2개를 주웠습니다.");
  assert.equal(translateItemNameKo("3 fortune cookies"), "포춘 쿠키 3개");
  assert.equal(translateItemNameKo("2 knives"), "나이프 2개");
  assert.equal(translateItemNameKo("2 eucalyptus leaves"), "유칼립투스 잎 2개");
  assert.equal(translateItemNameKo("2 sprigs of wolfsbane"), "늑대독 풀 2개");
  assert.equal(translateItemNameKo("3 worthless pieces of blue glass"), "푸른 유리 조각 3개");
  assert.equal(translateItemNameKo("2 rubies"), "루비 2개");
  assert.equal(translateMonsterNameKo("human zombies"), "인간 좀비");
  assert.equal(
    translateEnginePromptKo("Step into vapor cloud?"),
    "정말로 수증기 구름 쪽으로 들어가시겠습니까?"
  );
  assert.equal(
    translateEnginePromptKo("Step into that poison gas cloud?"),
    "정말로 독가스 구름 쪽으로 들어가시겠습니까?"
  );
  assert.equal(
    translateEngineMessageKo("The gas cloud around you dissipates."),
    "주변의 가스 구름이 흩어졌습니다."
  );
  assert.equal(
    translateEngineMessageKo("You stumble into a spider web!"),
    "거미줄에 걸려들었습니다!"
  );
  assert.equal(
    translateEngineMessageKo("The goblin is caught in a spider web."),
    "고블린이 거미줄에 걸렸습니다."
  );
  assert.equal(translateItemNameKo("your fingertip"), "손가락 끝");
  assert.equal(translateItemNameKo("bare hands"), "맨손");
  // Residual audit + exhaustive interactive Chrome playtest regression matrix
  assert.equal(translateTerrainNameKo("No Door"), "빈 문틀");
  assert.equal(translateItemNameKo("Scroll (Scare Monster)"), "두루마리 · 몬스터 공포");
  assert.equal(translateLevelDescKo("Earth"), "대지의 차원");
  assert.equal(translateLevelDescKo("Tutorial:1"), "튜토리얼 1구역");
  assert.equal(translateEnginePromptKo("What would you like to drop?"), "무엇을 버리시겠습니까?");
  assert.equal(translateEnginePromptKo("Pick a skill to advance:"), "강화할 숙련도를 선택하세요:");
  assert.equal(
    translateEnginePromptKo("There is an empty unlocked chest here, tip it?"),
    "이곳에 빈 열린 상자가 있습니다. 내용물을 쏟으시겠습니까?"
  );
  assert.equal(translateOverviewBranchKo("The Dungeons of Doom: levels 1 to 25"), "운명의 던전: 지하 1층~25층");
  assert.equal(translateOverviewNoteKo("A general store, an altar to Tyr."), "잡화점, 티르의 제단");
  assert.equal(translateOverviewNoteKo("<- You are here."), "← 현재 위치");
  assert.equal(translateOverviewNoteKo("Summoned by the Norn."), "노른의 소환을 받음");
  assert.equal(translateMonsterNameKo("lurkers above"), "천장 매복자");
  assert.equal(translateMonsterNameKo("energy vortices"), "에너지 소용돌이");
  assert.equal(translateMonsterNameKo("violet fungi"), "보라빛 버섯");
  assert.equal(translateMonsterNameKo("homunculi"), "호문쿨루스");
  assert.equal(translateMonsterNameKo("mumakil"), "무마크");
  setLocale("ko");
  try {
    assert.equal(tMenuOptionLabel("bare handed combat [Unskilled]").label, "맨손 격투 [미숙]");
    assert.equal(tMenuOptionLabel("# long sword [Expert]").label, "# 장검 [전문가]");
    assert.equal(tMenuOptionLabel("by level, low to high").label, "레벨 낮은 순");
    assert.equal(tMenuOptionLabel("a monster").label, "몬스터에게 이름 붙이기");
    assert.equal(tContextActionLabel("Hit yourself with this cream pie"), "자신에게 크림 파이 던지기");
    assert.equal(tItemStatusTag("In Quiver Pouch"), "화살통 주머니");
    assert.equal(tItemStatusTag("Wielded in Right Hand"), "오른손 장착");
  } finally {
    setLocale("en");
  }
  assert.ok(
    mainSrc.includes('#touch-dpad button[data-dir="${k}"]') && !mainSrc.includes('#touch-dpad button[data-key="${k}"]'),
    "Touch D-pad tooltips must target data-dir attributes matching web/index.html"
  );
  // Regression test: Auto-Explore must abort when blind and never oscillate between two visited frontiers
  assert.equal(
    getPathAbortReason({
      hp: 20,
      hpMax: 20,
      peakHp: 20,
      uhs: 1,
      hostileNearby: false,
      stopOnHostile: true,
      isExplore: true,
      blind: true,
    }),
    "Blinded — Auto-Explore paused."
  );
  assert.equal(
    getPathAbortReason({
      hp: 20,
      hpMax: 20,
      peakHp: 20,
      uhs: 1,
      hostileNearby: false,
      stopOnHostile: true,
      isExplore: false,
      blind: true,
    }),
    null,
    "Direct click-to-walk on known tiles should still work while blind"
  );
  {
    const blindCells: MapCell[] = Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ({
      x: i % MAP_COLS,
      y: Math.floor(i / MAP_COLS),
      fgTile: WEB_TILE_NONE,
      bgTile: WEB_TILE_NONE,
      ttyChar: 0,
      color: 7,
      mgFlags: 0,
      seen: false,
      visible: false,
    }));
    const floorIdxA = 5 * MAP_COLS + 10;
    const floorIdxB = 5 * MAP_COLS + 11;
    blindCells[floorIdxA].seen = true;
    blindCells[floorIdxA].fgTile = 1272;
    blindCells[floorIdxB].seen = true;
    blindCells[floorIdxB].fgTile = 1272;
    const t1 = findAutoExploreTarget(blindCells, { x: 10, y: 5 }, null, undefined, false, new Set(["10,5"]));
    assert.deepEqual(t1, { x: 11, y: 5 });
    const t2 = findAutoExploreTarget(blindCells, { x: 11, y: 5 }, null, undefined, false, new Set(["10,5", "11,5"]));
    assert.equal(t2, null, "Must not ping-pong back to already-visited frontier tile when no new tiles were revealed");
  }
  assert.ok(
    mainSrc.includes('pushSyntheticHeroBubble("You cannot auto-explore while blind."') &&
      mainSrc.includes("visitedExploreFrontiers"),
    "main.ts must block Auto-Explore while blind and track visitedExploreFrontiers to prevent oscillation"
  );
  assert.ok(
    mainSrc.includes("const isDiag = Math.abs(dx) === 1 && Math.abs(dy) === 1;") &&
      mainSrc.includes("isDoorCell(session.cells, tx, ty, meta)"),
    "Clicking an adjacent diagonal tile across a doorway must auto-detour via A* instead of sending a rejected diagonal step"
  );
  } finally {
    setLocale("en");
  }
  assert.equal(translateEngineMessageKo("The goblin just misses!"), "고블린의 공격이 아슬아슬하게 빗나갔습니다!");
  assert.equal(translateEngineMessageKo("The goblin misses!"), "고블린의 공격이 빗나갔습니다!");
  assert.equal(translateEngineMessageKo("The goblin bites again!"), "고블린이 다시 당신을 물었습니다!");
  assert.equal(translateEngineMessageKo("The little dog bites the lichen."), "강아지가 이끼 괴물을 물었습니다.");
  assert.equal(translateEngineMessageKo("Picked up Food Ration"), "식량을 주웠습니다.");
  assert.equal(translateEngineMessageKo("Wielded +1 Dwarvish Spear"), "+1 드워프 창을 무기로 장착했습니다.");
  assert.ok(
    translateEngineMessageKo('You read: "Move around with WASD, Arrow keys, or click any tile"').includes("WASD, 방향키")
  );
  assert.ok(
    translateEngineMessageKo('You read: "Pick up items with Space (or click Pick Up below your hero)"').includes("아이템을 주우세요")
  );
}

// 219. Wall of lava / wall of water terrain regression + LocalePack multi-language architecture guardrails
{
  // Terrain: "wall of lava" & "wall of water" must NEVER collapse to "석벽"
  assert.equal(translateTerrainNameKo("wall of lava"), "용암벽");
  assert.equal(translateTerrainNameKo("wall of water"), "물벽");
  assert.equal(translateTerrainNameKo("limitless water"), "끝없는 물");
  assert.equal(translateTerrainNameKo("shallow sea"), "얕은 바다");
  assert.equal(translateTerrainNameKo("wall vertical"), "석벽");
  assert.equal(
    translateEngineMessageKo("You avoid stepping into the wall of lava."),
    "용암벽에 빠지지 않도록 발걸음을 피했습니다."
  );
  assert.equal(
    translateEngineMessageKo("You avoid stepping into the wall of water."),
    "물벽에 빠지지 않도록 발걸음을 피했습니다."
  );

  // #untrap / disarm cluster
  assert.equal(translateEngineMessageKo("You cannot disable that trap."), "그 함정은 해제할 수 없습니다.");
  assert.equal(translateEngineMessageKo("You cannot disable this trap."), "이 함정은 해제할 수 없습니다.");
  assert.equal(translateEngineMessageKo("Try filling the pit instead."), "대신 구덩이를 메워 보세요.");
  assert.equal(translateEngineMessageKo("You disarm the bear trap."), "곰 덫을 해제했습니다.");
  assert.equal(translateEngineMessageKo("You repair the squeaky board."), "삐걱이는 널빤지를 수리했습니다.");
  assert.equal(translateEngineMessageKo("That bear trap is difficult to disarm."), "그 곰 덫은 해제하기 어렵습니다.");
  assert.equal(translateEngineMessageKo("You disarm it!"), "함정을 해제했습니다!");
  assert.equal(translateEngineMessageKo("You set it off!"), "함정을 작동시키고 말았습니다!");
  assert.equal(translateEngineMessageKo("But luckily the gas cloud blows away!"), "하지만 다행히 가스 구름이 바람에 흩어졌습니다!");
  assert.equal(translateEngineMessageKo("But luckily the poisoned needle misses!"), "하지만 다행히 독침이 빗나갔습니다!");
  assert.equal(translateEngineMessageKo("A cloud of noxious gas billows from the chest."), "상자에서 유독한 가스 구름이 뿜어져 나옵니다.");
  assert.equal(translateEngineMessageKo("You feel a needle prick your finger."), "독침이 당신의 손가락을 따끔하게 찔렀습니다.");
  assert.equal(translateEngineMessageKo("The chest explodes!"), "상자가 폭발했습니다!");
  assert.equal(translateEngineMessageKo("You cannot pass through the bars."), "철창을 통과할 수 없습니다.");
  assert.equal(translateEngineMessageKo("That drawbridge is up!"), "도개교가 올라가 있습니다!");
  assert.equal(translateEngineMessageKo("It's solid stone."), "단단한 암벽입니다.");
  assert.equal(translateEngineMessageKo("It's a tree."), "나무입니다.");
  assert.equal(translateEngineMessageKo("A boulder blocks your path."), "바위가 길을 막고 있습니다.");
  assert.equal(translateEngineMessageKo("You cannot pass that way."), "그 방향으로는 지나갈 수 없습니다.");
  assert.equal(translateEngineMessageKo("Your body is too large to fit through."), "몸집이 너무 커서 지나갈 수 없습니다.");
  assert.equal(translateEngineMessageKo("The iron bars are dissolved!"), "철창이 녹아내렸습니다!");
  assert.equal(translateEngineMessageKo("You can't. It is cursed."), "해제할 수 없습니다. 저주에 걸려 있습니다.");
  assert.equal(translateEngineMessageKo("You can't.  They are cursed."), "해제할 수 없습니다. 저주에 걸려 있습니다.");
  assert.equal(translateEngineMessageKo("Your long sword is welded to your hand!"), "롱소드가 저주에 걸려 손에 들러붙었습니다!");
  assert.equal(translateEngineMessageKo("You cannot drop something welded to your hand."), "손에 들러붙은 장비는 버릴 수 없습니다.");
  assert.equal(translateEngineMessageKo("For some reason, you cannot drop the loadstone!"), "무슨 이유에서인지 무거운 돌을 버릴 수 없습니다!");

  // Complete interactive tutorial walkthrough coverage (tut-1.lua, tut-2.lua, nhlib.lua, nhcore.lua)
  assert.equal(translateEngineMessageKo('You read: "You "quaff" potions with \'q\'".'), "바닥 글씨: \"'q' 키로 물약을 마실 수 있습니다.\"");
  assert.equal(translateEngineMessageKo("You find a squeaky board."), "삐걱이는 바닥을 발견했습니다!");
  assert.equal(translateEngineMessageKo("You find a sleeping gas trap."), "수면 가스 함정을 발견했습니다!");
  assert.equal(
    translateEngineMessageKo("Looks like you're getting hungry.  You'll starve to death, unless you eat something."),
    "배가 고파지기 시작했습니다. 무언가 먹지 않으면 굶어 죽게 됩니다."
  );
  assert.equal(translateEngineMessageKo("Comestibles are eaten with 'e'"), "'e' 키나 가방(E) → 먹기로 식량을 먹을 수 있습니다.");
  assert.equal(translateEngineMessageKo("You climb up the stairs."), "계단을 올라갔습니다.");
  assert.equal(translateEngineMessageKo("You climb down the stairs."), "계단을 내려갔습니다.");
  assert.equal(translateEngineMessageKo('You learn "light".'), '"빛" 주문을 배웠습니다.');
  assert.equal(translateEngineMessageKo("You begin to memorize the runes."), "마법서의 룬 문자를 외우기 시작합니다.");
  assert.equal(translateEngineMessageKo("You stop studying."), "마법서 학습을 중단했습니다.");
  assert.equal(translateEngineMessageKo("You detect the presence of objects."), "아이템의 기척을 감지했습니다.");
  assert.equal(translateEngineMessageKo("You reveal 2 secret doors and a trap!"), "비밀 문 2개 및 함정 1개를 발견했습니다!");
  assert.equal(
    translateEngineMessageKo("You stagger under your heavy load.  Movement is very hard."),
    "무거운 짐에 비틀거립니다. 이동하기 매우 힘듭니다."
  );
  assert.equal(translateEngineMessageKo("You feel here a knife."), "바닥에서 나이프가 만져집니다.");
  assert.equal(translateEngineMessageKo("You begin two-weapon combat."), "쌍수 전투를 시작합니다.");
  assert.equal(translateEngineMessageKo("You activated a magic portal!"), "마법 포털을 작동시켰습니다!");
  assert.equal(translateEnginePromptKo("There are 2 candy bars here; eat one?"), "바닥에 초코바 2개가 있습니다. 하나 드시겠습니까?");
  assert.equal(translateEnginePromptKo("Things that are here"), "현재 바닥에 있는 물건");
  assert.equal(translateEnginePromptKo("Tip: Farlooking or selecting a map location"), "팁: 지도 둘러보기 및 위치 선택");
  assert.equal(isItemListWindowTitle("Things that are here"), true);

  // C-corpus topic pack coverage & live fuzz regressions
  assert.equal(translateEngineMessageKo("The Angel of Odin zaps you with a magic missile!"), "오딘의 천사가 당신에게 마법 화살을 발사했습니다!");
  assert.equal(translateEngineMessageKo("But it reflects from your shield!"), "하지만 방패에서 튕겨 나갔습니다!");
  assert.equal(translateEngineMessageKo("The purple worm swallows you whole!"), "보라 지렁이가 당신을 통째로 삼켜 버렸습니다!");
  assert.equal(translateEngineMessageKo("As you pronounce the formula on it, the scroll disappears."), "주문을 외우자 두루마리가 사라졌습니다.");
  assert.equal(translateEngineMessageKo("You turn into a giant rat!"), "거대 쥐로 변신했습니다!");
  assert.equal(translateEngineMessageKo("Ooph! This tastes like liquid fire!"), "윽! 불타는 독주 같은 맛이 납니다!");
  assert.equal(translateEngineMessageKo("You find you must drop your quarterstaff!"), "어쩔 수 없이 육척봉을 떨어뜨려야 했습니다!");
  assert.equal(translateEngineMessageKo("The Orb of Fate damages your vision!"), "운명의 보주가 시야를 해칩니다!");
  assert.equal(translateEngineMessageKo("Pestilence moves the Angel of Loki out of the way!"), "역병의 기사가 로키의 천사를 옆으로 밀어냈습니다!");
  assert.equal(translateEngineMessageKo("The guardian Angel of Tyr knocks the fire ant backward with a powerful blow!"), "티르의 수호 천사가 강력한 일격으로 불개미를 날려 버렸습니다!");
  assert.equal(translateEngineMessageKo("The guardian Angel of Tyr's silver mace is not affected by heat."), "티르의 수호 천사의 은 메이스는 열기의 영향을 받지 않았습니다.");
  assert.equal(translateEngineMessageKo("Your wand of cancellation breaks apart and explodes!"), "무효화의 마법봉이 산산이 부서지며 폭발했습니다!");
  assert.equal(translateEngineMessageKo("The cobra's bite was poisoned!"), "코브라의 이빨에 독이 묻어 있었습니다!");
  assert.equal(translateEngineMessageKo("You return to dwarven form!"), "드워프의 본래 모습으로 되돌아왔습니다!");
  assert.equal(translateEngineMessageKo("The blast of poison gas whizzes by you!"), "독가스 광선이 당신 옆을 휙 스쳐 지나갔습니다!");
  assert.equal(translateTerrainNameKo("Engraving in a Room"), "바닥 글씨 (방 안)");
  assert.equal(koLocalePack.translateAttributeLine?.("It is nighttime."), "현재 시각: 밤입니다.");
  assert.equal(translateEngineMessageKo("You feel smart!"), "머리가 한층 똑똑해진 기분이 듭니다!");
  assert.equal(translateEngineMessageKo("You feel very strong!"), "힘이 넘쳐흐르는 기분이 듭니다!");
  assert.equal(translateEngineMessageKo("You feel clumsy!"), "몸놀림이 둔하고 서툴러진 기분이 듭니다!");
  assert.equal(translateEngineMessageKo("You feel stealthy!"), "발소리가 은밀해진 기분이 듭니다!");
  assert.equal(translateEngineMessageKo("You're already as smart as you can get."), "이미 지능이 최대치에 도달해 더 오르지 않습니다.");
  assert.equal(translateEngineMessageKo("Your innate wisdom has improved."), "타고난 지혜가 향상되었습니다.");
  assert.equal(translateEngineMessageKo("You have so little stamina, the wand of lightning drops from your grasp."), "체력이 너무 부족해 번개의 마법봉이 손에서 떨어졌습니다.");
  assert.equal(translateEngineMessageKo("A blessed wand of lightning (0:3) hits the floor."), "축복받은 번개의 마법봉 · 충전 3이 바닥에 부딪혔습니다.");
  assert.equal(translateEngineMessageKo("Your magic lamp catches light!"), "마법 램프에 불이 붙었습니다!");
  assert.equal(translateEngineMessageKo("Your magic marker can't create braille text."), "마법 마커로는 점자 글을 적을 수 없습니다.");
  assert.equal(translateEngineMessageKo("A dart misses you."), "다트의 공격이 빗나갔습니다.");
  assert.equal(translateEngineMessageKo("The blast of flowers hits you!"), "꽃 광선에 맞았습니다!");
  assert.equal(translateEngineMessageKo("The 1st dagger misses your kitten."), "1번째 단검이 아기 고양이 공격에 빗나갔습니다.");
  assert.equal(translateEngineMessageKo("Your feet are frozen to the floor!"), "양발이 바닥에 꽁꽁 얼어붙었습니다!");
  assert.equal(translateEngineMessageKo("Your quarterstaff is covered by a shimmering opalescent shield!"), "육척봉이 찬란한 오팔빛 보호막으로 감싸였습니다!");
  assert.equal(translateEngineMessageKo("The scroll catches fire and you burn your hands."), "두루마리에 불이 붙어 양손에 화상을 입었습니다.");
  assert.equal(translateEngineMessageKo("You feel that eating the kitten was a bad idea."), "아기 고양이를 먹은 것은 좋지 않은 생각이었다는 느낌이 듭니다.");
  assert.equal(translateEnginePromptKo("In what direction do you want to dig? [njb>]"), "어느 방향으로 파시겠습니까?");
  assert.equal(translateEnginePromptKo("What would you like to identify first?"), "먼저 어떤 아이템을 감정하시겠습니까?");
  assert.equal(translateEnginePromptKo("Do you want a list of species genocided and extinct?"), "멸종 및 절멸한 몬스터 종 목록을 보시겠습니까?");

  // Misclick hazard tile resolution must skip placeholder bgTile="unexplored" and use fgTile hazard
  {
    const mockMeta = {
      tiles: Object.assign([], {
        1316: { id: 1316, name: "molten lava", sheet: "other" },
        1329: { id: 1329, name: "bear trap", sheet: "other" },
        1390: { id: 1390, name: "poison cloud", sheet: "other" },
        1469: { id: 1469, name: "unexplored", sheet: "other" },
        800: { id: 800, name: "dagger", sheet: "objects" },
      }),
    } as any;
    const lavaCell = { x: 5, y: 5, seen: true, fgTile: 1316, bgTile: 1469, ttyChar: 125, mgFlags: 0 } as any;
    const maskedTrapCell = { x: 6, y: 5, seen: true, fgTile: 800, bgTile: 1329, ttyChar: 41, mgFlags: 0 } as any;
    const cloudCell = { x: 7, y: 5, seen: true, fgTile: 1390, bgTile: 1469, ttyChar: 35, mgFlags: 0 } as any;
    assert.equal(resolveCellHazardTile(lavaCell, mockMeta)?.rawName, "molten lava");
    assert.equal(resolveCellHazardTile(maskedTrapCell, mockMeta)?.rawName, "bear trap");
    assert.equal(resolveCellHazardTile(cloudCell, mockMeta)?.rawName, "poison cloud");
    setLocale("ko", { syncUrl: false });
    try {
      const lavaWarn = formatDisplayMisclickWarning(
        checkMapClickHazard(formatTileDisplayName("molten lava", 1316), "trap", false)!
      );
      assert.equal(lavaWarn.title, "용암 위로 이동할까요?");
      const cloudWarn = formatDisplayMisclickWarning(
        checkMapClickHazard(formatTileDisplayName("poison cloud", 1390), "trap", false)!
      );
      assert.equal(cloudWarn.title, "독구름 위로 이동할까요?");
    } finally {
      setLocale("en", { syncUrl: false });
    }
  }

  // Stale hoverPath closed-loop guard & mobile camera pan bounds clamping
  {
    assert.equal(isHoverPathAlignedWithHero([], 20, 10), false);
    assert.equal(
      isHoverPathAlignedWithHero([{ x: 19, y: 10 }, { x: 18, y: 10 }], 20, 10),
      true,
      "Adjacent first step is valid"
    );
    assert.equal(
      isHoverPathAlignedWithHero([{ x: 19, y: 9 }, { x: 18, y: 9 }], 20, 10),
      true,
      "Diagonal adjacent first step is valid"
    );
    assert.equal(
      isHoverPathAlignedWithHero([{ x: 13, y: 9 }, { x: 14, y: 9 }, { x: 19, y: 10 }], 20, 10),
      false,
      "Stale path starting 7 tiles away from moved hero must be rejected"
    );

    const seenCells = [
      { x: 10, y: 5, seen: true },
      { x: 30, y: 15, seen: true },
      { x: 75, y: 19, seen: false },
    ] as unknown as Parameters<typeof clampCameraPanOffset>[0];
    // Hero at (20, 10); explored bounds [10..30, 5..15] + 3 margin => [7..33, 2..18]
    const within = clampCameraPanOffset(seenCells, 20, 10, -5, 3, 3);
    assert.deepEqual(within, { panX: -5, panY: 3 });
    const tooFarLeft = clampCameraPanOffset(seenCells, 20, 10, -40, -25, 3);
    assert.deepEqual(tooFarLeft, { panX: -13, panY: -8 });
    const tooFarRight = clampCameraPanOffset(seenCells, 20, 10, 50, 25, 3);
    assert.deepEqual(tooFarRight, { panX: 13, panY: 8 });
  }

  // Parameterized tf() interpolation in EN and KO
  assert.equal(tf("item.slot", "Slot {slot}", { slot: "a" }), "Slot a");
  setLocale("ko", { syncUrl: false });
  try {
    assert.equal(tf("item.slot", "Slot {slot}", { slot: "a" }), "슬롯 a");
    assert.equal(tf("inspect.dist", "Dist {dist}", { dist: 3 }), "거리 3칸");
  } finally {
    setLocale("en", { syncUrl: false });
  }

  // Plug-in 3rd language LocalePack works without touching main.ts or cinematics.ts
  registerLocalePack(
    {
      code: "ja",
      ui: {
        "hud.inventory": "持ち物",
        "item.slot": "スロット {slot}",
      },
      translateItemName: (raw) => (raw === "long sword" ? "ロングソード" : raw),
    },
    { code: "ja", shortLabel: "日本語", nativeLabel: "日本語", bcp47: "ja", aliases: ["ja", "jp", "japanese"] }
  );
  setLocale("ja", { syncUrl: false });
  try {
    assert.equal(isLocalized(), true);
    assert.equal(t("hud.inventory", "Inventory"), "持ち物");
    assert.equal(tf("item.slot", "Slot {slot}", { slot: "b" }), "スロット b");
    assert.deepEqual(formatDisplayItem("long sword"), { text: "ロングソード", hoverEn: "long sword" });
    assert.equal(buildLocalizedUrl("https://example.com/", "ja"), "/?lang=ja");
  } finally {
    setLocale("en", { syncUrl: false });
  }

  // Static architecture guardrails: zero inline isKorean() calls & zero Hangul literals outside locales/ko/
  const walkTs = (dir: string, out: string[] = []): string[] => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = nodePath.join(dir, ent.name);
      if (ent.isDirectory()) walkTs(full, out);
      else if (ent.name.endsWith(".ts")) out.push(full);
    }
    return out;
  };
  const allSrcTs = walkTs(nodePath.resolve("web/src"));
  for (const file of allSrcTs) {
    const rel = nodePath.relative(nodePath.resolve("web/src"), file);
    const src = fs.readFileSync(file, "utf8");
    if (rel !== "i18n/index.ts") {
      assert.ok(!/\bisKorean\s*\(/.test(src), `Inline isKorean() call found in web/src/${rel}`);
    }
    if (!rel.startsWith("i18n/locales/ko/") && rel !== "i18n/types.ts") {
      assert.ok(!/[\uAC00-\uD7A3]/.test(src), `Hardcoded Hangul found outside locales/ko in web/src/${rel}`);
    }
  }

  // Lazy-loading guardrail: i18n/index.ts must only dynamically import locales/ko, never statically
  const routerSrc = fs.readFileSync(nodePath.resolve("web/src/i18n/index.ts"), "utf8");
  assert.ok(!/from\s+["']\.\/(?:koEngine|locales\/ko)/.test(routerSrc), "i18n/index.ts must not statically import Korean pack");
  assert.ok(routerSrc.includes('import("./locales/ko/index")'), "i18n/index.ts must lazy-load Korean pack via dynamic import()");
}

console.log("OK: Phase 3 UX, A* pathfinding, context bubbles, world bubbles, text parser, telemetry diffing, complete interaction audit, and inventory unit tests passed.");
