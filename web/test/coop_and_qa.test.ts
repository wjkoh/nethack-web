import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import nodePath from "node:path";
import { ALTAR_FLAG, BL_FIELD, MG_FLAGS, TERRAIN_TYP, WEB_MON, WEB_REQ } from "../src/engine/protocol.ts";
import { registerLocalePack, setLocale } from "../src/i18n/index.ts";
import { koLocalePack } from "../src/i18n/locales/ko/index.ts";
registerLocalePack(koLocalePack);
import { buildCoopVisibleSnapshot, canCoopExecute, canCoopSuggest } from "../src/ui/coopClient.ts";
import { ReplayRecorder } from "../src/replay/recorder.ts";
import { MAP_COLS, NetHackBrowserSession } from "../src/engine/session.ts";
import {
  canOfferQuickElbereth,
  computeFloorBarPosition,
  resolveAltarFloorActionMode,
  resolveElberethPromptAutoResponse,
} from "../src/ui/contextBubble.ts";
import { coalesceCombatBubble } from "../src/ui/worldBubbles.ts";
import {
  classifyEndgameDisclosureWindow,
  extractDeathCause,
  extractFinalScore,
  parseGenocidedWindow,
  parseYnPromptMeta,
  shouldShowVanquishedCountBadge,
  upsertHallOfFameEntry,
  ynChoiceLabel,
} from "../src/ui/textParser.ts";
import { formatAscensionCrestLines } from "../src/ui/cinematics.ts";
import {
  buildVisibleHostileChips,
  checkItemActionSafety,
  checkMapClickHazard,
  checkPrayerSafety,
  getMonsterThreatProfile,
} from "../src/ui/threatGuide.ts";
import { isImeComposingCommit, resolveEffectiveKey } from "../src/ui/keyboardIme.ts";
import { createEmptyAtlas, loadAtlasFromStorage, saveAtlasToStorage } from "../src/ui/dungeonAtlas.ts";
import { classifyMessageToWorldBubble, describeSilentZapOutcome } from "../src/ui/worldBubbles.ts";

import { NOOP_TEST_CB, makeGrid, readAllAppSources } from "./helpers.ts";

