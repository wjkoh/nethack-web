import {
  BL_COND_NAMES,
  BL_FIELD,
  CAPACITY_STATES,
  HUNGER_STATES,
  LADDER_FLAG,
  MG_FLAGS,
  TERRAIN_TYP,
  WEB_MON,
  WEB_OBJ,
  WEB_REQ,
  WEB_TILE_NONE,
  type InputRequest,
  type MenuItemEvent,
} from "./engine/protocol";
import {
  MAP_COLS,
  MAP_ROWS,
  NetHackBrowserSession,
} from "./engine/session";
import {
  DIRS_8,
  buildVisibleScreenSnapshot,
  buildWaitOrSearchKeys,
  classifyTravelBlockMessage,
  deltaToDirKey,
  findAutoExploreTarget,
  findNearestSeenFeature,
  findPathAStar,
  findReachableSeenFeature,
  getPathAbortReason,
  getRestAbortReason,
  hasAtomicPendingStep,
  hasNearbyLiveHostile,
  isCellHostile,
  isDoorCell,
  isExploreInterestingCell,
  isRestHazardMessage,
  isSokobanLikeLevel,
  isTelemetryMonsterRevealed,
  pickStruggleDirectionKey,
  resolveBlockedWalkMessage,
  shouldDeferPrefixedKey,
  shouldEmitTravelAbortBubble,
  snapToNearestWalkable,
  type GridPoint,
} from "./engine/pathfinding";
import { DungeonAudio } from "./render/audio";
import { WebGL2DungeonRenderer, type RenderMode } from "./render/webgl2";
import {
  ReplayRecorder,
  createReplaySessionView,
  decodeReplayBytes,
  encodeReplayBlob,
  reconstructSessionViewAt,
} from "./replay/recorder";
import { buildDirectorTimeline } from "./replay/director";
import {
  drawReplayCinemaOverlay,
  exportReplayVideo,
  triggerBlobDownload,
} from "./replay/exporter";
import type { ReplayPacingMode } from "./replay/types";
import {
  enHintTitle,
  formatDisplayAppearance,
  formatDisplayAttrSectionTitle,
  formatDisplayAttributeLine,
  formatDisplayChargeBadge,
  formatDisplayConductLine,
  formatDisplayCustomLabel,
  formatDisplayDeathCause,
  formatDisplayEntity,
  formatDisplayHeroTitle,
  formatDisplayIntrinsicSource,
  formatDisplayItem,
  formatDisplayLevel,
  formatDisplayMessage,
  formatDisplayMisclickWarning,
  formatDisplayMonster,
  formatDisplayOverviewBranch,
  formatDisplayOverviewLevel,
  formatDisplayOverviewNote,
  formatDisplayPriceId,
  formatDisplayPrompt,
  formatDisplayReplayError,
  formatDisplayReplayProgress,
  formatDisplaySpellName,
  formatDisplayStashSpot,
  formatDisplayTerrain,
  formatDisplayThreatProfile,
  getLocale,
  getSupportedLocales,
  initLocale,
  isLocalized,
  localizeGetlinAssist,
  onLocaleChange,
  setLocale,
  t,
  tf,
  tActionLabel,
  tAlignmentLabel,
  tAtlasFeature,
  tBranchName,
  tContextActionLabel,
  tCoopStatus,
  tCrystalBallLabel,
  tDangerTag,
  tFloorLabel,
  tGearSlot,
  tIntrinsicLabel,
  tItemStatusTag,
  tMenuOptionLabel,
  tRaceName,
  tRoleName,
  tRoleTag,
  tSpellSchool,
  tStatAbbrev,
  tVerbLabel,
} from "./i18n/index";
import {
  buildCoopVisibleSnapshot,
  CoopBridgeClient,
  type CoopMode,
  type CoopSuggestion,
} from "./ui/coopClient";
import {
  buildInventoryQuickUseYnAuto,
  buildTileContextActions,
  canOfferQuickElbereth,
  classifyFloorContainers,
  computeFloorBarPosition,
  describeAltar,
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
  summarizeUnpaidItems,
  updateFaceDirtyFromMessage,
  type ContextAction,
  type TileContextMenuModel,
  shouldHideFloorBarForOverlay,
} from "./ui/contextBubble";
import {
  findDuplicateItemSlots,
  isEdibleItemName,
  isHeroWearingGloves,
  isPetrifyingCorpseName,
  makeTileSpriteEl,
  parseInventoryItems,
  selectQuickBeltItems,
  selectSafeMultiMenuIds,
} from "./ui/inventory";
import {
  classifyMessageToWorldBubble,
  coalesceCombatBubble,
  computeBubbleLiftMult,
  describeMovementRestriction,
  describeSilentZapOutcome,
  hasHeroOverheadStatusTag,
  isRestoreFinishedMessage,
  isStaleRestoreBubbleText,
  isWorldBubbleOutOfView,
  resolveBubbleCollisions,
  type BubbleBox,
  type WorldOverlayBubble,
} from "./ui/worldBubbles";
import {
  CRYSTAL_BALL_SYMBOLS,
  classifyDoWhatOption,
  clampUtf8Bytes,
  classifyLogCategory,
  cleanMenuOption,
  formatChargeBadge,
  formatItemStackLabel,
  formatTileDisplayName,
  formatTileTargetBannerText,
  classifyEndgameDisclosureWindow,
  extractDeathCause,
  extractFinalScore,
  parseGenocidedWindow,
  shouldShowVanquishedCountBadge,
  upsertHallOfFameEntry,
  type HallOfFameEntry,
  formatLogLine,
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
  parseShopFloorSaleMessage,
  type CachedShopFloorPrice,
  parseConductsWindow,
  parseDiscoveriesLines,
  parseDungeonOverviewWindow,
  parseItemDescription,
  parseMorgueAttributes,
  parseSpellMenuRow,
  parseTextWindowContent,
  parseVanquishedWindow,
  parseYnPromptMeta,
  resolveDisplayTileId,
  resolveEffectiveHudHP,
  resolveYnPreferredChoice,
  shouldHideTerminalHint,
  stripKeyPrefix,
  translateModernTutorialText,
  ynChoiceLabel,
  type ParsedItem,
} from "./ui/textParser";
import {
  buildGetlinAssist,
  findTileIdByName,
  resolveItemTileId,
  searchAllEntities,
  searchAllMonsters,
  type AssistOption,
} from "./ui/getlinAssist";
import {
  buildHoverPathPreview,
  resolveCellHazardTile,
  traceLineOfFire,
} from "./ui/tacticalOverlays";
import {
  buildVisibleHostileChips,
  checkItemActionSafety,
  checkMapClickHazard,
  checkPrayerSafety,
  getMonsterThreatProfile,
  type MisclickWarning,
} from "./ui/threatGuide";
import { isImeComposingCommit, resolveEffectiveKey } from "./ui/keyboardIme";
import { deducePriceCandidates } from "./ui/priceId";
import { buildHeroEquipmentSlots, compactGearDisplayName, inferObservedIntrinsics } from "./ui/heroSheet";
import {
  createEmptyAtlas,
  loadAtlasFromStorage,
  recordContainerStash,
  recordFloorStash,
  saveAtlasToStorage,
  scanLevelFeaturesFromCells,
  searchStashLedger,
  updateAtlasLevelFeatures,
  type AtlasBranchName,
  type DungeonAtlasState,
} from "./ui/dungeonAtlas";
import {
  buildAscensionCrestSvg,
  buildCarvedTombstoneSvg,
  isAscensionNarration,
  isPrologueWindow,
  isTombstoneWindow,
  parseTombstoneData,
  renderCinematicAscension,
  renderCinematicPrologue,
  resolveMorgueGold,
} from "./ui/cinematics";

const glCanvas = document.getElementById("gl-canvas") as HTMLCanvasElement;
const hudCanvas = document.getElementById("hud-canvas") as HTMLCanvasElement;
const minimapCanvas = document.getElementById("minimap-canvas") as HTMLCanvasElement;
const minimapCtx = minimapCanvas.getContext("2d")!;

const worldBubblesEl = document.getElementById("world-bubbles")!;
const lowHpVignetteEl = document.getElementById("low-hp-vignette")!;
const espVignetteEl = document.getElementById("esp-vignette")!;
const threatStripEl = document.getElementById("threat-strip")!;
const contextBubbleEl = document.getElementById("context-bubble")!;
const dirPadEl = document.getElementById("dir-pad")!;
const msgPanelEl = document.getElementById("msg-panel")!;
const msgLogEl = document.getElementById("msg-log")!;
const btnLogToggleEl = document.getElementById("btn-log-toggle")!;
const logUnreadEl = document.getElementById("log-unread")!;
const hungerPillEl = document.getElementById("hunger-pill")!;
const hungerLabelEl = document.getElementById("hunger-label")!;
const hungerFillEl = document.getElementById("hunger-fill") as HTMLDivElement;
const hungerTitleEl = hungerPillEl.querySelector(".bar-label.food") as HTMLElement | null;
const btnQuickEatEl = document.getElementById("btn-quick-eat")!;
const capPillEl = document.getElementById("cap-pill")!;
const floorBarEl = document.getElementById("floor-bar")!;
const dlvlBadgeEl = document.getElementById("dlvl-badge")!;
const mobileDlvlBadgeEl = document.getElementById("mobile-dlvl-badge");
const btnMobileAtlasEl = document.getElementById("btn-mobile-atlas");
const btnRecenterCamEl = document.getElementById("btn-recenter-cam");
const coopHudEl = document.getElementById("coop-hud");
const coopDotEl = document.getElementById("coop-dot");
const coopLabelEl = document.getElementById("coop-label");
const coopSuggestionEl = document.getElementById("coop-suggestion");
const coopSugTitleEl = document.getElementById("coop-sug-title");
const coopSugKeysEl = document.getElementById("coop-sug-keys");
const coopSugReasonEl = document.getElementById("coop-sug-reason");
const btnCoopAcceptEl = document.getElementById("btn-coop-accept") as HTMLButtonElement | null;
const btnCoopDismissEl = document.getElementById("btn-coop-dismiss") as HTMLButtonElement | null;
const btnCoopOffEl = document.getElementById("btn-coop-off") as HTMLButtonElement | null;
const heroTitleEl = document.getElementById("hero-title")!;
const heroSheetEl = document.getElementById("hero-sheet")!;
const btnHeroSheetEl = document.getElementById("btn-hero-sheet")!;
const btnAtlasEl = document.getElementById("btn-atlas")!;
const condPillsEl = document.getElementById("cond-pills")!;
const hpFillEl = document.getElementById("hp-fill") as HTMLDivElement;
const hpTextEl = document.getElementById("hp-text")!;
const pwFillEl = document.getElementById("pw-fill") as HTMLDivElement;
const pwTextEl = document.getElementById("pw-text")!;
const acValEl = document.getElementById("ac-val")!;
const goldValEl = document.getElementById("gold-val")!;
const timeValEl = document.getElementById("time-val")!;
const tooltipEl = document.getElementById("tile-tooltip")!;
const invDrawerEl = document.getElementById("inv-drawer")!;
const invTabsEl = document.getElementById("inv-tabs")!;
const invListEl = document.getElementById("inv-list")!;
const actionsDeckEl = document.getElementById("actions-deck")!;
const actionsTabsEl = document.getElementById("actions-tabs")!;
const actionsFilterEl = document.getElementById("actions-filter") as HTMLInputElement;
const actionsGridEl = document.getElementById("actions-grid")!;
const modalBackdropEl = document.getElementById("modal-backdrop")!;
const modalCardEl = document.getElementById("modal-card")!;

const audio = new DungeonAudio();
const renderer = new WebGL2DungeonRenderer(glCanvas, hudCanvas);
const replayRecorder = new ReplayRecorder();
let replayPlaybackActive = false;
let replayPacingMode: ReplayPacingMode = "smart";
let dungeonAtlas: DungeonAtlasState = createEmptyAtlas("Astrid");
let lastAtlasSaveSig = "";
let atlasActiveTab: "branches" | "stash" = "branches";

const STARTER_ROLES: ReadonlyArray<{
  role: string;
  race: string;
  gender: string;
  align: string;
  tag: string;
  spriteLookup?: string;
}> = [
  { role: "Valkyrie", race: "dwarf", gender: "female", align: "lawful", tag: "Best starter" },
  { role: "Barbarian", race: "human", gender: "male", align: "neutral", tag: "High HP melee" },
  { role: "Samurai", race: "human", gender: "male", align: "lawful", tag: "Katana + bow" },
  { role: "Wizard", race: "elf", gender: "female", align: "chaotic", tag: "Spells + cloak" },
  { role: "Rogue", race: "human", gender: "male", align: "chaotic", tag: "Daggers + stealth" },
  { role: "Archeologist", race: "dwarf", gender: "male", align: "lawful", tag: "Pick-axe + whip" },
  { role: "Knight", race: "human", gender: "male", align: "lawful", tag: "Lance + jump" },
  { role: "Monk", race: "human", gender: "female", align: "lawful", tag: "Martial arts + spells" },
  { role: "Priest", race: "human", gender: "male", align: "neutral", tag: "BUC sense + mace" },
  { role: "Healer", race: "gnome", gender: "female", align: "neutral", tag: "Healing + stethoscope" },
  { role: "Ranger", race: "elf", gender: "female", align: "chaotic", tag: "Bow + cloak" },
  { role: "Caveman", race: "human", gender: "male", align: "lawful", tag: "Club + sling", spriteLookup: "cave dweller" },
  { role: "Tourist", race: "human", gender: "male", align: "neutral", tag: "Camera + gold" },
];

type DeckCategory = "Combat" | "Items" | "Dungeon" | "Hero";

const DECK_ACTIONS: ReadonlyArray<{
  category: DeckCategory;
  label: string;
  action: ContextAction;
}> = [
  // Combat & Movement
  { category: "Combat", label: "Fire Quiver", action: { id: "fire", label: "Fire", icon: "f", kind: "keys", keys: "f" } },
  { category: "Combat", label: "Throw Item", action: { id: "throw", label: "Throw", icon: "t", kind: "keys", keys: "t" } },
  { category: "Combat", label: "Cast Spell", action: { id: "cast", label: "Cast", icon: "Z", kind: "keys", keys: "Z" } },
  { category: "Combat", label: "Zap Wand", action: { id: "zap", label: "Zap", icon: "z", kind: "keys", keys: "z" } },
  { category: "Combat", label: "Swap Weapons", action: { id: "swap", label: "Swap", icon: "x", kind: "keys", keys: "x" } },
  { category: "Combat", label: "Two-Weapon Mode", action: { id: "twowep", label: "Two-Weapon", icon: "X", kind: "keys", keys: "X" } },
  { category: "Combat", label: "Kick", action: { id: "kick", label: "Kick", icon: "K", kind: "keys", keys: "\x04" } },
  { category: "Combat", label: "Jump", action: { id: "jump", label: "Jump", icon: "J", kind: "extcmd", extcmd: "jump" } },
  { category: "Combat", label: "Teleport", action: { id: "tele", label: "Teleport", icon: "T", kind: "keys", keys: "\x14" } },
  { category: "Combat", label: "Write Elbereth (Dust)", action: { id: "write_elbereth", label: "Write Elbereth", icon: "E", kind: "write_elbereth" } },
  { category: "Combat", label: "Turn Undead", action: { id: "turn", label: "Turn Undead", icon: "U", kind: "extcmd", extcmd: "turn" } },
  { category: "Combat", label: "Monster Ability", action: { id: "mabil", label: "Monster Ability", icon: "M", kind: "extcmd", extcmd: "monster" } },
  { category: "Combat", label: "Mount / Ride", action: { id: "ride", label: "Ride", icon: "R", kind: "extcmd", extcmd: "ride" } },

  // Items & Gear
  { category: "Items", label: "Pick Up Loot", action: { id: "pick", label: "Pick Up", icon: ",", kind: "keys", keys: "," } },
  { category: "Items", label: "Eat Food", action: { id: "eat", label: "Eat", icon: "e", kind: "keys", keys: "e" } },
  { category: "Items", label: "Drink / Quaff", action: { id: "quaff", label: "Drink", icon: "q", kind: "keys", keys: "q" } },
  { category: "Items", label: "Read Scroll / Book", action: { id: "read", label: "Read", icon: "r", kind: "keys", keys: "r" } },
  { category: "Items", label: "Apply Tool", action: { id: "app", label: "Apply", icon: "a", kind: "keys", keys: "a" } },
  { category: "Items", label: "Dip Item", action: { id: "dip", label: "Dip", icon: "!", kind: "extcmd", extcmd: "dip" } },
  { category: "Items", label: "Wield Weapon", action: { id: "wield", label: "Wield", icon: "w", kind: "keys", keys: "w" } },
  { category: "Items", label: "Wear Armor", action: { id: "wear", label: "Wear", icon: "W", kind: "keys", keys: "W" } },
  { category: "Items", label: "Take Off Armor", action: { id: "takeoff", label: "Take Off", icon: "T", kind: "keys", keys: "T" } },
  { category: "Items", label: "Put On Ring/Amulet", action: { id: "puton", label: "Put On", icon: "P", kind: "keys", keys: "P" } },
  { category: "Items", label: "Remove Accessory", action: { id: "remacc", label: "Remove", icon: "R", kind: "keys", keys: "R" } },
  { category: "Items", label: "Quiver Ammo", action: { id: "quiv", label: "Quiver", icon: "Q", kind: "keys", keys: "Q" } },
  { category: "Items", label: "Rub Lamp / Stone", action: { id: "rub", label: "Rub", icon: "r", kind: "extcmd", extcmd: "rub" } },
  { category: "Items", label: "Invoke Artifact", action: { id: "invoke", label: "Invoke", icon: "I", kind: "extcmd", extcmd: "invoke" } },
  { category: "Items", label: "Loot Container", action: { id: "loot", label: "Loot", icon: "L", kind: "extcmd", extcmd: "loot" } },
  { category: "Items", label: "Empty Container", action: { id: "tip", label: "Tip", icon: "T", kind: "extcmd", extcmd: "tip" } },
  { category: "Items", label: "Drop Items", action: { id: "drop", label: "Drop", icon: "D", kind: "keys", keys: "D" } },
  { category: "Items", label: "Name / Call", action: { id: "call", label: "Call", icon: "C", kind: "keys", keys: "C" } },

  // Dungeon & Gods
  { category: "Dungeon", label: "Auto-Explore", action: { id: "exp", label: "Auto-Explore", icon: "*", kind: "auto_explore" } },
  { category: "Dungeon", label: "Rest 15 Turns", action: { id: "rest", label: "Rest", icon: "z", kind: "rest" } },
  { category: "Dungeon", label: "Search Nearby", action: { id: "search", label: "Search", icon: "s", kind: "keys", keys: "s" } },
  { category: "Dungeon", label: "Go to Stairs Down", action: { id: "goto_down", label: "Go to Stairs Down", icon: ">", kind: "goto_feature", featureKind: "stairs_down" } },
  { category: "Dungeon", label: "Go to Stairs Up", action: { id: "goto_up", label: "Go to Stairs Up", icon: "<", kind: "goto_feature", featureKind: "stairs_up" } },
  { category: "Dungeon", label: "Open Door", action: { id: "open", label: "Open", icon: "o", kind: "keys", keys: "o" } },
  { category: "Dungeon", label: "Close Door", action: { id: "close", label: "Close", icon: "c", kind: "keys", keys: "c" } },
  { category: "Dungeon", label: "Force Lock", action: { id: "force", label: "Force", icon: "F", kind: "extcmd", extcmd: "force" } },
  { category: "Dungeon", label: "Untrap", action: { id: "untrap", label: "Untrap", icon: "U", kind: "extcmd", extcmd: "untrap" } },
  { category: "Dungeon", label: "Pray to God", action: { id: "pray", label: "Pray", icon: "+", kind: "extcmd", extcmd: "pray" } },
  { category: "Dungeon", label: "Offer Sacrifice", action: { id: "offer", label: "Offer", icon: "O", kind: "extcmd", extcmd: "offer" } },
  { category: "Dungeon", label: "Pay Shopkeeper", action: { id: "pay", label: "Pay", icon: "p", kind: "keys", keys: "p" } },
  { category: "Dungeon", label: "Chat / Talk", action: { id: "chat", label: "Chat", icon: "c", kind: "extcmd", extcmd: "chat" } },
  { category: "Dungeon", label: "Engrave Floor", action: { id: "eng", label: "Engrave", icon: "E", kind: "keys", keys: "E" } },
  { category: "Dungeon", label: "Sit Down", action: { id: "sit", label: "Sit", icon: "S", kind: "extcmd", extcmd: "sit" } },
  { category: "Dungeon", label: "Wipe Face", action: { id: "wipe", label: "Wipe", icon: "w", kind: "extcmd", extcmd: "wipe" } },
  { category: "Dungeon", label: "Inspect Tile", action: { id: "glance", label: "Inspect", icon: ";", kind: "keys", keys: ";" } },

  // Hero & Journal
  { category: "Hero", label: "Skills / Enhance", action: { id: "enh", label: "Skills", icon: "E", kind: "extcmd", extcmd: "enhance" } },
  { category: "Hero", label: "Attributes", action: { id: "attrs", label: "Attributes", icon: "A", kind: "keys", keys: "\x18" } },
  { category: "Hero", label: "Dungeon Atlas & Stash", action: { id: "atlas", label: "Dungeon Atlas & Stash", icon: "M", kind: "help" } },
  { category: "Hero", label: "Discoveries", action: { id: "disc", label: "Discoveries", icon: "\\", kind: "keys", keys: "\\" } },
  { category: "Hero", label: "Dungeon Overview", action: { id: "over", label: "Overview", icon: "O", kind: "keys", keys: "\x0f" } },
  { category: "Hero", label: "Conducts", action: { id: "cond", label: "Conducts", icon: "C", kind: "extcmd", extcmd: "conduct" } },
  { category: "Hero", label: "Vanquished", action: { id: "vanq", label: "Vanquished", icon: "V", kind: "extcmd", extcmd: "vanquished" } },
  { category: "Hero", label: "Event Journal", action: { id: "chron", label: "Chronicle", icon: "v", kind: "keys", keys: "v" } },
  { category: "Hero", label: "Encyclopedia", action: { id: "enc", label: "Encyclopedia", icon: "/", kind: "keys", keys: "/" } },
  { category: "Hero", label: "Controls & Guide", action: { id: "help", label: "Controls & Guide", icon: "?", kind: "help" } },
  { category: "Hero", label: "Toggle Autopickup", action: { id: "auto", label: "Autopickup", icon: "@", kind: "keys", keys: "@" } },
  { category: "Hero", label: "Help Guide", action: { id: "help", label: "Help", icon: "?", kind: "keys", keys: "?" } },
  { category: "Hero", label: "Quit Run", action: { id: "quit", label: "Quit", icon: "Q", kind: "extcmd", extcmd: "quit" } },
];

let selectedDeckCategory: DeckCategory = "Combat";

type ControlMode = "modern" | "classic";
const CONTROL_MODE_KEY = "nethack_web_control_mode_v1";

function loadControlMode(): ControlMode {
  try {
    const saved = localStorage.getItem(CONTROL_MODE_KEY);
    if (saved === "classic" || saved === "modern") return saved;
  } catch {
    // ignore storage errors
  }
  return "modern";
}

let controlMode: ControlMode = loadControlMode();
let floorActionsList: Array<{ id: string; label: string; act: ContextAction }> = [];
let floorActionIndex = 0;
let lastFloorSignature = "";
let quickBeltActions: Array<() => void> = [];

function makeKeycapEl(label: string, extraCls = ""): HTMLElement {
  const k = document.createElement("kbd");
  k.className = extraCls ? `keycap ${extraCls}` : "keycap";
  k.textContent = label;
  return k;
}

function applyControlMode(mode: ControlMode): void {
  controlMode = mode;
  document.body.classList.toggle("classic-keys", mode === "classic");
  try {
    localStorage.setItem(CONTROL_MODE_KEY, mode);
  } catch {
    // ignore
  }
  const btn = document.getElementById("btn-keys-mode");
  if (btn) {
    btn.textContent =
      mode === "modern"
        ? t("keys.modern", "Keys: Modern")
        : t("keys.classic", "Keys: Classic");
  }
  const setTip = (id: string, tip: string) => {
    const el = document.getElementById(id);
    if (el) el.title = tip;
  };
  if (mode === "modern") {
    setTip("btn-actions", t("tip.actions.modern", "All Dungeon Actions (Q or /)"));
    setTip("btn-explore", t("tip.explore.modern", "Auto-Explore nearest unseen room (F)"));
    setTip("btn-inv", t("tip.inv.modern", "Visual Inventory (E)"));
  } else {
    setTip("btn-actions", t("tip.actions.classic", "All Dungeon Actions (#)"));
    setTip("btn-explore", t("tip.explore.classic", "Auto-Explore nearest unseen room"));
    setTip("btn-inv", t("tip.inv.classic", "Visual Inventory (i)"));
  }
}

function getFocusableButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>("button")).filter(
    (b) => !b.disabled && b.offsetParent !== null && !b.classList.contains("tab-cycle-btn")
  );
}

function setContainerFocusedButton(
  container: HTMLElement,
  targetBtn: HTMLButtonElement | null,
  autoScroll = true
): void {
  container.querySelectorAll("button.kbd-focus").forEach((el) => {
    el.classList.remove("kbd-focus");
  });
  if (!targetBtn) return;
  targetBtn.classList.add("kbd-focus");
  if (autoScroll) {
    targetBtn.scrollIntoView({ block: "nearest" });
  }
}

function cycleContainerFocus(
  container: HTMLElement,
  delta: number
): HTMLButtonElement | null {
  const btns = getFocusableButtons(container);
  if (btns.length === 0) return null;
  const cur = btns.findIndex((b) => b.classList.contains("kbd-focus"));
  const nextIdx =
    cur === -1
      ? delta > 0
        ? 0
        : btns.length - 1
      : (cur + delta + btns.length) % btns.length;
  const nextBtn = btns[nextIdx];
  setContainerFocusedButton(container, nextBtn, true);
  return nextBtn;
}

function initDialogKeyboardFocus(container: HTMLElement): void {
  const btns = getFocusableButtons(container);
  if (btns.length === 0) return;
  const preferred =
    btns.find((b) => b.classList.contains("action-primary-row")) ||
    btns.find((b) => b.classList.contains("active")) ||
    btns.find((b) => b.classList.contains("primary-btn")) ||
    btns.find((b) => b.classList.contains("primary")) ||
    btns.find((b) => b.classList.contains("prologue-cta")) ||
    btns[0];
  setContainerFocusedButton(container, preferred, false);
  container.scrollTop = 0;
}

const knownLockedDoors = new Set<string>();
const knownLockedContainers = new Set<string>();
const knownFloorShopPrices = new Map<string, CachedShopFloorPrice>();
const strictDiagonalEpochs = new Set<number>();
const overloadedDiagonalEpochs = new Set<number>();
let recentShopDebtAlert = false;
let faceDirty = false;
let stuckBoulder: { levelEpoch: number; x: number; y: number } | null = null;
let stuckDoor: { levelEpoch: number; x: number; y: number } | null = null;
let deadEndSearchPos: { levelEpoch: number; x: number; y: number } | null = null;
let lastTileWasDark = false;
let offerExtinguishPos: { levelEpoch: number; x: number; y: number } | null = null;

function shouldForbidDiagonalSqueeze(meta: ReturnType<typeof renderer.getAtlasMeta>): boolean {
  return (
    strictDiagonalEpochs.has(session.levelEpoch) ||
    overloadedDiagonalEpochs.has(session.levelEpoch) ||
    isSokobanLikeLevel(session.cells, meta)
  );
}

function resetContextHints(): void {
  knownLockedDoors.clear();
  knownLockedContainers.clear();
  strictDiagonalEpochs.clear();
  overloadedDiagonalEpochs.clear();
  recentShopDebtAlert = false;
  faceDirty = false;
  stuckBoulder = null;
  stuckDoor = null;
  deadEndSearchPos = null;
  lastTileWasDark = false;
  offerExtinguishPos = null;
}

function recordStuckBoulderNearHero(): void {
  const meta = renderer.getAtlasMeta();
  const isBoulder = (x: number, y: number): boolean => {
    const cell = session.getCell(x, y);
    if (!cell || cell.fgTile === WEB_TILE_NONE) return false;
    return meta?.tiles[cell.fgTile]?.name.toLowerCase().includes("boulder") ?? false;
  };
  if (
    lastInteractedTile &&
    Math.max(Math.abs(lastInteractedTile.x - session.heroX), Math.abs(lastInteractedTile.y - session.heroY)) === 1 &&
    isBoulder(lastInteractedTile.x, lastInteractedTile.y)
  ) {
    stuckBoulder = { levelEpoch: session.levelEpoch, x: lastInteractedTile.x, y: lastInteractedTile.y };
    return;
  }
  const deltas: ReadonlyArray<[number, number]> = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  for (const [dx, dy] of deltas) {
    const tx = session.heroX + dx;
    const ty = session.heroY + dy;
    if (isBoulder(tx, ty)) {
      stuckBoulder = { levelEpoch: session.levelEpoch, x: tx, y: ty };
      return;
    }
  }
}

function isTileClosedDoor(x: number, y: number): boolean {
  const cell = session.getCell(x, y);
  const meta = renderer.getAtlasMeta();
  if (!cell || cell.fgTile === WEB_TILE_NONE) return false;
  return meta?.tiles[cell.fgTile]?.name.toLowerCase().includes("closed door") ?? false;
}

function recordDiscoveredLockedDoor(): void {
  if (
    lastInteractedTile &&
    Math.max(Math.abs(lastInteractedTile.x - session.heroX), Math.abs(lastInteractedTile.y - session.heroY)) <= 1 &&
    isTileClosedDoor(lastInteractedTile.x, lastInteractedTile.y)
  ) {
    knownLockedDoors.add(`${session.levelEpoch}:${lastInteractedTile.x},${lastInteractedTile.y}`);
    return;
  }
  const deltas: ReadonlyArray<[number, number]> = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  for (const [dx, dy] of deltas) {
    const tx = session.heroX + dx;
    const ty = session.heroY + dy;
    if (isTileClosedDoor(tx, ty)) {
      knownLockedDoors.add(`${session.levelEpoch}:${tx},${ty}`);
      return;
    }
  }
}

function getLockedDoorCoordsForCurrentLevel(): Set<string> {
  const out = new Set<string>();
  const prefix = `${session.levelEpoch}:`;
  for (const key of knownLockedDoors) {
    if (key.startsWith(prefix)) {
      out.add(key.slice(prefix.length));
    }
  }
  return out;
}

function clearResolvedLockedDoorsNearHero(): void {
  const deltas: ReadonlyArray<[number, number]> = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  for (const [dx, dy] of deltas) {
    knownLockedDoors.delete(`${session.levelEpoch}:${session.heroX + dx},${session.heroY + dy}`);
  }
}

let pendingImportFiles: Record<string, Uint8Array> | undefined;
let activeHeroName = "Astrid";
let activeHeroRaceRole = "dwarf Valkyrie";
let selectedInvCategory = "All";
let expandedInvSlot: string | null = null;
let unreadLogCount = 0;
let skipEndgameMessagePause = false;
let awaitingPossessionCapture = false;
let collectingIdentifiedMorgue = false;

// Active World-Anchored Overlay Bubbles
const worldBubbles: WorldOverlayBubble[] = [];
const bubbleDomMap = new Map<number, HTMLElement>();
let nextSyntheticBubbleId = 900000;

// Track attempted movement steps so Norep()-suppressed trap blocks (bear trap, web, pit, lava, overloaded)
// ALWAYS display a clear persistent bubble explaining why the hero could not move!
let pendingMoveAttempt: { x: number; y: number; moves: number; msgCount: number } | null = null;

// Track attempted wand zaps so silent NetHack 5.0.1 zap paths (immediate wands into empty space,
// wand of nothing, wand of stasis, wand of create monster, or beams fading in open corridors)
// ALWAYS produce a clear persistent feedback bubble!
let pendingZapAttempt: {
  source: "wand" | "spell";
  moves: number;
  msgCount: number;
  gotBubble: boolean;
  hadBeam: boolean;
  beamLabel: string | null;
  dirKey: string | null;
  heroX: number;
  heroY: number;
  levelEpoch: number;
  monIdsBefore: Set<number>;
} | null = null;

const DIR_KEY_TO_DELTA: Record<string, [number, number]> = {
  h: [-1, 0],
  l: [1, 0],
  k: [0, -1],
  j: [0, 1],
  y: [-1, -1],
  u: [1, -1],
  b: [-1, 1],
  n: [1, 1],
  ".": [0, 0],
};

function markZapAttempt(dirKey: string | null = null, source: "wand" | "spell" = "wand"): void {
  clearPersistentBubbles();
  pendingZapAttempt = {
    source,
    moves: session.heroTelem?.moves ?? 0,
    msgCount: session.messages.length,
    gotBubble: false,
    hadBeam: false,
    beamLabel: null,
    dirKey,
    heroX: session.heroX,
    heroY: session.heroY,
    levelEpoch: session.levelEpoch,
    monIdsBefore: new Set(session.monsters.keys()),
  };
}

function armZapDirection(dirKey: string): void {
  if (!pendingZapAttempt) return;
  pendingZapAttempt.dirKey = dirKey;
  pendingZapAttempt.moves = session.heroTelem?.moves ?? 0;
  pendingZapAttempt.msgCount = session.messages.length;
  pendingZapAttempt.gotBubble = false;
  pendingZapAttempt.hadBeam = false;
  pendingZapAttempt.beamLabel = null;
  pendingZapAttempt.heroX = session.heroX;
  pendingZapAttempt.heroY = session.heroY;
  pendingZapAttempt.levelEpoch = session.levelEpoch;
  pendingZapAttempt.monIdsBefore = new Set(session.monsters.keys());
}

function markMoveAttempt(): void {
  pendingMoveAttempt = {
    x: session.heroX,
    y: session.heroY,
    moves: session.heroTelem?.moves ?? 0,
    msgCount: session.messages.length,
  };
}

function pushTravelAbortBubble(reason: string): void {
  const existing = worldBubbles.find((b) => b.anchorKey === "hero");
  const ageMs = existing ? performance.now() - existing.bornAt : Infinity;
  if (!shouldEmitTravelAbortBubble(existing?.text ?? null, ageMs)) {
    return;
  }
  pushSyntheticHeroBubble(reason, "alert");
}

function renderWorldBubbleDisplayText(rawText: string): string {
  return rawText
    .split("\n")
    .map((ln) => formatDisplayMessage(ln))
    .join("\n");
}

function updateWorldBubbleDomText(el: HTMLElement, rawText: string): void {
  const span = el.querySelector("span");
  const rendered = renderWorldBubbleDisplayText(rawText);
  if (span) span.textContent = rendered;
  el.title = isLocalized() && rendered !== rawText ? `EN: ${rawText}` : t("bubble.dismiss", "Click to dismiss");
}

function pushSyntheticHeroBubble(text: string, tone: "alert" | "lore" = "alert"): void {
  const now = performance.now();
  const existingIdx = worldBubbles.findIndex((b) => b.anchorKey === "hero");
  if (existingIdx !== -1) {
    bubbleDomMap.get(worldBubbles[existingIdx].id)?.remove();
    bubbleDomMap.delete(worldBubbles[existingIdx].id);
    worldBubbles.splice(existingIdx, 1);
  }
  worldBubbles.push({
    id: nextSyntheticBubbleId++,
    wx: session.heroX,
    wy: session.heroY,
    anchorKey: "hero",
    followHero: true,
    levelEpoch: session.levelEpoch,
    persistent: true,
    priority: 3,
    text,
    tone,
    bornAt: now,
    durationMs: 3200,
  });
  syncWorldBubbles(now);
}

// Active Context Bubble state & last interacted tile for anchoring action bubbles
let activeContextTile: { x: number; y: number } | null = null;
let lastInteractedTile: { x: number; y: number } | null = null;

// Direction Targeting Mode state ("In what direction?") & Tile Targeting Mode state (getpos())
let directionPromptActive = false;
let tileTargetMode = false;

// Automated step / compound macro queue
type QueuedStep =
  | {
      type: "key";
      key: string;
      stopOnDanger?: boolean;
      atomic?: boolean;
      searchPulse?: boolean;
      searchBurstLast?: boolean;
    }
  | {
      type: "path";
      points: GridPoint[];
      onArrive?: ContextAction;
      stopOnHostile: boolean;
      continuousExplore?: number;
      visitedExploreFrontiers?: Set<string>;
      lastSeenCount?: number;
    }
  | { type: "extcmd"; name: string; thenDir?: string };

let actionQueue: QueuedStep[] = [];
let pendingExtCmdName: string | null = null;
let pendingYnAuto: { match: RegExp; key: string; repeat?: boolean } | null = null;
let pendingElberethMacro = false;
let queueTimer: number | null = null;
let hpAtQueueStart = 999;
let activeSearchBurstDiscovered = false;

function clearAllWorldBubbles(): void {
  for (const b of worldBubbles) {
    bubbleDomMap.get(b.id)?.remove();
    bubbleDomMap.delete(b.id);
  }
  worldBubbles.length = 0;
  pendingMoveAttempt = null;
  pendingZapAttempt = null;
}

function clearPersistentBubbles(): void {
  for (let i = worldBubbles.length - 1; i >= 0; i--) {
    if (worldBubbles[i].persistent) {
      bubbleDomMap.get(worldBubbles[i].id)?.remove();
      bubbleDomMap.delete(worldBubbles[i].id);
      worldBubbles.splice(i, 1);
    }
  }
}

function clearActionQueue(): void {
  actionQueue = [];
  pendingExtCmdName = null;
  pendingYnAuto = null;
  pendingElberethMacro = false;
  renderer.activePath = [];
  if (queueTimer !== null) {
    window.clearTimeout(queueTimer);
    queueTimer = null;
  }
}

function hasNearbyHostile(radius = 8): boolean {
  return hasNearbyLiveHostile(
    { x: session.heroX, y: session.heroY },
    session.monsters.values(),
    radius,
    session.cells,
    session.heroTelem !== null
  );
}

let lastObservedHeroPose = "";

function syncRecenterPill(): void {
  if (!btnRecenterCamEl) return;
  btnRecenterCamEl.classList.toggle("hidden", !renderer.isCameraPanned());
}

function refreshHoverPathForCurrentHero(): void {
  const tile = renderer.hoverTile;
  if (!tile || directionPromptActive || !session.running) {
    renderer.hoverPath = [];
    lastHoverPathKey = "";
    return;
  }
  const overlayOpen =
    !modalBackdropEl.classList.contains("hidden") ||
    !actionsDeckEl.classList.contains("hidden") ||
    !invDrawerEl.classList.contains("hidden") ||
    tileTargetMode;
  if (overlayOpen || (tile.x === session.heroX && tile.y === session.heroY)) {
    renderer.hoverPath = [];
    lastHoverPathKey = "";
    return;
  }
  const pKey = `${session.levelEpoch}:${session.heroX},${session.heroY}->${tile.x},${tile.y}`;
  if (pKey !== lastHoverPathKey) {
    lastHoverPathKey = pKey;
    renderer.hoverPath = buildHoverPathPreview(
      session.cells,
      { x: session.heroX, y: session.heroY },
      { x: tile.x, y: tile.y },
      renderer.getAtlasMeta(),
      28
    );
  }
}

const session = new NetHackBrowserSession({
  onUpdate() {
    const heroPose = `${session.levelEpoch}:${session.heroX},${session.heroY}`;
    if (heroPose !== lastObservedHeroPose) {
      lastObservedHeroPose = heroPose;
      if (renderer.isCameraPanned()) {
        renderer.recenterCamera();
        syncRecenterPill();
      }
      refreshHoverPathForCurrentHero();
    }
    renderHud();
    renderMinimap();
    if (!replayPlaybackActive) {
      replayRecorder.captureIfChanged(session, performance.now());
    }
  },
  onMessage(text) {
    if (isEngineNoiseMessage(text)) return;
    replayRecorder.recordMessage(text);
    if (isRestoreFinishedMessage(text)) {
      let dismissedRestore = false;
      for (let i = worldBubbles.length - 1; i >= 0; i--) {
        if (isStaleRestoreBubbleText(worldBubbles[i].text)) {
          bubbleDomMap.get(worldBubbles[i].id)?.remove();
          bubbleDomMap.delete(worldBubbles[i].id);
          worldBubbles.splice(i, 1);
          dismissedRestore = true;
        }
      }
      if (dismissedRestore) syncWorldBubbles(performance.now());
    }
    // Contextual layered SFX triggered by dungeon events
    const lowSfx = text.toLowerCase();
    if (/\b(crash|shatter|splinter|breaks down)\b/.test(lowSfx)) {
      audio.playDoor(true);
      renderer.triggerShake(0.16, 160);
      stuckDoor = null;
      clearResolvedLockedDoorsNearHero();
      renderFloorContextBar();
    } else if (lowSfx === "the door opens." || lowSfx === "the door closes." || /\b(unlock the door|succeed in unlocking)\b/.test(lowSfx)) {
      audio.playDoor(false);
      if (!lowSfx.includes("closes")) {
        stuckDoor = null;
        clearResolvedLockedDoorsNearHero();
        renderFloorContextBar();
      }
    } else if (/\bthe door resists\b/.test(lowSfx)) {
      if (
        lastInteractedTile &&
        Math.max(Math.abs(lastInteractedTile.x - session.heroX), Math.abs(lastInteractedTile.y - session.heroY)) === 1 &&
        isTileClosedDoor(lastInteractedTile.x, lastInteractedTile.y)
      ) {
        stuckDoor = { levelEpoch: session.levelEpoch, x: lastInteractedTile.x, y: lastInteractedTile.y };
        renderFloorContextBar();
      }
    } else if (
      /\b(find a hidden|secret door|secret corridor|hidden passage|door crashes open|door opens|door shatters|door breaks open)\b/.test(
        lowSfx
      )
    ) {
      deadEndSearchPos = null;
      if (/\b(find a hidden|secret door|secret corridor|hidden passage)\b/.test(lowSfx)) {
        activeSearchBurstDiscovered = true;
        if (actionQueue.some((st) => st.type === "key" && st.searchPulse)) {
          clearActionQueue();
        }
      }
      renderFloorContextBar();
    } else if (/\bdoor is locked\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      stuckDoor = null;
      recordDiscoveredLockedDoor();
      renderFloorContextBar();
    } else if (/\b(chest|box|it)\s+(is|turns out to be)\s+locked\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      knownLockedContainers.add(`${session.levelEpoch}:${session.heroX},${session.heroY}`);
      renderFloorContextBar();
    } else if (
      /\b(unlock the (chest|box)|succeed in (forcing|unlocking|picking)|lock is already broken|already unlocked|lid flies open|breaks the lock|contents of)\b/.test(
        lowSfx
      )
    ) {
      knownLockedContainers.delete(`${session.levelEpoch}:${session.heroX},${session.heroY}`);
      renderFloorContextBar();
    } else if (/\b(unpaid items|you owe|please pay)\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      recentShopDebtAlert = true;
      renderFloorContextBar();
    } else if (/^you see here .+\(for sale,\s*\d+\s*zorkmid/i.test(lowSfx)) {
      const parsedSale = parseShopFloorSaleMessage(text);
      if (parsedSale) {
        knownFloorShopPrices.set(`${session.levelEpoch}:${session.heroX},${session.heroY}`, parsedSale);
        renderFloorContextBar();
      }
    } else if (/^you (?:drop|sold)\b|\(no charge\)/i.test(lowSfx)) {
      knownFloorShopPrices.delete(`${session.levelEpoch}:${session.heroX},${session.heroY}`);
      renderFloorContextBar();
    } else if (updateFaceDirtyFromMessage(faceDirty, lowSfx) !== faceDirty) {
      faceDirty = updateFaceDirtyFromMessage(faceDirty, lowSfx);
      renderFloorContextBar();
    } else if (/\bmove the boulder, but in vain\b/.test(lowSfx)) {
      recordStuckBoulderNearHero();
      renderFloorContextBar();
    } else if (
      actionQueue.some((st) => st.type === "key" && st.stopOnDanger) &&
      isRestHazardMessage(lowSfx)
    ) {
      clearActionQueue();
    } else if (classifyTravelBlockMessage(lowSfx)) {
      const blockKind = classifyTravelBlockMessage(lowSfx);
      if (blockKind === "strict_diag") {
        strictDiagonalEpochs.add(session.levelEpoch);
      } else if (blockKind === "abort") {
        overloadedDiagonalEpochs.add(session.levelEpoch);
      }
      clearActionQueue();
    } else if (/^you (?:drop|put .* into|eat|finish eating|drink|quaff|throw)\b/.test(lowSfx)) {
      overloadedDiagonalEpochs.delete(session.levelEpoch);
    } else if (/\bboulder (shatters|breaks|crumbles|disintegrates)\b/.test(lowSfx)) {
      stuckBoulder = null;
      renderFloorContextBar();
    } else if (/\b(fountain|water|splash|sink)\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      audio.playFountain();
    } else if (/\b(tastes |drink|quaff)\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      audio.playPotion();
    } else if (/\b(as you read the scroll|scroll vanishes|scroll turns)\b/.test(lowSfx)) {
      audio.playScroll();
    } else if (/\b(pray|altar|pleased|reconciled|smiles upon|sacrifice)\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      audio.playAltar();
    } else if (/\b(bear trap|trap\s*door|trapdoor|opens up under you|fall through|falling rock|pit|dart|arrow hits|land mine|trap closes)\b/.test(lowSfx) && !lowSfx.startsWith("you read:")) {
      audio.playTrap();
      renderer.triggerShake(0.18, 170);
    }
    if (msgPanelEl.classList.contains("hidden")) {
      unreadLogCount = Math.min(100, unreadLogCount + 1);
      logUnreadEl.textContent = unreadLogCount >= 100 ? "99+" : String(unreadLogCount);
      logUnreadEl.classList.remove("hidden");
    }
    const now = performance.now();
    if (tileTargetMode) {
      // During native getpos() tile targeting ('_', ';', teleport control), cursor
      // autodescribe lines ("staircase up", "molten lava") describe the remote cursor
      // tile, not the hero's tile — reflect them in the top targeting banner instead.
      showTileTargetBanner();
      return;
    }
    const displayMsg = controlMode === "modern" ? translateModernTutorialText(text) : text;
    const bubble = classifyMessageToWorldBubble(
      displayMsg,
      session,
      now,
      renderer.getAtlasMeta(),
      lastInteractedTile
    );
    if (bubble) {
      if (pendingZapAttempt && bubble.tone !== "pet") {
        pendingZapAttempt.gotBubble = true;
      }
      // Per-anchor coalescing:
      // If another message lands on the exact same tile in the same turn burst (< 250ms,
      // e.g. "You faint from lack of food." -> "You regain consciousness."), merge as a
      // 2-line bubble instead of erasing the critical cause before it renders!
      const existingIdx = worldBubbles.findIndex((b) => b.anchorKey === bubble.anchorKey);
      if (existingIdx !== -1) {
        const prev = worldBubbles[existingIdx];
        if (coalesceCombatBubble(prev, bubble)) {
          const prevEl = bubbleDomMap.get(prev.id);
          if (prevEl) {
            updateWorldBubbleDomText(prevEl, prev.text);
          }
          syncWorldBubbles(now);
          return;
        }
        if (now - prev.bornAt < 250 && !prev.text.includes(bubble.text)) {
          // When NetHack prints "Something is engraved here on the floor." immediately before
          // 'You read: "..."', replace the boilerplate preamble with the actual engraving text.
          const isEngrPreamble =
            /\b(is engraved here|is written here|been burned into the|been melted into the|graffiti on the|scrawled in blood here|entering the tutorial|armor has been removed for the tutorial)\b/i.test(
              prev.text
            ) && /^you (read|feel the words):/i.test(bubble.text);
          // When a ray/bolt reflects off the hero's shield/amulet right after "hits you!",
          // replace the alarming hit text cleanly with the reflection message!
          const isReflectedHit =
            /\bhits you\b/i.test(prev.text) &&
            /\b(reflects? (?:from|off)|bounces? off)\b/i.test(bubble.text);
          if (isEngrPreamble || isReflectedHit) {
            prev.text = isReflectedHit ? "Reflected off your shield!" : bubble.text;
            prev.tone = isReflectedHit ? "lore" : bubble.tone;
            prev.priority = Math.max(prev.priority, bubble.priority);
            prev.durationMs = Math.max(prev.durationMs, bubble.durationMs);
            const prevEl = bubbleDomMap.get(prev.id);
            if (prevEl) {
              updateWorldBubbleDomText(prevEl, prev.text);
              prevEl.className = `world-bubble tone-${prev.tone}${prev.persistent ? " persistent" : ""}`;
            }
            syncWorldBubbles(now);
            return;
          }
          const lines = prev.text.split("\n");
          const sameContext =
            !bubble.text.trim().endsWith("?") &&
            !prev.text.trim().endsWith("?") &&
            !(prev.tone === "loot" && bubble.tone !== "loot");
          if (sameContext && lines.length < 3) {
            prev.text = `${prev.text}\n${bubble.text}`;
            if (bubble.priority > prev.priority || prev.tone === "lore") {
              prev.tone = bubble.tone;
            }
            prev.priority = Math.max(prev.priority, bubble.priority);
            prev.durationMs = Math.max(prev.durationMs, bubble.durationMs + 700);
            const prevEl = bubbleDomMap.get(prev.id);
            if (prevEl) {
              updateWorldBubbleDomText(prevEl, prev.text);
              prevEl.className = `world-bubble tone-${prev.tone}`;
            }
            syncWorldBubbles(now);
            return;
          }
        }
        if (bubble.priority >= prev.priority || now - prev.bornAt > 700) {
          bubbleDomMap.get(prev.id)?.remove();
          bubbleDomMap.delete(prev.id);
          worldBubbles.splice(existingIdx, 1);
        } else {
          return;
        }
      }
      // Refresh identical visible bubble in-place instead of stacking duplicate banners across adjacent tiles
      const dupIdx = worldBubbles.findIndex(
        (b) => b.text === bubble.text && now - b.bornAt < 2500
      );
      if (dupIdx !== -1) {
        const dup = worldBubbles[dupIdx];
        dup.wx = bubble.wx;
        dup.wy = bubble.wy;
        dup.anchorKey = bubble.anchorKey;
        dup.bornAt = now;
        dup.durationMs = Math.max(dup.durationMs, bubble.durationMs);
        syncWorldBubbles(now);
        return;
      }
      worldBubbles.push(bubble);
      while (worldBubbles.length > 3) {
        const old = worldBubbles.shift()!;
        bubbleDomMap.get(old.id)?.remove();
        bubbleDomMap.delete(old.id);
      }
      syncWorldBubbles(now);
    }
  },
  onZapEffect(fx) {
    renderer.addZapEffect(fx);
    replayRecorder.recordZap({
      x: fx.x,
      y: fx.y,
      tileId: fx.tileId,
      kind: fx.kind,
      label: fx.label,
      color: fx.color,
    });
    if (fx.seq === 0 && (fx.kind === "beam" || fx.kind === "explosion")) {
      audio.playWand();
    }
    if (fx.kind === "explosion") {
      renderer.triggerShake(0.24, 220);
    }
    if (fx.kind === "beam" || fx.kind === "explosion") {
      renderer.spawnBurst(fx.x, fx.y, fx.color, fx.kind === "explosion" ? 8 : 3);
    }
    if (pendingZapAttempt && fx.kind !== "projectile") {
      pendingZapAttempt.hadBeam = true;
      if (!pendingZapAttempt.beamLabel || fx.kind === "beam") {
        pendingZapAttempt.beamLabel = fx.label;
      }
    }
  },
  onPrompt(req) {
    handlePromptState(req);
  },
  onCallout(c) {
    renderer.addCallout(c);
    replayRecorder.recordCallout({ x: c.x, y: c.y, text: c.text, color: c.color });
    if (c.text === "MISS!") {
      audio.playMiss();
    } else if (c.text === "HIT!" || c.text === "SLAIN!") {
      audio.playHit(c.text === "SLAIN!");
      renderer.spawnBurst(c.x, c.y, "#ff5a6e", 10);
    } else if (/^-\d+$/.test(c.text)) {
      const dmg = Math.abs(Number(c.text));
      const hitHero = Math.round(c.x) === session.heroX && Math.round(c.y + 0.55) === session.heroY;
      if (hitHero) {
        audio.playDamage(dmg >= 4);
        renderer.triggerShake(dmg >= 6 ? 0.24 : 0.14, dmg >= 6 ? 200 : 140);
      } else {
        audio.playHit(false);
        renderer.triggerHitFlash(c.x, c.y + 0.55);
        renderer.spawnBurst(c.x, c.y + 0.55, "#ff5a6e", 7);
      }
    } else if (c.text === "TRAPPED!" || c.text === "IN LAVA!") {
      audio.playTrap();
      renderer.triggerShake(0.2, 180);
    } else if (c.text === "LEVEL UP!") {
      audio.playChime();
      renderer.spawnBurst(session.heroX, session.heroY, "#2ce8f5", 16);
    }
  },
  onHeroStep(_fx, _fy, tx, ty) {
    audio.playStep();
    renderer.spawnBurst(tx, ty, "#ffbe55", 3);
  },
  onExit(code, savedFiles) {
    void replayRecorder.persistToIndexedDb();
    clearActionQueue();
    clearAllWorldBubbles();
    resetContextHints();
    hideContextBubble();
    hideDirectionPad();
    floorBarEl.classList.add("hidden");
    lowHpVignetteEl.classList.add("hidden");
    const keys = Object.keys(savedFiles);
    const recentMsgs = session.messages.filter((m) => !isEngineNoiseMessage(m)).slice(-14);
    const endedInSave = recentMsgs.some((m) => /^(saving\.\.\.|be seeing you)/i.test(m.trim()));
    const endedInOutcome =
      isAscensionNarration(recentMsgs) ||
      recentMsgs.some((m) =>
        /\b(you die|ascend to the status of|demigod|gift of immortality|went to your reward|escaped the dungeon|permits you to live|gains dominion)\b/i.test(
          m
        )
      );
    if (keys.length > 0 && (endedInSave || !endedInOutcome)) {
      showSaveExportModal(savedFiles);
    } else {
      showDeathSummaryModal(code);
    }
  },
  onError(msg) {
    clearActionQueue();
    const localized = formatDisplayReplayError(msg);
    showStartModal(tf("error.engine", "Engine error: {msg}", { msg: localized }));
  },
});

function isDirectionQuery(): boolean {
  const latest = (session.messages[session.messages.length - 1] || "").toLowerCase();
  return (
    latest.includes("in what direction") ||
    latest.includes("which direction") ||
    latest.includes("direction?")
  );
}

function handlePromptState(req: InputRequest | null): void {
  directionPromptActive = false;
  tileTargetMode = false;
  glCanvas.classList.remove("target-mode");
  hideDirectionPad();

  if (!req) {
    hideModal();
    return;
  }

  // Auto-arm post-game disclosure capture whenever NetHack asks any endgame disclosure question,
  // regardless of whether the player clicks buttons or uses keyboard y/n/q.
  if (req.reqType === WEB_REQ.YN && isEndgameDisclosurePrompt(req.str0 || "")) {
    awaitingPossessionCapture = true;
  }

  // Harvest NetHack's post-death/post-run disclosures (identified possessions, containers,
  // final attributes/intrinsics, vanquished creatures, genocided species, and conducts).
  // NetHack 5.0.1 delivers these via BOTH SELECT_MENU (PICK_NONE) and WAIT_DISPLAY windows!
  const harvestDisclosureLines = (
    rawLines: ReadonlyArray<string>,
    menuItems?: ReadonlyArray<MenuItemEvent>
  ): void => {
    const nonEmpty = rawLines.map((l) => l.trim()).filter(Boolean);
    if (nonEmpty.length === 0) return;
    const hasInvShape = Boolean(
      menuItems &&
        menuItems.length > 0 &&
        menuItems.some(
          (it) =>
            it.text.trim().length > 0 &&
            (it.accel > 0 ||
              /^[a-zA-Z$]\s*-\s*/.test(it.text.trim()) ||
              /\b(?:Weapons|Armor|Tools|Potions|Scrolls|Wands|Rings|Amulets|Comestibles|Coins)\b/i.test(it.text))
        )
    );
    const kind = classifyEndgameDisclosureWindow(rawLines, hasInvShape);
    if (kind === "container") {
      const cTitle = nonEmpty[0].replace(/:$/, "");
      if (!session.finalIdentifiedContainers.some((c) => c.title === cTitle)) {
        session.finalIdentifiedContainers.push({
          title: cTitle,
          items: nonEmpty.slice(1),
        });
      }
    } else if (kind === "vanquished") {
      session.finalVanquishedLines = [...rawLines];
    } else if (kind === "genocided") {
      session.finalGenocidedLines = [...rawLines];
    } else if (kind === "conducts") {
      session.finalConductLines = [...rawLines];
    } else if (kind === "attributes") {
      session.finalAttributesLines = [...rawLines];
    } else if (kind === "possessions" && menuItems && session.finalIdentifiedItems.length === 0) {
      session.finalIdentifiedItems = menuItems.filter((it) => it.text.trim().length > 0);
    }
  };

  if (awaitingPossessionCapture) {
    if (req.reqType === WEB_REQ.SELECT_MENU) {
      const menu = session.menus.get(req.arg0);
      if (menu && menu.items.length > 0) {
        harvestDisclosureLines(
          menu.items.map((it) => it.text),
          menu.items
        );
      }
      if (collectingIdentifiedMorgue) {
        session.sendMenuSelection([]);
        return;
      }
    } else if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
      const tw = session.textWindows.get(req.arg0);
      if (tw && tw.lines.length > 0) {
        harvestDisclosureLines(tw.lines);
        if (collectingIdentifiedMorgue) {
          session.sendKey(" ");
          return;
        }
      }
    } else if (req.reqType === WEB_REQ.YN) {
      const q = (req.str0 || "").toLowerCase();
      if (collectingIdentifiedMorgue) {
        if (
          q.includes("see your attributes") ||
          q.includes("vanquished") ||
          q.includes("genocided") ||
          q.includes("extinct species") ||
          q.includes("see your conduct")
        ) {
          session.sendKey("y");
          return;
        }
        awaitingPossessionCapture = false;
        collectingIdentifiedMorgue = false;
        session.sendKey("q");
        return;
      }
      if (!isEndgameDisclosurePrompt(req.str0 || "")) {
        awaitingPossessionCapture = false;
      }
    }
  }

  // Auto-dismiss NetHack's redundant "Things that are here:" blocking popup when stepping on loot piles
  // and transient "Saving..." or post-death "Open Full Morgue" WIN_MESSAGE pauses!
  if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
    const tw = session.textWindows.get(req.arg0);
    if (tw && isAutoFloorListWindow(tw.lines)) {
      session.sendKey(" ");
      return;
    }
    if (!tw) {
      const recentClean = session.messages.filter((m) => !isEngineNoiseMessage(m)).slice(-8);
      const latest = (recentClean[recentClean.length - 1] || "").trim().toLowerCase();
      if (latest.startsWith("saving...") || latest.startsWith("be seeing you")) {
        session.sendKey(" ");
        return;
      }
      if (skipEndgameMessagePause && !isAscensionNarration(recentClean)) {
        skipEndgameMessagePause = false;
        session.sendKey(" ");
        return;
      }
    }
  }

  // Native getpos() Map-Tile Targeting Mode (Teleport Control, Jump, Polearm, Name Monster, Far-Look ';', Pay!)
  if (req.reqType === WEB_REQ.POSKEY && req.arg0 === 1) {
    hideModal();
    clearActionQueue();
    clearAllWorldBubbles();
    tileTargetMode = true;
    glCanvas.classList.add("target-mode");
    showTileTargetBanner();
    return;
  }

  // Auto-select matching extended command when triggered via bubble/deck!
  if (req.reqType === WEB_REQ.SELECT_MENU && pendingExtCmdName) {
    const target = pendingExtCmdName.toLowerCase();
    pendingExtCmdName = null;
    const menu = session.menus.get(req.arg0);
    const match = menu?.items.find(
      (it) => it.id !== 0 && it.text.toLowerCase().trim() === target
    );
    if (match) {
      session.sendMenuSelection([{ id: match.id, qty: -1 }]);
      return;
    }
  }

  // Auto-select queued inventory slot when a 1-click Quick-Belt or Bag verb opened a forced item menu!
  if (req.reqType === WEB_REQ.SELECT_MENU && req.arg1 === 1 && actionQueue.length > 0 && actionQueue[0].type === "key") {
    const wantedAccel = actionQueue[0].key.charCodeAt(0);
    const menu = session.menus.get(req.arg0);
    const match = menu?.items.find((it) => it.id !== 0 && it.accel === wantedAccel);
    if (match) {
      actionQueue.shift();
      pendingYnAuto = null;
      pendingElberethMacro = false;
      session.sendMenuSelection([{ id: match.id, qty: -1 }]);
      return;
    }
  }

  // NetHack 5.0.1 asks for directions via EITHER WEB_REQ.YN (with empty str1) OR WEB_REQ.GETCH!
  const ynDirPrompt =
    req.reqType === WEB_REQ.YN && parseYnPromptMeta(req.str0 || "", req.str1 || "").kind === "direction";
  if (ynDirPrompt || (req.reqType === WEB_REQ.GETCH && isDirectionQuery())) {
    hideModal();
    // If our queued action already knows the direction key, send it automatically!
    const next = actionQueue[0];
    if (next && next.type === "key") {
      actionQueue.shift();
      session.sendKey(next.key);
      return;
    }
    directionPromptActive = true;
    showDirectionPad(req.str0 || "Choose a direction");
    return;
  }

  // One-click "Write Elbereth" macro auto-responder across SELECT_MENU ('-' fingertip), YN overwrite ('n'), and GETLIN ("Elbereth").
  if (pendingElberethMacro) {
    if (req.reqType === WEB_REQ.SELECT_MENU || req.reqType === WEB_REQ.YN || req.reqType === WEB_REQ.GETLIN) {
      const promptText =
        req.reqType === WEB_REQ.SELECT_MENU
          ? session.menus.get(req.arg0)?.prompt || req.str0 || ""
          : req.str0 || "";
      const step = resolveElberethPromptAutoResponse(req.reqType, promptText);
      if (step) {
        if (step.done) pendingElberethMacro = false;
        if (step.kind === "menu_accel") {
          const menu = session.menus.get(req.arg0);
          const wantedCode = step.value.charCodeAt(0);
          const match = menu?.items.find(
            (it) => it.id !== 0 && (it.accel === wantedCode || /fingertip|fingers/i.test(it.text))
          );
          if (match) {
            session.sendMenuSelection([{ id: match.id, qty: -1 }]);
            return;
          }
          pendingElberethMacro = false;
        } else if (step.kind === "key") {
          session.sendKey(step.value);
          return;
        } else {
          session.sendLine(step.value);
          return;
        }
      }
      pendingElberethMacro = false;
    } else if (req.reqType === WEB_REQ.POSKEY || req.reqType === WEB_REQ.GETCH) {
      pendingElberethMacro = false;
    }
  }

  // Auto-answer explicit 1-click prompts (e.g. Fountain "Drink" -> 'y', Container "Untrap" -> "Check it for traps?" = 'y',
  // or Quick-Belt/Bag inventory Eat/Drink declining floor corpses/fountains so the chosen pack slot is used directly!)
  if (req.reqType === WEB_REQ.YN && pendingYnAuto) {
    const auto = pendingYnAuto;
    if (auto.match.test(req.str0 || "")) {
      if (!auto.repeat) pendingYnAuto = null;
      session.sendKey(auto.key);
      return;
    }
    pendingYnAuto = null;
  } else if (req.reqType !== WEB_REQ.POSKEY && req.reqType !== WEB_REQ.GETCH) {
    pendingYnAuto = null;
  }

  // If queued steps exist and NetHack is ready at POSKEY or GETCH, pump next step
  if (req.reqType === WEB_REQ.POSKEY || req.reqType === WEB_REQ.GETCH) {
    if (pendingZapAttempt && req.reqType === WEB_REQ.POSKEY) {
      const attempt = pendingZapAttempt;
      pendingZapAttempt = null;
      const turnSpent = (session.heroTelem?.moves ?? 0) > attempt.moves;
      if (turnSpent && !attempt.gotBubble) {
        const outcome = describeSilentZapOutcome(attempt, session);
        pushSyntheticHeroBubble(outcome.text, outcome.tone);
        if (!attempt.hadBeam) {
          audio.playWand();
          const delta = attempt.dirKey ? DIR_KEY_TO_DELTA[attempt.dirKey] : null;
          const bx = delta ? session.heroX + delta[0] : session.heroX;
          const by = delta ? session.heroY + delta[1] : session.heroY;
          renderer.spawnBurst(bx, by, "#78f4ff", 7);
        }
      }
    }
    if (pendingMoveAttempt && req.reqType === WEB_REQ.POSKEY) {
      const attempt = pendingMoveAttempt;
      pendingMoveAttempt = null;
      const moved = session.heroX !== attempt.x || session.heroY !== attempt.y;
      const gotNewMsg = session.messages.length > attempt.msgCount;
      const turnSpent = (session.heroTelem?.moves ?? 0) > attempt.moves;
      if (!moved && !gotNewMsg && turnSpent) {
        const reason = describeMovementRestriction(session, renderer.getAtlasMeta(), turnSpent);
        if (reason) {
          clearActionQueue();
          pushSyntheticHeroBubble(reason, "alert");
        }
      }
    }
    hideModal();
    if (actionQueue.length > 0) {
      scheduleQueuePump();
    }
    return;
  }

  // Any interactive modal interrupts auto-travel cleanly
  if (actionQueue.length > 0 && actionQueue[0].type === "path") {
    clearActionQueue();
  }
  renderPromptModal(req);
}

function scheduleQueuePump(): void {
  if (queueTimer !== null) return;
  const delayMs = hasAtomicPendingStep(actionQueue) ? 0 : 42;
  queueTimer = window.setTimeout(() => {
    queueTimer = null;
    pumpActionQueue();
  }, delayMs);
}

function pumpActionQueue(): void {
  const req = session.currentReq;
  if (!req || (req.reqType !== WEB_REQ.POSKEY && req.reqType !== WEB_REQ.GETCH)) return;
  if (actionQueue.length === 0) {
    renderer.activePath = [];
    return;
  }

  const head = actionQueue[0];

  if (head.type === "key") {
    if (head.stopOnDanger) {
      const [hp] = session.getHP();
      const abortReason = getRestAbortReason({
        hp,
        peakHp: hpAtQueueStart,
        uhs: session.heroTelem?.uhs ?? 0,
        hostileNearby: hasNearbyHostile(7),
      });
      if (abortReason) {
        clearActionQueue();
        pushTravelAbortBubble(abortReason);
        return;
      }
      if (hp > hpAtQueueStart) hpAtQueueStart = hp;
    }
    if (head.searchPulse) {
      renderer.triggerSearchPulse(session.heroX, session.heroY);
    }
    actionQueue.shift();
    if (/^[hjklyubn]$/.test(head.key)) markMoveAttempt();
    session.sendKey(head.key);
    if (head.searchBurstLast) {
      const msgCountBefore = session.messages.length;
      window.setTimeout(() => {
        if (!activeSearchBurstDiscovered && session.messages.length === msgCountBefore) {
          pushSyntheticHeroBubble("Searched nearby walls (5×) — nothing hidden found.", "lore");
        }
      }, 90);
    }
    return;
  }

  if (head.type === "extcmd") {
    actionQueue.shift();
    pendingExtCmdName = head.name;
    if (head.thenDir) {
      actionQueue.unshift({ type: "key", key: head.thenDir });
    }
    session.sendKey("#");
    return;
  }

  if (head.type === "path") {
    const [hp, hpMax] = session.getHP();
    const pathAbort = getPathAbortReason({
      hp,
      hpMax,
      peakHp: hpAtQueueStart,
      uhs: session.heroTelem?.uhs ?? 0,
      hostileNearby: head.stopOnHostile ? hasNearbyHostile(7) : false,
      stopOnHostile: head.stopOnHostile,
      isExplore: head.continuousExplore !== undefined,
      blind: (session.condMask & 0x00000002) !== 0,
    });
    if (pathAbort) {
      clearActionQueue();
      pushTravelAbortBubble(pathAbort);
      return;
    }
    if (hp > hpAtQueueStart) hpAtQueueStart = hp;

    if (head.points.length === 0) {
      const follow = head.onArrive;
      const remainingExplore = head.continuousExplore ?? 0;
      const prevVisitedFrontiers = head.visitedExploreFrontiers;
      const prevSeenCount = head.lastSeenCount ?? 0;
      actionQueue.shift();
      renderer.activePath = [];
      if (follow) {
        executeContextAction(follow);
      } else if (remainingExplore > 0) {
        const meta = renderer.getAtlasMeta();
        const heroCell = session.getCell(session.heroX, session.heroY);
        if (isExploreInterestingCell(heroCell, meta, session.floorItems.length)) {
          return;
        }
        let curSeenCount = 0;
        for (let i = 0; i < session.cells.length; i++) {
          if (session.cells[i].seen) curSeenCount++;
        }
        const nextVisitedFrontiers =
          curSeenCount > prevSeenCount ? new Set<string>() : new Set<string>(prevVisitedFrontiers);
        nextVisitedFrontiers.add(`${session.heroX},${session.heroY}`);
        const nextTarget = findAutoExploreTarget(
          session.cells,
          { x: session.heroX, y: session.heroY },
          meta,
          getLockedDoorCoordsForCurrentLevel(),
          shouldForbidDiagonalSqueeze(meta),
          nextVisitedFrontiers
        );
        if (!nextTarget) {
          deadEndSearchPos = { levelEpoch: session.levelEpoch, x: session.heroX, y: session.heroY };
          pushSyntheticHeroBubble("No unexplored floor visible — search walls or take stairs!", "lore");
          renderFloorContextBar();
          return;
        }
        const nextCell = session.getCell(nextTarget.x, nextTarget.y);
        const isClosedDoor =
          nextCell &&
          nextCell.fgTile !== WEB_TILE_NONE &&
          (meta?.tiles[nextCell.fgTile]?.name.toLowerCase().includes("closed door") ?? false);
        if (isClosedDoor) {
          executeContextAction({
            id: "open_explore",
            label: "Open Door",
            icon: "o",
            kind: "walk_then_dir",
            keys: "o",
            targetX: nextTarget.x,
            targetY: nextTarget.y,
          });
          return;
        }
        const nextPath = findPathAStar(
          session.cells,
          { x: session.heroX, y: session.heroY },
          nextTarget,
          meta,
          false,
          shouldForbidDiagonalSqueeze(meta)
        );
        if (nextPath.length > 0) {
          renderer.activePath = nextPath;
          actionQueue.push({
            type: "path",
            points: nextPath,
            stopOnHostile: true,
            continuousExplore: Math.max(0, remainingExplore - nextPath.length),
            visitedExploreFrontiers: nextVisitedFrontiers,
            lastSeenCount: curSeenCount,
          });
          pumpActionQueue();
        }
      } else if (actionQueue.length > 0) {
        pumpActionQueue();
      }
      return;
    }

    const nextPt = head.points[0];
    const dir = deltaToDirKey(nextPt.x - session.heroX, nextPt.y - session.heroY);
    if (!dir) {
      clearActionQueue();
      return;
    }
    head.points.shift();
    renderer.activePath = head.points;
    markMoveAttempt();
    session.sendKey(dir);
  }
}

function openCenteredInventory(): void {
  hideContextBubble();
  closeActionsDeck();
  invDrawerEl.classList.add("hidden");
  clearActionQueue();
  clearPersistentBubbles();
  session.sendKey("i");
}

function executeContextAction(act: ContextAction): void {
  hideContextBubble();
  closeActionsDeck();
  clearActionQueue();
  clearPersistentBubbles();
  hpAtQueueStart = session.getHP()[0];

  if (act.kind === "open_inv") {
    openCenteredInventory();
    return;
  }

  if (act.id === "atlas") {
    showDungeonAtlasModal();
    return;
  }

  if (act.kind === "help") {
    showControlsGuideModal();
    return;
  }

  const effectiveYnAuto = act.ynAuto ?? (act.kind === "keys" ? buildInventoryQuickUseYnAuto(act.keys) : null);
  if (effectiveYnAuto) {
    pendingYnAuto = effectiveYnAuto;
  }

  if (act.kind === "keys" && act.keys) {
    for (const ch of act.keys) {
      actionQueue.push({ type: "key", key: ch });
    }
    pumpActionQueue();
    return;
  }

  if (act.kind === "extcmd" && act.extcmd) {
    if (act.extcmd === "pray") {
      const prayerWarn = checkPrayerSafety(session.getStatusStr(BL_FIELD.LEVELDESC, ""));
      if (prayerWarn) {
        showMisclickConfirmModal(prayerWarn, () => {
          actionQueue.push({ type: "extcmd", name: "pray", thenDir: act.dirKey });
          pumpActionQueue();
        });
        return;
      }
    }
    actionQueue.push({ type: "extcmd", name: act.extcmd, thenDir: act.dirKey });
    pumpActionQueue();
    return;
  }

  if (act.kind === "write_elbereth") {
    if (isHeroLevitating(session.condMask)) {
      pushSyntheticHeroBubble("You cannot engrave while levitating.", "alert");
      return;
    }
    pendingElberethMacro = true;
    actionQueue.push({ type: "key", key: "E" });
    pumpActionQueue();
    return;
  }

  if (act.kind === "rest") {
    const pts: QueuedStep[] = [];
    for (let i = 0; i < 15; i++) pts.push({ type: "key", key: ".", stopOnDanger: true });
    actionQueue.push(...pts);
    pumpActionQueue();
    return;
  }

  if (act.kind === "search_burst") {
    activeSearchBurstDiscovered = false;
    audio.playSearch();
    renderer.triggerSearchPulse(session.heroX, session.heroY);
    const seq = buildWaitOrSearchKeys("s", hasNearbyHostile(1));
    const pts: QueuedStep[] = [];
    for (let i = 0; i < 5; i++) {
      const isLast = i === 4;
      if (seq.length === 2) {
        pts.push({ type: "key", key: seq[0], stopOnDanger: i > 0, searchPulse: i > 0 });
        pts.push({ type: "key", key: seq[1], atomic: true, searchBurstLast: isLast });
      } else {
        pts.push({ type: "key", key: "s", stopOnDanger: true, searchPulse: i > 0, searchBurstLast: isLast });
      }
    }
    actionQueue.push(...pts);
    pumpActionQueue();
    return;
  }

  if (act.kind === "goto_feature" && act.featureKind) {
    const meta = renderer.getAtlasMeta();
    const target = findNearestSeenFeature(
      session.cells,
      { x: session.heroX, y: session.heroY },
      meta,
      act.featureKind
    );
    if (!target) {
      pushSyntheticHeroBubble(`No ${act.label.replace(/^Go to /i, "").toLowerCase()} discovered on this floor yet.`, "lore");
      return;
    }
    if (target.x === session.heroX && target.y === session.heroY) {
      pushSyntheticHeroBubble("You are already standing there.", "lore");
      return;
    }
    if (hasNearbyHostile(7)) {
      pushSyntheticHeroBubble("Hostile monster nearby — travel paused.", "alert");
      return;
    }
    const path = findPathAStar(
      session.cells,
      { x: session.heroX, y: session.heroY },
      target,
      meta,
      act.featureKind === "magic_portal",
      shouldForbidDiagonalSqueeze(meta)
    );
    if (path.length > 0) {
      renderer.activePath = path;
      actionQueue.push({ type: "path", points: path, stopOnHostile: true });
      pumpActionQueue();
    } else {
      pushSyntheticHeroBubble("Cannot reach that tile from here.", "alert");
    }
    return;
  }

  if (act.kind === "auto_explore") {
    if ((session.condMask & 0x00000002) !== 0) {
      pushSyntheticHeroBubble("You cannot auto-explore while blind.", "alert");
      return;
    }
    const [hp, hpMax] = session.getHP();
    if (hpMax > 0 && hp / hpMax <= 0.35) {
      pushSyntheticHeroBubble("Low HP — heal before Auto-Exploring.", "alert");
      return;
    }
    if ((session.heroTelem?.uhs ?? 0) >= 3) {
      pushSyntheticHeroBubble("Hungry — eat before Auto-Exploring.", "alert");
      return;
    }
    if (hasNearbyHostile(7)) {
      pushSyntheticHeroBubble("Hostile monster nearby — Auto-Explore paused.", "alert");
      return;
    }
    const target = findAutoExploreTarget(
      session.cells,
      { x: session.heroX, y: session.heroY },
      renderer.getAtlasMeta(),
      getLockedDoorCoordsForCurrentLevel(),
      shouldForbidDiagonalSqueeze(renderer.getAtlasMeta())
    );
    if (!target) {
      deadEndSearchPos = { levelEpoch: session.levelEpoch, x: session.heroX, y: session.heroY };
      pushSyntheticHeroBubble("No unexplored floor visible — search walls or take stairs!", "lore");
      renderFloorContextBar();
      return;
    }
    const cell = session.getCell(target.x, target.y);
    const meta = renderer.getAtlasMeta();
    const isClosedDoor =
      cell && cell.fgTile !== WEB_TILE_NONE &&
      (meta?.tiles[cell.fgTile]?.name.toLowerCase().includes("closed door") ?? false);

    if (isClosedDoor) {
      executeContextAction({
        id: "open_explore",
        label: "Open Door",
        icon: "o",
        kind: "walk_then_dir",
        keys: "o",
        targetX: target.x,
        targetY: target.y,
      });
      return;
    }
    const path = findPathAStar(
      session.cells,
      { x: session.heroX, y: session.heroY },
      target,
      meta,
      false,
      shouldForbidDiagonalSqueeze(meta)
    );
    if (path.length > 0) {
      let curSeenCount = 0;
      for (let i = 0; i < session.cells.length; i++) {
        if (session.cells[i].seen) curSeenCount++;
      }
      renderer.activePath = path;
      actionQueue.push({
        type: "path",
        points: path,
        stopOnHostile: true,
        continuousExplore: Math.max(0, 60 - path.length),
        visitedExploreFrontiers: new Set<string>([`${session.heroX},${session.heroY}`]),
        lastSeenCount: curSeenCount,
      });
      pumpActionQueue();
    }
    return;
  }

  if (act.kind === "walk" && act.targetX !== undefined && act.targetY !== undefined) {
    if (act.targetX === session.heroX && act.targetY === session.heroY) {
      if (act.onArrive) executeContextAction(act.onArrive);
      else if (act.id === "atlas_walk_stash") {
        pushSyntheticHeroBubble("You are already standing there.", "lore");
      }
      return;
    }
    const walkMeta = renderer.getAtlasMeta();
    const path = findPathAStar(
      session.cells,
      { x: session.heroX, y: session.heroY },
      { x: act.targetX, y: act.targetY },
      walkMeta,
      false,
      shouldForbidDiagonalSqueeze(walkMeta)
    );
    if (path.length > 0) {
      renderer.activePath = path;
      actionQueue.push({
        type: "path",
        points: path,
        stopOnHostile: true,
        onArrive: act.onArrive,
      });
      pumpActionQueue();
    } else {
      const blockedMsg = shouldForbidDiagonalSqueeze(walkMeta)
        ? resolveBlockedWalkMessage(
            session.cells,
            { x: session.heroX, y: session.heroY },
            { x: act.targetX, y: act.targetY },
            walkMeta,
            {
              overloaded: overloadedDiagonalEpochs.has(session.levelEpoch),
              strictOrSokoban:
                strictDiagonalEpochs.has(session.levelEpoch) ||
                isSokobanLikeLevel(session.cells, walkMeta),
            }
          )
        : null;
      if (blockedMsg) {
        pushSyntheticHeroBubble(blockedMsg, "lore");
      } else if (act.id === "atlas_walk_stash" || act.id === "mini_walk") {
        pushSyntheticHeroBubble("Cannot reach that tile from here.", "alert");
      }
    }
    return;
  }

  if (act.kind === "walk_then_dir" && act.targetX !== undefined && act.targetY !== undefined) {
    const tx = act.targetX;
    const ty = act.targetY;
    const dist = Math.max(Math.abs(tx - session.heroX), Math.abs(ty - session.heroY));
    const performAtTarget = (): void => {
      const dir = deltaToDirKey(tx - session.heroX, ty - session.heroY);
      if (!dir) return;
      lastInteractedTile = { x: tx, y: ty };
      if (act.extcmd) {
        actionQueue.push({ type: "extcmd", name: act.extcmd, thenDir: dir });
      } else if (act.keys) {
        for (const ch of act.keys) actionQueue.push({ type: "key", key: ch });
        actionQueue.push({ type: "key", key: dir });
      }
      pumpActionQueue();
    };

    if (dist <= 1) {
      performAtTarget();
    } else {
      const dirMeta = renderer.getAtlasMeta();
      const path = findPathAStar(
        session.cells,
        { x: session.heroX, y: session.heroY },
        { x: tx, y: ty },
        dirMeta,
        true,
        shouldForbidDiagonalSqueeze(dirMeta)
      );
      if (path.length > 0) {
        renderer.activePath = path;
        actionQueue.push({
          type: "path",
          points: path,
          stopOnHostile: true,
          onArrive: { ...act },
        });
        pumpActionQueue();
      }
    }
  }
}

// =========================================================================
// World-Anchored Floating Bubbles (Messages + Context Menu + Direction Pad)
// =========================================================================

function syncWorldBubbles(nowMs: number): void {
  const boxes: BubbleBox[] = [];

  for (let i = worldBubbles.length - 1; i >= 0; i--) {
    const b = worldBubbles[i];
    const age = nowMs - b.bornAt;
    const staleOldFloor = !b.followHero && b.levelEpoch !== undefined && b.levelEpoch !== session.levelEpoch;
    const expired = !b.persistent && age >= b.durationMs;
    if (expired || staleOldFloor) {
      bubbleDomMap.get(b.id)?.remove();
      bubbleDomMap.delete(b.id);
      worldBubbles.splice(i, 1);
      continue;
    }

    let el = bubbleDomMap.get(b.id);
    if (!el) {
      el = document.createElement("div");
      el.className = `world-bubble tone-${b.tone}${b.persistent ? " persistent" : ""}`;
      el.title = t("bubble.dismiss", "Click to dismiss");
      el.onclick = (ev) => {
        ev.stopPropagation();
        const idx = worldBubbles.findIndex((x) => x.id === b.id);
        if (idx !== -1) worldBubbles.splice(idx, 1);
        bubbleDomMap.get(b.id)?.remove();
        bubbleDomMap.delete(b.id);
      };
      const span = document.createElement("span");
      el.appendChild(span);
      updateWorldBubbleDomText(el, b.text);
      if (b.quickAction) {
        const qa = b.quickAction;
        const btn = document.createElement("button");
        btn.className = "world-bubble-btn";
        btn.textContent = tContextActionLabel(qa.label);
        btn.onclick = (ev) => {
          ev.stopPropagation();
          executeContextAction({
            id: "qa",
            label: qa.label,
            icon: "",
            kind: "keys",
            keys: qa.keys,
          });
          b.bornAt = 0;
        };
        el.appendChild(btn);
      }
      worldBubblesEl.appendChild(el);
      bubbleDomMap.set(b.id, el);
    }

    const anchorX = b.followHero ? session.heroX : b.wx;
    const anchorY = b.followHero ? session.heroY : b.wy;
    const onHeroTile = anchorX === session.heroX && anchorY === session.heroY;
    const directlySouthOfHero = anchorX === session.heroX && anchorY === session.heroY + 1;
    const screen = directlySouthOfHero
      ? renderer.tileToScreen(session.heroX, session.heroY)
      : renderer.tileToScreen(anchorX, anchorY);
    if (isWorldBubbleOutOfView(b, session.heroX, session.heroY, screen.x, screen.y, window.innerWidth, window.innerHeight)) {
      bubbleDomMap.get(b.id)?.remove();
      bubbleDomMap.delete(b.id);
      worldBubbles.splice(i, 1);
      continue;
    }
    const w = el.offsetWidth || 180;
    const h = el.offsetHeight || 30;
    const clampedX = Math.max(w / 2 + 12, Math.min(window.innerWidth - w / 2 - 12, screen.x));
    const effAnchorX = directlySouthOfHero ? session.heroX : anchorX;
    const effAnchorY = directlySouthOfHero ? session.heroY : anchorY;
    const horizontalSpan = Math.max(1, Math.ceil(w / (2 * Math.max(1, screen.tilePx))));
    const liftMult = computeBubbleLiftMult(
      effAnchorX,
      effAnchorY,
      session.heroX,
      session.heroY,
      session.monsters.values(),
      horizontalSpan,
      onHeroTile || directlySouthOfHero,
      hasHeroOverheadStatusTag(session.condMask, session.heroTelem?.uhs ?? 0),
      h > 42 || b.text.includes("\n")
    );
    const desiredY = Math.max(h + 56, Math.min(window.innerHeight - 96, screen.y - screen.tilePx * liftMult));

    boxes.push({
      id: b.id,
      x: clampedX,
      y: desiredY,
      w,
      h,
      priority: b.priority,
      bornAt: b.bornAt,
    });
  }

  // Resolve real 2D AABB collisions so bubbles never overlap each other or hide behind #msg-panel / #minimap-panel
  const blockedRects: Array<{ left: number; top: number; right: number; bottom: number }> = [];
  if (!msgPanelEl.classList.contains("hidden")) {
    const r = msgPanelEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      blockedRects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  const minimapPanelEl = document.getElementById("minimap-panel");
  if (minimapPanelEl && !minimapPanelEl.classList.contains("hidden")) {
    const r = minimapPanelEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      blockedRects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  if (!threatStripEl.classList.contains("hidden")) {
    const r = threatStripEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      blockedRects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  const resolved = resolveBubbleCollisions(boxes, 56, 8, blockedRects, window.innerWidth);
  for (const b of worldBubbles) {
    const el = bubbleDomMap.get(b.id);
    const pos = resolved.get(b.id);
    if (!el || !pos) continue;
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
    if (b.persistent) {
      el.style.opacity = "1";
    } else {
      const remaining = b.durationMs - (nowMs - b.bornAt);
      el.style.opacity = remaining < 450 ? String(Math.max(0, remaining / 450)) : "1";
    }
  }

  // Keep open Context Action Bubble anchored cleanly near its tile
  if (activeContextTile && !contextBubbleEl.classList.contains("hidden")) {
    const pos = renderer.tileToScreen(activeContextTile.x, activeContextTile.y);
    const bw = contextBubbleEl.offsetWidth || 220;
    const bh = contextBubbleEl.offsetHeight || 160;
    const left = Math.max(12, Math.min(window.innerWidth - bw - 12, pos.x + pos.tilePx * 0.6));
    const top = Math.max(12, Math.min(window.innerHeight - bh - 12, pos.y - bh * 0.35));
    contextBubbleEl.style.left = `${left}px`;
    contextBubbleEl.style.top = `${top}px`;
  }

  // Keep Direction Pad compass buttons anchored cleanly around Hero tile
  if (directionPromptActive && !dirPadEl.classList.contains("hidden")) {
    positionDirectionPad();
  }

  // Anchor Floor/Tile Action Pill ("Pick Up", "Ascend", "Drink", "Pray") directly below the Hero tile!
  positionFloorBar();
}

function positionFloorBar(): void {
  if (floorBarEl.classList.contains("hidden")) return;
  const blockedByOverlay = shouldHideFloorBarForOverlay({
    directionPromptActive,
    tileTargetMode,
    contextMenuOpen: activeContextTile !== null,
    modalOpen: !modalBackdropEl.classList.contains("hidden"),
  });
  floorBarEl.style.visibility = blockedByOverlay ? "hidden" : "visible";
  if (blockedByOverlay) return;
  const pos = renderer.tileToScreen(session.heroX, session.heroY);
  const bw = floorBarEl.offsetWidth || 200;
  const bh = floorBarEl.offsetHeight || 38;
  const bottomSafe = window.innerWidth < 768 ? 136 : 92;
  const statusPanelEl = document.getElementById("status-panel");
  const statusAvoidRect =
    statusPanelEl && !statusPanelEl.classList.contains("hidden")
      ? statusPanelEl.getBoundingClientRect()
      : null;
  const avoidRects =
    statusAvoidRect && statusAvoidRect.width > 0 && statusAvoidRect.height > 0
      ? [{ left: statusAvoidRect.left, top: statusAvoidRect.top, right: statusAvoidRect.right, bottom: statusAvoidRect.bottom }]
      : [];
  const anchor = computeFloorBarPosition({
    heroScreenX: pos.x,
    heroScreenY: pos.y,
    tilePx: pos.tilePx,
    barWidth: bw,
    barHeight: bh,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    bottomSafe,
    heroX: session.heroX,
    heroY: session.heroY,
    monsters: session.monsters.values(),
    avoidRects,
  });
  floorBarEl.style.left = `${anchor.left}px`;
  floorBarEl.style.top = `${anchor.top}px`;
}

function renderParsedItemBlock(item: ParsedItem, duplicateSlot?: string | null): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "inv-item-text";

  const enStack = formatItemStackLabel(item);
  const dispItem = formatDisplayItem(enStack);
  const titleRow = document.createElement("div");
  titleRow.className = "item-title-row";
  titleRow.textContent = dispItem.text;
  if (dispItem.hoverEn) {
    wrap.title = `English: ${dispItem.hoverEn}`;
  }
  wrap.appendChild(titleRow);

  const badges = document.createElement("div");
  badges.className = "item-badges";
  const addPill = (text: string, cls: string, title?: string) => {
    const sp = document.createElement("span");
    sp.className = `pill ${cls}`;
    sp.textContent = text;
    if (title) sp.title = title;
    badges.appendChild(sp);
  };

  if (duplicateSlot && controlMode === "modern") {
    addPill(
      tf("item.slot", "Slot {slot}", { slot: duplicateSlot }),
      "pill-slot",
      tf("item.slot_tip", "Inventory slot {slot} — stays pinned to this exact item across turns", {
        slot: duplicateSlot,
      })
    );
  }
  if (item.customLabel) {
    const dispLabel = formatDisplayCustomLabel(item.name, item.customLabel);
    addPill(
      dispLabel,
      "pill-named",
      tf("item.named_tip", 'Named "{label}"', { label: item.customLabel })
    );
  }
  if (item.statusTag) {
    addPill(tItemStatusTag(item.statusTag), item.isEquipped ? "pill-equipped" : "pill-uncursed");
  }
  if (item.unpaid) {
    const unpaidLbl = t("item.unpaid", "Unpaid");
    addPill(item.price !== null ? `${unpaidLbl} · ${item.price} Au` : unpaidLbl, "pill-shop");
  } else if (item.price !== null) {
    addPill(`${item.price} Au`, "pill-shop");
  }
  if (item.price !== null) {
    const unitPrice = Math.round(item.price / Math.max(1, item.qty));
    const ch = session.getStatusNum(BL_FIELD.CH, 0) || null;
    const hint = deducePriceCandidates(item.name, unitPrice, { charisma: ch });
    if (hint) {
      const dispHint = formatDisplayPriceId(hint);
      addPill(dispHint.summary, "pill-priceid", dispHint.tooltip);
    }
  }
  if (item.enchant) addPill(item.enchant, "pill-enchant");
  if (item.charges) {
    const cb = formatChargeBadge(item.charges);
    const dispCb = formatDisplayChargeBadge(cb.label, cb.title);
    addPill(dispCb.label, cb.empty ? "pill-empty" : "pill-qty", dispCb.title);
  }
  if (item.buc === "blessed") addPill(t("item.blessed", "Blessed"), "pill-blessed");
  else if (item.buc === "cursed") addPill(t("item.cursed", "Cursed"), "pill-cursed");
  else if (item.buc === "uncursed") addPill(t("item.uncursed", "Uncursed"), "pill-uncursed");
  if (isPetrifyingCorpseName(item.name)) {
    const gloved = isHeroWearingGloves(parseInventoryItems(session.inventory));
    addPill(
      gloved
        ? t("item.petrifies", "Petrifies!")
        : t("item.petrifies_gloves", "Petrifies · Need Gloves"),
      "pill-cursed"
    );
  }

  if (badges.childElementCount > 0) wrap.appendChild(badges);
  return wrap;
}

function showContextBubble(model: TileContextMenuModel): void {
  activeContextTile = { x: model.x, y: model.y };
  contextBubbleEl.innerHTML = "";

  const dispTitle = formatDisplayEntity(model.title, ["monster", "terrain", "item"]);
  const dispSub = formatDisplayMessage(model.subtitle);
  const hdr = document.createElement("div");
  hdr.className = "ctx-hdr";
  hdr.innerHTML =
    `<div class="ctx-title">${dispTitle.text}</div>` +
    (dispTitle.hoverEn ? `<div class="inspect-en-sub">EN: ${dispTitle.hoverEn}</div>` : "") +
    `<div class="ctx-sub">${dispSub}</div>`;
  contextBubbleEl.appendChild(hdr);

  const list = document.createElement("div");
  list.className = "ctx-actions";
  for (const act of model.actions) {
    const btn = document.createElement("button");
    btn.className = act.primary ? "ctx-btn primary" : "ctx-btn";
    btn.textContent = tContextActionLabel(act.label);
    if (isLocalized()) btn.title = enHintTitle(act.label);
    btn.onclick = (e) => {
      e.stopPropagation();
      executeContextAction(act);
    };
    list.appendChild(btn);
  }
  contextBubbleEl.appendChild(list);
  contextBubbleEl.classList.remove("hidden");
  initDialogKeyboardFocus(contextBubbleEl);
}

function hideContextBubble(): void {
  activeContextTile = null;
  contextBubbleEl.classList.add("hidden");
}

const DIR_ARROWS: ReadonlyArray<{ dx: number; dy: number; key: string; glyph: string }> = [
  { dx: -1, dy: -1, key: "y", glyph: "↖" },
  { dx: 0, dy: -1, key: "k", glyph: "↑" },
  { dx: 1, dy: -1, key: "u", glyph: "↗" },
  { dx: -1, dy: 0, key: "h", glyph: "←" },
  { dx: 1, dy: 0, key: "l", glyph: "→" },
  { dx: -1, dy: 1, key: "b", glyph: "↙" },
  { dx: 0, dy: 1, key: "j", glyph: "↓" },
  { dx: 1, dy: 1, key: "n", glyph: "↘" },
  { dx: 0, dy: 0, key: ".", glyph: "•" },
];

function showDirectionPad(promptText = "Tap a direction or any target tile"): void {
  dirPadEl.innerHTML = "";
  const banner = document.createElement("div");
  banner.className = "dir-banner";
  const cleanPrompt = promptText.replace(/\s*\[[^\]]+\]\s*$/, "").trim();
  const labelSpan = document.createElement("span");
  labelSpan.textContent = formatDisplayPrompt(cleanPrompt);
  banner.appendChild(labelSpan);

  const hintChip = document.createElement("span");
  hintChip.className = "dir-hint-chip";
  hintChip.textContent =
    controlMode === "modern"
      ? t("dir.hint_modern", "WASD / Arrows / Click · . self")
      : t("dir.hint_classic", "h j k l y u b n / Click · . self");
  banner.appendChild(hintChip);

  const downBtn = document.createElement("button");
  downBtn.className = "dir-vert-btn";
  downBtn.textContent = t("dir.down_key", "Down (>)");
  downBtn.title = t("dir.down_tip", "Aim Downward (>)");
  downBtn.onclick = (e) => {
    e.stopPropagation();
    armZapDirection(">");
    session.sendKey(">");
  };
  const upBtn = document.createElement("button");
  upBtn.className = "dir-vert-btn";
  upBtn.textContent = t("dir.up_key", "Up (<)");
  upBtn.title = t("dir.up_tip", "Aim Upward (<)");
  upBtn.onclick = (e) => {
    e.stopPropagation();
    armZapDirection("<");
    session.sendKey("<");
  };

  const cancel = document.createElement("button");
  cancel.textContent = t("modal.cancel", "Cancel");
  cancel.onclick = () => {
    pendingZapAttempt = null;
    session.sendKey("\x1b");
  };
  banner.append(downBtn, upBtn, cancel);
  dirPadEl.appendChild(banner);

  for (const d of DIR_ARROWS) {
    const b = document.createElement("button");
    b.className = "dir-btn";
    b.dataset.dx = String(d.dx);
    b.dataset.dy = String(d.dy);
    b.textContent = d.glyph;
    b.title = tf("dir.key_tip", "Direction ({key})", { key: d.key });
    const previewRay = () => {
      if (d.dx === 0 && d.dy === 0) {
        renderer.aimRay = null;
        return;
      }
      const allowBounce = !/throw|shoot|fire|kick|open|close|force|untrap/i.test(cleanPrompt);
      renderer.aimRay = traceLineOfFire(
        session.cells,
        session.heroX,
        session.heroY,
        d.dx,
        d.dy,
        renderer.getAtlasMeta(),
        { maxRange: allowBounce ? 11 : 8, allowBounce, monsters: session.monsters.values() }
      );
    };
    b.onmouseenter = previewRay;
    b.onfocus = previewRay;
    b.onmouseleave = () => {
      renderer.aimRay = null;
    };
    b.onclick = (e) => {
      e.stopPropagation();
      renderer.aimRay = null;
      armZapDirection(d.key);
      session.sendKey(d.key);
    };
    dirPadEl.appendChild(b);
  }
  dirPadEl.classList.remove("hidden");
  positionDirectionPad();
}

function positionDirectionPad(): void {
  const buttons = dirPadEl.querySelectorAll<HTMLButtonElement>(".dir-btn");
  buttons.forEach((b) => {
    const dx = Number(b.dataset.dx || 0);
    const dy = Number(b.dataset.dy || 0);
    const pos = renderer.tileToScreen(session.heroX + dx, session.heroY + dy);
    b.style.left = `${pos.x}px`;
    b.style.top = `${pos.y}px`;
  });
}

function hideDirectionPad(): void {
  dirPadEl.classList.add("hidden");
  dirPadEl.innerHTML = "";
  renderer.aimRay = null;
}

function showTileTargetBanner(): void {
  dirPadEl.innerHTML = "";
  const banner = document.createElement("div");
  banner.className = "dir-banner";
  const latest = (session.messages[session.messages.length - 1] || "").trim();
  const goalText = formatTileTargetBannerText(latest);
  const span = document.createElement("span");
  span.textContent = t("target.prompt", goalText);
  banner.appendChild(span);

  const confirmBtn = document.createElement("button");
  confirmBtn.textContent = t("modal.confirm", "Confirm");
  confirmBtn.onclick = () => session.sendKey(".");
  banner.appendChild(confirmBtn);

  const heroBtn = document.createElement("button");
  heroBtn.textContent = t("target.here", "Here");
  heroBtn.onclick = () => session.sendPosClick(session.heroX, session.heroY, 1);
  banner.appendChild(heroBtn);

  const cancel = document.createElement("button");
  cancel.textContent = t("modal.cancel", "Cancel");
  cancel.onclick = () => session.sendKey("\x1b");
  banner.appendChild(cancel);

  dirPadEl.appendChild(banner);
  dirPadEl.classList.remove("hidden");
}

// =========================================================================
// Visual Categorized Inventory & Actions Deck
// =========================================================================

function renderInventoryDrawer(): void {
  const items = parseInventoryItems(session.inventory);
  const categories = ["All", ...Array.from(new Set(items.map((it) => it.category)))];
  if (!categories.includes(selectedInvCategory)) selectedInvCategory = "All";

  invTabsEl.innerHTML = "";
  for (const cat of categories) {
    const btn = document.createElement("button");
    btn.className = cat === selectedInvCategory ? "inv-tab active" : "inv-tab";
    btn.textContent = t(`inv.${cat}`, cat);
    btn.onclick = () => {
      selectedInvCategory = cat;
      renderInventoryDrawer();
    };
    invTabsEl.appendChild(btn);
  }

  invListEl.innerHTML = "";
  const visible = selectedInvCategory === "All"
    ? items
    : items.filter((it) => it.category === selectedInvCategory);

  if (visible.length === 0) {
    const empty = document.createElement("div");
    empty.className = "modal-subtitle";
    empty.style.padding = "10px";
    empty.textContent = t("inv.empty", "Your pack is empty.");
    invListEl.appendChild(empty);
    return;
  }

  const meta = renderer.getAtlasMeta();
  const invDupSlots = findDuplicateItemSlots(
    items.map((it) => ({ slot: it.slot, name: it.parsed.name, customLabel: it.parsed.customLabel }))
  );
  for (const item of visible) {
    const card = document.createElement("div");
    const isExp = expandedInvSlot === item.slot;
    card.className = isExp ? "inv-item-card expanded" : "inv-item-card";

    const top = document.createElement("div");
    top.className = "inv-item-top";
    top.appendChild(makeKeycapEl(item.slot, "slot-keycap classic-only"));
    top.appendChild(makeTileSpriteEl(item.tileId, meta));
    top.appendChild(renderParsedItemBlock(item.parsed, invDupSlots.has(item.slot) ? item.slot : null));
    card.appendChild(top);

    card.onclick = () => {
      expandedInvSlot = expandedInvSlot === item.slot ? null : item.slot;
      renderInventoryDrawer();
    };

    if (isExp) {
      const verbs = document.createElement("div");
      verbs.className = "inv-verbs";
      for (const v of item.verbs) {
        const vb = document.createElement("button");
        if (v.primary) vb.classList.add("active");
        vb.textContent = tVerbLabel(v.label);
        if (isLocalized()) vb.title = enHintTitle(v.label);
        vb.onclick = (e) => {
          e.stopPropagation();
          const runVerb = () => {
            expandedInvSlot = null;
            invDrawerEl.classList.add("hidden");
            if (v.keys) {
              executeContextAction({
                id: `inv_${v.label}`,
                label: v.label,
                icon: "",
                kind: "keys",
                keys: v.keys,
              });
            }
          };
          const safetyWarn = checkItemActionSafety(v.label, item.text);
          if (safetyWarn) {
            showMisclickConfirmModal(safetyWarn, runVerb);
            return;
          }
          runVerb();
        };
        verbs.appendChild(vb);
      }
      card.appendChild(verbs);
    }

    invListEl.appendChild(card);
  }
}

function openActionsDeck(): void {
  hideContextBubble();
  invDrawerEl.classList.add("hidden");
  heroSheetEl.classList.add("hidden");
  btnHeroSheetEl.classList.remove("active");
  actionsDeckEl.classList.remove("hidden");
  document.getElementById("btn-actions")?.classList.add("active");
  actionsFilterEl.value = "";
  buildActionsDeck();
  actionsFilterEl.focus();
  renderFloorContextBar();
}

function closeActionsDeck(): void {
  if (document.activeElement === actionsFilterEl) {
    actionsFilterEl.blur();
  }
  actionsDeckEl.classList.add("hidden");
  document.getElementById("btn-actions")?.classList.remove("active");
  renderFloorContextBar();
}

function toggleActionsDeck(): void {
  if (actionsDeckEl.classList.contains("hidden")) {
    openActionsDeck();
  } else {
    closeActionsDeck();
  }
}

function buildActionsDeck(): void {
  const categories: DeckCategory[] = ["Combat", "Items", "Dungeon", "Hero"];
  const filter = actionsFilterEl.value.trim().toLowerCase();

  actionsTabsEl.innerHTML = "";
  for (const cat of categories) {
    const btn = document.createElement("button");
    btn.className = cat === selectedDeckCategory && !filter ? "inv-tab active" : "inv-tab";
    btn.textContent = t(`cat.${cat}`, cat);
    btn.onclick = () => {
      selectedDeckCategory = cat;
      actionsFilterEl.value = "";
      buildActionsDeck();
      actionsFilterEl.focus();
    };
    actionsTabsEl.appendChild(btn);
  }

  actionsGridEl.innerHTML = "";
  const rows = filter
    ? DECK_ACTIONS.filter(
        (e) =>
          e.label.toLowerCase().includes(filter) ||
          tActionLabel(e.label).toLowerCase().includes(filter) ||
          e.category.toLowerCase().includes(filter) ||
          t(`cat.${e.category}`, e.category).toLowerCase().includes(filter)
      )
    : DECK_ACTIONS.filter((e) => e.category === selectedDeckCategory);

  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.className = "actions-empty";
    empty.textContent = t("actions.empty", "No matching actions");
    actionsGridEl.appendChild(empty);
    return;
  }

  let firstBtn: HTMLButtonElement | null = null;
  for (const entry of rows) {
    const b = document.createElement("button");
    b.className = "action-deck-btn";
    b.textContent = tActionLabel(entry.label);
    if (isLocalized()) b.title = enHintTitle(entry.label);
    b.onclick = () => executeContextAction(entry.action);
    actionsGridEl.appendChild(b);
    if (!firstBtn) firstBtn = b;
  }
  if (firstBtn) {
    setContainerFocusedButton(actionsGridEl, firstBtn);
  }
}

actionsFilterEl.addEventListener("input", () => buildActionsDeck());
actionsFilterEl.addEventListener("keydown", (e) => {
  if (isImeComposingCommit(e)) return;
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeActionsDeck();
    return;
  }
  if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    e.stopPropagation();
    const delta = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
    cycleContainerFocus(actionsGridEl, delta);
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault();
    e.stopPropagation();
    const target =
      actionsGridEl.querySelector<HTMLButtonElement>("button.kbd-focus") ||
      actionsGridEl.querySelector<HTMLButtonElement>("button.action-deck-btn");
    target?.click();
  }
});

// =========================================================================
// Core HUD, Minimap, and Modals
// =========================================================================

let activeCoopSuggestion: CoopSuggestion | null = null;
let coopRelayActive = false;

function clearCoopSuggestion(): void {
  activeCoopSuggestion = null;
  if (coopSuggestionEl) coopSuggestionEl.classList.add("hidden");
  renderer.hoverPath = [];
  renderer.aimRay = null;
}

function interruptCoopOnHumanInput(): void {
  if (activeCoopSuggestion) {
    clearCoopSuggestion();
  }
  if (coopRelayActive) {
    coopRelayActive = false;
    clearActionQueue();
    if (coopLabelEl && coopClient.mode === "coplay") {
      coopLabelEl.textContent = t("coop.human", "Co-op · Human Control");
    }
  }
}

function renderCoopHud(): void {
  if (!coopHudEl) return;
  const active = coopClient.mode !== "off";
  coopHudEl.classList.toggle("hidden", !active);
  if (!active) {
    clearCoopSuggestion();
    return;
  }
  const statusTip = `${tCoopStatus(coopClient.lastStatusText)} (${coopClient.url})`;
  if (coopDotEl) {
    coopDotEl.classList.toggle("live", coopClient.connected);
    coopDotEl.title = statusTip;
  }
  if (coopLabelEl) {
    coopLabelEl.textContent = coopClient.connected ? t("coop.live", "Co-op Live") : t("coop.waiting", "Co-op Waiting");
    coopLabelEl.title = statusTip;
  }
  coopHudEl.querySelectorAll<HTMLButtonElement>("button[data-coop-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.coopMode === coopClient.mode);
  });
}

function showCoopSuggestion(s: CoopSuggestion): void {
  activeCoopSuggestion = s;
  if (coopSugTitleEl) {
    coopSugTitleEl.textContent = s.label === "AI Suggestion" ? t("coop.suggestion", "AI Suggestion") : s.label;
  }
  if (coopSugKeysEl) coopSugKeysEl.textContent = s.keys ? `[${s.keys}]` : "";
  if (coopSugReasonEl) {
    coopSugReasonEl.textContent = s.reason || "";
    coopSugReasonEl.classList.toggle("hidden", !s.reason);
  }
  if (btnCoopAcceptEl) {
    btnCoopAcceptEl.classList.toggle("hidden", !s.keys);
  }
  if (s.path && s.path.length > 0) {
    renderer.hoverPath = s.path;
  }
  if (s.target) {
    const dx = Math.sign(s.target.x - session.heroX);
    const dy = Math.sign(s.target.y - session.heroY);
    if (dx !== 0 || dy !== 0) {
      renderer.aimRay = traceLineOfFire(
        session.cells,
        session.heroX,
        session.heroY,
        dx,
        dy,
        renderer.getAtlasMeta(),
        { monsters: session.monsters.values() }
      );
    }
  }
  if (coopSuggestionEl) coopSuggestionEl.classList.remove("hidden");
}

const coopClient = new CoopBridgeClient({
  getSnapshot: () => buildCoopVisibleSnapshot(session, activeHeroName, renderer.getAtlasMeta()),
  onStatusChange: () => renderCoopHud(),
  onSuggestion: (s) => showCoopSuggestion(s),
  onExecuteKeys: (keys, reason) => {
    clearCoopSuggestion();
    if (!session.running || !keys) return;
    coopRelayActive = true;
    if (coopLabelEl) {
      coopLabelEl.textContent = reason
        ? `AI: ${reason.slice(0, 26)}`
        : t("coop.ai_acting", "Co-op · AI Acting");
    }
    for (const ch of keys) {
      actionQueue.push({ type: "key", key: ch });
    }
    pumpActionQueue();
  },
  onRespondPrompt: (answer, cancel) => {
    const req = session.currentReq;
    if (!req) return;
    if (cancel) {
      session.sendKey("\x1b");
      return;
    }
    if (req.reqType === WEB_REQ.GETLIN) {
      session.sendLine(answer ?? "");
    } else if (req.reqType === WEB_REQ.YN || req.reqType === WEB_REQ.GETCH) {
      session.sendKey((answer ?? "n")[0] || "n");
    } else if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
      session.sendKey(" ");
    } else if (req.reqType === WEB_REQ.SELECT_MENU) {
      const ch = (answer ?? "")[0];
      const menu = session.menus.get(req.arg0);
      const match = ch ? menu?.items.find((it) => it.id !== 0 && it.accel === ch.charCodeAt(0)) : undefined;
      if (match) session.sendMenuSelection([{ id: match.id, qty: -1 }]);
      else session.sendMenuCancel();
    }
  },
});

if (coopHudEl) {
  coopHudEl.querySelectorAll<HTMLButtonElement>("button[data-coop-mode]").forEach((btn) => {
    btn.onclick = () => {
      const m = btn.dataset.coopMode as CoopMode | undefined;
      if (m) coopClient.setMode(m);
    };
  });
}
if (btnCoopOffEl) {
  btnCoopOffEl.onclick = () => coopClient.setMode("off");
}
if (btnCoopDismissEl) {
  btnCoopDismissEl.onclick = () => clearCoopSuggestion();
}
if (btnCoopAcceptEl) {
  btnCoopAcceptEl.onclick = () => {
    const s = activeCoopSuggestion;
    clearCoopSuggestion();
    if (!s || !s.keys || !session.running) return;
    for (const ch of s.keys) {
      actionQueue.push({ type: "key", key: ch });
    }
    pumpActionQueue();
  };
}

function isHeroEngulfed(meta: ReturnType<typeof renderer.getAtlasMeta>): boolean {
  if (!meta) return false;
  const check = (x: number, y: number): boolean => {
    const c = session.getCell(x, y);
    if (!c) return false;
    const fg = c.fgTile !== WEB_TILE_NONE ? meta.tiles[c.fgTile]?.name || "" : "";
    const bg = c.bgTile !== WEB_TILE_NONE ? meta.tiles[c.bgTile]?.name || "" : "";
    return fg.startsWith("swallow ") || bg.startsWith("swallow ");
  };
  return (
    check(session.heroX, session.heroY - 1) ||
    check(session.heroX - 1, session.heroY) ||
    check(session.heroX + 1, session.heroY) ||
    check(session.heroX, session.heroY + 1)
  );
}

function renderFloorContextBar(): void {
  const meta = renderer.getAtlasMeta();
  if (
    isHeroEngulfed(meta) ||
    !heroSheetEl.classList.contains("hidden") ||
    !invDrawerEl.classList.contains("hidden") ||
    !actionsDeckEl.classList.contains("hidden")
  ) {
    floorActionsList = [];
    lastFloorSignature = "";
    floorActionIndex = 0;
    floorBarEl.classList.add("hidden");
    return;
  }
  // Exclude NetHack's attached punishment iron chain (uchain, CHAIN_CLASS = 16)
  // and boulders (e.g., dropped on the hero's tile by a Scroll of Earth).
  const items = filterPickableFloorItems(session.floorItems);
  const floorListCapped = session.floorItems.length >= 12;
  const telem = session.heroTelem;
  const ttyp = telem?.terrainTyp ?? -1;
  const tflags = telem?.terrainFlags ?? 0;

  let featureLabel = "";
  const featureButtons: Array<{ label: string; primary?: boolean; act: ContextAction }> = [];

  const invItems = parseInventoryItems(session.inventory);
  const containerInfo = classifyFloorContainers(items);

  // Clear one-shot positional hints once hero moves away or changes level
  if (
    deadEndSearchPos &&
    (deadEndSearchPos.levelEpoch !== session.levelEpoch ||
      deadEndSearchPos.x !== session.heroX ||
      deadEndSearchPos.y !== session.heroY)
  ) {
    deadEndSearchPos = null;
  }
  if (
    offerExtinguishPos &&
    (offerExtinguishPos.levelEpoch !== session.levelEpoch ||
      offerExtinguishPos.x !== session.heroX ||
      offerExtinguishPos.y !== session.heroY)
  ) {
    offerExtinguishPos = null;
  }

  let prioritizeFeatureFirst = false;
  const levitating = isHeroLevitating(session.condMask);

  if (levitating) {
    // Levitating heroes can still float up stairs/ladders ('<'), though not descend ('>') or reach floor items.
    if ((ttyp === TERRAIN_TYP.STAIRS || ttyp === TERRAIN_TYP.LADDER) && (tflags & LADDER_FLAG.UP) !== 0) {
      featureLabel = ttyp === TERRAIN_TYP.LADDER ? "Ladder Up" : "Stairs Up";
      featureButtons.push({
        label: "Ascend",
        primary: true,
        act: { id: "asc", label: "Ascend", icon: "<", kind: "keys", keys: "<" },
      });
    }
  } else if (ttyp === TERRAIN_TYP.STAIRS || ttyp === TERRAIN_TYP.LADDER) {
    prioritizeFeatureFirst = true;
    const isUp = (tflags & LADDER_FLAG.UP) !== 0;
    const isDown = (tflags & LADDER_FLAG.DOWN) !== 0;
    if (isUp) {
      featureLabel = ttyp === TERRAIN_TYP.LADDER ? "Ladder Up" : "Stairs Up";
      featureButtons.push({
        label: "Ascend",
        primary: true,
        act: { id: "asc", label: "Ascend", icon: "<", kind: "keys", keys: "<" },
      });
    }
    if (isDown || !isUp) {
      featureLabel = ttyp === TERRAIN_TYP.LADDER ? "Ladder Down" : "Stairs Down";
      featureButtons.push({
        label: "Descend",
        primary: true,
        act: { id: "desc", label: "Descend", icon: ">", kind: "keys", keys: ">" },
      });
    }
  } else if (ttyp === TERRAIN_TYP.FOUNTAIN) {
    prioritizeFeatureFirst = true;
    featureLabel = "Fountain";
    featureButtons.push(
      {
        label: "Drink Fountain",
        primary: true,
        act: {
          id: "fdrink",
          label: "Drink Fountain",
          icon: "~",
          kind: "keys",
          keys: "q",
          ynAuto: { match: /drink from the fountain/i, key: "y" },
        },
      },
      { label: "Dip", act: { id: "fdip", label: "Dip", icon: "!", kind: "extcmd", extcmd: "dip" } }
    );
  } else if (ttyp === TERRAIN_TYP.ALTAR) {
    prioritizeFeatureFirst = true;
    featureLabel = describeAltar(tflags);
    const hasAmuletOfYendor = invItems.some((it) => /\bamulet of yendor\b/i.test(it.text));
    const hasCarriedCorpse = invItems.some((it) => /\bcorpse\b/i.test(it.text));
    const altarMode = resolveAltarFloorActionMode({
      terrainFlags: tflags,
      heroAlign: session.getStatusStr(BL_FIELD.ALIGN, ""),
      hasAmuletOfYendor,
      hasFloorCorpse: containerInfo.hasCorpse,
      hasCarriedCorpse,
    });
    if (altarMode === "offer_amulet") {
      featureButtons.push(
        { label: "Offer Amulet", primary: true, act: { id: "aoffer_amulet", label: "Offer Amulet", icon: "O", kind: "extcmd", extcmd: "offer" } },
        { label: "Pray", act: { id: "apray", label: "Pray", icon: "+", kind: "extcmd", extcmd: "pray" } }
      );
    } else if (altarMode === "offer_corpse") {
      featureButtons.push(
        {
          label: "Offer Corpse",
          primary: true,
          act: {
            id: "aoffer_corpse",
            label: "Offer Corpse",
            icon: "O",
            kind: "extcmd",
            extcmd: "offer",
            ynAuto: containerInfo.hasCorpse ? { match: /sacrifice|offer.*corpse/i, key: "y" } : undefined,
          },
        },
        { label: "Pray", act: { id: "apray", label: "Pray", icon: "+", kind: "extcmd", extcmd: "pray" } }
      );
    } else if (altarMode === "offer_cross") {
      featureButtons.push(
        { label: "Offer", primary: true, act: { id: "aoffer", label: "Offer", icon: "O", kind: "extcmd", extcmd: "offer" } },
        { label: "Pray", act: { id: "apray", label: "Pray", icon: "+", kind: "extcmd", extcmd: "pray" } }
      );
    } else {
      featureButtons.push(
        { label: "Pray", primary: true, act: { id: "apray", label: "Pray", icon: "+", kind: "extcmd", extcmd: "pray" } },
        { label: "Offer", act: { id: "aoffer", label: "Offer", icon: "O", kind: "extcmd", extcmd: "offer" } }
      );
    }
  } else if (ttyp === TERRAIN_TYP.SINK) {
    prioritizeFeatureFirst = true;
    featureLabel = "Sink";
    featureButtons.push({
      label: "Drink Sink",
      primary: true,
      act: {
        id: "sdrink",
        label: "Drink Sink",
        icon: "~",
        kind: "keys",
        keys: "q",
        ynAuto: { match: /drink from the sink/i, key: "y" },
      },
    });
  } else if (ttyp === TERRAIN_TYP.THRONE) {
    prioritizeFeatureFirst = true;
    featureLabel = "Opulent Throne";
    featureButtons.push({
      label: "Sit",
      primary: true,
      act: { id: "tsit", label: "Sit", icon: "S", kind: "extcmd", extcmd: "sit" },
    });
  } else if (ttyp === TERRAIN_TYP.GRAVE) {
    featureLabel = "Headstone";
    featureButtons.push({
      label: "Read",
      primary: true,
      act: { id: "gread", label: "Read", icon: ":", kind: "keys", keys: ":" },
    });
  }

  // If caught in a trap (bear trap, pit, web, lava), surface a 1-click "Struggle Free" pill right below Hero!
  const trapHint = describeMovementRestriction(session, meta, false);
  const isTrapped =
    (session.condMask & (0x04000000 | 0x00002000)) !== 0 ||
    Boolean(trapHint && /bear trap|pit|web|lava|stuck in place/i.test(trapHint));
  if (isTrapped && !featureLabel) {
    featureLabel = (trapHint || "Trapped").split("—")[0].trim();
    prioritizeFeatureFirst = true;
    const struggleDir = pickStruggleDirectionKey(
      session.cells,
      { x: session.heroX, y: session.heroY },
      meta,
      session.monsters.values()
    );
    featureButtons.push({
      label: "Struggle Free",
      primary: true,
      act: { id: "struggle_free", label: "Struggle Free", icon: "!", kind: "keys", keys: struggleDir },
    });
  }

  // 5. Status Cure Shortcut (Wipe Face when blinded by cream/venom, or Apply Unicorn Horn)
  const cureOption = findStatusCureAction(session.condMask, faceDirty, invItems);
  if (cureOption) {
    prioritizeFeatureFirst = true;
    if (!featureLabel) {
      featureLabel =
        cureOption.id === "wipe_face"
          ? "Blinded Face"
          : cureOption.id === "remove_blindfold"
          ? "Blindfolded"
          : "Afflicted";
    }
    featureButtons.unshift({ label: cureOption.label, primary: true, act: cureOption.act });
  }

  // 1. Shopkeeper Pay Bill when carrying unpaid items near a shopkeeper or blocked at shop exit
  const unpaid = summarizeUnpaidItems(invItems);
  if (unpaid.count === 0) {
    recentShopDebtAlert = false;
  } else if (recentShopDebtAlert || hasNearbyShopkeeper(session.heroX, session.heroY, session.monsters.values())) {
    if (!featureLabel) featureLabel = "Shop";
    featureButtons.push({
      label: unpaid.totalGold > 0 ? `Pay Bill (${unpaid.totalGold} Au)` : "Pay Bill",
      primary: recentShopDebtAlert,
      act: { id: "shop_pay", label: "Pay Bill", icon: "p", kind: "keys", keys: "p" },
    });
  }

  // Context-aware Locked Door actions (only after hero has discovered an adjacent door is locked)
  let hasAdjacentLockedDoor = false;
  if (!isTrapped) {
    const lockedDoor = findAdjacentKnownLockedDoor(
      session.heroX,
      session.heroY,
      session.levelEpoch,
      knownLockedDoors,
      (x, y) => session.getCell(x, y),
      meta
    );
    if (lockedDoor) {
      hasAdjacentLockedDoor = true;
      const unlockTool = findUnlockToolSlot(invItems);
      if (!featureLabel) featureLabel = "Locked Door";
      if (unlockTool) {
        featureButtons.push({
          label: "Unlock Door",
          primary: true,
          act: {
            id: `unlock_door_${lockedDoor.x}_${lockedDoor.y}`,
            label: "Unlock Door",
            icon: "a",
            kind: "keys",
            keys: `a${unlockTool.slot}${lockedDoor.dirKey}`,
            ynAuto: { match: /unlock it/i, key: "y" },
          },
        });
      }
      featureButtons.push({
        label: "Kick Door",
        primary: !unlockTool,
        act: {
          id: `kick_door_${lockedDoor.x}_${lockedDoor.y}`,
          label: "Kick Door",
          icon: "K",
          kind: "keys",
          keys: `\x04${lockedDoor.dirKey}`,
        },
      });
    }
  }

  // Context-aware Stuck Door retry (after "The door resists!" so one Space tap retries opening it)
  if (!isTrapped && !hasAdjacentLockedDoor && stuckDoor) {
    const dx = stuckDoor.x - session.heroX;
    const dy = stuckDoor.y - session.heroY;
    if (
      stuckDoor.levelEpoch !== session.levelEpoch ||
      Math.max(Math.abs(dx), Math.abs(dy)) !== 1 ||
      !isTileClosedDoor(stuckDoor.x, stuckDoor.y)
    ) {
      stuckDoor = null;
    } else {
      const dirKey = deltaToDirKey(dx, dy);
      if (dirKey) {
        if (!featureLabel) featureLabel = "Stuck Door";
        featureButtons.push({
          label: "Open Door",
          primary: true,
          act: {
            id: `retry_open_${stuckDoor.x}_${stuckDoor.y}`,
            label: "Open Door",
            icon: "o",
            kind: "keys",
            keys: `o${dirKey}`,
          },
        });
      }
    }
  }

  // 6. Stuck Boulder Breaker (after failing to push a boulder while holding pick-axe, mattock, or wand of striking)
  if (!isTrapped && !hasAdjacentLockedDoor) {
    const boulderTarget = findAdjacentStuckBoulder(
      session.heroX,
      session.heroY,
      session.levelEpoch,
      stuckBoulder,
      (x, y) => session.getCell(x, y),
      meta
    );
    if (boulderTarget) {
      const breaker = findBoulderBreakerSlot(invItems);
      if (breaker) {
        if (!featureLabel) featureLabel = "Stuck Boulder";
        featureButtons.push({
          label: "Break Boulder",
          primary: true,
          act: {
            id: `break_boulder_${boulderTarget.x}_${boulderTarget.y}`,
            label: "Break Boulder",
            icon: breaker.commandKey,
            kind: "keys",
            keys: `${breaker.commandKey}${breaker.slot}${boulderTarget.dirKey}`,
          },
        });
      }
    }
  }

  // 7. Adjacent Disarmable Trap (pre-aimed Untrap skipping the compass picker)
  if (!isTrapped && !hasAdjacentLockedDoor && featureButtons.length === 0) {
    const adjTrap = findAdjacentDisarmableTrap(
      session.heroX,
      session.heroY,
      (x, y) => session.getCell(x, y),
      meta
    );
    if (adjTrap) {
      if (!featureLabel) featureLabel = adjTrap.name;
      featureButtons.push({
        label: "Untrap",
        primary: true,
        act: {
          id: `untrap_${adjTrap.x}_${adjTrap.y}`,
          label: "Untrap",
          icon: "U",
          kind: "extcmd",
          extcmd: "untrap",
          dirKey: adjTrap.dirKey,
        },
      });
    }
  }

  // 4. Unlit Room Lamp Toggle (Light Lamp in dark rooms/Mines; Extinguish Lamp when stepping back into lit rooms)
  const heroCell = session.getCell(session.heroX, session.heroY);
  const heroBgName =
    heroCell && heroCell.bgTile !== WEB_TILE_NONE
      ? (meta?.tiles[heroCell.bgTile]?.name.toLowerCase() || "")
      : "";
  const isDarkGround = heroBgName.includes("dark part of a room") || heroBgName === "corridor";
  const isLitRoom = heroBgName === "floor of a room";
  const lightSource = findLightSourceSlot(invItems);
  if (isDarkGround) {
    lastTileWasDark = true;
    if (lightSource && !lightSource.lit && featureButtons.length === 0 && items.length === 0) {
      if (!featureLabel) featureLabel = "Dark Area";
      featureButtons.push({
        label: "Light Lamp",
        primary: true,
        act: { id: "light_lamp", label: "Light Lamp", icon: "a", kind: "keys", keys: `a${lightSource.slot}` },
      });
    }
  } else if (isLitRoom) {
    if (lastTileWasDark && lightSource && lightSource.lit && !lightSource.isMagic) {
      offerExtinguishPos = { levelEpoch: session.levelEpoch, x: session.heroX, y: session.heroY };
    }
    lastTileWasDark = false;
    if (
      offerExtinguishPos &&
      lightSource &&
      lightSource.lit &&
      !lightSource.isMagic &&
      featureButtons.length === 0 &&
      items.length === 0
    ) {
      if (!featureLabel) featureLabel = "Lit Room";
      featureButtons.push({
        label: "Extinguish Lamp",
        act: { id: "extinguish_lamp", label: "Extinguish Lamp", icon: "a", kind: "keys", keys: `a${lightSource.slot}` },
      });
    }
  }

  // 8a. Dead-End / Floor-Explored Search Burst (after Auto-Explore finds no reachable unseen floor)
  // Always surface even when standing on floor items or another feature so pressing F on loot still offers Go to Stairs Down!
  if (deadEndSearchPos) {
    const knownDown = findReachableSeenFeature(
      session.cells,
      { x: session.heroX, y: session.heroY },
      meta,
      "stairs_down",
      shouldForbidDiagonalSqueeze(meta)
    );
    const knownUp = !knownDown
      ? findReachableSeenFeature(
          session.cells,
          { x: session.heroX, y: session.heroY },
          meta,
          "stairs_up",
          shouldForbidDiagonalSqueeze(meta)
        )
      : null;
    const hasReachableDown = Boolean(
      knownDown &&
        (knownDown.x !== session.heroX || knownDown.y !== session.heroY) &&
        !featureButtons.some((b) => b.act.id === "desc")
    );
    const hasReachableUp = Boolean(
      knownUp &&
        (knownUp.x !== session.heroX || knownUp.y !== session.heroY) &&
        !featureButtons.some((b) => b.act.id === "asc")
    );
    if (!featureLabel) {
      featureLabel = hasReachableDown || hasReachableUp ? "Floor Explored" : "Dead End";
    }
    prioritizeFeatureFirst = true;
    if (hasReachableDown) {
      featureButtons.push({
        label: "Go to Stairs Down",
        primary: true,
        act: { id: "goto_down", label: "Go to Stairs Down", icon: ">", kind: "goto_feature", featureKind: "stairs_down" },
      });
      featureButtons.push({
        label: "Search Walls (5×)",
        act: { id: "search_burst_5", label: "Search Walls (5×)", icon: "s", kind: "search_burst" },
      });
    } else {
      featureButtons.push({
        label: "Search Walls (5×)",
        primary: true,
        act: { id: "search_burst_5", label: "Search Walls (5×)", icon: "s", kind: "search_burst" },
      });
      if (hasReachableUp) {
        featureButtons.push({
          label: "Go to Stairs Up",
          act: { id: "goto_up", label: "Go to Stairs Up", icon: "<", kind: "goto_feature", featureKind: "stairs_up" },
        });
      }
    }
  }

  // 8b. Encumbrance Relief (when Strained / Overtaxed / Overloaded: cap >= 3)
  if ((telem?.cap ?? 0) >= 3 && featureButtons.length === 0) {
    const capLbl = CAPACITY_STATES[telem?.cap ?? 0] || "Encumbered";
    if (!featureLabel) featureLabel = capLbl;
    const bag = findStashBagSlot(invItems);
    if (bag) {
      featureButtons.push({
        label: "Stash in Bag",
        primary: true,
        act: { id: "enc_stash", label: "Stash in Bag", icon: "a", kind: "keys", keys: `a${bag.slot}` },
      });
    }
    featureButtons.push({
      label: "Drop Items",
      primary: !bag,
      act: { id: "enc_drop", label: "Drop Items", icon: "d", kind: "keys", keys: "d" },
    });
  }

  // 8c. Low-HP Emergency "Write Elbereth" shortcut when a hostile monster is nearby
  const [curHpForBar, maxHpForBar] = session.getHP();
  if (
    canOfferQuickElbereth({
      hp: curHpForBar,
      hpMax: maxHpForBar,
      levitating,
      terrainTyp: ttyp,
      hasNearbyHostile: hasNearbyHostile(5),
    })
  ) {
    if (!featureLabel) featureLabel = "Low HP";
    featureButtons.push({
      label: "Write Elbereth",
      primary: featureButtons.length === 0,
      act: { id: "quick_elbereth", label: "Write Elbereth", icon: "E", kind: "write_elbereth" },
    });
  }

  if (levitating && featureButtons.length === 0 && items.length === 0) {
    floorActionsList = [];
    lastFloorSignature = "";
    floorActionIndex = 0;
    floorBarEl.classList.add("hidden");
    return;
  }

  if (items.length === 0 && featureButtons.length === 0) {
    floorActionsList = [];
    lastFloorSignature = "";
    floorActionIndex = 0;
    floorBarEl.classList.add("hidden");
    return;
  }

  floorBarEl.innerHTML = "";

  const itemActions: Array<{ id: string; label: string; act: ContextAction }> = [];
  if (items.length > 0 && !levitating) {
    // 2. Smart Containers & Locked Chests
    if (containerInfo.hasRigidContainer) {
      const containerKey = `${session.levelEpoch}:${session.heroX},${session.heroY}`;
      const isKnownLockedBox =
        containerInfo.hasLockedRigidContainer ||
        (knownLockedContainers.has(containerKey) && !containerInfo.hasUnlockedRigidContainer);
      const untrapSelfAction = {
        id: "floor_untrap",
        label: "Untrap",
        act: {
          id: "floor_untrap",
          label: "Untrap",
          icon: "U",
          kind: "extcmd" as const,
          extcmd: "untrap",
          dirKey: ".",
          ynAuto: { match: /check it for traps/i, key: "y" },
        },
      };
      if (isKnownLockedBox) {
        const unlockTool = findUnlockToolSlot(invItems);
        if (unlockTool) {
          itemActions.push({
            id: "floor_unlock_box",
            label: "Unlock Box",
            act: {
              id: "floor_unlock_box",
              label: "Unlock Box",
              icon: "a",
              kind: "keys",
              keys: `a${unlockTool.slot}.`,
              ynAuto: { match: /unlock it/i, key: "y" },
            },
          });
        }
        itemActions.push({
          id: "floor_force",
          label: "Force Lock",
          act: {
            id: "floor_force",
            label: "Force Lock",
            icon: "F",
            kind: "extcmd",
            extcmd: "force",
            ynAuto: { match: /force its lock\??/i, key: "y" },
          },
        });
        itemActions.push(untrapSelfAction);
      } else {
        itemActions.push(
          { id: "floor_loot", label: "Open / Loot", act: { id: "floor_loot", label: "Open / Loot", icon: "L", kind: "extcmd", extcmd: "loot" } },
          untrapSelfAction
        );
      }
    } else if (containerInfo.hasSoftBag) {
      // Soft sacks and bags cannot be locked or trapped: show Open / Loot only
      itemActions.push({
        id: "floor_loot",
        label: "Open / Loot",
        act: { id: "floor_loot", label: "Open / Loot", icon: "L", kind: "extcmd", extcmd: "loot" },
      });
    }
    const wearingGloves = isHeroWearingGloves(invItems);
    const allBareHandPetrifying = !wearingGloves && items.every((it) => isPetrifyingCorpseName(it.name));
    if (!allBareHandPetrifying) {
      const countLabel = floorListCapped ? `${items.length}+` : String(items.length);
      itemActions.push({
        id: "floor_pick",
        label: items.length > 1 ? `Pick Up (${countLabel})` : "Pick Up",
        act: { id: "floor_pick", label: "Pick Up", icon: ",", kind: "keys", keys: "," },
      });
    }
    const hasEdible = items.some((it) => isEdibleItemName(it.name, activeHeroRaceRole));
    if (hasEdible) {
      itemActions.push({
        id: "floor_eat",
        label: "Eat",
        act: {
          id: "floor_eat",
          label: "Eat",
          icon: "e",
          kind: "keys",
          keys: "e",
          ynAuto: FLOOR_EAT_YN_AUTO,
        },
      });
    }
  }

  const featureActionEntries = featureButtons.map((fb) => ({ id: fb.act.id, label: fb.label, act: fb.act }));
  const nextList = prioritizeFeatureFirst
    ? [...featureActionEntries, ...itemActions]
    : [...itemActions, ...featureActionEntries];

  const sig = `${session.heroX},${session.heroY}:${nextList.map((a) => a.id).join(",")}`;
  if (sig !== lastFloorSignature) {
    lastFloorSignature = sig;
    floorActionIndex = 0;
  } else if (floorActionIndex >= nextList.length) {
    floorActionIndex = 0;
  }
  floorActionsList = nextList;

  // Smart hybrid layout: single compact row for simple tiles (1 item/feature, <= 2 actions);
  // clean 2-row stack (summary row + action row) for piles, containers, or combined tiles.
  const isBusy =
    items.length > 1 ||
    (items.length > 0 && Boolean(featureLabel)) ||
    floorActionsList.length >= 3;
  floorBarEl.classList.toggle("floor-stacked", isBusy);

  const summary = document.createElement("div");
  summary.className = "floor-summary-row";

  if (featureLabel) {
    const lbl = document.createElement("span");
    lbl.className = "floor-feature-title";
    const dispFeat = formatDisplayTerrain(featureLabel);
    lbl.textContent = dispFeat.text;
    if (dispFeat.hoverEn) lbl.title = `English: ${dispFeat.hoverEn}`;
    summary.appendChild(lbl);
  } else if (levitating && items.length > 0) {
    const lbl = document.createElement("span");
    lbl.className = "floor-feature-title";
    lbl.textContent = formatDisplayTerrain("Floating Above").text;
    summary.appendChild(lbl);
  }

  if (items.length > 0) {
    const strip = document.createElement("div");
    strip.className = "floor-items-strip";
    const maxPreview = 2;
    const itemClickEntry = levitating
      ? undefined
      : floorActionsList.find(
          (a) =>
            a.act.id === "floor_loot" ||
            a.act.id === "floor_unlock_box" ||
            a.act.id === "floor_pick"
        ) || floorActionsList[0];
    for (const fi of items.slice(0, maxPreview)) {
      const chip = document.createElement("div");
      chip.className = itemClickEntry ? "floor-chip clickable" : "floor-chip";
      const parsed = parseItemDescription(fi.name);
      const enStack = formatItemStackLabel(parsed);
      const dispFloor = formatDisplayItem(enStack);
      if (itemClickEntry) {
        chip.title = dispFloor.hoverEn
          ? `${tFloorLabel(itemClickEntry.label)} · English: ${fi.name}`
          : tFloorLabel(itemClickEntry.label);
        chip.onclick = () => executeContextAction(itemClickEntry.act);
      } else if (levitating) {
        chip.title = tf("floor.levitating_tip", "Floating above floor — remove Levitation to reach", {
          name: fi.name,
        });
      }
      if (fi.tileId !== WEB_TILE_NONE) {
        chip.appendChild(makeTileSpriteEl(fi.tileId, meta));
      }
      const tileShopPrice =
        items.length === 1
          ? matchCachedShopFloorPrice(
              knownFloorShopPrices.get(`${session.levelEpoch}:${session.heroX},${session.heroY}`),
              parsed
            )
          : null;
      const effectivePrice = parsed.price ?? tileShopPrice;
      const sp = document.createElement("span");
      sp.textContent = dispFloor.text;
      chip.appendChild(sp);
      if (parsed.customLabel) {
        const nm = document.createElement("span");
        nm.className = "pill pill-named";
        nm.textContent = formatDisplayCustomLabel(parsed.name, parsed.customLabel);
        chip.appendChild(nm);
      }
      if (isPetrifyingCorpseName(fi.name)) {
        const warn = document.createElement("span");
        warn.className = "pill pill-cursed";
        const gloved = isHeroWearingGloves(invItems);
        warn.textContent = gloved
          ? t("item.petrifies", "Petrifies!")
          : t("item.petrifies_gloves", "Petrifies · Need Gloves");
        chip.appendChild(warn);
      }
      if (parsed.unpaid || effectivePrice !== null) {
        const pb = document.createElement("span");
        pb.className = "pill pill-shop";
        const unpaidLbl = t("item.unpaid", "Unpaid");
        pb.textContent = parsed.unpaid
          ? effectivePrice !== null
            ? `${unpaidLbl} · ${effectivePrice} Au`
            : unpaidLbl
          : `${effectivePrice} Au`;
        chip.appendChild(pb);
        if (effectivePrice !== null) {
          const unitPrice = Math.round(effectivePrice / Math.max(1, parsed.qty));
          const ch = session.getStatusNum(BL_FIELD.CH, 0) || null;
          const hint = deducePriceCandidates(parsed.name, unitPrice, { charisma: ch });
          if (hint) {
            const dispHint = formatDisplayPriceId(hint);
            const ph = document.createElement("span");
            ph.className = "pill pill-priceid";
            ph.textContent = dispHint.summary;
            ph.title = dispHint.tooltip;
            chip.appendChild(ph);
          }
        }
      }
      if ((fi.flags & WEB_OBJ.BKNOWN) !== 0) {
        const b = document.createElement("span");
        if ((fi.flags & WEB_OBJ.BLESSED) !== 0) {
          b.className = "pill pill-blessed";
          b.textContent = t("item.blessed", "Blessed");
          chip.appendChild(b);
        } else if ((fi.flags & WEB_OBJ.CURSED) !== 0) {
          b.className = "pill pill-cursed";
          b.textContent = t("item.cursed", "Cursed");
          chip.appendChild(b);
        }
      }
      strip.appendChild(chip);
    }
    if (items.length > maxPreview) {
      const more = document.createElement("span");
      more.className = itemClickEntry ? "floor-more-pill clickable" : "floor-more-pill";
      const extraCnt = items.length - maxPreview;
      more.textContent = floorListCapped
        ? tf("floor.more_capped", "{count}+ more", { count: extraCnt })
        : tf("floor.more", "+{count} more", { count: extraCnt });
      if (itemClickEntry) {
        more.title = tFloorLabel(itemClickEntry.label);
        more.onclick = () => executeContextAction(itemClickEntry.act);
      }
      strip.appendChild(more);
    }
    summary.appendChild(strip);
  }

  if (summary.childElementCount > 0) {
    floorBarEl.appendChild(summary);
  }

  const actions = document.createElement("div");
  actions.className = "floor-actions";

  floorActionsList.forEach((entry, idx) => {
    const btn = document.createElement("button");
    const isSelected = idx === floorActionIndex;
    if (isSelected) btn.className = "primary-btn kbd-focus";
    btn.textContent = tFloorLabel(entry.label);
    if (isLocalized()) btn.title = enHintTitle(entry.label);
    btn.onclick = () => {
      const bareHandedPetrify =
        (entry.act.id === "floor_pick" || entry.act.id === "floor_eat") &&
        items.some((fi) => isPetrifyingCorpseName(fi.name)) &&
        !isHeroWearingGloves(invItems);
      if (bareHandedPetrify) {
        showMisclickConfirmModal(
          {
            title: "Touch Petrifying Corpse Bare-Handed?",
            body: "Handling or eating a cockatrice corpse without gloves causes instant petrification.",
            confirmLabel: "Proceed Anyway",
          },
          () => executeContextAction(entry.act)
        );
        return;
      }
      executeContextAction(entry.act);
    };
    actions.appendChild(btn);
  });

  if (floorActionsList.length > 0) {
    floorBarEl.appendChild(actions);
  }
  floorBarEl.classList.remove("hidden");
  positionFloorBar();
}

function renderHud(): void {
  const recent = session.messages.filter((l) => !isEngineNoiseMessage(l)).slice(-24);
  msgLogEl.innerHTML = "";
  recent.forEach((line, idx) => {
    const div = document.createElement("div");
    const cat = classifyLogCategory(line);
    div.className = `msg-line cat-${cat}${idx === recent.length - 1 ? " latest" : ""}`;
    const enFormatted = formatLogLine(line, controlMode === "modern");
    const localized = formatDisplayMessage(enFormatted);
    div.textContent = localized;
    if (isLocalized() && localized !== enFormatted) {
      div.title = enHintTitle(enFormatted);
    }
    msgLogEl.appendChild(div);
  });
  msgLogEl.scrollTop = msgLogEl.scrollHeight;

  const rawHeroTitle = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
  heroTitleEl.textContent = formatDisplayHeroTitle(rawHeroTitle);
  if (isLocalized() && heroTitleEl.textContent !== rawHeroTitle) {
    heroTitleEl.title = enHintTitle(rawHeroTitle);
  }
  const dlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
  const dlvlDisp = formatDisplayLevel(dlvl);
  dlvlBadgeEl.textContent = dlvlDisp;
  if (isLocalized() && dlvlDisp !== dlvl) dlvlBadgeEl.title = enHintTitle(dlvl);
  if (mobileDlvlBadgeEl) {
    mobileDlvlBadgeEl.textContent = dlvlDisp;
    if (isLocalized() && dlvlDisp !== dlvl) mobileDlvlBadgeEl.title = enHintTitle(dlvl);
  }

  const [rawHp, hpMax] = session.getHP();
  const pendingPromptTitle =
    session.currentReq?.reqType === WEB_REQ.YN ? session.currentReq.str0 : null;
  const [hp] = resolveEffectiveHudHP(rawHp, hpMax, session.messages, pendingPromptTitle, session.exitBanner);
  hpTextEl.textContent = `${hp}/${hpMax}`;
  hpFillEl.style.width = `${Math.max(0, Math.min(100, (hp / Math.max(1, hpMax)) * 100))}%`;
  const isCriticalHp = session.running && hpMax > 0 && hp > 0 && hp / hpMax <= 0.3;
  lowHpVignetteEl.classList.toggle("hidden", !isCriticalHp);

  const [pw, pwMax] = session.getPw();
  pwTextEl.textContent = `${pw}/${pwMax}`;
  pwFillEl.style.width = `${Math.max(0, Math.min(100, (pw / Math.max(1, pwMax)) * 100))}%`;

  const telem = session.heroTelem;
  acValEl.textContent = telem ? String(telem.ac) : session.getStatusStr(BL_FIELD.AC, "6");
  goldValEl.textContent = telem ? String(telem.gold) : session.getStatusStr(BL_FIELD.GOLD, "0");
  timeValEl.textContent = telem ? String(telem.moves) : session.getStatusStr(BL_FIELD.TIME, "1");

  // Native Food Meter (unified with HP / Pw .bar-group) & Encumbrance Pill
  if (telem) {
    const uhsLabel = HUNGER_STATES[telem.uhs] ?? "Normal";
    const baseHunger = uhsLabel === "Not Hungry" ? "Fed" : uhsLabel;
    hungerLabelEl.textContent = t(`hunger.${baseHunger}`, baseHunger);
    const hungerPct = Math.max(0, Math.min(100, (telem.uhunger / 1000) * 100));
    hungerFillEl.style.width = `${hungerPct}%`;
    const foodState = telem.uhs >= 4 ? "danger" : telem.uhs >= 2 ? "warn" : "";
    hungerFillEl.className = `bar-fill food${foodState ? ` ${foodState}` : ""}`;
    if (hungerTitleEl) {
      hungerTitleEl.className = `bar-label food${foodState ? ` ${foodState}` : ""}`;
    }
    hungerPillEl.className = "bar-group";

    const invItems = parseInventoryItems(session.inventory);
    const safeBeltFood = selectQuickBeltItems(invItems, activeHeroRaceRole).find((b) => b.id === "qb_eat");
    const hasFood = Boolean(safeBeltFood) || invItems.some((it) => it.category === "Food");
    btnQuickEatEl.classList.toggle("hidden", !(telem.uhs >= 2 && hasFood));

    if (telem.cap > 0) {
      const capEn = CAPACITY_STATES[telem.cap] ?? "Burdened";
      capPillEl.textContent = t(`cap.${capEn}`, capEn);
      capPillEl.className = telem.cap >= 3 ? "status-vital-pill danger" : "status-vital-pill warn";
    } else {
      capPillEl.classList.add("hidden");
    }
  }

  condPillsEl.innerHTML = "";
  const isBlind = (session.condMask & 0x00000002) !== 0;
  for (const [bit, label] of BL_COND_NAMES) {
    if ((session.condMask & bit) !== 0) {
      const span = document.createElement("span");
      span.className = "cond-pill";
      span.textContent = t(`cond.${label}`, label);
      if (isLocalized()) span.title = enHintTitle(label);
      condPillsEl.appendChild(span);
    }
  }
  espVignetteEl.classList.toggle("hidden", !(session.running && isBlind));
  if (session.running && isBlind) {
    const visibleHostiles = buildVisibleHostileChips(
      session.monsters.values(),
      session.cells,
      session.heroX,
      session.heroY,
      1
    );
    if (visibleHostiles.length > 0) {
      const espPill = document.createElement("span");
      espPill.className = "cond-pill";
      espPill.style.borderColor = "rgba(88, 208, 240, 0.7)";
      espPill.style.color = "#a6ecff";
      espPill.textContent = t("cond.ESP", "ESP");
      if (isLocalized()) espPill.title = enHintTitle("ESP Telepathy");
      condPillsEl.appendChild(espPill);
    }
  }

  renderThreatStrip();
  renderFloorContextBar();
  renderInventoryDrawer();
  if (!heroSheetEl.classList.contains("hidden")) {
    renderHeroSheet();
  }
  syncDungeonAtlasState(dlvl);
  coopClient.pushState();
}

function syncDungeonAtlasState(dlvl: string): void {
  if (!session.running || !dlvl.trim() || !session.status.has(BL_FIELD.LEVELDESC)) return;
  if (dungeonAtlas.hero !== activeHeroName) {
    dungeonAtlas = loadAtlasFromStorage(activeHeroName);
  }
  const turn = session.heroTelem?.moves ?? session.getStatusNum(BL_FIELD.TIME, 1);
  const meta = renderer.getAtlasMeta();
  const hasShop = hasNearbyShopkeeper(session.heroX, session.heroY, session.monsters.values(), 40);
  const features = scanLevelFeaturesFromCells(session.cells, meta, hasShop);
  updateAtlasLevelFeatures(dungeonAtlas, dlvl, features, turn);

  const floorNames = session.floorItems.map((fi) => formatItemStackLabel(parseItemDescription(fi.name)));
  recordFloorStash(dungeonAtlas, dlvl, session.heroX, session.heroY, floorNames, turn);

  const sig = `${activeHeroName}|${dlvl}|${features.join(",")}|${session.heroX},${session.heroY}:${floorNames.join(";")}`;
  if (sig !== lastAtlasSaveSig) {
    lastAtlasSaveSig = sig;
    saveAtlasToStorage(dungeonAtlas);
  }
}

let cachedAtlasMetaRef: unknown = null;
let cachedAtlasTileNames: string[] | undefined;
function getAtlasTileNames(): ReadonlyArray<string> | undefined {
  const meta = renderer.getAtlasMeta();
  if (!meta) return undefined;
  if (meta !== cachedAtlasMetaRef) {
    cachedAtlasMetaRef = meta;
    cachedAtlasTileNames = meta.tiles.map((t) => t.name || "");
  }
  return cachedAtlasTileNames;
}

function renderThreatStrip(): void {
  if (!session.running || replayPlaybackActive) {
    threatStripEl.classList.add("hidden");
    threatStripEl.innerHTML = "";
    return;
  }
  const meta = renderer.getAtlasMeta();
  const maxChips = window.innerWidth < 768 ? 2 : window.innerHeight < 780 ? 3 : 4;
  const chips = buildVisibleHostileChips(
    session.monsters.values(),
    session.cells,
    session.heroX,
    session.heroY,
    maxChips,
    getAtlasTileNames()
  );
  if (chips.length === 0) {
    threatStripEl.classList.add("hidden");
    threatStripEl.innerHTML = "";
    return;
  }
  threatStripEl.innerHTML = "";
  for (const ch of chips) {
    const btn = document.createElement("button");
    btn.className = `threat-chip sev-${ch.severity}`;
    const dispMon = formatDisplayMonster(ch.name);
    btn.title = directionPromptActive
      ? tf("threat.aim_tip", "Aim toward {en}", { name: dispMon.text, en: ch.name })
      : tf("threat.click_tip", "{en} ({dist} tiles away) — Click to act or inspect", {
          name: dispMon.text,
          dist: ch.dist,
          en: ch.name,
        });
    if (ch.tileId !== WEB_TILE_NONE) {
      btn.appendChild(makeTileSpriteEl(ch.tileId, meta));
    }
    const body = document.createElement("div");
    body.className = "threat-chip-body";
    const top = document.createElement("div");
    top.className = "threat-chip-top";
    const nm = document.createElement("span");
    nm.className = "threat-chip-name";
    nm.textContent = dispMon.text;
    const dist = document.createElement("span");
    dist.className = "threat-chip-dist";
    dist.textContent = ch.dist === 1 ? t("threat.adj", "ADJ") : tf("threat.dist", "{dist}t", { dist: ch.dist });
    top.append(nm, dist);
    body.appendChild(top);
    if (ch.tag) {
      const tag = document.createElement("span");
      tag.className = "threat-chip-tag";
      tag.textContent = tDangerTag(ch.tag);
      body.appendChild(tag);
    }
    if (ch.hpMax > 0) {
      const tr = document.createElement("div");
      tr.className = "threat-hp-track";
      const fl = document.createElement("div");
      fl.className = "threat-hp-fill";
      fl.style.width = `${Math.max(4, Math.min(100, Math.round((ch.hp / ch.hpMax) * 100)))}%`;
      tr.appendChild(fl);
      body.appendChild(tr);
    }
    btn.appendChild(body);
    btn.onclick = () => {
      btn.blur();
      handleSmartTileClick(ch.x, ch.y);
    };
    threatStripEl.appendChild(btn);
  }
  threatStripEl.classList.remove("hidden");
}

function renderHeroSheet(): void {
  const items = parseInventoryItems(session.inventory);
  const slots = buildHeroEquipmentSlots(items);
  const intrinsics = inferObservedIntrinsics(items, session.condMask, session.messages);
  const meta = renderer.getAtlasMeta();

  heroSheetEl.innerHTML = "";
  const hdr = document.createElement("div");
  hdr.className = "hero-sheet-hdr";
  const titleSpan = document.createElement("span");
  titleSpan.textContent = t("sheet.title", "Equipped Gear & Intrinsics");
  const hdrBtns = document.createElement("div");
  hdrBtns.className = "hero-sheet-hdr-btns";
  const fullAttrBtn = document.createElement("button");
  fullAttrBtn.className = "mini-hud-btn";
  fullAttrBtn.textContent = t("sheet.full_attr", "Full Attributes");
  fullAttrBtn.onclick = () => {
    heroSheetEl.classList.add("hidden");
    btnHeroSheetEl.classList.remove("active");
    session.sendKey("\x18");
  };
  const closeBtn = document.createElement("button");
  closeBtn.className = "mini-hud-btn";
  closeBtn.textContent = "×";
  closeBtn.onclick = () => {
    heroSheetEl.classList.add("hidden");
    btnHeroSheetEl.classList.remove("active");
    renderFloorContextBar();
  };
  hdrBtns.append(fullAttrBtn, closeBtn);
  hdr.append(titleSpan, hdrBtns);
  heroSheetEl.appendChild(hdr);

  const grid = document.createElement("div");
  grid.className = "hero-gear-grid";
  for (const s of slots) {
    const card = document.createElement("button");
    card.className = s.item ? "hero-gear-slot" : "hero-gear-slot empty";
    if (s.item) {
      card.appendChild(makeTileSpriteEl(s.item.tileId, meta));
      card.title = tf("sheet.slot_tip", "{name} — Click to open Bag", {
        name: formatDisplayItem(s.item.parsed.name).text,
      });
      card.onclick = () => {
        heroSheetEl.classList.add("hidden");
        btnHeroSheetEl.classList.remove("active");
        openCenteredInventory();
      };
    }
    const body = document.createElement("div");
    body.className = "hero-gear-body";
    const lbl = document.createElement("div");
    lbl.className = "hero-gear-lbl";
    lbl.textContent = tGearSlot(s.label);
    const nm = document.createElement("div");
    nm.className = "hero-gear-name";
    if (s.item) {
      const compactEn = compactGearDisplayName(s.item.parsed.name, s.item.parsed.enchant);
      const dispGear = formatDisplayItem(compactEn);
      nm.textContent = dispGear.text;
      if (dispGear.hoverEn) {
        card.title = tf("sheet.slot_tip_en", "{en} — Click to open Bag", { en: s.item.parsed.name });
      }
    } else {
      nm.textContent = t("sheet.empty", "Empty");
    }
    body.append(lbl, nm);
    if (s.item && (s.item.parsed.buc === "blessed" || s.item.parsed.buc === "cursed")) {
      const metaRow = document.createElement("div");
      metaRow.className = "hero-gear-meta";
      const pill = document.createElement("span");
      pill.className = s.item.parsed.buc === "blessed" ? "pill pill-blessed" : "pill pill-cursed";
      pill.textContent =
        s.item.parsed.buc === "blessed" ? t("item.blessed", "Blessed") : t("item.cursed", "Cursed");
      metaRow.appendChild(pill);
      body.appendChild(metaRow);
    }
    card.appendChild(body);
    grid.appendChild(card);
  }
  heroSheetEl.appendChild(grid);

  const intrWrap = document.createElement("div");
  intrWrap.className = "hero-intrinsics-wrap";
  if (intrinsics.length === 0) {
    const none = document.createElement("span");
    none.className = "modal-subtitle";
    none.style.margin = "0";
    none.textContent = t("sheet.no_intrinsics", "No resistances or special intrinsics observed yet.");
    intrWrap.appendChild(none);
  } else {
    for (const intr of intrinsics) {
      const pill = document.createElement("span");
      pill.className = `pill pill-intr-${intr.tier}`;
      pill.textContent = tIntrinsicLabel(intr.label);
      pill.title = tf("sheet.intrinsic_tip", "Source: {source}", {
        en: intr.label,
        source: formatDisplayIntrinsicSource(intr.source),
      });
      intrWrap.appendChild(pill);
    }
  }
  heroSheetEl.appendChild(intrWrap);
}

function toggleHeroSheet(): void {
  const opening = heroSheetEl.classList.contains("hidden");
  heroSheetEl.classList.toggle("hidden", !opening);
  btnHeroSheetEl.classList.toggle("active", opening);
  if (opening) renderHeroSheet();
  renderFloorContextBar();
}

function showDungeonAtlasModal(): void {
  hideContextBubble();
  closeActionsDeck();
  heroSheetEl.classList.add("hidden");
  btnHeroSheetEl.classList.remove("active");

  const curDlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
  syncDungeonAtlasState(curDlvl);

  const renderBody = (el: HTMLElement) => {
    el.innerHTML = "";
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("atlas.title", "Dungeon Atlas & Stash Ledger");
    el.appendChild(h);

    const tabs = document.createElement("div");
    tabs.className = "atlas-tabs";
    const mkTab = (id: "branches" | "stash", label: string) => {
      const b = document.createElement("button");
      b.textContent = label;
      if (atlasActiveTab === id) b.classList.add("active");
      b.onclick = () => {
        atlasActiveTab = id;
        renderBody(el);
      };
      return b;
    };
    const totalStashItems = searchStashLedger(dungeonAtlas, "", curDlvl).length;
    tabs.append(
      mkTab("branches", `${t("atlas.branches", "Branches")} (${Object.keys(dungeonAtlas.levels).length})`),
      mkTab("stash", `${t("atlas.stash", "Stash Search")} (${totalStashItems})`)
    );
    el.appendChild(tabs);

    if (atlasActiveTab === "branches") {
      const branchOrder: AtlasBranchName[] = [
        "Main Dungeon",
        "Gnomish Mines",
        "Sokoban",
        "Quest",
        "Castle & Fort",
        "Gehennom",
        "Endgame Planes",
      ];
      const byBranch = new Map<AtlasBranchName, typeof dungeonAtlas.levels[string][]>();
      for (const rec of Object.values(dungeonAtlas.levels)) {
        const list = byBranch.get(rec.branch) || [];
        list.push(rec);
        byBranch.set(rec.branch, list);
      }
      const scrollBox = document.createElement("div");
      scrollBox.className = "menu-list";
      for (const br of branchOrder) {
        const list = byBranch.get(br);
        if (!list || list.length === 0) continue;
        list.sort((a, b) => a.depthOrder - b.depthOrder || a.dlvl.localeCompare(b.dlvl));
        const card = document.createElement("div");
        card.className = "atlas-branch-card";
        const bh = document.createElement("div");
        bh.className = "atlas-branch-hdr";
        bh.textContent = tBranchName(br);
        card.appendChild(bh);

        for (const lv of list) {
          const isCur = lv.dlvl === curDlvl;
          const row = document.createElement("div");
          row.className = isCur ? "atlas-level-row current" : "atlas-level-row";
          const dTag = document.createElement("span");
          dTag.className = "atlas-dlvl-tag";
          const lvLabel = formatDisplayLevel(lv.dlvl);
          dTag.textContent = isCur ? `${lvLabel} ●` : lvLabel;
          row.appendChild(dTag);

          for (const feat of lv.features) {
            const p = document.createElement("span");
            p.className =
              feat === "Altar"
                ? "pill pill-blessed"
                : feat === "Shop"
                ? "pill pill-shop"
                : "pill pill-uncursed";
            p.textContent = tAtlasFeature(feat);
            row.appendChild(p);
          }

          const stashCount = Object.values(lv.stashes).reduce((acc, s) => acc + s.items.length, 0);
          if (stashCount > 0) {
            const sp = document.createElement("span");
            sp.className = "pill pill-named";
            sp.textContent = tf("atlas.stashed_count", "{count} stashed", { count: stashCount });
            sp.style.cursor = "pointer";
            sp.onclick = () => {
              atlasActiveTab = "stash";
              renderBody(el);
            };
            row.appendChild(sp);
          }

          if (isCur) {
            const quickGo = (label: string, featureKind: "stairs_down" | "stairs_up" | "magic_portal") => {
              const gb = document.createElement("button");
              gb.className = "mini-hud-btn";
              gb.style.marginLeft = "4px";
              gb.textContent = label;
              gb.onclick = () => {
                hideModal();
                executeContextAction({
                  id: `atlas_${featureKind}`,
                  label,
                  icon: featureKind === "stairs_down" ? ">" : featureKind === "stairs_up" ? "<" : "^",
                  kind: "goto_feature",
                  featureKind,
                });
              };
              row.appendChild(gb);
            };
            if (lv.features.includes("Stairs Down")) quickGo(t("atlas.go_down", "Go Down"), "stairs_down");
            if (lv.features.includes("Stairs Up")) quickGo(t("atlas.go_up", "Go Up"), "stairs_up");
            if (lv.features.includes("Magic Portal")) quickGo(t("atlas.go_portal", "Go to Portal"), "magic_portal");
          }

          card.appendChild(row);
        }
        scrollBox.appendChild(card);
      }
      if (scrollBox.childElementCount === 0) {
        const empty = document.createElement("p");
        empty.className = "modal-subtitle";
        empty.textContent = t("atlas.empty", "Explore dungeon rooms to populate your branch atlas automatically.");
        scrollBox.appendChild(empty);
      }
      el.appendChild(scrollBox);
    } else {
      const searchInp = document.createElement("input");
      searchInp.className = "modal-input";
      searchInp.type = "text";
      searchInp.placeholder = t(
        "atlas.search_placeholder",
        "Search floor piles & opened containers (e.g. wand, candle, ring)..."
      );
      el.appendChild(searchInp);

      const listEl = document.createElement("div");
      listEl.className = "menu-list";
      el.appendChild(listEl);

      const renderHits = (q: string) => {
        listEl.innerHTML = "";
        const hits = searchStashLedger(
          dungeonAtlas,
          q,
          curDlvl,
          isLocalized()
            ? (item, spotTitle, dlvl) =>
                `${formatDisplayItem(item).text} ${formatDisplayStashSpot(spotTitle)} ${formatDisplayLevel(dlvl)}`
            : undefined
        ).slice(0, 60);
        if (hits.length === 0) {
          const empty = document.createElement("p");
          empty.className = "modal-subtitle";
          empty.textContent = q
            ? tf("atlas.stash_no_match", 'No stashed items matching "{query}".', { query: q })
            : t(
                "atlas.stash_empty",
                "Step onto floor loot or open chests/bags to build your cross-floor Stash Ledger."
              );
          listEl.appendChild(empty);
          return;
        }
        for (const hit of hits) {
          const row = document.createElement("div");
          row.className = "atlas-stash-row";
          const main = document.createElement("div");
          main.className = "atlas-stash-main";
          const itEl = document.createElement("div");
          itEl.className = "atlas-stash-item";
          const dispHit = formatDisplayItem(hit.item);
          itEl.textContent = dispHit.text;
          if (dispHit.hoverEn) itEl.title = `English: ${dispHit.hoverEn}`;
          const metaEl = document.createElement("div");
          metaEl.className = "atlas-stash-meta";
          metaEl.textContent = `${formatDisplayLevel(hit.dlvl)} (${tBranchName(hit.branch)}) · ${formatDisplayStashSpot(hit.spotTitle)}`;
          main.append(itEl, metaEl);
          row.appendChild(main);

          if (hit.isCurrentLevel && typeof hit.x === "number" && typeof hit.y === "number") {
            const walkBtn = document.createElement("button");
            walkBtn.className = "mini-hud-btn";
            walkBtn.textContent = t("atlas.walk_there", "Walk There");
            walkBtn.onclick = () => {
              hideModal();
              executeContextAction({
                id: "atlas_walk_stash",
                label: "Walk to Stash",
                icon: ">",
                kind: "walk",
                targetX: hit.x,
                targetY: hit.y,
              });
            };
            row.appendChild(walkBtn);
          }
          listEl.appendChild(row);
        }
      };

      searchInp.oninput = () => renderHits(searchInp.value);
      renderHits("");
      window.setTimeout(() => searchInp.focus(), 10);
    }

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const nhOverBtn = document.createElement("button");
    nhOverBtn.textContent = t("atlas.nh_overview", "NetHack Overview (Ctrl+O)");
    nhOverBtn.onclick = () => {
      hideModal();
      session.sendKey("\x0f");
    };
    const doneBtn = document.createElement("button");
    doneBtn.className = "active";
    doneBtn.textContent = t("modal.close", "Close");
    doneBtn.onclick = () => hideModal();
    actions.append(nhOverBtn, doneBtn);
    el.appendChild(actions);

    modalBackdropEl.onclick = (ev) => {
      if (ev.target === modalBackdropEl) hideModal();
    };
  };

  showModal(renderBody);
}

function renderMinimap(): void {
  const cw = minimapCanvas.width;
  const ch = minimapCanvas.height;
  minimapCtx.fillStyle = "#06080c";
  minimapCtx.fillRect(0, 0, cw, ch);

  const sx = cw / MAP_COLS;
  const sy = ch / MAP_ROWS;

  for (const cell of session.cells) {
    if (!cell.seen) continue;
    let color = "#2e3a52";
    if ((cell.mgFlags & MG_FLAGS.HERO) !== 0) color = "#ffdf6b";
    else if ((cell.mgFlags & MG_FLAGS.PET) !== 0) color = "#4cd964";
    else if (cell.fgTile < 789) color = "#e83b52";
    else if (cell.fgTile >= 789 && cell.fgTile < 1272) color = "#ffbe55";
    else if (cell.ttyChar === 60 || cell.ttyChar === 62) color = "#2ce8f5";
    else if (cell.ttyChar === 46 || cell.ttyChar === 35) color = "#4b5875";
    minimapCtx.fillStyle = color;
    minimapCtx.fillRect(Math.floor(cell.x * sx), Math.floor(cell.y * sy), Math.ceil(sx), Math.ceil(sy));
  }

  // Always draw Hero marker from authoritative coordinates (stays visible when invisible/blind!)
  if (session.running) {
    minimapCtx.fillStyle = "#ffdf6b";
    minimapCtx.fillRect(
      Math.floor(session.heroX * sx),
      Math.floor(session.heroY * sy),
      Math.max(2, Math.ceil(sx)),
      Math.max(2, Math.ceil(sy))
    );
  }
}

function showModal(contentFn: (el: HTMLElement) => void, frameless = false): void {
  modalCardEl.innerHTML = "";
  modalBackdropEl.classList.toggle("cinematic", frameless);
  modalCardEl.classList.toggle("frameless", frameless);
  modalBackdropEl.onclick = null;
  contentFn(modalCardEl);
  modalBackdropEl.classList.remove("hidden");
  initDialogKeyboardFocus(modalCardEl);
}

function hideModal(): void {
  modalBackdropEl.classList.add("hidden");
  modalBackdropEl.classList.remove("cinematic");
  modalCardEl.classList.remove("frameless");
  modalBackdropEl.onclick = null;
  modalCardEl.innerHTML = "";
}

function renderNativeInfoSheet(
  el: HTMLElement,
  h: HTMLElement,
  rawLines: ReadonlyArray<string>
): boolean {
  if (isAttributesWindow(rawLines)) {
    const attrData = parseAttributesWindow(rawLines);
    h.textContent = t("info.attributes", "Hero Attributes");
    const sheet = document.createElement("div");
    sheet.className = "stat-sheet";
    for (const sec of attrData.sections) {
      const card = document.createElement("div");
      card.className = "stat-sheet-card";
      const st = document.createElement("div");
      st.className = "stat-sheet-hdr";
      st.textContent = formatDisplayAttrSectionTitle(sec.title);
      card.appendChild(st);
      const grid = document.createElement("div");
      grid.className = "stat-trait-list";
      for (const item of sec.items) {
        const row = document.createElement("div");
        row.className = "stat-trait-row";
        row.textContent = formatDisplayAttributeLine(item);
        if (isLocalized()) row.title = enHintTitle(item);
        grid.appendChild(row);
      }
      card.appendChild(grid);
      sheet.appendChild(card);
    }
    el.appendChild(sheet);
    return true;
  }
  if (isConductsWindow(rawLines)) {
    const conducts = parseConductsWindow(rawLines);
    h.textContent = t("info.conducts", "Voluntary Conducts");
    const list = document.createElement("div");
    list.className = "stat-trait-list";
    for (const c of conducts) {
      if (/^[A-Za-z][A-Za-z\s]{2,32}:$/.test(c)) {
        const subHdr = document.createElement("div");
        subHdr.className = "morgue-section-hdr";
        const rawHdr = c.replace(/:$/, "");
        subHdr.textContent = formatDisplayConductLine(rawHdr);
        list.appendChild(subHdr);
        continue;
      }
      const row = document.createElement("div");
      row.className = "conduct-row";
      const badge = document.createElement("span");
      const isActiveConduct = /\b(never|not|kept|strict|illiterate|vegetarian|vegan|foodless|atheist|pacifist)\b/i.test(c);
      badge.className = isActiveConduct ? "pill pill-blessed" : "pill pill-uncursed";
      badge.textContent = isActiveConduct
        ? t("info.conduct_active", "Active")
        : t("info.conduct_note", "Note");
      const txt = document.createElement("span");
      txt.textContent = formatDisplayConductLine(c);
      if (isLocalized() && txt.textContent !== c) txt.title = enHintTitle(c);
      row.append(badge, txt);
      list.appendChild(row);
    }
    el.appendChild(list);
    return true;
  }
  if (isDungeonOverviewWindow(rawLines)) {
    const branches = parseDungeonOverviewWindow(rawLines);
    h.textContent = t("info.overview", "Dungeon Overview");
    const tree = document.createElement("div");
    tree.className = "stat-sheet";
    for (const br of branches) {
      const card = document.createElement("div");
      card.className = "stat-sheet-card";
      const st = document.createElement("div");
      st.className = "stat-sheet-hdr";
      st.textContent = formatDisplayOverviewBranch(br.branch);
      card.appendChild(st);
      for (const lv of br.levels) {
        const row = document.createElement("div");
        row.className = "overview-level-row";
        const lvTag = document.createElement("strong");
        lvTag.textContent = formatDisplayOverviewLevel(lv.label);
        row.appendChild(lvTag);
        if (lv.notes.length > 0) {
          const notes = document.createElement("div");
          notes.className = "overview-notes";
          for (const n of lv.notes) {
            const chip = document.createElement("span");
            chip.className = /altar|temple/i.test(n)
              ? "pill pill-blessed"
              : /shop|store|emporium/i.test(n)
              ? "pill pill-shop"
              : /fountain|sink|throne/i.test(n)
              ? "pill pill-enchant"
              : "pill pill-uncursed";
            chip.textContent = formatDisplayOverviewNote(n);
            if (isLocalized() && chip.textContent !== n) chip.title = enHintTitle(n);
            notes.appendChild(chip);
          }
          row.appendChild(notes);
        }
        card.appendChild(row);
      }
      tree.appendChild(card);
    }
    el.appendChild(tree);
    return true;
  }
  if (rawLines.some((l) => /^\s*(?:Vanquished creatures:|\d+\s+creatures?\s+vanquished\.?)\s*$/i.test(l))) {
    const vanq = parseVanquishedWindow(rawLines);
    h.textContent = tf("info.vanquished_count", "Vanquished Creatures ({count})", { count: vanq.total });
    if (vanq.entries.length === 0) {
      const p = document.createElement("p");
      p.className = "modal-subtitle";
      p.textContent = t("info.vanquished_empty", "No creatures have been vanquished.");
      el.appendChild(p);
    } else {
      const vBox = document.createElement("div");
      vBox.className = "morgue-inv-grid";
      for (const v of vanq.entries) {
        const row = document.createElement("div");
        row.className = "morgue-vanq-row";
        const nm = document.createElement("span");
        const dispV = formatDisplayMonster(v.name);
        nm.textContent = dispV.text;
        if (dispV.hoverEn) nm.title = `English: ${dispV.hoverEn}`;
        if (shouldShowVanquishedCountBadge(v)) {
          const cnt = document.createElement("span");
          cnt.className = "pill pill-enchant";
          cnt.textContent = `×${v.count}`;
          row.append(nm, cnt);
        } else {
          row.appendChild(nm);
        }
        vBox.appendChild(row);
      }
      el.appendChild(vBox);
    }
    return true;
  }
  return false;
}

function renderPromptModal(req: InputRequest): void {
  if (req.reqType === WEB_REQ.YN) {
    const defChar = req.arg0 ? String.fromCharCode(req.arg0) : "n";
    const metaYn = parseYnPromptMeta(req.str0 || "Confirm", req.str1 || "");
    const atlas = renderer.getAtlasMeta();

    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = formatDisplayPrompt(metaYn.title);
      if (isLocalized() && h.textContent !== metaYn.title) h.title = enHintTitle(metaYn.title);
      el.appendChild(h);

      if (metaYn.kind === "item") {
        const allItems = parseInventoryItems(session.inventory);
        const shown = metaYn.allowedSlots
          ? allItems.filter((it) => metaYn.allowedSlots!.has(it.slot))
          : allItems;
        const candidates = shown.length > 0 ? shown : allItems;

        const promptTitle = metaYn.title;
      const isBoHPrompt = /\bbag of holding\b/i.test(promptTitle);
      const isCursedBoHPrompt = /\bcursed\b/i.test(promptTitle) && isBoHPrompt;
      const isPutInPrompt = /\bput\b.*\bin\b/i.test(promptTitle);
      const isTakeOutPrompt = /\btake\b.*\bout\b/i.test(promptTitle);
      if (isCursedBoHPrompt || (isTakeOutPrompt && /\bcursed\b.*\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
        const banner = document.createElement("div");
        banner.className = "modal-safety-banner";
        banner.textContent = t(
          "safety.cursed_boh",
          "Cursed Bag of Holding warning: taking items out can permanently vanish them. Uncurse with Holy Water or Remove Curse first."
        );
        el.appendChild(banner);
      } else if (isPutInPrompt && (isBoHPrompt || /\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
        const banner = document.createElement("div");
        banner.className = "modal-safety-banner warn";
        banner.textContent = t(
          "safety.boh_put",
          "Bag of Holding safety: never put a Wand of Cancellation, Bag of Tricks, or another Bag of Holding inside."
        );
        el.appendChild(banner);
      }

      const list = document.createElement("div");
        list.className = "menu-list";
        if (candidates.length === 0) {
          const empty = document.createElement("div");
          empty.className = "modal-subtitle";
          empty.textContent = t("prompt.no_matching_items", "No matching items in your pack.");
          list.appendChild(empty);
        } else {
          const candDupSlots = findDuplicateItemSlots(
            candidates.map((c) => ({ slot: c.slot, name: c.parsed.name, customLabel: c.parsed.customLabel }))
          );
          for (const item of candidates) {
            const btn = document.createElement("button");
            btn.className = "menu-item-btn";
            btn.appendChild(makeTileSpriteEl(item.tileId, atlas));
            btn.appendChild(renderParsedItemBlock(item.parsed, candDupSlots.has(item.slot) ? item.slot : null));
            btn.onclick = () => {
              if (/\bzap\b/i.test(metaYn.title)) markZapAttempt();
              session.sendKey(item.slot);
            };
            list.appendChild(btn);
          }
        }
        el.appendChild(list);

        const actions = document.createElement("div");
        actions.className = "modal-actions";
        if (metaYn.allowHands) {
          const handsBtn = document.createElement("button");
          handsBtn.textContent = t("prompt.bare_hands", "Bare Hands");
          handsBtn.onclick = () => session.sendKey("-");
          actions.appendChild(handsBtn);
        }
        if (metaYn.allowAll) {
          const allBtn = document.createElement("button");
          allBtn.textContent = t("prompt.show_all_items", "Show All Items");
          allBtn.onclick = () => session.sendKey("*");
          actions.appendChild(allBtn);
        }
        const cancelBtn = document.createElement("button");
        cancelBtn.textContent = t("modal.cancel", "Cancel");
        cancelBtn.onclick = () => session.sendKey("\x1b");
        actions.appendChild(cancelBtn);
        el.appendChild(actions);
        return;
      }

      if (metaYn.kind === "letter") {
        const sub = document.createElement("p");
        sub.className = "modal-subtitle";
        sub.textContent = t(
          "prompt.letter_sub",
          "Choose a new inventory slot letter, or press Cancel to keep the current slot."
        );
        el.appendChild(sub);
        const chips = document.createElement("div");
        chips.className = "preset-chips";
        const letters = metaYn.choices.length > 0 ? metaYn.choices : "abcdefghijklmnopqrstuvwxyz".split("");
        for (const ch of letters) {
          const b = document.createElement("button");
          b.textContent = ch;
          b.onclick = () => session.sendKey(ch);
          chips.appendChild(b);
        }
        el.appendChild(chips);
        const actions = document.createElement("div");
        actions.className = "modal-actions";
        if (metaYn.allowAll) {
          const usedBtn = document.createElement("button");
          usedBtn.textContent = t("prompt.show_used_letters", "Show Used Letters");
          usedBtn.onclick = () => session.sendKey("?");
          actions.appendChild(usedBtn);
        }
        const cancelBtn = document.createElement("button");
        cancelBtn.textContent = t("modal.cancel", "Cancel");
        cancelBtn.onclick = () => session.sendKey("\x1b");
        actions.appendChild(cancelBtn);
        el.appendChild(actions);
        return;
      }

      if (metaYn.kind === "symbol") {
        const sub = document.createElement("p");
        sub.className = "modal-subtitle";
        sub.textContent = t(
          "prompt.symbol_sub",
          "Choose an object or feature class to locate on this level, or press any NetHack symbol key."
        );
        el.appendChild(sub);
        const chips = document.createElement("div");
        chips.className = "preset-chips";
        for (const entry of CRYSTAL_BALL_SYMBOLS) {
          const b = document.createElement("button");
          b.appendChild(document.createTextNode(tCrystalBallLabel(entry.label)));
          b.appendChild(makeKeycapEl(entry.symbol));
          b.onclick = () => session.sendKey(entry.symbol);
          chips.appendChild(b);
        }
        el.appendChild(chips);
        const actions = document.createElement("div");
        actions.className = "modal-actions";
        const cancelBtn = document.createElement("button");
        cancelBtn.textContent = t("modal.cancel", "Cancel");
        cancelBtn.onclick = () => session.sendKey("\x1b");
        actions.appendChild(cancelBtn);
        el.appendChild(actions);
        return;
      }

      if (metaYn.kind === "number") {
        const chips = document.createElement("div");
        chips.className = "preset-chips";
        for (const n of ["1", "2", "3", "5", "9"]) {
          const b = document.createElement("button");
          b.textContent = n;
          b.onclick = () => session.sendKey(n);
          chips.appendChild(b);
        }
        el.appendChild(chips);
        const actions = document.createElement("div");
        actions.className = "modal-actions";
        const cancelBtn = document.createElement("button");
        cancelBtn.textContent = t("modal.cancel", "Cancel");
        cancelBtn.onclick = () => session.sendKey("\x1b");
        actions.appendChild(cancelBtn);
        el.appendChild(actions);
        return;
      }

      const isDisclosure = isEndgameDisclosurePrompt(metaYn.title);
      let isAscendedDisclosure = false;
      if (isDisclosure) {
        renderHud();
        const cause = extractDeathCause(session.messages, session.exitBanner);
        const ascended =
          isAscensionNarration(session.messages.slice(-16)) ||
          /ascend to the status|demigod|immortality|went to your reward/i.test(cause);
        isAscendedDisclosure = ascended;
        const escaped =
          !ascended &&
          /escaped the dungeon|permits you to live|gains dominion/i.test(cause);
        const quit = /when you quit/i.test(metaYn.title) || /\bquit\b/i.test(cause);
        h.textContent = ascended
          ? t("morgue.ascended", "Victory! You Ascended!")
          : escaped
          ? t("morgue.escaped", "Escaped the Dungeon!")
          : quit
          ? t("morgue.ended", "Run Ended")
          : t("morgue.died", "You Have Perished");

        const heroTitle = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
        const dlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
        const turns = session.heroTelem?.moves ?? session.getStatusNum(BL_FIELD.TIME, 1);
        const gold = session.heroTelem?.gold ?? session.getStatusNum(BL_FIELD.GOLD, 0);
        const ripBlock = session.capturedDisclosures.find((d) => d.includes("REST") || d.includes("IN PEACE"));
        const stoneInfo =
          !ascended && !escaped && ripBlock
            ? parseTombstoneData(ripBlock.split("\n"), heroTitle, gold, cause, dlvl)
            : null;
        const totalGold = resolveMorgueGold(gold, stoneInfo?.gold);

        const banner = document.createElement("div");
        banner.className = ascended ? "morgue-banner ascended" : "morgue-banner";
        const dispCause = formatDisplayDeathCause(cause);
        banner.innerHTML =
          `<div><strong>${formatDisplayHeroTitle(heroTitle)}</strong> · ${formatDisplayLevel(dlvl)} · ${tf("morgue.turn_tag", "Turn {turns}", { turns })} · ${totalGold} Au</div>` +
          `<div class="morgue-cause" title="${enHintTitle(cause)}">${dispCause}</div>`;
        el.appendChild(banner);

        const qSub = document.createElement("p");
        qSub.className = "modal-subtitle";
        qSub.textContent = formatDisplayPrompt(metaYn.title);
        el.appendChild(qSub);
      }

      const isAddEngraving = /add to the current engraving/i.test(metaYn.title);
      if (isAddEngraving) {
        const tip = document.createElement("p");
        tip.className = "modal-subtitle";
        tip.textContent = t(
          "prompt.engrave_tip",
          "Wiping and rewriting cleanly is recommended when refreshing eroded Elbereth."
        );
        el.appendChild(tip);
      }

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const preferredChoice = resolveYnPreferredChoice(metaYn.title, defChar, {
        isDisclosure,
        isAddEngraving,
      });
      for (const ch of metaYn.choices) {
        const b = document.createElement("button");
        let label = ynChoiceLabel(ch, metaYn.title);
        if (isDisclosure && ch === "q" && isAscendedDisclosure) {
          label = t("modal.view_ascension", "View Ascension Record");
        } else if (isLocalized()) {
          label = tContextActionLabel(label);
        }
        b.appendChild(document.createTextNode(label));
        b.appendChild(makeKeycapEl(ch, "classic-only"));
        const isPrimary = ch === preferredChoice;
        if (isPrimary) b.classList.add("active");
        b.onclick = () => {
          const isPossessionsPrompt =
            isDisclosure &&
            /possessions identified|what you had when you (?:died|quit)/i.test(metaYn.title);
          if (isPossessionsPrompt && ch === "q") {
            awaitingPossessionCapture = true;
            collectingIdentifiedMorgue = true;
            if (!isAscendedDisclosure) {
              skipEndgameMessagePause = true;
            }
            session.sendKey("y");
            return;
          }
          if (isPossessionsPrompt && ch === "y") {
            awaitingPossessionCapture = true;
            collectingIdentifiedMorgue = false;
            session.sendKey("y");
            return;
          }
          if (isDisclosure && ch === "q" && !isAscendedDisclosure) {
            skipEndgameMessagePause = true;
          }
          session.sendKey(ch);
        };
        actions.appendChild(b);
      }
      el.appendChild(actions);
    });
    return;
  }

  if (req.reqType === WEB_REQ.GETLIN) {
    const heroContext = `${activeHeroRaceRole} ${session.getStatusStr(BL_FIELD.TITLE, "")}`;
    const rawAssist = buildGetlinAssist(req.str0 || "Enter value", heroContext);
    const assist = localizeGetlinAssist(rawAssist);
    const atlas = renderer.getAtlasMeta();

    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = assist.title;
      if (isLocalized() && h.textContent !== rawAssist.title) h.title = enHintTitle(rawAssist.title);
      el.appendChild(h);

      if (assist.subtitle) {
        const sub = document.createElement("p");
        sub.className = "modal-subtitle";
        sub.textContent = assist.subtitle;
        el.appendChild(sub);
      }

      const isCallOrNamePrompt =
        /^(?:call\s+(?:a|an|the)\b|what do you want to (?:call|name)\b|name\s+(?:a|an|the)\b)/i.test(
          (req.str0 || "").trim()
        );
      const submitLine = (rawVal: string) => {
        session.sendLine(isCallOrNamePrompt ? clampUtf8Bytes(rawVal, 62) : rawVal);
      };

      if (isCallOrNamePrompt) {
        const recentLines = session.messages
          .filter((l) => !isEngineNoiseMessage(l))
          .slice(-4);
        if (recentLines.length > 0) {
          const box = document.createElement("div");
          box.className = "modal-recent-log";
          const hdr = document.createElement("div");
          hdr.className = "modal-recent-log-hdr";
          hdr.textContent = t("recent_log.hdr", "Recent Events");
          box.appendChild(hdr);
          recentLines.forEach((line, idx) => {
            const row = document.createElement("div");
            const cat = classifyLogCategory(line);
            row.className = `msg-line cat-${cat}${idx === recentLines.length - 1 ? " latest" : ""}`;
            row.textContent = formatDisplayMessage(formatLogLine(line, controlMode === "modern"));
            box.appendChild(row);
          });
          el.appendChild(box);
        }
      }

      const inp = document.createElement("input");
      inp.className = "modal-input";
      inp.type = "text";
      inp.placeholder = assist.placeholder;
      el.appendChild(inp);

      if (assist.kind === "music_tune") {
        const piano = document.createElement("div");
        piano.className = "piano-keys";
        for (const note of ["A", "B", "C", "D", "E", "F", "G"]) {
          const k = document.createElement("button");
          k.className = "piano-key";
          k.textContent = note;
          k.onclick = () => {
            if (inp.value.length < 5) inp.value += note;
          };
          piano.appendChild(k);
        }
        const bk = document.createElement("button");
        bk.textContent = "⌫";
        bk.title = t("prompt.delete_note", "Delete last note");
        bk.onclick = () => {
          inp.value = inp.value.slice(0, -1);
        };
        piano.appendChild(bk);
        el.appendChild(piano);
      }

      const listEl = document.createElement("div");
      listEl.className = "menu-list";

      const renderOptions = (filter: string) => {
        listEl.innerHTML = "";
        const q = filter.trim().toLowerCase();
        let rows: AssistOption[] = assist.options;

        if (q) {
          rows = assist.options.filter(
            (o) =>
              o.label.toLowerCase().includes(q) ||
              o.value.toLowerCase().includes(q) ||
              o.subtitle.toLowerCase().includes(q) ||
              (o.badge && o.badge.toLowerCase() === q)
          );
          if (assist.kind === "genocide_species" || assist.kind === "polyself") {
            const existing = new Set(rows.map((r) => r.value.toLowerCase()));
            const dyn = localizeGetlinAssist({
              ...rawAssist,
              options: searchAllMonsters(atlas, q, 20),
            }).options;
            for (const m of dyn) {
              if (!existing.has(m.value.toLowerCase())) rows.push(m);
            }
          } else if (assist.kind === "encyclopedia") {
            rows = localizeGetlinAssist({
              ...rawAssist,
              options: searchAllEntities(atlas, q, 20),
            }).options;
          }
        }

        let lastGroup: string | undefined;
        for (const opt of rows) {
          if (opt.group && opt.group !== lastGroup) {
            lastGroup = opt.group;
            const gh = document.createElement("div");
            gh.className = "menu-item-hdr";
            gh.textContent = opt.group;
            listEl.appendChild(gh);
          }

          const btn = document.createElement("button");
          btn.className = opt.danger ? "menu-item-btn assist-danger" : "menu-item-btn";
          const tid = findTileIdByName(atlas, opt.spriteLookup);
          if (tid !== null) {
            btn.appendChild(makeTileSpriteEl(tid, atlas));
          }

          const body = document.createElement("div");
          body.className = "menu-opt-body";
          const titleRow = document.createElement("div");
          titleRow.className = "item-title-row";
          const strong = document.createElement("strong");
          strong.textContent = opt.label;
          titleRow.appendChild(strong);
          if (opt.badge) {
            const bd = document.createElement("span");
            bd.className = "pill pill-enchant";
            bd.textContent = opt.badge;
            titleRow.appendChild(bd);
          }
          body.appendChild(titleRow);

          const sub = document.createElement("span");
          sub.className = "menu-opt-sub";
          sub.textContent = opt.subtitle;
          body.appendChild(sub);

          if (opt.danger) {
            const warn = document.createElement("span");
            warn.className = "assist-warn-text";
            warn.textContent = opt.danger;
            body.appendChild(warn);
          }

          btn.appendChild(body);
          btn.onclick = () => session.sendLine(opt.value);
          listEl.appendChild(btn);
        }
      };

      if (
        assist.options.length > 0 ||
        assist.kind === "genocide_species" ||
        assist.kind === "polyself" ||
        assist.kind === "encyclopedia"
      ) {
        renderOptions("");
        el.appendChild(listEl);
        inp.oninput = () => renderOptions(inp.value);
      }

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      for (const sec of assist.secondaryActions) {
        const sb = document.createElement("button");
        sb.textContent = sec.label;
        sb.onclick = () => session.sendLine(sec.value);
        actions.appendChild(sb);
      }
      const cancel = document.createElement("button");
      cancel.textContent = t("modal.cancel", "Cancel");
      cancel.onclick = () => session.sendLine("\x1b");
      const ok = document.createElement("button");
      ok.className = "active";
      ok.textContent = t("modal.confirm", "Submit");
      ok.onclick = () => submitLine(inp.value);
      actions.append(cancel, ok);
      el.appendChild(actions);

      inp.onkeydown = (e) => {
        if (isImeComposingCommit(e)) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          session.sendLine("\x1b");
          return;
        }
        if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          e.stopPropagation();
          const delta = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
          cycleContainerFocus(modalCardEl, delta);
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          const focused = modalCardEl.querySelector<HTMLButtonElement>("button.kbd-focus");
          if (
            focused &&
            !focused.classList.contains("active") &&
            !focused.classList.contains("piano-key") &&
            (focused.classList.contains("menu-item-btn") || Boolean(focused.closest(".modal-actions")))
          ) {
            focused.click();
          } else {
            submitLine(inp.value);
          }
        }
      };
      setTimeout(() => inp.focus(), 10);
    });
    return;
  }

  if (req.reqType === WEB_REQ.SELECT_MENU) {
    const menu = session.menus.get(req.arg0);
    const how = req.arg1; // 0 = PICK_NONE, 1 = PICK_ONE, 2 = PICK_ANY
    const isMulti = how === 2;
    const meta = renderer.getAtlasMeta();
    const selectedIds = new Set<number>();

    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      const firstHeaderItem = (menu?.items || []).find(
        (it) => (it.id === 0 || how === 0) && it.text.trim().length > 0 && !shouldHideTerminalHint(it.text)
      );
      const isInvCategoryHdr = Boolean(
        firstHeaderItem &&
          /^(Weapons|Armor|Comestibles|Scrolls|Spellbooks|Potions|Rings|Amulets|Wands|Tools|Gems\/Stones|Coins)$/i.test(
            firstHeaderItem.text.trim()
          )
      );
      const cleanPrompt = (menu?.prompt || "").replace(/\s*\[[a-zA-Z0-9#?*-]+\]\s*$/, "").trim();
      const promotedTitle =
        !cleanPrompt && firstHeaderItem && !isInvCategoryHdr
          ? firstHeaderItem.text.trim().replace(/\s*\[[a-zA-Z0-9#?*-]+\]\s*$/, "").trim()
          : null;
      const rawSelectTitle =
        cleanPrompt ||
        (isInvCategoryHdr ? "Inventory" : promotedTitle || (how === 0 ? "Dungeon Info" : "Choose an Option"));
      h.textContent =
        rawSelectTitle === "Inventory"
          ? t("hud.inventory", "Inventory")
          : rawSelectTitle === "Dungeon Info"
          ? t("menu.dungeon_info", "Dungeon Info")
          : rawSelectTitle === "Choose an Option"
          ? t("menu.choose_option", "Choose an Option")
          : formatDisplayPrompt(rawSelectTitle);
      if (isLocalized() && h.textContent !== rawSelectTitle) h.title = enHintTitle(rawSelectTitle);
      el.appendChild(h);

      const promptTitle = rawSelectTitle;
      const isBoHPrompt = /\bbag of holding\b/i.test(promptTitle);
      const isCursedBoHPrompt = /\bcursed\b/i.test(promptTitle) && isBoHPrompt;
      const isPutInPrompt = /\bput\b.*\bin\b/i.test(promptTitle);
      const isTakeOutPrompt = /\btake\b.*\bout\b/i.test(promptTitle);
      if (isCursedBoHPrompt || (isTakeOutPrompt && /\bcursed\b.*\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
        const banner = document.createElement("div");
        banner.className = "modal-safety-banner";
        banner.textContent = t(
          "safety.cursed_boh",
          "Cursed Bag of Holding warning: taking items out can permanently vanish them. Uncurse with Holy Water or Remove Curse first."
        );
        el.appendChild(banner);
      } else if (isPutInPrompt && (isBoHPrompt || /\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
        const banner = document.createElement("div");
        banner.className = "modal-safety-banner warn";
        banner.textContent = t(
          "safety.boh_put",
          "Bag of Holding safety: never put a Wand of Cancellation, Bag of Tricks, or another Bag of Holding inside."
        );
        el.appendChild(banner);
      }

      const list = document.createElement("div");
      list.className = "menu-list";
      const selectableEntries: Array<{ id: number; text: string }> = [];
      const rowButtons = new Map<number, HTMLButtonElement>();

      let confirmBtn: HTMLButtonElement | null = null;
      const syncConfirm = () => {
        if (!confirmBtn) return;
        const n = selectedIds.size;
        confirmBtn.textContent =
          n > 0
            ? tf("menu.confirm_count", "Confirm ({count})", { count: n })
            : t("modal.confirm", "Confirm");
        confirmBtn.disabled = n === 0;
      };

      // Native Stat Sheets for PICK_NONE info menus (Attributes Ctrl-X, Conducts #conduct, Overview Ctrl-O)
      if (how === 0) {
        const menuRawLines = (menu?.items || []).map((it) => it.text);
        if (renderNativeInfoSheet(el, h, menuRawLines)) {
          const actions = document.createElement("div");
          actions.className = "modal-actions";
          const closeBtn = document.createElement("button");
          closeBtn.className = "active";
          closeBtn.textContent = t("modal.continue", "Continue");
          closeBtn.onclick = () => session.sendMenuSelection([]);
          actions.appendChild(closeBtn);
          el.appendChild(actions);
          return;
        }
      }

      // Rich Visual Spell Cards for Cast Spell / Known Spells menus (name, school, fail %, Pw cost, memory bar)
      if (isSpellMenuPrompt(promptTitle)) {
        const [curPw] = session.getPw();
        const schoolTileMap: Record<string, number> = {
          attack: 1167,
          healing: 1165,
          divination: 1176,
          enchantment: 1178,
          clerical: 1189,
          escape: 1191,
          matter: 1157,
        };
        for (const it of menu?.items || []) {
          if (it.id === 0) continue;
          const sp = parseSpellMenuRow(it.text);
          const btn = document.createElement("button");
          btn.className = sp ? "menu-item-btn spell-card-btn" : "menu-item-btn";
          if (it.accel) {
            btn.appendChild(makeKeycapEl(String.fromCharCode(it.accel), "slot-keycap classic-only"));
          }
          if (sp) {
            const bookTid = schoolTileMap[sp.category.toLowerCase()] ?? 1158;
            btn.appendChild(makeTileSpriteEl(bookTid, meta));
            const body = document.createElement("div");
            body.className = "spell-card-body";
            const top = document.createElement("div");
            top.className = "spell-card-top";
            const nm = document.createElement("strong");
            const dispSpellName = formatDisplaySpellName(sp.name);
            nm.textContent = dispSpellName;
            if (isLocalized() && dispSpellName !== sp.name) nm.title = enHintTitle(sp.name);
            top.appendChild(nm);

            const badges = document.createElement("div");
            badges.className = "item-badges";
            const catPill = document.createElement("span");
            catPill.className = "pill pill-uncursed";
            catPill.textContent = tSpellSchool(sp.category);
            badges.appendChild(catPill);

            const costPill = document.createElement("span");
            costPill.className = curPw < sp.energyCost ? "pill pill-cursed" : "pill pill-enchant";
            costPill.textContent = tf("spell.cost", "Lv {level} · {cost} Pw", {
              level: sp.level,
              cost: sp.energyCost,
            });
            badges.appendChild(costPill);

            const failPill = document.createElement("span");
            failPill.className =
              sp.failPct === 0 ? "pill pill-blessed" : sp.failPct <= 25 ? "pill pill-shop" : "pill pill-cursed";
            failPill.textContent = tf("spell.fail", "{pct}% fail", { pct: sp.failPct });
            badges.appendChild(failPill);
            top.appendChild(badges);
            body.appendChild(top);

            const memWrap = document.createElement("div");
            memWrap.className = "spell-mem-row";
            const memTrack = document.createElement("div");
            memTrack.className = "spell-mem-track";
            const memFill = document.createElement("div");
            memFill.className =
              sp.retentionPct === 0
                ? "spell-mem-fill low"
                : sp.retentionPct <= 30
                ? "spell-mem-fill warn"
                : "spell-mem-fill";
            memFill.style.width = `${Math.max(0, Math.min(100, sp.retentionPct))}%`;
            memTrack.appendChild(memFill);
            const memLbl = document.createElement("span");
            memLbl.className = "spell-mem-lbl";
            const retLabel =
              sp.retentionLabel === "Forgotten" ? t("spell.forgotten", "Forgotten") : sp.retentionLabel;
            memLbl.textContent = tf("spell.memory", "Memory {label}", { label: retLabel });
            memWrap.append(memTrack, memLbl);
            body.appendChild(memWrap);
            btn.appendChild(body);
          } else {
            const body = document.createElement("div");
            body.className = "menu-opt-body";
            const title = document.createElement("strong");
            const rawSpecial = stripKeyPrefix(it.text).replace(/^\[|\]$/g, "");
            title.textContent = /^sort spells$/i.test(rawSpecial)
              ? t("spell.sort", rawSpecial)
              : tContextActionLabel(rawSpecial);
            body.appendChild(title);
            btn.appendChild(body);
          }
          btn.onclick = () => {
            if (sp && /choose which spell to cast/i.test(promptTitle)) {
              markZapAttempt(null, "spell");
            }
            session.sendMenuSelection([{ id: it.id, qty: -1 }]);
          };
          list.appendChild(btn);
        }
        el.appendChild(list);
        const actions = document.createElement("div");
        actions.className = "modal-actions";
        const closeBtn = document.createElement("button");
        closeBtn.textContent = t("modal.cancel", "Cancel");
        closeBtn.onclick = () => session.sendMenuCancel();
        actions.appendChild(closeBtn);
        el.appendChild(actions);
        return;
      }

      // Clean, prioritized rendering for verbose NetHack "Do what with ...?" item & container action menus
      if (how === 1 && isDoWhatMenuPrompt(promptTitle)) {
        const ranked = (menu?.items || [])
          .filter((it) => it.id !== 0)
          .map((it) => {
            const acc = it.accel ? String.fromCharCode(it.accel) : "";
            const cls = classifyDoWhatOption(it.text, acc, promptTitle);
            return { it, ...cls };
          })
          .filter((x) => x.tier !== "hide")
          .sort((a, b) => a.rank - b.rank);

        const mainRows = ranked.filter((x) => x.tier === "primary" || x.tier === "secondary");
        const moreRows = ranked.filter((x) => x.tier === "more");

        // Fallback: if nothing classified as primary/secondary, show all rows directly
        const visibleRows = mainRows.length > 0 ? mainRows : moreRows;
        const hiddenRows = mainRows.length > 0 ? moreRows : [];

        const makeActionRow = (entry: (typeof ranked)[number], highlight: boolean) => {
          const btn = document.createElement("button");
          btn.className = highlight ? "menu-item-btn action-primary-row" : "menu-item-btn";
          if (entry.it.accel) {
            btn.appendChild(makeKeycapEl(String.fromCharCode(entry.it.accel), "slot-keycap classic-only"));
          }
          const body = document.createElement("div");
          body.className = "menu-opt-body";
          const title = document.createElement("strong");
          title.textContent = tContextActionLabel(entry.label);
          if (isLocalized()) btn.title = enHintTitle(entry.label);
          body.appendChild(title);
          btn.appendChild(body);
          btn.onclick = () => {
            const doSelect = () => {
              if (/^zap\b/i.test(entry.label)) markZapAttempt();
              session.sendMenuSelection([{ id: entry.it.id, qty: -1 }]);
            };
            const safetyWarn = checkItemActionSafety(entry.label, promptTitle, {
              isContainerTakeOut: /\btake\b.*\bout\b/i.test(entry.label),
              containerText: promptTitle,
            });
            if (safetyWarn) {
              showMisclickConfirmModal(safetyWarn, doSelect);
              return;
            }
            doSelect();
          };
          return btn;
        };

        visibleRows.forEach((entry, idx) => {
          list.appendChild(makeActionRow(entry, idx === 0 && entry.tier === "primary"));
        });

        if (hiddenRows.length > 0) {
          const moreWrap = document.createElement("div");
          moreWrap.className = "more-actions-list hidden";
          for (const entry of hiddenRows) {
            moreWrap.appendChild(makeActionRow(entry, false));
          }

          const toggle = document.createElement("button");
          toggle.className = "more-actions-toggle";
          toggle.textContent = tf("menu.more_actions", "More actions ({count}) ▸", {
            count: hiddenRows.length,
          });
          toggle.onclick = () => {
            const opening = moreWrap.classList.contains("hidden");
            moreWrap.classList.toggle("hidden", !opening);
            toggle.textContent = opening
              ? t("menu.hide_actions", "Hide extra actions ▾")
              : tf("menu.more_actions", "More actions ({count}) ▸", { count: hiddenRows.length });
          };
          list.appendChild(toggle);
          list.appendChild(moreWrap);
        }

        el.appendChild(list);
        const actions = document.createElement("div");
        actions.className = "modal-actions";
        const closeBtn = document.createElement("button");
        closeBtn.textContent = t("modal.cancel", "Cancel");
        closeBtn.onclick = () => session.sendMenuCancel();
        actions.appendChild(closeBtn);
        el.appendChild(actions);
        return;
      }

      // Pre-compute duplicate slots across selectable item rows so identical-looking items
      // in Centered Bag (E), Zap, Drop, Loot, and Put-In menus show persistent Slot badges!
      const isSkillEnhanceMenu = /pick a skill to advance|current skills/i.test(promptTitle);
      const menuItemRowsForDups: Array<{ slot: string; name: string; customLabel?: string | null }> = [];
      for (const it of menu?.items || []) {
        if (it.id === 0 || how === 0 || !it.accel || isSkillEnhanceMenu) continue;
        const hasExp = it.tileId !== WEB_TILE_NONE;
        const tid = hasExp ? it.tileId : resolveItemTileId(meta, it.text);
        const opt = cleanMenuOption(it.text, hasExp || (tid !== null && looksLikeItemLine(it.text)));
        if (opt.parsedItem) {
          menuItemRowsForDups.push({
            slot: String.fromCharCode(it.accel),
            name: opt.parsedItem.name,
            customLabel: opt.parsedItem.customLabel,
          });
        }
      }
      const menuDupSlots = findDuplicateItemSlots(menuItemRowsForDups);

      for (const it of menu?.items || []) {
        if (it.id === 0 || how === 0) {
          if (shouldHideTerminalHint(it.text)) continue;
          if (promotedTitle && it === firstHeaderItem) continue;
          const row = document.createElement("div");
          const isHeading = it.attr !== 0 || it.text.trim().endsWith(":");
          const fallbackTid =
            isSkillEnhanceMenu
              ? null
              : it.tileId !== WEB_TILE_NONE
              ? it.tileId
              : !isHeading && looksLikeItemLine(it.text)
              ? resolveItemTileId(meta, it.text)
              : null;
          if (fallbackTid !== null) {
            row.className = "morgue-inv-row";
            row.appendChild(makeTileSpriteEl(fallbackTid, meta));
            row.appendChild(renderParsedItemBlock(parseItemDescription(it.text)));
          } else {
            row.className = how === 0 && !isHeading ? "menu-info-line" : "menu-item-hdr";
            const rawHdr = stripKeyPrefix(it.text).trim();
            const hdrKey = rawHdr.replace(/:$/, "").trim();
            const dispHdr = isSkillEnhanceMenu
              ? t(
                  `inv.${hdrKey}`,
                  tMenuOptionLabel(rawHdr).label !== rawHdr
                    ? tMenuOptionLabel(rawHdr).label
                    : formatDisplayMessage(rawHdr)
                )
              : t(`inv.${hdrKey}`, formatDisplayMessage(rawHdr));
            row.textContent = dispHdr;
            if (isLocalized() && dispHdr !== rawHdr) row.title = enHintTitle(rawHdr);
          }
          list.appendChild(row);
        } else {
          selectableEntries.push({ id: it.id, text: it.text });
          const btn = document.createElement("button");
          btn.className = "menu-item-btn";
          btn.dataset.menuId = String(it.id);
          if (isMulti) {
            const box = document.createElement("span");
            box.className = "multi-check";
            btn.appendChild(box);
          }
          if (it.accel) {
            btn.appendChild(makeKeycapEl(String.fromCharCode(it.accel), "slot-keycap classic-only"));
          }
          const resolvedTid = isSkillEnhanceMenu
            ? null
            : it.tileId !== WEB_TILE_NONE
            ? it.tileId
            : resolveItemTileId(meta, it.text);
          const hasExplicitTile = !isSkillEnhanceMenu && it.tileId !== WEB_TILE_NONE;
          if (resolvedTid !== null) {
            btn.appendChild(makeTileSpriteEl(resolvedTid, meta));
          }
          const opt = cleanMenuOption(
            it.text,
            !isSkillEnhanceMenu && (hasExplicitTile || (resolvedTid !== null && looksLikeItemLine(it.text)))
          );
          if (opt.parsedItem) {
            const slotCh = it.accel ? String.fromCharCode(it.accel) : "";
            btn.appendChild(
              renderParsedItemBlock(opt.parsedItem, slotCh && menuDupSlots.has(slotCh) ? slotCh : null)
            );
          } else {
            const body = document.createElement("div");
            body.className = "menu-opt-body";
            const dispOpt = tMenuOptionLabel(opt.label, opt.sublabel ?? undefined);
            const title = document.createElement("strong");
            title.textContent = dispOpt.label;
            if (isLocalized() && dispOpt.label !== opt.label) btn.title = enHintTitle(opt.label);
            body.appendChild(title);
            if (dispOpt.sublabel) {
              const sub = document.createElement("span");
              sub.className = "menu-opt-sub";
              sub.textContent = dispOpt.sublabel;
              body.appendChild(sub);
            }
            btn.appendChild(body);
          }

          if (isMulti) {
            rowButtons.set(it.id, btn);
            btn.onclick = () => {
              if (selectedIds.has(it.id)) {
                selectedIds.delete(it.id);
                btn.classList.remove("selected");
                syncConfirm();
                return;
              }
              const isBoHPut =
                isPutInPrompt &&
                (isBoHPrompt || /\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")));
              const warn = checkItemActionSafety("put in", it.text, { isBagOfHoldingPut: isBoHPut });
              if (warn) {
                showMisclickConfirmModal(warn, () => {
                  selectedIds.add(it.id);
                  btn.classList.add("selected");
                  syncConfirm();
                });
                return;
              }
              selectedIds.add(it.id);
              btn.classList.add("selected");
              syncConfirm();
            };
          } else {
            btn.onclick = () => {
              const isBoHPut =
                isPutInPrompt &&
                (isBoHPrompt || /\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")));
              const warn = checkItemActionSafety(
                isPutInPrompt ? "put in" : isTakeOutPrompt ? "take out" : promptTitle,
                it.text,
                { isBagOfHoldingPut: isBoHPut }
              );
              if (warn) {
                showMisclickConfirmModal(warn, () => session.sendMenuSelection([{ id: it.id, qty: -1 }]));
                return;
              }
              session.sendMenuSelection([{ id: it.id, qty: -1 }]);
            };
          }
          list.appendChild(btn);
        }
      }
      el.appendChild(list);

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      if (isMulti && selectableEntries.length > 0) {
        const wearingGloves = isHeroWearingGloves(parseInventoryItems(session.inventory));
        const { safeIds, skippedHazardous } = selectSafeMultiMenuIds(selectableEntries, wearingGloves);
        if (safeIds.length > 0) {
          const allLabel =
            skippedHazardous > 0
              ? t("menu.select_safe", "Select Safe")
              : t("menu.select_all", "Select All");
          const clearLabel = t("menu.clear_all", "Clear All");
          const allBtn = document.createElement("button");
          allBtn.textContent = allLabel;
          allBtn.onclick = () => {
            const allSafeSelected = safeIds.every((id) => selectedIds.has(id));
            selectedIds.clear();
            for (const entry of selectableEntries) {
              rowButtons.get(entry.id)?.classList.remove("selected");
            }
            if (!allSafeSelected) {
              for (const id of safeIds) {
                selectedIds.add(id);
                rowButtons.get(id)?.classList.add("selected");
              }
            }
            allBtn.textContent = allSafeSelected ? allLabel : clearLabel;
            syncConfirm();
          };
          actions.appendChild(allBtn);
        }

        confirmBtn = document.createElement("button");
        confirmBtn.className = "active";
        confirmBtn.dataset.multiConfirm = "1";
        confirmBtn.onclick = () => {
          const picks = Array.from(selectedIds).map((id) => ({ id, qty: -1 }));
          session.sendMenuSelection(picks);
        };
        syncConfirm();
        actions.appendChild(confirmBtn);
      }

      const closeBtn = document.createElement("button");
      closeBtn.textContent = how === 0 ? t("modal.continue", "Continue") : t("modal.cancel", "Cancel");
      closeBtn.onclick = () => (how === 0 ? session.sendMenuSelection([]) : session.sendMenuCancel());
      actions.appendChild(closeBtn);
      el.appendChild(actions);
    });
    return;
  }

  if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
    const tw = session.textWindows.get(req.arg0);
    const rawLines = tw ? tw.lines : session.messages.slice(-8);
    const parsed = parseTextWindowContent(rawLines);
    const meta = renderer.getAtlasMeta();

    // 1. Frameless full-viewport Cinematic Tombstone Memorial (replaces 1985 ASCII RIP box!)
    if (isTombstoneWindow(rawLines)) {
      const heroTitle = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
      const dlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
      const gold = session.heroTelem?.gold ?? session.getStatusNum(BL_FIELD.GOLD, 0);
      const cause = extractDeathCause(session.messages, session.exitBanner);
      const info = parseTombstoneData(rawLines, heroTitle, gold, cause, dlvl);
      showModal((el) => {
        const stage = document.createElement("div");
        stage.className = "prologue-stage memorial-stage";
        stage.appendChild(buildCarvedTombstoneSvg(info));
        const btn = document.createElement("button");
        btn.className = "prologue-cta";
        btn.textContent = t("msg.view_run_summary", "View Run Summary");
        btn.onclick = (e) => {
          e.stopPropagation();
          session.sendKey(" ");
        };
        stage.appendChild(btn);
        el.appendChild(stage);
      }, true);
      modalBackdropEl.onclick = () => session.sendKey(" ");
      return;
    }

    // 1b. Frameless full-viewport Cinematic Ascension Narration!
    if (!tw && isAscensionNarration(rawLines)) {
      const heroTitle = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
      const dlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Astral Plane");
      const gold = session.heroTelem?.gold ?? session.getStatusNum(BL_FIELD.GOLD, 0);
      const turns = session.heroTelem?.moves ?? session.getStatusNum(BL_FIELD.TIME, 1);
      showModal((el) => {
        renderCinematicAscension(
          el,
          { name: heroTitle, dlvl, gold, turns, year: String(new Date().getFullYear()) },
          rawLines,
          () => session.sendKey(" ")
        );
      }, true);
      modalBackdropEl.onclick = () => session.sendKey(" ");
      return;
    }

    // 1c. WIN_MESSAGE pause (no text window): render each message on its own line, never joined into one paragraph!
    if (!tw) {
      const cleanMsgs = session.messages.filter((m) => !isEngineNoiseMessage(m)).slice(-8);
      showModal((el) => {
        const h = document.createElement("h3");
        h.className = "modal-title";
        h.textContent = t("msg.dungeon_messages", "Dungeon Messages");
        el.appendChild(h);

        const feed = document.createElement("div");
        feed.className = "menu-list";
        for (const msg of cleanMsgs) {
          const row = document.createElement("div");
          row.className = `msg-line cat-${classifyLogCategory(msg)}`;
          row.textContent = formatDisplayMessage(formatLogLine(msg));
          feed.appendChild(row);
        }
        el.appendChild(feed);

        const actions = document.createElement("div");
        actions.className = "modal-actions";
        const ok = document.createElement("button");
        ok.className = "active";
        ok.textContent = t("modal.continue", "Continue");
        ok.onclick = () => session.sendKey(" ");
        actions.appendChild(ok);
        el.appendChild(actions);
      });
      return;
    }

    if (tw && tw.lines.length > 0 && /^Contents of .+:$/i.test(tw.lines[0].trim())) {
      const boxTitle = tw.lines[0].trim().replace(/:$/, "");
      const boxItems = tw.lines
        .slice(1)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => formatItemStackLabel(parseItemDescription(l)));
      const curDlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
      const curTurn = session.heroTelem?.moves ?? session.getStatusNum(BL_FIELD.TIME, 1);
      recordContainerStash(dungeonAtlas, curDlvl, boxTitle, boxItems, curTurn, {
        x: session.heroX,
        y: session.heroY,
      });
      saveAtlasToStorage(dungeonAtlas);
    }

    // 2. Frameless full-viewport Mythic Prologue ("It is written in the Book of Tyr")
    if (isPrologueWindow(parsed.title) && parsed.paragraphs.length > 0) {
      const heroCell = session.getCell(session.heroX, session.heroY);
      const roleWord = activeHeroRaceRole.split(" ").pop() || "Valkyrie";
      const heroTid =
        heroCell && heroCell.fgTile !== WEB_TILE_NONE
          ? heroCell.fgTile
          : findTileIdByName(meta, roleWord);
      const heroSprite = heroTid !== null ? makeTileSpriteEl(heroTid, meta) : null;
      showModal((el) => {
        renderCinematicPrologue(el, parsed.title, parsed.paragraphs, heroSprite, () => {
          session.sendKey(" ");
        });
      }, true);
      modalBackdropEl.onclick = () => session.sendKey(" ");
      return;
    }

    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = formatDisplayPrompt(parsed.title);
      if (isLocalized() && h.textContent !== parsed.title) h.title = enHintTitle(parsed.title);
      el.appendChild(h);

      // Render container contents ("Contents of the large box:") & item lists with real 24x24 sprites & badges!
      const nonEmptyBody = rawLines
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && l.replace(/:$/, "") !== parsed.title);

      // Structured native stat sheets for Attributes (Ctrl-X), Conducts (#conduct), and Dungeon Overview (Ctrl-O)
      if (renderNativeInfoSheet(el, h, rawLines)) {
        // rendered natively
      } else if (isDiscoveriesWindow(parsed.title, rawLines)) {
        const entries = parseDiscoveriesLines(rawLines);
        h.textContent = t("codex.title", "Discoveries Codex");
        const discovered = entries.filter((e) => !e.roleKnown);
        const sub = document.createElement("p");
        sub.className = "modal-subtitle";
        sub.textContent = tf(
          "codex.subtitle",
          "{discovered} identified this run · {total} total known item types.",
          { discovered: discovered.length, total: entries.length }
        );
        el.appendChild(sub);

        let onlyRunDiscovered = discovered.length > 0;
        const tabs = document.createElement("div");
        tabs.className = "preset-chips";
        const btnRun = document.createElement("button");
        btnRun.textContent = tf("codex.this_run", "This Run ({count})", { count: discovered.length });
        const btnAll = document.createElement("button");
        btnAll.textContent = tf("codex.all_known", "All Known ({count})", { count: entries.length });
        tabs.append(btnRun, btnAll);
        el.appendChild(tabs);

        const list = document.createElement("div");
        list.className = "menu-list";
        el.appendChild(list);

        const renderCodex = () => {
          btnRun.classList.toggle("active", onlyRunDiscovered);
          btnAll.classList.toggle("active", !onlyRunDiscovered);
          list.innerHTML = "";
          const shown = onlyRunDiscovered ? discovered : entries;
          let lastCat = "";
          for (const entry of shown) {
            if (entry.category !== lastCat) {
              lastCat = entry.category;
              const hdr = document.createElement("div");
              hdr.className = "menu-item-hdr";
              hdr.textContent = t(`inv.${entry.category}`, entry.category);
              list.appendChild(hdr);
            }
            const row = document.createElement("div");
            row.className = "morgue-inv-row";
            const tid = resolveItemTileId(meta, `${entry.name} ${entry.category}`);
            if (tid !== null) row.appendChild(makeTileSpriteEl(tid, meta));

            const body = document.createElement("div");
            body.className = "inv-item-text";
            const dispName = formatDisplayItem(entry.name);
            const titleRow = document.createElement("div");
            titleRow.className = "item-title-row";
            titleRow.textContent = dispName.text;
            if (dispName.hoverEn) titleRow.title = `English: ${dispName.hoverEn}`;
            body.appendChild(titleRow);

            const badges = document.createElement("div");
            badges.className = "item-badges";
            if (entry.appearance) {
              const ap = document.createElement("span");
              ap.className = "pill pill-enchant";
              const dispAp = formatDisplayAppearance(entry.appearance);
              ap.textContent = dispAp;
              if (isLocalized() && dispAp !== entry.appearance) ap.title = enHintTitle(entry.appearance);
              badges.appendChild(ap);
            }
            const src = document.createElement("span");
            src.className = entry.roleKnown ? "pill pill-uncursed" : "pill pill-blessed";
            src.textContent = entry.roleKnown
              ? t("codex.role_known", "Role Known")
              : t("codex.discovered", "Discovered");
            badges.appendChild(src);
            body.appendChild(badges);
            row.appendChild(body);
            list.appendChild(row);
          }
        };

        btnRun.onclick = () => {
          onlyRunDiscovered = true;
          renderCodex();
        };
        btnAll.onclick = () => {
          onlyRunDiscovered = false;
          renderCodex();
        };
        renderCodex();
      } else if (isItemListWindowTitle(parsed.title) && nonEmptyBody.length > 0) {
        const promptTitle = parsed.title;
      const isBoHPrompt = /\bbag of holding\b/i.test(promptTitle);
      const isCursedBoHPrompt = /\bcursed\b/i.test(promptTitle) && isBoHPrompt;
      const isPutInPrompt = /\bput\b.*\bin\b/i.test(promptTitle);
      const isTakeOutPrompt = /\btake\b.*\bout\b/i.test(promptTitle);
      if (isCursedBoHPrompt || (isTakeOutPrompt && /\bcursed\b.*\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
        const banner = document.createElement("div");
        banner.className = "modal-safety-banner";
        banner.textContent = t(
          "safety.cursed_boh",
          "Cursed Bag of Holding warning: taking items out can permanently vanish them. Uncurse with Holy Water or Remove Curse first."
        );
        el.appendChild(banner);
      } else if (isPutInPrompt && (isBoHPrompt || /\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
        const banner = document.createElement("div");
        banner.className = "modal-safety-banner warn";
        banner.textContent = t(
          "safety.boh_put",
          "Bag of Holding safety: never put a Wand of Cancellation, Bag of Tricks, or another Bag of Holding inside."
        );
        el.appendChild(banner);
      }

      const list = document.createElement("div");
        list.className = "menu-list";
        for (const line of nonEmptyBody) {
          if (shouldHideTerminalHint(line)) continue;
          const isSubHdr = line.endsWith(":");
          if (isSubHdr) {
            const hdr = document.createElement("div");
            hdr.className = "menu-item-hdr";
            const hdrKey = line.replace(/:$/, "").trim();
            hdr.textContent = t(`inv.${hdrKey}`, formatDisplayMessage(line));
            list.appendChild(hdr);
            continue;
          }
          const row = document.createElement("div");
          row.className = "morgue-inv-row";
          const tid = resolveItemTileId(meta, line);
          if (tid !== null) {
            row.appendChild(makeTileSpriteEl(tid, meta));
          }
          row.appendChild(renderParsedItemBlock(parseItemDescription(line)));
          list.appendChild(row);
        }
        el.appendChild(list);
      } else if (parsed.mode === "prose" && parsed.paragraphs.length > 0) {
        const prose = document.createElement("div");
        prose.className = "lore-prose";
        for (const para of parsed.paragraphs) {
          const p = document.createElement("p");
          p.textContent = formatDisplayMessage(para);
          prose.appendChild(p);
        }
        el.appendChild(prose);
      } else {
        const pre = document.createElement("pre");
        pre.className = "text-win-pre";
        const rawBlock = parsed.rawText || rawLines.join("\n");
        pre.textContent = isLocalized()
          ? rawBlock
              .split("\n")
              .map((ln) => (/[-+|]{4,}|\S[ ]{3,}\S/.test(ln) ? ln : formatDisplayMessage(ln)))
              .join("\n")
          : rawBlock;
        el.appendChild(pre);
      }

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const ok = document.createElement("button");
      ok.className = "active";
      ok.textContent = t("modal.continue", "Continue");
      ok.onclick = () => session.sendKey(" ");
      actions.appendChild(ok);
      el.appendChild(actions);
    });
  }
}

const HOF_KEY = "nethack_web_hall_of_fame_v1";

function loadHallOfFame(): HallOfFameEntry[] {
  try {
    const raw = localStorage.getItem(HOF_KEY);
    if (raw) return JSON.parse(raw) as HallOfFameEntry[];
  } catch {
    // ignore storage errors
  }
  return [];
}

function recordHallOfFame(entry: HallOfFameEntry): HallOfFameEntry[] {
  const trimmed = upsertHallOfFameEntry(loadHallOfFame(), entry, 10);
  try {
    localStorage.setItem(HOF_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
  return trimmed;
}

function renderHallOfFameRowHtml(r: HallOfFameEntry, maxCauseLen: number): string {
  const isAsc = Boolean(r.ascended) || /ascend to the status|demigod|gift of immortality/i.test(r.cause);
  const pts =
    typeof r.score === "number" && r.score > 0
      ? r.score.toLocaleString("en-US")
      : `${r.gold.toLocaleString("en-US")} Au`;
  const heroDisp = formatDisplayHeroTitle(r.hero);
  const dlvlDisp = formatDisplayLevel(r.dlvl);
  const causeFull = formatDisplayDeathCause(r.cause);
  const cause = causeFull.length > maxCauseLen ? causeFull.slice(0, maxCauseLen - 1) + "…" : causeFull;
  return `<tr class="${isAsc ? "hof-row-ascended" : ""}"><td>${heroDisp}</td><td>${dlvlDisp}</td><td>${r.turns.toLocaleString("en-US")}</td><td>${pts}</td><td>${cause}</td></tr>`;
}

function showHallOfFameModal(onBack: () => void): void {
  const hof = loadHallOfFame();
  showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("hof.title", "Local Hall of Fame");
    el.appendChild(h);
    if (hof.length === 0) {
      const p = document.createElement("p");
      p.className = "modal-subtitle";
      p.textContent = t("hof.empty", "No completed descents recorded yet.");
      el.appendChild(p);
    } else {
      const tbl = document.createElement("table");
      tbl.className = "hof-table";
      tbl.innerHTML =
        `<thead><tr><th>${t("hof.col.hero", "Hero")}</th><th>${t("hof.col.depth", "Depth")}</th><th>${t("hof.col.turns", "Turns")}</th><th>${t("hof.col.score", "Score")}</th><th>${t("hof.col.outcome", "Outcome")}</th></tr></thead>` +
        `<tbody>${hof.map((r) => renderHallOfFameRowHtml(r, 48)).join("")}</tbody>`;
      el.appendChild(tbl);
    }
    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const backBtn = document.createElement("button");
    backBtn.className = "active";
    backBtn.textContent = t("modal.back", "Back");
    backBtn.onclick = onBack;
    actions.appendChild(backBtn);
    el.appendChild(actions);
  });
}

function showDeathSummaryModal(_exitCode: number): void {
  const title = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
  const dlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
  const [hp, hpMax] = session.getHP();
  const [pw, pwMax] = session.getPw();
  const ac = session.getStatusStr(BL_FIELD.AC, "10");
  const xp = session.getStatusNum(BL_FIELD.XP, 1);
  const gold = session.getStatusNum(BL_FIELD.GOLD, 0);
  const turns = session.getStatusNum(BL_FIELD.TIME, 1);
  const align = session.getStatusStr(BL_FIELD.ALIGN, "");
  const attrs = [
    `St:${session.getStatusStr(BL_FIELD.STR, "-")}`,
    `Dx:${session.getStatusStr(BL_FIELD.DX, "-")}`,
    `Co:${session.getStatusStr(BL_FIELD.CO, "-")}`,
    `In:${session.getStatusStr(BL_FIELD.IN, "-")}`,
    `Wi:${session.getStatusStr(BL_FIELD.WI, "-")}`,
    `Ch:${session.getStatusStr(BL_FIELD.CH, "-")}`,
  ].join(" ");

  const ripBlock = session.capturedDisclosures.find((d) => d.includes("REST") || d.includes("IN PEACE"));
  const recentMsgs = session.messages.filter((m) => !isEngineNoiseMessage(m)).slice(-20);
  const finalScore = extractFinalScore(session.messages);
  const deathMsg = extractDeathCause(recentMsgs, session.exitBanner);
  const ascended =
    isAscensionNarration(recentMsgs) ||
    /ascend to the status|demigod|gift of immortality|went to your reward/i.test(deathMsg);
  const escaped =
    !ascended &&
    /escaped the dungeon|permits you to live|gains dominion/i.test(deathMsg);

  const stoneInfo =
    !ascended && !escaped
      ? parseTombstoneData(ripBlock ? ripBlock.split("\n") : [], title, gold, deathMsg, dlvl)
      : null;
  const totalGold = resolveMorgueGold(gold, stoneInfo?.gold);

  const hof = recordHallOfFame({
    hero: title,
    dlvl,
    turns,
    gold: totalGold,
    xp,
    score: finalScore ?? undefined,
    ascended,
    cause: deathMsg.slice(0, 80),
    date: new Date().toISOString().slice(0, 10),
  });

  awaitingPossessionCapture = false;
  collectingIdentifiedMorgue = false;

  const hasIdentified = session.finalIdentifiedItems.length > 0;
  const finalItems = parseInventoryItems(hasIdentified ? session.finalIdentifiedItems : session.inventory);
  const finalContainers = session.finalIdentifiedContainers;
  const vanquished = parseVanquishedWindow(session.finalVanquishedLines);
  const finalAttrSections = parseAttributesWindow(session.finalAttributesLines).sections;
  const finalConducts = parseConductsWindow(session.finalConductLines);
  const finalGenocided = parseGenocidedWindow(session.finalGenocidedLines);
  const meta = renderer.getAtlasMeta();

  const morgueText = [
    ascended
      ? "=== NetHack 5.0.1 Ascension Record ==="
      : escaped
      ? "=== NetHack 5.0.1 Dungeon Escape Record ==="
      : "=== NetHack 5.0.1 Run Morgue ===",
    `Hero:   ${title} (${align})`,
    `Outcome: ${deathMsg}`,
    `Depth:  ${dlvl} | Turns: ${turns} | XP: ${xp} | Gold: ${totalGold} Au | Vanquished: ${vanquished.total}`,
    `Vitals: HP ${hp}/${hpMax} | Pw ${pw}/${pwMax} | AC ${ac}`,
    `Attrs:  ${attrs}`,
    "",
    ripBlock ? ripBlock + "\n" : "",
    "Final Messages:",
    ...recentMsgs.map((m) => `  - ${m}`),
    "",
    hasIdentified ? "Identified Possessions:" : "Final Inventory:",
    ...(finalItems.length ? finalItems.map((it) => `  ${it.slot} - ${it.text}`) : ["  (empty)"]),
    ...finalContainers.flatMap((c) => ["", `${c.title}:`, ...c.items.map((line) => `  - ${line}`)]),
    ...(vanquished.entries.length
      ? ["", `Vanquished Creatures (${vanquished.total}):`, ...vanquished.entries.map((v) => `  - ${v.raw}`)]
      : []),
    ...(finalAttrSections.length
      ? [
          "",
          "Final Intrinsics & Attributes:",
          ...finalAttrSections.flatMap((s) => [`  [${s.title}]`, ...s.items.map((i) => `    - ${i}`)]),
        ]
      : []),
    ...(finalConducts.length ? ["", "Voluntary Conducts:", ...finalConducts.map((c) => `  - ${c}`)] : []),
    ...(finalGenocided.length ? ["", "Genocided Species:", ...finalGenocided.map((g) => `  - ${g}`)] : []),
  ].join("\n");

  let morgueTab: "gear" | "vanquished" | "intrinsics" = "gear";

  const renderMorgueModal = () =>
    showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = ascended
      ? t("morgue.ascended", "Victory! You Ascended!")
      : escaped
      ? t("morgue.escaped", "Escaped the Dungeon!")
      : t("morgue.died", "You Have Perished");
    el.appendChild(h);

    const banner = document.createElement("div");
    banner.className = ascended || escaped ? "morgue-banner ascended" : "morgue-banner";
    const modeTag = ascended
      ? t("morgue.mode.ascended", "Ascended to Demigodhood")
      : escaped
      ? t("morgue.mode.escaped", "Survived & Escaped")
      : t("morgue.mode.permadeath", "Pure Permadeath");
    const killTag =
      vanquished.total > 0
        ? tf("morgue.kill_tag", " · {count} Vanquished", { count: vanquished.total })
        : "";
    banner.innerHTML =
      `<div><strong>${formatDisplayHeroTitle(title)}</strong> · ${formatDisplayLevel(dlvl)}${killTag} · ${modeTag}</div>` +
      `<div class="morgue-cause">${formatDisplayDeathCause(deathMsg)}</div>`;
    el.appendChild(banner);

    const statGrid = document.createElement("div");
    statGrid.className = "morgue-stats";
    const displayHp = !ascended && !escaped ? 0 : hp;
    const stats: Array<[string, string]> = [
      [t("morgue.stat.depth", "Depth"), formatDisplayLevel(dlvl)],
      [t("morgue.stat.turns", "Turns"), turns.toLocaleString("en-US")],
      [t("morgue.stat.hp", "HP / Max"), `${displayHp} / ${hpMax}`],
      [t("morgue.stat.pw", "Pw / Max"), `${pw} / ${pwMax}`],
      [t("morgue.stat.ac", "Armor Class"), ac],
      [t("morgue.stat.xp", "XP Level"), String(xp)],
      [t("morgue.stat.gold", "Gold"), `${totalGold.toLocaleString("en-US")} Au`],
      ...(finalScore !== null
        ? [[t("morgue.stat.score", "Score"), finalScore.toLocaleString("en-US")] as [string, string]]
        : []),
      [t("morgue.stat.align", "Alignment"), align ? tAlignmentLabel(align) : "-"],
    ];
    for (const [lbl, val] of stats) {
      const box = document.createElement("div");
      box.className = "morgue-stat";
      box.innerHTML = `<div class="morgue-stat-lbl">${lbl}</div><div class="morgue-stat-val">${val}</div>`;
      statGrid.appendChild(box);
    }

    const parsedAttrs = parseMorgueAttributes(attrs);
    const attrStrip = document.createElement("div");
    if (parsedAttrs.length > 0) {
      attrStrip.className = "morgue-attr-pills";
      for (const a of parsedAttrs) {
        const pill = document.createElement("span");
        pill.className = "morgue-attr-pill";
        pill.innerHTML = `<span class="morgue-attr-k">${tStatAbbrev(a.label)}</span><span class="morgue-attr-v">${a.value}</span>`;
        attrStrip.appendChild(pill);
      }
    } else {
      attrStrip.className = "modal-subtitle";
      attrStrip.style.marginBottom = "10px";
      attrStrip.textContent = tf("morgue.attrs_line", "Attributes: {attrs}", { attrs });
    }
    const heroSplit = document.createElement("div");
    heroSplit.className = "morgue-memorial-row";
    if (ascended || escaped) {
      heroSplit.appendChild(
        buildAscensionCrestSvg({
          name: title,
          dlvl,
          gold: totalGold,
          turns,
          year: String(new Date().getFullYear()),
        })
      );
    } else if (stoneInfo) {
      heroSplit.appendChild(buildCarvedTombstoneSvg(stoneInfo));
    }
    const rightCol = document.createElement("div");
    rightCol.className = "morgue-memorial-stats";
    rightCol.appendChild(statGrid);
    rightCol.appendChild(attrStrip);
    heroSplit.appendChild(rightCol);
    el.appendChild(heroSplit);

    const hasIntrinsicsOrConducts =
      finalAttrSections.length > 0 || finalConducts.length > 0 || finalGenocided.length > 0;
    const tabsRow = document.createElement("div");
    tabsRow.className = "morgue-tabs";
    const mkTab = (id: "gear" | "vanquished" | "intrinsics", label: string) => {
      const b = document.createElement("button");
      b.textContent = label;
      if (morgueTab === id) b.classList.add("active");
      b.onclick = () => {
        morgueTab = id;
        renderMorgueModal();
      };
      return b;
    };
    tabsRow.append(
      mkTab("gear", t("morgue.tab.gear", "Gear & Moments")),
      mkTab("vanquished", `${t("morgue.tab.vanquished", "Vanquished")} (${vanquished.total})`),
      mkTab("intrinsics", t("morgue.tab.intrinsics", "Intrinsics & Conducts"))
    );
    el.appendChild(tabsRow);

    if (morgueTab === "gear") {
      if (finalItems.length > 0) {
        const invHdr = document.createElement("div");
        invHdr.className = "morgue-section-hdr";
        invHdr.textContent = hasIdentified
          ? tf("morgue.identified_possessions", "Identified Possessions ({count})", {
              count: finalItems.length,
            })
          : tf("morgue.final_possessions", "Final Possessions ({count})", {
              count: finalItems.length,
            });
        el.appendChild(invHdr);
        const morgueDupSlots = findDuplicateItemSlots(
          finalItems.map((it) => ({ slot: it.slot, name: it.parsed.name, customLabel: it.parsed.customLabel }))
        );
        const invBox = document.createElement("div");
        invBox.className = "morgue-inv-grid";
        for (const it of finalItems) {
          const row = document.createElement("div");
          row.className = "morgue-inv-row";
          row.appendChild(makeTileSpriteEl(it.tileId, meta));
          row.appendChild(renderParsedItemBlock(it.parsed, morgueDupSlots.has(it.slot) ? it.slot : null));
          invBox.appendChild(row);
        }
        el.appendChild(invBox);
      }

      for (const c of finalContainers) {
        if (c.items.length === 0) continue;
        const cHdr = document.createElement("div");
        cHdr.className = "morgue-section-hdr";
        cHdr.textContent = `${formatDisplayStashSpot(c.title)} (${c.items.length})`;
        el.appendChild(cHdr);
        const cBox = document.createElement("div");
        cBox.className = "morgue-inv-grid";
        for (const rawLine of c.items) {
          const row = document.createElement("div");
          row.className = "morgue-inv-row";
          row.appendChild(renderParsedItemBlock(parseItemDescription(rawLine)));
          cBox.appendChild(row);
        }
        el.appendChild(cBox);
      }

      if (recentMsgs.length > 0) {
        const logHdr = document.createElement("div");
        logHdr.className = "morgue-section-hdr";
        logHdr.textContent = t("morgue.final_moments", "Final Moments");
        el.appendChild(logHdr);
        const feed = document.createElement("div");
        feed.className = "morgue-inv-grid";
        for (const msg of recentMsgs.slice(-6)) {
          const row = document.createElement("div");
          row.className = `msg-line cat-${classifyLogCategory(msg)}`;
          row.textContent = formatDisplayMessage(formatLogLine(msg));
          feed.appendChild(row);
        }
        el.appendChild(feed);
      }

      if (hof.length > 0) {
        const hofHdr = document.createElement("div");
        hofHdr.className = "morgue-section-hdr";
        hofHdr.textContent = t("hof.title", "Local Hall of Fame");
        el.appendChild(hofHdr);
        const tbl = document.createElement("table");
        tbl.className = "hof-table";
        tbl.innerHTML =
          `<thead><tr><th>${t("hof.col.hero", "Hero")}</th><th>${t("hof.col.depth", "Depth")}</th><th>${t("hof.col.turns", "Turns")}</th><th>${t("hof.col.score", "Score")}</th><th>${t("hof.col.outcome", "Outcome")}</th></tr></thead>` +
          `<tbody>${hof
            .slice(0, 5)
            .map((r) => renderHallOfFameRowHtml(r, 44))
            .join("")}</tbody>`;
        el.appendChild(tbl);
      }
    } else if (morgueTab === "vanquished") {
      const vHdr = document.createElement("div");
      vHdr.className = "morgue-section-hdr";
      vHdr.textContent = tf("info.vanquished_count", "Vanquished Creatures ({count})", {
        count: vanquished.total,
      });
      el.appendChild(vHdr);
      if (vanquished.entries.length === 0) {
        const p = document.createElement("p");
        p.className = "modal-subtitle";
        p.textContent = t("info.vanquished_run_empty", "No creatures were vanquished during this run.");
        el.appendChild(p);
      } else {
        const vBox = document.createElement("div");
        vBox.className = "morgue-inv-grid";
        for (const v of vanquished.entries) {
          const row = document.createElement("div");
          row.className = "morgue-vanq-row";
          const nm = document.createElement("span");
          const dispV = formatDisplayMonster(v.name);
          nm.textContent = dispV.text;
          if (dispV.hoverEn) nm.title = `English: ${dispV.hoverEn}`;
          if (shouldShowVanquishedCountBadge(v)) {
            const cnt = document.createElement("span");
            cnt.className = "pill pill-enchant";
            cnt.textContent = `×${v.count}`;
            row.append(nm, cnt);
          } else {
            row.appendChild(nm);
          }
          vBox.appendChild(row);
        }
        el.appendChild(vBox);
      }
    } else {
      if (!hasIntrinsicsOrConducts) {
        const p = document.createElement("p");
        p.className = "modal-subtitle";
        p.textContent = t(
          "morgue.no_intrinsics",
          "No final intrinsics or conducts were captured for this run."
        );
        el.appendChild(p);
      } else {
        const sheet = document.createElement("div");
        sheet.className = "stat-sheet morgue-stat-sheet";
        for (const sec of finalAttrSections) {
          const card = document.createElement("div");
          card.className = "stat-sheet-card";
          const st = document.createElement("div");
          st.className = "stat-sheet-hdr";
          st.textContent = formatDisplayAttrSectionTitle(sec.title);
          card.appendChild(st);
          const grid = document.createElement("div");
          grid.className = "stat-trait-list";
          for (const line of sec.items) {
            const pill = document.createElement("span");
            pill.className = "stat-trait-pill";
            pill.textContent = formatDisplayAttributeLine(line);
            if (isLocalized() && pill.textContent !== line) pill.title = enHintTitle(line);
            grid.appendChild(pill);
          }
          card.appendChild(grid);
          sheet.appendChild(card);
        }
        if (finalConducts.length > 0) {
          const card = document.createElement("div");
          card.className = "stat-sheet-card";
          const st = document.createElement("div");
          st.className = "stat-sheet-hdr";
          st.textContent = t("morgue.conducts_hdr", "Voluntary Conducts & Achievements");
          card.appendChild(st);
          const grid = document.createElement("div");
          grid.className = "stat-trait-list";
          for (const c of finalConducts) {
            if (/^[A-Za-z][A-Za-z\s]{2,32}:$/.test(c)) continue;
            const pill = document.createElement("span");
            pill.className = "stat-trait-pill";
            pill.textContent = formatDisplayConductLine(c);
            if (isLocalized() && pill.textContent !== c) pill.title = enHintTitle(c);
            grid.appendChild(pill);
          }
          card.appendChild(grid);
          sheet.appendChild(card);
        }
        if (finalGenocided.length > 0) {
          const card = document.createElement("div");
          card.className = "stat-sheet-card";
          const st = document.createElement("div");
          st.className = "stat-sheet-hdr";
          st.textContent = t("morgue.genocided_hdr", "Genocided Species");
          card.appendChild(st);
          const grid = document.createElement("div");
          grid.className = "stat-trait-list";
          for (const g of finalGenocided) {
            const pill = document.createElement("span");
            pill.className = "pill pill-cursed";
            const dispG = formatDisplayMonster(g);
            pill.textContent = dispG.text;
            if (dispG.hoverEn) pill.title = `English: ${dispG.hoverEn}`;
            grid.appendChild(pill);
          }
          card.appendChild(grid);
          sheet.appendChild(card);
        }
        el.appendChild(sheet);
      }
    }

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const replayBtn = document.createElement("button");
    replayBtn.id = "btn-morgue-replay";
    replayBtn.textContent = t("morgue.replay_btn", "Replay & Export MP4");
    replayBtn.onclick = () => showReplayModal(renderMorgueModal);
    const copyBtn = document.createElement("button");
    copyBtn.textContent = ascended
      ? t("morgue.copy_ascension", "Copy Ascension Record")
      : t("morgue.copy", "Copy Morgue Report");
    copyBtn.onclick = () => {
      navigator.clipboard?.writeText(morgueText).catch(() => {});
      copyBtn.textContent = t("morgue.copied", "Copied!");
    };
    const againBtn = document.createElement("button");
    againBtn.className = "active";
    againBtn.textContent = t("morgue.new_game", "New Descent");
    againBtn.onclick = () => showStartModal();
    actions.append(replayBtn, copyBtn, againBtn);
    el.appendChild(actions);
    });
  renderMorgueModal();
}

function showSaveExportModal(savedFiles: Record<string, Uint8Array>): void {
  showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("save.title", "Run Saved Safely");
    el.appendChild(h);

    const p = document.createElement("p");
    p.className = "modal-subtitle";
    p.textContent = t(
      "save.body",
      "Your NetHack 5.0.1 run is stored in browser IndexedDB. Download a portable .nhsav backup to transfer devices or guard against browser storage cleanup."
    );
    el.appendChild(p);

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const dl = document.createElement("button");
    dl.className = "active";
    dl.textContent = t("save.download", "Download .nhsav Backup");
    dl.onclick = () => {
      const payload: Record<string, string> = {};
      for (const [k, u8] of Object.entries(savedFiles)) {
        let bin = "";
        for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
        payload[k] = btoa(bin);
      }
      const blob = new Blob(
        [JSON.stringify({ engine: "NetHack-5.0.1", hero: activeHeroName, files: payload })],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeHeroName}.nhsav`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const resume = document.createElement("button");
    resume.textContent = t("save.resume", "Resume Saved Run");
    resume.onclick = () => {
      skipEndgameMessagePause = false;
      awaitingPossessionCapture = false;
      collectingIdentifiedMorgue = false;
      hideModal();
      void replayRecorder.restoreFromIndexedDb(activeHeroName);
      session.start(["-u", activeHeroName]);
    };

    const replayBtn = document.createElement("button");
    replayBtn.textContent = t("morgue.replay_btn", "Replay & Export MP4");
    replayBtn.onclick = () => showReplayModal(() => showSaveExportModal(savedFiles));

    const newRun = document.createElement("button");
    newRun.textContent = t("save.new_game", "New Game");
    newRun.onclick = () => showStartModal();

    actions.append(newRun, replayBtn, dl, resume);
    el.appendChild(actions);
  });
}

function showControlsGuideModal(): void {
  showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("guide.title", "Controls & Quick Guide");
    el.appendChild(h);

    const grid = document.createElement("div");
    grid.className = "controls-guide-grid";

    const addSection = (title: string, rows: ReadonlyArray<[string, string]>) => {
      const card = document.createElement("div");
      card.className = "stat-sheet-card";
      const hdr = document.createElement("div");
      hdr.className = "stat-sheet-hdr";
      hdr.textContent = title;
      card.appendChild(hdr);
      for (const [k, desc] of rows) {
        const r = document.createElement("div");
        r.className = "controls-guide-row";
        r.innerHTML = `<span class="controls-guide-key">${k}</span><span>${desc}</span>`;
        card.appendChild(r);
      }
      grid.appendChild(card);
    };

    addSection(t("guide.sec.modern", "Modern Controls"), [
      [t("guide.row.wasd.k", "WASD / Arrows"), t("guide.row.wasd.v", "Move & melee attack")],
      [t("guide.row.diag.k", "Home / PgUp / End / PgDn"), t("guide.row.diag.v", "Move diagonally")],
      [t("guide.row.space.k", "Space / Enter"), t("guide.row.space.v", "Run context action or wait")],
      [t("guide.row.tab.k", "Tab"), t("guide.row.tab.v", "Switch actions & buttons")],
      [t("guide.row.palette.k", "Q / /"), t("guide.row.palette.v", "Command palette")],
      [t("guide.row.bag.k", "E"), t("guide.row.bag.v", "Visual Bag")],
      [t("guide.row.explore.k", "F / R / ."), t("guide.row.explore.v", "Auto-Explore / Search / Wait")],
    ]);

    addSection(t("guide.sec.mouse", "Mouse & Touch"), [
      [t("guide.row.click.k", "Click / Tap tile"), t("guide.row.click.v", "Walk, attack, or open door")],
      [t("guide.row.rclick.k", "Right-click / Long-press"), t("guide.row.rclick.v", "Tile context actions")],
      [t("guide.row.hover.k", "Hover tile"), t("guide.row.hover.v", "Inspect monster HP & loot")],
      [t("guide.row.zoom.k", "- / + · Pinch"), t("guide.row.zoom.v", "Zoom map")],
      [t("guide.row.pad.k", "Pad button"), t("guide.row.pad.v", "Mobile 8-way thumb D-pad")],
      [t("guide.row.classic.k", "Keys: Classic"), t("guide.row.classic.v", "Classic vi-keys & a–z slots")],
    ]);

    el.appendChild(grid);

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const encBtn = document.createElement("button");
    encBtn.textContent = t("guide.enc_btn", "Symbol Encyclopedia");
    encBtn.onclick = () => {
      hideModal();
      session.sendKey("/");
    };
    const closeBtn = document.createElement("button");
    closeBtn.className = "active";
    closeBtn.textContent = t("modal.close", "Close");
    closeBtn.onclick = () => hideModal();
    actions.append(encBtn, closeBtn);
    el.appendChild(actions);
  });
}

function showStartModal(notice?: string): void {
  clearAllWorldBubbles();
  resetContextHints();
  floorBarEl.classList.add("hidden");
  lowHpVignetteEl.classList.add("hidden");
  if (!self.crossOriginIsolated) {
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = t("error.coi_title", "Cross-Origin Isolation Required");
      el.appendChild(h);
      const p = document.createElement("p");
      p.className = "modal-subtitle";
      p.textContent = t(
        "error.coi_body",
        "SharedArrayBuffer is unavailable because Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy headers are missing."
      );
      el.appendChild(p);
    });
    return;
  }

  showModal((el) => {
    const hdrRow = document.createElement("div");
    hdrRow.className = "start-modal-hdr";
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("start.title", "NetHack 5.0.1 · WebGL2 Shader-Core Edition");
    hdrRow.appendChild(h);

    const langBar = document.createElement("div");
    langBar.id = "start-lang-switcher";
    langBar.className = "lang-switcher";
    langBar.setAttribute("role", "group");
    langBar.setAttribute("aria-label", t("start.lang_aria", "Language"));
    for (const loc of getSupportedLocales()) {
      const lb = document.createElement("button");
      lb.id = `btn-start-lang-${loc.code}`;
      lb.textContent = loc.shortLabel;
      lb.classList.toggle("active", getLocale() === loc.code);
      lb.onclick = () => {
        void setLocale(loc.code).then(() => showStartModal(notice));
      };
      langBar.appendChild(lb);
    }
    hdrRow.appendChild(langBar);
    el.appendChild(hdrRow);

    const p = document.createElement("p");
    p.className = "modal-subtitle";
    p.textContent =
      notice ||
      t(
        "start.subtitle",
        "Tap or click anywhere to move, attack, or open doors. Right-click or long-press any tile for context action bubbles. Classic keyboard shortcuts also work anytime."
      );
    el.appendChild(p);

    const nameInput = document.createElement("input");
    nameInput.className = "modal-input";
    nameInput.value = activeHeroName;
    nameInput.placeholder = t("start.hero_placeholder", "Hero name");
    el.appendChild(nameInput);

    const grid = document.createElement("div");
    grid.className = "role-grid";
    const atlas = renderer.getAtlasMeta();
    for (const r of STARTER_ROLES) {
      const btn = document.createElement("button");
      btn.className = "role-btn";
      if (isLocalized()) btn.title = enHintTitle(`${r.role} (${r.race} · ${r.tag})`);
      const roleTid = findTileIdByName(atlas, r.spriteLookup || r.role);
      if (roleTid !== null) {
        btn.appendChild(makeTileSpriteEl(roleTid, atlas));
      }
      const txt = document.createElement("div");
      txt.className = "role-btn-text";
      txt.innerHTML = `<strong>${tRoleName(r.role)}</strong><span>${tRaceName(r.race)} · ${tRoleTag(r.tag)}</span>`;
      btn.appendChild(txt);
      btn.onclick = () => {
        const isWizardQA = new URLSearchParams(window.location.search).get("wizard") === "1";
        activeHeroName = isWizardQA ? "root" : nameInput.value.trim() || "Astrid";
        activeHeroRaceRole = `${r.race} ${r.role}`;
        skipEndgameMessagePause = false;
        awaitingPossessionCapture = false;
        collectingIdentifiedMorgue = false;
        hideModal();
        replayRecorder.reset(activeHeroName);
        const argv = isWizardQA
          ? ["-D", "-u", "root", "-p", r.role, "-r", r.race, "-@"]
          : ["-u", activeHeroName, "-p", r.role, "-r", r.race, "-@"];
        session.start(argv, pendingImportFiles);
        pendingImportFiles = undefined;
      };
      grid.appendChild(btn);
    }
    el.appendChild(grid);

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const importInput = document.createElement("input");
    importInput.type = "file";
    importInput.accept = ".nhsav,application/json";
    importInput.className = "hidden";
    importInput.onchange = async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const parsed = JSON.parse(await file.text()) as {
        hero?: string;
        files: Record<string, string>;
      };
      const files: Record<string, Uint8Array> = {};
      for (const [k, b64] of Object.entries(parsed.files)) {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        files[k] = u8;
      }
      activeHeroName = parsed.hero || activeHeroName;
      skipEndgameMessagePause = false;
      awaitingPossessionCapture = false;
      collectingIdentifiedMorgue = false;
      hideModal();
      replayRecorder.heroName = activeHeroName;
      void replayRecorder.restoreFromIndexedDb(activeHeroName);
      session.start(["-u", activeHeroName], files);
    };

    const importBtn = document.createElement("button");
    importBtn.textContent = t("start.import", "Import .nhsav");
    importBtn.onclick = () => importInput.click();

    const replayBtn = document.createElement("button");
    replayBtn.id = "btn-watch-replay";
    replayBtn.textContent = t("start.replay", "Watch Replay");
    replayBtn.onclick = () => {
      void replayRecorder.restoreFromIndexedDb().then(() => showReplayModal(() => showStartModal()));
    };

    const hofEntries = loadHallOfFame();
    let hofBtn: HTMLButtonElement | null = null;
    if (hofEntries.length > 0) {
      hofBtn = document.createElement("button");
      hofBtn.id = "btn-hall-of-fame";
      hofBtn.textContent = t("start.hof", "Hall of Fame");
      hofBtn.onclick = () => showHallOfFameModal(() => showStartModal());
    }

    const resumeBtn = document.createElement("button");
    resumeBtn.textContent = t("start.resume", "Resume Browser Save");
    resumeBtn.onclick = () => {
      activeHeroName = nameInput.value.trim() || "Astrid";
      skipEndgameMessagePause = false;
      awaitingPossessionCapture = false;
      collectingIdentifiedMorgue = false;
      hideModal();
      replayRecorder.heroName = activeHeroName;
      void replayRecorder.restoreFromIndexedDb(activeHeroName);
      session.start(["-u", activeHeroName]);
    };

    if (hofBtn) {
      actions.append(importInput, importBtn, replayBtn, hofBtn, resumeBtn);
    } else {
      actions.append(importInput, importBtn, replayBtn, resumeBtn);
    }
    el.appendChild(actions);
  });
}

// =========================================================================
// Dock Controls & Standalone Settings Modal
// =========================================================================

function setMode(m: RenderMode): void {
  renderer.mode = m;
  document.getElementById("btn-mode-crt")?.classList.toggle("active", m === "crt");
  document.getElementById("btn-mode-clean")?.classList.toggle("active", m === "clean");
  document.getElementById("btn-mode-ascii")?.classList.toggle("active", m === "ascii");
}

function applyStaticLocaleChrome(): void {
  const loc = getLocale();
  document.documentElement.lang = loc;
  for (const cls of Array.from(document.body.classList)) {
    if (cls.startsWith("lang-")) document.body.classList.remove(cls);
  }
  if (loc !== "en") document.body.classList.add(`lang-${loc}`);
  document.title = t("app.title", "NetHack 5.0.1 · WebGL2 Edition");

  const setText = (sel: string, text: string) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = text;
  };
  setText("#btn-log-toggle > span:first-child", t("hud.log", "Log"));
  setText("#msg-panel .drawer-hdr > span", t("hud.chronicle", "Event Chronicle"));
  setText("#btn-log-copy", t("hud.copy", "Copy"));
  setText("#btn-atlas", t("hud.atlas", "Atlas"));
  setText("#btn-mobile-atlas", t("hud.atlas", "Atlas"));
  setText("#btn-recenter-cam", `◎ ${t("hud.recenter", "Center")}`);
  setText("#inv-drawer .drawer-hdr > span", t("hud.inventory", "Inventory"));
  setText("#actions-deck .drawer-hdr > span", t("hud.actions_title", "Dungeon Actions"));
  actionsFilterEl.placeholder = t("hud.actions_placeholder", "Type an action and press Enter...");
  setText("#btn-hero-sheet", t("hud.gear", "Gear"));
  setText("#hunger-pill .bar-label.food", t("hud.food", "Food"));
  setText("#btn-quick-eat", t("hud.eat", "Eat"));
  setText("#btn-actions", t("hud.dock.actions", "Actions"));
  setText("#btn-explore", t("hud.dock.explore", "Explore"));
  setText("#btn-inv", t("hud.dock.bag", "Bag"));
  setText("#btn-save", t("hud.dock.save", "Save"));
  setText("#btn-settings", t("hud.dock.settings", "Settings"));
  setText('button[data-coop-mode="observe"]', t("coop.observe", "Observe"));
  setText('button[data-coop-mode="suggest"]', t("coop.suggest", "Suggest"));
  setText('button[data-coop-mode="coplay"]', t("coop.coplay", "Co-Play"));
  setText("#btn-coop-accept", t("coop.accept", "Accept"));
  setText("#btn-coop-dismiss", t("coop.dismiss", "Dismiss"));
  if (coopSugTitleEl && !activeCoopSuggestion) {
    coopSugTitleEl.textContent = t("coop.suggestion", "AI Suggestion");
  }

  const setAttr = (sel: string, attr: string, val: string) => {
    const el = document.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  };
  setAttr("#threat-strip", "aria-label", t("chrome.threat_aria", "Visible Threats"));
  setAttr("#btn-log-toggle", "title", t("chrome.log_open", "Open Event Chronicle"));
  setAttr("#btn-log-copy", "title", t("chrome.log_copy", "Copy Event Chronicle"));
  setAttr("#minimap-canvas", "title", t("chrome.minimap_tip", "Click to open Dungeon Atlas & Stash Ledger"));
  setAttr("#btn-atlas", "title", t("chrome.atlas_tip", "Dungeon Branch Atlas & Stash Search"));
  setAttr("#btn-mobile-atlas", "title", t("chrome.atlas_tip", "Dungeon Branch Atlas & Stash Search"));
  setAttr("#btn-recenter-cam", "title", t("chrome.recenter_tip", "Center Camera on Hero"));
  setAttr(".zoom-pill", "aria-label", t("chrome.zoom_aria", "Map Zoom"));
  setAttr("#btn-zoom-out", "title", t("chrome.zoom_out", "Zoom Out Map (-)"));
  setAttr("#btn-zoom-in", "title", t("chrome.zoom_in", "Zoom In Map (+)"));
  setAttr("#coop-hud", "aria-label", t("chrome.coop_aria", "AI Co-op Bridge"));
  setAttr(".coop-modes", "aria-label", t("chrome.coop_modes_aria", "Co-op Permission Mode"));
  setAttr('button[data-coop-mode="observe"]', "title", t("chrome.coop_observe_tip", "Read-only tactical advisor"));
  setAttr(
    'button[data-coop-mode="suggest"]',
    "title",
    t("chrome.coop_suggest_tip", "AI highlights routes/actions for you to Accept or Dismiss")
  );
  setAttr(
    'button[data-coop-mode="coplay"]',
    "title",
    t("chrome.coop_coplay_tip", "Shared relay; any keypress or click immediately returns control to you")
  );
  setAttr("#btn-coop-off", "title", t("chrome.coop_off_tip", "Disconnect AI Co-op Bridge"));
  setAttr("#hero-title", "title", t("chrome.hero_title_tip", "Toggle Equipped Gear & Intrinsics"));
  setAttr("#btn-hero-sheet", "title", t("chrome.hero_sheet_tip", "Equipped Gear & Intrinsics"));
  setAttr("#touch-dpad", "aria-label", t("chrome.dpad_aria", "Touch Movement Pad"));
  const dpadTips: Array<[string, string]> = [
    ["y", "Move NW"],
    ["k", "Move N"],
    ["u", "Move NE"],
    ["h", "Move W"],
    [".", "Interact / Wait"],
    ["l", "Move E"],
    ["b", "Move SW"],
    ["j", "Move S"],
    ["n", "Move SE"],
  ];
  for (const [k, enTip] of dpadTips) {
    setAttr(`#touch-dpad button[data-dir="${k}"]`, "title", t(`chrome.dpad.${k}`, enTip));
  }
  setAttr("#btn-save", "title", t("chrome.save_tip", "Save & Export (.nhsav)"));
  setAttr("#btn-settings", "title", t("chrome.settings_tip", "Display, Controls, Audio & Touch Settings"));
  applyControlMode(controlMode);

  if (!session.running) {
    const startDlvl = formatDisplayLevel("Dlvl:1");
    dlvlBadgeEl.textContent = startDlvl;
    if (mobileDlvlBadgeEl) mobileDlvlBadgeEl.textContent = startDlvl;
    heroTitleEl.textContent = tRoleName("Valkyrie");
  }
}

onLocaleChange(() => {
  applyStaticLocaleChrome();
  renderHud();
  renderCoopHud();
  if (!actionsDeckEl.classList.contains("hidden")) buildActionsDeck();
});

function showSettingsModal(): void {
  hideContextBubble();
  closeActionsDeck();
  const touchDpadEl = document.getElementById("touch-dpad");

  const renderBody = (el: HTMLElement) => {
    el.innerHTML = "";
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("settings.title", "Settings");
    el.appendChild(h);

    const list = document.createElement("div");
    list.className = "settings-list";

    const makeRow = (
      label: string,
      desc: string,
      buttons: Array<{ text: string; active: boolean; id?: string; navigates?: boolean; onClick: () => void }>
    ) => {
      const row = document.createElement("div");
      row.className = "settings-row";
      const meta = document.createElement("div");
      meta.className = "settings-meta";
      const l = document.createElement("div");
      l.className = "settings-label";
      l.textContent = label;
      const d = document.createElement("div");
      d.className = "settings-desc";
      d.textContent = desc;
      meta.append(l, d);

      const seg = document.createElement("div");
      seg.className = "settings-seg";
      for (const spec of buttons) {
        const b = document.createElement("button");
        if (spec.id) b.id = spec.id;
        b.textContent = spec.text;
        if (spec.active) b.classList.add("active");
        b.onclick = () => {
          spec.onClick();
          if (!spec.navigates) renderBody(el);
        };
        seg.appendChild(b);
      }
      row.append(meta, seg);
      list.appendChild(row);
    };

    makeRow(
      t("settings.language", "Language"),
      t("settings.language_desc", "Switch UI, prompts, and combat log language (?lang=ko)."),
      getSupportedLocales().map((loc) => ({
        text: loc.nativeLabel,
        id: `btn-lang-${loc.code}`,
        active: getLocale() === loc.code,
        navigates: true,
        onClick: () => {
          void setLocale(loc.code).then(() => renderBody(el));
        },
      }))
    );

    makeRow(
      t("settings.controls", "Keyboard Controls"),
      t("settings.controls_desc", "Modern uses WASD + Space/Tab; Classic uses full NetHack hjkl keybinds."),
      [
        { text: t("settings.modern", "Modern"), id: "btn-keys-modern", active: controlMode === "modern", onClick: () => applyControlMode("modern") },
        { text: t("settings.classic", "Classic"), id: "btn-keys-classic", active: controlMode === "classic", onClick: () => applyControlMode("classic") },
      ]
    );

    makeRow(
      t("settings.visual", "Visual Style"),
      t("settings.visual_desc", "Switch between Shader-Core CRT, crisp pixel art, or Neo-ASCII."),
      [
        { text: "CRT", id: "btn-mode-crt", active: renderer.mode === "crt", onClick: () => setMode("crt") },
        { text: t("settings.clean", "Clean"), id: "btn-mode-clean", active: renderer.mode === "clean", onClick: () => setMode("clean") },
        { text: "ASCII", id: "btn-mode-ascii", active: renderer.mode === "ascii", onClick: () => setMode("ascii") },
      ]
    );

    makeRow(
      t("settings.sound", "Sound Effects"),
      t("settings.sound_desc", "Procedural dungeon sound effects for steps, combat, doors, and items."),
      [
        { text: t("settings.on", "On"), id: "btn-sfx-on", active: !audio.muted, onClick: () => audio.setMuted(false) },
        { text: t("settings.muted", "Muted"), id: "btn-sfx-muted", active: audio.muted, onClick: () => audio.setMuted(true) },
      ]
    );

    const dpadVisible = Boolean(touchDpadEl && !touchDpadEl.classList.contains("hidden"));
    makeRow(
      t("settings.dpad", "8-Way Touch D-Pad"),
      t("settings.dpad_desc", "On-screen directional pad for one-handed mobile or tablet play."),
      [
        {
          text: t("settings.hidden", "Hidden"),
          id: "btn-dpad-off",
          active: !dpadVisible,
          onClick: () => touchDpadEl?.classList.add("hidden"),
        },
        {
          text: t("settings.visible", "Visible"),
          id: "btn-dpad-on",
          active: dpadVisible,
          onClick: () => touchDpadEl?.classList.remove("hidden"),
        },
      ]
    );

    makeRow(
      t("settings.replay", "Replay & Video Export"),
      tf(
        "settings.replay_desc",
        "{count} turns in rolling buffer (up to {max}) · Watch or download client-side MP4.",
        {
          count: replayRecorder.frames.length.toLocaleString("en-US"),
          max: replayRecorder.maxFrames.toLocaleString("en-US"),
        }
      ),
      [
        {
          text: t("settings.replay_btn", "Replay Studio"),
          id: "btn-open-replay-studio",
          active: false,
          navigates: true,
          onClick: () => showReplayModal(() => showSettingsModal()),
        },
      ]
    );

    makeRow(
      t("settings.coop", "AI Co-op Bridge"),
      tf(
        "settings.coop_desc",
        "Share this live tab with an MCP agent (task mcp:coop). Status: {status}.",
        { status: tCoopStatus(coopClient.lastStatusText) }
      ),
      [
        { text: t("settings.coop_off", "Off"), id: "btn-coop-mode-off", active: coopClient.mode === "off", onClick: () => coopClient.setMode("off") },
        { text: t("settings.coop_observe", "Observe"), id: "btn-coop-mode-observe", active: coopClient.mode === "observe", onClick: () => coopClient.setMode("observe") },
        { text: t("settings.coop_suggest", "Suggest"), id: "btn-coop-mode-suggest", active: coopClient.mode === "suggest", onClick: () => coopClient.setMode("suggest") },
        { text: t("settings.coop_coplay", "Co-Play"), id: "btn-coop-mode-coplay", active: coopClient.mode === "coplay", onClick: () => coopClient.setMode("coplay") },
      ]
    );
    const coopUrlInput = document.createElement("input");
    coopUrlInput.id = "coop-ws-url-input";
    coopUrlInput.className = "settings-coop-url";
    coopUrlInput.type = "text";
    coopUrlInput.value = coopClient.url;
    coopUrlInput.placeholder = "ws://127.0.0.1:4176/coop";
    coopUrlInput.title = t(
      "settings.coop_url_tip",
      "Localhost WebSocket URL served by agent/coop-mcp-server.mjs"
    );
    coopUrlInput.onchange = () => coopClient.setUrl(coopUrlInput.value);
    list.lastElementChild?.querySelector(".settings-meta")?.appendChild(coopUrlInput);

    el.appendChild(list);

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const closeSettings = () => {
      if (!session.running) showStartModal();
      else hideModal();
    };
    const closeBtn = document.createElement("button");
    closeBtn.className = "active";
    closeBtn.textContent = t("settings.done", "Done");
    closeBtn.onclick = closeSettings;
    actions.appendChild(closeBtn);
    el.appendChild(actions);
    modalBackdropEl.onclick = (ev) => {
      if (ev.target === modalBackdropEl) closeSettings();
    };
  };

  showModal(renderBody);
}

function showReplayModal(returnTo?: () => void): void {
  hideContextBubble();
  closeActionsDeck();
  let playing = false;
  let speedMult = 1;
  let curIdx = Math.max(0, replayRecorder.frames.length - 1);
  let playTimer: number | null = null;
  let exporting = false;
  let abortCtrl: AbortController | null = null;
  const view = createReplaySessionView();

  const stopPreview = () => {
    playing = false;
    if (playTimer !== null) {
      window.clearTimeout(playTimer);
      playTimer = null;
    }
    replayPlaybackActive = false;
  };

  const renderBody = (el: HTMLElement) => {
    stopPreview();
    el.innerHTML = "";
    const frames = replayRecorder.frames;
    const plan = buildDirectorTimeline(frames, replayPacingMode, 30);

    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("replay.title", "Replay Studio & Video Export");
    el.appendChild(h);

    const summary = document.createElement("p");
    summary.className = "modal-subtitle";
    summary.textContent =
      frames.length > 0
        ? tf(
            "replay.summary_has",
            "{turns} continuous turns recorded for {hero} · Estimated {sec}s video ({frames} frames @ 30 fps).",
            {
              hero: replayRecorder.heroName,
              turns: frames.length,
              sec: plan.durationSec,
              frames: plan.totalVideoFrames,
            }
          )
        : t(
            "replay.summary_empty",
            "No turns recorded yet in this session. Play a few turns or load a .nhrep file to watch or export an MP4 video."
          );
    el.appendChild(summary);

    const previewWrap = document.createElement("div");
    previewWrap.className = "replay-preview-wrap";
    const previewCanvas = document.createElement("canvas");
    previewCanvas.className = "replay-preview-canvas";
    previewCanvas.width = 640;
    previewCanvas.height = 410;
    previewWrap.appendChild(previewCanvas);
    el.appendChild(previewWrap);

    const pCtx = previewCanvas.getContext("2d", { alpha: false })!;
    const drawPreviewAt = (idx: number) => {
      if (frames.length === 0) {
        pCtx.fillStyle = "#0a0d14";
        pCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
        pCtx.fillStyle = "#8a9bb8";
        pCtx.font = "14px sans-serif";
        pCtx.textAlign = "center";
        pCtx.fillText(
          t("replay.preview_empty", "Load a .nhrep file or play turns to preview continuous WebGL2 replay"),
          320,
          205
        );
        pCtx.textAlign = "left";
        return;
      }
      const clamped = Math.max(0, Math.min(frames.length - 1, idx));
      curIdx = clamped;
      const savedCamX = renderer.camX;
      const savedCamY = renderer.camY;
      const savedPanX = renderer.panX;
      const savedPanY = renderer.panY;
      const savedHover = renderer.hoverTile;
      const savedPath = renderer.activePath;
      replayPlaybackActive = true;
      try {
        reconstructSessionViewAt(frames, clamped, view, performance.now());
        const f = frames[clamped];
        renderer.camX = f.heroX;
        renderer.camY = f.heroY;
        renderer.panX = 0;
        renderer.panY = 0;
        renderer.hoverTile = null;
        renderer.activePath = [];
        renderer.render(view as unknown as NetHackBrowserSession, performance.now());
        pCtx.fillStyle = "#0a0d14";
        pCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
        pCtx.drawImage(glCanvas, 0, 0, glCanvas.width, glCanvas.height, 0, 0, previewCanvas.width, previewCanvas.height);
        pCtx.drawImage(hudCanvas, 0, 0, hudCanvas.width, hudCanvas.height, 0, 0, previewCanvas.width, previewCanvas.height);
        const logSlice: string[] = [];
        for (let k = Math.max(0, clamped - 6); k <= clamped; k++) {
          if (frames[k].messages) logSlice.push(...frames[k].messages!);
        }
        drawReplayCinemaOverlay(
          pCtx,
          previewCanvas.width,
          previewCanvas.height,
          f,
          logSlice.slice(-4),
          f.caption ?? null,
          frames.length > 1 ? clamped / (frames.length - 1) : 1
        );
      } finally {
        renderer.camX = savedCamX;
        renderer.camY = savedCamY;
        renderer.panX = savedPanX;
        renderer.panY = savedPanY;
        renderer.hoverTile = savedHover;
        renderer.activePath = savedPath;
        if (!playing && !exporting) replayPlaybackActive = false;
      }
    };

    // Scrubber + playback controls
    const scrubRow = document.createElement("div");
    scrubRow.className = "replay-controls-row";

    const playBtn = document.createElement("button");
    playBtn.id = "btn-replay-play";
    const lblPlay = () => t("replay.play", "Play");
    const lblPause = () => t("replay.pause", "Pause");
    playBtn.textContent = lblPlay();
    playBtn.disabled = frames.length === 0;

    const speedBtn = document.createElement("button");
    speedBtn.textContent = `${speedMult}×`;
    speedBtn.onclick = () => {
      speedMult = speedMult === 1 ? 2 : speedMult === 2 ? 4 : 1;
      speedBtn.textContent = `${speedMult}×`;
    };

    const slider = document.createElement("input");
    slider.type = "range";
    slider.className = "replay-slider";
    slider.min = "0";
    slider.max = String(Math.max(0, frames.length - 1));
    slider.value = String(curIdx);
    slider.disabled = frames.length === 0;

    const frameBadge = document.createElement("span");
    frameBadge.className = "replay-frame-badge";
    const updateBadge = () => {
      const f = frames[curIdx];
      frameBadge.textContent = f
        ? tf("replay.frame_badge", "T{turn} · {dlvl} ({cur}/{total})", {
            turn: f.turn,
            dlvl: formatDisplayLevel(f.dlvl),
            cur: curIdx + 1,
            total: frames.length,
          })
        : "0/0";
      slider.value = String(curIdx);
    };

    slider.oninput = () => {
      stopPreview();
      playBtn.textContent = lblPlay();
      drawPreviewAt(Number(slider.value));
      updateBadge();
    };

    const stepPlayback = () => {
      if (!playing || frames.length === 0) return;
      drawPreviewAt(curIdx);
      updateBadge();
      if (curIdx >= frames.length - 1) {
        stopPreview();
        playBtn.textContent = lblPlay();
        return;
      }
      const curBeat = frames[curIdx].beat;
      const baseMs = curBeat === "milestone" ? 750 : curBeat === "clutch" ? 500 : curBeat === "combat" ? 170 : curBeat === "rest" ? 45 : 105;
      curIdx++;
      playTimer = window.setTimeout(stepPlayback, Math.max(25, Math.round(baseMs / speedMult)));
    };

    playBtn.onclick = () => {
      if (playing) {
        stopPreview();
        playBtn.textContent = lblPlay();
        return;
      }
      if (curIdx >= frames.length - 1) curIdx = 0;
      playing = true;
      playBtn.textContent = lblPause();
      stepPlayback();
    };

    scrubRow.append(playBtn, speedBtn, slider, frameBadge);
    el.appendChild(scrubRow);

    // Pacing mode selector
    const pacingRow = document.createElement("div");
    pacingRow.className = "settings-row replay-pacing-row";
    const pMeta = document.createElement("div");
    pMeta.className = "settings-meta";
    const pLabel = document.createElement("div");
    pLabel.className = "settings-label";
    pLabel.textContent = t("replay.pacing_title", "Video Pacing");
    const pDesc = document.createElement("div");
    pDesc.className = "settings-desc";
    pDesc.textContent = t(
      "replay.pacing_desc",
      "Smart Pacing collapses rest spam and holds on bosses, artifacts, and low-HP moments."
    );
    pMeta.append(pLabel, pDesc);

    const pSeg = document.createElement("div");
    pSeg.className = "settings-seg";
    const modes: Array<{ id: ReplayPacingMode; label: string }> = [
      { id: "smart", label: t("replay.pacing.smart", "Smart Pacing") },
      { id: "realtime", label: t("replay.pacing.realtime", "Real-Time") },
      { id: "timelapse", label: t("replay.pacing.timelapse", "Fast Timelapse") },
    ];
    for (const m of modes) {
      const b = document.createElement("button");
      b.textContent = m.label;
      if (replayPacingMode === m.id) b.classList.add("active");
      b.onclick = () => {
        replayPacingMode = m.id;
        renderBody(el);
      };
      pSeg.appendChild(b);
    }
    pacingRow.append(pMeta, pSeg);
    el.appendChild(pacingRow);

    // Export status & progress bar
    const statusBox = document.createElement("div");
    statusBox.className = "replay-export-status hidden";
    const statusText = document.createElement("div");
    statusText.className = "replay-export-text";
    const progTrack = document.createElement("div");
    progTrack.className = "replay-prog-track";
    const progFill = document.createElement("div");
    progFill.className = "replay-prog-fill";
    progTrack.appendChild(progFill);
    statusBox.append(statusText, progTrack);
    el.appendChild(statusBox);

    // Hidden .nhrep file loader
    const loadInput = document.createElement("input");
    loadInput.type = "file";
    loadInput.accept = ".nhrep,.gz,.json,application/gzip,application/json";
    loadInput.className = "hidden";
    loadInput.onchange = async () => {
      const f = loadInput.files?.[0];
      if (!f) return;
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const parsed = await decodeReplayBytes(bytes);
        replayRecorder.loadReplayFile(parsed);
        curIdx = 0;
        renderBody(el);
      } catch (err) {
        statusBox.classList.remove("hidden");
        const errMsg = formatDisplayReplayError(err instanceof Error ? err.message : String(err));
        statusText.textContent = tf("replay.load_err", "Could not load replay: {err}", { err: errMsg });
      }
    };

    // Action footer
    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const loadBtn = document.createElement("button");
    loadBtn.textContent = t("replay.load_btn", "Load .nhrep");
    loadBtn.onclick = () => loadInput.click();

    const saveLogBtn = document.createElement("button");
    saveLogBtn.id = "btn-save-nhrep";
    saveLogBtn.textContent = t("replay.save_btn", "Save .nhrep");
    saveLogBtn.disabled = frames.length === 0;
    saveLogBtn.onclick = async () => {
      const { blob, ext } = await encodeReplayBlob(replayRecorder.toReplayFile());
      const slug = (replayRecorder.heroName || "nethack").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      triggerBlobDownload(blob, `${slug}-replay.${ext}`);
    };

    const exportBtn = document.createElement("button");
    exportBtn.id = "btn-export-mp4";
    exportBtn.className = "active";
    exportBtn.textContent = t("replay.export_btn", "Download MP4 Video");
    exportBtn.disabled = frames.length === 0;
    exportBtn.onclick = async () => {
      if (exporting) return;
      stopPreview();
      exporting = true;
      replayPlaybackActive = true;
      abortCtrl = new AbortController();
      exportBtn.disabled = true;
      statusBox.classList.remove("hidden");
      statusText.textContent = t("replay.init_encoder", "Initializing client-side H.264 encoder…");
      progFill.style.width = "2%";
      try {
        const res = await exportReplayVideo(frames, renderer, glCanvas, hudCanvas, {
          mode: replayPacingMode,
          fps: 30,
          signal: abortCtrl.signal,
          onProgress: (pct, detail) => {
            progFill.style.width = `${pct}%`;
            statusText.textContent = formatDisplayReplayProgress(detail);
          },
        });
        const slug = (replayRecorder.heroName || "nethack").toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const lastDlvl = (frames[frames.length - 1]?.dlvl || "run").toLowerCase().replace(/[^a-z0-9]+/g, "");
        const fname = `${slug}-${lastDlvl}-replay.${res.ext}`;
        triggerBlobDownload(res.blob, fname);
        const mb = (res.blob.size / (1024 * 1024)).toFixed(2);
        statusText.textContent = tf(
          "replay.downloaded",
          "Downloaded {fname} ({w}×{h}, {sec}s, {mb} MB, {codec})",
          { fname, w: res.width, h: res.height, sec: res.durationSec, mb, codec: res.codec }
        );
      } catch (err) {
        const errMsg = formatDisplayReplayError(err instanceof Error ? err.message : String(err));
        statusText.textContent = tf("replay.export_err", "Video export failed: {err}", { err: errMsg });
      } finally {
        exporting = false;
        replayPlaybackActive = false;
        exportBtn.disabled = frames.length === 0;
        drawPreviewAt(curIdx);
      }
    };

    const closeReplay = () => {
      abortCtrl?.abort();
      stopPreview();
      if (returnTo) returnTo();
      else if (!session.running) showStartModal();
      else hideModal();
    };

    const doneBtn = document.createElement("button");
    doneBtn.id = "btn-replay-done";
    doneBtn.textContent = t("settings.done", "Done");
    doneBtn.onclick = closeReplay;

    actions.append(loadInput, loadBtn, saveLogBtn, exportBtn, doneBtn);
    el.appendChild(actions);

    drawPreviewAt(curIdx);
    updateBadge();
    modalBackdropEl.onclick = (ev) => {
      if (ev.target === modalBackdropEl) closeReplay();
    };
  };

  showModal(renderBody);
}

document.getElementById("btn-settings")!.onclick = () => showSettingsModal();
btnHeroSheetEl.onclick = () => toggleHeroSheet();
heroTitleEl.onclick = () => toggleHeroSheet();
btnAtlasEl.onclick = () => showDungeonAtlasModal();
if (btnMobileAtlasEl) btnMobileAtlasEl.onclick = () => showDungeonAtlasModal();
if (btnRecenterCamEl) {
  btnRecenterCamEl.onclick = () => {
    renderer.recenterCamera();
    syncRecenterPill();
    btnRecenterCamEl.blur();
  };
}
minimapCanvas.onclick = () => showDungeonAtlasModal();
document.getElementById("btn-actions")!.onclick = () => toggleActionsDeck();
document.getElementById("btn-actions-close")!.onclick = () => closeActionsDeck();
// Blur HUD / dock buttons immediately after mouse click so Space/Enter never re-triggers them
for (const containerId of ["dock-panel", "top-left-bar", "minimap-panel"]) {
  document.getElementById(containerId)?.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement | null)?.closest("button");
    if (btn) btn.blur();
  });
}

document.addEventListener("mousedown", (e) => {
  if (actionsDeckEl.classList.contains("hidden")) return;
  const target = e.target as Node | null;
  if (!target) return;
  if (!actionsDeckEl.contains(target) && target !== document.getElementById("btn-actions") && !document.getElementById("btn-actions")!.contains(target)) {
    closeActionsDeck();
  }
});
document.getElementById("btn-explore")!.onclick = () =>
  executeContextAction({ id: "exp", label: "Explore", icon: "*", kind: "auto_explore" });
document.getElementById("btn-inv")!.onclick = () => openCenteredInventory();
document.getElementById("btn-inv-close")!.onclick = () => {
  expandedInvSlot = null;
  invDrawerEl.classList.add("hidden");
};
function enqueueAtomicPrefixedAction(seq: string): void {
  hideContextBubble();
  closeActionsDeck();
  clearActionQueue();
  clearPersistentBubbles();
  hpAtQueueStart = session.getHP()[0];
  for (let i = 0; i < seq.length; i++) {
    actionQueue.push({ type: "key", key: seq[i], atomic: i > 0 });
  }
  pumpActionQueue();
}

function triggerSearchTurn(): void {
  const seq = buildWaitOrSearchKeys("s", hasNearbyHostile(1));
  if (hasAtomicPendingStep(actionQueue) || shouldDeferPrefixedKey(actionQueue.length, seq)) return;
  clearPersistentBubbles();
  audio.playSearch();
  renderer.triggerSearchPulse(session.heroX, session.heroY);
  if (seq.length === 1) {
    session.sendKey(seq);
  } else {
    enqueueAtomicPrefixedAction(seq);
  }
}

function triggerWaitTurn(): void {
  const seq = buildWaitOrSearchKeys(".", hasNearbyHostile(1));
  if (hasAtomicPendingStep(actionQueue) || shouldDeferPrefixedKey(actionQueue.length, seq)) return;
  clearPersistentBubbles();
  if (seq.length === 1) {
    session.sendKey(seq);
  } else {
    enqueueAtomicPrefixedAction(seq);
  }
}

document.getElementById("btn-search")?.addEventListener("click", () => triggerSearchTurn());
document.getElementById("btn-wait")?.addEventListener("click", () => triggerWaitTurn());
const touchDpadEl = document.getElementById("touch-dpad");
const btnDpadEl = document.getElementById("btn-dpad");
btnDpadEl?.addEventListener("click", () => {
  if (!touchDpadEl) return;
  const opening = touchDpadEl.classList.contains("hidden");
  touchDpadEl.classList.toggle("hidden", !opening);
  btnDpadEl.classList.toggle("active", opening);
});
touchDpadEl?.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>("button[data-dir]");
  if (!btn || !session.currentReq) return;
  const dir = btn.dataset.dir || ".";
  if (directionPromptActive) {
    armZapDirection(dir);
    session.sendKey(dir);
    return;
  }
  if (dir === "." && session.currentReq.reqType === WEB_REQ.POSKEY && floorActionsList.length > 0) {
    const chosen = floorActionsList[floorActionIndex] || floorActionsList[0];
    executeContextAction(chosen.act);
    return;
  }
  clearPersistentBubbles();
  if (dir !== ".") {
    markMoveAttempt();
    const d = DIR_KEY_TO_DELTA[dir];
    if (d) {
      lastInteractedTile = { x: session.heroX + d[0], y: session.heroY + d[1] };
      const tgt = session.getCell(lastInteractedTile.x, lastInteractedTile.y);
      if (tgt && isCellHostile(tgt)) renderer.triggerHeroLunge(d[0], d[1]);
    }
  }
  session.sendKey(dir);
});
document.getElementById("btn-save")!.onclick = () => {
  clearPersistentBubbles();
  session.sendKey("S");
};
const ZOOM_STEPS = [1, 2, 3, 4];
function stepZoom(delta: number): void {
  let nearest = 0;
  let bestD = Infinity;
  ZOOM_STEPS.forEach((z, idx) => {
    const d = Math.abs(z - renderer.zoom);
    if (d < bestD) {
      bestD = d;
      nearest = idx;
    }
  });
  const next = Math.max(0, Math.min(ZOOM_STEPS.length - 1, nearest + delta));
  renderer.zoom = ZOOM_STEPS[next];
}
document.getElementById("btn-zoom-in")!.onclick = () => stepZoom(1);
document.getElementById("btn-zoom-out")!.onclick = () => stepZoom(-1);
btnLogToggleEl.onclick = () => {
  const opening = msgPanelEl.classList.contains("hidden");
  msgPanelEl.classList.toggle("hidden", !opening);
  btnLogToggleEl.classList.toggle("hidden", opening);
  if (opening) {
    unreadLogCount = 0;
    logUnreadEl.classList.add("hidden");
    msgLogEl.scrollTop = msgLogEl.scrollHeight;
  }
};
document.getElementById("btn-log-close")!.onclick = () => {
  msgPanelEl.classList.add("hidden");
  btnLogToggleEl.classList.remove("hidden");
};
const btnLogCopyEl = document.getElementById("btn-log-copy");
if (btnLogCopyEl) {
  btnLogCopyEl.onclick = () => {
    const lines = Array.from(msgLogEl.querySelectorAll<HTMLElement>(".msg-line"))
      .map((el) => el.textContent?.trim() || "")
      .filter(Boolean);
    const text = lines.join("\n");
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    const prev = btnLogCopyEl.textContent;
    btnLogCopyEl.textContent = t("hud.copied", "Copied!");
    window.setTimeout(() => {
      btnLogCopyEl.textContent = t("hud.copy", prev || "Copy");
    }, 1200);
  };
}
msgPanelEl.addEventListener("mousedown", (e) => {
  e.stopPropagation();
});
// Default Event Chronicle collapsed on portrait phones (< 640px) so the top map & threat strip stay unobstructed
if (window.innerWidth < 640) {
  msgPanelEl.classList.add("hidden");
  btnLogToggleEl.classList.remove("hidden");
}
btnQuickEatEl.onclick = () => {
  const invItems = parseInventoryItems(session.inventory);
  const safeFood = selectQuickBeltItems(invItems, activeHeroRaceRole).find((b) => b.id === "qb_eat");
  const fallbackFood = invItems.find((it) => it.category === "Food");
  const slot = safeFood?.item.slot ?? fallbackFood?.slot;
  executeContextAction({
    id: "quick_eat",
    label: "Eat",
    icon: "e",
    kind: "keys",
    keys: slot ? `e${slot}` : "e",
  });
};

// Click on minimap to auto-walk to that room!
minimapCanvas.addEventListener("click", (e) => {
  const rect = minimapCanvas.getBoundingClientRect();
  const tx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_COLS);
  const ty = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_ROWS);
  const snapped = snapToNearestWalkable(
    session.cells,
    { x: tx, y: ty },
    renderer.getAtlasMeta(),
    2
  );
  if (!snapped) return;
  executeContextAction({ id: "mini_walk", label: "Walk", icon: "", kind: "walk", targetX: snapped.x, targetY: snapped.y });
});

// =========================================================================
// Classic Keyboard + Mouse + Mobile Touch (Pinch-Zoom + Long-Press)
// =========================================================================

let lastUnboundKeyBubbleAt = 0;

window.addEventListener("keydown", (e) => {
  const inInput = (e.target as HTMLElement)?.tagName === "INPUT";
  if (!inInput) {
    interruptCoopOnHumanInput();
  }
  if (inInput) {
    if (isImeComposingCommit(e)) return;
    // Allow Escape / Tab / Arrow cycling inside standalone UI modals (Start, Dungeon Atlas Stash Search, etc.)
    const modalVisible = !modalBackdropEl.classList.contains("hidden");
    const standaloneModal = modalVisible && (!session.currentReq || session.currentReq.reqType === WEB_REQ.POSKEY);
    if (standaloneModal && e.key === "Escape") {
      e.preventDefault();
      const replayDone = modalCardEl.querySelector<HTMLButtonElement>("#btn-replay-done");
      if (replayDone) replayDone.click();
      else if (session.running) hideModal();
      return;
    }
    if (modalVisible && !session.currentReq && (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      (e.target as HTMLInputElement).blur();
      const delta = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
      cycleContainerFocus(modalCardEl, delta);
    } else if (modalVisible && !session.currentReq && e.key === "Enter") {
      e.preventDefault();
      const focused = modalCardEl.querySelector<HTMLButtonElement>("button.kbd-focus");
      focused?.click();
    }
    return;
  }

  // 1. Standalone / UI-only Modals (Start, Settings, Controls, Replay Studio, Dungeon Atlas, Misclick Guardrail, Morgue)
  const modalOpen = !modalBackdropEl.classList.contains("hidden");
  const req = session.currentReq;
  if (modalOpen && (!req || req.reqType === WEB_REQ.POSKEY)) {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (e.key === "Escape") {
      e.preventDefault();
      const replayDone = modalCardEl.querySelector<HTMLButtonElement>("#btn-replay-done");
      if (replayDone) {
        replayDone.click();
      } else if (session.running) {
        hideModal();
      }
      return;
    }
    if (activeTag === "INPUT" || activeTag === "TEXTAREA") {
      return;
    }
    if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const delta =
        e.key === "ArrowUp" || e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
      cycleContainerFocus(modalCardEl, delta);
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const focused =
        modalCardEl.querySelector<HTMLButtonElement>("button.kbd-focus") ||
        getFocusableButtons(modalCardEl)[0];
      focused?.click();
      return;
    }
    return;
  }

  // Close floating Hero Gear Sheet on Escape
  if (!heroSheetEl.classList.contains("hidden") && e.key === "Escape") {
    e.preventDefault();
    heroSheetEl.classList.add("hidden");
    btnHeroSheetEl.classList.remove("active");
    return;
  }

  // 2. Open World Context Bubble on the map (Tab / Arrows cycle, Space / Enter executes, Esc closes)
  if (activeContextTile && !contextBubbleEl.classList.contains("hidden")) {
    if (e.key === "Escape") {
      e.preventDefault();
      hideContextBubble();
      return;
    }
    if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const delta = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
      cycleContainerFocus(contextBubbleEl, delta);
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const focused =
        contextBubbleEl.querySelector<HTMLButtonElement>("button.kbd-focus") ||
        getFocusableButtons(contextBubbleEl)[0];
      focused?.click();
      return;
    }
  }

  // Never abort an in-flight atomic prefix follow-up (e.g. '.' or 's' right after 'm')
  if (hasAtomicPendingStep(actionQueue)) {
    e.preventDefault();
    return;
  }

  clearActionQueue();
  hideContextBubble();

  if (!req) return;

  // Resolve physical key fallback (e.code) when an OS IME (e.g. Korean 2-Set) emits "Process" or "ㄹ"
  const effKey = resolveEffectiveKey(e);
  const key = effKey.key;

  if (req.reqType === WEB_REQ.GETLIN) {
    const inp = modalCardEl.querySelector<HTMLInputElement>("input[type='text'], input:not([type])");
    if (e.key === "Escape") {
      e.preventDefault();
      session.sendLine("\x1b");
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      session.sendLine(inp ? inp.value : "");
      return;
    }
    if (inp && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      inp.focus();
    }
    return;
  }

  if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
    if (e.key === "Tab" || e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const delta =
        e.key === "ArrowUp" || e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
      cycleContainerFocus(modalCardEl, delta);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      session.sendKey(" ");
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const focused = modalCardEl.querySelector<HTMLButtonElement>("button.kbd-focus");
      if (focused) focused.click();
      else session.sendKey(" ");
    }
    return;
  }

  if (req.reqType === WEB_REQ.SELECT_MENU) {
    if (e.key === "Escape") {
      e.preventDefault();
      session.sendMenuCancel();
      return;
    }
    if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const delta =
        e.key === "ArrowUp" || e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey) ? -1 : 1;
      cycleContainerFocus(modalCardEl, delta);
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (req.arg1 === 0) {
        session.sendMenuSelection([]);
        return;
      }
      const focused =
        modalCardEl.querySelector<HTMLButtonElement>("button.kbd-focus") ||
        getFocusableButtons(modalCardEl)[0];
      if (req.arg1 === 2 && e.key === "Enter") {
        // Multi-select menu: Enter submits checked items (or selects the focused item if none checked)
        const confirmBtn = modalCardEl.querySelector<HTMLButtonElement>('button[data-multi-confirm="1"]');
        if (focused && !focused.classList.contains("menu-item-btn")) {
          focused.click();
          return;
        }
        const checkedCount = modalCardEl.querySelectorAll(".menu-item-btn.selected").length;
        if (checkedCount === 0 && focused && focused.classList.contains("menu-item-btn")) {
          focused.click();
        }
        if (confirmBtn) {
          confirmBtn.click();
          return;
        }
      }
      focused?.click();
      return;
    }
    const menu = session.menus.get(req.arg0);
    if ((controlMode === "classic" || key === "-") && menu && key.length === 1) {
      const match = menu.items.find((it) => it.id !== 0 && it.accel === key.charCodeAt(0));
      if (match) {
        e.preventDefault();
        if (req.arg1 === 2) {
          const rowBtn = modalCardEl.querySelector<HTMLButtonElement>(`button[data-menu-id="${match.id}"]`);
          if (rowBtn) {
            rowBtn.click();
            return;
          }
        }
        if (/^zap\b/i.test(match.text.trim())) markZapAttempt();
        session.sendMenuSelection([{ id: match.id, qty: -1 }]);
      }
    }
    return;
  }

  if (req.reqType === WEB_REQ.YN) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === "Escape") {
      e.preventDefault();
      pendingZapAttempt = null;
      session.sendKey("\x1b");
      return;
    }
    // When Direction Pad is active ("In what direction?"), allow Arrow keys and Modern WASD!
    if (directionPromptActive) {
      const dirArrows: Record<string, string> = {
        ArrowLeft: "h", ArrowDown: "j", ArrowUp: "k", ArrowRight: "l",
        Home: "y", PageUp: "u", End: "b", PageDown: "n",
      };
      if (dirArrows[key]) {
        e.preventDefault();
        armZapDirection(dirArrows[key]);
        session.sendKey(dirArrows[key]);
        return;
      }
      if (controlMode === "modern") {
        const wasdDir: Record<string, string> = { w: "k", a: "h", s: "j", d: "l", " ": "." };
        const mapped = wasdDir[key.toLowerCase()];
        if (mapped) {
          e.preventDefault();
          armZapDirection(mapped);
          session.sendKey(mapped);
          return;
        }
      }
    }
    // Unified Tab / Arrows + Space / Enter navigation across ALL YN dialog buttons (choices, item fallback, counts)
    const ynAllBtns = getFocusableButtons(modalCardEl);
    if (ynAllBtns.length > 0 && (key === "Tab" || key === "ArrowRight" || key === "ArrowLeft" || key === "ArrowDown" || key === "ArrowUp")) {
      e.preventDefault();
      const delta =
        key === "ArrowLeft" || key === "ArrowUp" || (key === "Tab" && e.shiftKey) ? -1 : 1;
      cycleContainerFocus(modalCardEl, delta);
      return;
    }
    if ((key === "Enter" || key === " ") && ynAllBtns.length > 0) {
      e.preventDefault();
      const focused =
        modalCardEl.querySelector<HTMLButtonElement>("button.kbd-focus") ||
        modalCardEl.querySelector<HTMLButtonElement>(".modal-actions button.active") ||
        ynAllBtns[0];
      focused?.click();
      return;
    }
    const defChar = req.arg0 ? String.fromCharCode(req.arg0) : "";
    if ((key === "Enter" || key === " ") && defChar) {
      e.preventDefault();
      session.sendKey(defChar);
      return;
    }
    if (key.length === 1) {
      const resp = req.str1 || "";
      if (resp.length > 0) {
        const hasUpper = /[A-Z]/.test(resp);
        const k = hasUpper ? key : key.toLowerCase();
        if (!resp.includes(k) && !(/[0-9]/.test(k) && resp.includes("#"))) {
          return;
        }
        e.preventDefault();
        if (isEndgameDisclosurePrompt(req.str0 || "")) {
          const isPossessionsPrompt = /possessions identified|what you had when you (?:died|quit)/i.test(
            req.str0 || ""
          );
          if (isPossessionsPrompt && k === "q") {
            awaitingPossessionCapture = true;
            collectingIdentifiedMorgue = true;
            session.sendKey("y");
            return;
          }
          if (isPossessionsPrompt && k === "y") {
            awaitingPossessionCapture = true;
            collectingIdentifiedMorgue = false;
            session.sendKey("y");
            return;
          }
        }
        if (/\bzap\b/i.test(req.str0 || "")) markZapAttempt();
        session.sendKey(k);
        return;
      }
      e.preventDefault();
      if (directionPromptActive) armZapDirection(key);
      else if (/\bzap\b/i.test(req.str0 || "")) markZapAttempt();
      session.sendKey(key);
    }
    return;
  }

  const arrowMap: Record<string, string> = {
    ArrowLeft: "h",
    ArrowDown: "j",
    ArrowUp: "k",
    ArrowRight: "l",
    Home: "y",
    PageUp: "u",
    End: "b",
    PageDown: "n",
  };
  // Record target tile when stepping with vi-keys or arrow keys so boulder/door failure bubbles anchor directly on that tile!
  const keyToDelta: Record<string, [number, number]> = {
    h: [-1, 0], l: [1, 0], k: [0, -1], j: [0, 1],
    y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
  };
  if (arrowMap[e.key]) {
    e.preventDefault();
    clearPersistentBubbles();
    markMoveAttempt();
    const d = keyToDelta[arrowMap[e.key]];
    if (d) {
      lastInteractedTile = { x: session.heroX + d[0], y: session.heroY + d[1] };
      const tgt = session.getCell(lastInteractedTile.x, lastInteractedTile.y);
      if (tgt && isCellHostile(tgt)) renderer.triggerHeroLunge(d[0], d[1]);
    }
    session.sendKey(arrowMap[e.key]);
    return;
  }
  if (e.key === "Tab" && req.reqType === WEB_REQ.POSKEY) {
    // Always trap Tab on the map so browser focus never drifts onto corner HUD buttons
    e.preventDefault();
    if (floorActionsList.length > 1) {
      const delta = e.shiftKey ? -1 : 1;
      floorActionIndex = (floorActionIndex + delta + floorActionsList.length) % floorActionsList.length;
      renderFloorContextBar();
    }
    return;
  }
  if (e.key === " " && req.reqType === WEB_REQ.POSKEY && !tileTargetMode && !directionPromptActive) {
    e.preventDefault();
    if (floorActionsList.length > 0) {
      const chosen = floorActionsList[floorActionIndex] || floorActionsList[0];
      executeContextAction(chosen.act);
    } else {
      triggerWaitTurn();
    }
    return;
  }
  if (e.key === "Escape") {
    e.preventDefault();
    if (!invDrawerEl.classList.contains("hidden")) {
      expandedInvSlot = null;
      invDrawerEl.classList.add("hidden");
      return;
    }
    if (!actionsDeckEl.classList.contains("hidden")) {
      closeActionsDeck();
      return;
    }
    clearPersistentBubbles();
    session.sendKey("\x1b");
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault();
    if (tileTargetMode) {
      // NetHack getpos() confirms the highlighted cursor tile with '.', not '\r'
      session.sendKey(".");
      return;
    }
    if (req.reqType === WEB_REQ.POSKEY && !tileTargetMode && !directionPromptActive && floorActionsList.length > 0) {
      const chosen = floorActionsList[floorActionIndex] || floorActionsList[0];
      executeContextAction(chosen.act);
      return;
    }
    session.sendKey("\r");
    return;
  }
  if (e.ctrlKey && key.length === 1) {
    const code = key.toLowerCase().charCodeAt(0) - 96;
    if (code >= 1 && code <= 26) {
      e.preventDefault();
      clearPersistentBubbles();
      session.sendKey(code);
    }
    return;
  }

  // Modern Web-Native Keyboard System (WASD + Arrows move, Space = context action, Tab = cycle,
  // E/I = Bag, Q = Actions, F = Explore, R = Search, 1-4 = Quick-Belt)
  if (controlMode === "modern" && !e.metaKey && !e.altKey && req.reqType === WEB_REQ.POSKEY && !tileTargetMode) {
    const low = key.toLowerCase();
    const wasdMap: Record<string, string> = { w: "k", a: "h", s: "j", d: "l" };
    if (wasdMap[low]) {
      e.preventDefault();
      clearPersistentBubbles();
      markMoveAttempt();
      const d = keyToDelta[wasdMap[low]];
      if (d) {
        lastInteractedTile = { x: session.heroX + d[0], y: session.heroY + d[1] };
        const tgt = session.getCell(lastInteractedTile.x, lastInteractedTile.y);
        if (tgt && isCellHostile(tgt)) renderer.triggerHeroLunge(d[0], d[1]);
      }
      session.sendKey(wasdMap[low]);
      return;
    }
    if (low === "e" || low === "i") {
      e.preventDefault();
      openCenteredInventory();
      return;
    }
    if (key === "?") {
      e.preventDefault();
      showControlsGuideModal();
      return;
    }
    if (low === "q" || key === "/") {
      e.preventDefault();
      toggleActionsDeck();
      return;
    }
    if (low === "f") {
      e.preventDefault();
      executeContextAction({ id: "exp", label: "Explore", icon: "*", kind: "auto_explore" });
      return;
    }
    if (low === "r") {
      e.preventDefault();
      triggerSearchTurn();
      return;
    }
    if (key === ".") {
      e.preventDefault();
      triggerWaitTurn();
      return;
    }
    if (key >= "1" && key <= "4") {
      const idx = Number(key) - 1;
      if (quickBeltActions[idx]) {
        e.preventDefault();
        quickBeltActions[idx]();
      }
      return;
    }
    if (key.length === 1 && !e.ctrlKey) {
      const nowMs = performance.now();
      if (nowMs - lastUnboundKeyBubbleAt > 850) {
        lastUnboundKeyBubbleAt = nowMs;
        const msg =
          effKey.isNonAscii && !effKey.mappedFromIme
            ? "Switch to English keyboard or press / for Actions."
            : `Key "${key}" is not bound in Modern mode. Press / for Actions or ? for Controls.`;
        pushSyntheticHeroBubble(msg, "lore");
      }
    }
    return;
  }

  if (!e.metaKey && !e.altKey && key.length === 1) {
    const cc = key.charCodeAt(0);
    if (cc < 0x20 || cc > 0x7e) {
      const nowMs = performance.now();
      if (nowMs - lastUnboundKeyBubbleAt > 850) {
        lastUnboundKeyBubbleAt = nowMs;
        pushSyntheticHeroBubble("Switch to English keyboard or press / for Actions.", "lore");
      }
      return;
    }
    e.preventDefault();
    clearPersistentBubbles();
    const d = keyToDelta[key];
    if (d) {
      markMoveAttempt();
      lastInteractedTile = { x: session.heroX + d[0], y: session.heroY + d[1] };
      const tgt = session.getCell(lastInteractedTile.x, lastInteractedTile.y);
      if (tgt && isCellHostile(tgt)) renderer.triggerHeroLunge(d[0], d[1]);
    } else if (key === "s") {
      audio.playSearch();
      renderer.triggerSearchPulse(session.heroX, session.heroY);
    }
    session.sendKey(key);
  }
});

function handleSmartTileClick(tx: number, ty: number): void {
  lastInteractedTile = { x: tx, y: ty };
  // Native getpos() map-tile targeting mode (Teleport Control, Jump, Polearm, Name Monster, Far-Look ';', Pay!)
  if (tileTargetMode) {
    session.sendPosClick(tx, ty, 1);
    return;
  }
  // If NetHack is waiting for a direction ("In what direction?"), clicking ANY tile aims along that vector!
  if (directionPromptActive) {
    const dir = tx === session.heroX && ty === session.heroY
      ? "."
      : deltaToDirKey(tx - session.heroX, ty - session.heroY);
    if (dir) {
      armZapDirection(dir);
      session.sendKey(dir);
    }
    return;
  }

  if (!session.currentReq || session.currentReq.reqType !== WEB_REQ.POSKEY) return;
  const cell = session.getCell(tx, ty);
  const dx = tx - session.heroX;
  const dy = ty - session.heroY;
  const dist = Math.max(Math.abs(dx), Math.abs(dy));

  // Allow clicking on Hero or adjacent tiles even when blind (unseen tiles!)
  if (!cell || (!cell.seen && dist > 1)) return;

  // If context bubble was open, dismiss it first
  if (activeContextTile) {
    hideContextBubble();
    return;
  }

  const meta = renderer.getAtlasMeta();

  // Clicking on Hero tile opens Hero Context Action Bubble (zero keyboard!)
  if (dist === 0) {
    showContextBubble(
      buildTileContextActions(
        cell,
        session.heroX,
        session.heroY,
        meta,
        session.heroTelem?.terrainTyp,
        session.heroTelem?.terrainFlags ?? 0
      )
    );
    return;
  }

  const fgName = cell.fgTile !== WEB_TILE_NONE ? meta?.tiles[cell.fgTile]?.name.toLowerCase() || "" : "";

  // Smart default: clicking a closed door opens it (or unlocks/kicks if already discovered locked!)
  if (fgName.includes("closed door")) {
    const isKnownLocked = knownLockedDoors.has(`${session.levelEpoch}:${tx},${ty}`);
    if (isKnownLocked) {
      const unlockTool = findUnlockToolSlot(parseInventoryItems(session.inventory));
      if (unlockTool) {
        executeContextAction({
          id: "smart_unlock",
          label: "Unlock Door",
          icon: "a",
          kind: "walk_then_dir",
          keys: `a${unlockTool.slot}`,
          ynAuto: { match: /unlock it/i, key: "y" },
          targetX: tx,
          targetY: ty,
        });
      } else {
        executeContextAction({
          id: "smart_kick",
          label: "Kick Door",
          icon: "K",
          kind: "walk_then_dir",
          keys: "\x04",
          targetX: tx,
          targetY: ty,
        });
      }
      return;
    }
    executeContextAction({
      id: "smart_open",
      label: "Open Door",
      icon: "o",
      kind: "walk_then_dir",
      keys: "o",
      targetX: tx,
      targetY: ty,
    });
    return;
  }

  // Smart default: clicking a fountain or altar opens its context action bubble!
  if (fgName.includes("fountain") || fgName.includes("altar") || fgName.includes("sink")) {
    showContextBubble(buildTileContextActions(cell, session.heroX, session.heroY, meta));
    return;
  }

  const proceedWalkOrStep = () => {
    if (dist === 1) {
      const isDiag = Math.abs(dx) === 1 && Math.abs(dy) === 1;
      if (
        isDiag &&
        !isCellHostile(cell) &&
        (isDoorCell(session.cells, session.heroX, session.heroY, meta) ||
          isDoorCell(session.cells, tx, ty, meta))
      ) {
        const detour = findPathAStar(
          session.cells,
          { x: session.heroX, y: session.heroY },
          { x: tx, y: ty },
          meta,
          false,
          shouldForbidDiagonalSqueeze(meta)
        );
        if (detour.length > 0) {
          clearActionQueue();
          clearPersistentBubbles();
          renderer.activePath = detour;
          actionQueue.push({ type: "path", points: detour, stopOnHostile: true });
          pumpActionQueue();
          return;
        }
      }
      const dir = deltaToDirKey(dx, dy);
      if (dir) {
        clearActionQueue();
        clearPersistentBubbles();
        markMoveAttempt();
        lastInteractedTile = { x: tx, y: ty };
        if (isCellHostile(cell)) renderer.triggerHeroLunge(Math.sign(dx), Math.sign(dy));
        session.sendKey(dir);
      }
      return;
    }
    executeContextAction({
      id: "smart_walk",
      label: "Walk",
      icon: ">",
      kind: "walk",
      targetX: tx,
      targetY: ty,
    });
  };

  // Misclick guardrail: confirm before walking directly onto a visible trap, pit, or liquid hazard
  const hazardTile = resolveCellHazardTile(cell, meta);
  const rawTileName = hazardTile?.rawName
    ? formatTileDisplayName(hazardTile.rawName, hazardTile.tileId)
    : "Trap";
  const hazardWarn = checkMapClickHazard(
    rawTileName,
    hazardTile?.kind ?? null,
    isHeroLevitating(session.condMask)
  );
  if (hazardWarn && !isCellHostile(cell)) {
    showMisclickConfirmModal(hazardWarn, proceedWalkOrStep);
    return;
  }

  proceedWalkOrStep();
}

function showMisclickConfirmModal(warn: MisclickWarning, onConfirm: () => void): void {
  const dispWarn = formatDisplayMisclickWarning(warn);
  showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = dispWarn.title;
    el.appendChild(h);

    const p = document.createElement("p");
    p.className = "modal-subtitle";
    p.textContent = dispWarn.body;
    el.appendChild(p);

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const cancelBtn = document.createElement("button");
    cancelBtn.className = "active";
    cancelBtn.textContent = t("modal.cancel", "Cancel");
    cancelBtn.onclick = () => hideModal();
    const goBtn = document.createElement("button");
    goBtn.textContent = dispWarn.confirmLabel;
    goBtn.onclick = () => {
      hideModal();
      onConfirm();
    };
    actions.append(cancelBtn, goBtn);
    el.appendChild(actions);
  });
}

function handleContextTileRequest(clientX: number, clientY: number): void {
  const t = renderer.screenToTile(clientX, clientY);
  const cell = session.getCell(t.x, t.y);
  if (!cell || !cell.seen) return;
  actionsDeckEl.classList.add("hidden");
  const isKnownLocked = knownLockedDoors.has(`${session.levelEpoch}:${t.x},${t.y}`);
  const unlockTool = isKnownLocked ? findUnlockToolSlot(parseInventoryItems(session.inventory)) : null;
  showContextBubble(
    buildTileContextActions(
      cell,
      session.heroX,
      session.heroY,
      renderer.getAtlasMeta(),
      session.heroTelem?.terrainTyp,
      session.heroTelem?.terrainFlags ?? 0,
      isKnownLocked,
      unlockTool
    )
  );
}

// Hover tooltip auto-hide timeout so stationary cursors never block the dungeon view
let tooltipHideTimer: number | null = null;

function hideTileTooltip(): void {
  if (tooltipHideTimer !== null) {
    window.clearTimeout(tooltipHideTimer);
    tooltipHideTimer = null;
  }
  tooltipEl.classList.add("hidden");
}

function scheduleTooltipAutoHide(ms: number): void {
  if (tooltipHideTimer !== null) window.clearTimeout(tooltipHideTimer);
  tooltipHideTimer = window.setTimeout(() => {
    tooltipHideTimer = null;
    tooltipEl.classList.add("hidden");
  }, ms);
}

let lastHoverPathKey = "";

glCanvas.addEventListener("mousemove", (e) => {
  const tile = renderer.screenToTile(e.clientX, e.clientY);
  const cell = session.getCell(tile.x, tile.y);
  if (!cell || !cell.seen) {
    renderer.hoverTile = null;
    renderer.hoverPath = [];
    renderer.aimRay = null;
    lastHoverPathKey = "";
    hideTileTooltip();
    return;
  }
  renderer.hoverTile = tile;

  if (directionPromptActive) {
    renderer.hoverPath = [];
    lastHoverPathKey = "";
    const dx = Math.sign(tile.x - session.heroX);
    const dy = Math.sign(tile.y - session.heroY);
    if (dx !== 0 || dy !== 0) {
      const promptStr = session.currentReq?.str0 || "";
      const allowBounce = !/throw|shoot|fire|kick|open|close|force|untrap/i.test(promptStr);
      renderer.aimRay = traceLineOfFire(
        session.cells,
        session.heroX,
        session.heroY,
        dx,
        dy,
        renderer.getAtlasMeta(),
        { maxRange: allowBounce ? 11 : 8, allowBounce, monsters: session.monsters.values() }
      );
    } else {
      renderer.aimRay = null;
    }
  } else {
    renderer.aimRay = null;
    const overlayOpen =
      !modalBackdropEl.classList.contains("hidden") ||
      !actionsDeckEl.classList.contains("hidden") ||
      !invDrawerEl.classList.contains("hidden") ||
      tileTargetMode;
    if (overlayOpen || !session.running || (tile.x === session.heroX && tile.y === session.heroY)) {
      renderer.hoverPath = [];
      lastHoverPathKey = "";
    } else {
      const pKey = `${session.levelEpoch}:${session.heroX},${session.heroY}->${tile.x},${tile.y}`;
      if (pKey !== lastHoverPathKey) {
        lastHoverPathKey = pKey;
        renderer.hoverPath = buildHoverPathPreview(
          session.cells,
          { x: session.heroX, y: session.heroY },
          { x: tile.x, y: tile.y },
          renderer.getAtlasMeta(),
          28
        );
      }
    }
  }
  const rawMon = session.getMonsterAt(tile.x, tile.y);
  const mon = rawMon && isTelemetryMonsterRevealed(cell) ? rawMon : null;
  if (mon) {
    const isPet = (mon.flags & WEB_MON.TAME) !== 0;
    const isPeaceful = (mon.flags & WEB_MON.PEACEFUL) !== 0;
    const attCls = isPet ? "pill-equipped" : isPeaceful ? "pill-enchant" : "pill-cursed";
    const attLbl = isPet
      ? t("inspect.pet", "Pet")
      : isPeaceful
      ? t("inspect.peaceful", "Peaceful")
      : t("inspect.hostile", "Hostile");
    const barColor = isPet ? "#4cd964" : isPeaceful ? "#ffbe55" : "#f24b62";
    const pct = Math.max(0, Math.min(100, (mon.hp / Math.max(1, mon.hpmax)) * 100));
    const enName = mon.name
      .split(" ")
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
      .join(" ");
    const dispMon = formatDisplayMonster(enName);
    const enSubHtml = dispMon.hoverEn ? `<div class="inspect-en-sub">EN: ${dispMon.hoverEn}</div>` : "";

    const statuses: string[] = [];
    if ((mon.flags & WEB_MON.SLEEPING) !== 0) statuses.push(t("inspect.status.sleeping", "Sleeping"));
    if ((mon.flags & WEB_MON.CONFUSED) !== 0) statuses.push(t("inspect.status.confused", "Confused"));
    if ((mon.flags & WEB_MON.STUNNED) !== 0) statuses.push(t("inspect.status.stunned", "Stunned"));
    if ((mon.flags & WEB_MON.FLEEING) !== 0) statuses.push(t("inspect.status.fleeing", "Fleeing"));
    if ((mon.flags & WEB_MON.BLIND) !== 0) statuses.push(t("inspect.status.blind", "Blind"));

    const dist = Math.max(Math.abs(mon.x - session.heroX), Math.abs(mon.y - session.heroY));
    const threat = getMonsterThreatProfile(mon.name);
    const dispThreat = threat ? formatDisplayThreatProfile(threat.headline, threat.tip) : null;
    const threatHtml = threat && dispThreat
      ? `<div class="inspect-threat sev-${threat.severity}">` +
        `<div class="inspect-threat-hdr">${dispThreat.headline}</div>` +
        `<div class="inspect-threat-tip">${dispThreat.tip}</div>` +
        `</div>`
      : "";

    tooltipEl.innerHTML =
      `<div class="inspect-card">` +
      `<div class="inspect-hdr"><span class="inspect-name">${dispMon.text}</span>` +
      `<span class="pill ${attCls}">${attLbl} · Lv ${mon.level}</span></div>` +
      enSubHtml +
      `<div class="inspect-hp-row"><span>HP ${mon.hp}/${mon.hpmax} · ${tf("inspect.dist", "Dist {dist}", { dist })}</span>` +
      `<div class="inspect-hp-track"><div class="inspect-hp-fill" style="width:${pct}%;background:${barColor}"></div></div></div>` +
      (statuses.length ? `<div class="item-badges">${statuses.map((s) => `<span class="pill pill-enchant">${s}</span>`).join("")}</div>` : "") +
      threatHtml +
      `<div class="inspect-hint">${t("inspect.mon_hint", "Click to interact · Right-click for actions")}</div>` +
      `</div>`;
    tooltipEl.style.left = `${Math.min(window.innerWidth - 260, e.clientX + 14)}px`;
    tooltipEl.style.top = `${Math.min(window.innerHeight - (threat ? 165 : 115), e.clientY + 14)}px`;
    tooltipEl.classList.remove("hidden");
    scheduleTooltipAutoHide(threat ? 3200 : 2200);
    return;
  }

  const meta = renderer.getAtlasMeta();
  const displayFg = resolveDisplayTileId(cell.fgTile, cell.mgFlags, meta?.decalOffset ?? 1515);
  const tileMeta = displayFg !== WEB_TILE_NONE ? meta?.tiles[displayFg] : null;
  if (tileMeta) {
    const clean = formatTileDisplayName(tileMeta.name, tileMeta.id);
    const dispTile = formatDisplayEntity(clean, ["terrain", "item", "monster"]);
    const petTag = (cell.mgFlags & MG_FLAGS.PET) !== 0 ? t("inspect.pet_tag", " · Pet") : "";
    const statueTag = (cell.mgFlags & MG_FLAGS.STATUE) !== 0 ? t("inspect.statue_tag", " · Statue") : "";
    const enSub = dispTile.hoverEn ? `<div class="inspect-en-sub">EN: ${dispTile.hoverEn}</div>` : "";
    tooltipEl.innerHTML = `<div class="inspect-name">${dispTile.text}${petTag}${statueTag}</div>${enSub}<div class="inspect-hint">${t("inspect.tile_hint", "Right-click for actions")}</div>`;
    tooltipEl.style.left = `${Math.min(window.innerWidth - 200, e.clientX + 14)}px`;
    tooltipEl.style.top = `${Math.min(window.innerHeight - 70, e.clientY + 14)}px`;
    tooltipEl.classList.remove("hidden");
    scheduleTooltipAutoHide(1500);
  } else {
    hideTileTooltip();
  }
});

glCanvas.addEventListener("mouseleave", () => {
  renderer.hoverTile = null;
  renderer.hoverPath = [];
  renderer.aimRay = null;
  lastHoverPathKey = "";
  hideTileTooltip();
});

glCanvas.addEventListener("click", (e) => {
  if (performance.now() < suppressClickUntil) {
    return;
  }
  interruptCoopOnHumanInput();
  hideTileTooltip();
  const t = renderer.screenToTile(e.clientX, e.clientY);
  handleSmartTileClick(t.x, t.y);
});

glCanvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  hideTileTooltip();
  handleContextTileRequest(e.clientX, e.clientY);
});

// Mobile Touch Support: Tap, 1-Finger Drag-to-Pan, 320 ms Long-Press Context Bubble, and 2-Finger Pinch-Zoom + Pan
let longPressTimer: number | null = null;
let longPressFired = false;
let touchPanning = false;
let touchStartX = 0;
let touchStartY = 0;
let touchLastX = 0;
let touchLastY = 0;
let suppressClickUntil = 0;
let pinchStartDist = 0;
let pinchStartZoom = 2;
let pinchLastMidX = 0;
let pinchLastMidY = 0;
const TOUCH_PAN_THRESHOLD_PX = 10;

glCanvas.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length === 2) {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartZoom = renderer.zoom;
      pinchLastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      pinchLastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      renderer.hoverTile = null;
      renderer.hoverPath = [];
      lastHoverPathKey = "";
      return;
    }
    if (e.touches.length === 1) {
      longPressFired = false;
      touchPanning = false;
      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchLastX = touch.clientX;
      touchLastY = touch.clientY;
      longPressTimer = window.setTimeout(() => {
        longPressFired = true;
        handleContextTileRequest(touch.clientX, touch.clientY);
      }, 320);
    }
  },
  { passive: true }
);

glCanvas.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length === 2 && pinchStartDist > 0) {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const ratio = Math.hypot(dx, dy) / pinchStartDist;
      renderer.zoom = Math.max(1, Math.min(4, Math.round(pinchStartZoom * ratio)));
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      if (session.running) {
        renderer.panByPixels(midX - pinchLastMidX, midY - pinchLastMidY, session.cells, session.heroX, session.heroY);
        syncRecenterPill();
      }
      pinchLastMidX = midX;
      pinchLastMidY = midY;
      touchPanning = true;
      return;
    }
    if (e.touches.length === 1 && !longPressFired && session.running) {
      const touch = e.touches[0];
      const totalMove = Math.hypot(touch.clientX - touchStartX, touch.clientY - touchStartY);
      if (!touchPanning && totalMove >= TOUCH_PAN_THRESHOLD_PX) {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
        hideTileTooltip();
        hideContextBubble();
        renderer.hoverTile = null;
        renderer.hoverPath = [];
        lastHoverPathKey = "";
        touchPanning = true;
      }
      if (touchPanning) {
        renderer.panByPixels(touch.clientX - touchLastX, touch.clientY - touchLastY, session.cells, session.heroX, session.heroY);
        syncRecenterPill();
      }
      touchLastX = touch.clientX;
      touchLastY = touch.clientY;
    }
  },
  { passive: true }
);

const finishTouchGesture = (e: TouchEvent) => {
  if (longPressTimer) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
  if (e.touches.length === 1) {
    // Transitioning from 2-finger pinch to 1 finger: re-anchor without firing a stray tap
    pinchStartDist = 0;
    touchLastX = e.touches[0].clientX;
    touchLastY = e.touches[0].clientY;
    touchPanning = true;
    return;
  }
  pinchStartDist = 0;
  if (longPressFired || touchPanning) {
    e.preventDefault();
    suppressClickUntil = performance.now() + 350;
    longPressFired = false;
    touchPanning = false;
  }
};

glCanvas.addEventListener("touchend", finishTouchGesture);
glCanvas.addEventListener("touchcancel", finishTouchGesture);

// Expose DIRS_8 check helper for quick debugging if needed
void DIRS_8;

window.addEventListener("beforeunload", (e) => {
  if (session.running) {
    e.preventDefault();
    e.returnValue = "";
  }
});

// Boot asset load + 60 FPS render & world-bubble tracking loop
async function boot(): Promise<void> {
  if (new URLSearchParams(window.location.search).get("wizard") === "1") {
    (window as unknown as Record<string, unknown>).__nhQA = { session, renderer };
  }
  (window as unknown as Record<string, unknown>).__nhVisibleView = () => {
    const snap = buildVisibleScreenSnapshot(
      session.cells,
      session.monsters.values(),
      session.heroX,
      session.heroY,
      session.levelEpoch,
      renderer.getAtlasMeta(),
      session.heroTelem ? { typ: session.heroTelem.terrainTyp, flags: session.heroTelem.terrainFlags } : undefined
    );
    return {
      ...snap,
      floorItems: session.floorItems.map((it) => it.name),
      levitating: isHeroLevitating(session.condMask),
      forbidDiag: shouldForbidDiagonalSqueeze(renderer.getAtlasMeta()),
    };
  };
  await initLocale();
  applyControlMode(controlMode);
  applyStaticLocaleChrome();
  buildActionsDeck();
  await renderer.loadAssets();
  showStartModal();
  const loop = (now: number) => {
    if (!replayPlaybackActive) {
      renderer.render(session, now);
      syncWorldBubbles(now);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

window.addEventListener("pagehide", () => session.stop());
window.addEventListener("beforeunload", () => session.stop());

boot().catch((err) => {
  const errMsg = formatDisplayReplayError(err instanceof Error ? err.message : String(err));
  showStartModal(
    tf("error.webgl_init", "Failed to initialize WebGL2 client: {msg}", { msg: errMsg })
  );
});
