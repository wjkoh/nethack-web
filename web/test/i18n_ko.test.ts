import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import nodePath from "node:path";
import { BL_COND_NAMES, WEB_TILE_NONE } from "../src/engine/protocol.ts";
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
  translateAttributeLineKo,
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
import { MAP_COLS, MAP_ROWS, type MapCell } from "../src/engine/session.ts";
import { findAutoExploreTarget, getPathAbortReason } from "../src/engine/pathfinding.ts";
import {
  clampUtf8Bytes,
  formatItemStackLabel,
  formatTileDisplayName,
  isItemListWindowTitle,
  parseItemDescription,
} from "../src/ui/textParser.ts";
import { buildGetlinAssist } from "../src/ui/getlinAssist.ts";
import { clampCameraPanOffset, isHoverPathAlignedWithHero, resolveCellHazardTile } from "../src/ui/tacticalOverlays.ts";
import { checkMapClickHazard, getMonsterThreatProfile } from "../src/ui/threatGuide.ts";
import { deducePriceCandidates } from "../src/ui/priceId.ts";

import { readAllAppSources } from "./helpers.ts";
import {
  collectKoPatternRules,
  compileKoPatternIndex,
  interpolateKoTemplate,
  runKoPatternIndex,
  runKoPatternRules,
} from "../src/i18n/locales/ko/templateMatcher.ts";
import { KO_MESSAGE_PACKS } from "../src/i18n/locales/ko/messages/index.ts";