test("IME Input, Safety Guardrails, Co-op Bridge & Ascension QA (175-206)", () => {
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

    const mainSrc = readAllAppSources();
    assert.ok(mainSrc.includes("resolveEffectiveKey(e)"), "Global keydown handler must resolve IME physical keys");
    assert.ok(
      mainSrc.includes("is not bound in Modern mode"),
      "Unbound keys in Modern mode must emit a helpful bubble instead of silently failing",
    );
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
      4,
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
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes("const hasCarriedCorpse = invItems.some((it) => /\\bcorpse\\b/i.test(it.text));"),
      "Altar floor bar must detect carried corpses for one-click Offer Corpse",
    );
    assert.ok(
      mainSrc.includes("espVignetteEl.classList.toggle"),
      "Blind/ESP state must drive #esp-vignette visual indicator",
    );
  }

  // 180. ynChoiceLabel uses word boundaries so "wand of create monster. Sell it?" renders "Sell" instead of "Eat" (Sprint 74 QA)
  {
    assert.equal(
      ynChoiceLabel("y", "Budereyri offers 100 gold pieces for your wand of create monster. Sell it?"),
      "Sell",
      "Substring 'eat' inside 'create' must never turn shop sell prompts into 'Eat'",
    );
    assert.equal(
      ynChoiceLabel("y", "There is a tripe ration here; eat it?"),
      "Eat",
      "Actual eat prompts must still label 'y' as 'Eat'",
    );
    assert.equal(ynChoiceLabel("y", "Really save?"), "Save & Exit");
    assert.equal(ynChoiceLabel("y", "Buy an amulet of life saving for 150 zorkmids?"), "Buy");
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
    assert.equal(
      getMonsterThreatProfile("vampire bat"),
      null,
      "Vampire bat must not be tagged with Level Drain Attack",
    );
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
      4,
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
    assert.ok(
      !meta.choices.includes("y") && !meta.choices.includes("n"),
      "Symbol picker must not offer bogus y/n choices",
    );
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
      tileNames,
    );
    assert.equal(
      chips.find((c) => c.id === 1),
      undefined,
      "Stale fog-of-war monster with mismatched remembered tile must not leak into threat strip",
    );
    assert.equal(
      chips.find((c) => c.id === 2)?.tileId,
      30,
      "Visible Angel with stale cell.fgTile must resolve to Angel atlas sprite (30), not Priest (20)",
    );
    assert.equal(
      chips[0]?.name,
      "Famine",
      "Close lethal Rider Famine at dist 4 must outrank distant/dist-2 ants in threat strip",
    );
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
      tileNames,
    );
    assert.equal(
      chips.find((c) => c.id === 1)?.tileId,
      562,
      "Hostile priest on aligned cleric tile must stay visible in threat strip even on restored cells",
    );
    assert.equal(
      chips.find((c) => c.id === 2)?.tileId,
      563,
      "Hostile priestess on aligned cleric,female tile must match its sprite",
    );
    assert.equal(
      chips.find((c) => c.id === 3)?.severity,
      "lethal",
      "Hostile high priest on high cleric tile must remain lethal severity",
    );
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
    assert.equal(
      chips[0]?.name,
      "Famine",
      "Adjacent ESP Rider Famine must top threat strip even when 32-slot telemetry is saturated",
    );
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
      "Morgue/Hall of Fame outcome must keep narrative Ascension line instead of raw top-ten table row",
    );
    assert.equal(extractFinalScore(msgs), 3014748, "extractFinalScore must parse numeric score from top-ten table row");
  }

  // 189. Post-Ascension disclosure harvesting handles BOTH SELECT_MENU and WAIT_DISPLAY plus keyboard y/q, shield splits rank cleanly, and co-aligned High Altar promotes Offer Amulet (Sprint 99 Ascension QA)
  {
    const mainSrc = readAllAppSources();
    const cinSrc = fs.readFileSync(nodePath.resolve("web/src/ui/cinematics.ts"), "utf8");
    assert.ok(
      mainSrc.includes("const harvestDisclosureLines = ("),
      "main.ts must route both SELECT_MENU and WAIT_DISPLAY disclosures through unified harvestDisclosureLines",
    );
    assert.ok(
      mainSrc.includes('label: "Offer Amulet"'),
      "Co-aligned High Altar floor bar must promote Offer Amulet ahead of Pray when carrying Amulet of Yendor",
    );
    assert.ok(
      mainSrc.includes('hofBtn.id = "btn-hall-of-fame"'),
      "Start modal must expose a standalone Hall of Fame button when local runs exist",
    );
    assert.ok(
      cinSrc.includes("splitDisplayHeroTitle("),
      "Ascension crest shield must delegate hero/rank splitting to language-agnostic splitDisplayHeroTitle",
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
    assert.equal(
      classifyEndgameDisclosureWindow(["Contents of the bag of holding:", "a blessed wand of striking"]),
      "container",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Contents of a large box:", "3 scrolls of blank paper"]),
      "container",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Vanquished creatures:", "  Orcus", "  2382 creatures vanquished."]),
      "vanquished",
    );
    assert.equal(
      classifyEndgameDisclosureWindow([
        "Genocided or extinct species:",
        "  liches",
        "  5 species genocided, 1 species extinct.",
      ]),
      "genocided",
      "Must recognize NetHack 5.0.1 'Genocided or extinct species:' header",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Extinct species:", "  erinyes", "  1 species extinct."]),
      "genocided",
    );
    assert.deepEqual(
      parseGenocidedWindow([
        "Genocided or extinct species:",
        "  arch-liches",
        "  master liches",
        "  5 species genocided, 1 species extinct.",
      ]),
      ["arch-liches", "master liches"],
      "parseGenocidedWindow must strip both header and combined genocided/extinct summary line",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Voluntary challenges:", "  You never polymorphed an object."]),
      "conducts",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Final Attributes:", "  You were a Swashbuckler, a level 20 dwarven Valkyrie."]),
      "attributes",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Weapons", "g - a blessed rustproof +0 Excalibur (weapon in hand)"], true),
      "possessions",
    );
    assert.equal(
      classifyEndgameDisclosureWindow(["Dungeon Overview", "The Dungeons of Doom: levels 1 to 29"], true),
      null,
      "Dungeon Overview must NEVER be misclassified as Identified Possessions",
    );
    assert.equal(
      shouldShowVanquishedCountBadge({ name: "Wizard of Yendor (5 Times)", count: 1 }),
      false,
      "Should omit redundant x1 badge when creature name already includes (N Times)",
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
      {
        hero: "Astrid the Swashbuckler",
        dlvl: "Astral Plane",
        turns: 68474,
        gold: 7,
        xp: 20,
        cause: "Famine touches you! You die...",
        date: "2027-01-01",
      },
      {
        hero: "Astrid the Swashbuckler",
        dlvl: "Dlvl:25",
        turns: 28800,
        gold: 500,
        xp: 14,
        cause: "Killed by a silver dragon",
        date: "2026-12-30",
      },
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
    assert.equal(
      afterRetry.filter((r) => r.dlvl === "Astral Plane").length,
      1,
      "Repeated deaths within 10 turns on same depth must collapse",
    );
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
    assert.equal(
      chips.some((c) => c.x === 10 && c.y === 9),
      false,
      "Peaceful Angel already in telemetry must not appear as hostile",
    );
    assert.equal(
      chips.some((c) => c.x === 10 && c.y === 11),
      false,
      "Tame pet Angel (MG_FLAGS.PET) must never appear as hostile",
    );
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
      resolveAltarFloorActionMode({
        terrainFlags: lawfulHigh,
        heroAlign: "Lawful",
        hasAmuletOfYendor: true,
        hasFloorCorpse: false,
        hasCarriedCorpse: false,
      }),
      "offer_amulet",
      "Co-aligned High Altar + Amulet of Yendor must promote Offer Amulet",
    );
    assert.equal(
      resolveAltarFloorActionMode({
        terrainFlags: neutralHigh,
        heroAlign: "Lawful",
        hasAmuletOfYendor: true,
        hasFloorCorpse: false,
        hasCarriedCorpse: false,
      }),
      "offer_cross",
      "Cross-aligned High Altar (Odin) must NEVER promote Offer Amulet for a Lawful hero",
    );
    assert.equal(
      resolveAltarFloorActionMode({
        terrainFlags: chaoticHigh,
        heroAlign: "Lawful",
        hasAmuletOfYendor: true,
        hasFloorCorpse: false,
        hasCarriedCorpse: false,
      }),
      "offer_cross",
      "Cross-aligned High Altar (Loki) must NEVER promote Offer Amulet for a Lawful hero",
    );
    assert.equal(
      resolveAltarFloorActionMode({
        terrainFlags: lawfulRegular,
        heroAlign: "Lawful",
        hasAmuletOfYendor: true,
        hasFloorCorpse: false,
        hasCarriedCorpse: false,
      }),
      "pray",
      "Regular co-aligned altar without corpse must default to Pray even while carrying Amulet",
    );
    assert.equal(
      resolveAltarFloorActionMode({
        terrainFlags: lawfulRegular,
        heroAlign: "Lawful",
        hasAmuletOfYendor: false,
        hasFloorCorpse: true,
        hasCarriedCorpse: false,
      }),
      "offer_corpse",
    );
    assert.equal(
      resolveAltarFloorActionMode({
        terrainFlags: lawfulRegular,
        heroAlign: "Lawful",
        hasAmuletOfYendor: false,
        hasFloorCorpse: false,
        hasCarriedCorpse: true,
      }),
      "offer_corpse",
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
    assert.ok(
      pos.top < 380 - 40 * 0.65,
      `Floor bar must flip above hero during 2-row southern swarm (got top=${pos.top})`,
    );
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

    for (const dangerous of [
      "Dlvl:26",
      "Dlvl:47",
      "Valley of the Dead",
      "Vlad's Tower",
      "Moloch's Sanctum",
      "Orcus-town",
      "Asmodeus' Lair",
    ]) {
      assert.ok(checkPrayerSafety(dangerous), `Must warn before praying in ${dangerous}`);
    }
    for (const safe of ["Dlvl:1", "Dlvl:16", "Dlvl:25", "Minetown", "Astral Plane"]) {
      assert.equal(checkPrayerSafety(safe), null, `Must allow praying on ${safe}`);
    }
    for (const bomb of ["a wand of cancellation", "a bag of holding", "a bag of tricks"]) {
      assert.ok(
        checkItemActionSafety("Put In", bomb, { isBagOfHoldingPut: true }),
        `Must block BoH explosion with ${bomb}`,
      );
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
    const mainSrc = readAllAppSources();
    const glSrc = fs.readFileSync(nodePath.resolve("web/src/render/webgl2.ts"), "utf8");

    assert.ok(
      css.includes(".status-bars {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  flex-wrap: nowrap;"),
      "Desktop HP/Pw/Food bars must stay on one single line",
    );
    assert.ok(
      html.includes('id="btn-log-toggle" class="hud-card top-pill log-pill hidden"'),
      "Log toggle pill must stay hidden while Event Chronicle starts open",
    );
    assert.ok(
      css.includes("#msg-panel {\n  position: absolute;\n  top: calc(12px + env(safe-area-inset-top, 0px));"),
      "Event Chronicle must anchor cleanly at top: 12px (+ safe-area inset) with zero dead gap",
    );
    assert.ok(html.includes('<div class="zoom-pill"'), "Minimap zoom buttons must be grouped inside .zoom-pill");
    assert.ok(
      !html.includes('id="btn-actions" class="primary-btn"'),
      "Dock Actions button must not wear a permanent selected orange border",
    );
    assert.ok(!html.includes('id="kbd-actions"'), "Desktop dock buttons must not show uneven inline keycap badges");
    assert.ok(
      mainSrc.includes('!heroSheetEl.classList.contains("hidden")'),
      "Floor bar must hide automatically while Hero Gear sheet is open",
    );
    assert.ok(
      css.includes(
        ".inv-item-text {\n  font-size: 12.5px;\n  line-height: 1.25;\n  flex: 1;\n  display: flex;\n  flex-direction: row;",
      ),
      "Inventory rows must use compact single-line horizontal layout",
    );
    assert.ok(
      css.includes(".morgue-inv-grid {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  max-height: none;"),
      "Morgue sections must scroll cleanly as one unified container",
    );
    assert.ok(
      !glSrc.includes('heroTags.push("BLIND")') && !glSrc.includes('heroTags.push("HUNGRY")'),
      "Routine BLIND/HUNGRY canvas tags must not clutter above hero sprite",
    );
  }

  // 202. Portrait-phone mobile polish: collapse Event Chronicle below 640px, expose slim Dlvl · Atlas pill, and dock #threat-strip capped to 2 cards
  {
    const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
    const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    const mainSrc = readAllAppSources();

    assert.ok(
      html.includes('id="mobile-top-right"') &&
        html.includes('id="mobile-dlvl-badge"') &&
        html.includes('id="btn-mobile-atlas"'),
      "Narrow phones must expose top-right Dlvl · Atlas pill",
    );
    assert.ok(
      mainSrc.includes("window.innerWidth < 640") && mainSrc.includes('msgPanelEl.classList.add("hidden")'),
      "Event Chronicle must default collapsed on portrait & compact landscape phones",
    );
    assert.ok(
      mainSrc.includes("window.innerWidth < 768 ? 2 :"),
      "Threat strip must cap to 2 cards on mobile portrait widths",
    );
    assert.ok(
      css.includes("#threat-strip {\n    top: calc(68px + env(safe-area-inset-top, 0px));"),
      "Mobile threat strip must dock directly beneath #mobile-top-right",
    );
  }

  // 203. Ambient oscillator drone removed from audio.ts and bare scroll-wheel zoom removed from glCanvas
  {
    const audioSrc = fs.readFileSync(nodePath.resolve("web/src/render/audio.ts"), "utf8");
    const mainSrc = readAllAppSources();
    assert.ok(
      !audioSrc.includes("ensureAmbience") && !audioSrc.includes("ambOscA"),
      "Continuous ambient oscillator drone must be removed",
    );
    assert.ok(audioSrc.includes("playStep(") && audioSrc.includes("playHit("), "Procedural SFX must remain intact");
    assert.ok(
      mainSrc.includes('t("settings.sound", "Sound Effects")'),
      "Settings modal must label audio row as Sound Effects",
    );
    assert.ok(
      !mainSrc.includes('glCanvas.addEventListener(\n  "wheel"'),
      "Bare scroll-wheel zoom listener must be removed from glCanvas",
    );
  }

  // 204. One-click Write Elbereth shortcut (command palette + low-HP context bar + prompt macro auto-responder)
  {
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('label: "Write Elbereth (Dust)"') && mainSrc.includes('kind: "write_elbereth"'),
      "Actions palette must expose Write Elbereth (Dust)",
    );
    assert.equal(
      canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: false, terrainTyp: 25, hasNearbyHostile: true }),
      true,
    );
    assert.equal(
      canOfferQuickElbereth({ hp: 35, hpMax: 40, levitating: false, terrainTyp: 25, hasNearbyHostile: true }),
      false,
    );
    assert.equal(
      canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: true, terrainTyp: 25, hasNearbyHostile: true }),
      false,
    );
    assert.equal(
      canOfferQuickElbereth({
        hp: 10,
        hpMax: 40,
        levitating: false,
        terrainTyp: TERRAIN_TYP.POOL,
        hasNearbyHostile: true,
      }),
      false,
    );
    assert.equal(
      canOfferQuickElbereth({ hp: 10, hpMax: 40, levitating: false, terrainTyp: 25, hasNearbyHostile: false }),
      false,
    );

    assert.deepEqual(resolveElberethPromptAutoResponse(WEB_REQ.SELECT_MENU, "What do you want to write with?"), {
      kind: "menu_accel",
      value: "-",
      done: false,
    });
    assert.deepEqual(resolveElberethPromptAutoResponse(WEB_REQ.YN, "What do you want to write with? [- abc...?*]"), {
      kind: "key",
      value: "-",
      done: false,
    });
    assert.deepEqual(
      resolveElberethPromptAutoResponse(WEB_REQ.YN, "Do you want to add to the current engraving? [ynq] (y)"),
      { kind: "key", value: "n", done: false },
    );
    assert.deepEqual(resolveElberethPromptAutoResponse(WEB_REQ.GETLIN, "What do you want to write in the dust here?"), {
      kind: "line",
      value: "Elbereth",
      done: true,
    });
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
    sess.cells[5 * MAP_COLS + 5] = {
      x: 5,
      y: 5,
      fgTile: 100,
      bgTile: 1291,
      ttyChar: 64,
      color: 15,
      mgFlags: 0,
      seen: true,
      visible: true,
    };
    sess.cells[5 * MAP_COLS + 6] = {
      x: 6,
      y: 5,
      fgTile: 1291,
      bgTile: 1291,
      ttyChar: 46,
      color: 7,
      mgFlags: 0,
      seen: true,
      visible: true,
    };
    sess.cells[5 * MAP_COLS + 7] = {
      x: 7,
      y: 5,
      fgTile: 50,
      bgTile: 1291,
      ttyChar: 68,
      color: 9,
      mgFlags: 0,
      seen: false,
      visible: false,
    };
    const snap = buildCoopVisibleSnapshot(sess, "Astrid", null);
    assert.equal(snap.hero.dlvl, "Dlvl:4");
    assert.equal(snap.hero.hp, 22);
    assert.ok(snap.ascii_map.includes("@."), "Seen cells must appear in Co-op visible snapshot");
    assert.ok(!snap.ascii_map.includes("D"), "Unseen cells must never leak into Co-op visible snapshot");

    const html = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
    const mainSrc = readAllAppSources();
    assert.ok(
      html.includes('id="coop-hud"') && html.includes('id="coop-suggestion"'),
      "Co-op HUD pill and suggestion card must exist",
    );
    assert.ok(
      mainSrc.includes('t("settings.coop", "AI Co-op Bridge")'),
      "Settings modal must expose AI Co-op Bridge controls",
    );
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

  // 206b. IME named control keys under Process, hidden-monster bubble secrecy, Korean atlas storage keys, and mobile Settings CSS
  {
    assert.deepEqual(resolveEffectiveKey({ key: "Process", code: "ArrowUp" }), { key: "ArrowUp", mappedFromIme: true, isNonAscii: true });
    assert.deepEqual(resolveEffectiveKey({ key: "Process", code: "NumpadEnter" }), { key: "Enter", mappedFromIme: true, isNonAscii: true });
    assert.deepEqual(resolveEffectiveKey({ key: "Process", code: "Escape" }), { key: "Escape", mappedFromIme: true, isNonAscii: true });

    // Hidden monster coordinate secrecy in worldBubbles
    const hiddenSess = {
      heroX: 10,
      heroY: 10,
      levelEpoch: 0,
      monsters: new Map([[9, { m_id: 9, x: 14, y: 10, level: 5, flags: 0, hp: 20, hpmax: 20, name: "gnome" }]]),
      getCell: () => ({ x: 14, y: 10, fgTile: 1291, bgTile: 1291, ttyChar: 46, color: 7, mgFlags: 0, seen: true, visible: false }),
    };
    const bubble = classifyMessageToWorldBubble("The gnome falls into a pit!", hiddenSess as never, 1000, null, null);
    assert.ok(!bubble || bubble.wx !== 14, "Hidden monster bubble must not anchor to unrevealed telemetry coordinates");
    const silentZap = describeSilentZapOutcome(
      { source: "wand", dirKey: "l", hadBeam: false, beamLabel: null, heroX: 10, heroY: 10, levelEpoch: 0, monIdsBefore: new Set() },
      hiddenSess as never,
    );
    assert.ok(!silentZap.text.includes("gnome"), "Silent zap outcome must not reveal unseen telemetry monster");

    // Non-ASCII Korean hero names get distinct localStorage keys in dungeonAtlas
    const store = new Map<string, string>();
    const prevLS = (globalThis as { localStorage?: unknown }).localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    };
    try {
      const a1 = createEmptyAtlas("홍길동");
      const a2 = createEmptyAtlas("아스트리드");
      saveAtlasToStorage(a1);
      saveAtlasToStorage(a2);
      assert.equal(loadAtlasFromStorage("홍길동").hero, "홍길동");
      assert.equal(loadAtlasFromStorage("아스트리드").hero, "아스트리드");
      assert.equal(store.size, 2, "Distinct Korean hero names must not collide in localStorage");
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = prevLS;
    }

    // Mobile CSS must not hide Settings Clean/ASCII buttons and must keep #inv-drawer above #touch-dpad
    const css = fs.readFileSync(nodePath.resolve("web/src/ui/styles.css"), "utf8");
    assert.ok(!css.includes("#btn-mode-clean, #btn-mode-ascii"), "Mobile CSS must not hide Settings Clean/ASCII buttons");
    assert.ok(/#inv-drawer\s*\{[\s\S]*?z-index:\s*22/.test(css), "#inv-drawer must stack above #touch-dpad (z-index 18)");
  }
});
