/**
 * Internationalization core for NetHack Web (English & Korean).
 *
 * Language resolution priority:
 *   1. URL query parameter (?lang=ko or ?lang=en) — shareable links always win
 *   2. Persisted localStorage preference (nethack_web_lang_v1)
 *   3. Default "en"
 */

import {
  translateAppearanceKo,
  translateAttrSectionTitleKo,
  translateAttributeLineKo,
  translateDeathCauseKo,
  translateEngineMessageKo,
  translateEnginePromptKo,
  translateHeroTitleKo,
  translateItemNameKo,
  translateLevelDescKo,
  translateMonsterNameKo,
  translatePrologueKo,
  translateTerrainNameKo,
  translateThreatProfileKo,
} from "./koEngine";

export type Locale = "en" | "ko";

const LOCALE_STORAGE_KEY = "nethack_web_lang_v1";

export function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const low = raw.trim().toLowerCase();
  if (low === "ko" || low.startsWith("ko-") || low === "kr" || low === "korean") return "ko";
  if (low === "en" || low.startsWith("en-") || low === "english") return "en";
  return null;
}

export function resolveInitialLocale(search?: string, stored?: string | null): Locale {
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const fromUrl = normalizeLocale(params.get("lang"));
      if (fromUrl) return fromUrl;
    } catch {
      // ignore invalid query strings
    }
  }
  const fromStorage = normalizeLocale(stored);
  if (fromStorage) return fromStorage;
  return "en";
}

function detectInitialLocale(): Locale {
  const search = typeof window !== "undefined" ? window.location.search : "";
  let stored: string | null = null;
  try {
    if (typeof localStorage !== "undefined") {
      stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    }
  } catch {
    stored = null;
  }
  return resolveInitialLocale(search, stored);
}

let currentLocale: Locale = detectInitialLocale();
const listeners = new Set<(loc: Locale) => void>();

export function getLocale(): Locale {
  return currentLocale;
}

export function isKorean(): boolean {
  return currentLocale === "ko";
}

export function buildLocalizedUrl(currentHref: string, locale: Locale): string {
  try {
    const u = new URL(currentHref);
    if (locale === "ko") {
      u.searchParams.set("lang", "ko");
    } else if (u.searchParams.has("lang")) {
      u.searchParams.set("lang", "en");
    }
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return currentHref;
  }
}

export function setLocale(locale: Locale, opts?: { syncUrl?: boolean }): void {
  const changed = currentLocale !== locale;
  currentLocale = locale;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    // ignore storage errors
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
    document.body?.classList.toggle("lang-ko", locale === "ko");
  }
  if (opts?.syncUrl !== false && typeof window !== "undefined" && window.history?.replaceState) {
    const nextUrl = buildLocalizedUrl(window.location.href, locale);
    try {
      window.history.replaceState(null, "", nextUrl);
    } catch {
      // ignore history errors in sandboxed frames
    }
  }
  if (changed) {
    for (const cb of listeners) {
      try { cb(locale); } catch {}
    }
  }
}

