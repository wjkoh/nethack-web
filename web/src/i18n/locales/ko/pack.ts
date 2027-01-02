import type { GetlinAssistModel } from "../../../ui/getlinAssist";
import type { PriceIdHint } from "../../../ui/priceId";
import type { MisclickWarning } from "../../../ui/threatGuide";
import type { LocalePack } from "../../types";
import {
  translateAppearanceKo,
  translateAttrSectionTitleKo,
  translateAttributeLineKo,
  translateConductLineKo,
  translateDeathCauseKo,
  translateEngineMessageKo,
  translateEnginePromptKo,
  translateHeroTitleKo,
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
} from "./engine";

// =========================================================================
// Structured Korean UI Dictionary (supports {var} interpolation via tf())
// =========================================================================

export const KO_UI: Readonly<Record<string, string>> = {
  // Page & Start Modal
  "app.title": "NetHack 5.0.1 · 한국어 WebGL2 에디션",
  "start.title": "NetHack 5.0.1 · WebGL2 셰이더 코어",
  "start.subtitle":
    "타일을 클릭해 이동·공격·문 열기를 바로 실행하고, 우클릭이나 길게 누르기로 상황별 행동 메뉴를 여세요. 기존 NetHack 단축키도 그대로 작동합니다.",
  "start.hero_placeholder": "영웅 이름",
  "start.import": ".nhsav 불러오기",
  "start.replay": "리플레이 보기",
  "start.hof": "명예의 전당",
  "start.resume": "저장된 모험 이어하기",
  "start.lang_aria": "언어 선택",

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
  "roleTag.High HP melee": "높은 체력 · 근접",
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

  // Core HUD, Chrome & Dock
  "hud.log": "기록",
  "hud.chronicle": "모험 기록",
  "hud.copy": "복사",
  "hud.copied": "복사됨!",
  "hud.atlas": "던전 지도",
  "hud.recenter": "내 위치",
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
  "keys.modern": "조작: 모던",
  "keys.classic": "조작: 클래식",
  "tip.actions.modern": "모든 던전 행동 (Q 또는 /)",
  "tip.explore.modern": "가장 가까운 미탐험 구역 자동 탐험 (F)",
  "tip.inv.modern": "가방 열기 (E)",
  "tip.actions.classic": "모든 던전 행동 (#)",
  "tip.explore.classic": "가장 가까운 미탐험 구역 자동 탐험",
  "tip.inv.classic": "가방 열기 (i)",
  "chrome.threat_aria": "시야 내 위협 몬스터",
  "chrome.log_open": "모험 기록 열기",
  "chrome.log_copy": "모험 기록 복사",
  "chrome.minimap_tip": "클릭하여 던전 지도 및 보관함 열기",
  "chrome.atlas_tip": "던전 지도 및 보관함 검색",
  "chrome.recenter_tip": "내 위치로 카메라 되돌리기",
  "chrome.zoom_aria": "지도 확대/축소",
  "chrome.zoom_out": "지도 축소 (-)",
  "chrome.zoom_in": "지도 확대 (+)",
  "chrome.coop_aria": "AI 협동 브리지",
  "chrome.coop_modes_aria": "협동 권한 모드",
  "chrome.coop_observe_tip": "읽기 전용 전술 조언 모드",
  "chrome.coop_suggest_tip": "AI가 제안한 경로와 행동을 직접 수락하거나 닫을 수 있습니다",
  "chrome.coop_coplay_tip": "공동 조작 모드 · 키 입력이나 클릭 시 즉시 제어권이 돌아옵니다",
  "chrome.coop_off_tip": "AI 협동 브리지 연결 해제",
  "chrome.hero_title_tip": "착용 장비 및 특성 열기",
  "chrome.hero_sheet_tip": "착용 장비 및 특성",
  "chrome.dpad_aria": "터치 이동 패드",
  "chrome.dpad.y": "북서쪽 이동",
  "chrome.dpad.k": "북쪽 이동",
  "chrome.dpad.u": "북동쪽 이동",
  "chrome.dpad.h": "서쪽 이동",
  "chrome.dpad..": "상호작용 / 대기",
  "chrome.dpad.l": "동쪽 이동",
  "chrome.dpad.b": "남서쪽 이동",
  "chrome.dpad.j": "남쪽 이동",
  "chrome.dpad.n": "남동쪽 이동",
  "chrome.save_tip": "저장 및 내보내기 (.nhsav)",
  "chrome.settings_tip": "화면, 조작, 효과음 및 터치 설정",

  // Bubbles & Errors
  "bubble.dismiss": "클릭하여 닫기",
  "error.engine": "엔진 오류: {msg}",
  "error.webgl_init": "WebGL2 클라이언트 초기화 실패: {msg}",
  "error.coi_title": "Cross-Origin 격리 헤더 필요",
  "error.coi_body":
    "Cross-Origin-Opener-Policy 및 Cross-Origin-Embedder-Policy 헤더가 누락되어 SharedArrayBuffer를 사용할 수 없습니다.",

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

  // Conditions (all 24 BL_COND_NAMES + aliases)
  "cond.BareH": "맨손",
  "cond.Blind": "실명",
  "cond.Busy": "행동 중",
  "cond.Conf": "혼란",
  "cond.Deaf": "청각 상실",
  "cond.Fly": "비행",
  "cond.Stun": "기절",
  "cond.Glow": "발광",
  "cond.Hallu": "환각",
  "cond.FoodPois": "식중독",
  "cond.Ill": "질병",
  "cond.TermIll": "치명적 질병",
  "cond.InLava": "용암",
  "cond.Parlyz": "마비",
  "cond.Ride": "탑승",
  "cond.Sleep": "수면",
  "cond.Slime": "슬라임화",
  "cond.Stone": "석화 중",
  "cond.Strngl": "질식",
  "cond.Subm": "침수",
  "cond.Lev": "부유",
  "cond.Trap": "함정",
  "cond.Trapped": "함정",
  "cond.Grab": "붙잡힘",
  "cond.Grabbed": "붙잡힘",
  "cond.Held": "구속됨",
  "cond.WoundL": "다리 부상",
  "cond.ESP": "텔레파시",

  // Settings Modal
  "settings.title": "설정",
  "settings.language": "언어 · Language",
  "settings.language_desc": "화면 UI, 프롬프트, 전투 기록을 한국어 또는 영어로 즉시 전환합니다. (?lang=ko 공유 지원)",
  "settings.controls": "키보드 조작",
  "settings.controls_desc": "모던은 WASD + Space/Tab을, 클래식은 전통 NetHack hjkl 단축키를 사용합니다.",
  "settings.modern": "모던",
  "settings.classic": "클래식",
  "settings.visual": "화면 스타일",
  "settings.visual_desc": "셰이더 코어 CRT, 선명한 픽셀 아트, 네오 ASCII 중 선택합니다.",
  "settings.clean": "클린",
  "settings.sound": "효과음",
  "settings.sound_desc": "발소리, 전투, 문, 아이템 사용에 맞춰 던전 효과음을 재생합니다.",
  "settings.on": "켜짐",
  "settings.muted": "음소거",
  "settings.dpad": "8방향 터치 패드",
  "settings.dpad_desc": "모바일·태블릿 한 손 플레이를 위한 화면 방향 패드입니다.",
  "settings.hidden": "숨김",
  "settings.visible": "표시",
  "settings.replay": "리플레이 및 영상 내보내기",
  "settings.replay_desc": "최근 {count}턴 저장됨 (최대 {max}턴) · MP4 시청 및 다운로드",
  "settings.replay_btn": "리플레이 스튜디오",
  "settings.coop": "AI 협동 브리지",
  "settings.coop_desc": "이 브라우저 탭을 MCP 에이전트와 공유합니다 (task mcp:coop). 현재 상태: {status}",
  "settings.coop_url_tip": "agent/coop-mcp-server.mjs가 실행하는 로컬 WebSocket 주소",
  "settings.coop_off": "끔",
  "settings.coop_observe": "관찰",
  "settings.coop_suggest": "제안",
  "settings.coop_coplay": "협동",
  "settings.done": "완료",

  // Actions Deck Categories & Labels
  "actions.empty": "일치하는 행동이 없습니다.",
  "cat.Combat": "전투",
  "cat.Items": "아이템",
  "cat.Dungeon": "던전",
  "cat.Hero": "영웅",
  "act.Fire Quiver": "화살 발사",
  "act.Throw Item": "아이템 투척",
  "act.Cast Spell": "주문 시전",
  "act.Zap Wand": "마법봉 발사",
  "act.Swap Weapons": "무기 교체",
  "act.Two-Weapon Mode": "쌍수 전투 모드",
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
  "act.Empty Container": "상자·가방 비우기",
  "act.Drop Items": "아이템 버리기",
  "act.Name / Call": "이름·별칭 붙이기",
  "act.Auto-Explore": "자동 탐험",
  "act.Rest 15 Turns": "15턴 휴식",
  "act.Search Nearby": "주변 탐색",
  "act.Go to Stairs Down": "내려가는 계단으로 이동",
  "act.Go to Stairs Up": "올라가는 계단으로 이동",
  "act.Open Door": "문 열기",
  "act.Close Door": "문 닫기",
  "act.Force Lock": "자물쇠 부수기",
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
  "act.Discoveries": "발견 도감",
  "act.Dungeon Overview": "던전 개요",
  "act.Conducts": "수행 기록",
  "act.Vanquished": "처치한 몬스터",
  "act.Event Journal": "모험 기록",
  "act.Encyclopedia": "백과사전",
  "act.Controls & Guide": "조작 안내",
  "act.Toggle Autopickup": "자동 줍기 전환",
  "act.Help Guide": "도움말",
  "act.Quit Run": "모험 포기",

  // Inventory Categories, Pills & Verbs
  "item.slot": "슬롯 {slot}",
  "item.slot_tip": "가방 슬롯 {slot} · 턴이 지나도 이 아이템에 고정됩니다",
  "item.named_tip": "명칭: \"{label}\"",
  "item.unpaid": "미결제",
  "item.blessed": "축복",
  "item.cursed": "저주",
  "item.uncursed": "일반",
  "item.petrifies": "석화 주의!",
  "item.petrifies_gloves": "석화 · 장갑 필수",
  "inv.All": "전체",
  "inv.Weapons": "무기",
  "inv.Armor": "방어구",
  "inv.Potions": "물약",
  "inv.Scrolls": "두루마리",
  "inv.Spellbooks": "마법서",
  "inv.Wands": "마법봉",
  "inv.Jewelry": "장신구",
  "inv.Rings": "반지",
  "inv.Amulets": "아뮬렛",
  "inv.Tools": "도구",
  "inv.Food": "식량",
  "inv.Comestibles": "식량",
  "inv.Gems": "보석",
  "inv.Gems/Stones": "보석·돌",
  "inv.Coins": "금화",
  "inv.Gold": "금화",
  "inv.Artifacts": "유물",
  "inv.Venoms": "독액",
  "inv.Items": "아이템",
  "inv.Special": "특수 아이템",
  "inv.Unique Items Or Relics": "고유 유물 및 성물",
  "inv.Miscellaneous": "기타",
  "inv.In use": "사용 중",
  "inv.Inventory in use": "사용 중인 장비",
  "inv.Fighting Skills": "전투 숙련",
  "inv.Weapon Skills": "무기 숙련",
  "inv.Spellcasting Skills": "마법 숙련",
  "inv.Other": "기타",
  "inv.empty": "가방이 비어 있습니다.",
  "verb.Equip": "장착",
  "verb.Wield": "장착",
  "verb.Unwield": "해제",
  "verb.Wear": "착용",
  "verb.Take Off": "벗기",
  "verb.Put On": "착용",
  "verb.Remove": "해제",
  "verb.Eat": "먹기",
  "verb.Drink": "마시기",
  "verb.Read": "읽기",
  "verb.Read Spellbook": "마법서 읽기",
  "verb.Zap": "발사",
  "verb.Apply": "사용",
  "verb.Use": "사용",
  "verb.Use / Apply": "사용",
  "verb.Open": "열기",
  "verb.Loot": "열기",
  "verb.Open / Loot": "열기 / 뒤지기",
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
  "verb.Call / Name": "별칭 붙이기",
  "verb.Rename": "이름 변경",
  "verb.Light": "불 켜기",
  "verb.Extinguish": "불 끄기",

  // Floor Bar & Context Actions
  "floor.levitating_tip": "공중에 떠 있습니다. 부유 상태를 해제하세요 · English: {name}",
  "floor.more_capped": "외 {count}+개",
  "floor.more": "외 {count}개",
  "floor.Ascend": "올라가기",
  "floor.Descend": "내려가기",
  "floor.Drink Fountain": "분수 물 마시기",
  "floor.Drink Sink": "세면대 물 마시기",
  "floor.Dip": "담그기",
  "floor.Offer Amulet": "아뮬렛 바치기",
  "floor.Offer Corpse": "시체 바치기",
  "floor.Offer": "제물 바치기",
  "floor.Pray": "기도하기",
  "floor.Sit": "앉기",
  "floor.Pick Up": "줍기",
  "floor.Eat": "먹기",
  "floor.Read": "읽기",
  "floor.Open / Loot": "열기 / 뒤지기",
  "floor.Untrap": "함정 해제",
  "floor.Struggle Free": "빠져나오기",
  "floor.Remove Towel": "수건 벗기",
  "floor.Remove Blindfold": "눈가리개 벗기",
  "floor.Apply Unicorn Horn": "유니콘의 뿔 사용",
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
  "floor.Drop Items": "아이템 버리기",
  "floor.Write Elbereth": "엘베레스 새기기",
  "floor.Pay Bill": "계산하기",
  "floor.Light Lamp": "램프 켜기",
  "floor.Extinguish Lamp": "램프 끄기",
  "floor.Wipe Face": "얼굴 닦기",
  "floor.Cure": "치료하기",

  // Threat Strip & Danger Tags
  "threat.aim_tip": "{name} 방향으로 조준 · English: {en}",
  "threat.click_tip": "{name} ({dist}칸) · English: {en} · 클릭하여 행동",
  "threat.adj": "인접",
  "threat.dist": "{dist}칸",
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
  "coop.ai_acting": "협동 · AI 행동 중",
  "coop.suggestion": "AI 제안",
  "coop.accept": "수락",
  "coop.dismiss": "닫기",
  "coop.observe": "관찰",
  "coop.suggest": "제안",
  "coop.coplay": "협동",

  // Direction Pad & Tile Targeting
  "dir.title": "방향을 선택하세요",
  "dir.self": "제자리",
  "dir.down": "아래",
  "dir.up": "위",
  "dir.hint_modern": "WASD / 방향키 / 클릭 · . 제자리",
  "dir.hint_classic": "h j k l y u b n / 클릭 · . 제자리",
  "dir.down_key": "아래 (>)",
  "dir.down_tip": "아래 방향 (>)",
  "dir.up_key": "위 (<)",
  "dir.up_tip": "위 방향 (<)",
  "dir.key_tip": "방향 ({key})",
  "target.prompt": "목표 타일을 클릭하거나 선택하세요",
  "target.here": "현재 위치",

  // Hero Gear Sheet & Dungeon Atlas
  "sheet.title": "착용 장비 및 확인된 특성",
  "sheet.equip": "장비 슬롯",
  "sheet.intrinsics": "확인된 특성",
  "sheet.full_attr": "전체 능력치",
  "sheet.slot_tip": "{name} · 클릭하여 가방 열기",
  "sheet.slot_tip_en": "English: {en} · 클릭하여 가방 열기",
  "sheet.empty": "비어 있음",
  "sheet.no_intrinsics": "아직 확인된 저항력이나 고유 특성이 없습니다.",
  "sheet.intrinsic_tip": "English: {en} · 출처: {source}",
  "atlas.title": "던전 지도 및 보관함",
  "atlas.branches": "탐험한 분기",
  "atlas.stash": "층별 보관함 검색",
  "atlas.search_placeholder": "보관한 아이템 검색 (예: 제단, 물약, 반지)...",
  "atlas.stashed_count": "보관 {count}개",
  "atlas.go_down": "내려가기",
  "atlas.go_up": "올라가기",
  "atlas.go_portal": "포털로 이동",
  "atlas.empty": "던전을 탐험하면 방문한 분기와 층이 자동으로 기록됩니다.",
  "atlas.stash_no_match": "\"{query}\"에 해당하는 보관 아이템이 없습니다.",
  "atlas.stash_empty": "바닥 아이템 위를 지나가거나 상자·가방을 열면 층별 보관함에 자동으로 기록됩니다.",
  "atlas.walk_there": "이동하기",
  "atlas.nh_overview": "NetHack 던전 개요 (Ctrl+O)",

  // Native Info Sheets
  "info.attributes": "영웅 능력치 및 특성",
  "info.conducts": "수행 기록",
  "info.conduct_active": "유지 중",
  "info.conduct_note": "참고",
  "info.overview": "던전 탐험 개요",
  "info.vanquished_count": "처치한 몬스터 ({count})",
  "info.vanquished_empty": "아직 처치한 몬스터가 없습니다.",
  "info.vanquished_run_empty": "이번 모험에서 처치한 몬스터가 없습니다.",
  "info.genocided_title": "멸종 및 절멸한 몬스터 종",
  "info.genocided_empty": "멸종하거나 절멸한 몬스터 종이 없습니다.",

  // Prompts, Safety, Select Menus, Spells, Discoveries
  "safety.cursed_boh":
    "저주받은 차원의 가방 주의: 물건을 꺼낼 때 영구히 사라질 수 있습니다. 먼저 성수나 저주 해제로 저주를 푸세요.",
  "safety.boh_put":
    "차원의 가방 안전 주의: 무효화의 마법봉, 속임수 가방, 다른 차원의 가방은 절대 넣지 마세요.",
  "prompt.no_matching_items": "해당하는 아이템이 가방에 없습니다.",
  "prompt.bare_hands": "맨손",
  "prompt.show_all_items": "전체 보기",
  "prompt.letter_sub": "새 아이템 슬롯 문자를 선택하거나 취소를 눌러 기존 슬롯을 유지하세요.",
  "prompt.show_used_letters": "사용 중인 문자 보기",
  "prompt.symbol_sub": "이 층에서 찾을 아이템·지형 종류를 선택하거나 NetHack 기호 키를 누르세요.",
  "prompt.engrave_tip": "흐려진 엘베레스(Elbereth)를 새로 쓸 때는 기존 글씨를 지우고 다시 새기는 것이 안전합니다.",
  "prompt.delete_note": "마지막 음표 지우기",
  "menu.dungeon_info": "던전 정보",
  "menu.choose_option": "항목을 선택하세요",
  "menu.confirm_count": "선택 확인 ({count})",
  "menu.more_actions": "행동 더 보기 ({count}) ▸",
  "menu.hide_actions": "행동 접기 ▾",
  "menu.select_safe": "안전 항목 선택",
  "menu.select_all": "전체 선택",
  "menu.clear_all": "선택 해제",
  "spell.cost": "Lv {level} · 마력 {cost}",
  "spell.fail": "실패 {pct}%",
  "spell.forgotten": "잊힘",
  "spell.memory": "기억 {label}",
  "spell.sort": "주문 정렬",
  "codex.title": "발견 도감",
  "codex.subtitle": "이번 모험에서 {discovered}종 감정 · 전체 {total}종 확인",
  "codex.this_run": "이번 모험 ({count})",
  "codex.all_known": "전체 ({count})",
  "codex.role_known": "기본 지식",
  "codex.discovered": "이번 발견",
  "msg.view_run_summary": "모험 요약 보기",
  "msg.dungeon_messages": "던전 메시지",

  // Morgue, Victory, Hall of Fame, Cinematics, Generic Modals
  "modal.yes": "예",
  "modal.no": "아니오",
  "modal.cancel": "취소",
  "modal.confirm": "확인",
  "modal.close": "닫기",
  "modal.continue": "계속",
  "modal.done": "완료",
  "modal.back": "뒤로",
  "modal.view_ascension": "승천 기록 보기",
  "morgue.ascended": "승천 달성! 불멸의 전당에 올랐습니다!",
  "morgue.escaped": "던전 탈출 성공!",
  "morgue.ended": "모험 종료",
  "morgue.died": "전사했습니다",
  "morgue.turn_tag": "{turns}턴",
  "morgue.mode.ascended": "반신의 경지 달성",
  "morgue.mode.escaped": "생존 및 탈출",
  "morgue.mode.permadeath": "영구 사망 모드",
  "morgue.kill_tag": " · 처치 {count}마리",
  "morgue.stat.depth": "층수",
  "morgue.stat.turns": "턴 수",
  "morgue.stat.hp": "체력 / 최대",
  "morgue.stat.pw": "마력 / 최대",
  "morgue.stat.ac": "방어도 (AC)",
  "morgue.stat.xp": "경험치 레벨",
  "morgue.stat.gold": "금화",
  "morgue.stat.score": "점수",
  "morgue.stat.align": "성향",
  "morgue.attrs_line": "능력치: {attrs}",
  "morgue.identified_possessions": "감정된 최종 소지품 ({count})",
  "morgue.final_possessions": "최종 소지품 ({count})",
  "morgue.final_moments": "마지막 순간",
  "morgue.no_intrinsics": "이번 모험에서 기록된 특성이나 수행 내역이 없습니다.",
  "morgue.conducts_hdr": "수행 기록 및 업적",
  "morgue.genocided_hdr": "멸종시킨 몬스터 종",
  "morgue.replay_btn": "리플레이 및 MP4 내보내기",
  "morgue.tab.gear": "장비 및 기록",
  "morgue.tab.vanquished": "처치한 적",
  "morgue.tab.intrinsics": "특성 및 수행",
  "morgue.copy": "모험 결산 복사",
  "morgue.copy_ascension": "승천 기록 복사",
  "morgue.copied": "복사됨!",
  "morgue.new_game": "새 모험 시작",
  "hof.title": "명예의 전당 (로컬)",
  "hof.empty": "아직 기록된 모험이 없습니다.",
  "hof.col.hero": "영웅",
  "hof.col.depth": "층수",
  "hof.col.turns": "턴",
  "hof.col.score": "점수",
  "hof.col.outcome": "결과",
  "cinematics.tombstone_alt": "{name}의 묘비",
  "cinematics.crest_aria": "{name}의 승천 문장",
  "cinematics.crest_title": "승천 달성",
  "cinematics.crest_sub": "불멸의 반신 등극",
  "cinematics.crest_meta": "{gold} Au · {turns}턴",
  "cinematics.ascension_kicker": "아스트랄 차원 · 대제단",
  "cinematics.ascension_title": "불멸의 경지에 오르다",
  "tutorial.title": "튜토리얼을 진행하시겠습니까?",
  "tutorial.play": "인터랙티브 튜토리얼",
  "tutorial.play_desc": "이동, 전투, 아이템 사용법을 단계별로 익힙니다.",
  "tutorial.doom": "운명의 던전 바로 입장",
  "tutorial.doom_desc": "표준 지하 1층 모험을 즉시 시작합니다.",
  "prologue.enter": "던전 입장",
  "prologue.hint": "아무 곳이나 클릭하거나 Enter를 눌러 시작하세요",
  "recent_log.hdr": "최근 모험 기록",

  // Save Export & Controls Quick Guide
  "save.title": "모험이 안전하게 저장되었습니다",
  "save.body":
    "현재 NetHack 5.0.1 진행 상황이 브라우저 IndexedDB에 저장되었습니다. 기기 이동이나 캐시 초기화에 대비해 .nhsav 백업 파일을 다운로드할 수 있습니다.",
  "save.download": ".nhsav 백업 다운로드",
  "save.resume": "저장된 모험 이어하기",
  "save.new_game": "새 모험",
  "guide.title": "조작 안내 및 단축키",
  "guide.sec.modern": "모던 키보드 조작",
  "guide.sec.mouse": "마우스 및 터치",
  "guide.enc_btn": "기호 백과사전",
  "guide.row.wasd.k": "WASD / 방향키",
  "guide.row.wasd.v": "이동 및 근접 공격",
  "guide.row.diag.k": "Home / PgUp / End / PgDn",
  "guide.row.diag.v": "대각선 이동",
  "guide.row.space.k": "Space / Enter",
  "guide.row.space.v": "상황별 행동 실행 또는 대기",
  "guide.row.tab.k": "Tab",
  "guide.row.tab.v": "행동 및 버튼 전환",
  "guide.row.palette.k": "Q / /",
  "guide.row.palette.v": "던전 행동 명령 팔레트",
  "guide.row.bag.k": "E",
  "guide.row.bag.v": "가방 열기",
  "guide.row.explore.k": "F / R / .",
  "guide.row.explore.v": "자동 탐험 / 주변 탐색 / 1턴 대기",
  "guide.row.click.k": "타일 클릭 / 탭",
  "guide.row.click.v": "이동, 공격, 문 열기",
  "guide.row.rclick.k": "우클릭 / 길게 누르기",
  "guide.row.rclick.v": "타일 상황별 행동 메뉴",
  "guide.row.hover.k": "타일 위에 커서 올리기",
  "guide.row.hover.v": "몬스터 체력·위험도·영문 원문 확인",
  "guide.row.zoom.k": "- / + · 두 손가락 확대",
  "guide.row.zoom.v": "지도 확대 및 축소",
  "guide.row.pad.k": "터치 패드",
  "guide.row.pad.v": "모바일 8방향 조작 패드 (설정)",
  "guide.row.classic.k": "클래식 키 모드",
  "guide.row.classic.v": "전통 NetHack hjkl 및 a~z 슬롯 단축키",

  // Replay Studio & Cinema HUD
  "replay.title": "리플레이 스튜디오 및 영상 내보내기",
  "replay.summary_has": "{hero}의 {turns}턴 기록됨 · 예상 길이 {sec}초 ({frames}프레임, 30fps)",
  "replay.summary_empty":
    "아직 기록된 턴이 없습니다. 몇 턴 플레이하거나 .nhrep 리플레이 파일을 불러와 영상을 시청하거나 내보내세요.",
  "replay.preview_empty": "게임을 플레이하거나 .nhrep 파일을 불러와 WebGL2 리플레이를 미리 보세요",
  "replay.play": "재생",
  "replay.pause": "일시정지",
  "replay.frame_badge": "{turn}턴 · {dlvl} ({cur}/{total})",
  "replay.pacing_title": "영상 재생 속도",
  "replay.pacing_desc": "스마트 배속은 반복 휴식을 압축하고 보스전·유물·위기 순간을 강조합니다.",
  "replay.pacing.smart": "스마트 배속",
  "replay.pacing.realtime": "실시간",
  "replay.pacing.timelapse": "고속 타임랩스",
  "replay.load_err": "리플레이를 불러올 수 없습니다: {err}",
  "replay.load_btn": ".nhrep 불러오기",
  "replay.save_btn": ".nhrep 저장",
  "replay.export_btn": "MP4 영상 다운로드",
  "replay.init_encoder": "브라우저 H.264 인코더 초기화 중…",
  "replay.downloaded": "다운로드 완료: {fname} ({w}×{h}, {sec}초, {mb} MB, {codec})",
  "replay.export_err": "영상 내보내기 실패: {err}",
  "replay.hud_badge": "{dlvl}  ·  {turn}턴",
  "replay.adventurer": "모험가",

  // Hover Inspect Tooltip
  "inspect.pet": "동료",
  "inspect.peaceful": "우호",
  "inspect.hostile": "적대",
  "inspect.status.sleeping": "수면",
  "inspect.status.confused": "혼란",
  "inspect.status.stunned": "기절",
  "inspect.status.fleeing": "도주",
  "inspect.status.blind": "실명",
  "inspect.dist": "거리 {dist}칸",
  "inspect.mon_hint": "클릭: 행동 · 우클릭: 상세 메뉴",
  "inspect.pet_tag": " · 동료",
  "inspect.statue_tag": " · 석상",
  "inspect.tile_hint": "우클릭: 행동 메뉴",
};