test("Internationalization (EN + KO LocalePack, C-Corpus & Fuzz Regressions) (207-223)", () => {
  const mainSrc = readAllAppSources();
  // 207. Korean i18n URL query parameter resolution (?lang=ko|en > localStorage > en) and URL sharing
  {
    assert.equal(resolveInitialLocale("?lang=ko", "en"), "ko", "Explicit ?lang=ko must override stored preference");
    assert.equal(resolveInitialLocale("?lang=en", "ko"), "en", "Explicit ?lang=en must override stored preference");
    assert.equal(
      resolveInitialLocale("", null, ["ko-KR", "en-US"]),
      "ko",
      "Browser navigator.languages auto-detects Korean on first visit",
    );
    assert.equal(
      resolveInitialLocale("", "en", ["ko-KR"]),
      "en",
      "Explicit stored localStorage choice overrides browser language",
    );
    assert.equal(
      resolveInitialLocale("?lang=en", "ko", ["ko-KR"]),
      "en",
      "Explicit ?lang=en URL param overrides both stored and browser language",
    );
    assert.equal(
      resolveInitialLocale("", "ko"),
      "ko",
      "Stored Korean preference must apply when no query param is present",
    );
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
    assert.ok(
      excalKo.includes("축복받은") &&
        excalKo.includes("녹방지") &&
        excalKo.includes("+2") &&
        excalKo.includes("엑스칼리버") &&
        excalKo.includes("장착 중"),
    );
    assert.equal(translateItemNameKo("an uncursed smoky potion"), "일반 연기빛 물약");
    assert.equal(translateEnginePromptKo("For what do you wish?"), "무엇을 소원하시겠습니까?");
    assert.equal(
      translateEnginePromptKo("For 150 zorkmids, buy a clear potion?"),
      "150 조크미드로 투명한 물약을 구매하시겠습니까?",
    );
    assert.equal(translateEngineMessageKo("You hit the goblin!"), "고블린을 명중시켰습니다!");
    assert.equal(translateEngineMessageKo("The cockatrice misses."), "코카트리스의 공격이 빗나갔습니다.");
    assert.equal(
      translateDeathCauseKo("killed by a floating eye, while paralyzed."),
      "마비된 상태에서 떠다니는 눈에게 사망",
    );
  }

  // 209. Full Korean mode exposes English hover tooltips, bilingual Actions search, and Start/Settings language switchers
  {
    setLocale("ko", { syncUrl: false });
    try {
      const itemDisp = formatDisplayItem("a blessed +2 long sword");
      assert.ok(itemDisp.text.includes("롱소드"), "Item must render in Korean");
      assert.equal(
        itemDisp.hoverEn,
        "a blessed +2 long sword",
        "Korean item must preserve canonical English hover text",
      );
      const monDisp = formatDisplayMonster("Cockatrice");
      assert.equal(monDisp.text, "코카트리스");
      assert.equal(monDisp.hoverEn, "Cockatrice");
      assert.equal(tActionLabel("Write Elbereth (Dust)"), "엘베레스 새기기 (먼지)");
    } finally {
      setLocale("en", { syncUrl: false });
    }
    const mainSrc = readAllAppSources();
    assert.ok(
      mainSrc.includes('langBar.id = "start-lang-switcher"'),
      "Start Modal must include header language switcher",
    );
    assert.ok(
      mainSrc.includes("getSupportedLocales()") && mainSrc.includes("`btn-lang-${loc.code}`"),
      "Settings modal must build Language switcher buttons dynamically from getSupportedLocales()",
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
        "주의하세요, 던전을 떠나면 다시 돌아올 수 없습니다! 그래도 올라가시겠습니까?",
      );
      assert.equal(
        translateEnginePromptKo("Switch from the tutorial back to regular play?"),
        "튜토리얼을 마치고 일반 모험으로 전환하시겠습니까?",
      );
      assert.equal(translateEnginePromptKo("Check this door for a trap?"), "이 문에 함정이 있는지 확인하시겠습니까?");
      assert.equal(translateEnginePromptKo("Which ring-finger, Right or Left?"), "어느 손에 반지를 끼시겠습니까?");
      assert.equal(tContextActionLabel("Right Hand"), "오른손");
      assert.equal(tContextActionLabel("Left Hand"), "왼손");
      assert.equal(tContextActionLabel("Put On this ring"), "착용하기");
      assert.equal(
        translateEnginePromptKo("The chest is empty.  Do what with it?"),
        "상자가 비어 있습니다. 무엇을 하시겠습니까?",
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
        "SELECT_MENU must pass canonical English promptTitle to isDoWhatMenuPrompt/isSpellMenuPrompt so Korean menus still classify actions",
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
    assert.ok(
      css.includes("#msg-log {") && css.includes("user-select: text;"),
      "Event Chronicle log must allow drag-selection",
    );
    assert.equal(withJosa("강아지", "와/과"), "강아지와");
    assert.equal(withJosa("고블린", "와/과"), "고블린과");
    assert.equal(translateEngineMessageKo("You displace your little dog."), "동료 강아지와 자리를 바꿨습니다.");
    assert.equal(
      translateEngineMessageKo("You stop. Your little dog is in the way!"),
      "발걸음을 멈췄습니다. 동료 강아지가 길을 막고 있습니다!",
    );
    assert.equal(translateEngineMessageKo("Hmmm, the chest turns out to be locked."), "흠, 상자가 잠겨 있습니다.");
    assert.equal(
      translateEngineMessageKo("You start bashing it with your dwarvish spear."),
      "드워프 창으로 자물쇠를 내리쳐 부수기 시작합니다.",
    );
    assert.equal(
      translateEngineMessageKo("You succeed in forcing the lock."),
      "자물쇠를 강제로 부수는 데 성공했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("Your dwarvish spear glows blue for a moment."),
      "드워프 창이 잠시 푸른 빛을 발했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("Your iron shoes glow silver for a while."),
      "철 신발이 한동안 은빛을 발했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("Your dwarvish spear violently glows blue for a while and then evaporates."),
      "드워프 창이 한동안 격렬하게 푸른 빛을 발하더니 증발해 사라졌습니다!",
    );
    assert.equal(
      translateEngineMessageKo("Your plate mail is covered by a shimmering golden shield!"),
      "판금 갑옷이 찬란한 황금빛 보호막으로 감싸였습니다!",
    );
    assert.equal(
      translateEngineMessageKo("Your dwarvish spear suddenly vibrates unexpectedly."),
      "드워프 창이 갑자기 불안하게 진동했습니다.",
    );
    assert.equal(translateEngineMessageKo("This is an identify scroll."), "감정의 두루마리입니다.");
    assert.equal(
      translateEngineMessageKo("A map coalesces in your mind!"),
      "머릿속에 이 층의 지도가 선명하게 떠올랐습니다!",
    );
    assert.equal(translateEngineMessageKo("You get zapped!"), "전격에 감전되었습니다!");
    assert.equal(
      translateEngineMessageKo("The grid bug bites! You get zapped!"),
      "그리드 버그가 당신을 물었습니다! 전격에 감전되었습니다!",
    );
    assert.equal(translateEngineMessageKo("The zap doesn't shock you!"), "전격 저항 덕분에 감전되지 않았습니다!");
    assert.equal(translateEngineMessageKo("The newt is zapped!"), "도롱뇽이 전격에 감전되었습니다!");
    assert.equal(translateEngineMessageKo("Slain Grid Bug!"), "그리드 버그 처치!");
    assert.equal(translateEngineMessageKo("Hit Balrog! ×2"), "발록 명중! ×2");
    assert.equal(translateEngineMessageKo("Grid Bug missed"), "그리드 버그 공격 빗나감");
    assert.equal(translateEngineMessageKo("Door is locked"), "문이 잠겨 있습니다");
    assert.equal(
      translateEngineMessageKo("You hear someone counting gold coins."),
      "어디선가 금화 세는 소리가 들립니다.",
    );
    assert.equal(translateEngineMessageKo("You hear the chime of a cash register."), "금전 등록기 종소리가 들립니다.");
    assert.equal(
      translateEngineMessageKo("You hear someone praising Tyr."),
      "어디선가 티르를 찬양하는 소리가 들립니다.",
    );
    assert.equal(
      translateEngineMessageKo('The voice of Tyr booms: "Mortal, thou hast done well!"'),
      '티르의 장엄한 음성이 울려 퍼집니다: "필멸자여, 참으로 훌륭히 해냈노라!"',
    );
    assert.equal(
      translateEngineMessageKo('The voice of Tyr thunders: "Mortal, thou hast done well!"'),
      '티르의 장엄한 음성이 울려 퍼집니다: "필멸자여, 참으로 훌륭히 해냈노라!"',
    );
    assert.equal(translateThreatProfileKo("Astral Rider", "").headline, "종말의 기수");
    assert.equal(translateThreatProfileKo("Fast & Poisonous", "").headline, "고속 이동 · 맹독");
    assert.equal(
      translateEngineMessageKo("With great effort you move the boulder."),
      "온 힘을 다해 바위를 밀어 움직였습니다.",
    );
    assert.equal(
      translateEngineMessageKo("The boulder falls into and plugs a hole in the floor!"),
      "바위가 떨어져 바닥의 구멍을 메웠습니다!",
    );
    assert.equal(
      translateEngineMessageKo('"In return for thy service, I grant thee the gift of Immortality!"'),
      '"그대의 충성에 보답하여 불멸의 축복을 내리노라!"',
    );
    assert.equal(
      translateEngineMessageKo("You ascend to the status of Demigoddess..."),
      "당신은 반신의 경지에 올랐습니다...",
    );
    assert.equal(
      translateEngineMessageKo("You offer the Amulet of Yendor to Tyr..."),
      "티르에게 옌도르의 아뮬렛을 제물로 바쳤습니다...",
    );
    assert.equal(translateItemNameKo("Bag of Holding Containing 11 Items"), "차원의 가방 · 11개 보관 중");
    assert.equal(translateItemNameKo("Excalibur [Lawful Long Sword]"), "엑스칼리버 · 질서 롱소드");
    assert.equal(translateItemNameKo("Potion of Healing (Emerald) {buy 27}"), "치유의 물약 · 에메랄드빛 · 구매 27");
    assert.equal(translateItemNameKo("0 of 7 Candles Attached"), "양초 0/7개 장착");
    assert.equal(translateEngineMessageKo("Reflected off your shield!"), "방패에서 튕겨 나갔습니다!");
    assert.equal(
      translateEngineMessageKo("Overloaded — drop items before you can move!"),
      "짐이 너무 무겁습니다. 물건을 버려야 움직일 수 있습니다!",
    );
    assert.equal(translateEngineMessageKo("You can move again."), "마비가 풀려 다시 움직일 수 있습니다.");
    assert.equal(translateEngineMessageKo("Picked up 3 Gold Pieces"), "금화 3개를 주웠습니다.");
    assert.equal(
      translateEngineMessageKo("The little dog misses the lichen."),
      "강아지가 이끼 괴물 공격에 빗나갔습니다.",
    );
    assert.equal(translateEngineMessageKo("The kitten misses it."), "아기 고양이가 상대 공격에 빗나갔습니다.");
    assert.equal(translateEngineMessageKo("The kitten bites it."), "아기 고양이가 상대를 물었습니다.");
    assert.equal(
      translateEngineMessageKo("There's some graffiti on the floor here."),
      "바닥에 누군가 남긴 낙서가 있습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You see a message scrawled in blood here."),
      "이곳에 피로 휘갈겨 쓴 글씨가 보입니다.",
    );
    assert.equal(
      translateEngineMessageKo("As you kick the door, it crashes open!"),
      "문을 발로 차자 요란하게 부서지며 열렸습니다!",
    );
    assert.equal(translateEngineMessageKo("Whammm!!"), "쾅!!");
    assert.equal(translateEngineMessageKo("Thwack!!"), "퍽!!");
    assert.equal(translateEngineMessageKo("Entering the tutorial."), "인터랙티브 튜토리얼에 입장했습니다.");
    assert.equal(
      translateEngineMessageKo("Note that your AC changed because your armor has been removed for the tutorial."),
      "튜토리얼 진행을 위해 갑옷이 해제되어 방어도(AC)가 변경되었습니다.",
    );
    assert.equal(translateEngineMessageKo("You wobble unsteadily in the air."), "공중에서 몸이 불안정하게 흔들립니다.");
    assert.equal(translateEngineMessageKo("You float gently to the floor."), "바닥으로 부드럽게 내려앉았습니다.");
    assert.equal(translateEngineMessageKo("Your limbs are stiffening."), "사지가 점점 굳어지고 있습니다!");
    assert.equal(
      translateEngineMessageKo("You see an image of someone stalking you."),
      "누군가 당신을 뒤쫓는 환영이 보입니다.",
    );
    assert.equal(translateEngineMessageKo("But it disappears."), "하지만 이내 사라졌습니다.");
    assert.equal(translateEngineMessageKo("The fountain dries up!"), "분수가 말라 버렸습니다!");
    assert.equal(translateEngineMessageKo("You feel a strange sensation."), "기이한 감각이 온몸을 스칩니다.");
    assert.equal(translateEngineMessageKo("The kitten drops a gold piece."), "아기 고양이가 금화를 내려놓습니다.");
    assert.equal(translateEngineMessageKo("The kitten mews!"), "아기 고양이가 울음소리를 냅니다.");
    assert.equal(translateEngineMessageKo("This lichen corpse tastes terrible!"), "이끼 괴물 시체는 맛이 끔찍합니다!");
    assert.equal(translateEngineMessageKo("This newt corpse tastes okay."), "도롱뇽 시체는 그럭저럭 먹을 만합니다.");
    assert.equal(translateEngineMessageKo("This jackal corpse is tough."), "자칼 시체는 꽤 질깁니다.");
    assert.equal(translateEngineMessageKo("You miss Shadowhawk's ghost."), "Shadowhawk의 유령 공격이 빗나갔습니다.");
    assert.equal(translateMonsterNameKo("Izchak the shopkeeper"), "상점 주인 Izchak");
    assert.equal(translateEngineMessageKo("The little dog drops a tin."), "강아지가 통조림을 내려놓습니다.");
    assert.equal(translateEngineMessageKo("You attack thin air."), "허공을 향해 공격했습니다.");
    assert.equal(translateEngineMessageKo("The goblin doesn't seem harmed."), "고블린은 전혀 다치지 않은 듯합니다.");
    assert.equal(
      translateEngineMessageKo("This water gives you bad breath!"),
      "이 물을 마시자 입에서 지독한 냄새가 납니다!",
    );
    assert.equal(
      translateEngineMessageKo("You dream that you hear the splashing of a naiad."),
      "꿈속에서 물보라 치는 소리가 들립니다.",
    );
    assert.equal(
      translateEngineMessageKo("No unexplored floor visible — search walls or take stairs!"),
      "더 이상 탐험할 곳이 보이지 않습니다. 벽을 탐색하거나 계단을 이용하세요!",
    );
    assert.equal(
      translateEngineMessageKo("Took damage — Auto-Explore paused."),
      "피해를 입어 자동 탐험을 중단했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("No stairs down discovered on this floor yet."),
      "이 층에서 아직 내려가는 계단을 발견하지 못했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You avoid stepping into the pool of water."),
      "물웅덩이에 빠지지 않도록 발걸음을 피했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You stop at the edge of the lava."),
      "용암 가장자리에서 발걸음을 멈췄습니다.",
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
    assert.equal(translateEngineMessageKo("This food really hits the spot!"), "든든하게 배를 채웠습니다!");
    assert.equal(
      translateEngineMessageKo("Your wand of wishing glows feebly blue for a moment."),
      "소원의 마법봉이 잠시 희미하게 푸른 빛을 발했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("The Wizard of Yendor suddenly appears next to you!"),
      "옌도르의 마법사가 갑자기 바로 옆에 나타났습니다!",
    );
    assert.equal(translateEngineMessageKo("You drop 3 potions of holy water."), "성수 3개를 버렸습니다.");
    assert.equal(
      translateEngineMessageKo("Konnichi wa Sam, welcome to NetHack! You are a lawful male human Samurai."),
      "Sam님, NetHack의 세계에 오신 것을 환영합니다!",
    );
    assert.equal(translateEnginePromptKo("Do what with your sack?"), "자루에 무엇을 하시겠습니까?");
    assert.equal(translateEnginePromptKo("Call an orange potion:"), "주황빛 물약 별칭 입력");
    assert.equal(
      translateEnginePromptKo("Really step into that magic portal?"),
      "정말로 마법 포털 쪽으로 들어가시겠습니까?",
    );
    assert.equal(translateEngineMessageKo("Boom!"), "콰광!");
    assert.equal(
      translateEngineMessageKo("Where do you want to center the explosion?"),
      "폭발의 중심을 어디로 지정하시겠습니까?",
    );
    assert.equal(
      translateEngineMessageKo("The kitten is caught in the tower of flame!"),
      "아기 고양이가 화염 기둥에 휩싸였습니다!",
    );
    assert.equal(translateEngineMessageKo("You kill the poor kitten!"), "불쌍한 아기 고양이를 처치했습니다!");
    assert.equal(
      translateEngineMessageKo("You are suddenly very masculine!"),
      "갑자기 매우 남성적인 모습이 되었습니다!",
    );
    assert.equal(translateEngineMessageKo("The amulet disintegrates!"), "아뮬렛이 바스라져 사라졌습니다!");
    assert.equal(translateItemNameKo("empty broken large box"), "빈 부서진 큰 상자");
    assert.equal(
      translateEngineMessageKo("You see here an empty broken large box."),
      "바닥에 빈 부서진 큰 상자가 있습니다.",
    );
    assert.equal(
      translateEngineMessageKo("Suddenly, the kitten falls through a trap door."),
      "갑자기 아기 고양이가 함정 문 아래로 떨어졌습니다.",
    );
    assert.equal(
      translateEngineMessageKo("Suddenly, the grid bug disappears out of sight."),
      "갑자기 그리드 버그가 시야에서 사라졌습니다.",
    );
    assert.equal(translateEngineMessageKo("The goblin falls into a pit!"), "고블린이 구덩이에 빠졌습니다!");
    assert.equal(translateEngineMessageKo("The goblin is caught in your bear trap!"), "고블린이 곰 덫에 걸렸습니다!");
    assert.equal(translateEngineMessageKo("You escape a trap door."), "함정 문을 피해 지나갔습니다.");
    assert.equal(translateEngineMessageKo("You fall down a deep shaft!"), "깊은 수직 통로 아래로 떨어졌습니다!");
    assert.equal(translateEngineMessageKo("You find a hidden passage."), "숨겨진 비밀 통로를 발견했습니다.");
    assert.equal(translateEngineMessageKo("Unknown command '^M'."), "알 수 없는 명령 '^M'입니다.");
    assert.equal(translateEngineMessageKo("You miss the newt"), "도롱뇽 공격이 빗나갔습니다.");
    assert.equal(translateEngineMessageKo("Slain the Newt!"), "도롱뇽 처치!");
    assert.equal(translateEngineMessageKo("Hit Newt! ×2"), "도롱뇽 명중! ×2");
    // Regression guardrail: coalesced world bubbles in main.ts must never assign raw prev.text to span.textContent
    assert.ok(
      !mainSrc.includes("span.textContent = prev.text"),
      "coalesceCombatBubble in main.ts must render localized lines via updateWorldBubbleDomText",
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
      for (const fl of [
        "Drink Sink",
        "Read",
        "Struggle Free",
        "Remove Towel",
        "Remove Blindfold",
        "Apply Unicorn Horn",
      ]) {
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
      const rechBadge = formatDisplayChargeBadge(
        "3 charges · Recharged 1×",
        "3 charges remaining · Recharged 1 time (1:3)",
      );
      assert.equal(rechBadge.label, "충전 3회 · 재충전 1회");
      assert.ok(
        rechBadge.title.includes("1회 재충전됨"),
        `Charge tooltip should translate recharged text: ${rechBadge.title}`,
      );
      const pidHint = deducePriceCandidates("scroll labeled READ ME", 20, { charisma: 12 });
      assert.ok(pidHint, "20 Au scroll should yield Price ID hint");
      const koPid = formatDisplayPriceId(pidHint!);
      assert.ok(koPid.summary.startsWith("가격 감정:"), `Price ID summary must be localized: ${koPid.summary}`);
      assert.ok(koPid.tooltip.startsWith("기본가 "), `Price ID tooltip must be localized: ${koPid.tooltip}`);
      // 5. Threat Guide short tags & all 13 previously-leaking monster hover tips
      for (const shortTag of [
        "Curse",
        "Demon Lord",
        "Major Demon",
        "Heavy Melee",
        "Corrosive",
        "Lawful",
        "Cleric Spells & Curses",
      ]) {
        const tp = translateThreatProfileKo(shortTag, "");
        assert.notEqual(tp.headline, shortTag, `Threat tag leaked in English: ${shortTag}`);
      }
      const lichProfile = getMonsterThreatProfile("arch-lich");
      assert.ok(lichProfile);
      const koLich = translateThreatProfileKo(lichProfile!.headline, lichProfile!.tip);
      assert.notEqual(koLich.tip, lichProfile!.tip, "Lich hover tip must be translated");
      // 6. Hero Sheet intrinsics & sources, Dungeon Atlas Drawbridge & Stash Spot
      for (const intr of [
        "Drain Res",
        "Auto-Search",
        "See Invis",
        "Invisible",
        "Teleport Ctrl",
        "Water Walk",
        "Flying",
        "Teleportitis",
      ]) {
        assert.notEqual(tIntrinsicLabel(intr), intr, `Intrinsic pill leaked in English: ${intr}`);
      }
      assert.equal(formatDisplayIntrinsicSource("Observed"), "관찰됨");
      assert.equal(formatDisplayIntrinsicSource("Active status"), "현재 상태");
      assert.equal(tAtlasFeature("Drawbridge"), "도개교");
      assert.equal(formatDisplayStashSpot("Floor (12, 8)"), "바닥 (12, 8)");
      // 7. GETLIN Assist, Misclick Modals, Spell Cards, Crystal Ball, Conducts, Overview, IME hint, Co-op, Replay
      const koWish = localizeGetlinAssist(buildGetlinAssist("For what do you wish?"));
      assert.equal(koWish.title, "소원 빌기");
      assert.ok(
        koWish.options[0].label.includes("은룡 비늘 갑옷"),
        `Wish preset must localize: ${koWish.options[0].label}`,
      );
      const koWarn = formatDisplayMisclickWarning({
        title: "Bag of Holding Explosion Risk!",
        body: "...",
        confirmLabel: "Put In Anyway",
      });
      assert.equal(koWarn.title, "차원의 가방 폭발 위험!");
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
        "영문 키보드로 전환하거나 / 키로 행동 메뉴를 여세요.",
      );
      assert.equal(tCoopStatus("Waiting for MCP server..."), "MCP 서버 대기 중...");
      assert.equal(tAlignmentLabel("Lawful"), "질서");
      assert.equal(tStatAbbrev("STR"), "힘");
      assert.equal(formatDisplayReplayProgress("Encoding MP4 (10/100 frames)…"), "MP4 인코딩 중 (10/100 프레임)…");
      assert.equal(formatDisplayReplayError("Export cancelled"), "내보내기가 취소되었습니다.");
      assert.equal(
        translateEnginePromptKo("Adjust inventory letter to what?"),
        "아이템 슬롯을 어떤 문자로 변경할까요?",
      );
      assert.equal(
        translateEngineMessageKo("Wait!  There's something there you can't see!"),
        "잠깐! 보이지 않는 무언가가 거기에 있습니다!",
      );
      assert.equal(
        translateEngineMessageKo("Wait!  There's a hidden monster there!"),
        "잠깐! 거기에 몬스터가 숨어 있습니다!",
      );
      assert.equal(
        translateEngineMessageKo("Wait!  That chest is really a small mimic!"),
        "잠깐! 저 상자는 사실 소형 미믹입니다!",
      );
      assert.equal(
        translateEngineMessageKo("You cannot auto-explore while blind."),
        "실명 상태에서는 자동 탐험을 할 수 없습니다.",
      );
      assert.equal(
        translateEngineMessageKo("Blinded — Auto-Explore paused."),
        "실명 상태가 되어 자동 탐험을 중단했습니다.",
      );
      assert.equal(translateEngineMessageKo("A gush of water hits you!"), "물줄기가 당신에게 쏟아졌습니다!");
      assert.equal(
        translateEngineMessageKo("A gush of water hits the kitten!"),
        "물줄기가 아기 고양이에게 쏟아졌습니다!",
      );
      assert.equal(
        translateEngineMessageKo("A gush of water hits you on the head!"),
        "물줄기가 당신의 머리에 쏟아졌습니다!",
      );
      assert.equal(
        translateEngineMessageKo("A gush of water hits your right arm!"),
        "물줄기가 당신의 오른팔에 쏟아졌습니다!",
      );
      assert.equal(translateEngineMessageKo("You are caught in a bear trap."), "곰 덫에 발이 잡혀 있습니다.");
      assert.equal(translateEngineMessageKo("You finally wriggle free."), "마침내 몸을 비틀어 빠져나왔습니다!");
      assert.equal(
        translateEngineMessageKo("You crawl to the edge of the pit."),
        "구덩이 가장자리로 기어 올라왔습니다.",
      );
      assert.equal(
        translateEngineMessageKo("You produce a strange whistling sound."),
        "기묘한 휘파람 소리를 냈습니다.",
      );
      assert.equal(translateEngineMessageKo("Your kitten shifts location."), "아기 고양이가 위치를 옮겼습니다.");
      assert.equal(
        translateEngineMessageKo("You hear an A note squeak in the distance."),
        "멀리서 A음으로 삐걱거리는 소리가 들립니다.",
      );
      assert.equal(
        translateEngineMessageKo("A board beneath you squeaks a C note loudly."),
        "발밑의 널빤지가 C음으로 크게 삐걱거렸습니다.",
      );
      assert.equal(
        translateEngineMessageKo("A board beneath the kitten squeaks an E note loudly."),
        "아기 고양이 발밑의 널빤지가 E음으로 크게 삐걱거렸습니다.",
      );
      assert.equal(translateEngineMessageKo("You succeed in unlocking the chest."), "상자의 잠금을 해제했습니다.");
      assert.equal(translateEnginePromptKo("Unlock it with your key?"), "열쇠로 잠금을 해제하시겠습니까?");
      assert.equal(
        translateEnginePromptKo("There is a large box here; unlock it?"),
        "이곳에 큰 상자가 있습니다. 잠금을 해제하시겠습니까?",
      );
      assert.equal(
        translateEngineMessageKo("The book was coated with contact poison!"),
        "마법서에 접촉 독이 발려 있었습니다!",
      );
      assert.equal(translateEngineMessageKo("The spellbook crumbles to dust!"), "마법서가 가루가 되어 부서졌습니다!");
      assert.equal(
        translateEngineMessageKo('You know "force bolt" quite well already.'),
        '"역장 화살" 주문은 이미 충분히 잘 알고 있습니다.',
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
      assert.equal(translateEnginePromptKo("Step into vapor cloud?"), "정말로 수증기 구름 쪽으로 들어가시겠습니까?");
      assert.equal(
        translateEnginePromptKo("Step into that poison gas cloud?"),
        "정말로 독가스 구름 쪽으로 들어가시겠습니까?",
      );
      assert.equal(
        translateEngineMessageKo("The gas cloud around you dissipates."),
        "주변의 가스 구름이 흩어졌습니다.",
      );
      assert.equal(translateEngineMessageKo("You stumble into a spider web!"), "거미줄에 걸려들었습니다!");
      assert.equal(translateEngineMessageKo("The goblin is caught in a spider web."), "고블린이 거미줄에 걸렸습니다.");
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
        "이곳에 빈 열린 상자가 있습니다. 내용물을 쏟으시겠습니까?",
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
        mainSrc.includes('#touch-dpad button[data-dir="${k}"]') &&
          !mainSrc.includes('#touch-dpad button[data-key="${k}"]'),
        "Touch D-pad tooltips must target data-dir attributes matching web/index.html",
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
        "Blinded — Auto-Explore paused.",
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
        "Direct click-to-walk on known tiles should still work while blind",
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
        const t2 = findAutoExploreTarget(
          blindCells,
          { x: 11, y: 5 },
          null,
          undefined,
          false,
          new Set(["10,5", "11,5"]),
        );
        assert.equal(
          t2,
          null,
          "Must not ping-pong back to already-visited frontier tile when no new tiles were revealed",
        );
      }
      assert.ok(
        mainSrc.includes('pushSyntheticHeroBubble("You cannot auto-explore while blind."') &&
          mainSrc.includes("visitedExploreFrontiers"),
        "main.ts must block Auto-Explore while blind and track visitedExploreFrontiers to prevent oscillation",
      );
      assert.ok(
        mainSrc.includes("const isDiag = Math.abs(dx) === 1 && Math.abs(dy) === 1;") &&
          mainSrc.includes("isDoorCell(session.cells, tx, ty, meta)"),
        "Clicking an adjacent diagonal tile across a doorway must auto-detour via A* instead of sending a rejected diagonal step",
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
      translateEngineMessageKo('You read: "Move around with WASD, Arrow keys, or click any tile"').includes(
        "WASD, 방향키",
      ),
    );
    assert.ok(
      translateEngineMessageKo('You read: "Pick up items with Space (or click Pick Up below your hero)"').includes(
        "아이템을 주우세요",
      ),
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
      "용암벽에 빠지지 않도록 발걸음을 피했습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You avoid stepping into the wall of water."),
      "물벽에 빠지지 않도록 발걸음을 피했습니다.",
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
    assert.equal(
      translateEngineMessageKo("But luckily the gas cloud blows away!"),
      "하지만 다행히 가스 구름이 바람에 흩어졌습니다!",
    );
    assert.equal(
      translateEngineMessageKo("But luckily the poisoned needle misses!"),
      "하지만 다행히 독침이 빗나갔습니다!",
    );
    assert.equal(
      translateEngineMessageKo("A cloud of noxious gas billows from the chest."),
      "상자에서 유독한 가스 구름이 뿜어져 나옵니다.",
    );
    assert.equal(
      translateEngineMessageKo("You feel a needle prick your finger."),
      "독침이 당신의 손가락을 따끔하게 찔렀습니다.",
    );
    assert.equal(translateEngineMessageKo("The chest explodes!"), "상자가 폭발했습니다!");
    assert.equal(translateEngineMessageKo("You cannot pass through the bars."), "철창을 통과할 수 없습니다.");
    assert.equal(translateEngineMessageKo("That drawbridge is up!"), "도개교가 올라가 있습니다!");
    assert.equal(translateEngineMessageKo("It's solid stone."), "단단한 암벽입니다.");
    assert.equal(translateEngineMessageKo("It's a tree."), "나무입니다.");
    assert.equal(translateEngineMessageKo("A boulder blocks your path."), "바위가 길을 막고 있습니다.");
    assert.equal(translateEngineMessageKo("You cannot pass that way."), "그 방향으로는 지나갈 수 없습니다.");
    assert.equal(
      translateEngineMessageKo("Your body is too large to fit through."),
      "몸집이 너무 커서 지나갈 수 없습니다.",
    );
    assert.equal(translateEngineMessageKo("The iron bars are dissolved!"), "철창이 녹아내렸습니다!");
    assert.equal(translateEngineMessageKo("You can't. It is cursed."), "해제할 수 없습니다. 저주에 걸려 있습니다.");
    assert.equal(translateEngineMessageKo("You can't.  They are cursed."), "해제할 수 없습니다. 저주에 걸려 있습니다.");
    assert.equal(
      translateEngineMessageKo("Your long sword is welded to your hand!"),
      "롱소드가 저주에 걸려 손에 들러붙었습니다!",
    );
    assert.equal(
      translateEngineMessageKo("You cannot drop something welded to your hand."),
      "손에 들러붙은 장비는 버릴 수 없습니다.",
    );
    assert.equal(
      translateEngineMessageKo("For some reason, you cannot drop the loadstone!"),
      "무슨 이유에서인지 무거운 돌을 버릴 수 없습니다!",
    );

    // Complete interactive tutorial walkthrough coverage (tut-1.lua, tut-2.lua, nhlib.lua, nhcore.lua)
    assert.equal(
      translateEngineMessageKo('You read: "You "quaff" potions with \'q\'".'),
      "바닥 글씨: \"'q' 키로 물약을 마실 수 있습니다.\"",
    );
    assert.equal(translateEngineMessageKo("You find a squeaky board."), "삐걱이는 바닥을 발견했습니다!");
    assert.equal(translateEngineMessageKo("You find a sleeping gas trap."), "수면 가스 함정을 발견했습니다!");
    assert.equal(
      translateEngineMessageKo("Looks like you're getting hungry.  You'll starve to death, unless you eat something."),
      "배가 고파지기 시작했습니다. 무언가 먹지 않으면 굶어 죽게 됩니다.",
    );
    assert.equal(
      translateEngineMessageKo("Comestibles are eaten with 'e'"),
      "'e' 키나 가방(E) → 먹기로 식량을 먹을 수 있습니다.",
    );
    assert.equal(translateEngineMessageKo("You climb up the stairs."), "계단을 올라갔습니다.");
    assert.equal(translateEngineMessageKo("You climb down the stairs."), "계단을 내려갔습니다.");
    assert.equal(translateEngineMessageKo('You learn "light".'), '"빛" 주문을 배웠습니다.');
    assert.equal(translateEngineMessageKo("You begin to memorize the runes."), "마법서의 룬 문자를 외우기 시작합니다.");
    assert.equal(translateEngineMessageKo("You stop studying."), "마법서 학습을 중단했습니다.");
    assert.equal(translateEngineMessageKo("You detect the presence of objects."), "아이템의 기척을 감지했습니다.");
    assert.equal(
      translateEngineMessageKo("You reveal 2 secret doors and a trap!"),
      "비밀 문 2개 및 함정 1개를 발견했습니다!",
    );
    assert.equal(
      translateEngineMessageKo("You stagger under your heavy load.  Movement is very hard."),
      "무거운 짐에 비틀거립니다. 이동하기 매우 힘듭니다.",
    );
    assert.equal(translateEngineMessageKo("You feel here a knife."), "바닥에서 나이프가 만져집니다.");
    assert.equal(translateEngineMessageKo("You begin two-weapon combat."), "쌍수 전투를 시작합니다.");
    assert.equal(translateEngineMessageKo("You activated a magic portal!"), "마법 포털을 작동시켰습니다!");
    assert.equal(
      translateEnginePromptKo("There are 2 candy bars here; eat one?"),
      "바닥에 초코바 2개가 있습니다. 하나 드시겠습니까?",
    );
    assert.equal(translateEnginePromptKo("Things that are here"), "현재 바닥에 있는 물건");
    assert.equal(
      translateEnginePromptKo("Tip: Farlooking or selecting a map location"),
      "팁: 지도 둘러보기 및 위치 선택",
    );
    assert.equal(isItemListWindowTitle("Things that are here"), true);

    // C-corpus topic pack coverage & live fuzz regressions
    assert.equal(
      translateEngineMessageKo("The Angel of Odin zaps you with a magic missile!"),
      "오딘의 천사가 당신에게 마법 화살을 발사했습니다!",
    );
    assert.equal(translateEngineMessageKo("But it reflects from your shield!"), "하지만 방패에서 튕겨 나갔습니다!");
    assert.equal(
      translateEngineMessageKo("The purple worm swallows you whole!"),
      "보라 지렁이가 당신을 통째로 삼켜 버렸습니다!",
    );
    assert.equal(
      translateEngineMessageKo("As you pronounce the formula on it, the scroll disappears."),
      "주문을 외우자 두루마리가 사라졌습니다.",
    );
    assert.equal(translateEngineMessageKo("You turn into a giant rat!"), "거대 쥐로 변신했습니다!");
    assert.equal(translateEngineMessageKo("Ooph! This tastes like liquid fire!"), "윽! 불타는 독주 같은 맛이 납니다!");
    assert.equal(
      translateEngineMessageKo("You find you must drop your quarterstaff!"),
      "어쩔 수 없이 육척봉을 떨어뜨려야 했습니다!",
    );
    assert.equal(translateEngineMessageKo("The Orb of Fate damages your vision!"), "운명의 보주가 시야를 해칩니다!");
    assert.equal(
      translateEngineMessageKo("Pestilence moves the Angel of Loki out of the way!"),
      "역병의 기사가 로키의 천사를 옆으로 밀어냈습니다!",
    );
    assert.equal(
      translateEngineMessageKo("The guardian Angel of Tyr knocks the fire ant backward with a powerful blow!"),
      "티르의 수호 천사가 강력한 일격으로 불개미를 날려 버렸습니다!",
    );
    assert.equal(
      translateEngineMessageKo("The guardian Angel of Tyr's silver mace is not affected by heat."),
      "티르의 수호 천사의 은 메이스는 열기의 영향을 받지 않았습니다.",
    );
    assert.equal(
      translateEngineMessageKo("Your wand of cancellation breaks apart and explodes!"),
      "무효화의 마법봉이 산산이 부서지며 폭발했습니다!",
    );
    assert.equal(translateEngineMessageKo("The cobra's bite was poisoned!"), "코브라의 이빨에 독이 묻어 있었습니다!");
    assert.equal(translateEngineMessageKo("You return to dwarven form!"), "드워프의 본래 모습으로 되돌아왔습니다!");
    assert.equal(
      translateEngineMessageKo("The blast of poison gas whizzes by you!"),
      "독가스 광선이 당신 옆을 휙 스쳐 지나갔습니다!",
    );
    assert.equal(translateTerrainNameKo("Engraving in a Room"), "바닥 글씨 (방 안)");
    assert.equal(koLocalePack.translateAttributeLine?.("It is nighttime."), "현재 시각: 밤입니다.");
    assert.equal(translateEngineMessageKo("You feel smart!"), "머리가 한층 똑똑해진 기분이 듭니다!");
    assert.equal(translateEngineMessageKo("You feel very strong!"), "힘이 넘쳐흐르는 기분이 듭니다!");
    assert.equal(translateEngineMessageKo("You feel clumsy!"), "몸놀림이 둔하고 서툴러진 기분이 듭니다!");
    assert.equal(translateEngineMessageKo("You feel stealthy!"), "발소리가 은밀해진 기분이 듭니다!");
    assert.equal(
      translateEngineMessageKo("You're already as smart as you can get."),
      "이미 지능이 최대치에 도달해 더 오르지 않습니다.",
    );
    assert.equal(translateEngineMessageKo("Your innate wisdom has improved."), "타고난 지혜가 향상되었습니다.");
    assert.equal(
      translateEngineMessageKo("You have so little stamina, the wand of lightning drops from your grasp."),
      "체력이 너무 부족해 번개의 마법봉이 손에서 떨어졌습니다.",
    );
    assert.equal(
      translateEngineMessageKo("A blessed wand of lightning (0:3) hits the floor."),
      "축복받은 번개의 마법봉 · 충전 3이 바닥에 부딪혔습니다.",
    );
    assert.equal(translateEngineMessageKo("Your magic lamp catches light!"), "마법 램프에 불이 붙었습니다!");
    assert.equal(
      translateEngineMessageKo("Your magic marker can't create braille text."),
      "마법 마커로는 점자 글을 적을 수 없습니다.",
    );
    assert.equal(translateEngineMessageKo("A dart misses you."), "다트의 공격이 빗나갔습니다.");
    assert.equal(translateEngineMessageKo("The blast of flowers hits you!"), "꽃 광선에 맞았습니다!");
    assert.equal(
      translateEngineMessageKo("The 1st dagger misses your kitten."),
      "1번째 단검이 아기 고양이 공격에 빗나갔습니다.",
    );
    assert.equal(translateEngineMessageKo("Your feet are frozen to the floor!"), "양발이 바닥에 꽁꽁 얼어붙었습니다!");
    assert.equal(
      translateEngineMessageKo("Your quarterstaff is covered by a shimmering opalescent shield!"),
      "육척봉이 찬란한 오팔빛 보호막으로 감싸였습니다!",
    );
    assert.equal(
      translateEngineMessageKo("The scroll catches fire and you burn your hands."),
      "두루마리에 불이 붙어 양손에 화상을 입었습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You feel that eating the kitten was a bad idea."),
      "아기 고양이를 먹은 것은 좋지 않은 생각이었다는 느낌이 듭니다.",
    );
    assert.equal(
      translateEnginePromptKo("In what direction do you want to dig? [njb>]"),
      "어느 방향으로 파시겠습니까?",
    );
    assert.equal(
      translateEnginePromptKo("What would you like to identify first?"),
      "먼저 어떤 아이템을 감정하시겠습니까?",
    );
    assert.equal(
      translateEnginePromptKo("Do you want a list of species genocided and extinct?"),
      "멸종 및 절멸한 몬스터 종 목록을 보시겠습니까?",
    );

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
          checkMapClickHazard(formatTileDisplayName("molten lava", 1316), "trap", false)!,
        );
        assert.equal(lavaWarn.title, "용암 위로 이동할까요?");
        const cloudWarn = formatDisplayMisclickWarning(
          checkMapClickHazard(formatTileDisplayName("poison cloud", 1390), "trap", false)!,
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
        isHoverPathAlignedWithHero(
          [
            { x: 19, y: 10 },
            { x: 18, y: 10 },
          ],
          20,
          10,
        ),
        true,
        "Adjacent first step is valid",
      );
      assert.equal(
        isHoverPathAlignedWithHero(
          [
            { x: 19, y: 9 },
            { x: 18, y: 9 },
          ],
          20,
          10,
        ),
        true,
        "Diagonal adjacent first step is valid",
      );
      assert.equal(
        isHoverPathAlignedWithHero(
          [
            { x: 13, y: 9 },
            { x: 14, y: 9 },
            { x: 19, y: 10 },
          ],
          20,
          10,
        ),
        false,
        "Stale path starting 7 tiles away from moved hero must be rejected",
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
      { code: "ja", shortLabel: "日本語", nativeLabel: "日本語", bcp47: "ja", aliases: ["ja", "jp", "japanese"] },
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

    // Prefix-indexed pattern matcher must produce identical results to linear scan and index >50% of rules
    {
      const allRules = collectKoPatternRules(KO_MESSAGE_PACKS, "patterns");
      const idx = compileKoPatternIndex(allRules);
      assert.ok(
        idx.wildcard.length < idx.totalRules * 0.65,
        `Expected prefix index to bucket >35% of rules (wild=${idx.wildcard.length}/${idx.totalRules})`,
      );
      const slotTr = {
        withJosa,
        mon: translateMonsterNameKo,
        item: translateItemNameKo,
        terr: translateTerrainNameKo,
        spell: translateSpellNameKo,
        deity: (raw: string) => raw,
      };
      const samples = [
        "The goblin drops a dagger.",
        "You feel rather warm.",
        "The scroll catches fire and you burn your hands.",
        "The guardian Angel of Tyr knocks the fire ant backward with a powerful blow!",
        "Your magic marker can't create braille text.",
        '"Come back when you have more gold!"',
        "You bought a dagger for 10 gold pieces.",
        "Your potion of healing freezes and shatters!",
        "The bottle crashes on your head and breaks into shards.",
        "The blast of poison gas hits the horned devil.",
      ];
      for (const sample of samples) {
        assert.equal(
          runKoPatternIndex(sample, idx, slotTr),
          runKoPatternRules(sample, allRules, slotTr),
          `Index mismatch on: ${sample}`,
        );
      }

      // 224. Dynamic C string-table families (insight.c, end.c, timeout.c, sounds.c, shk.c, pray.c, zap.c, eat.c, potion.c, attrib.c) & 10,000-turn fuzz regressions
      const assertKo = (en: string, fn: (s: string) => string = translateEngineMessageKo) => {
        const ko = fn(en);
        assert.ok(/[\uAC00-\uD7A3]/.test(ko), `Expected Korean output for "${en}", got "${ko}"`);
        assert.ok(
          !/안으로 쏟아져 들어갔습니다/.test(ko) || en.includes("tumble"),
          `Misfired container-pour regex on "${en}" -> "${ko}"`,
        );
        assert.ok(
          !/금화가 사라졌습니다/.test(ko) || en.includes("vanish"),
          `Misfired gold-loss regex on "${en}" -> "${ko}"`,
        );
        return ko;
      };
      // insight.c enlightenment (present + past + conducts + achievements)
      assertKo("You are the Hand of Elbereth.", translateAttributeLineKo);
      assertKo("You were piously aligned.", translateAttributeLineKo);
      assertKo("You are fire resistant.", translateAttributeLineKo);
      assertKo("You are burdened; movement is slightly slowed.", translateAttributeLineKo);
      assertKo("You have never had a pet.", translateConductLineKo);
      assertKo("You have entered the Gnomish Mines.", translateConductLineKo);
      assertKo("You ascended!", translateConductLineKo);
      // end.c deaths[] & ends[] summary
      assertKo("turned into slime", translateDeathCauseKo);
      assertKo("ascended", translateDeathCauseKo);
      assertKo("You died in The Dungeons of Doom on dungeon level 12 with 4500 points,");
      assertKo("and 300 pieces of gold, after 2100 moves.");
      // timeout.c, attrib.c, do.c, hack.c, mthrowu.c
      assertKo("You are feeling mildly nauseated.");
      assertKo("You find it hard to breathe.");
      assertKo("You start to feel bloated.");
      assertKo("You feel innately weaker!");
      assertKo("The ice seems very soft and slushy.");
      assertKo("You have a sense of deja vu.");
      // sounds.c, shk.c, pray.c
      assertKo("The goblin meows.");
      assertKo("You bought a dagger for 10 gold pieces.");
      assertKo('The voice of Tyr booms out: "Thou hast angered me."');
      assert.ok(
        !translateEngineMessageKo('The voice of Tyr booms out: "Thou hast angered me."').includes("Tyr booms"),
        "godvoices[4] must not corrupt deity name with 'booms'",
      );
      // zap.c, eat.c, potion.c
      assertKo("Your potion of healing freezes and shatters!");
      assertKo("The bottle crashes on your head and breaks into shards.");
      assertKo("You consume homemade newt.");
      assertKo("You choke over your metal.");
      // 10,000-turn WASM fuzz regressions
      assert.equal(translateEngineMessageKo("(southeast): a blessed +1 mace."), "(남동): 축복받은 +1 메이스");
      assert.equal(
        translateEngineMessageKo("You add the \"healing\" spell to your repertoire, as 'b'."),
        "\"치유\" 주문을 'b' 슬롯에 등록했습니다.",
      );
      assertKo("The blast of poison gas hits the horned devil.");
      assertKo("The design features jellyfish on a yellow background.");
      assertKo("The Wizard of Yendor points all around, then curses.");
      assertKo("You are now wearing a wet towel around your head.");
      assertKo("This burns like acid!");
      assertKo("You succeed in opening the tin.");
      assertKo("To what level do you want to teleport?", translateEnginePromptKo);
      assertKo("In what direction do you want to chop?", translateEnginePromptKo);

      // 225. Death dialogs, 3-line NetHack 5.0.1 tombstone detection, and Morgue death-cause translations
      assertKo("Farvel Astrid the Valkyrie...", translateEnginePromptKo);
      assertKo("Goodbye Sam the Samurai...", translateEngineMessageKo);
      assertKo("Do you want to see what you had when you died?", translateEnginePromptKo);
      assertKo("Do you want to see what you had when you quit?", translateEnginePromptKo);
      assertKo("shot herself with a death ray", translateDeathCauseKo);
      assertKo("petrified by tasting cockatrice meat", translateDeathCauseKo);
      assertKo("killed by a falling rock", translateDeathCauseKo);
      assertKo("killed by a poisoned dart", translateDeathCauseKo);
      assertKo("killed by kicking a wall", translateDeathCauseKo);
      assertKo("killed by the wrath of Tyr", translateDeathCauseKo);
      assertKo("The goblin hits! You die...", translateDeathCauseKo);
      assertKo("You irradiate yourself with pure energy! You die.", translateDeathCauseKo);
      assertKo("You turn to stone.", translateDeathCauseKo);
      assert.ok(
        !/[A-Za-z]{4,}/.test(translateDeathCauseKo("killed by a falling rock")),
        "Death cause must have no leftover English words",
      );
      assert.ok(
        !/[A-Za-z]{4,}/.test(translateDeathCauseKo("shot herself with a death ray")),
        "Self-kill death cause must have no leftover English words",
      );
      assert.ok(
        !/[A-Za-z]{4,}/.test(translateDeathCauseKo("petrified by tasting cockatrice meat")),
        "Cockatrice petrification death cause must have no leftover English words",
      );
      assertKo("<- You were here.", translateOverviewNoteKo);
      assertKo("Final resting place for", translateOverviewNoteKo);
      assertKo("you, shot yourself with a death ray.", translateOverviewNoteKo);
    }

    // Lazy-loading guardrail: i18n/index.ts must only dynamically import locales/ko, never statically
    const routerSrc = fs.readFileSync(nodePath.resolve("web/src/i18n/index.ts"), "utf8");
    assert.ok(
      !/from\s+["']\.\/(?:koEngine|locales\/ko)/.test(routerSrc),
      "i18n/index.ts must not statically import Korean pack",
    );
    assert.ok(
      routerSrc.includes('import("./locales/ko/index")'),
      "i18n/index.ts must lazy-load Korean pack via dynamic import()",
    );

    // Dock globe language switcher sits directly beside #btn-settings for language-agnostic recovery
    const indexHtmlSrc = fs.readFileSync(nodePath.resolve("web/index.html"), "utf8");
    const settingsBtnIdx = indexHtmlSrc.indexOf('id="btn-settings"');
    const langBtnIdx = indexHtmlSrc.indexOf('id="btn-lang"');
    assert.ok(settingsBtnIdx > 0 && langBtnIdx > settingsBtnIdx, "#btn-lang must appear right after #btn-settings");
    assert.ok(indexHtmlSrc.includes('id="dock-lang-menu"'), "#dock-lang-menu popover must exist in index.html");

    // 226. Overnight Korean localization fixes: molten lava, called class matching, rieul digits/letters, hardcoded particles, multi-prefix monsters, pet picks up, templateMatcher \b
    assert.ok(
      !/molten/i.test(translateEngineMessageKo("You are hit by molten lava!")),
      "Molten lava hit must translate cleanly",
    );
    assert.ok(
      !translateItemNameKo("a wand called teleportation").includes("두루마리"),
      "Wand called teleportation must not label as scroll",
    );
    assert.ok(
      !translateItemNameKo("a ring called invisibility").includes("물약"),
      "Ring called invisibility must not label as potion",
    );
    assert.equal(withJosa("레벨 1", "으로/로"), "레벨 1로");
    assert.equal(withJosa("7", "으로/로"), "7로");
    assert.equal(withJosa("8", "으로/로"), "8로");
    assert.equal(withJosa("scroll", "으로/로"), "scroll로");
    assert.equal(
      translateEngineMessageKo("You blow bubbles through a leather drum."),
      "가죽 북으로 물방울을 불었습니다.",
    );
    assert.equal(translateEngineMessageKo("You reveal a secret corridor!"), "비밀 복도 1곳을 발견했습니다!");
    assert.equal(translateEngineMessageKo("You find a secret corridor!"), "비밀 복도를 발견했습니다!");
    assert.equal(translateEngineMessageKo("You stop locking the chest."), "상자 잠금을 중단했습니다.");
    assert.equal(translateEngineMessageKo("Back on the floor."), "다시 바닥 위로 돌아왔습니다.");
    assert.equal(
      translateEngineMessageKo("You are currently chaotic instead of lawful."),
      "현재 성향이 질서가 아니라 혼돈입니다.",
    );
    assert.equal(translateMonsterNameKo("the peaceful shopkeeper"), "상점 주인");
    assert.equal(translateMonsterNameKo("a tame little dog"), "강아지");
    assert.equal(
      translateEngineMessageKo('You know "finger of death" quite well already.'),
      '"죽음의 손가락" 주문은 이미 충분히 잘 알고 있습니다.',
    );
    assert.ok(
      translateEngineMessageKo("Your little dog picks up a dagger.").startsWith("동료 "),
      "Pet picks up must preserve 동료 prefix",
    );

    const idxTest = compileKoPatternIndex([[/^You\b.*dead\.$/i, "죽었습니다."]]);
    const dummyTr = {
      withJosa,
      mon: translateMonsterNameKo,
      item: translateItemNameKo,
      terr: translateTerrainNameKo,
      spell: translateSpellNameKo,
      deity: (s: string) => s,
    };
    assert.equal(runKoPatternIndex("You're dead.", idxTest, dummyTr), "죽었습니다.");
    assert.equal(interpolateKoTemplate("{1:raw:와/과}", ["검", "검"] as unknown as RegExpMatchArray, dummyTr), "검과");

    // 227. Hawaiian shirt motifs, design patterns, T-shirt text, candy bar labels, and tattered/frayed erosion
    assert.equal(translateItemNameKo("Hawaiian Shirt"), "하와이안 셔츠");
    assert.equal(
      translateItemNameKo("a +0 Hawaiian shirt with a flamingo motif (being worn)"),
      "+0 하와이안 셔츠 · 홍학 무늬 · 착용 중",
    );
    assert.equal(translateItemNameKo("Hawaiian Shirt With A Palm Tree Motif"), "하와이안 셔츠 · 야자수 무늬");
    assert.equal(translateItemNameKo("a very tattered +0 Hawaiian shirt"), "심하게 해진 +0 하와이안 셔츠");
    assert.equal(translateItemNameKo('a +0 T-shirt with text "Kiss the cook"'), '+0 티셔츠 · "Kiss the cook" 문구');
    assert.equal(translateItemNameKo('a candy bar labeled "Yummy"'), '초코바 · "Yummy" 라벨');
    assert.equal(
      translateEngineMessageKo("The design features flamingos on a blue background."),
      "푸른 바탕에 홍학 무늬가 그려져 있습니다.",
    );
    assert.equal(
      translateEngineMessageKo("It features palm trees on an abstract background."),
      "추상적인 바탕에 야자수 무늬가 그려져 있습니다.",
    );

    // 228. Tin varieties (spinach, deep fried, homemade, soup, vegetarian), figurines, eggs, Popeye
    assert.equal(translateItemNameKo("a tin of spinach"), "시금치 통조림");
    assert.equal(translateItemNameKo("Tin of Spinach"), "시금치 통조림");
    assert.equal(translateItemNameKo("a tin of deep fried newt meat"), "바삭하게 튀긴 도롱뇽 통조림");
    assert.equal(translateItemNameKo("a homemade tin of kobold meat"), "수제 코볼트 통조림");
    assert.equal(translateItemNameKo("a tin of pickled lichen"), "절인 이끼 괴물 통조림");
    assert.equal(translateItemNameKo("a tin of soup made from giant rat meat"), "거대 쥐 수프 통조림");
    assert.equal(translateItemNameKo("a figurine of an archon"), "아르콘 조각상");
    assert.equal(translateItemNameKo("a cockatrice egg"), "코카트리스 알");
    assert.equal(translateEngineMessageKo("You consume deep fried newt."), "바삭하게 튀긴 도롱뇽을 먹어 치웠습니다.");
    assert.equal(translateEngineMessageKo("This makes you feel like Popeye!"), "뽀빠이가 된 듯한 기분이 듭니다!");
    assert.equal(translateEngineMessageKo("It smells like chicken."), "닭고기 냄새가 납니다.");

    // 229. Endgame ascension disclosures: Final headers, defense bonus, bones levels, multi-kill vanquished, plurals, genocided species, Achievements
    assert.equal(translateMonsterNameKo("Wizard of Yendor (5 Times)"), "옌도르의 마법사 (5회)");
    assert.equal(translateMonsterNameKo("Hezrous"), "헤즈로우");
    assert.equal(translateMonsterNameKo("Yetis"), "예티");
    assert.equal(translateMonsterNameKo("erinyes (extinct)"), "에리니에스 (절멸)");
    assert.equal(translateMonsterNameKo("arch-liches"), "아크 리치");
    assert.equal(
      translateAttributeLineKo("You had a small defense bonus (+4)."),
      "신성 보호 방어 보너스 (+4)를 받았습니다.",
    );
    assert.equal(translateAttributeLineKo("You didn't encounter any bones levels."), "유골 층을 마주친 적이 없습니다.");
    assert.equal(translateConductLineKo("Achievements"), "업적");
    assert.equal(translateConductLineKo("Achievement"), "업적");
    assert.equal(translateConductLineKo("Voluntary Challenge:"), "수행 기록");
    assert.equal(translateEngineMessageKo("5 species genocided. 1 species extinct."), "5종 멸종 · 1종 절멸.");
    assert.equal(translateOverviewLevelKo("Astral Plane: <- You are here."), "아스트랄 차원 · ← 현재 위치");
    assert.equal(translateOverviewLevelKo("Plane of Water:"), "물의 차원");
    assert.equal(translateOverviewLevelKo("A temple and an altar to Tyr."), "티르의 신전 및 제단");
    assert.equal(translateOverviewNoteKo("A temple and an altar to Tyr."), "티르의 신전 및 제단");
    assert.equal(
      translateOverviewNoteKo("One way stairs up to The Elemental Planes"),
      "원소의 차원 방면 일방통행 올라가는 계단",
    );
    assert.equal(
      translateOverviewNoteKo('The castle (play notes "AFEGG" to open or close drawbridge)'),
      '성채 (도개교 선율: "AFEGG")',
    );
    assert.equal(translateOverviewNoteKo("Given quest by the Norn"), "노른에게 퀘스트를 부여받음");
    assert.equal(translateEngineMessageKo("No Points Name Hp [max]"), "순위  점수  이름  체력 [최대]");
    assert.ok(
      translateEngineMessageKo(
        "You went to your reward with 3014748 points, Excalibur (worth 4000 zorkmids and 10000 points) and 7 pieces of gold, after 68546 moves. You were level 20 with a maximum of 216 hit points when you ascended.",
      ).includes("3,014,748점") &&
        translateEngineMessageKo(
          "You went to your reward with 3014748 points, Excalibur (worth 4000 zorkmids and 10000 points) and 7 pieces of gold, after 68546 moves. You were level 20 with a maximum of 216 hit points when you ascended.",
        ).includes("엑스칼리버"),
    );

    // 230. Live mobile Korean playthrough fixes: possessive combat phrases & nomovemsg awakenings
    assert.equal(
      translateEngineMessageKo("The combat suddenly awakens you."),
      "전투 소란에 갑자기 잠에서 깨어났습니다.",
    );
    assert.equal(translateEngineMessageKo("The explosion awakens you!"), "폭발 소리에 잠에서 깨어났습니다!");
    assert.equal(
      translateEngineMessageKo("Aggravated, you are jolted into full consciousness."),
      "분노로 정신이 번쩍 들어 완전히 깨어났습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You are splashed by the green mold's acid!"),
      "녹색 곰팡이의 산성액 세례를 받았습니다!",
    );
    assert.equal(
      translateEngineMessageKo("The orc is splashed by the green mold's acid!"),
      "오크가 녹색 곰팡이의 산성액 세례를 받았습니다!",
    );
    assert.equal(
      translateEngineMessageKo("The orc is splashed by your acid!"),
      "오크가 당신의 산성액 세례를 받았습니다!",
    );
    assert.equal(
      translateEngineMessageKo("Your blow glances off the goblin's iron helm."),
      "일격이 고블린의 철제 투구에 빗겨 나갔습니다.",
    );
    assert.equal(translateEngineMessageKo("The dart was poisoned!"), "다트에 독이 묻어 있었습니다!");
    assert.equal(
      translateEngineMessageKo("You brush against the floating eye's body."),
      "떠다니는 눈의 몸에 스쳤습니다.",
    );
    assert.equal(translateEngineMessageKo("You finish your prayer."), "기도를 마쳤습니다.");
    assert.equal(translateOverviewNoteKo("A wand shop"), "마법봉 상점");
    assert.equal(translateOverviewNoteKo("A ring shop"), "반지 상점");
    assert.equal(translateOverviewNoteKo("A vegetarian food shop"), "채식 식료품점");
    assert.equal(
      translateEngineMessageKo("1 1006 Astrid-Val-Dwa-Fem-Law died in The Dungeons of Doom"),
      "1위  1,006점  Astrid-Val-Dwa-Fem-Law  운명의 던전에서 사망",
    );
    assert.equal(
      translateEngineMessageKo("on level 10. Killed by a vampire bat. - [49]"),
      "지하 10층 · 흡혈 박쥐에게 사망  체력 - [49]",
    );
    assert.equal(
      translateEngineMessageKo("1 3014748 Astrid-Val-Dwa-Fem-Law ascended to demigoddess-hood. 216 [216]"),
      "1위  3,014,748점  Astrid-Val-Dwa-Fem-Law  반신으로 승천  체력 216 [216]",
    );
    assert.equal(
      translateEngineMessageKo("The mountain nymph charms you.  You gladly hand over your shield."),
      "산 님프가 당신을 매혹합니다. 기꺼이 방패를 건네줍니다.",
    );
    assert.equal(
      translateEngineMessageKo("The beautiful mountain nymph seduces you and you take off your shield."),
      "아름다운 산 님프가 당신을 유혹해 방패를 벗습니다.",
    );
    assert.equal(
      translateEngineMessageKo("She stole an uncursed +3 small shield."),
      "그녀가 일반 +3 소형 방패를 훔쳐 갔습니다.",
    );
    assert.equal(
      translateEngineMessageKo("You finish taking off your armor."),
      "갑옷을 벗었습니다.",
    );
  }
});