export function onLocaleChange(cb: (loc: Locale) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// =========================================================================
// Structured UI Dictionary (EN -> KO)
// =========================================================================

const KO_UI: Record<string, string> = {
  // Page & Start Modal
  "app.title": "NetHack 5.0.1 · 한국어 WebGL2 에디션",
  "start.title": "NetHack 5.0.1 · WebGL2 셰이더 코어",
  "start.subtitle":
    "타일을 클릭해 이동·공격·문 열기를 조작하고, 우클릭이나 길게 누르기로 상황별 행동 버블을 여세요. 기존 넷핵 단축키도 언제든 그대로 작동합니다.",
  "start.hero_placeholder": "영웅 이름",
  "start.import": ".nhsav 불러오기",
  "start.replay": "리플레이 보기",
  "start.hof": "명예의 전당",
  "start.resume": "브라우저 저장 이어하기",

  // 13 Starter Roles
  "role.Valkyrie": "발키리",
  "role.Barbarian": "야만전사",
  "role.Samurai": "사무라이",
  "role.Wizard": "마법사",
  "role.Rogue": "도적",
  "role.Archeologist": "고고학자",
  "role.Knight": "기사",
  "role.Monk": "수도승",
  "role.Priest": "사제",
  "role.Healer": "치유사",
  "role.Ranger": "레인저",
  "role.Caveman": "원시인",
  "role.Tourist": "관광객",
  "race.dwarf": "드워프",
  "race.human": "인간",
  "race.elf": "엘프",
  "race.gnome": "노움",
  "roleTag.Best starter": "초보자 추천",
  "roleTag.High HP melee": "높은 체력 근접",
  "roleTag.Katana + bow": "카타나 + 활",
  "roleTag.Spells + cloak": "마법 + 망토",
  "roleTag.Daggers + stealth": "단검 + 은신",
  "roleTag.Pick-axe + whip": "곡괭이 + 채찍",
  "roleTag.Lance + jump": "랜스 + 도약",
  "roleTag.Martial arts + spells": "무술 + 마법",
  "roleTag.BUC sense + mace": "저주 감지 + 메이스",
  "roleTag.Healing + stethoscope": "치유 + 청진기",
  "roleTag.Bow + cloak": "활 + 망토",
  "roleTag.Club + sling": "곤봉 + 새총",
  "roleTag.Camera + gold": "카메라 + 금화",

  // Core HUD & Dock
  "hud.log": "기록",
  "hud.chronicle": "모험 기록",
  "hud.atlas": "던전 지도",
  "hud.gear": "장비",
  "hud.food": "포만",
  "hud.eat": "먹기",
  "hud.inventory": "가방",
  "hud.actions_title": "던전 행동",
  "hud.actions_placeholder": "행동을 입력하고 Enter를 누르세요 (한글/영문)...",
  "hud.dock.actions": "행동",
  "hud.dock.explore": "자동탐험",
  "hud.dock.bag": "가방",
  "hud.dock.save": "저장",
  "hud.dock.settings": "설정",

  // Hunger & Encumbrance
  "hunger.Satiated": "배부름",
  "hunger.Not Hungry": "양호",
  "hunger.Fed": "양호",
  "hunger.Hungry": "허기",
  "hunger.Weak": "허약",
  "hunger.Fainting": "기절 직전",
  "hunger.Fainted": "기절",
  "hunger.Starved": "아사",
  "cap.Burdened": "무거움",
  "cap.Stressed": "압박",
  "cap.Strained": "과적",
  "cap.Overtaxed": "과부하",
  "cap.Overloaded": "이동 불가",

  // Conditions
  "cond.Blind": "실명",
  "cond.Conf": "혼란",
  "cond.Stun": "기절",
  "cond.Hallu": "환각",
  "cond.FoodPois": "식중독",
  "cond.Ill": "질병",
  "cond.Slime": "슬라임화",
  "cond.Stone": "석화 중",
  "cond.Lev": "부유",
  "cond.Trapped": "함정",
  "cond.Grabbed": "붙잡힘",
  "cond.Held": "구속됨",
  "cond.ESP": "텔레파시",

  // Settings Modal
  "settings.title": "설정",
  "settings.language": "언어 · Language",
  "settings.language_desc": "화면 UI, 프롬프트, 전투 기록을 한국어 또는 영어로 즉시 전환합니다. (?lang=ko 공유 지원)",
  "settings.controls": "키보드 조작",
  "settings.controls_desc": "모던은 WASD + Space/Tab을, 클래식은 전통 넷핵 hjkl 단축키를 사용합니다.",
  "settings.modern": "모던",
  "settings.classic": "클래식",
  "settings.visual": "화면 스타일",
  "settings.visual_desc": "셰이더 코어 CRT, 선명한 픽셀 아트, 네오 ASCII 중 선택합니다.",
  "settings.sound": "효과음",
  "settings.sound_desc": "발소리, 전투, 문, 아이템 사용 시 절차적 던전 효과음을 재생합니다.",
  "settings.on": "켜짐",
  "settings.muted": "음소거",
  "settings.dpad": "8방향 터치 패드",
  "settings.dpad_desc": "모바일·태블릿 한 손 플레이를 위한 화면 방향 패드입니다.",
  "settings.hidden": "숨김",
  "settings.visible": "표시",
  "settings.replay": "리플레이 및 영상 내보내기",
  "settings.replay_btn": "리플레이 스튜디오",
  "settings.coop": "AI 협동 브리지",
  "settings.coop_off": "끔",
  "settings.coop_observe": "관찰",
  "settings.coop_suggest": "제안",
  "settings.coop_coplay": "협동",
  "settings.done": "완료",

  // Actions Deck Categories & Labels
  "cat.Combat": "전투",
  "cat.Items": "아이템",
  "cat.Dungeon": "던전",
  "cat.Hero": "영웅",
  "act.Fire Quiver": "화살 발사",
  "act.Throw Item": "아이템 투척",
  "act.Cast Spell": "주문 시전",
  "act.Zap Wand": "마법봉 발사",
  "act.Swap Weapons": "무기 교체",
  "act.Two-Weapon Mode": "쌍수 모드",
  "act.Kick": "발차기",
  "act.Jump": "도약",
  "act.Teleport": "순간이동",
  "act.Write Elbereth (Dust)": "엘베레스 새기기 (먼지)",
  "act.Turn Undead": "언데드 퇴치",
  "act.Monster Ability": "몬스터 능력",
  "act.Mount / Ride": "탈것 탑승",
  "act.Pick Up Loot": "아이템 줍기",
  "act.Eat Food": "음식 먹기",
  "act.Drink / Quaff": "물약 마시기",
  "act.Read Scroll / Book": "두루마리·마법서 읽기",
  "act.Apply Tool": "도구 사용",
  "act.Use / Apply Tool": "도구 사용",
  "act.Dip Item": "아이템 담그기",
  "act.Wield Weapon": "무기 장착",
  "act.Wear Armor": "방어구 착용",
  "act.Take Off Armor": "방어구 벗기",
  "act.Put On Ring/Amulet": "반지·아뮬렛 착용",
  "act.Remove Accessory": "장신구 해제",
  "act.Quiver Ammo": "화살통 준비",
  "act.Rub Lamp / Stone": "램프·돌 문지르기",
  "act.Invoke Artifact": "유물 발동",
  "act.Loot Container": "상자·가방 열기",
  "act.Empty Container": "가방 비우기",
  "act.Drop Items": "아이템 버리기",
  "act.Name / Call": "이름·별칭 붙이기",
  "act.Auto-Explore": "자동 탐험",
  "act.Rest 15 Turns": "15턴 휴식",
  "act.Search Nearby": "주변 탐색",
  "act.Go to Stairs Down": "내려가는 계단으로 이동",
  "act.Go to Stairs Up": "올라가는 계단으로 이동",
  "act.Open Door": "문 열기",
  "act.Close Door": "문 닫기",
  "act.Force Lock": "자물쇠 강제 개방",
  "act.Untrap": "함정 해제",
  "act.Pray to God": "신께 기도",
  "act.Offer Sacrifice": "제물 바치기",
  "act.Pay Shopkeeper": "상점 결제",
  "act.Chat / Talk": "대화하기",
  "act.Engrave Floor": "바닥에 새기기",
  "act.Sit Down": "앉기",
  "act.Wipe Face": "얼굴 닦기",
  "act.Inspect Tile": "타일 살펴보기",
  "act.Skills / Enhance": "숙련도 강화",
  "act.Attributes": "능력치·특성",
  "act.Dungeon Atlas & Stash": "던전 지도 및 보관함",
  "act.Discoveries": "감정된 발견 목록",
  "act.Dungeon Overview": "던전 개요",
  "act.Conducts": "수행 기록",
  "act.Vanquished": "처치한 몬스터",
  "act.Event Journal": "전체 기록",
  "act.Encyclopedia": "백과사전",
  "act.Controls & Guide": "조작 안내",
  "act.Toggle Autopickup": "자동 줍기 전환",
  "act.Help Guide": "도움말",
  "act.Quit Run": "모험 포기",

  // Inventory Categories & Verbs
  "inv.All": "전체",
  "inv.Weapons": "무기",
  "inv.Armor": "방어구",
  "inv.Potions": "물약",
  "inv.Scrolls": "두루마리",
  "inv.Spellbooks": "마법서",
  "inv.Wands": "마법봉",
  "inv.Rings": "반지",
  "inv.Amulets": "아뮬렛",
  "inv.Tools": "도구",
  "inv.Food": "식량",
  "inv.Comestibles": "식량",
  "inv.Gems": "보석",
  "inv.Gems/Stones": "보석·돌",
  "inv.Coins": "금화",
  "inv.Artifacts": "유물",
  "inv.Venoms": "독액",
  "inv.Items": "아이템",
  "inv.Special": "특수 아이템",
  "inv.Unique Items Or Relics": "고유 유물 및 성물",
  "inv.Other": "기타",
  "inv.empty": "가방이 비어 있습니다.",
  "verb.Equip": "장착",
  "verb.Wield": "장착",
  "verb.Wear": "착용",
  "verb.Take Off": "벗기",
  "verb.Put On": "착용",
  "verb.Remove": "해제",
  "verb.Eat": "먹기",
  "verb.Drink": "마시기",
  "verb.Read": "읽기",
  "verb.Zap": "발사",
  "verb.Apply": "사용",
  "verb.Use": "사용",
  "verb.Open": "열기",
  "verb.Loot": "열기",
  "verb.Put In": "넣기",
  "verb.Take Out": "꺼내기",
  "verb.Drop": "버리기",
  "verb.Throw": "던지기",
  "verb.Quiver": "준비",
  "verb.Dip": "담그기",
  "verb.Rub": "문지르기",
  "verb.Invoke": "발동",
  "verb.Name": "이름",
  "verb.Call": "별칭",
  "verb.Light": "점화",
  "verb.Extinguish": "끄기",

  // Floor Bar & Context Actions
  "floor.Ascend": "올라가기",
  "floor.Descend": "내려가기",
  "floor.Drink Fountain": "분수 마시기",
  "floor.Dip": "담그기",
  "floor.Offer Amulet": "아뮬렛 바치기",
  "floor.Offer Corpse": "시체 바치기",
  "floor.Offer": "제물 바치기",
  "floor.Pray": "기도하기",
  "floor.Sit": "앉기",
  "floor.Pick Up": "줍기",
  "floor.Eat": "먹기",
  "floor.Open / Loot": "열기 / 루팅",
  "floor.Untrap": "함정 해제",
  "floor.Unlock Box": "상자 잠금 해제",
  "floor.Force Lock": "자물쇠 부수기",
  "floor.Unlock Door": "문 잠금 해제",
  "floor.Kick Door": "문 발로 차기",
  "floor.Open Door": "문 열기",
  "floor.Close Door": "문 닫기",
  "floor.Break Boulder": "바위 깨기",
  "floor.Search Walls (5×)": "주변 벽 탐색 (5회)",
  "floor.Go to Stairs Down": "내려가는 계단으로",
  "floor.Go to Stairs Up": "올라가는 계단으로",
  "floor.Stash in Bag": "가방에 넣기",
  "floor.Drop Items": "물건 버리기",
  "floor.Write Elbereth": "엘베레스 새기기",
  "floor.Pay Bill": "계산하기",
  "floor.Light Lamp": "램프 켜기",
  "floor.Extinguish Lamp": "램프 끄기",
  "floor.Wipe Face": "얼굴 닦기",
  "floor.Cure": "치료하기",

  // Threat Strip & Danger Tags
  "danger.Petrify": "석화",
  "danger.Paralysis": "마비",
  "danger.Drain": "레벨 흡수",
  "danger.Brain": "지능 흡수",
  "danger.Steal": "절도",
  "danger.Rust": "부식",
  "danger.Disenchant": "강화 해제",
  "danger.Breath": "브레스",
  "danger.Poison": "맹독",
  "danger.Boss": "보스",
  "danger.Rider": "기수",
  "danger.Slime": "슬라임",
  "danger.Lethal": "치명",

  // Co-op HUD
  "coop.live": "협동 연결됨",
  "coop.waiting": "협동 대기 중",
  "coop.human": "협동 · 직접 조작",
  "coop.accept": "수락",
  "coop.dismiss": "닫기",
  "coop.observe": "관찰",
  "coop.suggest": "제안",
  "coop.coplay": "협동",

  // Morgue, Victory, Hall of Fame, Generic Modals
  "modal.yes": "예",
  "modal.no": "아니오",
  "modal.cancel": "취소",
  "modal.confirm": "확인",
  "modal.close": "닫기",
  "modal.continue": "계속",
  "modal.done": "완료",
  "modal.view_ascension": "승천 기록 보기",
  "morgue.ascended": "승천 달성! 불멸의 전당에 올랐습니다!",
  "morgue.escaped": "던전 탈출 성공!",
  "morgue.ended": "모험 종료",
  "morgue.died": "전사하였습니다",
  "morgue.tab.gear": "장비 및 기록",
  "morgue.tab.vanquished": "처치한 적",
  "morgue.tab.intrinsics": "특성 및 수행",
  "morgue.copy": "모르그 기록 복사",
  "morgue.new_game": "새 모험 시작",
  "hof.title": "로컬 명예의 전당",
  "hof.empty": "아직 기록된 모험이 없습니다.",
  "atlas.title": "던전 지도 및 보관함",
  "atlas.branches": "탐험한 분기",
  "atlas.stash": "층별 보관함 검색",
  "atlas.search_placeholder": "보관한 아이템 검색 (예: altar, potion, 물약)...",
  "sheet.title": "착용 장비 및 확인된 특성",
  "sheet.equip": "장비 슬롯",
  "sheet.intrinsics": "확인된 특성",
  "dir.title": "방향을 선택하세요",
  "dir.self": "제자리",
  "dir.down": "아래",
  "dir.up": "위",
  "tutorial.title": "튜토리얼을 진행하시겠습니까?",
  "tutorial.play": "인터랙티브 튜토리얼",
  "tutorial.play_desc": "이동, 전투, 아이템 사용법을 단계별로 익힙니다.",
  "tutorial.doom": "운명의 던전 바로 입장",
  "tutorial.doom_desc": "표준 지하 1층 모험을 즉시 시작합니다.",
  "prologue.enter": "던전 입장",
  "prologue.hint": "아무 곳이나 클릭하거나 Enter를 눌러 시작하세요",
  "recent_log.hdr": "최근 모험 기록",
};

export function t(key: string, fallback?: string): string {
  if (currentLocale === "ko" && KO_UI[key]) {
    return KO_UI[key];
  }
  return fallback ?? key;
}

export function tFloorLabel(enLabel: string): string {
  if (currentLocale !== "ko") return enLabel;
  if (KO_UI[`floor.${enLabel}`]) return KO_UI[`floor.${enLabel}`];
  const pickM = enLabel.match(/^Pick Up \((\d+\+?)\)$/);
  if (pickM) return `줍기 (${pickM[1]})`;
  const payM = enLabel.match(/^Pay Bill \((\d+) Au\)$/);
  if (payM) return `계산하기 (${payM[1]} Au)`;
  return enLabel;
}

export function tActionLabel(enLabel: string): string {
  if (currentLocale !== "ko") return enLabel;
  return KO_UI[`act.${enLabel}`] || enLabel;
}

export function tVerbLabel(enVerb: string): string {
  if (currentLocale !== "ko") return enVerb;
  return KO_UI[`verb.${enVerb}`] || enVerb;
}

export function tDangerTag(enTag: string): string {
  if (currentLocale !== "ko") return enTag;
  return KO_UI[`danger.${enTag}`] || translateThreatProfileKo(enTag, "").headline;
}

export function tRoleName(role: string): string {
  if (currentLocale !== "ko") return role;
  return KO_UI[`role.${role}`] || role;
}

export function tRaceName(race: string): string {
  if (currentLocale !== "ko") return race;
  return KO_UI[`race.${race.toLowerCase()}`] || race;
}

export function tRoleTag(tag: string): string {
  if (currentLocale !== "ko") return tag;
  return KO_UI[`roleTag.${tag}`] || tag;
}

export function formatDisplayItem(raw: string): { text: string; hoverEn?: string } {
  if (currentLocale !== "ko") return { text: raw };
  const ko = translateItemNameKo(raw);
  return ko !== raw ? { text: ko, hoverEn: raw } : { text: raw };
}

export function formatDisplayMonster(raw: string): { text: string; hoverEn?: string } {
  if (currentLocale !== "ko") return { text: raw };
  const ko = translateMonsterNameKo(raw);
  return ko !== raw ? { text: ko, hoverEn: raw } : { text: raw };
}

export function formatDisplayTerrain(raw: string): { text: string; hoverEn?: string } {
  if (currentLocale !== "ko") return { text: raw };
  const ko = translateTerrainNameKo(raw);
  return ko !== raw ? { text: ko, hoverEn: raw } : { text: raw };
}

export function formatDisplayLevel(raw: string): string {
  return currentLocale === "ko" ? translateLevelDescKo(raw) : raw;
}

export function formatDisplayPrompt(raw: string): string {
  return currentLocale === "ko" ? translateEnginePromptKo(raw) : raw;
}

export function formatDisplayMessage(raw: string): string {
  return currentLocale === "ko" ? translateEngineMessageKo(raw) : raw;
}

export function formatDisplayDeathCause(raw: string): string {
  return currentLocale === "ko" ? translateDeathCauseKo(raw) : raw;
}

export function formatDisplayHeroTitle(raw: string): string {
  return currentLocale === "ko" ? translateHeroTitleKo(raw) : raw;
}

export function tContextActionLabel(enLabel: string): string {
  if (currentLocale !== "ko") return enLabel;
  const map: Record<string, string> = {
    // Container & YN choice labels
    "Look Inside": "안 들여다보기",
    "Take Out": "꺼내기",
    "Put In": "넣기",
    "Take Out & Put In": "꺼내고 넣기",
    "Put In & Take Out": "넣고 꺼내기",
    "Take Out, Then Put In": "꺼낸 뒤 넣기",
    "Put In, Then Take Out": "넣은 뒤 꺼내기",
    "Quick Stash": "빠른 보관",
    "Quick Stash Matching Items": "같은 물건 빠른 보관",
    "Stash One Item": "물건 하나 보관",
    "Next Container": "다음 상자·가방",
    "Empty Container": "내용물 비우기",
    "Show Menu": "목록 보기",
    "All Types": "전체 종류",
    "Unpaid Items": "미결제 물건",
    "Inspect": "살펴보기",
    "Skip This": "건너뛰기",
    "Open Full Morgue": "전체 모르그 보기",
    "No (Wipe & Rewrite)": "아니오 (지우고 새로 쓰기)",
    "Yes (Append)": "예 (덧붙이기)",
    "Right Hand": "오른손",
    "Left Hand": "왼손",
    "Hide": "숨기",
    "Spin Web": "거미줄 치기",
    "Drink from Fountain": "분수 물 마시기",
    "Drink from Sink": "세면대 물 마시기",
    "Drink a Potion Instead": "대신 물약 마시기",
    "Save & Exit": "저장하고 종료",
    "Quit Run": "모험 포기",
    "Buy": "구매",
    "Sell": "판매",
    "Pay": "결제",
    "Yes": "예",
    "No": "아니오",
    "Cancel": "취소",
    "Done": "완료",
    "Help": "도움말",
    // Do-what item menu labels
    "Drink Potion": "물약 마시기",
    "Read Scroll": "두루마리 읽기",
    "Study Spellbook": "마법서 학습",
    "Zap Wand": "마법봉 발사",
    "Wear Armor": "방어구 착용",
    "Take Off Armor": "방어구 벗기",
    "Wield Weapon": "무기 장착",
    "Unwield": "무기 해제",
    "Offer Sacrifice": "제물 바치기",
    "Buy Item": "아이템 구매",
    "Invoke Power": "유물 힘 발동",
    "Dip Item in Potion": "물약에 담그기",
    "Fire / Shoot": "사격 / 발사",
    "Fire Quivered": "화살통 사격",
    "Hold in Hands": "손에 들기",
    "Encyclopedia Info": "백과사전 정보",
    "Split Stack": "묶음 나누기",
    "Break Wand": "마법봉 부러뜨리기",
    "Rename": "이름·별칭 붙이기",
    "Light": "불 켜기",
    "Extinguish": "불 끄기",
    "Play": "연주하기",
    "Dig": "파기",
    "Ring the bell": "종 울리기",
    "Take a photograph": "사진 찍기",
    "Clean yourself": "얼굴·몸 닦기",
    "Write on something": "글씨 쓰기",
    "Flip a coin": "동전 던지기",
    "Arm this trap": "함정 설치",
    "Show something its reflection": "거울 비추기",
    "Listen through stethoscope": "청진기로 듣기",
    // Tile context actions
    "Walk Here": "여기로 이동",
    "Walk Through": "통과하기",
    "Walk Over": "건너가기",
    "Walk to Fountain": "분수로 이동",
    "Walk to Altar": "제단으로 이동",
    "Walk & Inspect": "이동 후 살펴보기",
    "Step Carefully": "조심해서 밟기",
    "Approach": "다가가기",
    "Talk / Pet": "대화 / 쓰다듬기",
    "Sacrifice": "제물 바치기",
    "Search Area": "주변 탐색",
    "Search Nearby": "주변 탐색",
    "Search for Secret Doors": "비밀문 탐색",
    "Inventory": "가방",
    "Throw Weapon": "무기 던지기",
    "Cast Spell": "주문 시전",
    "Apply": "사용하기",
    "Apply Key / Pick": "열쇠·따개 사용",
    "Unlock with Key/Pick": "열쇠·따개로 열기",
    "Dip Item": "아이템 담그기",
    "Dip Item in Fountain": "분수에 담그기",
    "Kick Fountain": "분수 발로 차기",
    "Kick Open": "발로 차서 열기",
    "Kick Wall": "벽 발로 차기",
    "Check / Untrap": "함정 확인·해제",
    "Wipe Face": "얼굴 닦기",
    "Apply Unicorn Horn": "유니콘의 뿔 사용",
    "Attack": "공격하기",
    "Melee Attack": "근접 공격",
    "Chat": "대화하기",
    "Chat / Talk": "대화하기",
    "Open Door": "문 열기",
    "Close Door": "문 닫기",
    "Kick Door": "문 발로 차기",
    "Unlock Door": "문 잠금 해제",
    "Search": "주변 탐색",
    "Search Here": "주변 탐색",
    "Inspect Tile": "타일 살펴보기",
    "Pick Up": "줍기",
    "Eat": "먹기",
    "Descend": "내려가기",
    "Ascend": "올라가기",
    "Drink": "마시기",
    "Drink Fountain": "분수 마시기",
    "Dip": "담그기",
    "Offer": "제물 바치기",
    "Pray": "기도하기",
    "Sit": "앉기",
    "Loot": "열기 / 루팅",
    "Open / Loot": "열기 / 루팅",
    "Untrap": "함정 해제",
    "Force Lock": "자물쇠 부수기",
    "Push Boulder": "바위 밀기",
    "Break Boulder": "바위 깨기",
    "Zap Toward": "이 방향으로 발사",
    "Throw Toward": "이 방향으로 투척",
    "Fire Toward": "이 방향으로 사격",
    "Swap Places": "자리 바꾸기",
    "Wait 1 Turn": "1턴 대기",
    "Rest 15 Turns": "15턴 휴식",
    "Auto-Explore": "자동 탐험",
    "Open Bag": "가방 열기",
    "Engrave": "바닥에 새기기",
    "Write Elbereth": "엘베레스 새기기",
    "Pay Shopkeeper": "계산하기",
    "Pay Bill": "계산하기",
    "Teleport Here": "여기로 순간이동",
    "Jump Here": "여기로 도약",
    "Drop": "버리기",
    "Throw": "던지기",
    "Name / Call": "이름·별칭 붙이기",
  };
  if (map[enLabel]) return map[enLabel];
  const lowKey = enLabel.trim().toLowerCase();
  for (const [k, v] of Object.entries(map)) {
    if (k.toLowerCase() === lowKey) return v;
  }
  if (KO_UI[`inv.${enLabel}`]) return KO_UI[`inv.${enLabel}`];
  // Dynamic "Attack <monster>" tile action
  const atkM = enLabel.trim().match(/^Attack\s+(.+)$/i);
  if (atkM) return `${translateMonsterNameKo(atkM[1])} 공격`;
  // Dynamic & raw iactions.c / pickup.c menu action fallbacks
  const low = enLabel.trim().toLowerCase();
  if (/^put on\b|^put (?:this|these)\b.*\bon\b/.test(low)) return "착용하기";
  if (/^remove (?:this|these)\b/.test(low)) return "해제하기";
  if (/^read (?:this|these)\b/.test(low)) return low.includes("spellbook") ? "마법서 학습" : "두루마리 읽기";
  if (/^quaff\b|^drink\b/.test(low)) return "물약 마시기";
  if (/^eat\b/.test(low)) return "먹기";
  if (/^zap (?:this|these)\b/.test(low)) return "마법봉 발사";
  if (/^wear (?:this|these)\b/.test(low)) return "방어구 착용";
  if (/^take off\b/.test(low)) return "방어구 벗기";
  if (/^wield (?:this|these)\b/.test(low)) return low.includes("in your") ? "손에 들기" : "무기 장착";
  if (/^un-?wield\b/.test(low)) return "무기 해제";
  if (/^drop (?:this|these)\b/.test(low)) return "버리기";
  if (/^throw (?:this|these)\b/.test(low)) return "던지기";
  if (/^rub\b/.test(low)) return "문지르기";
  if (/^light\b/.test(low)) return "불 켜기";
  if (/^extinguish\b/.test(low)) return "불 끄기";
  if (/^use\b|^apply\b/.test(low)) return "사용하기";
  if (/^dig\b/.test(low)) return "파기";
  if (/^blow\b/.test(low)) return "불기";
  if (/^play\b/.test(low)) return "연주하기";
  if (/^peer into\b/.test(low)) return "들여다보기";
  if (/^attach (?:this )?leash\b/.test(low)) return "목줄 채우기";
  if (/^detach (?:this )?leash\b/.test(low)) return "목줄 풀기";
  if (/^place (?:this )?saddle\b/.test(low)) return "안장 얹기";
  if (/^listen through\b/.test(low)) return "소리 듣기";
  if (/^lash out\b/.test(low)) return "채찍 휘두르기";
  if (/^grapple\b/.test(low)) return "갈고리 걸기";
  if (/^make this figurine\b/.test(low)) return "조각상 소환";
  if (/^dip\b/.test(low)) return "담그기";
  if (/^engrave\b|^write\b/.test(low)) return "글씨 새기기";
  if (/^quiver\b|^ready\b/.test(low)) return "화살통에 준비";
  if (/^swap\b/.test(low)) return "보조 무기로 교체";
  if (/^(?:re)?name\b|^call\b/.test(low)) return "이름·별칭 붙이기";
  if (/^take something out\b/.test(low)) return "꺼내기";
  if (/^put something in\b/.test(low)) return "넣기";
  if (/^look inside\b/.test(low)) return "안 들여다보기";
  if (/^do nothing\b/.test(low)) return "아무것도 안 하기";
  if (/^already wearing\b/.test(low)) return "이미 착용 중";
  if (/^already wielding\b/.test(low)) return "이미 장착 중";
  return tFloorLabel(enLabel);
}

export function tGearSlot(enSlot: string): string {
  if (currentLocale !== "ko") return enSlot;
  const map: Record<string, string> = {
    "Weapon": "무기",
    "Offhand": "보조 무기",
    "Shield": "방패",
    "Shield / Offhand": "방패 / 보조",
    "Armor": "갑옷",
    "Body Armor": "갑옷",
    "Cloak": "망토",
    "Helm": "투구",
    "Helmet": "투구",
    "Gloves": "장갑",
    "Boots": "장화",
    "Shirt": "셔츠",
    "Amulet": "아뮬렛",
    "Left Ring": "왼손 반지",
    "Right Ring": "오른손 반지",
    "Quiver": "화살통",
    "Blindfold": "눈가리개",
  };
  return map[enSlot] || enSlot;
}

export function tIntrinsicLabel(enLabel: string): string {
  if (currentLocale !== "ko") return enLabel;
  const map: Record<string, string> = {
    "Fire Res": "화염 저항",
    "Cold Res": "냉기 저항",
    "Shock Res": "전격 저항",
    "Poison Res": "독 저항",
    "Sleep Res": "수면 저항",
    "Disint Res": "분해 저항",
    "Acid Res": "산성 저항",
    "Magic Res": "마법 저항",
    "Reflection": "반사",
    "Telepathy": "텔레파시",
    "ESP": "텔레파시",
    "See Invisible": "투명 감지",
    "Fast": "가속",
    "Very Fast": "초가속",
    "Levitation": "부유",
    "Free Action": "자유 행동",
    "Conflict": "분쟁",
    "Stealth": "은신",
    "Warning": "경고",
    "Invisibility": "투명",
    "Displacement": "환영 회피",
    "Regeneration": "재생",
    "Slow Digestion": "소화 지연",
    "Life Saving": "생명 구원",
    "Teleport Control": "순간이동 제어",
    "Search": "탐색 강화",
  };
  return map[enLabel] || enLabel;
}

export function tBranchName(enBranch: string): string {
  if (currentLocale !== "ko") return enBranch;
  const map: Record<string, string> = {
    "Main Dungeon": "메인 던전",
    "Gnomish Mines": "노움 광산",
    "Sokoban": "소코반",
    "Quest": "직업 퀘스트",
    "Castle & Fort": "성채 및 요새",
    "Gehennom": "게헤놈",
    "Endgame Planes": "최종 차원",
  };
  return map[enBranch] || enBranch;
}

export function tAtlasFeature(enFeat: string): string {
  if (currentLocale !== "ko") return enFeat;
  const map: Record<string, string> = {
    "Altar": "제단",
    "Shop": "상점",
    "Fountain": "분수",
    "Throne": "왕좌",
    "Sink": "세면대",
    "Stairs Down": "내려가는 계단",
    "Stairs Up": "올라가는 계단",
    "Magic Portal": "마법 포털",
    "Grave": "무덤",
  };
  return map[enFeat] || enFeat;
}

export function tMenuOptionLabel(enLabel: string, enSub?: string): { label: string; sublabel?: string } {
  if (currentLocale !== "ko") return { label: enLabel, sublabel: enSub };
  if (enLabel === "Interactive Tutorial") {
    return {
      label: "인터랙티브 튜토리얼",
      sublabel: "이동, 전투, 아이템 사용법을 단계별로 익힙니다.",
    };
  }
  if (enLabel === "Enter the Dungeons of Doom") {
    return {
      label: "운명의 던전 바로 입장",
      sublabel: "표준 지하 1층 모험을 즉시 시작합니다.",
    };
  }
  if (enLabel === "Show All Items in Pack") {
    return {
      label: "가방 전체 물건 보기",
      sublabel: "현재 소지 중인 모든 아이템을 표시합니다.",
    };
  }
  if (enLabel === "Show Recommended Items") {
    return {
      label: "추천 물건만 보기",
      sublabel: "이 행동에 알맞은 아이템만 추려 봅니다.",
    };
  }
  if (enLabel === "Bare Hands") {
    return {
      label: "맨손",
      sublabel: "무기나 도구 없이 맨손을 사용합니다.",
    };
  }
  return { label: tContextActionLabel(enLabel), sublabel: enSub ? translateEngineMessageKo(enSub) : enSub };
}

export function formatDisplayChargeBadge(label: string, title: string): { label: string; title: string } {
  if (currentLocale !== "ko") return { label, title };
  const m = label.match(/^(\d+)\s+charges?$/i);
  const koLabel = m ? `충전 ${m[1]}회` : label === "0 charges" ? "충전 0회" : label;
  const koTitle =
    title === "No charges remaining"
      ? "남은 충전 횟수가 없습니다"
      : title.replace(/charges? remaining/i, "회 충전 남음").replace(/zapped (\d+) times?/i, "$1회 사용됨");
  return { label: koLabel, title: koTitle };
}

export {
  translateAppearanceKo,
  translateAttrSectionTitleKo,
  translateAttributeLineKo,
  translateItemNameKo,
  translateMonsterNameKo,
  translateTerrainNameKo,
  translateEnginePromptKo,
  translateEngineMessageKo,
  translateLevelDescKo,
  translateDeathCauseKo,
  translateHeroTitleKo,
  translatePrologueKo,
  translateThreatProfileKo,
};