// =========================================================================
// Korean Domain Formatters
// =========================================================================

function translateFloorLabelKo(enLabel: string): string {
  if (KO_UI[`floor.${enLabel}`]) return KO_UI[`floor.${enLabel}`];
  const pickM = enLabel.match(/^Pick Up \((\d+\+?)\)$/);
  if (pickM) return `줍기 (${pickM[1]})`;
  const payM = enLabel.match(/^Pay Bill \((\d+) Au\)$/);
  if (payM) return `계산하기 (${payM[1]} Au)`;
  return enLabel;
}

const CONTEXT_ACTION_KO: Readonly<Record<string, string>> = {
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
  "All": "전체",
  "All Types": "전체 종류",
  "Choose Count": "수량 입력",
  "Gold": "금화",
  "Iron Ball": "쇠구슬",
  "Rocks & Statues": "돌·석상",
  "Iron Chain": "쇠사슬",
  "Unpaid Items": "미결제 물건",
  "Inspect": "살펴보기",
  "Skip This": "건너뛰기",
  "Open Full Morgue": "전체 결산 보기",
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
  "Invoke Power": "유물 능력 발동",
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
  "Listen through stethoscope": "청진기로 소리 듣기",
  // Tile context actions
  "Walk Here": "여기로 이동",
  "Walk Through": "통과하기",
  "Walk Over": "건너가기",
  "Walk to Fountain": "분수로 이동",
  "Walk to Altar": "제단으로 이동",
  "Walk to Stairs Down": "내려가는 계단으로 이동",
  "Walk to Stairs Up": "올라가는 계단으로 이동",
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
  "Apply Key / Pick": "열쇠·자물쇠 따개 사용",
  "Unlock with Key/Pick": "열쇠·자물쇠 따개로 열기",
  "Dip Item": "아이템 담그기",
  "Dip Item in Fountain": "분수에 담그기",
  "Kick Fountain": "분수 발로 차기",
  "Kick Open": "발로 차서 열기",
  "Kick Wall": "벽 발로 차기",
  "Check / Untrap": "함정 확인·해제",
  "Wipe Face": "얼굴 닦기",
  "Remove Towel": "수건 벗기",
  "Remove Blindfold": "눈가리개 벗기",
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
  "Drink Fountain": "분수 물 마시기",
  "Dip": "담그기",
  "Offer": "제물 바치기",
  "Pray": "기도하기",
  "Sit": "앉기",
  "Loot": "열기 / 뒤지기",
  "Open / Loot": "열기 / 뒤지기",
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

function translateContextActionLabelKo(enLabel: string): string {
  if (CONTEXT_ACTION_KO[enLabel]) return CONTEXT_ACTION_KO[enLabel];
  const lowKey = enLabel.trim().toLowerCase();
  for (const [k, v] of Object.entries(CONTEXT_ACTION_KO)) {
    if (k.toLowerCase() === lowKey) return v;
  }
  if (KO_UI[`inv.${enLabel}`]) return KO_UI[`inv.${enLabel}`];
  const atkM = enLabel.trim().match(/^Attack\s+(.+)$/i);
  if (atkM) return `${translateMonsterNameKo(atkM[1])} 공격`;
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
  if (/^both ring (?:fingers|claws|tentacles) in use$/i.test(low)) return "양손에 이미 반지를 끼고 있음";
  if (/^hit yourself with this cream pie$/i.test(low)) return "자신에게 크림 파이 던지기";
  if (/^attach (?:this|these) to your candelabrum/i.test(low)) return "촛대에 꽂기 또는 불 켜기/끄기";
  if (/^clean yourself/i.test(low)) return "수건으로 얼굴·몸 닦기";
  if (/^wipe the floor with this towel$/i.test(low)) return "수건으로 바닥 닦기";
  if (/^scribble graffiti on the floor$/i.test(low)) return "바닥에 낙서하기";
  if (/^re-call or un-call/i.test(low)) return "종류 별칭 변경·삭제";
  if (/^look at the pattern on the shirt$/i.test(low)) return "셔츠 무늬 살펴보기";
  if (/^examine this tome$/i.test(low)) return "고서 살펴보기";
  if (/^wield the tin opener/i.test(low)) return "통조림 따개 장착";
  if (/^toggle two-weapon combat on$/i.test(low)) return "쌍수 전투 켜기";
  if (/^toggle two-weapon combat off$/i.test(low)) return "쌍수 전투 끄기";
  if (/^ring\b/.test(low)) return "종 울리기";
  if (/^untrap\b/.test(low)) return "함정 해제";
  if (/^force\b/.test(low)) return "자물쇠 부수기";
  if (/^give a class name\b/.test(low)) return "종류 별칭 붙이기";
  return translateFloorLabelKo(enLabel);
}

const GEAR_SLOT_KO: Readonly<Record<string, string>> = {
  Weapon: "무기",
  Offhand: "보조 무기",
  Shield: "방패",
  "Shield / Offhand": "방패 / 보조",
  Armor: "갑옷",
  "Body Armor": "갑옷",
  Cloak: "망토",
  Helm: "투구",
  Helmet: "투구",
  Gloves: "장갑",
  Boots: "장화",
  Shirt: "셔츠",
  Amulet: "아뮬렛",
  "Left Ring": "왼손 반지",
  "Right Ring": "오른손 반지",
  Quiver: "화살통",
  Blindfold: "눈가리개",
};

const INTRINSIC_LABEL_KO: Readonly<Record<string, string>> = {
  "Fire Res": "화염 저항",
  "Cold Res": "냉기 저항",
  "Shock Res": "전격 저항",
  "Poison Res": "독 저항",
  "Sleep Res": "수면 저항",
  "Disint Res": "분해 저항",
  "Acid Res": "산성 저항",
  "Magic Res": "마법 저항",
  "Drain Res": "흡수 저항",
  Reflection: "반사",
  Telepathy: "텔레파시",
  ESP: "텔레파시",
  "See Invisible": "투명 감지",
  "See Invis": "투명 감지",
  Fast: "가속",
  "Very Fast": "초가속",
  Levitation: "부유",
  Flying: "비행",
  "Water Walk": "수상 보행",
  "Free Action": "자유 행동",
  Conflict: "분쟁",
  Stealth: "은신",
  Warning: "경고",
  Invisibility: "투명",
  Invisible: "투명",
  Displacement: "환영 회피",
  Regeneration: "재생",
  "Slow Digestion": "소화 지연",
  "Life Saving": "생명 구원",
  "Teleport Control": "순간이동 제어",
  "Teleport Ctrl": "순간이동 제어",
  Teleportitis: "무작위 순간이동",
  Search: "탐색 강화",
  "Auto-Search": "자동 탐색",
};

const BRANCH_NAME_KO: Readonly<Record<string, string>> = {
  "Main Dungeon": "메인 던전",
  "Gnomish Mines": "노움 광산",
  Sokoban: "소코반",
  Quest: "직업 퀘스트",
  "Castle & Fort": "성채 및 요새",
  Gehennom: "게헤놈",
  "Endgame Planes": "최종 차원",
};

const ATLAS_FEATURE_KO: Readonly<Record<string, string>> = {
  Altar: "제단",
  Shop: "상점",
  Fountain: "분수",
  Throne: "왕좌",
  Sink: "세면대",
  "Stairs Down": "내려가는 계단",
  "Stairs Up": "올라가는 계단",
  "Magic Portal": "마법 포털",
  Grave: "무덤",
  Drawbridge: "도개교",
};

function translateMenuOptionLabelKo(enLabel: string, enSub?: string): { label: string; sublabel?: string } {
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
  const low = enLabel.trim().toLowerCase();
  const specialMenuMap: Record<string, string> = {
    "your fingertip": "손가락 끝",
    "your fingers": "손가락",
    "your bare hands": "맨손",
    "your gloved hands": "장갑 낀 손",
    "your bare hands (wielded)": "맨손 (장착 중)",
    "bare hands (no weapon)": "맨손 (무기 없음)",
    "gloved hands (no weapon)": "장갑 낀 손 (무기 없음)",
    "your hands": "양손",
    "empty quiver": "빈 화살통",
    "empty quiver (nothing readied)": "빈 화살통 (준비된 탄약 없음)",
    "on the floor": "바닥에 쏟기",
    "on the ground": "땅에 쏟기",
    "auto-select every relevant item": "해당하는 모든 아이템 자동 선택",
    "auto-select every item being worn or wielded": "착용·장착 중인 모든 아이템 자동 선택",
    "all worn and wielded types": "착용·장착 중인 모든 종류",
    "unpaid items already used up": "이미 사용한 미결제 아이템",
    "items known to be blessed": "축복으로 확인된 아이템",
    "items known to be cursed": "저주로 확인된 아이템",
    "items known to be uncursed": "일반 상태로 확인된 아이템",
    "items of unknown bless/curse status": "축복·저주 미확인 아이템",
    "items you just picked up": "방금 주운 아이템",
    "by casting letter": "주문 단축키순",
    alphabetically: "이름순",
    "by level, low to high": "레벨 낮은 순",
    "by level, high to low": "레벨 높은 순",
    "by skill group, alphabetized within each group": "계열별 (계열 내 이름순)",
    "by skill group, low to high level within group": "계열별 (레벨 낮은 순)",
    "by skill group, high to low level within group": "계열별 (레벨 높은 순)",
    "maintain current ordering": "현재 순서 유지",
    "reassign casting letters to retain current order": "현재 순서에 맞춰 단축키 재할당",
    "a monster": "몬스터에게 이름 붙이기",
    "a particular object in inventory": "가방 속 특정 아이템에 이름 붙이기",
    "the type of an object in inventory": "가방 속 아이템 종류에 별칭 붙이기",
    "the type of an object upon the floor": "바닥 아이템 종류에 별칭 붙이기",
    "the type of an object on discoveries list": "발견 목록의 아이템 종류에 별칭 붙이기",
    "record an annotation for the current level": "현재 층에 메모 기록하기",
    "something on the map": "지도 위의 대상 살펴보기",
    "something you're carrying": "소지 중인 아이템 살펴보기",
    "something else (by symbol or name)": "기호나 이름으로 백과사전 검색",
    "nearby monsters": "주변 몬스터 목록",
    "all monsters shown on map": "지도에 보이는 모든 몬스터",
    "nearby objects": "주변 아이템 목록",
    "all objects shown on map": "지도에 보이는 모든 아이템",
    "nearby traps": "주변 함정 목록",
    "all seen or remembered traps": "발견한 모든 함정",
    "nearby engravings": "주변 바닥 글씨 목록",
    "all seen or remembered engravings": "발견한 모든 바닥 글씨",
    "known map without monsters, objects, and traps": "몬스터·아이템·함정 제외 지도 보기",
    "known map without monsters and objects": "몬스터·아이템 제외 지도 보기",
    "known map without monsters": "몬스터 제외 지도 보기",
  };
  if (specialMenuMap[low]) {
    return { label: specialMenuMap[low], sublabel: enSub ? translateEngineMessageKo(enSub) : enSub };
  }
  const justPickedM = enLabel.trim().match(/^Just picked up:\s*(.+)$/i);
  if (justPickedM) {
    return { label: `방금 주운 물건: ${translateItemNameKo(justPickedM[1])}`, sublabel: enSub };
  }
  const skillM = enLabel
    .trim()
    .match(/^([*#]\s+)?(.+?)\s+\[(Unskilled|Basic|Skilled|Expert|Master|Grand Master)\](\s*[*#])?$/i);
  if (skillM) {
    const rankMap: Record<string, string> = {
      unskilled: "미숙",
      basic: "초급",
      skilled: "숙련",
      expert: "전문가",
      master: "달인",
      "grand master": "그랜드 마스터",
    };
    const skillMap: Record<string, string> = {
      "bare handed combat": "맨손 격투",
      "martial arts": "무술",
      "two weapon combat": "쌍수 전투",
      riding: "기승술",
      "attack spells": "공격 마법",
      "healing spells": "치유 마법",
      "divination spells": "예지 마법",
      "enchantment spells": "강화 마법",
      "clerical spells": "성직 마법",
      "escape spells": "도주 마법",
      "matter spells": "물질 마법",
      dagger: "단검",
      knife: "나이프",
      axe: "도끼",
      "pick-axe": "곡괭이",
      "short sword": "숏소드",
      "broad sword": "브로드소드",
      broadsword: "브로드소드",
      "long sword": "장검",
      "two-handed sword": "양손검",
      scimitar: "시미터",
      saber: "세이버",
      club: "곤봉",
      mace: "메이스",
      "morning star": "모닝스타",
      flail: "도리깨",
      hammer: "전투 망치",
      quarterstaff: "육척봉",
      polearms: "장병기",
      spear: "창",
      javelin: "투창",
      trident: "삼지창",
      lance: "랜스",
      bow: "활",
      sling: "새총",
      crossbow: "석궁",
      dart: "다트",
      shuriken: "표창",
      boomerang: "부메랑",
      whip: "채찍",
      "unicorn horn": "유니콘의 뿔",
    };
    const leadMark = skillM[1] ? `${skillM[1].trim()} ` : "";
    const skName = skillMap[skillM[2].trim().toLowerCase()] || translateItemNameKo(skillM[2].trim());
    const rk = rankMap[skillM[3].toLowerCase()] || skillM[3];
    const trailMark = skillM[4] ? ` ${skillM[4].trim()}` : "";
    return { label: `${leadMark}${skName} [${rk}]${trailMark}`, sublabel: enSub };
  }
  return { label: translateContextActionLabelKo(enLabel), sublabel: enSub ? translateEngineMessageKo(enSub) : enSub };
}

function translateCustomLabelKo(itemBaseName: string, customLabel: string): string {
  const raw = customLabel.trim();
  if (!raw) return raw;
  const low = raw.toLowerCase();
  const direct = translateItemNameKo(raw);
  if (direct.toLowerCase() !== low) return direct;
  const baseLow = itemBaseName.toLowerCase();
  const prefixes: string[] = [];
  if (baseLow.includes("scroll")) prefixes.push("scroll of ");
  else if (baseLow.includes("potion")) prefixes.push("potion of ");
  else if (baseLow.includes("wand")) prefixes.push("wand of ");
  else if (baseLow.includes("ring")) prefixes.push("ring of ");
  else if (baseLow.includes("amulet")) prefixes.push("amulet of ", "amulet ");
  else if (baseLow.includes("spellbook")) prefixes.push("spellbook of ");
  else prefixes.push("scroll of ", "potion of ", "wand of ", "ring of ", "amulet of ", "spellbook of ");
  for (const pref of prefixes) {
    const probe = `${pref}${low}`;
    const ko = translateItemNameKo(probe);
    if (ko.toLowerCase() !== probe) {
      return ko.replace(/\s*(두루마리|물약|마법봉|지팡이|반지|아뮬렛|마법서)$/, "").replace(/의$/, "").trim() || ko;
    }
  }
  return raw;
}

function translateChargeBadgeKo(label: string, title: string): { label: string; title: string } {
  let koLabel = label;
  const rechM = label.match(/^(\d+)\s+charges?\s*·\s*Recharged\s+(\d+)×$/i);
  const simpleM = label.match(/^(\d+)\s+charges?$/i);
  const anyM = label.match(/^(.+?)\s+charges?$/i);
  if (rechM) {
    koLabel = `충전 ${rechM[1]}회 · 재충전 ${rechM[2]}회`;
  } else if (simpleM) {
    koLabel = `충전 ${simpleM[1]}회`;
  } else if (label === "0 charges") {
    koLabel = "충전 0회";
  } else if (anyM) {
    koLabel = `충전 ${anyM[1]}`;
  }
  const koTitle =
    title === "No charges remaining"
      ? "남은 충전 횟수가 없습니다"
      : title
          .replace(/(\d+)\s+charges?\s+remaining/gi, "남은 충전 $1회")
          .replace(/Never recharged/gi, "재충전 기록 없음")
          .replace(/Recharged (\d+) times?/gi, "$1회 재충전됨")
          .replace(/Recharge history unknown/gi, "재충전 기록 불명")
          .replace(/zapped (\d+) times?/gi, "$1회 사용됨")
          .replace(/^Charges\s*\((.+)\)$/i, "충전 ($1)");
  return { label: koLabel, title: koTitle };
}

const ITEM_STATUS_TAG_KO: Readonly<Record<string, string>> = {
  "weapon in hand": "장착 중",
  "weapon in right hand": "오른손 장착",
  "weapon in left hand": "왼손 장착",
  "wielded in right hand": "오른손 장착",
  "wielded in left hand": "왼손 장착",
  wielded: "장착 중",
  equipped: "장착 중",
  worn: "착용 중",
  "being worn": "착용 중",
  "being donned": "착용 중",
  "being doffed": "벗는 중",
  "embedded in your skin": "피부에 박힘",
  offhand: "보조 무기",
  quiver: "화살통",
  "in quiver": "화살통",
  "in quiver pouch": "화살통 주머니",
  "at the ready": "화살통 준비",
  lit: "불 켜짐",
  free: "무료",
  empty: "비어 있음",
  tethered: "묶여 있음",
  "tethered to right hand": "오른손에 묶임",
  "tethered to left hand": "왼손에 묶임",
  locked: "잠김",
  unlocked: "잠금 해제",
  broken: "부서짐",
  "partly eaten": "먹다 남음",
  "partially eaten": "먹다 남음",
  "partly used": "일부 사용",
  wet: "젖음",
  dry: "마름",
  "no candles attached": "양초 없음",
  unpaid: "미결제",
  "on right hand": "오른손 착용",
  "on left hand": "왼손 착용",
};

function translateItemStatusTagKo(rawTag: string): string {
  const s = rawTag.trim();
  const candleM = s.match(/^(\d+)\s+of\s+(\d+)\s+candles?\s+attached$/i);
  if (candleM) return `양초 ${candleM[1]}/${candleM[2]}개 장착`;
  const totalM = s.match(/^(\d+)\s+in\s+total$/i);
  if (totalM) return `총 ${totalM[1]}개`;
  return ITEM_STATUS_TAG_KO[s.toLowerCase()] || s;
}

const CANVAS_CALLOUT_KO: Readonly<Record<string, string>> = {
  "MISS!": "빗나감!",
  "HIT!": "명중!",
  "SLAIN!": "처치!",
  "LEVEL UP!": "레벨 업!",
  "TRAPPED!": "함정!",
  "GRABBED!": "붙잡힘!",
  "HELD!": "구속됨!",
  "BLIND!": "실명!",
  "CONFUSED!": "혼란!",
  "STUNNED!": "기절!",
  "PARALYZED!": "마비!",
  "ASLEEP!": "수면!",
  "FOOD POISON!": "식중독!",
  "SLIMED!": "슬라임화!",
  "PETRIFYING!": "석화 위험!",
  "STRANGLED!": "질식!",
  "HALLUCINATING!": "환각!",
  "IN LAVA!": "용암!",
  "SUBMERGED!": "침수!",
  "ILLNESS!": "질병!",
  "WOUNDED LEGS!": "다리 부상!",
};

const CANVAS_HERO_TAG_KO: Readonly<Record<string, string>> = {
  "STONE!": "석화!",
  STRANGLED: "질식",
  "LAVA!": "용암!",
  TRAPPED: "함정",
  PARALYZED: "마비",
  GRABBED: "붙잡힘",
  HELD: "구속",
  ASLEEP: "수면",
  SLIMED: "슬라임",
  "STARVING!": "아사!",
};

const CANVAS_MON_TAG_KO: Readonly<Record<string, string>> = {
  STN: "기절",
  RUN: "도주",
  BLD: "실명",
};

const COOP_STATUS_KO: Readonly<Record<string, string>> = {
  Disconnected: "연결 끊김",
  Off: "꺼짐",
  "Connecting...": "연결 중...",
  "Invalid WS URL": "잘못된 WebSocket 주소",
  Connected: "연결됨",
  "Waiting for MCP server...": "MCP 서버 대기 중...",
  "Bridge offline (run task mcp:coop)": "브리지 오프라인 (task mcp:coop 실행)",
};

const ALIGNMENT_KO: Readonly<Record<string, string>> = {
  lawful: "질서",
  neutral: "중립",
  chaotic: "혼돈",
};

const STAT_ABBREV_KO: Readonly<Record<string, string>> = {
  STR: "힘",
  DEX: "민첩",
  CON: "체력",
  INT: "지능",
  WIS: "지혜",
  CHA: "매력",
};

const SPELL_SCHOOL_KO: Readonly<Record<string, string>> = {
  Attack: "공격",
  Healing: "치유",
  Divination: "예지",
  Enchantment: "강화",
  Clerical: "성직",
  Escape: "도주",
  Matter: "물질",
};

const CRYSTAL_BALL_KO: Readonly<Record<string, string>> = {
  "Traps & Portals": "함정 및 포털",
  Wands: "마법봉",
  Potions: "물약",
  Scrolls: "두루마리",
  Amulets: "아뮬렛",
  Rings: "반지",
  Tools: "도구",
  Weapons: "무기",
  Armor: "방어구",
  Food: "식량",
  Gold: "금화",
  Gems: "보석",
};

function translatePriceIdKo(hint: PriceIdHint): { summary: string; tooltip: string } {
  const classPrefix: Record<string, string> = {
    scroll: "scroll of ",
    potion: "potion of ",
    wand: "wand of ",
    ring: "ring of ",
    amulet: "amulet of ",
    spellbook: "spellbook of ",
  };
  const classLabelKo: Record<string, string> = {
    scroll: "두루마리",
    potion: "물약",
    wand: "마법봉",
    ring: "반지",
    amulet: "아뮬렛",
    spellbook: "마법서",
  };
  const stripClassWord = (ko: string) =>
    ko.replace(/\s*(두루마리|물약|마법봉|지팡이|반지|아뮬렛|마법서)$/, "").replace(/의$/, "").trim();
  const translateCandidate = (cand: string): string => {
    const low = cand.trim().toLowerCase();
    const pref = classPrefix[hint.itemClass] || "";
    const fullKo = translateItemNameKo(`${pref}${low}`);
    if (fullKo.toLowerCase() !== `${pref}${low}`) {
      return stripClassWord(fullKo) || fullKo;
    }
    const directKo = translateItemNameKo(low);
    return directKo !== low ? directKo : cand;
  };
  const koCands = hint.candidates.map(translateCandidate);
  const baseTag = hint.basePrices.map((b) => `${b} Au`).join("/");
  const summary =
    koCands.length === 1
      ? `가격 감정: ${koCands[0]}`
      : koCands.length <= 2
      ? `가격 감정: ${koCands.join(" / ")}`
      : `가격 감정 (${baseTag}): ${koCands.slice(0, 2).join(", ")} 외 ${koCands.length - 2}종`;
  const unitQuote = hint.tooltip.match(/\((\d+)\s+Au shop quote\)/i)?.[1];
  const clsKo = classLabelKo[hint.itemClass] || hint.itemClass;
  const tooltip = `기본가 ${baseTag}${unitQuote ? ` (상점가 ${unitQuote} Au)` : ""} · 후보 ${clsKo}: ${koCands.join(", ")}`;
  return { summary, tooltip };
}

function translateMisclickWarningKo(warn: MisclickWarning): MisclickWarning {
  let m: RegExpMatchArray | null;
  if ((m = warn.title.match(/^Step onto (.+)\?$/i))) {
    const tileKo = translateTerrainNameKo(m[1]);
    return {
      title: `${tileKo} 위로 이동할까요?`,
      body: `눈에 보이는 ${tileKo} 타일을 직접 클릭했습니다. 이동하면 피해를 입거나 함정에 걸릴 수 있습니다.`,
      confirmLabel: "그래도 이동",
    };
  }
  if (warn.title === "Bag of Holding Explosion Risk!") {
    return {
      title: "차원의 가방 폭발 위험!",
      body: "무효화의 마법봉, 속임수 가방, 다른 차원의 가방을 차원의 가방에 넣으면 마법 폭발이 일어나 안의 모든 물건이 파괴됩니다.",
      confirmLabel: "그래도 넣기",
    };
  }
  if (warn.title === "Open Cursed Bag of Holding?") {
    return {
      title: "저주받은 차원의 가방을 열까요?",
      body: "저주받은 차원의 가방에서 물건을 꺼내면 아이템이 영구히 사라질 수 있습니다. 먼저 성수나 저주 해제로 저주를 푸세요.",
      confirmLabel: "그래도 열기",
    };
  }
  if (warn.title === "Equip Cursed Item?") {
    return {
      title: "저주받은 장비를 착용할까요?",
      body: "저주에 걸린 장비입니다. 착용하면 저주를 풀기 전까지 벗을 수 없습니다.",
      confirmLabel: "그래도 착용",
    };
  }
  if (warn.title === "Pray in Gehennom?") {
    return {
      title: "게헤놈에서 기도할까요?",
      body: "게헤놈에서는 수호신이 기도를 들을 수 없습니다. 여기서 기도하면 몰로크의 분노를 사게 됩니다.",
      confirmLabel: "그래도 기도",
    };
  }
  if (warn.title === "Touch Petrifying Corpse Bare-Handed?") {
    return {
      title: "맨손으로 석화 위험 시체를 만질까요?",
      body: "장갑 없이 코카트리스 계열 시체를 만지면 즉시 석화되어 사망합니다.",
      confirmLabel: "그래도 진행",
    };
  }
  return warn;
}

function localizeGetlinAssistKo(assist: GetlinAssistModel): GetlinAssistModel {
  const kindCopy: Record<string, { title?: string; subtitle?: string; placeholder?: string }> = {
    genocide_class: {
      title: "축복받은 멸종 · 몬스터 종족군 선택",
      subtitle: "아래에서 멸종시킬 몬스터 무리를 선택하거나 이름·기호로 검색하세요.",
      placeholder: "종족군 검색 또는 기호 입력 (예: L, ;, R)...",
    },
    genocide_species: {
      title: "멸종 · 몬스터 종 선택",
      subtitle: "고위험 몬스터를 선택하거나 NetHack 전체 392종 중 영문명으로 검색하세요.",
      placeholder: "몬스터 검색 (예: arch-lich, master mind flayer, nurse)...",
    },
    wish: {
      title: "소원 빌기",
      subtitle: "추천 소원을 클릭하거나 원하는 아이템·유물·강화 수치를 영문으로 입력하세요.",
      placeholder: "예: blessed greased +2 silver dragon scale mail",
    },
    polyself: {
      title: "변신 제어 · 몬스터 형태 선택",
      subtitle: "추천 변신 형태를 고르거나 NetHack 전체 몬스터에서 검색하세요.",
      placeholder: "변신할 몬스터 검색 (예: silver dragon, xorn, vampire leader)...",
    },
    write_scroll: {
      title: "마법 마커 · 두루마리 작성",
      subtitle: "빈 종이에 적을 두루마리를 선택하세요.",
      placeholder: "두루마리 이름 검색 또는 입력...",
    },
    write_book: {
      title: "마법 마커 · 마법서 작성",
      subtitle: "빈 마법서에 적을 주문을 선택하세요.",
      placeholder: "마법서 이름 검색 또는 입력...",
    },
    music_tune: {
      title: "악기 연주",
      subtitle: "성채 도개교 암호 등 5개 음표(A~G)를 눌러 연주하세요.",
      placeholder: "5음표 입력 (A~G), 예: CDEFG",
    },
    level_teleport: {
      title: "층간 순간이동 · 목적지 선택",
      subtitle: "빠른 목적지를 선택하거나 이동할 층 번호를 직접 입력하세요.",
      placeholder: "층 번호 입력 (예: 1, 10, -1, +3)...",
    },
    vault_guard: {
      title: "금고 경비병 검문",
      subtitle: "경비병이 신원을 묻습니다. 본인 이름을 대면 안전하게 안내받아 나갈 수 있습니다.",
      placeholder: "이름 입력...",
    },
    encyclopedia: {
      title: "던전 백과사전",
      subtitle: "몬스터, 유물, 물약, 두루마리, 던전 지형을 검색하세요.",
      placeholder: "몬스터 또는 아이템 영문명 입력 (예: cockatrice, excalibur)...",
    },
    engrave: {
      subtitle: "바닥에 보호 문구(Elbereth)를 새기거나 마법봉 감정용 테스트 글씨를 적으세요.",
      placeholder: "새길 글씨 입력...",
    },
    name: {
      subtitle: "빠른 별칭을 고르거나 한국어·영문으로 직접 입력하세요.",
      placeholder: "별칭 입력...",
    },
    plain: {
      placeholder: "응답 입력...",
    },
  };

  const groupMap: Record<string, string> = {
    "Top Threats": "최우선 위협",
    "Cursed Reverse-Genocide": "저주받은 역멸종 추천",
  };
  const secMap: Record<string, string> = {
    "Previous Genocides": "이전 멸종 기록",
    "Decline (Keep Conduct)": "취소 (무멸종 유지)",
  };
  const classOptMap: Record<string, { label: string; subtitle: string }> = {
    L: { label: "리치 계열", subtitle: "리치, 데미리치, 마스터 리치, 아크 리치 · 후반 최강 위협" },
    ";": { label: "바다 괴물", subtitle: "전기 뱀장어, 거대 뱀장어, 크라켄, 피라냐 · 익사 즉사 위험" },
    h: { label: "마인드 플레이어 및 드워프", subtitle: "마인드 플레이어, 마스터 마인드 플레이어, 드워프, 버그베어" },
    R: { label: "녹 괴물 및 강화 해제자", subtitle: "녹 괴물, 강화 해제자 · 방어구·무기 강화 수치 손상" },
    c: { label: "코카트리스 계열", subtitle: "치카트리스, 코카트리스, 파이롤리스크 · 석화 즉사 위험" },
    V: { label: "뱀파이어 계열", subtitle: "뱀파이어, 뱀파이어 지도자, 뱀파이어 마법사 · 레벨 흡수" },
    n: { label: "님프 계열", subtitle: "숲·물·산 님프 · 착용 장비 절도" },
    D: { label: "드래곤 계열", subtitle: "검은·은·회색·붉은 드래곤 · 분해 및 원소 브레스" },
    T: { label: "트롤 계열", subtitle: "트롤, 얼음 트롤, 바위 트롤, 올로그하이 · 지속 부활" },
    P: { label: "푸딩 및 슬라임", subtitle: "그린 슬라임, 검은 푸딩, 회색 점액 · 슬라임화 및 분열" },
    e: { label: "눈 및 구체 계열", subtitle: "떠다니는 눈, 빙결·화염 구체 · 장기 마비" },
    a: { label: "개미 및 곤충", subtitle: "병정 개미, 불개미, 거대 개미 · 초반 무리 위협" },
    m: { label: "미믹 계열", subtitle: "소형·대형·거대 미믹 · 매복 함정" },
    g: { label: "그렘린 및 가고일", subtitle: "그렘린, 가고일, 날개 달린 가고일 · 특성 흡수" },
  };
  const subExact: Record<string, string> = {
    "Brain-eating & amnesia · Safe for Dwarves": "뇌 흡수 및 기억 상실 · 드워프도 안전",
    "Intelligence drain · Safe for Dwarves": "지능 흡수 · 드워프도 안전",
    "Curse items, summon nasties, touch of death": "장비 저주, 강적 소환, 죽음의 손길",
    "High-level undead spellcaster": "고위 언데드 주문 시전자",
    "Curses gear and teleports to stairs": "장비 저주 및 계단 순간이동",
    "Cold touch and summoning": "냉기 접촉 및 몬스터 소환",
    "Drains enchantment off weapons & armor": "무기·방어구 강화 수치 감소",
    "Corrodes iron weapons and armor": "철제 무기·방어구 부식",
    "Hissing petrification hazard": "쉬익거리는 소리와 석화 위협",
    "Fatal sliming attack": "치명적인 슬라임 변이 공격",
    "Disintegration breath": "분해 브레스",
    "Instant drowning in water levels": "수중 층 익사 즉사 위험",
    "Shock & drowning on Medusa / Plane of Water": "메두사·물의 차원 감전 및 익사",
    "Long paralysis gaze in melee": "근접 공격 시 장기 마비 시선",
    "Fast poisonous swarm killer": "빠른 맹독 무리 공격",
    "For cursed reverse-genocide · Raises Max HP": "저주 역멸종용 · 최대 체력(HP) 영구 증가",
    "For cursed reverse-genocide · Edible corpses grant XP levels": "저주 역멸종용 · 시체를 먹어 레벨 업",
    "For cursed reverse-genocide · Drops Reflection scales": "저주 역멸종용 · 반사 은룡 비늘 획득",
    "For cursed reverse-genocide · Drops Magic Resistance scales": "저주 역멸종용 · 마법 저항 회색룡 비늘 획득",
    "Reflection + high AC": "반사 효과 + 높은 방어도(AC)",
    "Magic Resistance + high AC": "마법 저항 + 높은 방어도(AC)",
    "Permanent Very Fast speed": "영구 초가속 이동 속도",
    "Sets Strength to 25": "힘(STR) 능력치를 25로 고정",
    "Boosts Intelligence & Wisdom": "지능(INT) 및 지혜(WIS) 상승",
    "Reduces pack weight dramatically": "소지품 무게 대폭 경감",
    "Write custom scrolls like Genocide or Enchant Armor": "멸종·방어구 강화 등 원하는 두루마리 작성",
    "Recharge your Wand of Wishing": "소원의 마법봉 재충전",
    "Revives you once upon fatal blow": "치명상 시 1회 자동 부활",
    "Protects against spells & traps": "주문과 함정 피해 방어",
    "Telepathy, psychic blast, tentacles": "텔레파시, 정신 폭발, 촉수 공격",
    "Reflection, flight, frost breath, lays silver scales": "반사, 비행, 냉기 브레스, 은룡 비늘 생성",
    "Magic resistance, flight, magic missile breath": "마법 저항, 비행, 마법 화살 브레스",
    "Flight, regeneration, level-drain bite, can wear armor": "비행, 재생, 레벨 흡수, 방어구 착용 가능",
    "Phases freely through solid dungeon rock walls": "단단한 던전 암벽을 자유롭게 통과",
    "Digs tunnels through rock and confuses enemies": "암벽 굴착 및 적 혼란 유발",
    "Eats iron items to gain nutrition and intrinsics": "철제 아이템을 먹어 포만감 및 특성 획득",
    "Flying powerhouse with blinding light and high AC": "비행, 눈부신 빛, 높은 방어도를 갖춘 최강 전투 형태",
    "Steals items cleanly from shopkeepers and monsters": "상점 주인과 몬스터에게서 아이템 절도",
    "Immune to fire and moves rapidly": "화염 면역 및 고속 이동",
    "Erase a monster species or class": "특정 몬스터 종 또는 종족군을 영구 제거",
    "Recharge wands, rings, and tools": "마법봉, 반지, 도구 재충전",
    "Boost armor AC and fireproof gear": "방어구 강화 및 방화 처리",
    "Upgrade wielded weapon bonus": "장착한 무기의 강화 수치 상승",
    "Reveal item types, BUC, and charges": "아이템 정체, 축복/저주, 충전량 감정",
    "Uncurse stuck gear and inventory": "착용 장비와 소지품의 저주 해제",
    "Reveal the entire current dungeon level": "현재 층 전체 지도 공개",
    "Escape danger or level-teleport when confused": "위기 탈출, 혼란 상태에서 읽으면 층간 이동",
    "Protective sanctuary tile on the floor": "바닥에 두면 몬스터 접근 차단",
    "Turn adjacent monsters into loyal pets": "인접 몬스터를 충성스러운 동료로 길들이기",
    "Detect gold or portals when confused": "금화 탐지, 혼란 상태에서 읽으면 포털 탐지",
    "Drop boulders to build bridges or block paths": "바위를 소환해 다리 건설 또는 길목 차단",
    "Cast Identify anytime with energy": "마력으로 언제든 아이템 감정 시전",
    "Reliable scaling attack spell": "레벨에 따라 강해지는 안정적 공격 주문",
    "Restore large HP and cure blindness": "대량 체력 회복 및 실명 치료",
    "Uncurse items on demand": "필요할 때마다 아이템 저주 해제",
    "Tame powerful dungeon monsters": "강력한 던전 몬스터 길들이기",
    "Map entire Gehennom mazes": "게헤놈 미로 전체 지도 즉시 공개",
    "Banish tough enemies across the floor": "강적을 층 반대편으로 날려 보내기",
    "Instant-kill beam against non-resistant foes": "저항 없는 적을 즉사시키는 광선",
    "Return to the top entrance floor": "던전 입구 1층으로 즉시 복귀",
    "Ascend one floor immediately": "바로 위층으로 즉시 이동",
    "Descend one floor immediately": "바로 아래층으로 즉시 이동",
    "Jump three floors deeper": "3층 아래로 즉시 이동",
    "Jump five floors deeper": "5층 아래로 즉시 이동",
    "Drop gold if carrying any and leave peacefully": "금화를 내려놓고 안전하게 금고 밖으로 이동",
    "Bluff the guard to remain inside the vault": "크로이소스 왕을 사칭해 금고에 머무르기",
    "Wards off most hostile monsters": "대부분의 적대 몬스터 접근을 차단",
    "Test unknown wands safely by engraving on the floor": "바닥에 글씨를 새겨 미확인 마법봉을 안전하게 감정",
    "Tested safe item": "안전이 확인된 아이템",
    "Known cursed warning": "저주 확인 경고 표시",
    "Known blessed item": "축복 확인 표시",
    "Shop-identified note": "상점 가격으로 확인한 메모",
    "NetHack 5.0.1 monster species": "NetHack 5.0.1 몬스터 종",
    "Monster entry": "몬스터 항목",
    "Item entry": "아이템 항목",
  };
  const specialLabelMap: Record<string, string> = {
    "Dungeon Level 1": "던전 1층",
    "Up 1 Level": "1층 위로",
    "Down 1 Level": "1층 아래로",
    "Down 3 Levels": "3층 아래로",
    "Down 5 Levels": "5층 아래로",
    "Claim to be Croesus": "크로이소스 왕 사칭",
    'Engrave "x" (Wand ID Test)': '"x" 새기기 (마법봉 감정 테스트)',
    "2 Scrolls of Charging": "충전의 두루마리 2장",
    safe: "안전 (safe)",
    cursed: "저주 (cursed)",
    blessed: "축복 (blessed)",
    "price-checked": "가격 확인 (price-checked)",
  };

  const kc = kindCopy[assist.kind] || {};
  const title = kc.title || translateEnginePromptKo(assist.title);
  const subtitle = kc.subtitle ?? assist.subtitle;
  const placeholder = kc.placeholder ?? assist.placeholder;

  const options = assist.options.map((opt) => {
    if (assist.kind === "genocide_class" && classOptMap[opt.value]) {
      return {
        ...opt,
        label: classOptMap[opt.value].label,
        subtitle: classOptMap[opt.value].subtitle,
        danger: opt.danger ? "주의: 드워프 영웅이 'h' 종족군을 멸종시키면 즉시 사망합니다!" : undefined,
      };
    }
    let koLabel = specialLabelMap[opt.label] || opt.label;
    const nameM = opt.label.match(/^Give Your Name \((.+)\)$/i);
    if (nameM) {
      koLabel = `본인 이름 말하기 (${nameM[1]})`;
    } else if (koLabel === opt.label) {
      if (assist.kind === "genocide_species" || assist.kind === "polyself" || opt.subtitle === "Monster entry") {
        const mKo = translateMonsterNameKo(opt.label);
        if (mKo !== opt.label) koLabel = `${mKo} (${opt.label})`;
      } else if (
        assist.kind === "wish" ||
        assist.kind === "write_scroll" ||
        assist.kind === "write_book" ||
        opt.subtitle === "Item entry"
      ) {
        const iKo = translateItemNameKo(opt.label);
        if (iKo !== opt.label) koLabel = `${iKo} (${opt.label})`;
      }
    }
    return {
      ...opt,
      label: koLabel,
      subtitle: opt.subtitle ? subExact[opt.subtitle] || opt.subtitle : opt.subtitle,
      group: opt.group ? groupMap[opt.group] || opt.group : opt.group,
      danger: opt.danger ? "주의: 드워프 영웅이 'h' 종족군을 멸종시키면 즉시 사망합니다!" : undefined,
    };
  });

  const secondaryActions = assist.secondaryActions.map((sec) => ({
    ...sec,
    label: secMap[sec.label] || sec.label,
  }));

  return {
    ...assist,
    title,
    subtitle,
    placeholder,
    options,
    secondaryActions,
  };
}

function translateReplayProgressKo(detail: string): string {
  let m: RegExpMatchArray | null;
  if ((m = detail.match(/^Encoding MP4 \((\d+)\/(\d+) frames\)(?:\.\.\.|…)?$/i))) {
    return `MP4 인코딩 중 (${m[1]}/${m[2]} 프레임)…`;
  }
  if (/^Finalizing MP4 container/i.test(detail)) return "MP4 파일 마무리 중…";
  if (/^MP4 ready!/i.test(detail)) return "MP4 생성 완료!";
  if ((m = detail.match(/^Recording WebM \((\d+)\/(\d+)\)(?:\.\.\.|…)?$/i))) {
    return `WebM 녹화 중 (${m[1]}/${m[2]})…`;
  }
  if (/^WebM ready!/i.test(detail)) return "WebM 생성 완료!";
  return detail;
}

function translateReplayErrorKo(rawMsg: string): string {
  if (/No gameplay turns recorded yet to export/i.test(rawMsg)) return "아직 내보낼 게임 기록이 없습니다.";
  if (/Replay timeline is empty/i.test(rawMsg)) return "리플레이 타임라인이 비어 있습니다.";
  if (/Export cancelled/i.test(rawMsg)) return "내보내기가 취소되었습니다.";
  if (/Neither WebCodecs VideoEncoder nor MediaRecorder/i.test(rawMsg)) {
    return "이 브라우저는 WebCodecs VideoEncoder와 MediaRecorder를 모두 지원하지 않습니다.";
  }
  if (/Invalid \.nhrep replay file/i.test(rawMsg)) return "올바르지 않은 .nhrep 리플레이 파일입니다.";
  if (/Unrecognized replay format/i.test(rawMsg)) return "인식할 수 없는 리플레이 형식입니다.";
  if (/WebGL2 is required/i.test(rawMsg)) return "nethack-web을 실행하려면 WebGL2 지원 브라우저가 필요합니다.";
  if (/Worker crashed/i.test(rawMsg)) return "게임 엔진 워커가 예기치 않게 종료되었습니다.";
  return rawMsg;
}

export const koLocalePack: LocalePack = {
  code: "ko",
  ui: KO_UI,
  translateItemName: translateItemNameKo,
  translateMonsterName: translateMonsterNameKo,
  translateTerrainName: translateTerrainNameKo,
  translateLevelDesc: translateLevelDescKo,
  translateEnginePrompt: translateEnginePromptKo,
  translateEngineMessage: translateEngineMessageKo,
  translateDeathCause: translateDeathCauseKo,
  translateHeroTitle: translateHeroTitleKo,
  splitHeroTitle(displayTitle: string) {
    const m = displayTitle.match(/^(.+?)\s*·\s*(.+)$/);
    return m ? { hero: m[1].trim(), rank: m[2].trim() } : null;
  },
  translatePrologue: translatePrologueKo,
  translateAscensionLines() {
    return [
      "옌도르의 아뮬렛을 대제단에 바쳤습니다.",
      "보이지 않는 천상의 합창이 울려 퍼지며 신의 목소리가 들려옵니다.",
      '"필멸의 영웅이여, 그대의 헌신에 보답하여 불멸의 영광을 내리노라!"',
      "반신의 경지에 올라 영원한 전설이 되었습니다!",
    ];
  },
  translateSpellName: translateSpellNameKo,
  translateAppearance: translateAppearanceKo,
  translateAttrSectionTitle: translateAttrSectionTitleKo,
  translateAttributeLine: translateAttributeLineKo,
  translateConductLine: translateConductLineKo,
  translateOverviewBranch: translateOverviewBranchKo,
  translateOverviewLevel: translateOverviewLevelKo,
  translateOverviewNote: translateOverviewNoteKo,
  translateThreatProfile: translateThreatProfileKo,
  translateFloorLabel: translateFloorLabelKo,
  translateContextActionLabel: translateContextActionLabelKo,
  translateGearSlot: (s) => GEAR_SLOT_KO[s] || s,
  translateIntrinsicLabel: (s) => INTRINSIC_LABEL_KO[s] || s,
  translateIntrinsicSource(rawSource: string) {
    if (rawSource === "Active status") return "현재 상태";
    if (rawSource === "Observed") return "관찰됨";
    return translateItemNameKo(rawSource);
  },
  translateBranchName: (s) => BRANCH_NAME_KO[s] || s,
  translateAtlasFeature: (s) => ATLAS_FEATURE_KO[s] || s,
  translateStashSpot(rawSpot: string) {
    const floorM = rawSpot.match(/^Floor\s*\((\d+),\s*(\d+)\)$/i);
    if (floorM) return `바닥 (${floorM[1]}, ${floorM[2]})`;
    const contM = rawSpot.match(/^Contents of (?:the |a |an |your )?(.+)$/i);
    if (contM) return `${translateItemNameKo(contM[1])} 안`;
    return translateItemNameKo(rawSpot);
  },
  translateMenuOptionLabel: translateMenuOptionLabelKo,
  translateCustomLabel: translateCustomLabelKo,
  translateChargeBadge: translateChargeBadgeKo,
  translateItemStatusTag: translateItemStatusTagKo,
  translateCanvasCallout: (s) => CANVAS_CALLOUT_KO[s] || s,
  translateCanvasHeroTag: (s) => CANVAS_HERO_TAG_KO[s] || s,
  translateCanvasMonTag: (s) => CANVAS_MON_TAG_KO[s] || s,
  translateCanvasBounceWarning: () => "반사 피격!",
  translateCoopStatus: (s) => COOP_STATUS_KO[s] || s,
  translateAlignmentLabel: (s) => ALIGNMENT_KO[s.trim().toLowerCase()] || s,
  translateStatAbbrev: (s) => STAT_ABBREV_KO[s.trim().toUpperCase()] || s,
  translateSpellSchool: (s) => SPELL_SCHOOL_KO[s] || s,
  translateCrystalBallLabel: (s) => CRYSTAL_BALL_KO[s] || s,
  translatePriceId: translatePriceIdKo,
  translateMisclickWarning: translateMisclickWarningKo,
  localizeGetlinAssist: localizeGetlinAssistKo,
  translateReplayProgress: translateReplayProgressKo,
  translateReplayError: translateReplayErrorKo,
};
