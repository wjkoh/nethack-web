import {
  collectKoPatternRules,
  mergeKoExactMaps,
  runKoPatternRules,
  translateBodyPartKo,
  type KoSlotTranslators,
} from "./templateMatcher";
import { KO_MESSAGE_PACKS } from "./messages/index";

const PACK_EXACT_KO = mergeKoExactMaps(KO_MESSAGE_PACKS, "exact");
const PACK_PATTERNS_KO = collectKoPatternRules(KO_MESSAGE_PACKS, "patterns");
const PACK_PROMPT_EXACT_KO = mergeKoExactMaps(KO_MESSAGE_PACKS, "promptExact");
const PACK_PROMPT_PATTERNS_KO = collectKoPatternRules(KO_MESSAGE_PACKS, "promptPatterns");

function getKoSlotTranslators(): KoSlotTranslators {
  return {
    withJosa,
    mon: translateMonsterNameKo,
    item: translateItemNameKo,
    terr: translateTerrainNameKo,
    spell: translateSpellNameKo,
    deity: (raw: string) => DEITY_KO[raw.trim().toLowerCase()] || raw.trim(),
  };
}

/**
 * Display-boundary Korean (한국어) translator for unmodified NetHack 5.0.1 C strings.
 *
 * All game parsers, regexes, guardrails, and WASM inputs stay on canonical English.
 * This module translates rendered items, monsters, terrain, prompts, combat/status
 * messages, level labels, and death causes into natural Korean with proper Hangul
 * postpositions (조사), while callers attach the canonical English string on hover.
 */

export function hasHangulBatchim(word: string): boolean {
  const cleaned = word.replace(/[\s"'`.,!?;:)\]}]+$/g, "");
  if (!cleaned) return false;
  const ch = cleaned.charCodeAt(cleaned.length - 1);
  // Hangul syllable block (가..힣)
  if (ch >= 0xac00 && ch <= 0xd7a3) {
    return (ch - 0xac00) % 28 !== 0;
  }
  // ASCII digits: 0(영), 1(일), 3(삼), 6(육), 7(칠), 8(팔) have batchim
  const last = cleaned[cleaned.length - 1];
  if (/[013678]/.test(last)) return true;
  if (/[2459]/.test(last)) return false;
  // Common English consonant endings pronounced with a Korean coda
  return /[lmnrkpbt]$/i.test(cleaned);
}

/**
 * Append the grammatically correct Korean postposition (조사) to `word`.
 * Supports: "을/를", "이/가", "은/는", "와/과", "으로/로".
 */
export function withJosa(
  word: string,
  pair: "을/를" | "이/가" | "은/는" | "와/과" | "과/와" | "으로/로" | "아/야"
): string {
  const cleaned = word.replace(/[\s"'`.,!?;:)\]}]+$/g, "");
  const has = hasHangulBatchim(cleaned);
  if (pair === "와/과" || pair === "과/와") {
    return `${word}${has ? "과" : "와"}`;
  }
  if (pair === "으로/로") {
    const ch = cleaned ? cleaned.charCodeAt(cleaned.length - 1) : 0;
    const isRieul = ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 === 8;
    return `${word}${has && !isRieul ? "으로" : "로"}`;
  }
  const [withB, withoutB] = pair.split("/");
  return `${word}${has ? withB : withoutB}`;
}

export const MONSTER_KO: Record<string, string> = {
  // Starter pets & early dungeon
  "little dog": "강아지",
  "dog": "개",
  "large dog": "큰 개",
  "kitten": "아기 고양이",
  "housecat": "집고양이",
  "large cat": "큰 고양이",
  "pony": "조랑말",
  "horse": "말",
  "warhorse": "전투마",
  "newt": "도롱뇽",
  "gecko": "도마뱀붙이",
  "iguana": "이구아나",
  "chameleon": "카멜레온",
  "lizard": "도마뱀",
  "grid bug": "그리드 버그",
  "lichen": "이끼 괴물",
  "brown mold": "갈색 곰팡이",
  "yellow mold": "노란 곰팡이",
  "green mold": "녹색 곰팡이",
  "red mold": "붉은 곰팡이",
  "acid blob": "산성 점액",
  "quivering blob": "떨리는 점액",
  "gelatinous cube": "젤라틴 큐브",
  "jackal": "자칼",
  "fox": "여우",
  "coyote": "코요테",
  "werejackal": "웨어자칼",
  "wolf": "늑대",
  "winter wolf cub": "겨울 늑대 새끼",
  "winter wolf": "겨울 늑대",
  "warg": "와르그",
  "hell hound pup": "지옥 사냥개 새끼",
  "hell hound": "지옥 사냥개",
  "sewer rat": "하수구 쥐",
  "giant rat": "거대 쥐",
  "rabid rat": "광견병 쥐",
  "rock mole": "바위 두더지",
  "woodchuck": "마못",
  "kobold": "코볼트",
  "large kobold": "큰 코볼트",
  "kobold lord": "코볼트 군주",
  "kobold shaman": "코볼트 주술사",
  "goblin": "고블린",
  "hobgoblin": "홉고블린",
  "orc": "오크",
  "hill orc": "언덕 오크",
  "mordor orc": "모르도르 오크",
  "uruk-hai": "우루크하이",
  "orc shaman": "오크 주술사",
  "orc-captain": "오크 대장",
  "gnome": "노움",
  "gnome lord": "노움 군주",
  "gnomish wizard": "노움 마법사",
  "gnome king": "노움 왕",
  "dwarf": "드워프",
  "dwarf lord": "드워프 군주",
  "dwarf king": "드워프 왕",
  "elf": "엘프",
  "woodland-elf": "숲 엘프",
  "green-elf": "녹색 엘프",
  "grey-elf": "회색 엘프",
  "elf-lord": "엘프 군주",
  "elvenking": "엘프 왕",
  "hobbit": "호빗",
  "bugbear": "버그베어",
  "bat": "박쥐",
  "giant bat": "거대 박쥐",
  "raven": "까마귀",
  "vampire bat": "흡혈 박쥐",
  "giant ant": "거대 개미",
  "soldier ant": "병정 개미",
  "fire ant": "불개미",
  "killer bee": "살인 벌",
  "queen bee": "여왕벌",
  "cave spider": "동굴 거미",
  "centipede": "지네",
  "giant spider": "거대 거미",
  "scorpion": "전갈",
  "garter snake": "가터 뱀",
  "snake": "뱀",
  "water moccasin": "물독사",
  "pit viper": "살모사",
  "python": "비단뱀",
  "cobra": "코브라",
  "floating eye": "떠다니는 눈",
  "freezing sphere": "빙결 구체",
  "flaming sphere": "화염 구체",
  "shocking sphere": "전격 구체",
  "gas spore": "가스 포자",
  "rothe": "로테",
  "mumak": "무마크",
  "leocrotta": "레오크로타",
  "wumpus": "웜퍼스",
  "titanothere": "티타노테레",
  "baluchitherium": "발루키테리움",
  "mastodon": "마스토돈",
  "imp": "임프",
  "homunculus": "호문쿨루스",
  "quasit": "콰짓",
  "tengu": "텐구",
  "blue jelly": "푸른 젤리",
  "spotted jelly": "점박이 젤리",
  "ochre jelly": "황토 젤리",
  "leprechaun": "레프러콘",
  "wood nymph": "숲 님프",
  "water nymph": "물 님프",
  "mountain nymph": "산 님프",
  "small mimic": "소형 미믹",
  "large mimic": "대형 미믹",
  "giant mimic": "거대 미믹",
  "rust monster": "녹 괴물",
  "disenchanter": "마력 흡수자",
  "cockatrice": "코카트리스",
  "chickatrice": "치카트리스",
  "pyrolisk": "파이롤리스크",
  "medusa": "메두사",
  "ogre": "오거",
  "ogre lord": "오거 군주",
  "ogre king": "오거 왕",
  "troll": "트롤",
  "ice troll": "얼음 트롤",
  "rock troll": "바위 트롤",
  "water troll": "물 트롤",
  "olog-hai": "올로그하이",
  "hill giant": "언덕 거인",
  "stone giant": "바위 거인",
  "frost giant": "서리 거인",
  "fire giant": "화염 거인",
  "storm giant": "폭풍 거인",
  "ettin": "에틴",
  "titan": "타이탄",
  "minotaur": "미노타우로스",
  "jabberwock": "재버워크",
  "zruty": "즈루티",
  "umbar hulk": "엄버 헐크",
  "umber hulk": "엄버 헐크",
  "xorn": "조른",
  "gargoyle": "가고일",
  "winged gargoyle": "날개 달린 가고일",
  "mind flayer": "마인드 플레이어",
  "master mind flayer": "마스터 마인드 플레이어",
  "lich": "리치",
  "demilich": "데미리치",
  "master lich": "마스터 리치",
  "arch-lich": "아크 리치",
  "vampire": "뱀파이어",
  "vampire lord": "뱀파이어 군주",
  "wraith": "레이스",
  "barrow wight": "바로우 와이트",
  "ghost": "유령",
  "shade": "망령",
  "zombie": "좀비",
  "kobold zombie": "코볼트 좀비",
  "gnome zombie": "노움 좀비",
  "orc zombie": "오크 좀비",
  "dwarf zombie": "드워프 좀비",
  "elf zombie": "엘프 좀비",
  "human zombie": "인간 좀비",
  "ettin zombie": "에틴 좀비",
  "giant zombie": "거인 좀비",
  "ghoul": "구울",
  "skeleton": "해골",
  "mummy": "미라",
  "kobold mummy": "코볼트 미라",
  "gnome mummy": "노움 미라",
  "orc mummy": "오크 미라",
  "dwarf mummy": "드워프 미라",
  "elf mummy": "엘프 미라",
  "human mummy": "인간 미라",
  "giant mummy": "거인 미라",
  "green slime": "그린 슬라임",
  "gray ooze": "회색 수액",
  "brown pudding": "갈색 푸딩",
  "black pudding": "검은 푸딩",
  "purple worm": "보라 지렁이",
  "marid": "마리드",
  "baby purple worm": "어린 보라 지렁이",
  "long worm": "긴 지렁이",
  "white unicorn": "하얀 유니콘",
  "gray unicorn": "회색 유니콘",
  "black unicorn": "검은 유니콘",
  "plains centaur": "평원 켄타우로스",
  "forest centaur": "숲 켄타우로스",
  "mountain centaur": "산악 켄타우로스",
  "air elemental": "바람의 정령",
  "fire elemental": "불의 정령",
  "earth elemental": "대지의 정령",
  "water elemental": "물의 정령",
  "stalker": "투명 추적자",
  "xan": "크산",
  "owlbear": "아울베어",
  "yeti": "예티",
  "sasquatch": "사스콰치",
  "ape": "유인원",
  "carnivorous ape": "육식 유인원",
  "monkey": "원숭이",
  "shopkeeper": "상점 주인",
  "guard": "경비병",
  "watchman": "순찰병",
  "watch captain": "순찰 대장",
  "soldier": "병사",
  "sergeant": "하사관",
  "lieutenant": "중위",
  "captain": "대장",
  "priest": "사제",
  "priestess": "여사제",
  "high priest": "대사제",
  "cleric": "성직자",
  "high cleric": "대성직자",
  "aligned priest": "신전 사제",
  "angel": "천사",
  "archon": "아르콘",
  "ki-rin": "기린",
  "oracle": "신탁관",
  "nurse": "간호사",
  "valkyrie": "발키리",
  "wizard": "마법사",
  "barbarian": "야만전사",
  "samurai": "사무라이",
  "rogue": "도적",
  "knight": "기사",
  "monk": "수도승",
  "healer": "치유사",
  "ranger": "레인저",
  "archeologist": "고고학자",
  "caveman": "원시인",
  "tourist": "관광객",
  // Dragons
  "gray dragon": "회색 드래곤",
  "silver dragon": "은룡",
  "red dragon": "붉은 드래곤",
  "white dragon": "하얀 드래곤",
  "orange dragon": "주황 드래곤",
  "black dragon": "검은 드래곤",
  "blue dragon": "푸른 드래곤",
  "green dragon": "녹색 드래곤",
  "yellow dragon": "노란 드래곤",
  // Bosses, Demons & Riders
  "horned devil": "뿔 달린 악마",
  "barbed devil": "가시 악마",
  "bone devil": "뼈 악마",
  "ice devil": "얼음 악마",
  "pit fiend": "핏 핀드",
  "balrog": "발록",
  "marilith": "마릴리스",
  "vrock": "브록",
  "hezrou": "헤즈로우",
  "nalfeshnee": "날페슈니",
  "erinyes": "에리니에스",
  "succubus": "서큐버스",
  "incubus": "인큐버스",
  "water demon": "물 악마",
  "djinni": "지니",
  "lord surtur": "수르트 군주",
  "vlad the impaler": "블라드",
  "wizard of yendor": "옌도르의 마법사",
  "death": "죽음의 기사",
  "famine": "기근의 기사",
  "pestilence": "역병의 기사",
  "croesus": "크로이소스",
  "orcus": "오르쿠스",
  "asmodeus": "아스모데우스",
  "baalzebub": "바알제붑",
  "juiblex": "주이블렉스",
  "demogorgon": "데모고르곤",
  "yeenoghu": "예노구",
  "dispater": "디스파테르",
  "geryon": "게리온",
  "minions of huhetotl": "후헤토틀의 수하",
  "minion of huhetotl": "후헤토틀의 수하",
  // Complete NetHack 5.0.1 monster catalog (remaining 159 entries from monsters.h)
  "aleax": "알레악스",
  "arch priest": "대사제장",
  "ashikaga takauji": "아시카가 다카우지",
  "cerberus": "케르베로스",
  "charon": "카론",
  "chromatic dragon": "무지개 드래곤",
  "cyclops": "사이클롭스",
  "dark one": "어둠의 존재",
  "earendil": "에아렌딜",
  "elvenqueen": "엘프 여왕",
  "elwing": "엘윙",
  "goblin king": "고블린 왕",
  "grand master": "그랜드 마스터",
  "high-elf": "하이 엘프",
  "hippocrates": "히포크라테스",
  "ixoth": "익소스",
  "keystone kop": "키스톤 경찰",
  "king arthur": "아서 왕",
  "kop kaptain": "키스톤 경찰 대장",
  "kop lieutenant": "키스톤 경찰 중위",
  "kop sergeant": "키스톤 경찰 하사관",
  "lord carnarvon": "카나본 경",
  "lord sato": "사토 영주",
  "master assassin": "암살단장",
  "master kaen": "카엔 사부",
  "master of thieves": "도적 길드장",
  "nalzok": "날족",
  "nazgul": "나즈굴",
  "neferet the green": "녹색의 네페레트",
  "norn": "노른",
  "orion": "오리온",
  "pelias": "펠리아스",
  "scorpius": "스콜피우스",
  "shaman karnov": "주술사 카르노프",
  "thoth amon": "토트 아몬",
  "twoflower": "투플라워",
  "abbot": "수도원장",
  "acolyte": "복사",
  "aligned cleric": "신전 성직자",
  "amorous demon": "유혹의 악마",
  "apprentice": "견습 마법사",
  "attendant": "시종",
  "baby black dragon": "어린 검은 드래곤",
  "baby blue dragon": "어린 푸른 드래곤",
  "baby crocodile": "어린 악어",
  "baby gold dragon": "어린 황금 드래곤",
  "baby gray dragon": "어린 회색 드래곤",
  "baby green dragon": "어린 녹색 드래곤",
  "baby long worm": "어린 긴 지렁이",
  "baby orange dragon": "어린 주황 드래곤",
  "baby red dragon": "어린 붉은 드래곤",
  "baby shimmering dragon": "어린 빛나는 드래곤",
  "baby silver dragon": "어린 은룡",
  "baby white dragon": "어린 하얀 드래곤",
  "baby yellow dragon": "어린 노란 드래곤",
  "beholder": "비홀더",
  "black light": "검은 빛",
  "black naga": "검은 나가",
  "black naga hatchling": "어린 검은 나가",
  "cave dweller": "동굴인",
  "cavewoman": "원시인",
  "chieftain": "족장",
  "clay golem": "점토 골렘",
  "couatl": "코아틀",
  "crocodile": "악어",
  "dingo": "딩고",
  "displacer beast": "디스플레이서 비스트",
  "doppelganger": "도플갱어",
  "dust vortex": "먼지 소용돌이",
  "dwarf lady": "드워프 여군주",
  "dwarf leader": "드워프 지도자",
  "dwarf queen": "드워프 여왕",
  "dwarf ruler": "드워프 통치자",
  "electric eel": "전기 뱀장어",
  "elf-lady": "엘프 여군주",
  "elf-noble": "엘프 귀족",
  "elven monarch": "엘프 군주",
  "energy vortex": "에너지 소용돌이",
  "erinys": "에리니에스",
  "ettin mummy": "에틴 미라",
  "fire vortex": "화염 소용돌이",
  "flesh golem": "살점 골렘",
  "fog cloud": "안개 구름",
  "genetic engineer": "유전 공학자",
  "giant": "거인",
  "giant beetle": "거대 딱정벌레",
  "giant eel": "거대 뱀장어",
  "glass golem": "유리 골렘",
  "glass piercer": "유리 피어서",
  "gnome lady": "노움 여군주",
  "gnome leader": "노움 지도자",
  "gnome queen": "노움 여왕",
  "gnome ruler": "노움 통치자",
  "gold dragon": "황금 드래곤",
  "gold golem": "황금 골렘",
  "golden naga": "황금 나가",
  "golden naga hatchling": "어린 황금 나가",
  "gremlin": "그렘린",
  "guardian naga": "수호 나가",
  "guardian naga hatchling": "어린 수호 나가",
  "guide": "안내인",
  "high priestess": "대여사제",
  "human": "인간",
  "hunter": "사냥꾼",
  "ice vortex": "얼음 소용돌이",
  "iron golem": "철 골렘",
  "iron piercer": "철 피어서",
  "jaguar": "재규어",
  "jellyfish": "해파리",
  "kobold lady": "코볼트 여군주",
  "kobold leader": "코볼트 지도자",
  "kraken": "크라켄",
  "leather golem": "가죽 골렘",
  "lemure": "레무르",
  "long worm tail": "긴 지렁이 꼬리",
  "lurker above": "천장 매복자",
  "lynx": "스라소니",
  "mail daemon": "우편 악마",
  "manes": "마네스",
  "neanderthal": "네안데르탈인",
  "ninja": "닌자",
  "ogre lady": "오거 여군주",
  "ogre leader": "오거 지도자",
  "ogre queen": "오거 여왕",
  "ogre tyrant": "오거 폭군",
  "page": "시동",
  "panther": "표범",
  "paper golem": "종이 골렘",
  "piranha": "피라냐",
  "prisoner": "죄수",
  "quantum mechanic": "양자 역학자",
  "red naga": "붉은 나가",
  "red naga hatchling": "어린 붉은 나가",
  "rock piercer": "바위 피어서",
  "rope golem": "밧줄 골렘",
  "roshi": "노사",
  "salamander": "샐러맨더",
  "sandestin": "산데스틴",
  "shark": "상어",
  "shimmering dragon": "빛나는 드래곤",
  "shrieker": "비명 버섯",
  "steam vortex": "증기 소용돌이",
  "stone golem": "석상 골렘",
  "straw golem": "허수아비 골렘",
  "student": "수련생",
  "thug": "폭력배",
  "tiger": "호랑이",
  "trapper": "바닥 덫 괴물",
  "vampire lady": "뱀파이어 여군주",
  "vampire leader": "뱀파이어 지도자",
  "vampire mage": "뱀파이어 마법사",
  "violet fungus": "보라빛 버섯",
  "vorpal jabberwock": "보팔 재버워크",
  "warrior": "전사",
  "wererat": "웨어랫",
  "werewolf": "늑대인간",
  "wood golem": "나무 골렘",
  "yellow light": "노란 빛",
};

export const ITEM_BASE_KO: Record<string, string> = {
  // Artifacts & iconic gear
  "excalibur": "엑스칼리버",
  "mjollnir": "묠니르",
  "grayswandir": "그레이스완디르",
  "frost brand": "프로스트 브랜드",
  "fire brand": "파이어 브랜드",
  "stormbringer": "스톰브링거",
  "magicbane": "매직베인",
  "vorpal blade": "보팔 블레이드",
  "sunblade": "선블레이드",
  "sunsword": "선소드",
  "cleaver": "클리버",
  "snickersnee": "스니커스니",
  "demonbane": "데몬베인",
  "dragonbane": "드래곤베인",
  "werebane": "웨어베인",
  "orcrist": "오크리스트",
  "sting": "스팅",
  "amulet of yendor": "옌도르의 아뮬렛",
  "cheap plastic imitation of the amulet of yendor": "옌도르의 아뮬렛 모조품",
  "bell of opening": "개방의 종",
  "candelabrum of invocation": "소환의 촛대",
  "book of the dead": "사자의 서",
  "orb of fate": "운명의 보주",
  "eye of the aethiopica": "아이티오피카의 눈",
  "heart of ahriman": "아리만의 심장",
  "master key of thievery": "도둑질의 만능 열쇠",
  "magic mirror of merlin": "멀린의 마법 거울",
  "mitre of holiness": "성스러움의 주교관",
  "staff of aesculapius": "아스클레피오스의 지팡이",
  "sceptre of might": "권능의 홀",
  "eyes of the overworld": "오버월드의 눈",
  // Weapons
  "long sword": "롱소드",
  "short sword": "숏소드",
  "broad sword": "브로드소드",
  "broadsword": "브로드소드",
  "two-handed sword": "양손검",
  "scimitar": "시미터",
  "silver saber": "은 세이버",
  "katana": "카타나",
  "wakizashi": "와키자시",
  "tsurugi": "츠루기",
  "runesword": "룬소드",
  "elven broadsword": "엘프 브로드소드",
  "elven short sword": "엘프 숏소드",
  "dwarvish short sword": "드워프 숏소드",
  "orcish short sword": "오크 숏소드",
  "dagger": "단검",
  "elven dagger": "엘프 단검",
  "orcish dagger": "오크 단검",
  "silver dagger": "은 단검",
  "athame": "아타메",
  "scalpel": "메스",
  "knife": "나이프",
  "stiletto": "스틸레토",
  "worm tooth": "지렁이 이빨",
  "crysknife": "크리스나이프",
  "axe": "도끼",
  "battle-axe": "전투 도끼",
  "dwarvish mattock": "드워프 곡괭이",
  "pick-axe": "곡괭이",
  "spear": "창",
  "dwarvish spear": "드워프 창",
  "elven spear": "엘프 창",
  "orcish spear": "오크 창",
  "silver spear": "은 창",
  "javelin": "투창",
  "trident": "삼지창",
  "lance": "랜스",
  "mace": "메이스",
  "morning star": "모닝스타",
  "war hammer": "워해머",
  "club": "곤봉",
  "aklys": "아클리스",
  "flail": "플레일",
  "cloak": "망토",
  "quarterstaff": "육척봉",
  "bullwhip": "채찍",
  "bow": "활",
  "elven bow": "엘프 활",
  "orcish bow": "오크 활",
  "yumi": "유미 활",
  "sling": "새총",
  "crossbow": "석궁",
  "arrow": "화살",
  "elven arrow": "엘프 화살",
  "orcish arrow": "오크 화살",
  "silver arrow": "은 화살",
  "ya": "야 화살",
  "crossbow bolt": "석궁 볼트",
  "dart": "다트",
  "shuriken": "수리검",
  "boomerang": "부메랑",
  "rock": "돌멩이",
  "flint stone": "부싯돌",
  // Armor
  "silver dragon scale mail": "은룡 비늘 갑옷",
  "gray dragon scale mail": "회색 용 비늘 갑옷",
  "red dragon scale mail": "붉은 용 비늘 갑옷",
  "white dragon scale mail": "하얀 용 비늘 갑옷",
  "black dragon scale mail": "검은 용 비늘 갑옷",
  "blue dragon scale mail": "푸른 용 비늘 갑옷",
  "green dragon scale mail": "녹색 용 비늘 갑옷",
  "orange dragon scale mail": "주황 용 비늘 갑옷",
  "yellow dragon scale mail": "노란 용 비늘 갑옷",
  "silver dragon scales": "은룡 비늘",
  "gray dragon scales": "회색 용 비늘",
  "red dragon scales": "붉은 용 비늘",
  "plate mail": "판금 갑옷",
  "crystal plate mail": "수정 판금 갑옷",
  "bronze plate mail": "청동 판금 갑옷",
  "splint mail": "부목 갑옷",
  "banded mail": "띠 갑옷",
  "dwarvish mithril-coat": "드워프 미스릴 갑옷",
  "elven mithril-coat": "엘프 미스릴 갑옷",
  "chain mail": "사슬 갑옷",
  "orcish chain mail": "오크 사슬 갑옷",
  "scale mail": "비늘 갑옷",
  "studded leather armor": "징 박힌 가죽 갑옷",
  "ring mail": "링 메일",
  "orcish ring mail": "오크 링 메일",
  "leather armor": "가죽 갑옷",
  "leather jacket": "가죽 재킷",
  "hawaiian shirt": "하와이안 셔츠",
  "t-shirt": "티셔츠",
  "robe": "로브",
  "cloak of magic resistance": "마법 저항의 망토",
  "cloak of protection": "보호의 망토",
  "cloak of invisibility": "투명의 망토",
  "cloak of displacement": "환영의 망토",
  "oilskin cloak": "방수 망토",
  "elven cloak": "엘프 망토",
  "dwarvish cloak": "드워프 망토",
  "orcish cloak": "오크 망토",
  "mummy wrapping": "미라 붕대",
  "alchemy smock": "연금술 가운",
  "faded pall": "빛바랜 망토",
  "opera cloak": "오페라 망토",
  "ornamental cope": "장식 망토",
  "piece of cloth": "천 조각 망토",
  "leather cloak": "가죽 망토",
  "small shield": "소형 방패",
  "large shield": "대형 방패",
  "shield of reflection": "반사의 방패",
  "elven shield": "엘프 방패",
  "orcish shield": "오크 방패",
  "uruk-hai shield": "우루크하이 방패",
  "dwarvish roundshield": "드워프 원형 방패",
  "elven leather helm": "엘프 가죽 투구",
  "orcish helm": "오크 투구",
  "dwarvish iron helm": "드워프 철 투구",
  "fedora": "페도라",
  "cornuthaum": "마법사 모자",
  "dunce cap": "바보 모자",
  "denting pot": "찌그러진 냄비",
  "helmet": "투구",
  "helm of brilliance": "총명의 투구",
  "helm of opposite alignment": "성향 반전의 투구",
  "helm of telepathy": "텔레파시의 투구",
  "leather gloves": "가죽 장갑",
  "gauntlets of fumbling": "실수의 건틀릿",
  "gauntlets of power": "힘의 건틀릿",
  "gauntlets of dexterity": "민첩의 건틀릿",
  "low boots": "단화",
  "iron shoes": "철 신발",
  "high boots": "장화",
  "speed boots": "가속의 장화",
  "water walking boots": "수상 보행 장화",
  "jumping boots": "도약의 장화",
  "elven boots": "엘프 장화",
  "kicking boots": "발차기 장화",
  "fumble boots": "실수의 장화",
  "levitation boots": "부유의 장화",
  // Amulets & Rings
  "amulet of guarding": "수호의 아뮬렛",
  "amulet of life saving": "생명 구원의 아뮬렛",
  "amulet of reflection": "반사의 아뮬렛",
  "amulet of esp": "텔레파시의 아뮬렛",
  "amulet of magical breathing": "마법 호흡의 아뮬렛",
  "amulet of unchanging": "불변의 아뮬렛",
  "amulet of restful sleep": "숙면의 아뮬렛",
  "amulet of strangulation": "교살의 아뮬렛",
  "amulet versus poison": "해독의 아뮬렛",
  "amulet of versus poison": "해독의 아뮬렛",
  "ring of conflict": "분쟁의 반지",
  "ring of levitation": "부유의 반지",
  "ring of free action": "자유 행동의 반지",
  "ring of slow digestion": "소화 지연의 반지",
  "ring of regeneration": "재생의 반지",
  "ring of protection": "보호의 반지",
  "ring of increase accuracy": "명중의 반지",
  "ring of increase damage": "피해 증가의 반지",
  "ring of teleportation": "순간이동의 반지",
  "ring of teleport control": "순간이동 제어의 반지",
  "ring of polymorph": "변신의 반지",
  "ring of polymorph control": "변신 제어의 반지",
  "ring of invisibility": "투명의 반지",
  "ring of see invisible": "투명 감지의 반지",
  "ring of poison resistance": "독 저항의 반지",
  "ring of fire resistance": "화염 저항의 반지",
  "ring of cold resistance": "냉기 저항의 반지",
  "ring of shock resistance": "전격 저항의 반지",
  "ring of searching": "탐색의 반지",
  "ring of stealth": "은신의 반지",
  "ring of sustain ability": "능력 유지의 반지",
  "ring of gain strength": "힘 상승의 반지",
  "ring of gain constitution": "체력 상승의 반지",
  "ring of adornment": "장식의 반지",
  "ring of warning": "경고의 반지",
  // Potions
  "holy water": "성수",
  "unholy water": "저주받은 물",
  "potion of holy water": "성수",
  "potion of unholy water": "저주받은 물",
  "water": "물",
  "potion of water": "물병",
  "potion of healing": "치유의 물약",
  "potion of extra healing": "상급 치유의 물약",
  "potion of full healing": "완전 치유의 물약",
  "potion of gain level": "레벨 상승의 물약",
  "potion of gain ability": "능력치 상승의 물약",
  "potion of gain energy": "마력 상승의 물약",
  "potion of restore ability": "능력 회복의 물약",
  "potion of speed": "가속의 물약",
  "potion of invisibility": "투명의 물약",
  "potion of see invisible": "투명 감지의 물약",
  "potion of object detection": "아이템 탐지의 물약",
  "potion of monster detection": "몬스터 탐지의 물약",
  "potion of enlightenment": "깨달음의 물약",
  "potion of polymorph": "변신의 물약",
  "potion of acid": "산성 물약",
  "potion of oil": "기름병",
  "potion of fruit juice": "과일 주스",
  "potion of booze": "술",
  "potion of confusion": "혼란의 물약",
  "potion of blindness": "실명의 물약",
  "potion of hallucination": "환각의 물약",
  "potion of paralysis": "마비의 물약",
  "potion of sleeping": "수면의 물약",
  "potion of sickness": "질병의 물약",
  "potion of levitation": "부유의 물약",
  // Scrolls
  "scroll of identify": "감정의 두루마리",
  "scroll of enchant weapon": "무기 강화의 두루마리",
  "scroll of enchant armor": "갑옷 강화의 두루마리",
  "scroll of remove curse": "저주 해제의 두루마리",
  "scroll of teleportation": "순간이동의 두루마리",
  "scroll of charging": "충전의 두루마리",
  "scroll of genocide": "멸종의 두루마리",
  "scroll of magic mapping": "마법 지도의 두루마리",
  "scroll of gold detection": "금화 탐지의 두루마리",
  "scroll of food detection": "식량 탐지의 두루마리",
  "scroll of scare monster": "몬스터 공포의 두루마리",
  "scroll of taming": "길들이기의 두루마리",
  "scroll of confuse monster": "몬스터 혼란의 두루마리",
  "scroll of earth": "대지의 두루마리",
  "scroll of fire": "화염의 두루마리",
  "scroll of light": "빛의 두루마리",
  "scroll of create monster": "몬스터 소환의 두루마리",
  "scroll of destroy armor": "갑옷 파괴의 두루마리",
  "scroll of amnesia": "망각의 두루마리",
  "scroll of punishment": "징벌의 두루마리",
  "scroll of stinking cloud": "독구름의 두루마리",
  "blank paper": "빈 두루마리",
  "scroll of blank paper": "빈 두루마리",
  "mail": "편지",
  // Wands
  "wand of wishing": "소원의 마법봉",
  "wand of death": "죽음의 마법봉",
  "wand of digging": "굴착의 마법봉",
  "wand of striking": "타격의 마법봉",
  "wand of magic missile": "마법 화살의 마법봉",
  "wand of fire": "화염의 마법봉",
  "wand of cold": "냉기의 마법봉",
  "wand of lightning": "번개의 마법봉",
  "wand of sleep": "수면의 마법봉",
  "wand of teleportation": "순간이동의 마법봉",
  "wand of cancellation": "무효화의 마법봉",
  "wand of polymorph": "변신의 마법봉",
  "wand of probing": "탐사의 마법봉",
  "wand of secret door detection": "비밀문 탐지의 마법봉",
  "wand of light": "빛의 마법봉",
  "wand of opening": "개방의 마법봉",
  "wand of locking": "잠금의 마법봉",
  "wand of slow monster": "감속의 마법봉",
  "wand of speed monster": "가속의 마법봉",
  "wand of undead turning": "언데드 퇴치의 마법봉",
  "wand of enlightenment": "깨달음의 마법봉",
  "wand of create monster": "몬스터 소환의 마법봉",
  "wand of make invisible": "투명화의 마법봉",
  "wand of nothing": "무효 마법봉",
  // Tools, Containers, Gems & Food
  "bag of holding": "차원의 가방",
  "oilskin sack": "방수 자루",
  "bag of tricks": "속임수 가방",
  "sack": "자루",
  "chest": "상자",
  "large box": "큰 상자",
  "ice box": "아이스박스",
  "oil lamp": "기름 램프",
  "magic lamp": "마법 램프",
  "brass lantern": "황동 랜턴",
  "tallow candle": "수지 양초",
  "wax candle": "밀랍 양초",
  "skeleton key": "만능 열쇠",
  "lock pick": "자물쇠 따개",
  "credit card": "신용카드",
  "unicorn horn": "유니콘의 뿔",
  "stethoscope": "청진기",
  "tinning kit": "통조림 도구",
  "tin opener": "통조림 따개",
  "blindfold": "눈가리개",
  "towel": "수건",
  "lenses": "안경",
  "magic marker": "마법 마커",
  "can of grease": "윤활유 통",
  "leash": "목줄",
  "saddle": "안장",
  "tin whistle": "양철 호루라기",
  "magic whistle": "마법 호루라기",
  "wooden flute": "나무 플루트",
  "magic flute": "마법 플루트",
  "tooled horn": "조각된 뿔피리",
  "frost horn": "서리의 뿔피리",
  "fire horn": "화염의 뿔피리",
  "horn of plenty": "풍요의 뿔피리",
  "wooden harp": "나무 하프",
  "magic harp": "마법 하프",
  "bugle": "나팔",
  "leather drum": "가죽 북",
  "drum of earthquake": "지진의 북",
  "crystal ball": "수정구",
  "expensive camera": "고급 카메라",
  "mirror": "거울",
  "looking glass": "손거울",
  "grappling hook": "갈고리 밧줄",
  "beartrap": "곰 덫",
  "land mine": "지뢰",
  "touchstone": "시금석",
  "luckstone": "행운석",
  "loadstone": "무거운 돌",
  "flint": "부싯돌",
  "gray stone": "회색 돌",
  "diamond": "다이아몬드",
  "ruby": "루비",
  "emerald": "에메랄드",
  "sapphire": "사파이어",
  "amethyst": "자수정",
  "agate": "마노",
  "amber": "호박 보석",
  "aquamarine": "아쿠아마린",
  "black opal": "흑오팔",
  "chrysoberyl": "크리소베릴",
  "citrine": "황수정",
  "dilithium crystal": "딜리튬 수정",
  "fluorite": "형석",
  "garnet": "가넷",
  "jacinth": "자신스",
  "jade": "비취",
  "jasper": "벽옥",
  "jet": "흑옥",
  "obsidian": "흑요석",
  "opal": "오팔",
  "topaz": "토파즈",
  "turquoise": "터키석",
  "worthless piece of black glass": "검은 유리 조각",
  "worthless piece of blue glass": "푸른 유리 조각",
  "worthless piece of green glass": "녹색 유리 조각",
  "worthless piece of orange glass": "주황 유리 조각",
  "worthless piece of red glass": "붉은 유리 조각",
  "worthless piece of violet glass": "보라 유리 조각",
  "worthless piece of white glass": "하얀 유리 조각",
  "worthless piece of yellow glass": "노란 유리 조각",
  "worthless piece of yellowish brown glass": "황갈색 유리 조각",
  "amulet of change": "성별 전환의 아뮬렛",
  "amulet of flying": "비행의 아뮬렛",
  "ring of aggravate monster": "몬스터 도발의 반지",
  "ring of hunger": "허기의 반지",
  "ring of protection from shape changers": "변신 방어의 반지",
  "wand of stasis": "정지의 마법봉",
  "helm of caution": "신중의 투구",
  "dented pot": "찌그러진 냄비",
  "shield of drain resistance": "흡수 저항의 방패",
  "shield of shock resistance": "전격 저항의 방패",
  "silver mace": "은 메이스",
  "bardiche": "바디슈",
  "bec de corbin": "베크 드 코르뱅",
  "bill-guisarme": "빌 기자름",
  "fauchard": "포샤르",
  "glaive": "글레이브",
  "guisarme": "기자름",
  "halberd": "미늘창",
  "lucern hammer": "루체른 해머",
  "partisan": "파르티잔",
  "ranseur": "랜서",
  "spetum": "스페텀",
  "voulge": "불즈",
  "rubber hose": "고무 호스",
  "angled poleaxe": "각진 폴액스",
  "beaked polearm": "부리 폴암",
  "forked polearm": "갈래 폴암",
  "hilted polearm": "손잡이 폴암",
  "hooked polearm": "갈고리 폴암",
  "long poleaxe": "긴 폴액스",
  "pole cleaver": "장대 도끼",
  "pole sickle": "장대 낫",
  "pronged polearm": "가시 폴암",
  "pruning hook": "가지치기 낫",
  "single-edged polearm": "외날 폴암",
  "vulgar polearm": "투박한 폴암",
  "bamboo arrow": "대나무 화살",
  "crude arrow": "조잡한 화살",
  "runed arrow": "룬 화살",
  "crude bow": "조잡한 활",
  "runed bow": "룬 활",
  "bell": "종",
  "silver bell": "은종",
  "candelabrum": "촛대",
  "wet towel": "젖은 수건",
  "bag": "가방",
  "cape": "망토",
  "suit": "갑옷",
  "armor": "갑옷",
  "helm": "투구",
  "gloves": "장갑",
  "meat": "고기",
  "death ray": "죽음의 광선",
  "potion": "물약",
  "scroll": "두루마리",
  "wand": "마법봉",
  "ring": "반지",
  "amulet": "아뮬렛",
  "spellbook": "마법서",
  "book": "책",
  "splash of venom": "독액",
  "paperback": "문고본",
  "papyrus": "파피루스",
  "figurine": "조각상",
  "corpse": "시체",
  "eucalyptus leaf": "유칼립투스 잎",
  "kelp frond": "다시마 잎",
  "meatball": "미트볼",
  "enormous meatball": "거대 미트볼",
  "meat stick": "육포 꼬치",
  "glob of black pudding": "검은 푸딩 덩어리",
  "glob of brown pudding": "갈색 푸딩 덩어리",
  "glob of green slime": "그린 슬라임 덩어리",
  "gold dragon scale mail": "황금 용 비늘 갑옷",
  "shimmering dragon scale mail": "빛나는 용 비늘 갑옷",
  "gold dragon scales": "황금 용 비늘",
  "shimmering dragon scales": "빛나는 용 비늘",
  "gold piece": "금화",
  "food ration": "식량",
  "tripe ration": "내장 육포",
  "lembas wafer": "렘바스 웨이퍼",
  "k-ration": "K-식량",
  "c-ration": "C-식량",
  "cram ration": "크램 식량",
  "gunyoki": "군용 식량",
  "apple": "사과",
  "orange": "오렌지",
  "pear": "배",
  "melon": "멜론",
  "banana": "바나나",
  "carrot": "당근",
  "clove of garlic": "마늘 한 쪽",
  "cloves of garlic": "마늘 쪽",
  "spell": "주문",
  "sleep ray": "수면 광선",
  "bolt of fire": "화염 광선",
  "bolt of cold": "냉기 광선",
  "bolt of lightning": "번개 광선",
  "magic missile": "마법 화살",
  "sprig of wolfsbane": "늑대독 풀",
  "slime mold": "점균류",
  "fortune cookie": "포춘 쿠키",
  "candy bar": "초코바",
  "pancake": "팬케이크",
  "cream pie": "크림 파이",
  "royal jelly": "로열 젤리",
  "lump of royal jelly": "로열 젤리 덩어리",
  "tin": "통조림",
  "egg": "알",
  "glob of gray ooze": "회색 수액 덩어리",
  "boulder": "바위",
  "statue": "석상",
  "heavy iron ball": "무거운 쇠구슬",
  "iron chain": "쇠사슬",
  // Unidentified armor, weapon, and tool appearances (objects.h)
  "crude chain mail": "조잡한 사슬 갑옷",
  "crude ring mail": "조잡한 링 메일",
  "conical hat": "원뿔 모자",
  "crested helmet": "볏 달린 투구",
  "crystal helmet": "수정 투구",
  "etched helmet": "문양 새긴 투구",
  "hard hat": "단단한 모자",
  "iron skull cap": "철 두건 투구",
  "leather hat": "가죽 모자",
  "plumed helmet": "깃털 투구",
  "visored helmet": "바이저 투구",
  "fencing gloves": "펜싱 장갑",
  "old gloves": "낡은 장갑",
  "padded gloves": "누빔 장갑",
  "riding gloves": "승마 장갑",
  "buckled boots": "버클 장화",
  "combat boots": "전투화",
  "hard shoes": "단단한 신발",
  "hiking boots": "등산화",
  "jackboots": "가죽 군화",
  "jungle boots": "정글화",
  "mud boots": "진흙 장화",
  "riding boots": "승마 부츠",
  "snow boots": "방한화",
  "walking shoes": "산책화",
  "apron": "앞치마",
  "coarse mantelet": "거친 짧은 망토",
  "hooded cloak": "두건 망토",
  "slippery cloak": "미끄러운 망토",
  "tattered cape": "너덜너덜한 망토",
  "blue and green shield": "청록 방패",
  "large round shield": "대형 원형 방패",
  "polished silver shield": "광택 은 방패",
  "red-eyed shield": "붉은 눈 방패",
  "white-handed shield": "하얀 손 방패",
  "wooden shield": "나무 방패",
  "glass orb": "유리 구체",
  "candle": "양초",
  "flute": "플루트",
  "harp": "하프",
  "horn": "뿔피리",
  "drum": "북",
  "key": "열쇠",
  "fingertip": "손가락 끝",
  "fingers": "손가락",
  "bare hands": "맨손",
  "hand": "손",
  "hands": "양손",
  "claw": "발톱",
  "paw": "앞발",
  "hoof": "발굽",
  "beak": "부리",
  "talon": "발톱",
  "tentacle": "촉수",
  "lamp": "램프",
  "whistle": "호루라기",
  "crude dagger": "조잡한 단검",
  "runed dagger": "룬 단검",
  "crude short sword": "조잡한 숏소드",
  "broad short sword": "넓은 숏소드",
  "runed short sword": "룬 숏소드",
  "runed broadsword": "룬 브로드소드",
  "curved sword": "곡도",
  "samurai sword": "사무라이 검",
  "long samurai sword": "긴 사무라이 검",
  "crude spear": "조잡한 창",
  "runed spear": "룬 창",
  "stout spear": "튼튼한 창",
  "throwing spear": "투척 창",
  "double-headed axe": "양날 도끼",
  "broad pick": "넓은 곡괭이",
  "staff": "지팡이",
  "thonged club": "가죽끈 곤봉",
  "throwing star": "표창",
  // Identified spellbooks (all 44 spells in objects.h)
  "spellbook of blank paper": "빈 마법서",
  "spellbook of cancellation": "무효화의 마법서",
  "spellbook of cause fear": "공포 유발의 마법서",
  "spellbook of chain lightning": "연쇄 번개의 마법서",
  "spellbook of charm monster": "몬스터 매혹의 마법서",
  "spellbook of clairvoyance": "천리안의 마법서",
  "spellbook of cone of cold": "냉기 원뿔의 마법서",
  "spellbook of confuse monster": "몬스터 혼란의 마법서",
  "spellbook of create familiar": "사역마 소환의 마법서",
  "spellbook of create monster": "몬스터 소환의 마법서",
  "spellbook of cure blindness": "실명 치유의 마법서",
  "spellbook of cure sickness": "질병 치유의 마법서",
  "spellbook of detect food": "식량 탐지의 마법서",
  "spellbook of detect monsters": "몬스터 탐지의 마법서",
  "spellbook of detect treasure": "보물 탐지의 마법서",
  "spellbook of detect unseen": "투명 탐지의 마법서",
  "spellbook of dig": "굴착의 마법서",
  "spellbook of drain life": "생명 흡수의 마법서",
  "spellbook of extra healing": "상급 치유의 마법서",
  "spellbook of finger of death": "죽음의 손가락 마법서",
  "spellbook of fireball": "화염구의 마법서",
  "spellbook of flame sphere": "화염 구체의 마법서",
  "spellbook of force bolt": "역장 화살의 마법서",
  "spellbook of freeze sphere": "빙결 구체의 마법서",
  "spellbook of haste self": "가속의 마법서",
  "spellbook of healing": "치유의 마법서",
  "spellbook of identify": "감정의 마법서",
  "spellbook of invisibility": "투명의 마법서",
  "spellbook of jumping": "도약의 마법서",
  "spellbook of knock": "열림의 마법서",
  "spellbook of levitation": "부유의 마법서",
  "spellbook of light": "빛의 마법서",
  "spellbook of magic mapping": "마법 지도의 마법서",
  "spellbook of magic missile": "마법 화살의 마법서",
  "spellbook of polymorph": "변신의 마법서",
  "spellbook of protection": "보호의 마법서",
  "spellbook of remove curse": "저주 해제의 마법서",
  "spellbook of restore ability": "능력 회복의 마법서",
  "spellbook of sleep": "수면의 마법서",
  "spellbook of slow monster": "몬스터 감속의 마법서",
  "spellbook of stone to flesh": "석화 해제의 마법서",
  "spellbook of teleport away": "순간이동 방출의 마법서",
  "spellbook of turn undead": "언데드 퇴치의 마법서",
  "spellbook of wizard lock": "마법 잠금의 마법서",
  "spellbook of magic lock": "마법 잠금의 마법서",
};

const APPEARANCE_ADJ_KO: Record<string, string> = {
  "clear": "투명한",
  "stamped": "소인 찍힌",
  "smoky": "연기빛",
  "milky": "우윳빛",
  "swirly": "소용돌이치는",
  "bubbly": "거품 이는",
  "cloudy": "흐린",
  "effervescent": "발포성",
  "fizzy": "탄산",
  "murky": "탁한",
  "ruby": "루비빛",
  "pink": "분홍빛",
  "orange": "주황빛",
  "yellow": "노란빛",
  "emerald": "에메랄드빛",
  "dark green": "짙은 녹색",
  "cyan": "청록빛",
  "sky blue": "하늘빛",
  "brilliant blue": "선명한 푸른",
  "magenta": "자홍빛",
  "purple-red": "적자색",
  "puce": "적갈색",
  "black": "검은",
  "golden": "황금빛",
  "brown": "갈색",
  "dark": "어두운",
  "white": "하얀",
  "red": "붉은",
  "blue": "푸른",
  "green": "녹색",
  "gray": "회색",
  "grey": "회색",
  "silver": "은색",
  "copper": "구리",
  "brass": "황동",
  "tin": "주석",
  "iron": "철제",
  "steel": "강철",
  "glass": "유리",
  "crystal": "수정",
  "wooden": "나무",
  "oak": "참나무",
  "ebony": "흑단",
  "maple": "단풍나무",
  "pine": "소나무",
  "balsa": "발사나무",
  "marble": "대리석",
  "platinum": "백금",
  "iridium": "이리듐",
  "zinc": "아연",
  "aluminum": "알루미늄",
  "uranium": "우라늄",
  "hexagonal": "육각",
  "short": "짧은",
  "runed": "룬이 새겨진",
  "long": "긴",
  "curved": "굽은",
  "forked": "갈라진",
  "spiked": "가시 달린",
  "jeweled": "보석 박힌",
  "circular": "원형",
  "spherical": "구형",
  "oval": "타원형",
  "triangular": "삼각형",
  "pyramidal": "피라미드형",
  "square": "사각형",
  "concave": "오목한",
  "octagonal": "팔각형",
  "shiny": "빛나는",
  "ivory": "상아",
  "jade": "비취",
  "opal": "오팔",
  "coral": "산호",
  "granite": "화강암",
  "clay": "점토",
  "bronze": "청동",
  "agate": "마노",
  "topaz": "토파즈",
  "moonstone": "월장석",
  "tiger eye": "호안석",
  "black onyx": "흑요석",
  "wire": "철사",
  "engagement": "약혼",
  "unlabeled": "무제",
  // Spellbook, wand, ring, amulet & gem appearances (objects.h complete coverage)
  "plain": "무지",
  "parchment": "양피지",
  "vellum": "송아지가죽",
  "ragged": "너덜너덜한",
  "dog eared": "귀가 접힌",
  "mottled": "얼룩덜룩한",
  "stained": "얼룩진",
  "cloth": "천 표지",
  "canvas": "캔버스",
  "leathery": "가죽 표지",
  "hardcover": "양장",
  "velvet": "벨벳",
  "plaid": "격자무늬",
  "checkered": "체크무늬",
  "wrinkled": "구겨진",
  "dusty": "먼지 쌓인",
  "glittering": "반짝이는",
  "shining": "빛나는",
  "dull": "빛바랜",
  "thick": "두꺼운",
  "thin": "얇은",
  "gold": "황금",
  "turquoise": "청록빛",
  "indigo": "남색",
  "purple": "보라색",
  "violet": "제비꽃색",
  "tan": "황갈색",
  "light blue": "연푸른",
  "dark blue": "짙은 푸른",
  "light green": "연녹색",
  "light brown": "연갈색",
  "dark brown": "짙은 갈색",
  "yellowish brown": "황갈색",
  "redwood": "삼나무",
  "pearl": "진주",
  "diamond": "다이아몬드",
  "sapphire": "사파이어",
  "twisted": "꼬인",
  "cubical": "정육면체",
  "perforated": "구멍 뚫린",
  "paperback": "문고본",
  "papyrus": "파피루스",
};

const GENERIC_NOUN_KO: Record<string, string> = {
  "potion": "물약",
  "potions": "물약",
  "scroll": "두루마리",
  "scrolls": "두루마리",
  "wand": "마법봉",
  "wands": "마법봉",
  "ring": "반지",
  "rings": "반지",
  "amulet": "아뮬렛",
  "amulets": "아뮬렛",
  "spellbook": "마법서",
  "spellbooks": "마법서",
  "gem": "보석",
  "gems": "보석",
  "stone": "돌",
  "stones": "돌",
  "boots": "장화",
  "gloves": "장갑",
  "cloak": "망토",
  "helm": "투구",
  "shield": "방패",
  "lamp": "램프",
  "lantern": "랜턴",
  "key": "열쇠",
  "fingertip": "손가락 끝",
  "fingers": "손가락",
  "bare hands": "맨손",
  "hand": "손",
  "hands": "양손",
  "claw": "발톱",
  "paw": "앞발",
  "hoof": "발굽",
  "beak": "부리",
  "talon": "발톱",
  "tentacle": "촉수",
  "flute": "플루트",
  "horn": "뿔피리",
  "harp": "하프",
  "drum": "북",
  "whistle": "호루라기",
};

export const TERRAIN_KO: Record<string, string> = {
  "stairs down": "내려가는 계단",
  "stairs up": "올라가는 계단",
  "staircase down": "내려가는 계단",
  "staircase up": "올라가는 계단",
  "branch staircase down": "분기 내려가는 계단",
  "branch staircase up": "분기 올라가는 계단",
  "unexplored area": "미탐험 구역",
  "stone": "석재",
  "floor": "바닥",
  "engraving": "바닥 글씨",
  "ladder down": "내려가는 사다리",
  "ladder up": "올라가는 사다리",
  "fountain": "분수",
  "altar": "제단",
  "lawful altar": "질서의 제단",
  "neutral altar": "중립의 제단",
  "chaotic altar": "혼돈의 제단",
  "unaligned altar": "무소속 제단",
  "unaligned high altar": "무소속 대제단",
  "lawful high altar": "질서의 대제단",
  "neutral high altar": "중립의 대제단",
  "chaotic high altar": "혼돈의 대제단",
  "high altar": "대제단",
  "opulent throne": "화려한 왕좌",
  "throne": "왕좌",
  "sink": "세면대",
  "headstone": "묘비",
  "grave": "무덤",
  "closed door": "닫힌 문",
  "open door": "열린 문",
  "locked door": "잠긴 문",
  "stuck door": "뻑뻑한 문",
  "stuck boulder": "막힌 바위",
  "boulder": "바위",
  "molten lava": "용암",
  "lava": "용암",
  "wall of lava": "용암벽",
  "wall of water": "물벽",
  "limitless water": "끝없는 물",
  "shallow sea": "얕은 바다",
  "swamp": "늪",
  "pond": "연못",
  "deep water": "깊은 물",
  "water": "물",
  "pool of water": "물웅덩이",
  "moat": "해자",
  "pool": "웅덩이",
  "ice": "얼음",
  "magic portal": "마법 포털",
  "vibraing square": "진동하는 바닥",
  "vibrating square": "진동하는 바닥",
  "drawbridge": "도개교",
  "iron bars": "철창",
  "tree": "나무",
  "cloud": "구름",
  "vapor cloud": "수증기 구름",
  "poison gas cloud": "독가스 구름",
  "gas cloud": "가스 구름",
  "fog/vapor cloud": "안개·수증기 구름",
  "cloudy area": "구름 지대",
  "air": "허공",
  "dungeon floor": "던전 바닥",
  "dungeon tile": "던전 타일",
  "hero actions": "영웅 행동",
  "visible hazard": "위험 지형",
  "floor of a room": "방 바닥",
  "corridor": "복도",
  "doorway": "문틀",
  "no door": "빈 문틀",
  "open doorway": "열린 문틀",
  "closed doorway": "닫힌 문틀",
  "stone wall": "석벽",
  "mine wall": "광산 벽",
  "gehennom wall": "게헤놈 벽",
  "fortress wall": "요새 벽",
  "sokoban wall": "소코반 벽",
  "wall": "벽",
  "dark part of a room": "어두운 바닥",
  "dark area": "어두운 구역",
  "lit room": "밝은 방",
  "blinded face": "얼굴 오염",
  "blindfolded": "눈가리개 착용",
  "afflicted": "상태 이상",
  "strained": "과적",
  "overtaxed": "과부하",
  "overloaded": "이동 불가",
  "encumbered": "과적",
  "stuck in molten lava": "용암에 빠짐",
  "grabbed by a monster": "몬스터에게 붙잡힘",
  "held in place": "그 자리에 구속됨",
  "paralyzed": "마비됨",
  "asleep": "잠듦",
  "caught in a bear trap": "곰 덫에 걸림",
  "stuck in a pit": "구덩이에 빠짐",
  "stuck in a spiked pit": "가시 구덩이에 빠짐",
  "stuck in a spider web": "거미줄에 걸림",
  "stuck in place": "이동 불가",
  "trap": "함정",
  "bear trap": "곰 덫",
  "pit": "구덩이",
  "spiked pit": "가시 구덩이",
  "trap door": "함정 문",
  "hole": "구멍",
  "arrow trap": "화살 함정",
  "dart trap": "다트 함정",
  "falling rock trap": "낙석 함정",
  "rolling boulder trap": "바위 함정",
  "squeaky board": "삐걱이는 바닥",
  "sleeping gas trap": "수면 가스 함정",
  "rust trap": "녹 함정",
  "fire trap": "화염 함정",
  "land mine": "지뢰",
  "teleportation trap": "순간이동 함정",
  "level teleporter": "층 이동 함정",
  "anti-magic field": "반마법 지대",
  "polymorph trap": "변신 함정",
  "web": "거미줄",
  "statue trap": "석상 함정",
  "magic trap": "마법 함정",
  "ground": "바닥",
  "trapped door": "함정 문",
  "trapped chest": "함정 상자",
  "poison cloud": "독구름",
  "unexplored": "미탐험 구역",
  "floor explored": "층 탐색 완료",
  "dead end": "막다른 길",
  "trapped": "함정에 걸림",
  "floating above": "부유 중",
  "low hp": "체력 위험",
  "shop": "상점",
  "dark room": "어두운 방",
  "lit lamp": "점화된 램프",
  "cursed item": "저주받은 아이템",
};

function lookupWithPlural(dict: Record<string, string>, low: string): string | undefined {
  if (dict[low]) return dict[low];
  const tryStem = (stem: string): string | undefined => {
    if (dict[stem]) return dict[stem];
    if (stem.endsWith("s") && !stem.endsWith("ss") && !stem.endsWith("us") && !stem.endsWith("is")) {
      const s1 = stem.slice(0, -1);
      if (dict[s1]) return dict[s1];
    }
    if (stem.endsWith("es") && stem.length > 3) {
      const s2 = stem.slice(0, -2);
      if (dict[s2]) return dict[s2];
    }
    if (stem.endsWith("ies") && stem.length > 4) {
      const s3 = stem.slice(0, -3) + "y";
      if (dict[s3]) return dict[s3];
    }
    if (stem.endsWith("ves") && stem.length > 4) {
      for (const suf of ["f", "fe", "ff"]) {
        const s4 = stem.slice(0, -3) + suf;
        if (dict[s4]) return dict[s4];
      }
    }
    if (stem.endsWith("ices") && stem.length > 5) {
      const s5 = stem.slice(0, -4) + "ex";
      if (dict[s5]) return dict[s5];
    }
    if (stem.endsWith("i") && stem.length > 3) {
      const s6 = stem.slice(0, -1) + "us";
      if (dict[s6]) return dict[s6];
    }
    if (stem.endsWith("ae") && stem.length > 4) {
      const s7 = stem.slice(0, -1);
      if (dict[s7]) return dict[s7];
    }
    if (stem.endsWith("men") && stem.length > 4) {
      const s8 = stem.slice(0, -3) + "man";
      if (dict[s8]) return dict[s8];
    }
    const irregularMap: Record<string, string> = {
      "lurkers above": "lurker above",
      "mumakil": "mumak",
      "baluchitheria": "baluchitherium",
      "erinyes": "erinys",
      "djinn": "djinni",
    };
    if (irregularMap[stem] && dict[irregularMap[stem]]) return dict[irregularMap[stem]];
    return undefined;
  };
  const direct = tryStem(low);
  if (direct) return direct;
  // Handle "X of Y" plurals like "worthless pieces of blue glass", "sprigs of wolfsbane", "cans of grease"
  const ofIdx = low.indexOf(" of ");
  if (ofIdx > 2) {
    const head = low.slice(0, ofIdx);
    const tail = low.slice(ofIdx);
    const headCandidates: string[] = [];
    if (head.endsWith("s")) headCandidates.push(head.slice(0, -1));
    if (head.endsWith("es") && head.length > 3) headCandidates.push(head.slice(0, -2));
    if (head.endsWith("ies") && head.length > 4) headCandidates.push(head.slice(0, -3) + "y");
    if (head.endsWith("ves") && head.length > 4) {
      headCandidates.push(head.slice(0, -3) + "f", head.slice(0, -3) + "fe", head.slice(0, -3) + "ff");
    }
    for (const h of headCandidates) {
      if (dict[h + tail]) return dict[h + tail];
    }
  }
  return undefined;
}

function singularizeSimple(s: string): string {
  if (s.endsWith("ies") && s.length > 4) return s.slice(0, -3) + "y";
  if (s.endsWith("ves") && s.length > 4) return s.slice(0, -3) + "f";
  if (s.endsWith("ches") || s.endsWith("shes") || s.endsWith("xes") || s.endsWith("zes")) {
    return s.slice(0, -2);
  }
  if (s.endsWith("s") && !s.endsWith("ss") && !s.endsWith("us") && !s.endsWith("is")) {
    return s.slice(0, -1);
  }
  return s;
}

export function translateMonsterNameKo(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return trimmed;
  // Handle context bubble titles like "Little Dog (Pet)" or "Gargoyle · Statue"
  const petM = trimmed.match(/^(.+?)\s*\(Pet\)$/i);
  if (petM) return `${translateMonsterNameKo(petM[1])} (동료)`;
  const statueDotM = trimmed.match(/^(.+?)\s*·\s*Statue$/i);
  if (statueDotM) return `${translateMonsterNameKo(statueDotM[1])} 석상`;
  let core = trimmed.replace(/^(?:the|a|an|your|peaceful|tame|hostile)\s+/i, "").trim();
  const lower = core.toLowerCase();
  const pronounMap: Record<string, string> = {
    it: "상대",
    him: "상대",
    her: "상대",
    them: "상대",
    itself: "자기 자신",
    himself: "자기 자신",
    herself: "자기 자신",
    something: "무언가",
    someone: "누군가",
    monster: "몬스터",
    creature: "생물",
    "unseen monster": "보이지 않는 몬스터",
    "invisible monster": "투명 몬스터",
  };
  if (pronounMap[lower]) return pronounMap[lower];
  const directMon = lookupWithPlural(MONSTER_KO, lower);
  if (directMon) return directMon;
  // Handle saddled / poor / angry / invisible monster adjectives
  const saddledM = core.match(/^saddled\s+(.+)$/i);
  if (saddledM) return `안장 얹은 ${translateMonsterNameKo(saddledM[1])}`;
  const poorM = core.match(/^(poor|angry|invisible)\s+(.+)$/i);
  if (poorM) {
    const adjMap: Record<string, string> = { poor: "불쌍한", angry: "성난", invisible: "투명한" };
    return `${adjMap[poorM[1].toLowerCase()]} ${translateMonsterNameKo(poorM[2])}`;
  }
  // Handle possessive named undead & corpses ("Shadowhawk's ghost", "Andreas' ghost" -> "Andreas의 유령")
  const possM = core.match(/^(.+?)'s?\s+(ghost|zombie|mummy|skeleton|shade|corpse)$/i);
  if (possM) {
    const nounKo = possM[2].toLowerCase() === "corpse" ? "시체" : translateMonsterNameKo(possM[2]);
    return `${possM[1]}의 ${nounKo}`;
  }
  // Handle "Angel of <Deity>" / "guardian Angel of <Deity>" / "Priest(ess) of <Deity>" / "high priest(ess) of <Deity>"
  const deityRoleM = core.match(/^(?:(high|guardian)\s+)?(angel|archon|priest|priestess|aligned priest)\s+of\s+([^']+)$/i);
  if (deityRoleM) {
    const deityKo = DEITY_KO[deityRoleM[3].trim().toLowerCase()] || deityRoleM[3].trim();
    const roleLow = deityRoleM[2].toLowerCase();
    const modLow = (deityRoleM[1] || "").toLowerCase();
    const roleKo =
      roleLow === "angel"
        ? modLow === "guardian"
          ? "수호 천사"
          : "천사"
        : roleLow === "archon"
        ? "아르콘"
        : roleLow === "priestess"
        ? modLow === "high"
          ? "대여사제"
          : "여사제"
        : modLow === "high"
        ? "대사제"
        : "사제";
    return `${deityKo}의 ${roleKo}`;
  }
  // Handle named monsters/NPCs ("Izchak the shopkeeper", "Fido the little dog")
  const namedTheM = core.match(/^(.+?)\s+the\s+(.+)$/i);
  if (namedTheM) {
    const roleKo = MONSTER_KO[namedTheM[2].trim().toLowerCase()];
    if (roleKo) return `${roleKo} ${namedTheM[1].trim()}`;
  }
  const sing = singularizeSimple(lower);
  if (MONSTER_KO[sing]) return MONSTER_KO[sing];
  // Handle "baby X" -> "어린 X"
  const babyM = lower.match(/^baby\s+(.+)$/);
  if (babyM && MONSTER_KO[babyM[1]]) return `어린 ${MONSTER_KO[babyM[1]]}`;
  // Handle "X corpse" -> "X 시체"
  const corpseM = lower.match(/^(.+?)\s+corpse$/);
  if (corpseM) {
    const mon = MONSTER_KO[corpseM[1]] || MONSTER_KO[singularizeSimple(corpseM[1])] || corpseM[1];
    return `${mon} 시체`;
  }
  return core;
}

export function translateTerrainNameKo(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return trimmed;
  const lower = trimmed.toLowerCase();
  if (TERRAIN_KO[lower]) return TERRAIN_KO[lower];
  // Handle raw atlas wall/tile fgName fallbacks if ever passed directly
  if (/^mines?\s+wall\b/.test(lower)) return "광산 벽";
  if (/^sokoban\s+wall\b/.test(lower)) return "소코반 벽";
  if (/^gehennom\s+wall\b/.test(lower)) return "게헤놈 벽";
  if (/^(?:fortress|castle)\s+wall\b/.test(lower)) return "요새 벽";
  if (/^(?:main\s+)?wall\s+(?:vertical|horizontal|tlcorn|trcorn|blcorn|brcorn|cross|tu|td|tl|tr|solid)\b/.test(lower)) {
    return "석벽";
  }
  // Handle composite location labels like "Engraving in a Room", "Fountain in a Corridor"
  const inPlaceM = trimmed.match(/^(.+?)\s+in\s+(?:a|an|the)\s+(room|corridor|hallway|passage|shop|temple|vault|cavern|mine|alcove)$/i);
  if (inPlaceM) {
    const baseKo = translateTerrainNameKo(inPlaceM[1]);
    const placeMap: Record<string, string> = {
      room: "방 안",
      corridor: "복도",
      hallway: "복도",
      passage: "통로",
      shop: "상점",
      temple: "신전",
      vault: "금고",
      cavern: "동굴",
      mine: "광산",
      alcove: "벽감",
    };
    const placeKo = placeMap[inPlaceM[2].toLowerCase()] || inPlaceM[2];
    if (/[\uAC00-\uD7A3]/.test(baseKo)) {
      return `${baseKo} (${placeKo})`;
    }
  }
  // Strip trailing annotations like "Fountain (dry)" or "Closed Door"
  const m = trimmed.match(/^(.+?)\s*\((.+)\)$/);
  if (m) {
    const base = TERRAIN_KO[m[1].trim().toLowerCase()];
    if (base) return `${base} (${m[2].trim()})`;
  }
  return trimmed;
}

function translateStatusParenKo(inner: string): string {
  const parts = inner.split(/,\s*/).map((p) => {
    const low = p.trim().toLowerCase();
    if (low === "weapon in hand" || low === "weapon in right hand") return "장착 중";
    if (low === "weapon in left hand") return "왼손 장착";
    if (low === "alternate weapon; not wielded") return "보조 무기";
    if (low === "being worn") return "착용 중";
    if (low === "in quiver" || low === "at the ready") return "화살통";
    if (low === "on left hand") return "왼손 착용";
    if (low === "on right hand") return "오른손 착용";
    if (low === "lit") return "점화됨";
    if (low === "empty") return "비어 있음";
    if (low === "tethered") return "묶임";
    if (low === "unpaid") return "미결제";
    const priceM = low.match(/^unpaid,\s*(\d+)\s*zorkmids?$/);
    if (priceM) return `미결제, ${priceM[1]} 조크미드`;
    const costM = low.match(/^(\d+)\s*zorkmids?$/);
    if (costM) return `${costM[1]} 조크미드`;
    const chgM = low.match(/^(\d+):(\d+)$/);
    if (chgM) return `충전 ${chgM[2]}`;
    const totalM = low.match(/^(\d+)\s+in\s+total$/);
    if (totalM) return `총 ${totalM[1]}개`;
    return p.trim();
  });
  return parts.join(", ");
}

function translatePriceTagKo(rawTag: string): string {
  return rawTag
    .replace(/\bbuy\b/gi, "구매")
    .replace(/\bsell\b/gi, "판매");
}

function translateArtifactBracketKo(inner: string): string {
  let s = inner.trim();
  s = s.replace(/^lawful\s+/i, "질서 ");
  s = s.replace(/^neutral\s+/i, "중립 ");
  s = s.replace(/^chaotic\s+/i, "혼돈 ");
  const m = s.match(/^(질서 |중립 |혼돈 )(.+)$/);
  if (m) return `${m[1]}${translateItemNameKo(m[2])}`;
  return translateItemNameKo(s);
}

export function translateAppearanceKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const low = s.toLowerCase();
  if (APPEARANCE_ADJ_KO[low]) return APPEARANCE_ADJ_KO[low];
  if (ITEM_BASE_KO[low]) return ITEM_BASE_KO[low];
  // Handle "Puce" or "Dark Blue" or "ALL CAPS SCROLL"
  if (/^[A-Z0-9' -]{3,}$/.test(s) && /[A-Z]/.test(s)) return s;
  return translateItemNameKo(s);
}

/**
 * Translate a NetHack item description into natural Korean while keeping
 * counts, enchantments (+2), charge counts, and custom `named` labels clear.
 */
export function translateItemNameKo(raw: string): string {
  let s = (raw || "").trim();
  if (!s) return s;

  // Strip optional leading slot prefix "a - "
  let slotPrefix = "";
  const slotM = s.match(/^([a-zA-Z])\s+-\s+(.*)$/);
  if (slotM) {
    slotPrefix = `${slotM[1]} - `;
    s = slotM[2].trim();
  }

  // Extract trailing shop price-ID braces e.g. "{buy 133}" or "{buy 267 sell 100}"
  const suffixes: string[] = [];
  const priceBraceM = s.match(/\s*\{([^}]+)\}\s*$/);
  if (priceBraceM) {
    suffixes.unshift(translatePriceTagKo(priceBraceM[1].trim()));
    s = s.slice(0, priceBraceM.index).trim();
  }

  // Extract trailing artifact bracket e.g. "Excalibur [Lawful Long Sword]"
  const artiBracketM = s.match(/\s*\[([^\]]+)\]\s*$/);
  if (artiBracketM) {
    suffixes.unshift(translateArtifactBracketKo(artiBracketM[1]));
    s = s.slice(0, artiBracketM.index).trim();
  }

  // Extract trailing "containing N items" (e.g. "Bag of Holding Containing 11 Items")
  const containM = s.match(/\s+containing\s+(\d+)\s+items?$/i);
  if (containM) {
    suffixes.unshift(`${containM[1]}개 보관 중`);
    s = s.slice(0, containM.index).trim();
  }

  // Extract trailing status parentheses e.g. "(weapon in hand)", "(0:4)", "(Emerald)", "(0 of 7 candles attached)"
  while (true) {
    const pm = s.match(/\s*\(([^()]+)\)\s*$/);
    if (!pm) break;
    const inner = pm[1].trim();
    const beforeParen = s.slice(0, pm.index).trim();
    const baseTailM = beforeParen.match(/\b(scrolls?|potions?|wands?|rings?|amulets?|spellbooks?)$/i);
    if (baseTailM) {
      const clsLow = baseTailM[1].toLowerCase().replace(/s$/, "");
      const probe = `${clsLow} of ${inner.toLowerCase()}`;
      const probeAlt = `${clsLow} ${inner.toLowerCase()}`;
      const matchedItem = ITEM_BASE_KO[probe] || ITEM_BASE_KO[probeAlt];
      if (matchedItem) {
        const shortLabel = matchedItem
          .replace(/\s*(두루마리|물약|마법봉|반지|아뮬렛|마법서)$/, "")
          .replace(/의$/, "")
          .trim();
        suffixes.unshift(shortLabel || matchedItem);
        s = beforeParen;
        continue;
      }
    }
    const candleM = inner.match(/^(\d+)\s+of\s+(\d+)\s+candles?\s+attached$/i);
    if (candleM) {
      suffixes.unshift(`양초 ${candleM[1]}/${candleM[2]}개 장착`);
    } else if (APPEARANCE_ADJ_KO[inner.toLowerCase()]) {
      suffixes.unshift(APPEARANCE_ADJ_KO[inner.toLowerCase()]);
    } else if (ITEM_BASE_KO[inner.toLowerCase()]) {
      suffixes.unshift(ITEM_BASE_KO[inner.toLowerCase()]);
    } else {
      suffixes.unshift(translateStatusParenKo(inner));
    }
    s = s.slice(0, pm.index).trim();
  }

  // Extract `named Foo` or `called Foo`
  let calledSuffix = "";
  const calledM = s.match(/\s+(named|called)\s+(.+)$/i);
  if (calledM) {
    const tag = calledM[1].toLowerCase() === "named" ? "명명" : "별칭";
    let label = calledM[2].trim();
    // Clean any embedded price-ID brace or appearance paren inside called label
    let extraTail = "";
    const cbPrice = label.match(/\s*\{([^}]+)\}\s*$/);
    if (cbPrice) {
      extraTail = ` · ${translatePriceTagKo(cbPrice[1].trim())}`;
      label = label.slice(0, cbPrice.index).trim();
    }
    const cbParen = label.match(/\s*\(([^()]+)\)\s*$/);
    if (cbParen) {
      const pKo = translateAppearanceKo(cbParen[1].trim());
      extraTail = ` · ${pKo}${extraTail}`;
      label = label.slice(0, cbParen.index).trim();
    }
    const knownCalled =
      ITEM_BASE_KO[label.toLowerCase()] ||
      ITEM_BASE_KO[`potion of ${label.toLowerCase()}`] ||
      ITEM_BASE_KO[`scroll of ${label.toLowerCase()}`] ||
      ITEM_BASE_KO[`wand of ${label.toLowerCase()}`] ||
      ITEM_BASE_KO[`ring of ${label.toLowerCase()}`];
    calledSuffix = ` [${tag}: ${knownCalled || label}]${extraTail}`;
    s = s.slice(0, calledM.index).trim();
  }

  // Handle standalone "0 of 7 Candles Attached" / "N Candles Attached"
  const standaloneCandleM = s.match(/^(\d+)\s+of\s+(\d+)\s+candles?\s+attached$/i);
  if (standaloneCandleM) {
    return `양초 ${standaloneCandleM[1]}/${standaloneCandleM[2]}개 장착`;
  }

  // Extract leading count / ordinal / article (supports "5 arrows", "5× Elven Arrows", "1st dagger", "2nd dagger")
  let countStr = "";
  let ordinalPrefix = "";
  const numM = s.match(/^(\d+)(?:×|\s*x)?\s+(.+)$/i);
  if (numM) {
    countStr = `${numM[1]}개 `;
    s = numM[2].trim();
  } else {
    s = s.replace(/^(?:a|an|the|your|this|these|that|those)\s+/i, "").trim();
    const ordM = s.match(/^(\d+)(?:st|nd|rd|th)\s+(.+)$/i);
    if (ordM) {
      ordinalPrefix = `${ordM[1]}번째 `;
      s = ordM[2].trim();
    }
  }

  // Handle possessive monster equipment / body parts (e.g. "guardian Angel of Tyr's silver mace", "purple worm's tongue")
  const possItemM = s.match(/^(.+?)'s\s+(.+)$/i);
  if (possItemM) {
    const ownerKo = translateMonsterNameKo(possItemM[1]);
    if (/[\uAC00-\uD7A3]/.test(ownerKo)) {
      const partRaw = possItemM[2].trim();
      const itemPartKo = translateItemNameKo(partRaw);
      const bodyPartKo = /[\uAC00-\uD7A3]/.test(itemPartKo)
        ? itemPartKo
        : translateBodyPartKo(partRaw);
      const tail = suffixes.length > 0 ? ` · ${suffixes.join(" · ")}` : "";
      return `${slotPrefix}${ownerKo}의 ${bodyPartKo}${calledSuffix}${tail}`;
    }
  }

  // Extract leading modifiers (BUC, rustproof, greased, erosion degrees, enchantment, "pair of")
  const mods: string[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    const modChecks: Array<[RegExp, string]> = [
      [/^blessed\s+/i, "축복받은"],
      [/^uncursed\s+/i, "일반"],
      [/^cursed\s+/i, "저주받은"],
      [/^rustproof\s+/i, "녹방지"],
      [/^fireproof\s+/i, "방화"],
      [/^fixed\s+/i, "보호된"],
      [/^greased\s+/i, "기름칠된"],
      [/^poisoned\s+/i, "독이 발린"],
      [/^diluted\s+/i, "희석된"],
      [/^partly used\s+/i, "일부 사용한"],
      [/^partly eaten\s+/i, "먹다 남은"],
      [/^partially eaten\s+/i, "먹다 남은"],
      [/^empty\s+/i, "빈"],
      [/^broken\s+/i, "부서진"],
      [/^unlocked\s+/i, "열린"],
      [/^locked\s+/i, "잠긴"],
      [/^lit\s+/i, "불붙은"],
      [/^thoroughly rusty\s+/i, "완전히 녹슨"],
      [/^very rusty\s+/i, "심하게 녹슨"],
      [/^rusty\s+/i, "녹슨"],
      [/^thoroughly burnt\s+/i, "완전히 그을린"],
      [/^very burnt\s+/i, "심하게 그을린"],
      [/^burnt\s+/i, "그을린"],
      [/^thoroughly corroded\s+/i, "완전히 부식된"],
      [/^very corroded\s+/i, "심하게 부식된"],
      [/^corroded\s+/i, "부식된"],
      [/^thoroughly rotted\s+/i, "완전히 낡은"],
      [/^very rotted\s+/i, "심하게 낡은"],
      [/^rotted\s+/i, "낡은"],
      [/^rotten\s+/i, "썩은"],
      [/^tattered\s+/i, "해진"],
    ];
    for (const [re, ko] of modChecks) {
      if (re.test(s)) {
        mods.push(ko);
        s = s.replace(re, "").trim();
        changed = true;
        break;
      }
    }
    const enchM = s.match(/^([+-]\d+)\s+/);
    if (enchM) {
      mods.push(enchM[1]);
      s = s.slice(enchM[0].length).trim();
      changed = true;
    }
    if (/^pair of\s+/i.test(s)) {
      s = s.replace(/^pair of\s+/i, "").trim();
      changed = true;
    }
  }

  // Normalize UI-formatted "Scroll · Scare Monster" / "Potion · Full Healing" / "Wand · Wishing" back to "X of Y" for lookup
  const dotFmtM = s.match(/^(Scroll|Potion|Wand|Ring|Amulet|Spellbook)\s*·\s*(.+)$/i);
  if (dotFmtM) {
    s = `${dotFmtM[1]} of ${dotFmtM[2]}`;
  }

  // Translate core noun
  let coreKo = s;
  const low = s.toLowerCase();
  const baseHit = lookupWithPlural(ITEM_BASE_KO, low);

  if (baseHit) {
    coreKo = baseHit;
  } else if (/^(.+?)\s+corpses?$/i.test(low)) {
    const m = low.match(/^(.+?)\s+corpses?$/i)!;
    coreKo = `${translateMonsterNameKo(m[1])} 시체`;
  } else if (/^statues?\s+of\s+(?:a|an|the)\s+(.+)$/i.test(low)) {
    const m = low.match(/^statues?\s+of\s+(?:a|an|the)\s+(.+)$/i)!;
    coreKo = `${translateMonsterNameKo(m[1])} 석상`;
  } else if (/^scrolls?\s+labeled\s+(.+)$/i.test(s)) {
    const m = s.match(/^scrolls?\s+labeled\s+(.+)$/i)!;
    coreKo = `${m[1]} 두루마리`;
  } else if (/^potions?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^potions?\s+of\s+(.+)$/i)!;
    coreKo = ITEM_BASE_KO[`potion of ${m[1]}`] || `${m[1]} 물약`;
  } else if (/^scrolls?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^scrolls?\s+of\s+(.+)$/i)!;
    coreKo = ITEM_BASE_KO[`scroll of ${m[1]}`] || `${m[1]} 두루마리`;
  } else if (/^wands?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^wands?\s+of\s+(.+)$/i)!;
    coreKo = ITEM_BASE_KO[`wand of ${m[1]}`] || `${m[1]} 마법봉`;
  } else if (/^rings?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^rings?\s+of\s+(.+)$/i)!;
    coreKo = ITEM_BASE_KO[`ring of ${m[1]}`] || `${m[1]} 반지`;
  } else if (/^amulets?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^amulets?\s+of\s+(.+)$/i)!;
    coreKo = ITEM_BASE_KO[`amulet of ${m[1]}`] || `${m[1]} 아뮬렛`;
  } else if (/^spellbooks?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^spellbooks?\s+of\s+(.+)$/i)!;
    coreKo = ITEM_BASE_KO[`spellbook of ${m[1]}`] || `${m[1]} 마법서`;
  } else if (/^tins?\s+of\s+(.+?)\s+meat$/i.test(low)) {
    const m = low.match(/^tins?\s+of\s+(.+?)\s+meat$/i)!;
    coreKo = `${translateMonsterNameKo(m[1])} 통조림`;
  } else {
    // Unidentified appearance like "smoky potion", "sky blue potion", "hexagonal wand", "copper ring"
    const appM = low.match(/^(.+?)\s+(potions?|scrolls?|wands?|rings?|amulets?|spellbooks?|gems?|stones?|boots|gloves|cloak|helm|shield|lamp|lantern|key|flute|horn|harp|drum|whistle)$/);
    if (appM) {
      const adj = APPEARANCE_ADJ_KO[appM[1]];
      const noun = GENERIC_NOUN_KO[appM[2]];
      if (adj && noun) {
        coreKo = `${adj} ${noun}`;
      }
    }
  }

  const head = [ordinalPrefix.trim(), ...mods, coreKo].filter(Boolean).join(" ");
  const body = countStr ? `${head} ${countStr.trim()}` : head;
  const tail = suffixes.length > 0 ? ` · ${suffixes.join(" · ")}` : "";
  return `${slotPrefix}${body}${calledSuffix}${tail}`;
}

export function translateLevelDescKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const dlvlM = s.match(/^Dlvl:(\d+)$/i);
  if (dlvlM) return `지하 ${dlvlM[1]}층`;
  const tutM = s.match(/^Tutorial:(\d+)$/i);
  if (tutM) return `튜토리얼 ${tutM[1]}구역`;
  const homeM = s.match(/^Home\s+(\d+)$/i);
  if (homeM) return `퀘스트 본부 ${homeM[1]}층`;
  const map: Record<string, string> = {
    "minetown": "광산 마을",
    "mine's end": "광산 최하층",
    "oracle": "신탁의 방",
    "sokoban": "소코반",
    "medusa": "메두사의 섬",
    "castle": "성채",
    "valley of the dead": "망자의 계곡",
    "orcus-town": "오르쿠스 마을",
    "vlad's tower": "블라드의 탑",
    "wizard's tower": "마법사의 탑",
    "moloch's sanctum": "몰로크의 성소",
    "plane of earth": "대지의 차원",
    "plane of air": "바람의 차원",
    "plane of fire": "불의 차원",
    "plane of water": "물의 차원",
    "earth": "대지의 차원",
    "air": "바람의 차원",
    "fire": "불의 차원",
    "water": "물의 차원",
    "astral plane": "아스트랄 차원",
    "endgame": "아스트랄 차원",
    "home 1": "퀘스트 본부 1층",
    "home 2": "퀘스트 본부 2층",
    "home 3": "퀘스트 본부 3층",
  };
  const low = s.toLowerCase();
  if (map[low]) return map[low];
  if (/^fort ludios$/i.test(s)) return "루디오스 요새";
  return s;
}

export function translateEnginePromptKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const clean = s
    .replace(/\s*\[[^\]]+\]\s*(?:\([^)]+\))?\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

  const exact: Record<string, string> = {
    "what do you want to eat?": "무엇을 드시겠습니까?",
    "what do you want to drink?": "무엇을 마시겠습니까?",
    "what do you want to read?": "무엇을 읽으시겠습니까?",
    "what do you want to zap?": "어떤 마법봉을 사용하시겠습니까?",
    "what do you want to wield?": "무엇을 무기로 장착하시겠습니까?",
    "what do you want to wear?": "무엇을 착용하시겠습니까?",
    "what do you want to take off?": "무엇을 벗으시겠습니까?",
    "what do you want to put on?": "어떤 장신구를 착용하시겠습니까?",
    "what do you want to remove?": "어떤 장신구를 해제하시겠습니까?",
    "what do you want to drop?": "무엇을 버리시겠습니까?",
    "what would you like to drop?": "무엇을 버리시겠습니까?",
    "what do you want to tip?": "어떤 상자·가방을 비우시겠습니까?",
    "what do you want to pick up?": "무엇을 주우시겠습니까?",
    "what do you want to use or apply?": "무엇을 사용하시겠습니까?",
    "what do you want to throw?": "무엇을 던지시겠습니까?",
    "what do you want to ready?": "무엇을 화살통에 준비하시겠습니까?",
    "what do you want to dip?": "무엇을 담그시겠습니까?",
    "what do you want to rub?": "무엇을 문지르시겠습니까?",
    "what do you want to invoke?": "어떤 유물을 발동하시겠습니까?",
    "what do you want to sacrifice?": "무엇을 제물로 바치시겠습니까?",
    "what do you want to write with?": "무엇으로 바닥에 새기시겠습니까?",
    "what do you want to write in the dust here?": "바닥 먼지에 무엇을 적으시겠습니까?",
    "what do you want to engrave here?": "바닥에 무엇을 새기시겠습니까?",
    "do you want to add to the current engraving?": "기존 글씨에 덧붙이시겠습니까?",
    "in what direction?": "어느 방향으로 향할까요?",
    "in what direction do you want to dig?": "어느 방향으로 파시겠습니까?",
    "choose a direction": "방향을 선택하세요",
    "tap a direction or any target tile": "방향이나 목표 타일을 선택하세요",
    "confirm": "확인",
    "enter value": "값을 입력하세요",
    "adjust inventory letter to what?": "아이템 슬롯을 어떤 문자로 변경할까요?",
    "dungeon chronicle": "던전 연대기",
    "vanquished creatures": "처치한 몬스터",
    "known spells": "배운 주문",
    "cast which spell?": "어떤 주문을 시전하시겠습니까?",
    "pick a skill to advance:": "강화할 숙련도를 선택하세요:",
    "loot which containers?": "어떤 상자·가방을 여시겠습니까?",
    "tip which container?": "어떤 상자·가방을 비우시겠습니까?",
    "inventory letters used:": "사용 중인 아이템 슬롯 문자:",
    "what type of objects do you want to drop?": "어떤 종류의 아이템을 버리시겠습니까?",
    "what type of objects do you want to put in?": "어떤 종류의 아이템을 넣으시겠습니까?",
    "what type of objects do you want to take out?": "어떤 종류의 아이템을 꺼내시겠습니까?",
    "select one item:": "아이템을 하나 선택하세요:",
    "open a portal to which dungeon?": "어느 던전으로 포털을 여시겠습니까?",
    "aim for what?": "무엇을 겨냥하시겠습니까?",
    "reroll this character?": "이 캐릭터를 다시 생성하시겠습니까?",
    "game history": "모험 기록",
    "for what do you wish?": "무엇을 소원하시겠습니까?",
    "drink from the fountain?": "분수의 물을 마시시겠습니까?",
    "really save?": "정말 저장하고 종료할까요?",
    "really quit?": "정말 모험을 포기할까요?",
    "do you want a tutorial?": "튜토리얼을 진행하시겠습니까?",
    "do you want your possessions identified?": "소지품 전체를 감정해 보시겠습니까?",
    "do you want to see your attributes?": "능력치와 특성을 확인하시겠습니까?",
    "do you want to see what creatures you vanquished?": "처치한 몬스터 기록을 확인하시겠습니까?",
    "do you want to see your conducts?": "수행 기록을 확인하시겠습니까?",
    "do you want to see the dungeon overview?": "던전 탐험 개요를 확인하시겠습니까?",
    "check it for traps?": "함정이 있는지 확인하시겠습니까?",
    "force its lock?": "자물쇠를 강제로 부수시겠습니까?",
    "unlock it?": "자물쇠를 여시겠습니까?",
    "lock it?": "자물쇠를 잠그시겠습니까?",
    "open it?": "여시겠습니까?",
    "close it?": "닫으시겠습니까?",
    "what do you want to take out?": "무엇을 꺼내시겠습니까?",
    "what do you want to put in?": "무엇을 넣으시겠습니까?",
    "take something out?": "물건을 꺼내시겠습니까?",
    "put something in?": "물건을 넣으시겠습니까?",
    "what do you want to cast?": "어떤 주문을 시전하시겠습니까?",
    "what do you want to name?": "무엇에 이름을 붙이시겠습니까?",
    "what do you want to call?": "어떤 아이템에 별칭을 붙이시겠습니까?",
    "what do you want to look for?": "무엇을 탐색하시겠습니까?",
    "are you sure you want to pray?": "정말 기도하시겠습니까?",
    "you feel hungry. continue?": "배가 고픕니다. 계속하시겠습니까?",
    "beware, there will be no return! still climb?": "주의하세요, 던전을 떠나면 다시 돌아올 수 없습니다! 그래도 올라가시겠습니까?",
    "switch from the tutorial back to regular play?": "튜토리얼을 마치고 일반 모험으로 전환하시겠습니까?",
    "are you sure you want to enter?": "정말 입장하시겠습니까?",
    "check this door for a trap?": "이 문에 함정이 있는지 확인하시겠습니까?",
    "disarm it?": "함정을 해제하시겠습니까?",
    "do you want to try to disarm it?": "함정 해제를 시도하시겠습니까?",
    "continue eating?": "계속 드시겠습니까?",
    "eat it?": "드시겠습니까?",
    "drink from the sink?": "세면대의 물을 마시시겠습니까?",
    "drink the water around you?": "주변의 물을 마시시겠습니까?",
    "improvise?": "즉흥 연주를 하시겠습니까?",
    "play the passtune?": "암호 선율을 연주하시겠습니까?",
    "jump in?": "뛰어드시겠습니까?",
    "kick it?": "발로 차시겠습니까?",
    "kick your steed?": "탈것을 발로 차시겠습니까?",
    "refresh your memory anyway?": "그래도 주문 기억을 되살리시겠습니까?",
    "this spellbook is difficult to comprehend. continue?": "이 마법서는 이해하기 어렵습니다. 계속 읽으시겠습니까?",
    "this spellbook is very difficult to comprehend. continue?": "이 마법서는 이해하기 매우 어렵습니다. 계속 읽으시겠습니까?",
    "there is a level teleporter here. trigger it?": "이곳에 층 이동 함정이 있습니다. 작동시키시겠습니까?",
    "itemized billing?": "상세 영수증을 확인하시겠습니까?",
    "do you want an account of creatures vanquished?": "처치한 몬스터 목록을 확인하시겠습니까?",
    "do you want a list of species genocided?": "멸종시킨 몬스터 종 목록을 보시겠습니까?",
    "do you want a list of species genocided and extinct?": "멸종 및 절멸한 몬스터 종 목록을 보시겠습니까?",
    "do you want to see your conduct and achievements?": "수행 기록과 업적을 확인하시겠습니까?",
    "what would you like to identify first?": "먼저 어떤 아이템을 감정하시겠습니까?",
    "what would you like to identify next?": "다음으로 어떤 아이템을 감정하시겠습니까?",
    "create what kind of monster?": "어떤 몬스터를 생성하시겠습니까?",
    "split off how many?": "몇 개를 나누시겠습니까?",
    "what command?": "어떤 명령을 실행하시겠습니까?",
    "extended command": "확장 명령 입력",
    "choose which spell to cast": "시전할 주문을 선택하세요",
    "currently known spells": "현재 알고 있는 주문 목록",
    "options": "게임 옵션",
    "pick up what?": "무엇을 주우시겠습니까?",
    "do you want to see your conduct?": "수행 기록을 확인하시겠습니까?",
    "what do you want to do?": "무엇을 하시겠습니까?",
    "pick a gender or sex": "성별을 선택하세요",
    "view which?": "어느 항목을 보시겠습니까?",
    "what do you want to fire?": "무엇을 발사하시겠습니까?",
    "view discoveries for which sort of objects?": "어떤 종류의 발견 기록을 보시겠습니까?",
    "really quit without saving?": "저장하지 않고 정말 종료하시겠습니까?",
    "you have that readied. wield it instead?": "화살통에 준비된 물건입니다. 대신 무기로 장착하시겠습니까?",
    "what do you want to look at:": "무엇을 살펴보시겠습니까?",
    "what type of object do you want an inventory of?": "어떤 종류의 소지품을 보시겠습니까?",
    "what do you want to call this dungeon level?": "이 층에 어떤 메모를 남기시겠습니까?",
    "talk to whom? (in what direction)": "누구와 대화하시겠습니까? (방향 선택)",
    "do you want to enter explore mode?": "탐험 모드로 전환하시겠습니까?",
    "what do you want to adjust?": "어떤 아이템의 슬롯을 변경하시겠습니까?",
    "set what options?": "어떤 옵션을 설정하시겠습니까?",
    "status hilites:": "상태 강조 설정",
    "select symbol set:": "기호 세트 선택",
    "select number_pad mode:": "숫자 패드 모드 선택",
    "what do you want to rub on the stone?": "돌에 무엇을 문지르시겠습니까?",
    "what do you want to write on?": "어디에 글씨를 쓰시겠습니까?",
    "view known spells list sorted": "알고 있는 주문 정렬 기준 선택",
    "set fruit to what?": "좋아하는 과일 이름을 입력하세요",
    "current skills:": "현재 숙련도 목록",
    "what do you look for?": "무엇을 찾으시겠습니까?",
    "hide [h] or spin a web [s]?": "숨기 또는 거미줄 치기를 선택하세요.",
    "which ring-finger, right or left?": "어느 손에 반지를 끼시겠습니까?",
    "which finger, right or left?": "어느 손에 반지를 끼시겠습니까?",
    "go to nowhere. are you sure?": "아무것도 없는 곳으로 이동합니다. 계속하시겠습니까?",
    "things that are here": "현재 바닥에 있는 물건",
    "things that are here:": "현재 바닥에 있는 물건",
    "snap!": "찰싹!",
    '"scritch, scritch"': '"쓱쓱, 쓱쓱"',
    "your brain is on fire.": "머리가 불타오르는 듯한 고통이 밀려옵니다.",
    "oh wow! everything looks so cosmic!": "와! 온 세상이 우주처럼 환상적으로 보입니다!",
    "you feel vaguely nervous.": "막연한 불안감이 듭니다.",
    "you feel very greedy.": "강렬한 탐욕이 치밀어 오릅니다.",
    "you made the top ten list!": "명예의 전당 상위 10위에 올랐습니다!",
    "you hear the quarterback calling the play.": "어디선가 쿼터백이 작전을 외치는 환청이 들립니다.",
    "everything looks so boring now.": "이제 모든 것이 무척 평범해 보입니다.",
    "as you pronounce the formula on it, the scroll disappears.": "주문을 외우자 두루마리가 사라졌습니다.",
    "the door splinters!": "문이 산산조각 났습니다!",
    "that's enough tries!": "시도 횟수가 충분합니다!",
    "you don't have anything to write on.": "글씨를 적을 만한 것이 없습니다.",
    "but it reflects from your shield!": "하지만 방패에서 튕겨 나갔습니다!",
    "but it reflects from your amulet!": "하지만 아뮬렛에서 튕겨 나갔습니다!",
    "but it reflects from your armor!": "하지만 갑옷에서 튕겨 나갔습니다!",
    "but it reflects from your cloak!": "하지만 망토에서 튕겨 나갔습니다!",
    "but it reflects from your scales!": "하지만 비늘에서 튕겨 나갔습니다!",
    "the flagon crashes on your head and breaks into shards.": "물약 병이 머리 위에서 산산조각 났습니다.",
    "your bolt reveals a secret door.": "광선이 숨겨진 비밀 문을 드러냈습니다.",
    '"i first mistook thee for a statue, when i regarded thy head of stone."':
      '"네 돌처럼 굳은 머리를 보고 처음엔 석상인 줄 알았노라."',
    "tip: farlooking or selecting a map location": "팁: 지도 둘러보기 및 위치 선택",
    "die?": "사망하시겠습니까?",
    "where do you want to be teleported?": "어디로 순간이동하시겠습니까?",
  };

  const low = clean.toLowerCase();
  if (exact[low]) return exact[low];
  if (PACK_PROMPT_EXACT_KO[low]) return PACK_PROMPT_EXACT_KO[low];

  let m: RegExpMatchArray | null;
  if ((m = clean.match(/^Really attack (?:the |a |an )?(.+)\?$/i))) {
    return `정말로 ${withJosa(translateMonsterNameKo(m[1]), "을/를")} 공격하시겠습니까?`;
  }
  if ((m = clean.match(/^Really wield (?:the |a |an )?(.+)\?$/i))) {
    return `정말로 ${withJosa(translateItemNameKo(m[1]), "을/를")} 무기로 장착하시겠습니까?`;
  }
  if ((m = clean.match(/^Unlock it with (?:the |a |an |your )?(.+)\?$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "으로/로")} 잠금을 해제하시겠습니까?`;
  }
  if ((m = clean.match(/^Check (?:the |a |an |your )?(.+) for a trap\?$/i))) {
    return `${translateItemNameKo(m[1])}에 함정이 있는지 확인하시겠습니까?`;
  }
  if ((m = clean.match(/^There is (.+?) here\.\s+Check it for traps\?$/i))) {
    return `이곳에 ${withJosa(translateItemNameKo(m[1]), "이/가")} 있습니다. 함정이 있는지 확인하시겠습니까?`;
  }
  if ((m = clean.match(/^Disarm this (.+?)\?$/i))) {
    return `이 ${translateItemNameKo(m[1])}의 함정을 해제하시겠습니까?`;
  }
  if (/^What do you want to untrap with\?$/i.test(clean)) {
    return "무엇으로 함정을 해제하시겠습니까?";
  }
  if ((m = clean.match(/^There (?:is|are) (.+?) here;\s*eat (?:it|one)\?$/i))) {
    const noun = translateItemNameKo(m[1]);
    return `바닥에 ${withJosa(noun, "이/가")} 있습니다. 하나 드시겠습니까?`;
  }
  if ((m = clean.match(/^There is (.+?) here;\s*(unlock|lock|pick)\s+(?:it|its lock)\?$/i))) {
    const act =
      m[2].toLowerCase() === "unlock"
        ? "잠금을 해제하시겠습니까?"
        : m[2].toLowerCase() === "lock"
        ? "잠그시겠습니까?"
        : "자물쇠를 따시겠습니까?";
    return `이곳에 ${withJosa(translateItemNameKo(m[1]), "이/가")} 있습니다. ${act}`;
  }
  if ((m = clean.match(/^There is (.+?) here,?\s*tip it\?$/i))) {
    return `이곳에 ${withJosa(translateItemNameKo(m[1]), "이/가")} 있습니다. 내용물을 쏟으시겠습니까?`;
  }
  if ((m = clean.match(/^Where to tip the contents of (?:the |a |an |your )?(.+?):?$/i))) {
    return `${translateItemNameKo(m[1])}의 내용물을 어디에 쏟으시겠습니까?`;
  }
  if ((m = clean.match(/^For (\d+) zorkmids?, buy (.+)\?$/i))) {
    return `${m[1]} 조크미드로 ${withJosa(translateItemNameKo(m[2]), "을/를")} 구매하시겠습니까?`;
  }
  if ((m = clean.match(/^Sell (.+) for (\d+) zorkmids?\?$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} ${m[2]} 조크미드에 판매하시겠습니까?`;
  }
  if ((m = clean.match(/^Pay (\d+) zorkmids?\?$/i))) {
    return `${m[1]} 조크미드를 결제하시겠습니까?`;
  }
  if ((m = clean.match(/^Call (?:a|an|the) (.+?):?$/i))) {
    return `${translateItemNameKo(m[1])} 별칭 입력`;
  }
  if ((m = clean.match(/^What do you want to call (?:this|these|a|an|the) (.+?)\?$/i))) {
    return `${translateItemNameKo(m[1])}에 어떤 별칭을 붙이시겠습니까?`;
  }
  if ((m = clean.match(/^Name (?:a|an|the) (.+?):?$/i))) {
    return `${translateItemNameKo(m[1])} 이름 입력`;
  }
  if ((m = clean.match(/^(?:Really\s+)?(?:Step|Float|Fly|Ride|Crawl|Slither|Swim)\s+(?:onto|into)\s+(?:that\s+|the\s+|a\s+|an\s+)?(.+?)\?$/i))) {
    return `정말로 ${translateTerrainNameKo(m[1])} 쪽으로 들어가시겠습니까?`;
  }
  if ((m = clean.match(/^You have (?:a little trouble|trouble|much trouble|extreme difficulty) lifting (.+?)\.\s+Continue\?$/i))) {
    return `짐이 무거워 ${withJosa(translateItemNameKo(m[1]), "을/를")} 들기 힘듭니다. 계속하시겠습니까?`;
  }
  if ((m = clean.match(/^Your alternate weapon is (.+?)\.\s+Ready (\d+|one|it|all)(?: of them)?\?$/i))) {
    const qty = /^\d+$/.test(m[2]) ? `${m[2]}개를` : m[2].toLowerCase() === "all" ? "모두" : "하나를";
    return `보조 무기는 ${translateItemNameKo(m[1])}입니다. ${qty} 화살통에 준비하시겠습니까?`;
  }
  if ((m = clean.match(/^You have (.+?) readied\.\s+Wield (?:one|it)\?$/i))) {
    return `화살통에 ${withJosa(translateItemNameKo(m[1]), "이/가")} 준비되어 있습니다. 무기로 드시겠습니까?`;
  }
  if ((m = clean.match(/^There is (.+) here; eat it\?$/i))) {
    return `바닥의 ${withJosa(translateItemNameKo(m[1]), "을/를")} 드시겠습니까?`;
  }
  if ((m = clean.match(/^Dip (.+) into (.+)\?$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} ${translateItemNameKo(m[2])}에 담그시겠습니까?`;
  }
  if ((m = clean.match(/^Take out what type of objects\?$/i))) {
    return "어떤 종류의 물건을 꺼내시겠습니까?";
  }
  if ((m = clean.match(/^Put in what type of objects\?$/i))) {
    return "어떤 종류의 물건을 넣으시겠습니까?";
  }
  if ((m = clean.match(/^Do what with (?:your |the |a |an )?(.+)\?$/i))) {
    return `${translateItemNameKo(m[1])}에 무엇을 하시겠습니까?`;
  }
  if ((m = clean.match(/^(?:Your |The |A |An )?(.+?)\s+is empty\.\s+Do what with it\?$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 비어 있습니다. 무엇을 하시겠습니까?`;
  }
  if ((m = clean.match(/^Put what into (?:your |the |a |an )?(.+?)\?$/i))) {
    return `${translateItemNameKo(m[1])}에 무엇을 넣으시겠습니까?`;
  }
  if ((m = clean.match(/^Take what out of (?:your |the |a |an )?(.+?)\?$/i))) {
    return `${translateItemNameKo(m[1])}에서 무엇을 꺼내시겠습니까?`;
  }
  if ((m = clean.match(/^What do you want to stash in (?:your |the |a |an )?(.+?)\?$/i))) {
    return `${translateItemNameKo(m[1])}에 무엇을 보관하시겠습니까?`;
  }
  if ((m = clean.match(/^What do you want to name (?:this|these|the|a|an|your) (.+?)\?$/i))) {
    return `${translateItemNameKo(m[1])}에 어떤 이름을 붙이시겠습니까?`;
  }
  if ((m = clean.match(/^Are you really sure you want to break (?:your |the )?(.+?)\?$/i))) {
    return `정말로 ${withJosa(translateItemNameKo(m[1]), "을/를")} 부러뜨리시겠습니까?`;
  }
  if (/^Adjust letter to what\b/i.test(clean)) {
    return "변경할 슬롯 문자를 선택하세요.";
  }
  if (/^Shall I pick your .+ for you\?/i.test(clean)) {
    return "캐릭터 성별·성향을 자동으로 선택할까요?";
  }
  if ((m = clean.match(/^Contents of (?:the |a |an )?(.+?):?$/i))) {
    return `${translateItemNameKo(m[1])} 내용물`;
  }
  if ((m = clean.match(/^What do you want to do with (?:the |a |an )?(.+)\?$/i))) {
    return `${translateItemNameKo(m[1])}에 무엇을 하시겠습니까?`;
  }
  if ((m = clean.match(/^You open (?:the |a |an )?(.+)\.\s*Do what\?$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 열었습니다. 무엇을 하시겠습니까?`;
  }
  if ((m = clean.match(/^Which (.+) do you want to (.+)\?$/i))) {
    return `어떤 ${translateItemNameKo(m[1])} 항목을 선택하시겠습니까?`;
  }

  const packPromptPat = runKoPatternRules(clean, PACK_PROMPT_PATTERNS_KO, getKoSlotTranslators());
  if (packPromptPat) return packPromptPat;

  return clean;
}

/**
 * Translate high-frequency NetHack 5.0.1 turn-by-turn engine messages into
 * natural Korean while preserving exact fallback for rare Oracle/lore lines.
 */
export function translateEngineMessageKo(raw: string, _depth = 0): string {
  let s = (raw || "").trim().replace(/\s+/g, " ");
  if (!s) return s;

  // Preserve coalesced multi-hit bubble suffix ("Hit Balrog! ×2" -> translate base, re-attach " ×2")
  const multM = s.match(/^(.+?)\s+(×\d+)$/);
  if (multM && _depth === 0) {
    const base = translateEngineMessageKo(multM[1], 1);
    return base !== multM[1] ? `${base} ${multM[2]}` : s;
  }

  // Sleeping dream wrapper ("You dream that you hear ..." -> "꿈속에서 ...")
  const dreamM = s.match(/^You dream that (you .+)$/i);
  if (dreamM && _depth === 0) {
    const cap = dreamM[1].charAt(0).toUpperCase() + dreamM[1].slice(1);
    const inner = translateEngineMessageKo(cap, 1);
    if (inner !== cap) return `꿈속에서 ${inner}`;
  }

  const exact: Record<string, string> = {
    "restoring save file...": "저장 파일을 불러오는 중...",
    "some text has been burned into the floor here.": "바닥에 글씨가 불로 새겨져 있습니다.",
    "some text has been engraved into the floor here.": "바닥에 글씨가 새겨져 있습니다.",
    "some text has been melted into the floor here.": "바닥에 글씨가 녹아 새겨져 있습니다.",
    "something is written here in the dust.": "바닥 먼지에 무언가 적혀 있습니다.",
    "something is written here in the frost.": "서리 위에 무언가 적혀 있습니다.",
    "something is engraved here on the floor.": "바닥에 무언가 새겨져 있습니다.",
    "something is engraved here on the ground.": "땅바닥에 무언가 새겨져 있습니다.",
    "something is engraved here on the ice.": "얼음 위에 무언가 새겨져 있습니다.",
    "there's some graffiti on the floor here.": "바닥에 누군가 남긴 낙서가 있습니다.",
    "there's some graffiti on the ground here.": "땅바닥에 누군가 남긴 낙서가 있습니다.",
    "there's some graffiti on the ice here.": "얼음 위에 누군가 남긴 낙서가 있습니다.",
    "you see a message scrawled in blood here.": "이곳에 피로 휘갈겨 쓴 글씨가 보입니다.",
    "you write in the dust with your fingertip.": "손가락으로 바닥 먼지에 글씨를 새겼습니다.",
    "you have no free hand to write with!": "글씨를 쓸 자유로운 손이 없습니다!",
    "the door is already open.": "문은 이미 열려 있습니다.",
    "this door is already open.": "이 문은 이미 열려 있습니다.",
    "the door is already closed.": "문은 이미 닫혀 있습니다.",
    "this door is already closed.": "이 문은 이미 닫혀 있습니다.",
    "you hear a monster behind the boulder.": "바위 너머에서 몬스터의 기척이 들립니다.",
    "you avoid harm.": "해를 피했습니다.",
    "your knowledge of this spell is twisted.": "이 주문에 대한 기억이 뒤틀려 있습니다.",
    "it invokes nightmarish images in your mind...": "머릿속에 악몽 같은 환영이 떠오릅니다...",
    "you feel very greedy, and sense gold!": "강한 탐욕이 밀려오며 금화의 위치가 감지됩니다!",
    "you die from your illness.": "질병으로 숨졌습니다.",
    "you die from starvation.": "극심한 굶주림으로 숨졌습니다.",
    "you have recovered from your illness.": "질병에서 완전히 회복되었습니다.",
    "you find a hidden door.": "숨겨진 비밀 문을 발견했습니다.",
    "you find a hidden passage.": "숨겨진 비밀 통로를 발견했습니다.",
    "you fall through...": "아래로 떨어졌습니다...",
    "the opening under you closes up.": "발밑의 구멍이 닫혔습니다.",
    "you fall down the stairs.": "계단에서 굴러 떨어졌습니다.",
    "you fall down the ladder.": "사다리에서 떨어졌습니다.",
    "you fall over.": "균형을 잃고 넘어졌습니다.",
    "you feel weak!": "기력이 급격히 약해졌습니다!",
    "you feel tough!": "몸이 한층 단단해진 기분이 듭니다!",
    "you feel hungry.": "배가 고픕니다.",
    "you feel a bit steadier now.": "정신이 조금 더 맑아졌습니다.",
    "you resume your meal.": "식사를 다시 이어갑니다.",
    "you consume the last bite of your meal.": "식사의 마지막 한 입까지 다 먹었습니다.",
    "you break out in hives.": "온몸에 두드러기가 돋았습니다.",
    "you must have been leading a healthy life-style.": "건강한 생활 습관 덕분인 것 같습니다.",
    "you must have been exercising diligently.": "꾸준한 단련의 성과가 나타납니다.",
    "you haven't been exercising properly.": "단련이 부족했던 것 같습니다.",
    "you feel your magical energy drain away!": "마력이 빠져나가는 기분이 듭니다!",
    "you no longer have a second weapon readied.": "보조 무기 준비가 해제되었습니다.",
    "you are not wearing any armor.": "갑옷을 착용하고 있지 않습니다.",
    "your face is already clean.": "얼굴은 이미 깨끗합니다.",
    "no travel destination set.": "지정된 이동 목적지가 없습니다.",
    "showing known terrain, traps, and objects only...": "알려진 지형, 함정, 아이템만 표시합니다...",
    "thump!": "쿵!",
    "who was that maud person anyway?": "도대체 모드(Maud)라는 사람이 누구였지?",
    "huh, what? where am i?": "어, 뭐지? 여기가 어디야?",
    "move cursor to gold:": "금화 위치로 커서를 이동하세요:",
    "move cursor to the spot to hit:": "공격할 위치로 커서를 이동하세요:",
    "this doorway has no door.": "이 문틀에는 문이 없습니다.",
    "you see no door there.": "그곳에는 문이 없습니다.",
    "you hear a door open.": "어디선가 문 열리는 소리가 들립니다.",
    "you hear a door close.": "어디선가 문 닫히는 소리가 들립니다.",
    "your movements are slowed slightly because of your load.": "짐이 무거워 움직임이 약간 느려졌습니다.",
    "you are no longer burdened.": "이제 짐의 부담에서 벗어났습니다.",
    "you stumble over something.": "무언가에 발이 걸려 비틀거렸습니다.",
    "you fall into a pit!": "구덩이에 빠졌습니다!",
    "you climb out of the pit.": "구덩이에서 기어 나왔습니다.",
    "you are caught in a bear trap!": "곰 덫에 발이 잡혔습니다!",
    "you are caught in a bear trap.": "곰 덫에 발이 잡혀 있습니다.",
    "you are stuck to the web.": "거미줄에 붙잡혀 있습니다.",
    "you are stuck in the lava.": "용암에 빠져 갇혀 있습니다.",
    "you are still in a pit.": "아직 구덩이 안에 있습니다.",
    "you've fallen, and you can't get up.": "구덩이에 빠져 일어날 수 없습니다.",
    "you are chained to the buried ball.": "땅에 묻힌 쇠구슬에 묶여 있습니다.",
    "you finally wriggle free.": "마침내 몸을 비틀어 빠져나왔습니다!",
    "you finally wrench the ball free.": "마침내 쇠구슬을 뽑아내어 빠져나왔습니다!",
    "you disentangle yourself.": "거미줄을 풀어내고 빠져나왔습니다.",
    "sting cuts through the web!": "스팅이 거미줄을 단번에 베어 냈습니다!",
    "you crawl to the edge of the pit.": "구덩이 가장자리로 기어 올라왔습니다.",
    "you ride to the edge of the pit.": "탈것을 타고 구덩이 가장자리로 올라왔습니다.",
    "you climb from the pit.": "구덩이에서 올라왔습니다.",
    "you pull yourself to the edge of the lava.": "용암 가장자리로 기어 나왔습니다.",
    "you move within the chain's reach.": "쇠사슬이 닿는 범위 안에서 움직였습니다.",
    "you produce a high whistling sound.": "높은 휘파람 소리를 냈습니다.",
    "you produce a shrill whistling sound.": "날카로운 휘파람 소리를 냈습니다.",
    "you produce a strange whistling sound.": "기묘한 휘파람 소리를 냈습니다.",
    "you produce a normal whistling sound.": "평범한 휘파람 소리를 냈습니다.",
    "you produce a strange, high-pitched whistling sound.": "기묘하고 높은 휘파람 소리를 냈습니다.",
    "you produce a strange, sharp vibration.": "기묘하고 날카로운 진동이 느껴졌습니다.",
    "you produce a normal, sharp vibration.": "평범하고 날카로운 진동이 느껴졌습니다.",
    "you produce a high-pitched humming noise.": "높은 윙윙거리는 소리를 냈습니다.",
    "you produce a very high-pitched humming noise.": "아주 높은 윙윙거리는 소리를 냈습니다.",
    "you produce a high-frequency vibration.": "고주파 진동이 느껴졌습니다.",
    "you produce a very high-frequency vibration.": "아주 높은 고주파 진동이 느껴졌습니다.",
    "you are incapable of using the whistle.": "호루라기를 불 수 없습니다.",
    "you hear nothing special.": "별다른 소리는 들리지 않습니다.",
    "you notice a loose board below you.": "발밑에 헐거운 널빤지가 보입니다.",
    "you notice a crease in the linoleum.": "발밑 장판에 주름이 잡힌 것이 보입니다.",
    "a board beneath you vibrates.": "발밑의 널빤지가 진동했습니다.",
    "you repair the squeaky board.": "삐걱이는 널빤지를 수리했습니다.",
    "the squeaky board is muffled.": "삐걱이는 널빤지 소리가 잠잠해졌습니다.",
    "the book was coated with contact poison!": "마법서에 접촉 독이 발려 있었습니다!",
    "the spellbook crumbles to dust!": "마법서가 가루가 되어 부서졌습니다!",
    "these runes were just too much to comprehend.": "이 룬 문자는 이해하기에 너무 어렵습니다.",
    "you feel threatened.": "어딘가 불길한 위협이 느껴집니다.",
    "you feel a wrenching sensation.": "몸이 뒤틀리는 듯한 감각이 느껴집니다.",
    "being confused you have difficulties in controlling your actions.": "혼란스러워 몸을 제대로 가누기 어렵습니다.",
    "you accidentally tear the spellbook to pieces.": "실수로 마법서를 갈기갈기 찢어 버렸습니다.",
    "you find yourself reading the first line over and over again.": "첫 줄만 계속 반복해서 읽고 있습니다.",
    "you find yourself reading the next line over and over again.": "같은 줄만 계속 반복해서 읽고 있습니다.",
    "you turn the pages of the book of the dead...": "사자의 서 페이지를 넘깁니다...",
    "the gas cloud around you dissipates.": "주변의 가스 구름이 흩어졌습니다.",
    "the gas cloud enveloping you dissipates.": "당신을 감싸고 있던 가스 구름이 흩어졌습니다.",
    "the gas cloud has dissipated.": "가스 구름이 흩어졌습니다.",
    "the gas cloud blows away.": "가스 구름이 바람에 날려 흩어졌습니다.",
    "you take a walk on your web.": "자신의 거미줄 위를 걸었습니다.",
    "there is a spider web here.": "이곳에 거미줄이 쳐져 있습니다.",
    "you hear the roaring of a confused bear!": "혼란스러워하는 곰의 포효 소리가 들립니다!",
    "you hear the roaring of an angry bear!": "성난 곰의 포효 소리가 들립니다!",
    "(ignored unless some other choices are also picked)": "(다른 항목을 함께 선택하지 않으면 무시됩니다)",
    "(if no other choices are picked, 'a' is implied)": "(다른 항목을 선택하지 않으면 'a'가 자동 적용됩니다)",
    "(skill(s) flagged by \"*\" may be enhanced when you're more experienced.)": "(\"*\" 표시 숙련도는 경험치가 더 쌓이면 강화할 수 있습니다.)",
    "(skills flagged by \"*\" may be enhanced when you're more experienced.)": "(\"*\" 표시 숙련도는 경험치가 더 쌓이면 강화할 수 있습니다.)",
    "(skill(s) flagged by \"#\" cannot be enhanced any further.)": "(\"#\" 표시 숙련도는 더 이상 강화할 수 없습니다.)",
    "(skills flagged by \"#\" cannot be enhanced any further.)": "(\"#\" 표시 숙련도는 더 이상 강화할 수 없습니다.)",
    "no creatures have been vanquished.": "아직 처치한 몬스터가 없습니다.",
    "you free yourself from the bear trap.": "곰 덫에서 빠져나왔습니다.",
    "you are stuck in a web!": "거미줄에 걸렸습니다!",
    "you break free of the web.": "거미줄을 뚫고 빠져나왔습니다.",
    "as you read the scroll, it disappears.": "두루마리를 읽자 그대로 사라졌습니다.",
    "you are suddenly very masculine!": "갑자기 매우 남성적인 모습이 되었습니다!",
    "you are suddenly very feminine!": "갑자기 매우 여성적인 모습이 되었습니다!",
    "you don't feel like yourself.": "갑자기 자신이 낯설게 느껴집니다.",
    "you feel like a new man!": "완전히 새로운 남성이 된 기분입니다!",
    "you feel like a new woman!": "완전히 새로운 여성이 된 기분입니다!",
    "the scroll disintegrates.": "두루마리가 바스라져 사라졌습니다.",
    "this is an identify scroll.": "감정의 두루마리입니다.",
    "you identify this as an identify scroll.": "이 두루마리는 감정의 두루마리입니다.",
    "this is a charging scroll.": "충전의 두루마리입니다.",
    "this is a scroll of fire!": "화염의 두루마리입니다!",
    "you have found a scroll of genocide!": "멸종의 두루마리를 발견했습니다!",
    "you have found a scroll of stinking cloud!": "독구름의 두루마리를 발견했습니다!",
    "this scroll seems to be blank.": "이 두루마리는 빈 종이인 듯합니다.",
    "you don't remember there being any magic words on this scroll.": "이 두루마리에는 마법 글자가 없었던 것 같습니다.",
    "you feel like someone is helping you.": "누군가 당신을 돕고 있는 듯한 기분이 듭니다.",
    "you feel like you need some help.": "누군가의 도움이 필요한 듯한 기분이 듭니다.",
    "a map coalesces in your mind!": "머릿속에 이 층의 지도가 선명하게 떠올랐습니다!",
    "your mind is filled with crazy lines!": "머릿속이 뒤엉킨 선들로 가득 찼습니다!",
    "unfortunately, you can't grasp the details.": "안타깝게도 세부 지형이 제대로 그려지지 않습니다.",
    "you hear maniacal laughter close by.": "가까운 곳에서 광기 어린 웃음소리가 들립니다.",
    "you hear maniacal laughter in the distance.": "멀리서 광기 어린 웃음소리가 들립니다.",
    "you hear sad wailing close by.": "가까운 곳에서 슬픈 통곡 소리가 들립니다.",
    "you hear sad wailing in the distance.": "멀리서 슬픈 통곡 소리가 들립니다.",
    "your hands begin to glow red.": "양손이 붉은 빛을 발하기 시작합니다.",
    "your hands begin to glow purple.": "양손이 보라빛을 발하기 시작합니다.",
    "your hands glow a brilliant red.": "양손이 눈부신 붉은 빛으로 타오릅니다.",
    "your hands glow an even more brilliant red.": "양손의 붉은 빛이 더욱 눈부시게 강해집니다.",
    "the red glow of your hands intensifies.": "양손의 붉은 빛이 한층 짙어졌습니다.",
    "your hands tingle.": "양손이 찌릿하게 저려옵니다.",
    "your hands tingle even more.": "양손이 더욱 찌릿하게 저려옵니다.",
    "your hands twitch.": "양손이 움찔거립니다.",
    "your hands itch.": "양손이 가렵습니다.",
    "your skin glows then fades.": "피부가 잠시 빛났다가 사라졌습니다.",
    "your skin feels warm for a moment.": "피부가 잠시 따뜻해졌습니다.",
    "your skin itches.": "피부가 가렵습니다.",
    "your bones itch.": "뼈마디가 근질거립니다.",
    "your weapon feels warm for a moment.": "들고 있는 무기가 잠시 따뜻해졌습니다.",
    "you have a feeling of loss.": "알 수 없는 상실감이 듭니다.",
    "you feel charged up!": "몸에 마력이 가득 차오릅니다!",
    "you feel discharged.": "몸의 마력이 빠져나갔습니다.",
    "the scroll erupts in a tower of flame!": "두루마리가 거대한 화염 기둥으로 폭발했습니다!",
    "the ceiling rumbles above you!": "머리 위 천장이 요란하게 울립니다!",
    "the ceiling rumbles around you!": "주변 천장이 요란하게 울립니다!",
    "but nothing else happens.": "하지만 그 외에는 아무 일도 일어나지 않았습니다.",
    "nothing interesting happens.": "별다른 일은 일어나지 않았습니다.",
    "nothing interesting seems to happen.": "별다른 일은 일어나지 않은 듯합니다.",
    "the neighborhood is friendlier.": "주변 분위기가 한결 우호적으로 변했습니다.",
    "the neighborhood seems friendlier.": "주변 분위기가 우호적으로 변한 듯합니다.",
    "the neighborhood is unfriendlier.": "주변 분위기가 적대적으로 변했습니다.",
    "the neighborhood seems unfriendlier.": "주변 분위기가 적대적으로 변한 듯합니다.",
    "you feel guilty.": "죄책감이 밀려옵니다.",
    "lights appear all around you!": "주변 사방에 빛이 나타났습니다!",
    "tiny lights sparkle in the air momentarily.": "허공에 작은 불빛들이 잠시 반짝였습니다.",
    "fortunately, you are wearing a hard helmet.": "다행히 단단한 투구가 충격을 막아주었습니다.",
    "you're not carrying anything to be identified.": "감정할 물건을 들고 있지 않습니다.",
    "you're not carrying anything else to be identified.": "더 이상 감정할 물건이 없습니다.",
    "that was a good meal.": "든든하고 맛있는 식사였습니다.",
    "you get zapped!": "전격에 감전되었습니다!",
    "the zap doesn't shock you!": "전격 저항 덕분에 감전되지 않았습니다!",
    "the air around you crackles with electricity.": "주변 공기에 전격이 파직거리며 흐릅니다.",
    "you seem unhurt.": "다행히 다치지 않았습니다.",
    "you get burned!": "화염에 데었습니다!",
    "you are burned!": "화상을 입었습니다!",
    "you get frozen!": "냉기에 얼어붙었습니다!",
    "you are frozen!": "몸이 얼어붙었습니다!",
    "you are splashed!": "산성 액체가 튀었습니다!",
    "you are poisoned!": "독에 중독되었습니다!",
    "you are paralyzed!": "몸이 마비되었습니다!",
    "you can move again.": "마비가 풀려 다시 움직일 수 있습니다.",
    "you fall asleep!": "갑자기 잠에 빠져들었습니다!",
    "you wake up.": "잠에서 깨어났습니다.",
    "you feel a little sick.": "속이 약간 메스껍습니다.",
    "you feel sick.": "몸이 아프고 기력이 떨어집니다.",
    "you feel very sick.": "심각한 질병에 걸렸습니다!",
    "you feel drained of energy!": "생명력과 기력이 빨려 나갔습니다!",
    "you feel less experienced.": "경험치가 감소했습니다!",
    "you are slowed!": "움직임이 느려졌습니다!",
    "you speed up.": "움직임이 빨라졌습니다!",
    "you feel momentarily lethargic.": "잠시 몸이 나른해졌습니다.",
    "the dungeon shakes!": "던전 전체가 거세게 흔들립니다!",
    "you feel very hot!": "몸이 뜨겁게 달아오릅니다!",
    "you feel very cold!": "몸이 얼음장처럼 차가워집니다!",
    "you feel a sudden chill.": "갑작스러운 한기가 느껴집니다.",
    "you feel feverish.": "열이 오르기 시작합니다.",
    "you feel much weaker.": "기력이 크게 떨어졌습니다.",
    "you feel stronger!": "힘이 강해졌습니다!",
    "you feel smarter!": "지혜가 깊어졌습니다!",
    "you feel healthier!": "체력이 더 튼튼해졌습니다!",
    "you feel agile!": "몸놀림이 한층 민첩해졌습니다!",
    "you feel charming!": "매력이 넘쳐흐릅니다!",
    "it is locked.": "잠겨 있습니다.",
    "you succeed in forcing the lock.": "자물쇠를 강제로 부수는 데 성공했습니다.",
    "you fail to force the lock.": "자물쇠를 부수지 못했습니다.",
    "you break the lock!": "자물쇠가 산산조각 났습니다!",
    "the lock is broken.": "자물쇠가 이미 망가져 있습니다.",
    "you hear a click.": "딸깍 소리가 났습니다.",
    "you disarm the trap!": "함정을 해제했습니다!",
    "you disarm the trap.": "함정을 해제했습니다.",
    "you disarm your trap.": "직접 설치한 함정을 해제했습니다.",
    "you disarm it!": "함정을 해제했습니다!",
    "you fail to disarm the trap.": "함정 해제에 실패했습니다.",
    "you cannot disable that trap.": "그 함정은 해제할 수 없습니다.",
    "you cannot disable this trap.": "이 함정은 해제할 수 없습니다.",
    "you set it off!": "함정을 작동시키고 말았습니다!",
    "you trigger a trap!": "함정이 작동했습니다!",
    "but luckily the gas cloud blows away!": "하지만 다행히 가스 구름이 바람에 흩어졌습니다!",
    "but luckily the poisoned needle misses!": "하지만 다행히 독침이 빗나갔습니다!",
    "but luckily the flame fizzles out!": "하지만 다행히 불꽃이 꺼져 버렸습니다!",
    "but luckily the electric charge is grounded!": "하지만 다행히 전류가 땅으로 흘러 사라졌습니다!",
    "but luckily the explosive charge is a dud!": "하지만 다행히 폭약이 불발로 끝났습니다!",
    "you are jolted by a surge of electricity!": "강력한 전류에 감전되었습니다!",
    "you don't seem to be affected.": "아무 영향도 받지 않은 듯합니다.",
    "you momentarily stiffen.": "순간 몸이 뻣뻣하게 굳었다가 풀렸습니다.",
    "what a groovy feeling!": "정말 끝내주는 기분이네요!",
    "you stagger and your vision blurs...": "비틀거리며 시야가 흐려집니다...",
    "you stagger and get dizzy...": "비틀거리며 어지러워집니다...",
    "you stagger...": "비틀거립니다...",
    "you disarm the bear trap.": "곰 덫을 해제했습니다.",
    "you disarm your bear trap.": "직접 설치한 곰 덫을 해제했습니다.",
    "you disarm the land mine.": "지뢰를 해제했습니다.",
    "you disarm your land mine.": "직접 설치한 지뢰를 해제했습니다.",
    "you cut through the web.": "거미줄을 베어 냈습니다.",
    "you cut through your web.": "직접 친 거미줄을 베어 냈습니다.",
    "you succeed in removing the web.": "거미줄을 제거했습니다.",
    "you succeed in removing your web.": "직접 친 거미줄을 제거했습니다.",
    "try filling the pit instead.": "대신 구덩이를 메워 보세요.",
    "you are already on the edge of the pit.": "이미 구덩이 가장자리에 서 있습니다.",
    "you find a trap on the door!": "문에서 함정을 발견했습니다!",
    "you find no traps on the door.": "문에서 함정이 발견되지 않았습니다.",
    "you feel no door there.": "그곳에는 문이 만져지지 않습니다.",
    "there are no other chests or boxes here.": "이곳에는 다른 상자가 없습니다.",
    "you feel that you did the right thing.": "옳은 일을 했다는 기분이 듭니다.",
    "the perils lurking there are beyond your grasp.": "그곳에 도사린 위험은 손이 닿지 않습니다.",
    "you cannot pass through the bars.": "철창을 통과할 수 없습니다.",
    "there is an obstacle there.": "그곳에 장애물이 있습니다.",
    "that drawbridge is up!": "도개교가 올라가 있습니다!",
    "the sokoban walls resist your ability.": "소코반의 벽이 당신의 능력을 막아냅니다.",
    "you ooze under the door.": "문 아래 틈으로 스며들어 통과했습니다.",
    "you break the bars apart!": "철창을 부숴 버렸습니다!",
    "the iron bars are dissolved!": "철창이 녹아내렸습니다!",
    "you crash into some iron bars. ouch!": "철창에 부딪혔습니다. 아야!",
    "you are too full to eat the bars.": "배가 너무 불러 철창을 먹을 수 없습니다.",
    "it's solid stone.": "단단한 암벽입니다.",
    "it's a tree.": "나무입니다.",
    "a boulder blocks your path.": "바위가 길을 막고 있습니다.",
    "you cannot pass that way.": "그 방향으로는 지나갈 수 없습니다.",
    "your body is too large to fit through.": "몸집이 너무 커서 지나갈 수 없습니다.",
    "you find no traps.": "함정이 발견되지 않았습니다.",
    "you succeed in picking the lock.": "자물쇠를 따는 데 성공했습니다.",
    "you fail to pick the lock.": "자물쇠를 따지 못했습니다.",
    "you hear a faint click.": "작은 딸깍 소리가 들렸습니다.",
    "you don't see anything here.": "여기에는 아무것도 보이지 않습니다.",
    "you see nothing there.": "그곳에는 아무것도 보이지 않습니다.",
    "there is nothing in it.": "안이 비어 있습니다.",
    "you can't wear that while wearing": "이미 착용 중인 장비 때문에 입을 수 없습니다.",
    "you cannot remove it; it is cursed!": "저주에 걸려 벗을 수 없습니다!",
    "you can't. it is cursed.": "해제할 수 없습니다. 저주에 걸려 있습니다.",
    "you can't. they are cursed.": "해제할 수 없습니다. 저주에 걸려 있습니다.",
    "you can't. the saddle is cursed.": "할 수 없습니다. 안장이 저주에 걸려 있습니다.",
    "you can't. the saddle seems to be cursed.": "할 수 없습니다. 안장이 저주에 걸린 듯합니다.",
    "it is welded to your hand!": "저주에 걸려 손에 들러붙었습니다!",
    "there are no more ring-fingers to fill.": "이미 양손에 반지를 모두 착용하고 있습니다.",
    "you cannot remove your gloves to put on the ring.": "저주받은 장갑을 벗을 수 없어 반지를 낄 수 없습니다.",
    "you cannot free your weapon hand to put on the ring.": "무기를 든 손을 놓을 수 없어 반지를 낄 수 없습니다.",
    "you cannot free your weapon hands to put on the ring.": "무기를 든 양손을 놓을 수 없어 반지를 낄 수 없습니다.",
    "you feel a strange sense of loss.": "알 수 없는 상실감이 밀려옵니다.",
    "you feel a strange sensation.": "기이한 감각이 온몸을 스칩니다.",
    "you have a strange feeling for a moment, then it passes.": "잠시 기묘한 기분이 들더니 이내 사라졌습니다.",
    "you feel strange.": "왠지 기이한 기분이 듭니다.",
    "you have a very strange feeling in your feet.": "발끝에서 매우 기이한 감각이 느껴집니다.",
    "you have a very strange feeling in your hands.": "손끝에서 매우 기이한 감각이 느껴집니다.",
    "you hear a distant rumble.": "멀리서 묵직한 울림이 들려옵니다.",
    "you hear the roaring of a great fire.": "거대한 화염이 타오르는 굉음이 들립니다.",
    "you hear the splashing of water.": "물 첨벙거리는 소리가 들립니다.",
    "you feel somewhat dizzy.": "약간 어지럽습니다.",
    "you feel steady again.": "정신이 다시 맑아졌습니다.",
    "you feel very jumpy.": "몸이 근질거리며 민감해집니다.",
    "you are no longer hallucinating.": "환각에서 벗어났습니다.",
    "you are no longer confused.": "혼란에서 벗어났습니다.",
    "you are no longer stunned.": "기절 상태에서 회복했습니다.",
    "you are no longer poisoned.": "독 기운이 사라졌습니다.",
    "you are no longer sick.": "질병이 나았습니다.",
    "you have been healed.": "상처가 치유되었습니다.",
    "you are already full.": "이미 배가 가득 찼습니다.",
    "you stop eating to catch your breath.": "숨을 고르려 식사를 잠시 멈췄습니다.",
    "you are carrying too much to get through.": "짐이 너무 무거워 지나갈 수 없습니다.",
    "you squeeze yourself into a small opening.": "좁은 틈 사이로 몸을 비집고 지나갔습니다.",
    "you can't squeeze through while carrying so much.": "짐이 너무 많아 대각선 틈을 통과할 수 없습니다.",
    "you feel lucky.": "행운이 따르는 기분이 듭니다.",
    "you feel unlucky.": "불길한 예감이 듭니다.",
    "you feel more confident in your weapon skills.": "무기 숙련도가 한 단계 성장할 준비가 되었습니다.",
    "you feel more confident in your spellcasting skills.": "주문 숙련도가 한 단계 성장할 준비가 되었습니다.",
    "you feel more confident in your fighting skills.": "전투 숙련도가 한 단계 성장할 준비가 되었습니다.",
    "something is written here": "이곳에 무언가 적혀 있습니다.",
    "you open the door.": "문을 열었습니다.",
    "you close the door.": "문을 닫았습니다.",
    "the door opens.": "문이 열렸습니다.",
    "the door closes.": "문이 닫혔습니다.",
    "the door resists!": "문이 뻑뻑해서 열리지 않습니다!",
    "this door is locked.": "이 문은 잠겨 있습니다.",
    "the door is locked.": "문이 잠겨 있습니다.",
    "you succeed in unlocking the door.": "문의 잠금을 해제했습니다.",
    "you succeed in locking the door.": "문을 잠갔습니다.",
    "you succeed in unlocking the chest.": "상자의 잠금을 해제했습니다.",
    "you succeed in locking the chest.": "상자를 잠갔습니다.",
    "you succeed in unlocking the box.": "큰 상자의 잠금을 해제했습니다.",
    "you succeed in locking the box.": "큰 상자를 잠갔습니다.",
    "you cannot lock an open door.": "열린 문은 잠글 수 없습니다.",
    "there doesn't seem to be any sort of lock here.": "이곳에는 자물쇠가 없는 것 같습니다.",
    "the door crashes open!": "문이 부서지며 열렸습니다!",
    "as you kick the door, it crashes open!": "문을 발로 차자 요란하게 부서지며 열렸습니다!",
    "as you kick the door, it shatters to pieces!": "문을 발로 차자 산산조각이 났습니다!",
    "whammm!": "쾅!",
    "whammm!!": "쾅!!",
    "thwack!": "퍽!",
    "thwack!!": "퍽!!",
    "crash! you kick open a secret door!": "우당탕! 발차기로 숨겨진 비밀 문을 열어젖혔습니다!",
    "crash! your kick uncovers a secret door!": "우당탕! 발차기로 숨겨진 비밀 문을 발견했습니다!",
    "crash! you kick open a secret passage!": "우당탕! 발차기로 비밀 통로를 뚫었습니다!",
    "crash! you destroy the throne.": "우당탕! 왕좌를 박살 냈습니다.",
    "crash! you destroy it.": "우당탕! 그것을 박살 냈습니다.",
    "you kick loose some ornamental coins and gems!": "발로 차자 장식된 금화와 보석이 쏟아져 나왔습니다!",
    "ouch! that hurts!": "아야! 발이 몹시 아픕니다!",
    "you kick at empty space.": "허공을 발로 찼습니다.",
    "you attack thin air.": "허공을 향해 공격했습니다.",
    "you swing at thin air.": "허공을 향해 휘둘렀습니다.",
    "it's hard to walk in thin air.": "허공에서는 걷기 어렵습니다.",
    "you snap your whip through thin air.": "허공에 채찍을 휘둘렀습니다.",
    "you are hit by magic missiles appearing from thin air!": "허공에서 나타난 마법 화살에 맞았습니다!",
    "the frost doesn't seem cold!": "냉기가 전혀 차갑게 느껴지지 않습니다!",
    "you descend the stairs.": "계단을 내려갔습니다.",
    "you ascend the stairs.": "계단을 올라갔습니다.",
    "you climb down the ladder.": "사다리를 내려갔습니다.",
    "you climb up the ladder.": "사다리를 올라갔습니다.",
    "you climb down the stairs.": "계단을 내려갔습니다.",
    "you climb up the stairs.": "계단을 올라갔습니다.",
    "where do you want to be teleported?": "어디로 순간이동하시겠습니까?",
    "sorry...": "죄송하지만 실행할 수 없습니다...",
    "ok, so you don't die.": "알겠습니다, 죽지 않고 살아남았습니다.",
    "you survived that attempt on your life.": "치명적인 위기에서 살아남았습니다.",
    "looks like you're getting hungry. you'll starve to death, unless you eat something.":
      "배가 고파지기 시작했습니다. 무언가 먹지 않으면 굶어 죽게 됩니다.",
    "open bag (e) → eat (or click eat in the hud)": "가방(E) → 먹기를 선택하거나 HUD의 '먹기' 버튼을 누르세요.",
    "you try to feel what is lying here on the floor.": "바닥에 무엇이 놓여 있는지 손으로 더듬어 봅니다.",
    "you are too hungry to cast that spell.": "배가 너무 고파 그 주문을 시전할 수 없습니다.",
    "this spellbook is too faint to read even once.": "이 마법서는 너무 희미해 한 번도 읽을 수 없습니다.",
    "this spellbook is too faint to be read any more.": "이 마법서는 너무 희미해 더 이상 읽을 수 없습니다.",
    "this spellbook is all blank.": "이 마법서는 완전히 백지입니다.",
    "you begin to recite the runes.": "마법서의 룬 문자를 낭송하기 시작합니다.",
    "you stop studying.": "마법서 학습을 중단했습니다.",
    "you continue studying.": "마법서 학습을 계속합니다.",
    "you detect the presence of objects.": "아이템의 기척을 감지했습니다.",
    "you detect the presence of monsters.": "몬스터의 기척을 감지했습니다.",
    "you detect the presence of food.": "식량의 기척을 감지했습니다.",
    "you detect the presence of gold.": "금화의 기척을 감지했습니다.",
    "you detect the presence of traps.": "함정의 기척을 감지했습니다.",
    "you detect the presence of portals.": "포털의 기척을 감지했습니다.",
    "monsters sense the presence of you.": "몬스터들이 당신의 기척을 감지했습니다.",
    "you begin two-weapon combat.": "쌍수 전투를 시작합니다.",
    "you switch to your primary weapon.": "주 무기로 전환했습니다.",
    "you can't use two weapons while wearing a shield.": "방패를 착용한 상태에서는 쌍수 전투를 할 수 없습니다.",
    "you can't use two weapons in your current form.": "현재 모습에서는 쌍수 전투를 할 수 없습니다.",
    "you are no longer using two weapons at once.": "더 이상 쌍수 전투를 사용하지 않습니다.",
    "you can no longer wield two weapons at once.": "더 이상 양손에 무기를 함께 들 수 없습니다.",
    "you activated a magic portal!": "마법 포털을 작동시켰습니다!",
    "you are momentarily blinded by a flash of light!": "강렬한 섬광에 잠시 눈이 멀었습니다!",
    "you see a flash of light!": "강렬한 섬광이 번쩍였습니다!",
    "you rebalance your load. movement is still difficult.": "짐의 균형을 다시 잡았습니다. 여전히 이동하기 힘듭니다.",
    "you stagger under your heavy load. movement is very hard.": "무거운 짐에 비틀거립니다. 이동하기 매우 힘듭니다.",
    "you stagger under your load. movement is still very hard.": "짐에 비틀거립니다. 여전히 이동하기 매우 힘듭니다.",
    "you can barely move a handspan with this load!": "이 짐을 지고는 한 뼘조차 움직이기 어렵습니다!",
    "you can't even move a handspan with this load!": "이 짐을 지고는 한 뼘도 움직일 수 없습니다!",
    "you learn more about your items by comparing them.": "아이템들을 서로 비교해 보며 더 많은 사실을 알아냈습니다.",
    "snap!": "찰싹!",
    '"scritch, scritch"': '"쓱쓱, 쓱쓱"',
    "your brain is on fire.": "머리가 불타오르는 듯한 고통이 밀려옵니다.",
    "oh wow! everything looks so cosmic!": "와! 온 세상이 우주처럼 환상적으로 보입니다!",
    "you feel vaguely nervous.": "막연한 불안감이 듭니다.",
    "you feel very greedy.": "강렬한 탐욕이 치밀어 오릅니다.",
    "you made the top ten list!": "명예의 전당 상위 10위에 올랐습니다!",
    "you hear the quarterback calling the play.": "어디선가 쿼터백이 작전을 외치는 환청이 들립니다.",
    "everything looks so boring now.": "이제 모든 것이 무척 평범해 보입니다.",
    "as you pronounce the formula on it, the scroll disappears.": "주문을 외우자 두루마리가 사라졌습니다.",
    "the door splinters!": "문이 산산조각 났습니다!",
    "that's enough tries!": "시도 횟수가 충분합니다!",
    "you don't have anything to write on.": "글씨를 적을 만한 것이 없습니다.",
    "but it reflects from your shield!": "하지만 방패에서 튕겨 나갔습니다!",
    "but it reflects from your amulet!": "하지만 아뮬렛에서 튕겨 나갔습니다!",
    "but it reflects from your armor!": "하지만 갑옷에서 튕겨 나갔습니다!",
    "but it reflects from your cloak!": "하지만 망토에서 튕겨 나갔습니다!",
    "but it reflects from your scales!": "하지만 비늘에서 튕겨 나갔습니다!",
    "the flagon crashes on your head and breaks into shards.": "물약 병이 머리 위에서 산산조각 났습니다.",
    "your bolt reveals a secret door.": "광선이 숨겨진 비밀 문을 드러냈습니다.",
    '"i first mistook thee for a statue, when i regarded thy head of stone."':
      '"네 돌처럼 굳은 머리를 보고 처음엔 석상인 줄 알았노라."',
    "tip: farlooking or selecting a map location": "팁: 지도 둘러보기 및 위치 선택",
    "you can't go down here.": "여기서는 내려갈 수 없습니다.",
    "you can't go up here.": "여기서는 올라갈 수 없습니다.",
    "your load is too heavy to climb the stairs.": "짐이 너무 무거워 계단을 올라갈 수 없습니다.",
    "your load is too heavy to climb the ladder.": "짐이 너무 무거워 사다리를 올라갈 수 없습니다.",
    "you are held back by your pet!": "동료가 붙잡아 올라갈 수 없습니다!",
    "you are beginning to feel hungry.": "배가 고파지기 시작합니다.",
    "you are beginning to feel weak.": "허기로 기운이 빠지기 시작합니다.",
    "you faint from lack of food.": "극심한 허기로 쓰러졌습니다.",
    "you feel much better.": "기분이 훨씬 나아졌습니다.",
    "you feel better.": "기분이 한결 나아졌습니다.",
    "you feel a bit better.": "기분이 조금 나아졌습니다.",
    "you feel somewhat better.": "기분이 어느 정도 회복되었습니다.",
    "you feel great!": "컨디션이 최고조에 달했습니다!",
    "you feel healthy.": "건강이 회복되었습니다.",
    "you feel quick!": "몸놀림이 빨라졌습니다!",
    "you feel faster.": "움직임이 빨라졌습니다.",
    "you feel slower.": "움직임이 느려졌습니다.",
    "you feel strong!": "힘이 솟구칩니다!",
    "you feel weak.": "기력이 약해졌습니다.",
    "you feel confused.": "정신이 혼란스럽습니다.",
    "you feel less confused now.": "혼란이 가라앉았습니다.",
    "you can see again.": "시야가 다시 돌아왔습니다.",
    "you are blind!": "눈이 멀었습니다!",
    "everything suddenly goes dark.": "갑자기 사방이 캄캄해졌습니다.",
    "you start to float in the air!": "몸이 공중으로 떠오르기 시작합니다!",
    "you float slightly lower.": "몸이 조금 아래로 내려앉습니다.",
    "you wobble unsteadily in the air.": "공중에서 몸이 불안정하게 흔들립니다.",
    "you wobble unsteadily over the water.": "물 위 공중에서 몸이 불안정하게 흔들립니다!",
    "you wobble unsteadily over the pool.": "웅덩이 위 공중에서 몸이 불안정하게 흔들립니다!",
    "you wobble unsteadily over the molten lava.": "용암 위 공중에서 몸이 불안정하게 흔들립니다!",
    "you float gently to the ground.": "바닥으로 부드럽게 내려앉았습니다.",
    "you float gently to the floor.": "바닥으로 부드럽게 내려앉았습니다.",
    "you float gently to the ice.": "얼음 위로 부드럽게 내려앉았습니다.",
    "you are slowing down.": "움직임이 둔해지고 있습니다!",
    "your limbs are stiffening.": "사지가 점점 굳어지고 있습니다!",
    "your limbs have turned to stone.": "사지가 돌로 변해 버렸습니다!",
    "you have turned to stone.": "몸이 완전히 돌로 굳어 버렸습니다!",
    "you are a statue.": "당신은 석상이 되어 버렸습니다.",
    "you are turning a little green.": "몸이 조금씩 초록빛으로 변해 갑니다!",
    "your limbs are getting oozy.": "사지가 끈적한 점액으로 녹아내립니다!",
    "your skin begins to peel away.": "피부가 벗겨지기 시작합니다!",
    "you are turning into green slime.": "그린 슬라임으로 변해 가고 있습니다!",
    "you have become green slime.": "그린 슬라임이 되어 버렸습니다.",
    "you can no longer breathe.": "더 이상 숨을 쉴 수 없습니다!",
    "you are no longer invisible.": "투명 상태가 풀렸습니다.",
    "you can no longer see through yourself.": "몸이 다시 보이게 되었습니다.",
    "you no longer feel safe from acid.": "산성 저항 효과가 사라졌습니다.",
    "you no longer feel secure from petrification.": "석화 방지 효과가 사라졌습니다.",
    "you hear someone counting money.": "어디선가 동전 세는 소리가 들립니다.",
    "you hear someone counting gold coins.": "어디선가 금화 세는 소리가 들립니다.",
    "you hear someone searching.": "어디선가 누군가 무언가를 찾는 소리가 들립니다.",
    "you hear the footsteps of a guard on patrol.": "순찰 도는 경비병의 발소리가 들립니다.",
    "you hear someone cursing shoplifters.": "어디선가 좀도둑을 욕하는 소리가 들립니다.",
    "you hear the chime of a cash register.": "금전 등록기 종소리가 들립니다.",
    "you hear bubbling water.": "물 끓어오르는 소리가 들립니다.",
    "you hear water falling on coins.": "동전 위로 물 떨어지는 소리가 들립니다.",
    "you hear the splashing of a naiad.": "물보라 치는 소리가 들립니다.",
    "you hear a slow drip.": "어디선가 물방울이 천천히 떨어지는 소리가 들립니다.",
    "you hear a gurgling noise.": "배수구 물 빠지는 소리가 들립니다.",
    "you hear blades being honed.": "칼날 가는 소리가 들립니다.",
    "you hear loud snoring.": "요란하게 코 고는 소리가 들립니다.",
    "you hear dice being thrown.": "주사위 굴리는 소리가 들립니다.",
    "you hear a low buzzing.": "낮게 윙윙거리는 소리가 들립니다.",
    "you hear an angry drone.": "성난 벌 떼의 웅웅거리는 소리가 들립니다.",
    "you suddenly realize it is unnaturally quiet.": "갑자기 섬뜩할 정도로 고요해졌음을 깨닫습니다.",
    "the hair on the back of your neck stands up.": "뒷목의 털이 쭈뼛 곤두섭니다.",
    "you hear a sound reminiscent of an elephant stepping on a peanut.": "코끼리가 땅콩을 밟는 듯한 기묘한 소리가 들립니다.",
    "you hear a sound reminiscent of a seal barking.": "물개가 짖는 듯한 소리가 들립니다.",
    "you hear mosquitoes!": "모기 떼가 윙윙거리는 소리가 들립니다!",
    "you smell marsh gas!": "늪지대 가스 냄새가 풍겨옵니다!",
    "you hear an animal carcass being offered in sacrifice.": "제단에 제물을 바치는 소리가 들립니다.",
    "you hear a strident plea for donations.": "헌금을 강하게 요구하는 목소리가 들립니다.",
    "you hear a strange wind.": "기이한 바람 소리가 들립니다.",
    "you hear convulsive ravings.": "격렬하게 신탁을 읊조리는 소리가 들립니다.",
    "you hear snoring snakes.": "뱀들이 코 고는 소리가 들립니다.",
    "you hear the tones of courtly conversation.": "궁정에서 나누는 대화 소리가 들립니다.",
    "you hear a sceptre pounded in judgment.": "심판의 홀을 내리치는 소리가 들립니다.",
    "someone shouts \"off with his head!\"": "누군가 \"저 자의 목을 쳐라!\"고 외칩니다.",
    "someone shouts \"off with her head!\"": "누군가 \"저 자의 목을 쳐라!\"고 외칩니다.",
    "you hear a bubbling sound.": "물 끓는 소리가 들립니다.",
    "you hear some noises.": "어디선가 소란스러운 소리가 들립니다.",
    "you hear some noises in the distance.": "멀리서 소란스러운 소리가 들립니다.",
    "you hear an explosion.": "어디선가 폭발음이 들립니다.",
    "you hear an explosion in the distance.": "멀리서 폭발음이 들립니다.",
    "you hear loud noises coming from the drain.": "배수구에서 요란한 소리가 들려옵니다.",
    "you hear scratching noises.": "무언가 긁는 소리가 들립니다.",
    "you finish your dressing maneuver.": "방어구 착용을 마쳤습니다.",
    "you hear a distant snarl.": "멀리서 으르렁거리는 소리가 들립니다.",
    "you hear a faint clicking sound.": "어디선가 딸깍거리는 소리가 들립니다.",
    "you feel a strange vibration beneath your feet.": "발밑에서 기이한 진동이 느껴집니다.",
    "nothing happens.": "아무 일도 일어나지 않았습니다.",
    "there is nothing here to pick up.": "주울 만한 물건이 없습니다.",
    "you don't have anything to eat.": "먹을 것이 없습니다.",
    "you don't have anything to drink.": "마실 것이 없습니다.",
    "you don't have anything to read.": "읽을 것이 없습니다.",
    "you don't have anything to zap.": "사용할 마법봉이 없습니다.",
    "it is a wall.": "단단한 벽입니다.",
    "it's a wall.": "단단한 벽입니다.",
    "not carrying anything.": "소지한 물건이 없습니다.",
    "there appears to be no shopkeeper here to receive your payment.": "이곳에 돈을 받을 상점 주인이 없습니다.",
    "not wearing any accessories or armor.": "착용 중인 방어구나 장신구가 없습니다.",
    "not wearing any armor or accessories.": "착용 중인 방어구나 장신구가 없습니다.",
    "you don't know any spells right now.": "현재 알고 있는 주문이 없습니다.",
    "you don't know that spell.": "알지 못하는 주문입니다.",
    "you don't have enough energy to cast that spell yet.": "아직 그 주문을 시전할 마력이 부족합니다.",
    "you don't have enough energy to cast that spell.": "그 주문을 시전할 마력이 부족합니다.",
    "you are already bare handed.": "이미 맨손 상태입니다.",
    "you are bare handed.": "현재 맨손 상태입니다.",
    "your hands are empty.": "양손이 비어 있습니다.",
    "you begin bashing monsters with your bare hands.": "맨손으로 몬스터를 공격하기 시작합니다.",
    "your leg feels better.": "다리가 한결 나아졌습니다.",
    "your right leg is in no shape for kicking.": "오른쪽 다리를 다쳐 발차기를 할 수 없습니다.",
    "your left leg is in no shape for kicking.": "왼쪽 다리를 다쳐 발차기를 할 수 없습니다.",
    "dumb move! you strain a muscle.": "무모한 행동이었습니다! 근육을 삐었습니다.",
    "your clumsy kick does no damage.": "어설픈 발차기는 피해를 주지 못했습니다.",
    "sorry, i don't know how to use that.": "죄송하지만 그것은 어떻게 쓰는지 알 수 없습니다.",
    "you can't move diagonally into an intact doorway.": "온전한 문틀 안으로는 대각선으로 이동할 수 없습니다.",
    "you can't move diagonally out of an intact doorway.": "온전한 문틀 밖으로는 대각선으로 이동할 수 없습니다.",
    "you are already wielding that!": "이미 그 무기를 들고 있습니다!",
    "you are not wearing that.": "그것은 착용하고 있지 않습니다.",
    "you cannot drop something you are wearing.": "착용 중인 장비는 바로 버릴 수 없습니다.",
    "you cannot throw something you are wearing.": "착용 중인 장비는 던질 수 없습니다.",
    "you are not wearing an amulet.": "아뮬렛을 착용하고 있지 않습니다.",
    "you are not wearing any rings.": "반지를 착용하고 있지 않습니다.",
    "your lamp is now on.": "램프에 불을 켰습니다.",
    "your lamp is now off.": "램프 불을 껐습니다.",
    "you regain consciousness.": "의식을 되찾았습니다.",
    "you can hear again.": "소리가 다시 들립니다.",
    "done.": "완료되었습니다.",
    "you're finally finished.": "마침내 작업을 마쳤습니다.",
    "you're having a hard time getting all of it down.": "목으로 넘기기가 꽤 힘듭니다.",
    "(it must have died too long ago to be safe to eat.)": "(죽은 지 너무 오래되어 먹기 위험한 상태였던 것 같습니다.)",
    "you feel deathly sick.": "치명적인 병세가 온몸을 덮칩니다!",
    "your sickness feels worse.": "병세가 더욱 악화되었습니다!",
    "your sickness is severe.": "병세가 매우 심각합니다!",
    "you are at death's door.": "죽음의 문턱에 다다랐습니다!",
    "you die...": "당신은 쓰러져 숨졌습니다...",
    "you see no objects here.": "이곳에 보이는 물건이 없습니다.",
    "you don't find anything here to loot.": "이곳에는 열어볼 상자나 가방이 없습니다.",
    "you know of no traps there.": "그곳에는 알려진 함정이 없습니다.",
    "you aren't carrying anything to adjust.": "슬롯을 변경할 물건이 없습니다.",
    "you are not on an altar.": "제단 위에 서 있지 않습니다.",
    "a lit field surrounds you!": "주변이 환한 빛으로 밝혀졌습니다!",
    "you sense the presence of monsters.": "주변 몬스터들의 기척이 느껴집니다.",
    "you feel full of awe.": "경외감이 온몸을 감쌉니다.",
    "you don't have a special ability in your normal form!": "현재 모습에서는 사용할 특수 능력이 없습니다!",
    "you don't know how to turn undead!": "언데드 퇴치 능력을 알지 못합니다!",
    "there is a doorway here.": "이곳에 문틀이 있습니다.",
    "your movements are now unencumbered.": "짐이 가벼워져 자유롭게 움직일 수 있습니다.",
    "your movements are only slowed slightly by your load.": "짐 때문에 움직임이 약간 느려졌습니다.",
    "you rebalance your load. movement is difficult.": "짐의 균형을 다시 잡았지만 이동이 힘듭니다.",
    "the stairs are solidly affixed.": "계단이 바닥에 단단히 고정되어 있습니다.",
    "it won't come off the hinges.": "경첩에서 떨어지지 않습니다.",
    "you have nothing to brace yourself against.": "몸을 지탱할 곳이 없습니다.",
    "you have no ammunition readied.": "화살통에 준비된 탄약이 없습니다.",
    "you have no secondary weapon readied.": "준비된 보조 무기가 없습니다.",
    "you cannot wield gold.": "금화는 무기로 들 수 없습니다.",
    "you can't jump very far.": "그렇게 멀리까지는 뛸 수 없습니다.",
    "too far!": "너무 멉니다!",
    "i see nobody there.": "그곳에는 아무도 보이지 않습니다.",
    "you may wish for an object.": "원하는 물건을 소원으로 빌 수 있습니다.",
    "you hear a muffled shatter.": "어디선가 둔탁하게 깨지는 소리가 들립니다.",
    "you dishonorably attack the innocent!": "무고한 대상을 비겁하게 공격했습니다!",
    "you begin to memorize the runes.": "마법서의 룬 문자를 외우기 시작합니다.",
    "you flip a gold piece.": "금화 하나를 공중으로 튕겼습니다.",
    "it comes up heads.": "앞면이 나왔습니다.",
    "it comes up tails.": "뒷면이 나왔습니다.",
    "your wallet is empty.": "지갑이 비어 있습니다.",
    "the magical ink in this spellbook is fresh.": "이 마법서의 마법 잉크는 아주 선명합니다.",
    "the magical ink in this spellbook is slightly faded.": "이 마법서의 마법 잉크가 살짝 바랬습니다.",
    "the magical ink in this spellbook is faded.": "이 마법서의 마법 잉크가 많이 바랬습니다.",
    "the magical ink in this spellbook is very faded.": "이 마법서의 마법 잉크가 거의 지워져 갑니다.",
    "no creatures have been genocided.": "멸종된 종족이 없습니다.",
    "there is no command available to repeat.": "반복 실행할 이전 명령이 없습니다.",
    "suspend command not available.": "일시 중지 명령은 지원되지 않습니다.",
    "core dumped.": "코어 덤프가 발생했습니다.",
    "automatic description of features under cursor is on.": "커서 아래 지형 자동 설명이 켜졌습니다.",
    "automatic description of features under cursor is off.": "커서 아래 지형 자동 설명이 꺼졌습니다.",
    "automatic description is off.": "자동 설명이 꺼졌습니다.",
    "showing known terrain and traps only...": "알려진 지형과 함정만 표시합니다...",
    "where do you want to travel to?": "어디로 이동하시겠습니까?",
    "where do you want to hit?": "어느 곳을 공격하시겠습니까?",
    "where do you want to center the explosion?": "폭발의 중심을 어디로 지정하시겠습니까?",
    "where do you want to center the stinking cloud?": "독구름의 중심을 어디로 지정하시겠습니까?",
    "boom!": "콰광!",
    "kaboom!": "콰광!",
    "kaablamm!!": "쿠콰광!!",
    "move cursor to the desired destination:": "원하는 목적지로 커서를 이동하세요:",
    "move cursor to a monster, object or location:": "몬스터, 아이템, 또는 위치로 커서를 이동하세요:",
    "autopickup: on, for all objects.": "자동 줍기: 켜짐 (모든 아이템)",
    "autopickup: off.": "자동 줍기: 꺼짐",
    "ask about '&' or '?' to get more info.": "자세한 정보는 '?' 도움말을 참고하세요.",
    "ouch!": "아야!",
    "your armor is too heavy.": "갑옷이 너무 무겁습니다.",
    "the cool draught refreshes you.": "시원한 물 한 모금이 갈증을 달래줍니다.",
    "you finish eating.": "식사를 마쳤습니다.",
    "you stop eating.": "식사를 멈췄습니다.",
    "that food really hit the spot!": "든든하게 배를 채웠습니다!",
    "this food really hits the spot!": "든든하게 배를 채웠습니다!",
    "this tastes like slime mold juice.": "점균류 즙 같은 맛이 납니다.",
    "there is a boulder here, but you cannot lift any more.": "이곳에 바위가 있지만 짐이 너무 많아 들 수 없습니다.",
    "you must put it down to unlock.": "자물쇠를 열려면 먼저 바닥에 내려놓아야 합니다.",
    "you don't find anything.": "아무것도 발견하지 못했습니다.",
    "you cannot wear gloves over your weapon.": "무기를 든 채로는 장갑을 낄 수 없습니다.",
    "your load is too heavy to balance yourself for a kick.": "짐이 너무 무거워 발차기 균형을 잡을 수 없습니다.",
    "you are not using any tools.": "현재 사용 중인 도구가 없습니다.",
    "there is a staircase up out of the dungeon here.": "이곳에 던전 밖으로 나가는 올라가는 계단이 있습니다.",
    "blecch! rotten food!": "으악! 썩은 음식입니다!",
    "ouch! you bump into a door.": "아야! 문에 부딪혔습니다.",
    "you have nothing to ready for firing.": "화살통에 준비할 투사체가 없습니다.",
    "pick a monster, object or location.": "몬스터, 아이템, 또는 위치를 선택하세요.",
    "can be many things (unexplored area)": "알 수 없는 곳 (미탐험 구역)",
    "you materialize in a different location!": "다른 위치로 순간이동했습니다!",
    "you can't force anything when not wielding a weapon.": "무기를 들고 있지 않아 강제로 열 수 없습니다.",
    "you feel fragile!": "몸이 연약해진 기분이 듭니다!",
    "you haven't been watching your health.": "체력을 제대로 살피지 않았습니다.",
    "you are already wearing that!": "이미 착용 중인 장비입니다!",
    "automatic description is on.": "자동 설명이 켜졌습니다.",
    "you detect an unseen monster!": "보이지 않는 몬스터의 기척을 감지했습니다!",
    "you cannot wield that!": "그것은 무기로 들 수 없습니다!",
    "you choke over your food.": "음식이 목에 걸려 숨이 막힙니다!",
    "you aren't carrying anything.": "소지한 물건이 없습니다.",
    "you hear something shatter!": "어디선가 무언가 깨지는 소리가 들립니다!",
    "that spellbook is not blank!": "그 마법서는 빈 책이 아닙니다!",
    "you hear the rumble of distant thunder...": "멀리서 천둥이 울리는 듯한 소리가 들립니다...",
    "your muscles won't obey you.": "근육이 말을 듣지 않습니다.",
    "persistent inventory display is empty.": "소지품이 비어 있습니다.",
    "use #optionsfull to set any option instead.": "옵션 변경은 설정 메뉴를 이용해 주세요.",
    "you read:": "읽은 내용:",
    "medusa's gaze is reflected by your shield.": "메두사의 시선이 방패에 반사되었습니다!",
    "a snake was hidden under a statue of medusa!": "메두사 석상 아래에 뱀이 숨어 있었습니다!",
    "thank you!": "감사합니다!",
    "never mind.": "취소했습니다.",
    "unknown command.": "알 수 없는 명령입니다.",
    "fallen in the dungeon": "던전에서 쓰러짐",
    "searched nearby walls (5×) — nothing hidden found.": "주변 벽을 5회 탐색했지만 숨겨진 통로는 없었습니다.",
    "you cannot engrave while levitating.": "부유 중에는 바닥에 새길 수 없습니다.",
    "low hp — heal before auto-exploring.": "체력이 낮습니다. 회복 후 자동 탐험을 시작하세요.",
    "hungry — eat before auto-exploring.": "배가 고픕니다. 식사 후 자동 탐험을 시작하세요.",
    "hostile monster nearby — auto-explore paused.": "근처에 적대 몬스터가 있어 자동 탐험을 멈췄습니다.",
    "hostile monster nearby — travel paused.": "근처에 적대 몬스터가 있어 이동을 멈췄습니다.",
    "no unexplored floor visible — search walls or take stairs!": "더 이상 탐험할 곳이 보이지 않습니다. 벽을 탐색하거나 계단을 이용하세요!",
    "switch to english keyboard or press / for actions.": "영문 키보드로 전환하거나 / 키로 행동 메뉴를 여세요.",
    "took damage — rest paused.": "피해를 입어 휴식을 중단했습니다.",
    "hazard detected — rest paused.": "위험이 감지되어 휴식을 중단했습니다.",
    "hostile monster nearby — rest paused.": "근처에 적이 있어 휴식을 중단했습니다.",
    "too hungry to rest.": "너무 배가 고파 휴식할 수 없습니다.",
    "took damage — auto-explore paused.": "피해를 입어 자동 탐험을 중단했습니다.",
    "took damage — travel paused.": "피해를 입어 이동을 중단했습니다.",
    "low hp — auto-explore paused.": "체력이 낮아 자동 탐험을 중단했습니다.",
    "low hp — travel paused.": "체력이 낮아 이동을 중단했습니다.",
    "weak from hunger — auto-explore paused.": "허기로 기력이 떨어져 자동 탐험을 중단했습니다.",
    "blinded — auto-explore paused.": "실명 상태가 되어 자동 탐험을 중단했습니다.",
    "you cannot auto-explore while blind.": "실명 상태에서는 자동 탐험을 할 수 없습니다.",
    "weak from hunger — travel paused.": "허기로 기력이 떨어져 이동을 중단했습니다.",
    "carrying too much to squeeze diagonally.": "짐이 너무 무거워 대각선 틈을 통과할 수 없습니다.",
    "path blocked by boulders — push one to pass.": "바위가 길을 막고 있습니다. 바위를 밀어 길을 여세요.",
    "cannot reach that tile from here.": "현재 위치에서 해당 타일로 이동할 수 없습니다.",
    "you are already standing there.": "이미 그 위치에 서 있습니다.",
    "solid rock": "단단한 바위 벽",
    "stand on altar to pray or offer": "제단 위에서 기도하거나 제물을 바칠 수 있습니다",
    "item pile · walk here to pick up": "아이템 더미 · 이동하여 줍기",
    "entering the tutorial.": "인터랙티브 튜토리얼에 입장했습니다.",
    "note that your ac changed because your armor has been removed for the tutorial.": "튜토리얼 진행을 위해 갑옷이 해제되어 방어도(AC)가 변경되었습니다.",
    "be careful! new moon tonight.": "조심하세요! 오늘 밤은 삭(그믐달)입니다.",
    "you're lucky! full moon tonight.": "행운이 따릅니다! 오늘 밤은 보름달입니다.",
    "watch out! bad things can happen on friday the 13th.": "주의하세요! 13일의 금요일에는 불길한 일이 생길 수 있습니다.",
    "the amulet is bestowing a wish upon you!": "아뮬렛이 당신에게 소원을 내려줍니다!",
    // Boulder & Sokoban messages (hack.c dopush / moverock_core)
    "with great effort you move the boulder.": "온 힘을 다해 바위를 밀어 움직였습니다.",
    "with great effort you move the next boulder.": "온 힘을 다해 다음 바위를 밀어 움직였습니다.",
    "with little effort you move the boulder.": "가볍게 바위를 밀어 움직였습니다.",
    "with little effort you move the next boulder.": "가볍게 다음 바위를 밀어 움직였습니다.",
    "there is a boulder in your way.": "바위가 길을 막고 있습니다.",
    "you don't have enough leverage to push the boulder.": "힘을 줄 발판이 없어 바위를 밀 수 없습니다.",
    "you try to move the next boulder, but in vain.": "다음 바위를 밀어 보았지만 꿈쩍도 하지 않습니다.",
    "perhaps that's why you cannot move it.": "아마 그래서 움직이지 않는 것 같습니다.",
    "you push the boulder and suddenly it disappears!": "바위를 밀자 갑자기 사라졌습니다!",
    "however, you can squeeze yourself into a small opening.": "그래도 좁은 틈으로 몸을 비집고 지나갈 수 있습니다.",
    "that feels like a boulder.": "바위가 만져집니다.",
    "the boulder falls apart.": "바위가 산산조각 나 무너졌습니다.",
    "kadoom! the boulder falls in!": "쿠궁! 바위가 아래로 떨어졌습니다!",
    "the boulder fills the pit.": "바위가 구덩이를 메웠습니다.",
    "the boulder falls into the pit.": "바위가 구덩이에 빠졌습니다.",
    // High-frequency eating, potion, shop, prayer, trap & fountain messages
    "delicious! must be a macintosh!": "정말 맛있습니다! 매킨토시 사과인가 봅니다!",
    "this tastes just like chicken!": "닭고기 맛이 납니다!",
    "this tastes remarkable!": "놀라운 맛입니다!",
    "this tastes funny.": "묘한 맛입니다.",
    "you seem unaffected by the poison.": "독에 영향을 받지 않은 것 같습니다.",
    "you only feel hungry now.": "이제 배가 고픈 정도입니다.",
    "this tripe ration is surprisingly good!": "내장 육포가 의외로 맛있습니다!",
    "yak - dog food!": "으악, 개밥 맛입니다!",
    "needs salt...": "소금이 좀 필요하겠네요...",
    "ecch - that must have been poisonous!": "으악, 독이 들어 있었던 것 같습니다!",
    "it turns out to be empty.": "안이 텅 비어 있습니다.",
    "this bottle turns out to be empty.": "이 병은 텅 비어 있습니다.",
    "it is not so easy to open this tin.": "이 통조림은 쉽게 열리지 않습니다.",
    "it contains spinach.": "안에 시금치가 들어 있습니다.",
    "ugh. rotten egg.": "으악, 썩은 달걀입니다.",
    "for some reason, that tasted bland.": "왠지 아무 맛도 느껴지지 않았습니다.",
    "oh wow! great stuff!": "와, 정말 끝내주는 맛입니다!",
    "yum! that was real brain food!": "음, 머리가 맑아지는 맛입니다!",
    "you cannot eat that!": "그것은 먹을 수 없습니다!",
    "ahh, a refreshing drink.": "아, 상쾌한 한 잔입니다.",
    "that was smooth!": "목 넘김이 아주 부드럽습니다!",
    "this tastes like castor oil.": "피마자 기름 같은 끔찍한 맛입니다.",
    "ulch! that potion tasted foul!": "으악! 물약 맛이 끔찍합니다!",
    "ulch! that potion smells terrible!": "으악! 물약 냄새가 지독합니다!",
    "yecch! this stuff tastes like poison.": "으악! 독약 같은 맛입니다.",
    "it tasted bad.": "맛이 영 좋지 않았습니다.",
    "you feel completely healed.": "상처가 완전히 치유되었습니다!",
    "you are cured. what a relief!": "병이 말끔히 나았습니다. 다행입니다!",
    "magical energies course through your body.": "강력한 마력이 온몸을 감돌고 흐릅니다.",
    "something happens.": "무언가 변화가 일어났습니다.",
    "some vapor passes harmlessly around you.": "증기가 주변을 해 없이 스쳐 지나갔습니다.",
    "a cloud of darkness falls upon you.": "어둠의 장막이 눈앞을 뒤덮었습니다!",
    "it suddenly gets dark.": "갑자기 사방이 어두워졌습니다.",
    "you are frozen in place!": "몸이 제자리에 꽁꽁 얼어붙었습니다!",
    "suddenly you are frozen in place!": "갑자기 몸이 제자리에 얼어붙었습니다!",
    "you don't owe any gold here.": "이곳에 낼 외상값이 없습니다.",
    "pay whom?": "누구에게 결제하시겠습니까?",
    "your debt is paid off.": "외상을 모두 갚았습니다.",
    "your debt is covered by your credit.": "보유한 상점 크레딧으로 외상이 정산되었습니다.",
    "you have no credit in here.": "이 상점에 남은 크레딧이 없습니다.",
    "you have no credit or debt in here.": "이 상점에 외상이나 크레딧이 없습니다.",
    "you got that for free!": "공짜로 얻었습니다!",
    "you escaped the shop without paying!": "값을 치르지 않고 상점에서 도망쳤습니다!",
    "an alarm sounds!": "경보가 울립니다!",
    "but no one seems to respond to it.": "하지만 아무도 반응하지 않는 듯합니다.",
    "keystone kops appear!": "키스톤 경찰대가 출동했습니다!",
    "keystone kops are after you!": "키스톤 경찰대가 당신을 추격하고 있습니다!",
    "your sacrifice disappears!": "바친 제물이 사라졌습니다!",
    "your sacrifice collapses into a cloud of dancing particles and fades away!": "제물이 빛나는 입자로 흩어지며 사라졌습니다!",
    "you have a hopeful feeling.": "희망찬 기분이 듭니다.",
    "you have a feeling of reconciliation.": "신과 화해한 듯한 평온한 기분이 듭니다.",
    "you feel partially absolved.": "죄가 어느 정도 용서받은 기분이 듭니다.",
    "you are surrounded by a shimmering light.": "찬란한 빛이 당신을 감쌉니다.",
    "an invisible choir sings, and you are bathed in radiance...": "보이지 않는 합창단의 노랫소리와 함께 눈부신 광채가 내려쬡니다...",
    "an invisible choir chants, and you are bathed in darkness...": "보이지 않는 불길한 영창과 함께 어둠이 내려앉습니다...",
    "blood covers the altar!": "제단이 피로 물들었습니다!",
    "suddenly a bolt of lightning strikes you!": "갑자기 하늘에서 번개가 떨어져 당신을 강타했습니다!",
    "nothing else happens.": "그 외에는 아무 일도 일어나지 않았습니다.",
    "a little dart shoots out at you!": "작은 다트가 당신을 향해 날아옵니다!",
    "an arrow shoots out at you!": "화살이 당신을 향해 날아옵니다!",
    "a cloud of gas puts you to sleep!": "가스 구름을 마시고 잠들어 버렸습니다!",
    "a trap door opens up under you!": "발밑에서 함정 문이 열렸습니다!",
    "how pitiful. isn't that the pits?": "참 딱하군요. 그야말로 구덩이 신세네요.",
    "suddenly the rolling boulder disappears!": "갑자기 굴러오던 바위가 사라졌습니다!",
    "suddenly you wake up!": "갑자기 잠에서 깨어났습니다!",
    "there's a gaping hole under you!": "발밑에 커다란 구멍이 뚫려 있습니다!",
    "pheew! that was close.": "휴! 아슬아슬했습니다.",
    "this door is broken.": "이 문은 이미 부서져 있습니다.",
    "this door is safely open.": "이 문은 안전하게 열려 있습니다.",
    "this door was not trapped.": "이 문에는 함정이 없었습니다.",
    "you are caught in a magical explosion!": "마법 폭발에 휘말렸습니다!",
    "you are covered with rust!": "몸과 장비에 녹물이 쏟아졌습니다!",
    "you are enveloped in a cloud of gas!": "가스 구름이 당신을 감쌌습니다!",
    "it passes harmlessly through you.": "해 없이 몸을 통과해 지나갔습니다.",
    "its contents fall out.": "내용물이 쏟아져 나왔습니다.",
    "no boulder was released.": "다행히 바위는 떨어지지 않았습니다.",
    "fortunately for you, no boulder was released.": "다행히 바위는 떨어지지 않았습니다.",
    "you turn to stone...": "몸이 점점 돌로 굳어 갑니다...",
    "you drown.": "물속에서 익사했습니다.",
    "you sink below the surface and die.": "수면 아래로 가라앉아 숨졌습니다.",
    "from the murky depths, a hand reaches up to bless the sword.": "깊은 물속에서 신비한 손이 떠올라 검에 축복을 내립니다!",
    "as the hand retreats, the fountain disappears!": "손이 물속으로 사라지자 분수도 자취를 감췄습니다!",
    "the fountain dries up!": "분수가 말라 버렸습니다!",
    "the fountain disappears!": "분수가 사라졌습니다!",
    "the fountain bubbles furiously for a moment, then calms.": "분수가 잠시 격렬하게 끓어오르다 잠잠해졌습니다.",
    "water sprays all over you.": "분수의 물이 사방으로 튀었습니다.",
    "water gushes forth from the overflowing fountain!": "분수에서 물이 넘쳐흘러 쏟아집니다!",
    "a wisp of vapor rises up...": "분수 위로 한 줄기 수증기가 피어오릅니다...",
    "a wisp of vapor escapes the fountain...": "분수에서 수증기가 피어오릅니다...",
    "a large bubble rises to the surface and pops.": "커다란 물방울이 수면 위로 올라와 터졌습니다.",
    "this water's no good!": "이 물은 마실 수 없을 정도로 상했습니다!",
    "this water gives you bad breath!": "이 물을 마시자 입에서 지독한 냄새가 납니다!",
    "this water contains toxic wastes!": "이 물에는 유독 물질이 섞여 있습니다!",
    "yuk, this water tastes awful.": "으악, 이 물은 끔찍한 맛이 납니다.",
    "the sink seems quite dirty.": "세면대가 상당히 더러워 보입니다.",
    "the drain seems less clogged.": "배수구가 덜 막힌 것 같습니다.",
    "wow! this makes you feel great!": "와! 온몸에 활력이 넘칩니다!",
    "a feeling of loss comes over you.": "알 수 없는 상실감이 밀려옵니다.",
    "you see an image of someone stalking you.": "누군가 당신을 뒤쫓는 환영이 보입니다.",
    "but it disappears.": "하지만 이내 사라졌습니다.",
    "but it quiets down.": "하지만 곧 잠잠해졌습니다.",
    "then it passes.": "곧 그 기운이 지나갔습니다.",
    "you feel self-knowledgeable...": "자신의 상태를 속속들이 깨닫는 기분이 듭니다...",
    "the feeling subsides.": "그 느낌이 서서히 가라앉았습니다.",
    "you spot a gem in the sparkling waters!": "반짝이는 물속에서 보석을 발견했습니다!",
    "you find a gem here!": "이곳에서 보석을 발견했습니다!",
    "you sense the presence of evil.": "사악한 기운이 느껴집니다.",
    "you feel very self-conscious.": "왠지 몹시 어색하고 부끄러운 기분이 듭니다.",
    "you feel transparent.": "몸이 투명해진 듯한 기분이 듭니다.",
    "an urge to take a bath overwhelms you.": "갑자기 목욕하고 싶은 충동이 밀려옵니다.",
    "the water is contaminated!": "분수의 물이 오염되어 있습니다!",
    "the water is foul! you gag and vomit.": "물이 역겨워 구역질이 나며 토했습니다.",
    "gaggg... this tastes like sewage! you vomit.": "으악... 하수구 물 맛이 납니다! 토했습니다.",
    "this tepid water is tasteless.": "미지근한 물이라 아무 맛도 나지 않습니다.",
    "your thirst is quenched.": "갈증이 시원하게 해소되었습니다.",
    "it seems quite tasty.": "의외로 꽤 맛있습니다.",
    "ew, what a stench!": "으악, 지독한 악취가 풍깁니다!",
    "you find a ring in the sink!": "세면대에서 반지를 발견했습니다!",
    "you sense a ring lost down the drain.": "배수구로 빠진 반지의 기운이 느껴집니다.",
    "the flow reduces to a trickle.": "물줄기가 졸졸 흐를 정도로 약해졌습니다.",
    "the pipes break! water spurts out!": "배관이 터지며 물이 뿜어져 나옵니다!",
    "you undergo a freakish metamorphosis!": "기괴한 변신을 겪었습니다!",
    "you take a sip of very cold water.": "아주 차가운 물을 한 모금 마셨습니다.",
    "you take a sip of very warm water.": "아주 따뜻한 물을 한 모금 마셨습니다.",
    "you take a sip of scalding hot water.": "펄펄 끓는 뜨거운 물을 한 모금 마셨습니다.",
    "you lost some of your gold in the fountain!": "분수에 금화 일부를 빠뜨리고 말았습니다!",
    // Synthetic world-bubble messages (formatBubbleText & worldBubbles.ts)
    "boulder won't budge": "바위가 꿈쩍도 하지 않습니다",
    "fainted — starving!": "극심한 허기로 기절했습니다!",
    "regained consciousness": "의식을 되찾았습니다",
    "several items here": "바닥에 물건 여러 개",
    "pile of items here": "바닥에 물건 더미",
    "door sticks": "문이 뻑뻑해서 열리지 않습니다",
    "door is locked": "문이 잠겨 있습니다",
    "reflected off your shield!": "방패에서 튕겨 나갔습니다!",
    "stuck in molten lava — keep struggling toward solid ground!": "용암에 빠졌습니다. 단단한 바닥으로 계속 탈출을 시도하세요!",
    "grabbed by a monster — attack or struggle to break free!": "몬스터에게 붙잡혔습니다. 공격하거나 몸부림쳐 빠져나오세요!",
    "held in place — attack or wait to break free!": "제자리에 묶였습니다. 공격하거나 기다려 빠져나오세요!",
    "held in place — attack or struggle to break free!": "제자리에 묶였습니다. 공격하거나 몸부림쳐 빠져나오세요!",
    "paralyzed — cannot move yet!": "마비 상태라 아직 움직일 수 없습니다!",
    "asleep — cannot move yet!": "잠든 상태라 아직 움직일 수 없습니다!",
    "overloaded — drop items before you can move!": "짐이 너무 무겁습니다. 물건을 버려야 움직일 수 있습니다!",
    "caught in a bear trap — keep struggling to pull free!": "곰 덫에 걸렸습니다. 계속 빠져나오려 시도하세요!",
    "stuck in a pit — keep climbing to escape!": "구덩이에 빠졌습니다. 계속 기어 올라 탈출하세요!",
    "stuck in a spiked pit — keep climbing to escape!": "가시 구덩이에 빠졌습니다. 계속 기어 올라 탈출하세요!",
    "stuck in a spider web — keep struggling to break free!": "거미줄에 갇혔습니다. 계속 뚫고 빠져나오세요!",
    "stuck in place — keep struggling to break free!": "움직일 수 없습니다. 계속 탈출을 시도하세요!",
    "trapped — keep struggling to break free!": "함정에 걸렸습니다. 계속 빠져나오려 시도하세요!",
    "you teleport across the dungeon!": "던전 다른 곳으로 순간이동했습니다!",
    "you cast the spell on yourself: nothing obvious happens.": "자신에게 주문을 시전했지만 별다른 반응이 없습니다.",
    "you zap yourself with the wand: nothing obvious happens.": "자신에게 마법봉을 발사했지만 별다른 반응이 없습니다.",
    "you cast the spell: nothing obvious happens.": "주문을 시전했지만 별다른 반응이 없습니다.",
    "you zap the wand: nothing obvious happens.": "마법봉을 발사했지만 별다른 반응이 없습니다.",
    "thwwpingg!": "휭!",
    "you knock coins all over the place!": "동전들이 사방으로 흩어졌습니다!",
    "you detect the presence of something.": "무언가의 기척이 느껴집니다.",
    "you hear crackling.": "타닥타닥 타는 소리가 들립니다.",
    "you pronounce the formula on the scroll.": "두루마리에 적힌 주문을 읊었습니다.",
    "being blind, you cannot read the mystic runes.": "실명 상태라 신비한 룬 문자를 읽을 수 없습니다.",
    "you hear neiman and marcus arguing!": "니먼과 마커스가 다투는 소리가 들립니다!",
    "this book is so dull that you can't keep your eyes open.": "이 책은 너무 지루해서 눈을 뜨고 있을 수가 없습니다.",
    "you feel rather light headed.": "머리가 다소 핑 도는 느낌이 듭니다.",
    "you feel weaker.": "몸에 힘이 빠지며 약해진 느낌이 듭니다.",
    "you must have been very observant.": "주변을 세심하게 관찰해 온 보람이 느껴집니다.",
    "you haven't been paying attention.": "요즘 주의를 기울이지 않은 탓이 느껴집니다.",
    "you must have been working on your reflexes.": "반사 신경을 꾸준히 단련해 온 보람이 느껴집니다.",
    "you haven't been working on reflexes lately.": "요즘 반사 신경 단련을 소홀히 한 탓이 느껴집니다.",
    "your hands get slimy!": "양손이 끈적한 점액으로 덮였습니다!",
    "use the command #sit to lay an egg.": "#sit 명령을 사용하면 알을 낳을 수 있습니다.",
    "you drop your gloves and weapon!": "장갑과 무기를 떨어뜨렸습니다!",
    "you are enveloped in a cloud of noxious gas!": "유독 가스 구름에 휩싸였습니다!",
    "you feel a malignant aura surround you.": "사악한 기운이 당신을 감싸는 느낌이 듭니다.",
  };

  const low = s.toLowerCase();
  if (exact[low]) return exact[low];
  if (PACK_EXACT_KO[low]) return PACK_EXACT_KO[low];

  let m: RegExpMatchArray | null;

  // Attribute gain/loss & innate intrinsic messages (attrib.c adjattrib / adjabil)
  if ((m = s.match(/^You feel (very |less )?(strong|smart|wise|agile|tough|charismatic|weak|stupid|foolish|clumsy|fragile|repulsive|stealthy|quick|slow|sensitive|healthy|perceptive|unaware|cool|warmer|warm|cooler|insulated|conductive|controlled|uncontrolled|hardy|awake|tired)!$/i))) {
    const mod = (m[1] || "").trim().toLowerCase();
    const attr = m[2].toLowerCase();
    const veryMap: Record<string, string> = {
      strong: "힘이 넘쳐흐르는 기분이 듭니다!",
      smart: "머리가 눈부시게 명석해진 기분이 듭니다!",
      wise: "깊은 지혜가 솟아나는 기분이 듭니다!",
      agile: "몸이 깃털처럼 민첩해진 기분이 듭니다!",
      tough: "몸이 강철처럼 단단해진 기분이 듭니다!",
      charismatic: "압도적인 카리스마가 넘치는 기분이 듭니다!",
      weak: "몸에서 힘이 쭉 빠져 매우 약해진 기분이 듭니다!",
      stupid: "머리가 멍해져 몹시 둔해진 기분이 듭니다!",
      foolish: "몹시 어리석어진 기분이 듭니다!",
      clumsy: "몸이 몹시 둔하고 서툴러진 기분이 듭니다!",
      fragile: "몸이 몹시 연약해진 기분이 듭니다!",
      repulsive: "매력이 크게 떨어져 몹시 추해진 기분이 듭니다!",
    };
    const baseMap: Record<string, string> = {
      strong: "힘이 한층 강해진 기분이 듭니다!",
      smart: "머리가 한층 똑똑해진 기분이 듭니다!",
      wise: "지혜가 한층 깊어진 기분이 듭니다!",
      agile: "몸이 한층 민첩해진 기분이 듭니다!",
      tough: "체력이 한층 강인해진 기분이 듭니다!",
      charismatic: "매력과 카리스마가 한층 높아진 기분이 듭니다!",
      weak: "힘이 빠지며 약해진 기분이 듭니다!",
      stupid: "머리가 둔해진 기분이 듭니다!",
      foolish: "어리석어진 기분이 듭니다!",
      clumsy: "몸놀림이 둔하고 서툴러진 기분이 듭니다!",
      fragile: "몸이 연약해진 기분이 듭니다!",
      repulsive: "매력이 떨어져 흉해진 기분이 듭니다!",
      stealthy: "발소리가 은밀해진 기분이 듭니다!",
      quick: "몸이 한층 빨라진 기분이 듭니다!",
      slow: "몸이 느려진 기분이 듭니다!",
      sensitive: "위험을 감지하는 감각이 예민해진 기분이 듭니다!",
      healthy: "몸이 한층 건강해진 기분이 듭니다!",
      perceptive: "관찰력이 예리해진 기분이 듭니다!",
      unaware: "주변 감각이 무뎌진 기분이 듭니다!",
      cool: "화염에 강해진 듯 서늘한 기분이 듭니다!",
      warmer: "화염 저항이 사라지며 열기가 느껴집니다!",
      warm: "추위에 강해진 듯 따뜻한 기분이 듭니다!",
      cooler: "냉기 저항이 사라지며 한기가 느껴집니다!",
      insulated: "전격에 강해진 듯 절연된 기분이 듭니다!",
      conductive: "전격 저항이 사라져 감전에 취약해진 기분이 듭니다!",
      controlled: "순간이동을 제어할 수 있을 듯한 기분이 듭니다!",
      uncontrolled: "순간이동 제어력을 잃은 기분이 듭니다!",
      hardy: "독에 강해진 듯 강건한 기분이 듭니다!",
      awake: "정신이 맑아져 잠들지 않을 기분이 듭니다!",
      tired: "수면 저항이 사라지며 피로가 밀려옵니다!",
    };
    const lessMap: Record<string, string> = {
      stealthy: "은신 감각이 무뎌진 기분이 듭니다!",
      quick: "몸놀림이 전보다 느려진 기분이 듭니다!",
      sensitive: "위험 감지 감각이 무뎌진 기분이 듭니다!",
      healthy: "건강 기운이 약해진 기분이 듭니다!",
      perceptive: "관찰력이 전보다 무뎌진 기분이 듭니다!",
      cool: "화염 저항이 약해진 기분이 듭니다!",
      warm: "냉기 저항이 약해진 기분이 듭니다!",
      insulated: "전격 저항이 약해진 기분이 듭니다!",
      controlled: "순간이동 제어력이 약해진 기분이 듭니다!",
      hardy: "강건함이 전보다 약해진 기분이 듭니다!",
      awake: "정신이 전보다 흐려진 기분이 듭니다!",
    };
    if (mod === "very" && veryMap[attr]) return veryMap[attr];
    if (mod === "less" && lessMap[attr]) return lessMap[attr];
    if (baseMap[attr]) return baseMap[attr];
  }
  if ((m = s.match(/^You're (currently|already) as (strong|smart|wise|agile|tough|charismatic|weak|stupid|foolish|clumsy|fragile|repulsive) as you can get\.$/i))) {
    const when = m[1].toLowerCase() === "currently" ? "현재" : "이미";
    const capMap: Record<string, string> = {
      strong: "힘이",
      smart: "지능이",
      wise: "지혜가",
      agile: "민첩이",
      tough: "건강이",
      charismatic: "매력이",
      weak: "힘이 최저치에",
      stupid: "지능이 최저치에",
      foolish: "지혜가 최저치에",
      clumsy: "민첩이 최저치에",
      fragile: "건강이 최저치에",
      repulsive: "매력이 최저치에",
    };
    const lowAttr = m[2].toLowerCase();
    const isMin = /^(weak|stupid|foolish|clumsy|fragile|repulsive)$/.test(lowAttr);
    return isMin
      ? `${when} ${capMap[lowAttr]} 도달해 더 떨어지지 않습니다.`
      : `${when} ${capMap[lowAttr]} 최대치에 도달해 더 오르지 않습니다.`;
  }
  if ((m = s.match(/^Your innate (strength|intelligence|wisdom|dexterity|constitution|charisma) has (improved|declined)\.$/i))) {
    const statKo: Record<string, string> = {
      strength: "힘",
      intelligence: "지능",
      wisdom: "지혜",
      dexterity: "민첩",
      constitution: "건강",
      charisma: "매력",
    };
    const dir = m[2].toLowerCase() === "improved" ? "향상되었습니다" : "저하되었습니다";
    return `타고난 ${withJosa(statKo[m[1].toLowerCase()] || m[1], "이/가")} ${dir}.`;
  }

  // Replay & HUD synthetic captions ("Entered Dlvl:15", "Critical HP (34/156)!", "Clutch recovery (20 → 136 HP)!")
  if ((m = s.match(/^Entered (.+)$/i))) {
    return `${translateLevelDescKo(m[1])} 입장`;
  }
  if ((m = s.match(/^Critical HP \((\d+)\/(\d+)\)!$/i))) {
    return `치명적 체력 위험 (${m[1]}/${m[2]})!`;
  }
  if ((m = s.match(/^Clutch recovery \((\d+)\s*→\s*(\d+) HP\)!$/i))) {
    return `극적인 체력 회복 (${m[1]} → ${m[2]} HP)!`;
  }
  // Farlook & travel-target status lines ("unexplored area (no travel path)", "(northwest): corridor.")
  if ((m = s.match(/^(.+?)\s*\((no travel path|invalid target)\)$/i))) {
    const suffix = m[2].toLowerCase() === "no travel path" ? "이동 경로 없음" : "잘못된 대상";
    return `${translateTerrainNameKo(translateItemNameKo(m[1]))} (${suffix})`;
  }
  if ((m = s.match(/^\(([^)]+)\):\s*(.+?)\.?$/))) {
    const dirKo = m[1]
      .replace(/northwest/gi, "북서")
      .replace(/northeast/gi, "북동")
      .replace(/southwest/gi, "남서")
      .replace(/southeast/gi, "남동")
      .replace(/north/gi, "북")
      .replace(/south/gi, "남")
      .replace(/east/gi, "동")
      .replace(/west/gi, "서");
    const rawDesc = m[2].trim();
    const terrKo = translateTerrainNameKo(rawDesc);
    const monKo = terrKo !== rawDesc ? terrKo : translateMonsterNameKo(rawDesc);
    const finalKo = monKo !== rawDesc ? monKo : translateItemNameKo(rawDesc);
    return `(${dirKo}): ${finalKo}`;
  }
  if (TERRAIN_KO[low]) {
    return TERRAIN_KO[low];
  }

  // Generic "You don't have anything (else) to X." & "That is a silly thing to X."
  if ((m = s.match(/^You don't have anything to dip (.+?) into\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 담글 곳이 없습니다.`;
  }
  if ((m = s.match(/^You don't have anything( else)? to (.+?)\.$/i))) {
    const verbMap: Record<string, string> = {
      eat: "먹을",
      drink: "마실",
      read: "읽을",
      zap: "발사할",
      wear: "입을",
      "put on": "착용할",
      wield: "장착할",
      "use or apply": "사용할",
      throw: "던질",
      drop: "버릴",
      rub: "문지를",
      dip: "담글",
      invoke: "발동할",
      fire: "발사할",
      ready: "준비할",
      sacrifice: "제물로 바칠",
      charge: "충전할",
      identify: "감정할",
    };
    const vKo = verbMap[m[2].toLowerCase()] || m[2];
    return `${m[1] ? "더 이상 " : ""}${vKo} 물건이 없습니다.`;
  }
  if ((m = s.match(/^That is a silly thing to (.+?)\.$/i))) {
    const verbMap: Record<string, string> = {
      read: "읽기",
      drink: "마시기",
      eat: "먹기",
      wear: "입기",
      "put on": "착용하기",
      zap: "발사하기",
      invoke: "발동하기",
      wield: "장착하기",
      rub: "문지르기",
      "write on": "글씨 쓰기",
    };
    const vKo = verbMap[m[1].toLowerCase()] || m[1];
    return `그것은 ${vKo}에 알맞지 않습니다.`;
  }

  // Spellbook study & learning
  if ((m = s.match(/^You know "([^"]+)" quite well already\.$/i))) {
    const spKo = ITEM_BASE_KO[`spellbook of ${m[1].toLowerCase()}`]?.replace(/의 마법서$/, "") || m[1];
    return `"${spKo}" 주문은 이미 충분히 잘 알고 있습니다.`;
  }
  if ((m = s.match(/^You learn the "([^"]+)" spell\.$/i))) {
    const spKo = ITEM_BASE_KO[`spellbook of ${m[1].toLowerCase()}`]?.replace(/의 마법서$/, "") || m[1];
    return `"${spKo}" 주문을 익혔습니다!`;
  }
  if ((m = s.match(/^You flip through the pages of (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateItemNameKo(m[1])}의 페이지를 넘겨 봅니다.`;
  }
  if ((m = s.match(/^You aren't wielding (?:a|an) (.+?),\s+so you throw your (.+?) by hand\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 들고 있지 않아 ${withJosa(translateItemNameKo(m[2]), "을/를")} 손으로 던졌습니다.`;
  }
  if ((m = s.match(/^You stop eating (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateItemNameKo(m[1])} 먹기를 멈췄습니다.`;
  }
  if ((m = s.match(/^Your (.+?) remains readied\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 화살통에 그대로 준비되어 있습니다.`;
  }
  if ((m = s.match(/^Unknown direction:\s*'([^']+)'(?:\s*\(([^)]+)\))?\.?$/i))) {
    return m[2] && /aborted/i.test(m[2])
      ? `잘못된 방향 입력 '${m[1]}' (취소됨)`
      : `잘못된 방향 입력: '${m[1]}'`;
  }
  if ((m = s.match(/^Can't find dungeon feature '([^']+)'\.$/i))) {
    return `이 층에서 '${m[1]}' 지형을 찾을 수 없습니다.`;
  }

  // Rays, bolts, teleports, boss movement, and monster misc actions
  if ((m = s.match(/^The (death ray|bolt of lightning|bolt of fire|bolt of cold|sleep ray|magic missile)\s+(hits you|whizzes by you|bounces)!$/i))) {
    const rayMap: Record<string, string> = {
      "death ray": "죽음의 광선",
      "bolt of lightning": "번개 광선",
      "bolt of fire": "화염 광선",
      "bolt of cold": "냉기 광선",
      "sleep ray": "수면 광선",
      "magic missile": "마법 화살",
    };
    const rKo = rayMap[m[1].toLowerCase()] || m[1];
    const act =
      m[2].toLowerCase() === "hits you"
        ? "당신을 명중했습니다!"
        : m[2].toLowerCase() === "bounces"
          ? "벽에 반사되어 튕겨 나갑니다!"
          : "당신 곁을 아슬아슬하게 스쳐 지나갔습니다!";
    return `${withJosa(rKo, "이/가")} ${act}`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(is caught in|evades) (?:a |your )?bear trap!$/i))) {
    const verb = m[2].toLowerCase() === "evades" ? "곰 덫을 피했습니다!" : "곰 덫에 걸렸습니다!";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${verb}`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+is caught in (?:a |your |the )?spider web([.!])?$/i))) {
    const punct = m[2] === "." ? "." : "!";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 거미줄에 걸렸습니다${punct}`;
  }
  if (/^You (?:stumble|fly|float|crawl|slither|swim|walk) into (?:a |your )?spider web!$/i.test(s)) {
    return "거미줄에 걸려들었습니다!";
  }
  if (/^You are caught by (?:a |your )?spider web!$/i.test(s)) {
    return "거미줄에 붙잡혔습니다!";
  }
  if (/^You tear through (?:a |your )?(?:spider )?web!$/i.test(s)) {
    return "거미줄을 찢고 지나갔습니다!";
  }
  if (/^You flow through (?:a |your )?spider web\.$/i.test(s)) {
    return "거미줄 사이를 유유히 통과했습니다.";
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+tears through (?:a |your )?(?:spider )?web!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 거미줄을 찢고 지나갔습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+flows through (?:a |your )?spider web\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 거미줄 사이를 통과했습니다.`;
  }
  if ((m = s.match(/^(You are|(?:The |A |An )?.+? is) caught in (?:the |a |an )?(.+?)!$/i))) {
    const blastMap: Record<string, string> = {
      "tower of flame": "화염 기둥",
      "fireball": "화염구",
      "magical explosion": "마법 폭발",
      "fiery explosion": "화염 폭발",
      "frosty explosion": "냉기 폭발",
      "shocking explosion": "전격 폭발",
      "explosion": "폭발",
      "blast of frost": "냉기 폭발",
      "shower of sparks": "전격 폭발",
      "poisonous cloud": "독구름",
      "stinking cloud": "악취 독구름",
    };
    const bKo = blastMap[m[2].toLowerCase()] || translateTerrainNameKo(m[2]);
    if (/^you are$/i.test(m[1])) {
      return `${bKo}에 휩싸였습니다!`;
    }
    const mon = m[1].replace(/\s+is$/i, "");
    return `${withJosa(translateMonsterNameKo(mon), "이/가")} ${bKo}에 휩싸였습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+is killed by (?:the |a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${translateItemNameKo(m[2])}에 맞아 쓰러졌습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+vanishes and reappears (farther away|close by|next to you)\.?$/i))) {
    const where =
      m[2].toLowerCase() === "farther away"
        ? "멀리"
        : m[2].toLowerCase() === "next to you"
          ? "바로 옆에"
          : "가까이에";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 사라졌다가 ${where} 다시 나타났습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+vanishes!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 순간이동해 사라졌습니다!`;
  }
  if ((m = s.match(/^Reached Experience Level (\d+)!$/i))) {
    return `경험치 레벨 ${m[1]} 달성!`;
  }
  if ((m = s.match(/^Unavailable command '([^']+)'\.$/i))) {
    return `'${m[1]}' 명령은 사용할 수 없습니다.`;
  }
  if ((m = s.match(/^Your (.+?) (?:is|are) welded to your hand!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 저주에 걸려 손에 들러붙었습니다!`;
  }
  if ((m = s.match(/^You don't have the strength to break your (.+?)!$/i))) {
    return `힘이 부족해 ${withJosa(translateItemNameKo(m[1]), "을/를")} 부러뜨릴 수 없습니다!`;
  }
  if ((m = s.match(/^You cannot escape from (?:the |a |an )?(.+?)!$/i))) {
    return `${translateMonsterNameKo(m[1])}에게서 빠져나올 수 없습니다!`;
  }
  if ((m = s.match(/^You pull free from (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateMonsterNameKo(m[1])}에게서 빠져나왔습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+disintegrates([.!])?$/i))) {
    const punct = m[2] === "." ? "." : "!";
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 바스라져 사라졌습니다${punct}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+turns to dust\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 가루가 되어 사라졌습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+is turned to stone!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 돌로 굳어 석화되었습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+doesn't seem to move!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "은/는")} 꼼짝도 하지 않습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+is destroyed!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 파괴되었습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+resists!$/i))) {
    return `${withJosa(translateItemNameKo(translateMonsterNameKo(m[1])), "이/가")} 저항했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+drinks (.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateItemNameKo(m[2]), "을/를")} 마셨습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+seems more experienced\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 더 강해진 듯 보입니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+throws (.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateItemNameKo(m[2]), "을/를")} 던졌습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+wields (.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateItemNameKo(m[2]), "을/를")} 무기로 들었습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(?:suddenly\s+)?appears (close by|next to you)!$/i))) {
    const adv = /suddenly/i.test(s) ? "갑자기 " : "";
    const where = m[2].toLowerCase() === "next to you" ? "바로 옆에" : "가까이에";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${adv}${where} 나타났습니다!`;
  }
  if ((m = s.match(/^Suddenly, (?:the |a |an |your )?(.+?)\s+(falls through a trap door|falls into a hole|disappears out of sight)\.$/i))) {
    const mon = withJosa(translateMonsterNameKo(m[1]), "이/가");
    const ev = m[2].toLowerCase();
    if (ev === "falls through a trap door") return `갑자기 ${mon} 함정 문 아래로 떨어졌습니다.`;
    if (ev === "falls into a hole") return `갑자기 ${mon} 구멍 속으로 떨어졌습니다.`;
    return `갑자기 ${mon} 시야에서 사라졌습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+suddenly disappears!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 갑자기 사라졌습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+seems (very )?disoriented(?: for a moment)?\.$/i))) {
    const very = m[2] ? "크게 " : "";
    const moment = /for a moment/i.test(s) ? "잠시 " : "";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${moment}방향 감각을 ${very}잃은 듯합니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+seems to shimmer for a moment\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 잠시 아른거리며 흔들립니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+shudders for a moment\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 잠시 몸을 떨었습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+seems to be yanked down!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 아래로 잡아당겨지는 듯합니다!`;
  }
  if ((m = s.match(/^A trap door opens, but (?:the |a |an |your )?(.+?)\s+doesn't fall through\.$/i))) {
    return `함정 문이 열렸지만 ${withJosa(translateMonsterNameKo(m[1]), "은/는")} 떨어지지 않았습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+doesn't fall (?:through the hole|into the pit)\.$/i))) {
    const dest = /pit/i.test(s) ? "구덩이에 빠지지" : "구멍으로 떨어지지";
    return `${withJosa(translateMonsterNameKo(m[1]), "은/는")} ${dest} 않았습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(falls|is dragged) into (?:a |your )?pit!$/i))) {
    const verb = m[2].toLowerCase() === "falls" ? "구덩이에 빠졌습니다!" : "구덩이로 끌려 들어갔습니다!";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${verb}`;
  }
  if (/^(?:A|Your) bear trap closes harmlessly (?:through|over) you\.$/i.test(s)) {
    return "곰 덫이 당신을 해치지 못하고 헛물었습니다.";
  }
  if ((m = s.match(/^(?:A|Your) bear trap closes on your (.+?)!$/i))) {
    const partMap: Record<string, string> = {
      foot: "발",
      paw: "앞발",
      hoof: "발굽",
      claw: "발톱",
      leg: "다리",
    };
    const part = partMap[m[1].toLowerCase()] ?? m[1];
    return `곰 덫이 당신의 ${withJosa(part, "을/를")} 물었습니다!`;
  }
  if (/^(?:A|Your) pit (?:\S+ )?opens up under you!$/i.test(s)) {
    return "발밑에서 구덩이가 열렸습니다!";
  }
  if ((m = s.match(/^You escape (?:a |an |your |the )?(.+?)\.$/i))) {
    return `${withJosa(translateTerrainNameKo(m[1]), "을/를")} 피해 지나갔습니다.`;
  }
  if ((m = s.match(/^You (?:step|fly|float|glide|walk|slither|crawl|swim) over (?:a |an |your |the )?(.+?)\.$/i))) {
    return `${withJosa(translateTerrainNameKo(m[1]), "을/를")} 무사히 넘어 지나갔습니다.`;
  }
  if ((m = s.match(/^You (fall|fly) down a (very )?(deep )?shaft!$/i))) {
    const depthAdj = m[2] && m[3] ? "매우 깊은 " : m[3] ? "깊은 " : "";
    const verb = m[1].toLowerCase() === "fly" ? "날아 내려갔습니다!" : "떨어졌습니다!";
    return `${depthAdj}수직 통로 아래로 ${verb}`;
  }
  if ((m = s.match(/^You (swoop|deliberately drop) down (through the trap door|into the gaping hole)!$/i))) {
    const dest = /trap door/i.test(m[2]) ? "함정 문 아래로" : "커다란 구멍 아래로";
    const verb = m[1].toLowerCase() === "swoop" ? "날아 내려갔습니다!" : "몸을 던졌습니다!";
    return `${dest} ${verb}`;
  }
  if (/^The hole in the .+ above you closes up\.$/i.test(s)) {
    return "머리 위 천장의 구멍이 닫혔습니다.";
  }
  if ((m = s.match(/^Unknown command '(.+?)'\.$/i))) {
    return `알 수 없는 명령 '${m[1]}'입니다.`;
  }
  if ((m = s.match(/^'(.+?)' prefix has no effect for the (.+?) command\.$/i))) {
    return `'${m[1]}' 접두사는 ${m[2]} 명령에 효과가 없습니다.`;
  }
  if ((m = s.match(/^Wait!\s+There's (?:a |an )?(.+?) there you can't see!$/i))) {
    const what = m[1].trim().toLowerCase() === "something" ? "무언가" : translateMonsterNameKo(m[1]);
    return `잠깐! 보이지 않는 ${withJosa(what, "이/가")} 거기에 있습니다!`;
  }
  if (/^Wait!\s+There's a hidden monster there!$/i.test(s)) {
    return "잠깐! 거기에 몬스터가 숨어 있습니다!";
  }
  if ((m = s.match(/^Wait!\s+There's (?:a |an )?(.+?) hiding under (.+?)!$/i))) {
    const who = m[1].trim().toLowerCase() === "something" ? "무언가" : translateMonsterNameKo(m[1]);
    return `잠깐! ${translateItemNameKo(m[2])} 아래에 ${withJosa(who, "이/가")} 숨어 있습니다!`;
  }
  if ((m = s.match(/^(?:Wait!\s+)?That (.+?) is really (?:a |an )?(.+?)!$/i))) {
    const lead = /^Wait!/i.test(s) ? "잠깐! " : "";
    const disguise = translateItemNameKo(translateTerrainNameKo(m[1]));
    return `${lead}저 ${withJosa(disguise, "은/는")} 사실 ${translateMonsterNameKo(m[2])}입니다!`;
  }
  if ((m = s.match(/^Wait!\s+That's (?:a |an )?(.+?)!$/i))) {
    return `잠깐! 그건 ${translateMonsterNameKo(m[1])}입니다!`;
  }
  if (/^A gush of water hits you!$/i.test(s)) {
    return "물줄기가 당신에게 쏟아졌습니다!";
  }
  if ((m = s.match(/^A gush of water hits you on the (.+?)!$/i))) {
    const partMap: Record<string, string> = { head: "머리", skull: "머리", helmet: "투구", face: "얼굴" };
    return `물줄기가 당신의 ${partMap[m[1].toLowerCase()] || m[1]}에 쏟아졌습니다!`;
  }
  if ((m = s.match(/^A gush of water hits your (left|right) (.+?)!$/i))) {
    const side = m[1].toLowerCase() === "left" ? "왼" : "오른";
    const partMap: Record<string, string> = { arm: "팔", wing: "날개", foreleg: "앞다리", tentacle: "촉수" };
    return `물줄기가 당신의 ${side}${partMap[m[2].toLowerCase()] || m[2]}에 쏟아졌습니다!`;
  }
  if ((m = s.match(/^A gush of water hits (?:the |a |an |your )?(.+?) on the (.+?)!$/i))) {
    const partMap: Record<string, string> = { head: "머리", skull: "머리", face: "얼굴" };
    return `물줄기가 ${translateMonsterNameKo(m[1])}의 ${partMap[m[2].toLowerCase()] || m[2]}에 쏟아졌습니다!`;
  }
  if ((m = s.match(/^A gush of water hits (?:the |a |an |your )?(.+?)'s? (left|right) (.+?)!$/i))) {
    const side = m[2].toLowerCase() === "left" ? "왼" : "오른";
    const partMap: Record<string, string> = { arm: "팔", wing: "날개", foreleg: "앞다리", tentacle: "촉수" };
    return `물줄기가 ${translateMonsterNameKo(m[1])}의 ${side}${partMap[m[3].toLowerCase()] || m[3]}에 쏟아졌습니다!`;
  }
  if ((m = s.match(/^A gush of water hits (?:the |a |an |your )?(.+?)!$/i))) {
    return `물줄기가 ${translateMonsterNameKo(m[1])}에게 쏟아졌습니다!`;
  }
  if (/^You are stuck in the .+\.$/i.test(s)) {
    return "바닥에 단단히 끼어 갇혀 있습니다.";
  }
  if (/^You (?:crawl|ride|climb|fly|float|struggle against the air currents and float) (?:to the edge of|from) the (?:spiked )?pit\.$/i.test(s)) {
    return "구덩이에서 빠져나왔습니다.";
  }
  if ((m = s.match(/^You blow bubbles through (.+?)\.$/i))) {
    return `${translateItemNameKo(m[1])}로 물방울을 불었습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+shifts location\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 위치를 옮겼습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+appears\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 나타났습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+disappears\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 사라졌습니다.`;
  }
  if ((m = s.match(/^You hear (?:a |an )?([A-G](?:[#b])?\s+note|note)?\s*squeak (nearby|in the distance)\.$/i))) {
    const where = m[2].toLowerCase() === "nearby" ? "가까이에서" : "멀리서";
    const noteM = m[1]?.match(/^([A-G](?:[#b])?)/i);
    return noteM
      ? `${where} ${noteM[1].toUpperCase()}음으로 삐걱거리는 소리가 들립니다.`
      : `${where} 삐걱거리는 소리가 들립니다.`;
  }
  if ((m = s.match(/^A board beneath you squeaks\s+(?:(?:a |an )?([A-G](?:[#b])?)\s+note\s+)?loudly\.$/i))) {
    return m[1]
      ? `발밑의 널빤지가 ${m[1].toUpperCase()}음으로 크게 삐걱거렸습니다.`
      : "발밑의 널빤지가 크게 삐걱거렸습니다.";
  }
  if ((m = s.match(/^A board beneath (?:the |a |an |your )?(.+?) squeaks\s+(?:(?:a |an )?([A-G](?:[#b])?)\s+note\s+)?loudly\.$/i))) {
    const mon = translateMonsterNameKo(m[1]);
    return m[2]
      ? `${mon} 발밑의 널빤지가 ${m[2].toUpperCase()}음으로 크게 삐걱거렸습니다.`
      : `${mon} 발밑의 널빤지가 크게 삐걱거렸습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+stops momentarily and appears to cringe\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 잠시 멈춰 서서 움찔합니다.`;
  }
  if (/^The book explodes(?:\s+in a shower of sparks)?, but you are unharmed!$/i.test(s)) {
    return "마법서가 폭발했지만 당신은 다치지 않았습니다!";
  }
  if (/^As you read the book, it explodes(?:\s+in a shower of sparks)? in your .+?!/i.test(s)) {
    return "마법서를 읽는 순간 눈앞에서 폭발했습니다!";
  }
  if ((m = s.match(/^You know "([^"]+)" quite well already\.$/i))) {
    return `"${translateSpellNameKo(m[1])}" 주문은 이미 충분히 잘 알고 있습니다.`;
  }
  if (/^You see (?:a |the |some )?gas clouds? dissipate\.$/i.test(s)) {
    return "가스 구름이 흩어지는 것이 보입니다.";
  }
  if ((m = s.match(/^Standing on (.+)$/i))) {
    return `${translateTerrainNameKo(m[1])} 위에 서 있음`;
  }
  if ((m = s.match(/^Resting \((\d+) turns?\)(?:\.\.\.|…)?$/i))) {
    return `휴식 중 (${m[1]}턴)…`;
  }
  if ((m = s.match(/^(Dlvl:\d+|Home \d+|Minetown|Mine's End|Oracle|Sokoban|Medusa|Castle|Valley of the Dead|Orcus-town|Vlad's Tower|Wizard's Tower|Moloch's Sanctum|Plane of \w+|Astral Plane|Fort Ludios)\s*·\s*(.+)$/i))) {
    return `${translateLevelDescKo(m[1])} · ${translateHeroTitleKo(m[2])}`;
  }
  if ((m = s.match(/^(.+?[.!])\s+(Blessed|Cursed|Uncursed)\s+(.+)$/i))) {
    const leadKo = translateEngineMessageKo(m[1], _depth + 1);
    const bucKo = m[2].toLowerCase() === "blessed" ? "축복받은" : m[2].toLowerCase() === "cursed" ? "저주받은" : "일반";
    return `${leadKo} ${bucKo} ${translateItemNameKo(m[3])}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(?:swings|thrusts|slashes|stabs|strikes|bashes|clubs|whips|hacks) (?:his|her|its) (.+?)(?:\s+at (?:the |a |an |your )?(.+?))?[!.]$/i))) {
    const subj = translateMonsterNameKo(m[1]);
    const wep = translateItemNameKo(m[2]);
    if (m[3]) {
      return `${withJosa(subj, "이/가")} ${translateMonsterNameKo(m[3])}에게 ${withJosa(wep, "을/를")} 휘둘렀습니다.`;
    }
    return `${withJosa(subj, "이/가")} ${withJosa(wep, "을/를")} 휘둘렀습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+yelps!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 낑낑거리며 비명을 지릅니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+jumps,\s+nimbly evading your kick\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 날렵하게 뛰어올라 발차기를 피했습니다.`;
  }
  if ((m = s.match(/^Welcome to ([^']+)'s treasure zoo!$/i))) {
    return `${m[1]}의 보물 동물원에 오신 것을 환영합니다!`;
  }
  if ((m = s.match(/^(.+?) needs food,\s*badly!$/i))) {
    return "식량이 절실히 필요합니다!";
  }

  // Context-bubble subtitles ("Hostile · Distance 3", "Distance 2", etc.)
  if ((m = s.match(/^Distance (\d+)$/i))) {
    return `거리 ${m[1]}칸`;
  }
  if ((m = s.match(/^(Hostile|Friendly companion|Hazard|Container|Statue|Item)\s*·\s*Distance (\d+)$/i))) {
    const tagMap: Record<string, string> = {
      hostile: "적대",
      "friendly companion": "아군 동료",
      hazard: "위험",
      container: "보관함",
      statue: "석상",
      item: "아이템",
    };
    return `${tagMap[m[1].toLowerCase()] || m[1]} · 거리 ${m[2]}칸`;
  }

  // Welcome / restore banner
  if ((m = s.match(/^(?:Velkommen|Welcome|Aloha|Greetings|Hello|Salutations|Konnichi wa|Hail|Shalom)\s+([^,!]+),?\s+welcome back to NetHack!?$/i))) {
    return `${m[1]}님, 다시 돌아오신 것을 환영합니다!`;
  }
  if ((m = s.match(/^(?:Velkommen|Welcome|Aloha|Greetings|Hello|Salutations|Konnichi wa|Hail|Shalom)\s+([^,!]+),\s+the\s+[^,]+,\s+welcome back to NetHack!?$/i))) {
    return `${m[1]}님, 다시 돌아오신 것을 환영합니다!`;
  }
  if ((m = s.match(/^(?:Velkommen|Welcome|Aloha|Greetings|Hello|Salutations|Konnichi wa|Hail|Shalom)\s+([^,!]+),?\s+welcome to NetHack!\s+You are a (.+)\.$/i))) {
    return `${m[1]}님, NetHack의 세계에 오신 것을 환영합니다!`;
  }

  // Synthetic combat & silent-zap world bubbles (formatBubbleText & describeSilentZapOutcome)
  if ((m = s.match(/^Slain (?:the |a |an )?(.+?)!?$/i))) {
    return `${translateMonsterNameKo(m[1])} 처치!`;
  }
  if ((m = s.match(/^Hit (?:the |a |an )?(.+?)!?$/i))) {
    return `${translateMonsterNameKo(m[1])} 명중!`;
  }
  if ((m = s.match(/^(.+?)\s+(?:(just|barely)\s+)?missed$/i))) {
    const adv = m[2] ? " 아슬아슬하게" : "";
    return `${translateMonsterNameKo(m[1])} 공격${adv} 빗나감`;
  }
  if ((m = s.match(/^(?:A|An)\s+(.+?)\s+suddenly appears!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 갑자기 나타났습니다!`;
  }
  if ((m = s.match(/^(\d+)\s+monsters suddenly appear!$/i))) {
    return `몬스터 ${m[1]}마리가 갑자기 나타났습니다!`;
  }
  if ((m = s.match(/^You (cast the spell|zap the wand):\s+(?:a|an)\s+(.+?)\s+streaks out and fades\.$/i))) {
    const lead = /cast/i.test(m[1]) ? "주문을 시전했습니다:" : "마법봉을 발사했습니다:";
    return `${lead} 광선이 뻗어 나간 뒤 사라졌습니다.`;
  }

  // Combat: player hits / misses / kills
  if ((m = s.match(/^You kill (?:the |a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 처치했습니다!`;
  }
  if ((m = s.match(/^You destroy (?:the |a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 파괴했습니다!`;
  }
  if ((m = s.match(/^You hit (?:the |a |an )?(.+?)([!.])$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 명중시켰습니다${m[2]}`;
  }
  if ((m = s.match(/^You barely miss (?:the |a |an )?(.+?)[!.]?$/i))) {
    return `${translateMonsterNameKo(m[1])} 공격이 아슬아슬하게 빗나갔습니다.`;
  }
  if ((m = s.match(/^You miss (?:the |a |an )?(.+?)[!.]?$/i))) {
    return `${translateMonsterNameKo(m[1])} 공격이 빗나갔습니다.`;
  }
  if ((m = s.match(/^You swing (.+?) through thin air\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 허공에 휘둘렀습니다.`;
  }
  if ((m = s.match(/^You cannot (dig|chop|cut) thin air\.$/i))) {
    return "허공은 팔 수 없습니다.";
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+doesn't seem harmed\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "은/는")} 전혀 다치지 않은 듯합니다.`;
  }
  if ((m = s.match(/^The fire doesn't seem to burn (?:the |a |an )?(.+?)!$/i))) {
    return `화염이 ${translateMonsterNameKo(m[1])}에게 통하지 않습니다!`;
  }
  if ((m = s.match(/^The frost doesn't seem to chill (?:the |a |an )?(.+?)!$/i))) {
    return `냉기가 ${translateMonsterNameKo(m[1])}에게 통하지 않습니다!`;
  }
  if ((m = s.match(/^The poison doesn't seem to affect (?:the |a |an )?(.+?)\.$/i))) {
    return `독이 ${translateMonsterNameKo(m[1])}에게 통하지 않습니다.`;
  }
  if ((m = s.match(/^You strike (?:the |a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 강타했습니다!`;
  }
  if ((m = s.match(/^You bash (?:the |a |an )?(.+?)[!.]$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 강하게 내리쳤습니다!`;
  }
  if ((m = s.match(/^You now wield (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 무기로 장착했습니다.`;
  }
  if ((m = s.match(/^You begin bashing monsters with your (.+?)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "으로/로")} 몬스터를 내리치기 시작합니다.`;
  }
  if ((m = s.match(/^You shoot (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 발사했습니다.`;
  }
  if ((m = s.match(/^You are hit by (.+?)[!.]$/i))) {
    return `${translateItemNameKo(m[1])}에 맞았습니다!`;
  }

  // Combat: monster-vs-monster (pets & conflict) — must run before monster-vs-you catch-all!
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(kills|destroys)\s+(?:the |a |an |your )?(.+?)([!.])$/i)) && !/^(?:you|again|you again)$/i.test(m[3])) {
    const subj = /^your\s/i.test(s) ? `동료 ${translateMonsterNameKo(m[1])}` : translateMonsterNameKo(m[1]);
    const verb = m[2].toLowerCase() === "destroys" ? "파괴했습니다" : "처치했습니다";
    return `${withJosa(subj, "이/가")} ${withJosa(translateMonsterNameKo(m[3]), "을/를")} ${verb}${m[4]}`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(just misses|barely misses|misses|miss)\s+(?:the |a |an |your )?(.+?)[!.]$/i)) && !/^(?:you|again|you again)$/i.test(m[3])) {
    const rawSubj = m[1];
    const monSubj = translateMonsterNameKo(rawSubj);
    const subjKo = monSubj !== rawSubj.replace(/^(?:the|a|an|your)\s+/i, "") ? monSubj : translateItemNameKo(rawSubj);
    const subj = /^your\s/i.test(s) ? `동료 ${subjKo}` : subjKo;
    const adv = /just|barely/i.test(m[2]) ? "아슬아슬하게 " : "";
    return `${withJosa(subj, "이/가")} ${translateMonsterNameKo(m[3])} 공격에 ${adv}빗나갔습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+hits the (floor|ground|wall|door|ceiling|water|lava)\.?$/i))) {
    const rawSubj = m[1];
    const monSubj = translateMonsterNameKo(rawSubj);
    const subjKo = /[\uAC00-\uD7A3]/.test(monSubj) ? monSubj : translateItemNameKo(rawSubj);
    const surfMap: Record<string, string> = {
      floor: "바닥",
      ground: "지면",
      wall: "벽",
      door: "문",
      ceiling: "천장",
      water: "물",
      lava: "용암",
    };
    const surf = surfMap[m[2].toLowerCase()] || translateTerrainNameKo(m[2]);
    return `${withJosa(subjKo, "이/가")} ${surf}에 부딪혔습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(hits|bites|claws|stings|kicks|butts|touches|burns|freezes)\s+(?:the |a |an |your )?(.+?)([!.])$/i)) && !/^(?:you|again|you again)$/i.test(m[3])) {
    const rawSubj = m[1];
    const monSubj = translateMonsterNameKo(rawSubj);
    const subjKo = /[\uAC00-\uD7A3]/.test(monSubj) ? monSubj : translateItemNameKo(rawSubj);
    const subj = /^your\s/i.test(s) ? `동료 ${subjKo}` : subjKo;
    const verbMap: Record<string, string> = {
      hits: "가격했습니다",
      bites: "물었습니다",
      claws: "할퀴었습니다",
      stings: "찔렀습니다",
      kicks: "걷어찼습니다",
      butts: "들이받았습니다",
      touches: "건드렸습니다",
      burns: "불태웠습니다",
      freezes: "얼렸습니다",
    };
    const verb = verbMap[m[2].toLowerCase()] || "공격했습니다";
    const objMon = translateMonsterNameKo(m[3]);
    const objKo = /[\uAC00-\uD7A3]/.test(objMon) ? objMon : translateTerrainNameKo(m[3]);
    return `${withJosa(subj, "이/가")} ${withJosa(objKo, "을/를")} ${verb}${m[4]}`;
  }

  // Combat: monster hits / bites / scratches / misses (mhitu.c hitmsg & missmu)
  if ((m = s.match(/^(?:The |A |An )?(.+?)'s tentacles suck your brain([!.])$/i))) {
    return `${translateMonsterNameKo(m[1])}의 촉수가 당신의 뇌를 빨아들였습니다${m[2]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+tries to touch you and misses[!.]$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 당신을 건드리려 했지만 빗나갔습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(?:swings|thrusts|strikes|lashes)\s+wildly and misses[!.]$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 거칠게 공격했지만 빗나갔습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+is fooled by water reflections and misses[!.]$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 물에 비친 그림자에 속아 빗나갔습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+pretends to be friendly\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 친근한 척 다가옵니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+breaks apart and explodes!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 산산이 부서지며 폭발했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)'s (bite|sting|claw|kick|touch) was poisoned!$/i))) {
    const atkMap: Record<string, string> = {
      bite: "이빨",
      sting: "독침",
      claw: "발톱",
      kick: "발차기",
      touch: "접촉",
    };
    return `${translateMonsterNameKo(m[1])}의 ${atkMap[m[2].toLowerCase()] || m[2]}에 독이 묻어 있었습니다!`;
  }
  if ((m = s.match(/^You return to (human|dwarven|elven|gnomish|orcish) form!$/i))) {
    const raceMap: Record<string, string> = {
      human: "인간",
      dwarven: "드워프",
      elven: "엘프",
      gnomish: "노움",
      orcish: "오크",
    };
    return `${raceMap[m[1].toLowerCase()] || m[1]}의 본래 모습으로 되돌아왔습니다!`;
  }
  if ((m = s.match(/^You feel like a new (man|woman|dwarf|elf|gnome|orc|human|person)!$/i))) {
    const raceMap: Record<string, string> = {
      man: "남자",
      woman: "여자",
      dwarf: "드워프",
      elf: "엘프",
      gnome: "노움",
      orc: "오크",
      human: "인간",
      person: "사람",
    };
    const r = raceMap[m[1].toLowerCase()] || m[1];
    return `완전히 새 ${withJosa(r, "이/가")} 된 듯한 기분이 듭니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+(?:is|are) pushed off your (.+?)!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} ${translateBodyPartKo(m[2])}에서 벗겨져 날아갔습니다!`;
  }
  if ((m = s.match(/^The blast of (.+?)\s+(bounces|hits you|whizzes by you)!$/i))) {
    const blastMap: Record<string, string> = {
      fire: "화염",
      frost: "냉기",
      cold: "냉기",
      lightning: "전격",
      acid: "산성",
      "holy light": "신성한 빛",
      darkness: "어둠",
      "dark matter": "암흑 물질",
      "magic missiles": "마법 화살",
      marbles: "구슬",
      flowers: "꽃",
      "cotton candy": "솜사탕",
      water: "물",
      sleep: "수면",
      disintegration: "분해",
      poison: "독",
      "poison gas": "독가스",
    };
    const kind = blastMap[m[1].toLowerCase()] || translateItemNameKo(m[1]);
    const act = m[2].toLowerCase();
    return act === "bounces"
      ? `${kind} 광선이 벽에서 튕겨 나갔습니다!`
      : act === "whizzes by you"
      ? `${kind} 광선이 당신 옆을 휙 스쳐 지나갔습니다!`
      : `${kind} 광선에 맞았습니다!`;
  }
  if ((m = s.match(/^Your body rises from the dead as (?:a |an )?(.+?)\.\.\.$/i))) {
    return `당신의 시신이 ${withJosa(translateMonsterNameKo(m[1]), "으로/로")} 되살아납니다...`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+summons insects!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 벌레 떼를 소환했습니다!`;
  }
  if ((m = s.match(/^You (bite|claw|kick|butt|sting|hug|engulf|crush) (?:the |a |an )?(.+?)([!.])$/i))) {
    const vMap: Record<string, string> = {
      bite: "물었습니다",
      claw: "할퀴었습니다",
      kick: "걷어찼습니다",
      butt: "들이받았습니다",
      sting: "찔렀습니다",
      hug: "껴안아 조였습니다",
      engulf: "삼켜 감쌌습니다",
      crush: "으깨 버렸습니다",
    };
    const monKo = translateMonsterNameKo(m[2]);
    const targetKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[2]);
    return `${withJosa(targetKo, "을/를")} ${vMap[m[1].toLowerCase()] || "공격했습니다"}${m[3]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+confuses you!$/i))) {
    const monKo = translateMonsterNameKo(m[1]);
    const subjKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    return `${withJosa(subjKo, "이/가")} 당신을 혼란에 빠뜨렸습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(hits|bites|claws|stings|kicks|butts|touches|explodes)(?:\s+you)?(\s+again)?([!.])$/i))) {
    const verbMap: Record<string, string> = {
      hits: "당신을 가격했습니다",
      bites: "당신을 물었습니다",
      claws: "당신을 할퀴었습니다",
      stings: "당신을 찔렀습니다",
      kicks: "당신을 걷어찼습니다",
      butts: "당신을 들이받았습니다",
      touches: "당신을 건드렸습니다",
      explodes: "폭발했습니다",
    };
    const again = m[3] ? "다시 " : "";
    const verb = verbMap[m[2].toLowerCase()] || "당신을 공격했습니다";
    const monKo = translateMonsterNameKo(m[1]);
    const subjKo = monKo !== m[1] ? monKo : translateItemNameKo(m[1]);
    return `${withJosa(subjKo, "이/가")} ${again}${verb}${m[4]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(?:just|barely)\s+misses(?:\s+you)?([!.])$/i))) {
    const monKo = translateMonsterNameKo(m[1]);
    const subjKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    return `${subjKo}의 공격이 아슬아슬하게 빗나갔습니다${m[2]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+misses(?:\s+you)?([!.])$/i))) {
    const monKo = translateMonsterNameKo(m[1]);
    const subjKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    return `${subjKo}의 공격이 빗나갔습니다${m[2]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+is killed!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 쓰러졌습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+flees in terror!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 공포에 질려 도망칩니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+turns to flee[!.]$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 도망치려 합니다!`;
  }

  // Experience & level up
  if ((m = s.match(/^Welcome to experience level (\d+)\.$/i))) {
    return `경험치 레벨 ${m[1]}에 도달했습니다!`;
  }

  // Floor items & engraving (including all 52 NetHack 5.0.1 interactive tutorial floor instructions!)
  if ((m = s.match(/^You see here (.+)\.$/i))) {
    return `바닥에 ${withJosa(translateItemNameKo(m[1]), "이/가")} 있습니다.`;
  }
  if ((m = s.match(/^You feel here (.+)\.$/i))) {
    return `바닥에서 ${withJosa(translateItemNameKo(m[1]), "이/가")} 만져집니다.`;
  }
  if ((m = s.match(/^You read:\s*"(.+)"\.?$/i))) {
    const inner = translateTutorialEngravingKo(m[1]);
    return `바닥 글씨: "${inner}"`;
  }
  if ((m = s.match(/^You feel the words:\s*"(.+)"\.?$/i))) {
    const inner = translateTutorialEngravingKo(m[1]);
    return `손끝으로 읽은 글씨: "${inner}"`;
  }
  if ((m = s.match(/^Comestibles are eaten with '([^']+)'\.?$/i))) {
    return `'${m[1]}' 키나 가방(E) → 먹기로 식량을 먹을 수 있습니다.`;
  }
  if (/^You are now in a "farlook" mode\b/i.test(s)) {
    return "현재 지도 둘러보기(farlook) 모드입니다. 이동 키로 캐릭터가 아닌 커서를 움직이며 게임 시간은 흐르지 않습니다. 이 모드는 지도를 살펴보거나 위치를 선택할 때 사용합니다.";
  }
  if (/^When in this mode, you can press ESC to return to normal game mode/i.test(s)) {
    return "이 모드에서 ESC를 누르면 일반 게임 화면으로 돌아가며, ?를 누르면 단축키 도움말을 볼 수 있습니다.";
  }
  if ((m = s.match(/^You put (.+) into (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} ${translateItemNameKo(m[2])}에 넣었습니다.`;
  }
  if ((m = s.match(/^You take (.+) out of (.+)\.$/i))) {
    return `${translateItemNameKo(m[2])}에서 ${withJosa(translateItemNameKo(m[1]), "을/를")} 꺼냈습니다.`;
  }
  if ((m = s.match(/^You barely hit (?:the |a |an )?(.+?)([!.])$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 아슬아슬하게 스쳤습니다${m[2]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+wakes up\.?$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 잠에서 깨어났습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+casts a spell!?$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 주문을 시전했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+zaps your mind!$/i))) {
    const monKo = translateMonsterNameKo(m[1]);
    const subjKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    return `${withJosa(subjKo, "이/가")} 당신의 정신을 강타했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+zaps you with (?:a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 당신에게 ${withJosa(translateItemNameKo(m[2]), "을/를")} 발사했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+zaps (?:a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateItemNameKo(m[2]), "을/를")} 발사했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+picks up (.+)\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateItemNameKo(m[2]), "을/를")} 주웠습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+appears(?:\s+out of nowhere)?!?$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 나타났습니다!`;
  }
  if ((m = s.match(/^You (?:can )?hear (?:the |a |an )?(.+?)\s+(?:growl|bark|hiss|snarl|howl|mew|squeak|buzz|roar)s?\.$/i))) {
    return `${translateMonsterNameKo(m[1])}의 울음소리가 들립니다.`;
  }
  if ((m = s.match(/^Something is engraved here on the floor\.$/i))) {
    return "바닥에 무언가 새겨져 있습니다.";
  }
  if ((m = s.match(/^Things that are here:$/i))) {
    return "현재 바닥에 있는 물건:";
  }

  // formatPrinvAction / formatLogLine rewritten inventory actions ("Picked up X", "Wielded X", etc.)
  if ((m = s.match(/^Picked up (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 주웠습니다.`;
  }
  if ((m = s.match(/^Wielded (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 무기로 장착했습니다.`;
  }
  if ((m = s.match(/^Swapped offhand (.+)$/i))) {
    return `보조 무기를 ${withJosa(translateItemNameKo(m[1]), "으로/로")} 교체했습니다.`;
  }
  if ((m = s.match(/^Wearing (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 착용했습니다.`;
  }
  if ((m = s.match(/^Equipped (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 장착했습니다.`;
  }
  if ((m = s.match(/^Identified (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 감정했습니다.`;
  }
  if ((m = s.match(/^Readied (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 화살통에 준비했습니다.`;
  }
  if ((m = s.match(/^Quivered (.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 화살통에 준비했습니다.`;
  }
  if ((m = s.match(/^You have (a little trouble|trouble|much trouble|extreme difficulty) (lifting|removing) (.+)\.$/i))) {
    const verb = m[2].toLowerCase() === "removing" ? "꺼내는 데" : "들어 올리는 데";
    return `짐이 무거워 ${withJosa(translateItemNameKo(m[3]), "을/를")} ${verb} 애를 먹었습니다.`;
  }
  if (/^Monster already detected nearby — deal with it first to keep searching\.$/i.test(s)) {
    return "근처에 이미 발견된 몬스터가 있습니다. 먼저 처리한 뒤 탐색을 계속하세요.";
  }
  if (/^Enemy nearby — deal with it or step to safety before resting\.$/i.test(s)) {
    return "근처에 적이 있습니다. 적을 처리하거나 안전한 곳으로 이동한 뒤 휴식하세요.";
  }

  // Inventory pickup / drop / wield / wear
  if ((m = s.match(/^([a-zA-Z])\s+-\s+(.+)\.$/))) {
    return `${m[1]} - ${translateItemNameKo(m[2])}`;
  }
  if ((m = s.match(/^You drop (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 버렸습니다.`;
  }
  if ((m = s.match(/^You are now wearing (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 착용했습니다.`;
  }
  if ((m = s.match(/^You are already wearing (.+)\.$/i))) {
    return `이미 ${withJosa(translateItemNameKo(m[1]), "을/를")} 착용하고 있습니다.`;
  }
  if ((m = s.match(/^You were wearing (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 해제했습니다.`;
  }
  if ((m = s.match(/^You finish putting on (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 착용했습니다.`;
  }
  if ((m = s.match(/^You finish removing (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 해제했습니다.`;
  }
  if ((m = s.match(/^You finish taking off (?:your )?(.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 벗었습니다.`;
  }
  if ((m = s.match(/^You (?:start|begin) eating (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 먹기 시작합니다.`;
  }
  if ((m = s.match(/^You turn into (?:a |an |the )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "으로/로")} 변신했습니다!`;
  }
  if ((m = s.match(/^You harmlessly attack (?:the |a |an )?(.+?)\.$/i))) {
    return `${withJosa(translateTerrainNameKo(m[1]), "을/를")} 공격했지만 아무 일도 일어나지 않았습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+swallows you whole!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 당신을 통째로 삼켜 버렸습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+shatters into a thousand pieces!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 산산조각 났습니다!`;
  }
  if ((m = s.match(/^(?:Your |The )?(.+?)\s+smoulders!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 그을리며 연기가 피어오릅니다!`;
  }
  if ((m = s.match(/^You start playing (?:your |the |a |an )?(.+?)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 연주하기 시작합니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+catches light!$/i))) {
    return `${translateItemNameKo(m[1])}에 불이 붙었습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+feels warm\.?$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 따뜻하게 느껴집니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+lashes (?:his|her|its) (.+?)\.?$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateItemNameKo(m[2]), "을/를")} 휘두릅니다.`;
  }
  if (/^[A-Za-z-]+, all your powers will be lost\.\.\.$/i.test(s)) {
    return "당신의 모든 힘이 사라지려 합니다...";
  }
  if ((m = s.match(/^You continue eating (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 계속 먹습니다.`;
  }
  if ((m = s.match(/^You finish eating (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 다 먹었습니다.`;
  }
  if ((m = s.match(/^(?:This |The )?(.+?)\s+(tastes|is)\s+(delicious|terrible|okay|stringy|gamey|fatty|tough|gnarly|copacetic|grody|gr-r-reat)([!.])$/i))) {
    const item = translateItemNameKo(m[1]);
    const adjMap: Record<string, string> = {
      delicious: "정말 맛있습니다",
      terrible: "맛이 끔찍합니다",
      okay: "그럭저럭 먹을 만합니다",
      stringy: "질깁니다",
      gamey: "누린내가 납니다",
      fatty: "기름집니다",
      tough: "꽤 질깁니다",
      gnarly: "환상적인 맛입니다",
      "gr-r-reat": "끝내주는 맛입니다",
      copacetic: "나쁘지 않은 맛입니다",
      grody: "역겨운 맛입니다",
    };
    const adj = adjMap[m[3].toLowerCase()] || m[3];
    return `${withJosa(item, "은/는")} ${adj}${m[4]}`;
  }
  if ((m = s.match(/^Ulch - that (.+?) was tainted(.*)!$/i))) {
    return `으악! 그 ${withJosa(translateItemNameKo(m[1]), "은/는")} 상해 있었습니다!`;
  }
  if ((m = s.match(/^You feel that eating (?:the )?(.+?) was a bad idea\.$/i))) {
    const monKo = translateMonsterNameKo(m[1]);
    const eatenKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    return `${withJosa(eatenKo, "을/를")} 먹은 것은 좋지 않은 생각이었다는 느낌이 듭니다.`;
  }
  if ((m = s.match(/^The (.+?) rots away completely\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 완전히 썩어 사라졌습니다.`;
  }

  // Shops & gold
  if ((m = s.match(/^"Hello ([^,]+), welcome to ([^!]+)!"$/i))) {
    return `"어서 오세요 ${m[1]}님, ${m[2]}에 오신 것을 환영합니다!"`;
  }
  if ((m = s.match(/^You find (\d+) gold pieces?\.$/i))) {
    return `금화 ${m[1]}개를 발견했습니다.`;
  }
  if ((m = s.match(/^You owe (\d+) zorkmids?\.$/i))) {
    return `현재 미결제 금액은 ${m[1]} 조크미드입니다.`;
  }

  // Discovery / secret doors / traps / spells / two-weapon
  if ((m = s.match(/^You find a hidden door[!.]?$/i))) {
    return "숨겨진 비밀 문을 발견했습니다!";
  }
  if ((m = s.match(/^You find a (.+ trap|pit|spiked pit|hole|bear trap|land mine|web|squeaky board|level teleporter|anti-magic field|magic portal)[!.]?$/i))) {
    return `${withJosa(translateTerrainNameKo(m[1]), "을/를")} 발견했습니다!`;
  }
  if ((m = s.match(/^You learn "([^"]+)"\.$/i))) {
    return `"${translateSpellNameKo(m[1])}" 주문을 배웠습니다.`;
  }
  if ((m = s.match(/^You add "([^"]+)" to your repertoire, as '([^']+)'\.$/i))) {
    return `"${translateSpellNameKo(m[1])}" 주문을 '${m[2]}' 슬롯에 등록했습니다.`;
  }
  if ((m = s.match(/^Your knowledge of "([^"]+)" is (keener|restored)\.$/i))) {
    const state = m[2].toLowerCase() === "keener" ? "더 깊어졌습니다." : "되살아났습니다.";
    return `"${translateSpellNameKo(m[1])}" 주문에 대한 이해가 ${state}`;
  }
  if ((m = s.match(/^The .+ around you begins to shimmer with .+ haze\.$/i))) {
    return "주변 공간이 신비로운 빛으로 일렁이기 시작합니다.";
  }
  if ((m = s.match(/^You reveal (.+)!$/i))) {
    const koList = m[1]
      .replace(/\b(\d+)\s+secret doors\b/gi, "비밀 문 $1개")
      .replace(/\ba secret door\b/gi, "비밀 문 1개")
      .replace(/\b(\d+)\s+secret corridors\b/gi, "비밀 복도 $1곳")
      .replace(/\ba secret corridor\b/gi, "비밀 복도 1곳")
      .replace(/\b(\d+)\s+traps\b/gi, "함정 $1개")
      .replace(/\ba trap\b/gi, "함정 1개")
      .replace(/\b(\d+)\s+hidden monsters\b/gi, "숨은 몬스터 $1마리")
      .replace(/\ba hidden monster\b/gi, "숨은 몬스터 1마리")
      .replace(/,\s*and\s+/gi, ", ")
      .replace(/\s+and\s+/gi, " 및 ");
    return `${koList}를 발견했습니다!`;
  }
  if ((m = s.match(/^You detect (\d+)(?:\s+other)?\s+unseen monsters!$/i))) {
    return `보이지 않는 몬스터 ${m[1]}마리를 감지했습니다!`;
  }
  if (/^You detect (?:an|another) unseen monster!$/i.test(s)) {
    return "보이지 않는 몬스터를 감지했습니다!";
  }
  if ((m = s.match(/^Your (left |right )?(?:hand|hands|claw|claws) (?:is|are) empty\.$/i))) {
    const side = m[1]?.trim().toLowerCase() === "left" ? "왼손이" : m[1]?.trim().toLowerCase() === "right" ? "오른손이" : "양손이";
    return `${side} 비어 있습니다.`;
  }
  if ((m = s.match(/^(?:Your |The )?(.+?)\s+(?:isn't|aren't)(?: a)? suitable (primary|secondary) weapons?\.$/i))) {
    const slotKo = m[2].toLowerCase() === "primary" ? "주 무기로" : "보조 무기로";
    return `${withJosa(translateItemNameKo(m[1]), "은/는")} ${slotKo} 적합하지 않습니다.`;
  }
  if ((m = s.match(/^(?:Your |The )?(.+?)\s+isn't one-handed\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "은/는")} 한손 무기가 아닙니다.`;
  }
  if (/^.+ aren't able to use two weapons at once\.$/i.test(s)) {
    return "현재 직업은 쌍수 전투를 사용할 수 없습니다.";
  }

  // Altars, prayers & Ascension finale
  if ((m = s.match(/^There is an? (lawful|neutral|chaotic) altar to ([^ ]+) here\.$/i))) {
    const alignKo = m[1].toLowerCase() === "lawful" ? "질서의" : m[1].toLowerCase() === "neutral" ? "중립의" : "혼돈의";
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `이곳에 ${deity}의 ${alignKo} 제단이 있습니다.`;
  }
  if ((m = s.match(/^You offer (.+) to ([^.]+?)(\.{1,3})$/i))) {
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `${deity}에게 ${withJosa(translateItemNameKo(m[1]), "을/를")} 제물로 바쳤습니다${m[3]}`;
  }
  if ((m = s.match(/^The voice of ([^:]+) (?:booms|thunders|roars|rings|speaks)(?:\s+out)?:\s*"Mortal, thou hast done well!"$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${deity}의 장엄한 음성이 울려 퍼집니다: "필멸자여, 참으로 훌륭히 해냈노라!"`;
  }
  if (/^"In return for thy service, I grant thee the gift of Immortality!"$/i.test(s)) {
    return `"그대의 충성에 보답하여 불멸의 축복을 내리노라!"`;
  }
  if ((m = s.match(/^You ascend to the status of Demigod(?:dess)?(\.{1,3}|!)?$/i))) {
    return `당신은 반신의 경지에 올랐습니다${m[1] || "!"}`;
  }

  // Movement stop / obstacle / pet / presence sentences
  if ((m = s.match(/^You stop\.\s+Your (.+?) is in the way!?$/i))) {
    return `발걸음을 멈췄습니다. 동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 길을 막고 있습니다!`;
  }
  if ((m = s.match(/^You stop\.\s+(?:The |A |An )?(.+?) is in the way!?$/i))) {
    return `발걸음을 멈췄습니다. ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 길을 막고 있습니다!`;
  }
  if ((m = s.match(/^Your (.+?) is in the way!?$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 길을 막고 있습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?) is in the way!?$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 길을 막고 있습니다!`;
  }
  if ((m = s.match(/^You stop\.$/i))) {
    return "이동을 멈췄습니다.";
  }
  if ((m = s.match(/^It's (?:a |an |the )?(.+?)\.$/i))) {
    const rawT = m[1].trim();
    const koT = translateTerrainNameKo(rawT);
    if (koT !== rawT) return `${koT}입니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+eats through the iron bars\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 철창을 갉아먹어 뚫었습니다.`;
  }
  if (/^Despite your slippery .+, you can't\.$/i.test(s)) {
    return "손이 미끄럽지만 저주 때문에 벗을 수 없습니다.";
  }
  if ((m = s.match(/^(?:Your |The )?(.+?)\s+(?:is|are) welded to your (?:hand|hands|claw|claws|paw|paws|talon|talons)!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 저주로 손에 들러붙었습니다!`;
  }
  if ((m = s.match(/^You cannot (drop|throw|put away|sheathe|wield|use|stash|remove)\s+(.+?)\s+welded to your .+\.$/i))) {
    const verbMap: Record<string, string> = {
      drop: "버릴",
      throw: "던질",
      "put away": "집어넣을",
      sheathe: "집어넣을",
      wield: "바꿀",
      use: "사용할",
      stash: "넣을",
      remove: "해제할",
    };
    const vKo = verbMap[m[1].toLowerCase()] || "해제할";
    return `손에 들러붙은 장비는 ${vKo} 수 없습니다.`;
  }
  if ((m = s.match(/^Since your weapon is welded to your .+, you cannot (.+)\.$/i))) {
    return "무기가 저주로 손에 들러붙어 그 행동을 할 수 없습니다.";
  }
  if ((m = s.match(/^For some reason, you cannot drop (?:the |a |an |your )?(.+?)!?$/i))) {
    return `무슨 이유에서인지 ${withJosa(translateItemNameKo(m[1]), "을/를")} 버릴 수 없습니다!`;
  }
  if ((m = s.match(/^There is (?:a |an )?(staircase up|staircase down|ladder up|ladder down|fountain|sink|throne|grave|magic portal|opulent throne) here\.$/i))) {
    const map: Record<string, string> = {
      "staircase up": "올라가는 계단",
      "staircase down": "내려가는 계단",
      "ladder up": "올라가는 사다리",
      "ladder down": "내려가는 사다리",
      "fountain": "분수",
      "sink": "세면대",
      "throne": "왕좌",
      "opulent throne": "화려한 왕좌",
      "grave": "무덤",
      "magic portal": "마법 포털",
    };
    const feat = map[m[1].toLowerCase()] || translateTerrainNameKo(m[1]);
    return `이곳에 ${withJosa(feat, "이/가")} 있습니다.`;
  }
  if ((m = s.match(/^You see no way to go (?:up|down) here\.$/i))) {
    return "여기서는 오르내릴 길이 없습니다.";
  }
  if ((m = s.match(/^Your (.+?) seems (?:hungry|very hungry)\.?$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 배가 고픈 듯 보입니다.`;
  }
  if ((m = s.match(/^Your (.+?) looks (?:confused|stunned|sleepy)\.?$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 상태 이상에 걸린 듯 보입니다.`;
  }
  if ((m = s.match(/^Your (.+?) kills (?:the |a |an )?(.+?)!?$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateMonsterNameKo(m[2]), "을/를")} 처치했습니다!`;
  }
  if ((m = s.match(/^Your (.+?) hits (?:the |a |an )?(.+?)([!.])$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateMonsterNameKo(m[2]), "을/를")} 명중시켰습니다${m[3]}`;
  }
  if ((m = s.match(/^Your (.+?) bites (?:the |a |an )?(.+?)([!.])$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${withJosa(translateMonsterNameKo(m[2]), "을/를")} 물었습니다${m[3]}`;
  }
  if ((m = s.match(/^Your (.+?) misses (?:the |a |an )?(.+?)\.$/i))) {
    return `동료 ${translateMonsterNameKo(m[1])}의 공격이 빗나갔습니다.`;
  }
  if ((m = s.match(/^You pet your (.+?)\.$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "을/를")} 쓰다듬었습니다.`;
  }
  if ((m = s.match(/^This (.+?) gives you bad breath!$/i))) {
    return "이 물을 마시자 입에서 지독한 냄새가 납니다!";
  }
  if ((m = s.match(/^This (.+?) contains toxic wastes!$/i))) {
    return "이 물에는 유독 물질이 섞여 있습니다!";
  }
  if ((m = s.match(/^Yuk,\s+this (.+?) tastes awful\.$/i))) {
    return "으악, 끔찍한 맛이 납니다.";
  }
  if ((m = s.match(/^Far below you,\s+you see coins glistening in the (.+?)\.$/i))) {
    return "저 아래 물속에서 동전들이 반짝이는 것이 보입니다.";
  }
  if ((m = s.match(/^Eek!\s+There's (?:a |an |the )?(.+?) in the sink!$/i))) {
    return `으악! 세면대 안에 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 있습니다!`;
  }
  if ((m = s.match(/^You (attract|unleash) (.+?)!$/i))) {
    const verb = m[1].toLowerCase() === "unleash" ? "풀어놓고 말았습니다!" : "불러들이고 말았습니다!";
    return `${withJosa(translateMonsterNameKo(m[2]), "을/를")} ${verb}`;
  }
  if ((m = s.match(/^An endless stream of (.+?) pours forth!$/i))) {
    return `${translateMonsterNameKo(m[1])} 떼가 끝없이 쏟아져 나옵니다!`;
  }
  if ((m = s.match(/^Grateful for (?:his|her|its) release,\s+(?:the )?(.+?) grants you a wish!$/i))) {
    return `풀려난 데 감사하며 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 당신에게 소원을 들어줍니다!`;
  }
  if ((m = s.match(/^You avoid (?:stepping|walking|moving|running|slithering|crawling) into (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateTerrainNameKo(m[1])}에 빠지지 않도록 발걸음을 피했습니다.`;
  }
  if ((m = s.match(/^You stop at the edge of (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateTerrainNameKo(m[1])} 가장자리에서 발걸음을 멈췄습니다.`;
  }
  if ((m = s.match(/^You (?:fall|sink) into (?:the |a |an )?(.+?)!$/i))) {
    return `${translateTerrainNameKo(m[1])}에 빠졌습니다!`;
  }
  if ((m = s.match(/^You float gently to the (.+?)\.$/i))) {
    return `${translateTerrainNameKo(m[1])} 위로 부드럽게 내려앉았습니다.`;
  }
  if ((m = s.match(/^You wobble unsteadily (?:in|over) the (.+?)\.$/i))) {
    return `${translateTerrainNameKo(m[1])} 위에서 몸이 불안정하게 흔들립니다.`;
  }
  if ((m = s.match(/^You feel (?:more |less )?protected\.$/i))) {
    return /less/i.test(s) ? "보호막이 약해지는 기분이 듭니다." : "보호받는 기분이 듭니다.";
  }

  // Pet & monster action messages
  if ((m = s.match(/^(Your |The |A |An )?(.+?)\s+(?:barks|yips|mews|whines|purrs|hisses|growls|snarls|howls|squeaks|roars|yowls)!?\.?$/i))) {
    const prefix = m[1] && /^your/i.test(m[1]) ? "동료 " : "";
    return `${prefix}${withJosa(translateMonsterNameKo(m[2]), "이/가")} 울음소리를 냅니다.`;
  }
  if ((m = s.match(/^(Your |The |A |An )?(.+?)\s+eats (.+)\.$/i))) {
    const prefix = m[1] && /^your/i.test(m[1]) ? "동료 " : "";
    return `${prefix}${withJosa(translateMonsterNameKo(m[2]), "이/가")} ${withJosa(translateItemNameKo(m[3]), "을/를")} 먹습니다.`;
  }
  if ((m = s.match(/^(Your |The |A |An )?(.+?)\s+picks up (.+)\.$/i))) {
    const prefix = m[1] && /^your/i.test(m[1]) ? "동료 " : "";
    return `${prefix}${withJosa(translateMonsterNameKo(m[2]), "이/가")} ${withJosa(translateItemNameKo(m[3]), "을/를")} 줍습니다.`;
  }
  if ((m = s.match(/^You have so little stamina, (.+?)\s+drops from your grasp\.?$/i))) {
    return `체력이 너무 부족해 ${withJosa(translateItemNameKo(m[1]), "이/가")} 손에서 떨어졌습니다.`;
  }
  if ((m = s.match(/^(Your |The |A |An )?(.+?)\s+drops (.+)\.$/i)) && !/^You have so little stamina/i.test(s)) {
    const prefix = m[1] && /^your/i.test(m[1]) ? "동료 " : "";
    return `${prefix}${withJosa(translateMonsterNameKo(m[2]), "이/가")} ${withJosa(translateItemNameKo(m[3]), "을/를")} 내려놓습니다.`;
  }
  if ((m = s.match(/^You displace your (.+?)\.$/i))) {
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "와/과")} 자리를 바꿨습니다.`;
  }
  if ((m = s.match(/^You swap places with (?:your |the )?(.+?)\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "와/과")} 자리를 바꿨습니다.`;
  }
  if ((m = s.match(/^You hear someone (praising|beseeching) (.+?)\.$/i))) {
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    const verb = m[1].toLowerCase() === "praising" ? "찬양하는" : "간구하는";
    return `어디선가 ${withJosa(deity, "을/를")} ${verb} 소리가 들립니다.`;
  }
  if ((m = s.match(/^You hear (?:a |an )?(.+?)\.$/i))) {
    const soundMap: Record<string, string> = {
      "snarl": "으르렁거리는 소리",
      "distant snarl": "멀리서 으르렁거리는 소리",
      "growl": "낮게 으르렁거리는 소리",
      "bark": "개 짖는 소리",
      "meow": "고양이 울음소리",
      "hiss": "쉭쉭거리는 소리",
      "howl": "늑대 울부짖는 소리",
      "splash": "물 첨벙거리는 소리",
      "splashing sound": "물보라 소리",
      "bubbling sound": "거품 끓는 소리",
      "faint clicking sound": "작은 딸깍 소리",
      "loud crash": "큰 굉음",
      "rumble": "지진 같은 울림",
      "chime": "맑은 종소리",
      "scream": "비명 소리",
    };
    const snd = soundMap[m[1].toLowerCase()];
    if (snd) return `어디선가 ${withJosa(snd, "이/가")} 들립니다.`;
  }
  if ((m = s.match(/^You pick up (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 주웠습니다.`;
  }
  if ((m = s.match(/^You are now wielding (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 무기로 장착했습니다.`;
  }
  if ((m = s.match(/^You wield (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 장착했습니다.`;
  }
  if ((m = s.match(/^You put on (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 착용했습니다.`;
  }
  if ((m = s.match(/^You remove (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 해제했습니다.`;
  }
  if ((m = s.match(/^You read (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 읽었습니다.`;
  }
  if ((m = s.match(/^You drink (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 마셨습니다.`;
  }
  if ((m = s.match(/^You throw (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 던졌습니다.`;
  }
  if ((m = s.match(/^You zap (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 발사했습니다.`;
  }
  if ((m = s.match(/^With (great|little) effort you move (?:the )?(.+?)\.$/i))) {
    const adv = m[1].toLowerCase() === "little" ? "가볍게" : "온 힘을 다해";
    return `${adv} ${withJosa(translateItemNameKo(m[2]), "을/를")} 밀어 움직였습니다.`;
  }
  if ((m = s.match(/^The (?:next )?boulder (?:falls into|triggers) and plugs a (hole|trap door) in the .+?!/i))) {
    const kind = m[1].toLowerCase() === "trap door" ? "함정 문을" : "구멍을";
    return `바위가 떨어져 바닥의 ${kind} 메웠습니다!`;
  }
  if ((m = s.match(/^The (?:next )?boulder won't roll diagonally on this .+?\.$/i))) {
    return "이곳 바닥에서는 바위를 대각선으로 밀 수 없습니다.";
  }
  if ((m = s.match(/^There's (?:a |an |the )?(.+?) on the other side\.$/i))) {
    return `반대편에 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 있습니다.`;
  }
  if ((m = s.match(/^You push the boulder\.$/i))) {
    return "바위를 밀어 움직였습니다.";
  }
  if ((m = s.match(/^You try to move the boulder, but in vain\.$/i))) {
    return "바위를 밀어 보았지만 꿈쩍도 하지 않습니다.";
  }
  if ((m = s.match(/^You kick (?:the |a |an )?(.+?)\.$/i))) {
    const raw = m[1];
    const terr = translateTerrainNameKo(raw);
    const mon = terr !== raw ? terr : translateMonsterNameKo(raw);
    const finalTarget = mon !== raw ? mon : translateItemNameKo(raw);
    return `${withJosa(finalTarget, "을/를")} 발로 찼습니다.`;
  }
  // Enchanting, charging, erosion-proofing, glowing & vibrating items (read.c / wield.c)
  const glowColorKo = (rawColor: string): string => {
    const map: Record<string, string> = {
      blue: "푸른",
      "light blue": "연푸른",
      black: "검은",
      silver: "은빛",
      white: "하얀",
      amber: "호박빛",
      golden: "황금빛",
      gold: "황금빛",
      purple: "보라빛",
      red: "붉은",
      green: "녹색",
      yellow: "노란",
      orange: "주황빛",
      cyan: "청록빛",
      magenta: "자홍빛",
      gray: "회색",
      grey: "회색",
      opalescent: "오팔빛",
      violet: "보라빛",
      silvery: "은빛",
      emerald: "에메랄드빛",
      crimson: "진홍빛",
      iridescent: "무지갯빛",
      brown: "갈색",
      pink: "분홍빛",
    };
    return map[rawColor.trim().toLowerCase()] || rawColor.trim();
  };

  const glowLightKo = (rawColor?: string): string => {
    if (!rawColor) return "빛을";
    const c = glowColorKo(rawColor);
    return c.endsWith("빛") ? `${c}을` : `${c} 빛을`;
  };

  if ((m = s.match(/^Your (.+?)\s+violently\s+glows?(?:\s+([a-z ]+?))?\s+for a while,?(?:\s+and)?\s+then\s+evaporates?\.$/i))) {
    const item = translateItemNameKo(m[1]);
    return `${withJosa(item, "이/가")} 한동안 격렬하게 ${glowLightKo(m[2])} 발하더니 증발해 사라졌습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+violently\s+vibrates?\s+for a while,?\s+then\s+evaporates?\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 한동안 격렬하게 진동하더니 증발해 사라졌습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+evaporates?\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 증발해 사라졌습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+(violently\s+|feebly\s+|faintly\s+)?glows?\s+(feebly\s+|faintly\s+)?(?:([a-z ]+?)\s+)?for a (moment|while)\.$/i))) {
    const item = translateItemNameKo(m[1]);
    const advRaw = (m[2] || m[3] || "").trim().toLowerCase();
    const adv =
      advRaw === "violently"
        ? "격렬하게 "
        : advRaw === "feebly"
          ? "희미하게 "
          : advRaw === "faintly"
            ? "은은하게 "
            : "";
    const dur = m[5].toLowerCase() === "while" ? "한동안" : "잠시";
    return `${withJosa(item, "이/가")} ${dur} ${adv}${glowLightKo(m[4])} 발했습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+glows?\s+with an?\s+([a-z ]+?)\s+aura\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} ${glowColorKo(m[2])} 오라를 발했습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+(faintly\s+|feebly\s+)?glows?\s+briefly\.$/i))) {
    const adv = m[2] ? "희미하게 " : "";
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 잠시 ${adv}빛을 발했습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+(faintly\s+|feebly\s+)?glows?\s+([a-z ]+?)\.$/i))) {
    const adv = m[2] ? "은은하게 " : "";
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} ${adv}${glowLightKo(m[3])} 발했습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+(violently\s+|feebly\s+|suddenly\s+)?vibrates?(?:\s+(briefly|unexpectedly|again|for a moment|for a while))?\.$/i))) {
    const item = translateItemNameKo(m[1]);
    const advRaw = (m[2] || "").trim().toLowerCase();
    const tailRaw = (m[3] || "").trim().toLowerCase();
    if (advRaw === "suddenly") {
      return `${withJosa(item, "이/가")} 갑자기 불안하게 진동했습니다.`;
    }
    const adv = advRaw === "violently" ? "격렬하게 " : advRaw === "feebly" ? "희미하게 " : "";
    const dur = tailRaw === "for a while" ? "한동안 " : tailRaw === "briefly" || tailRaw === "for a moment" ? "잠시 " : "";
    return `${withJosa(item, "이/가")} ${dur}${adv}진동했습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+(?:is|are)\s+covered by a (shimmering|mottled)\s+([a-z ]+?)\s+(shield|layer|glow)!$/i))) {
    const item = translateItemNameKo(m[1]);
    const adj = m[2].toLowerCase() === "shimmering" ? "찬란한" : "얼룩진";
    const color = glowColorKo(m[3]);
    const kind = m[4].toLowerCase() === "glow" ? "빛" : "보호막";
    return `${withJosa(item, "이/가")} ${adj} ${color} ${withJosa(kind, "으로/로")} 감싸였습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+(?:looks?|feels?)\s+as good as new!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 새것처럼 말끔해졌습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+feels?\s+warm for a moment\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 잠시 따뜻해졌습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+merges and hardens!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 하나로 합쳐지며 단단한 갑옷으로 변했습니다!`;
  }
  if ((m = s.match(/^Your (.+?)\s+spins?\s+(counter)?clockwise for a moment\.$/i))) {
    const dir = m[2] ? "반시계" : "시계";
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 잠시 ${dir} 방향으로 회전했습니다.`;
  }
  if ((m = s.match(/^Your (.+?)\s+pulsates?\s+momentarily,\s+then\s+explodes?!$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "이/가")} 잠시 맥동하더니 폭발했습니다!`;
  }
  if ((m = s.match(/^This is (.+)!$/i))) {
    return `이것은 ${translateItemNameKo(m[1])}입니다!`;
  }
  if ((m = s.match(/^You are hit by (.+)!$/i))) {
    return `${translateItemNameKo(m[1])}에 맞았습니다!`;
  }

  // Container lock, force-lock, and trap checks
  if ((m = s.match(/^Hmmm,\s+(?:the |a |an )?(.+?)\s+turns out to be locked\.$/i))) {
    return `흠, ${withJosa(translateItemNameKo(m[1]), "이/가")} 잠겨 있습니다.`;
  }
  if ((m = s.match(/^You start (bashing|prying|forcing|working on) it with your (.+?)\.$/i))) {
    const verb =
      m[1].toLowerCase() === "prying"
        ? "자물쇠를 비틀어 열기 시작합니다."
        : "자물쇠를 내리쳐 부수기 시작합니다.";
    return `${withJosa(translateItemNameKo(m[2]), "으로/로")} ${verb}`;
  }
  if ((m = s.match(/^You (?:find no traps|don't find any traps) on (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateItemNameKo(m[1])}에서 함정이 발견되지 않았습니다.`;
  }
  if ((m = s.match(/^You find a trap on (?:the |a |an )?(.+?)!$/i))) {
    return `${translateItemNameKo(m[1])}에서 함정을 발견했습니다!`;
  }
  if ((m = s.match(/^A cloud of (noxious|.+?) gas billows from (?:the |a |an |your )?(.+?)\.$/i))) {
    const kind = m[1].toLowerCase() === "noxious" ? "유독한" : "수상한";
    return `${translateItemNameKo(m[2])}에서 ${kind} 가스 구름이 뿜어져 나옵니다.`;
  }
  if ((m = s.match(/^You feel a needle prick your (.+?)\.$/i))) {
    const partMap: Record<string, string> = {
      finger: "손가락",
      fingers: "손가락",
      hand: "손",
      hands: "손",
      foot: "발",
      feet: "발",
      toe: "발가락",
      claw: "발톱",
      paw: "발",
    };
    const part = partMap[m[1].toLowerCase()] || m[1];
    return `독침이 당신의 ${withJosa(part, "을/를")} 따끔하게 찔렀습니다.`;
  }
  if ((m = s.match(/^There's a trap on (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateItemNameKo(m[1])}에 함정이 설치되어 있습니다.`;
  }
  if ((m = s.match(/^You know (?:the |a |an )?(.+?)\s+is not trapped\.$/i))) {
    return `${translateItemNameKo(m[1])}에는 함정이 없다는 것을 알고 있습니다.`;
  }
  if ((m = s.match(/^That (.+?)\s+was not trapped\.$/i))) {
    return `그 ${translateItemNameKo(m[1])}에는 함정이 없었습니다.`;
  }
  if ((m = s.match(/^(This|That|Your)\s+(.+?)\s+is difficult to (disarm|remove)\.$/i))) {
    const det = m[1].toLowerCase() === "your" ? "설치한" : m[1].toLowerCase() === "this" ? "이" : "그";
    const act = m[3].toLowerCase() === "remove" ? "제거하기" : "해제하기";
    return `${det} ${withJosa(translateTerrainNameKo(m[2]), "은/는")} ${act} 어렵습니다.`;
  }
  if ((m = s.match(/^You cannot deal with (?:the |a |an )?(.+?)\s+while trapped(?: in it)?!$/i))) {
    return `함정에 걸린 상태에서는 ${withJosa(translateTerrainNameKo(m[1]), "을/를")} 다룰 수 없습니다!`;
  }
  if ((m = s.match(/^You extract (?:the |a |an |your )?(.+?)\s+from (?:the |your )?(bear trap|web)\.$/i))) {
    const trapKo = m[2].toLowerCase() === "web" ? "거미줄" : "곰 덫";
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} ${trapKo}에서 풀어 주었습니다.`;
  }
  if ((m = s.match(/^You pull (?:the |a |an |your )?(.+?)\s+out of the pit\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "을/를")} 구덩이에서 끌어올렸습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+is grateful\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 고마워합니다.`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+isn't trapped\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "은/는")} 함정에 걸려 있지 않습니다.`;
  }
  if ((m = s.match(/^You (?:unlock|lock) (?:the |a |an )?(.+?)\.$/i))) {
    const act = /^You unlock/i.test(s) ? "잠금을 해제했습니다." : "잠갔습니다.";
    return `${translateItemNameKo(m[1])}의 ${act}`;
  }
  if ((m = s.match(/^You (succeed in|stop|give up your attempt at|resume your attempt at) (unlocking|locking|picking) (?:the |a |an )?(.+?)\.$/i))) {
    const phase = m[1].toLowerCase();
    const verb = m[2].toLowerCase();
    const objKo = m[3].toLowerCase() === "lock" ? "자물쇠" : translateItemNameKo(m[3]);
    const actNoun = verb === "unlocking" ? "잠금 해제" : verb === "locking" ? "잠금" : "자물쇠 따기";
    if (phase === "succeed in") {
      return verb === "locking"
        ? `${withJosa(objKo, "을/를")} 잠갔습니다.`
        : verb === "picking"
        ? "자물쇠를 따는 데 성공했습니다."
        : `${objKo}의 잠금을 해제했습니다.`;
    }
    if (phase === "stop") return `${objKo} ${actNoun}를 중단했습니다.`;
    if (phase === "resume your attempt at") return `${objKo} ${actNoun} 시도를 다시 시작했습니다.`;
    return `${objKo} ${actNoun} 시도를 포기했습니다.`;
  }
  if ((m = s.match(/^You open (?:the |a |an )?(.+?)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 열었습니다.`;
  }
  if ((m = s.match(/^You close (?:the |a |an )?(.+?)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 닫았습니다.`;
  }
  if ((m = s.match(/^(.+?) is empty\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "은/는")} 비어 있습니다.`;
  }
  if ((m = s.match(/^(.+?) is locked\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "은/는")} 잠겨 있습니다.`;
  }
  if ((m = s.match(/^You feel a little better\.$/i))) {
    return "기분이 조금 나아졌습니다.";
  }
  if ((m = s.match(/^You are entering the tutorial\.$/i))) {
    return "인터랙티브 튜토리얼 던전에 입장했습니다.";
  }
  if ((m = s.match(/^Your armor has been removed for the tutorial\.$/i))) {
    return "튜토리얼 진행을 위해 갑옷이 잠시 가방으로 해제되었습니다.";
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+zaps your mind!$/i))) {
    const monKo = translateMonsterNameKo(m[1]);
    const subjKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    return `${withJosa(subjKo, "이/가")} 당신의 정신을 강타했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+zaps you with (?:a |an )?(.+?)!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 당신에게 ${withJosa(translateItemNameKo(m[2]), "을/를")} 발사했습니다!`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(?:is|gets) zapped!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 전격에 감전되었습니다!`;
  }
  if ((m = s.match(/^The zap doesn't shock (?:the |a |an )?(.+?)!$/i))) {
    return `전격이 ${translateMonsterNameKo(m[1])}에게 통하지 않았습니다!`;
  }
  if ((m = s.match(/^No (.+?) discovered on this floor yet\.$/i))) {
    return `이 층에서 아직 ${withJosa(translateTerrainNameKo(m[1]), "을/를")} 발견하지 못했습니다.`;
  }
  if ((m = s.match(/^Key "([^"]+)" is not bound in Modern mode\. Press \/ for Actions or \? for Controls\.$/i))) {
    return `모던 모드에서는 "${m[1]}" 키가 지정되지 않았습니다. / 로 행동 메뉴를, ? 로 조작 안내를 여세요.`;
  }

  // Modular C-corpus topic packs (declarative pattern templates)
  const packPat = runKoPatternRules(s, PACK_PATTERNS_KO, getKoSlotTranslators());
  if (packPat) return packPat;

  // Multi-sentence fallback: translate each sentence independently when NetHack combines two clauses on one line
  if (_depth === 0) {
    const parts = s.split(/(?<=[.!?])\s+(?=[A-Z"])/);
    if (parts.length > 1) {
      const translated = parts.map((p) => translateEngineMessageKo(p, 1));
      if (translated.some((t, i) => t !== parts[i])) {
        return translated.join(" ");
      }
    }
  }

  return s;
}

const DEITY_KO: Record<string, string> = {
  "tyr": "티르",
  "odin": "오딘",
  "loki": "로키",
  "marduk": "마르두크",
  "moloch": "몰로크",
  "mitra": "미트라",
  "crom": "크롬",
  "set": "세트",
  "amaterasu omikami": "아마테라스",
  "raijin": "라이진",
  "susanoo": "스사노오",
  "ptah": "프타",
  "thoth": "토트",
  "anubis": "아누비스",
  "athena": "아테나",
  "hermes": "헤르메스",
  "hades": "하데스",
  "lugh": "루그",
  "brigit": "브리깃",
  "manannan mac lir": "마난난",
  "venus": "비너스",
  "mars": "마르스",
  "pluto": "플루토",
  "anhur": "안후르",
  "isis": "이시스",
  "shan lai ching": "산래청",
  "chih sung-tzu": "적송자",
  "huan ti": "황제",
  "quetzalcoatl": "케찰코아틀",
  "camaxtli": "카막스틀리",
  "huhetotl": "후헤토틀",
  "the lady": "숙녀 신",
  "blind io": "맹목의 이오",
  "offler": "오플러",
};

const RANK_KO: Record<string, string> = {
  "stripling": "초보 발키리",
  "skirmisher": "척후병",
  "fighter": "전사",
  "man-at-arms": "무장 병사",
  "woman-at-arms": "무장 여전사",
  "warrior": "용사",
  "swashbuckler": "검사",
  "hero": "영웅",
  "heroine": "여걸",
  "valkyrie": "발키리",
  "plunderer": "약탈자",
  "pillager": "침략자",
  "bandit": "산적",
  "brigand": "도적",
  "raider": "습격자",
  "barbarian": "야만전사",
  "hatamoto": "하타모토",
  "ronin": "낭인",
  "samurai": "사무라이",
  "shogun": "쇼군",
  "evoker": "환기 마법사",
  "conjurer": "소환술사",
  "thaumaturge": "기적술사",
  "magician": "마술사",
  "enchanter": "부여술사",
  "enchantress": "부여술사",
  "sorcerer": "소서러",
  "sorceress": "소서리스",
  "necromancer": "강령술사",
  "wizard": "대마법사",
  "footpad": "좀도둑",
  "cutpurse": "소매치기",
  "rogue": "도적",
  "thief": "괴도",
  "burglar": "침입자",
  "digger": "발굴자",
  "field worker": "현장 조사원",
  "investigator": "탐사자",
  "exhumer": "유물 발굴가",
  "excavator": "고고학자",
  "archeologist": "수석 고고학자",
  "gallant": "수습 기사",
  "esquire": "종자",
  "bachelor": "견습 기사",
  "sergeant": "기사단장",
  "knight": "기사",
  "paladin": "성기사",
  "candidate": "수련생",
  "novice": "초심 수도승",
  "initiate": "입문자",
  "student of stones": "바위의 수행자",
  "monk": "수도승",
  "aspirant": "사제 지망생",
  "acolyte": "복사",
  "curate": "보좌 사제",
  "priest": "사제",
  "priestess": "여사제",
  "rhizotomist": "약초 채집가",
  "empiric": "수습 의원",
  "quack": "돌팔이 의원",
  "healer": "치유사",
  "tenderfoot": "초보 정찰병",
  "lookout": "망꾼",
  "trailblazer": "개척자",
  "scout": "정찰병",
  "ranger": "레인저",
  "troglodyte": "동굴인",
  "aborigine": "부족민",
  "wanderer": "방랑자",
  "caveman": "원시인",
  "cavewoman": "원시인",
  "rambler": "산책객",
  "sightseer": "구경꾼",
  "excursionist": "여행객",
  "tourist": "관광객",
};

export function translateHeroTitleKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const m = s.match(/^(.+?)\s+the\s+(.+)$/i);
  if (m) {
    const rankKo = RANK_KO[m[2].trim().toLowerCase()];
    if (rankKo) return `${m[1].trim()} · ${rankKo}`;
  }
  const low = s.toLowerCase();
  if (RANK_KO[low]) return RANK_KO[low];
  return s;
}

export function translatePrologueKo(
  rawTitle: string,
  paragraphs: ReadonlyArray<string>
): { kicker: string; title: string; paragraphs: string[] } {
  const m = rawTitle.match(/^It is written in\s+(?:the\s+)?Book of\s+(.+?):?$/i);
  const deityEn = m ? m[1].trim() : "";
  const deityKo = DEITY_KO[deityEn.toLowerCase()] || deityEn || "고대 신";

  const title = deityEn ? `${deityKo}의 성서` : "모험의 서막";
  const kicker = "성서에 기록되기를";

  const koParas = paragraphs.map((p) => {
    const clean = p.trim();
    if (/After the Creation/i.test(clean) && /Moloch/i.test(clean)) {
      return "태초의 창조 이후, 잔혹한 신 몰로크가 창조주 마르두크의 권위에 반기를 들었습니다. 몰로크는 마르두크에게서 신들의 가장 강력한 성물인 옌도르의 아뮬렛을 훔쳐내어, 자신이 도사리는 지하 세계 게헤놈의 어두운 심연 속에 숨겼습니다.";
    }
    if (/seeks to possess the Amulet/i.test(clean) || /desires to possess the Amulet/i.test(clean)) {
      return `당신의 신 ${withJosa(deityKo, "은/는")} 옌도르의 아뮬렛을 되찾아 모든 신들 위에 합당한 권위를 세우고자 합니다.`;
    }
    if (/destined to recover the Amulet/i.test(clean) || /Go bravely/i.test(clean)) {
      return `갓 수련을 마친 선택받은 자여, 당신은 ${deityKo}의 대리인으로 태어났습니다. 신을 위해 아뮬렛을 되찾거나, 그 길에서 쓰러질 운명입니다. 마침내 운명의 시간이 도래했습니다. ${deityKo}의 가호와 함께 용감히 나아가십시오!`;
    }
    return clean;
  });

  return { kicker, title, paragraphs: koParas };
}

export function translateThreatProfileKo(
  headline: string,
  tip: string
): { headline: string; tip: string } {
  const exactH: Record<string, string> = {
    "petrifying touch & hiss": "석화 접촉 및 숨결",
    "passive paralyzing gaze": "반사 마비 시선",
    "stoning gaze": "석화 시선",
    "brain drain & amnesia": "뇌 흡수 및 기억 상실",
    "curse, summon & touch of cold": "저주·소환·냉기 접촉",
    "curse": "저주·소환",
    "turns hero to slime": "슬라임 변이 공격",
    "astral rider": "종말의 기수",
    "steals quest artifact & curses": "퀘스트 유물 절도 및 저주",
    "sanctum guardian & cleric spells": "성소 수호자 · 성직 주문",
    "demon lord / unique boss": "악마 군주 / 고유 보스",
    "demon lord": "악마 군주",
    "major demon · summons & heavy melee": "상급 악마 · 소환 및 강타",
    "major demon": "상급 악마",
    "drains weapon & armor enchantments": "장비 강화 수치 흡수",
    "corrodes iron gear": "철제 장비 부식",
    "steals worn armor & teleports": "방어구 절도 후 순간이동",
    "steals gold & teleports": "금화 절도 후 순간이동",
    "sticky grab & disguise": "접착 포박 및 위장",
    "confusing gaze": "혼란 시선",
    "level drain attack": "레벨 흡수 공격",
    "heavy melee / engulf threat": "강력 근접 / 삼킴 위협",
    "heavy melee": "강력 근접",
    "corrosive / acidic body": "강산성 부식 체액",
    "corrosive": "부식 산성",
    "fast & poisonous": "고속 이동 · 맹독",
    "temple cleric · spells & curses": "신전 사제 · 주문 및 저주",
    "temple cleric": "신전 사제",
    "cleric spells & curses": "성직 주문 · 저주",
    "lawful / peaceful npc": "질서 / 우호 NPC",
    "lawful": "우호 NPC",
  };
  let koH = exactH[headline.trim().toLowerCase()] || headline;
  if (koH === headline) {
    const hMap: Array<[RegExp, string]> = [
      [/petrif/i, "즉사 석화 위험"],
      [/paralys/i, "장기 마비 위험"],
      [/level drain|energy drain/i, "레벨 흡수 위험"],
      [/brain|mind/i, "지능·기억 흡수 위험"],
      [/steal|thief|nymph|leprechaun/i, "아이템·금화 절도 주의"],
      [/rust|corrod|corros/i, "장비 부식 주의"],
      [/disenchant/i, "장비 강화 해제 주의"],
      [/rider|death|famine|pestilence/i, "종말의 기수"],
      [/medusa/i, "메두사의 석화 시선"],
      [/wizard of yendor/i, "옌도르의 마법사"],
      [/poison/i, "치명적 맹독 위험"],
      [/slime/i, "슬라임 변이 위험"],
      [/breath|dragon/i, "원소 브레스 주의"],
      [/cleric|priest/i, "성직 주문 · 저주"],
      [/demon/i, "상급 악마 위협"],
      [/curse/i, "저주·소환 위험"],
    ];
    for (const [re, ko] of hMap) {
      if (re.test(headline)) {
        koH = ko;
        break;
      }
    }
  }
  const exactT: Record<string, string> = {
    "high magic threat; use sanctuary, magic resistance, and fast melee burst.":
      "강력한 마법 위협입니다. 안전 지대, 마법 저항, 빠른 근접 화력으로 제압하세요.",
    "cannot die permanently; zap past or neutralize from range. never zap death at death.":
      "영구히 죽지 않습니다. 원거리에서 제압하고 통과하세요. 죽음의 기수에게 죽음의 마법봉은 절대 금물입니다.",
    "fight in 1-tile bottlenecks and watch for grab attacks or summoned allies.":
      "1칸 통로에서 상대하고 붙잡기 공격과 소환된 무리에 주의하세요.",
    "switch off un-rustproofed iron weapons or kill from range.":
      "녹방지되지 않은 철제 무기를 바꾸거나 원거리에서 처치하세요.",
    "avoid melee if carrying critical gear; finish from range.":
      "중요한 장비를 지녔다면 근접전을 피하고 원거리에서 마무리하세요.",
    "stash excess gold in a bag or finish quickly from range.":
      "여분의 금화는 가방에 보관하거나 원거리에서 빠르게 처치하세요.",
    "holds you in place until slain or broken free.":
      "처치하거나 빠져나올 때까지 제자리에 붙잡아 둡니다.",
    "drain resistance (like excalibur) blocks xp level loss.":
      "엑스칼리버 같은 흡수 저항이 있으면 경험치 레벨 감소를 막을 수 있습니다.",
    "high burst damage; watch hp closely or soften at range.":
      "순간 피해가 매우 큽니다. 체력을 주시하고 원거리로 먼저 약화시키세요.",
    "engulfs floor loot and can corrode iron weapons.":
      "바닥의 아이템을 삼키며 철제 무기를 부식시킬 수 있습니다.",
    "fight in corridors 1-on-1; watch for poison without poison resistance.":
      "복도에서 1대1로 싸우세요. 독 저항이 없다면 맹독에 주의해야 합니다.",
    "peaceful priests guard aligned temples; hostile moloch priests cast clerical spells and summon insects.":
      "우호적인 사제는 신전을 지키며, 적대적인 몰로크의 사제는 성직 주문과 곤충 소환을 사용합니다.",
    "do not attack unless prepared; killing angers guards or gods.":
      "준비 없이 공격하지 마세요. 처치하면 경비병이나 신의 분노를 삽니다.",
  };
  let koT = exactT[tip.trim().toLowerCase()] || tip;
  if (koT === tip) {
    const tMap: Array<[RegExp, string]> = [
      [/blindfold|towel|gloves/i, "눈을 가리거나 원거리 공격을 사용하세요. 시체를 만질 때는 반드시 장갑을 착용해야 합니다."],
      [/reflection|mirror/i, "반사 효과나 거울로 시선을 되돌리거나, 눈을 가린 채 전투하세요."],
      [/never melee|ranged|wand/i, "근접전을 피하고 마법봉·투척 무기 등 원거리 수단으로 처치하세요."],
      [/free action/i, "자유 행동 반지 없이는 근접 공격 시 마비될 수 있습니다. 원거리로 처치하세요."],
      [/elbereth/i, "위험할 때는 바닥에 엘베레스(Elbereth)를 새겨 접근을 차단하세요."],
      [/unicorn horn/i, "상태 이상이나 능력치 감소 시 유니콘의 뿔을 사용하세요."],
    ];
    for (const [re, ko] of tMap) {
      if (re.test(tip)) {
        koT = ko;
        break;
      }
    }
  }
  return { headline: koH, tip: koT };
}


export function translateTutorialEngravingKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  if (/^Elbereth$/i.test(s)) return s;
  let m: RegExpMatchArray | null;
  if (/^Move around with WASD, Arrow keys, or click any tile$/i.test(s)) return "WASD, 방향키, 또는 타일 클릭으로 이동하세요.";
  if (/^Move diagonally by clicking any corner tile/i.test(s)) return "대각선 타일을 클릭하거나 Home/PgUp/End/PgDn 키로 대각선 이동하세요.";
  if (/^Knights can jump via Actions/i.test(s)) return "기사는 행동 메뉴(Q 또는 /) → 도약으로 뛰어넘을 수 있습니다.";
  if (/^Close doors by right-clicking the door/i.test(s)) return "문을 우클릭하고 '문 닫기'를 선택해 문을 닫으세요.";
  if (/^This door is locked\. Try opening it/i.test(s)) return "이 문은 잠겨 있습니다. 문을 연 뒤 Space(문 발로 차기)를 누르거나 우클릭하세요.";
  if (/^Tip: Press Space to run the highlighted floor action/i.test(s)) return "팁: Space로 강조된 바닥 행동을 실행하고, Tab으로 행동을 전환하세요.";
  if (/^Hover over any tile or monster to inspect it/i.test(s)) return "타일이나 몬스터 위에 커서를 올려 살펴보거나, 행동(/) → 타일 살펴보기를 쓰세요.";
  if (/^Press R \(or click Search\) a few times/i.test(s)) return "R 키를 몇 번 누르거나 탐색을 실행해 숨겨진 비밀 문을 찾으세요.";
  if (/^Right-click a trap → Untrap/i.test(s)) return "함정을 우클릭해 '함정 해제'를 선택하거나 행동(/) → 함정 해제를 쓰세요.";
  if (/^Pick up items with Space/i.test(s)) return "Space를 누르거나 영웅 아래 '줍기' 버튼을 클릭해 아이템을 주우세요.";
  if (/^Pick up the spellbook with Space/i.test(s)) return "Space를 누르거나 '줍기'를 클릭해 마법서를 주우세요.";
  if (/^Open Bag \(E\), pick the armor, and choose Wear Armor$/i.test(s)) return "가방(E)을 열어 방어구를 선택하고 '착용'을 누르세요.";
  if (/^Open Bag \(E\), pick a weapon, and choose Wield Weapon$/i.test(s)) return "가방(E)을 열어 무기를 선택하고 '장착'을 누르세요.";
  if (/^Open Bag \(E\), pick worn armor, and choose Take Off Armor$/i.test(s)) return "가방(E)을 열어 착용 중인 방어구를 선택하고 '벗기'를 누르세요.";
  if (/^Pick up this scroll with Space, read it/i.test(s)) return "Space로 이 두루마리를 주워 가방(E)에서 읽은 뒤, 다시 갑옷을 벗어 보세요.";
  if (/^Open Bag \(E\), pick an item, and choose Drop$/i.test(s)) return "가방(E)을 열어 아이템을 선택하고 '버리기'를 누르세요.";
  if (/^Open Actions \(Q\) → Drop Items/i.test(s)) return "행동(Q 또는 /) → 아이템 버리기로 여러 물건을 한꺼번에 버리세요.";
  if (/^Use Actions \(Q\) → Drop Items/i.test(s)) return "행동(Q 또는 /) → 아이템 버리기로 여러 수량을 관리할 수 있습니다.";
  if (/^Open Bag \(E\) → Throw/i.test(s)) return "가방(E) → 던지기를 선택한 뒤 방향키나 클릭으로 조준하세요.";
  if (/^Open Actions \(Q\) → Fire Quiver/i.test(s)) return "행동(Q 또는 /) → 화살 발사로 장착한 원거리 무기를 쏘세요.";
  if (/^Open Actions \(Q\) → Quiver Ammo/i.test(s)) return "행동(Q 또는 /) → 화살통 준비로 사격할 탄약을 장전하세요.";
  if (/^Press \. or Space on empty floor/i.test(s)) return "빈 바닥에서 . 키나 Space를 눌러 1턴 대기할 수 있습니다.";
  if (/^Stand on a box or chest and press Space/i.test(s)) return "상자나 궤짝 위에 서서 Space(열기 / 루팅)를 눌러 내용물을 확인하세요.";
  if (/^Open Bag \(E\) → Empty Container/i.test(s)) return "행동(Q 또는 /) → 가방 비우기로 상자나 자루를 바닥에 쏟을 수 있습니다.";
  if (/^Open Bag \(E\), pick a wand, and choose Zap Wand$/i.test(s)) return "가방(E)을 열어 마법봉을 선택하고 '발사'를 누르세요.";
  if (/^Click any distant tile or press F to Auto-Explore/i.test(s)) return "먼 타일을 클릭하거나 F 키로 빠르게 자동 탐험할 수 있습니다.";
  if (/^Click any room on the map or minimap/i.test(s)) return "지도나 미니맵의 방을 클릭해 자동으로 이동하세요.";
  if (/^Press 2 on Quick-Belt or open Bag \(E\) → Eat$/i.test(s)) return "가방(E)을 열어 식량을 선택하고 '먹기'를 누르세요.";
  if (/^Open Actions \(Q\) → Two-Weapon Mode/i.test(s)) return "행동(Q 또는 /) → 쌍수 모드로 양손에 무기를 들어 전투하세요.";
  if (/^Open Actions \(Q\) → Swap Weapons/i.test(s)) return "행동(Q 또는 /) → 무기 교체로 주 무기와 보조 무기를 바꾸세요.";
  if (/^Open Bag \(E\), pick a ring or amulet/i.test(s)) return "가방(E)에서 반지나 아뮬렛을 선택하고 '착용'을 누르세요.";
  if (/^Open Bag \(E\), pick a worn accessory/i.test(s)) return "가방(E)에서 착용 중인 장신구를 선택하고 '해제'를 누르세요.";
  if (/^Stand on Stairs Down and press Space/i.test(s)) return "내려가는 계단 위에 서서 Space(내려가기)를 누르세요.";
  if (/^Stand on Stairs Up and press Space/i.test(s)) return "올라가는 계단 위에 서서 Space(올라가기)를 누르세요.";
  if (/^Open Actions \(Q\) → Cast Spell to view/i.test(s)) return "행동(Q 또는 /) → 주문 시전에서 배운 주문을 확인하고 시전하세요.";
  if (/^Open Bag \(E\), pick the spellbook/i.test(s)) return "가방(E)에서 마법서를 선택하고 '읽기'를 눌러 주문을 익히세요.";
  if (/^Open Actions \(Q\) → Cast Spell to cast/i.test(s)) return "행동(Q 또는 /) → 주문 시전으로 배운 주문을 사용하세요.";
  if (/^Click Drink on Quick-Belt or open Bag \(E\) → Drink Potion$/i.test(s)) return "가방(E)에서 물약을 선택하고 '마시기'를 누르세요.";
  if ((m = s.match(/^Move around with (.+)$/i))) return `${m[1]} 키 또는 타일 클릭으로 이동하세요.`;
  if ((m = s.match(/^Move diagonally with (.+)$/i))) return `${m[1]} 키 또는 대각선 타일 클릭으로 대각선 이동하세요.`;
  if ((m = s.match(/^Knights can jump with '([^']+)'$/i))) return `기사는 '${m[1]}' 키로 도약할 수 있습니다.`;
  if (/^Some actions may require multiple tries before succeeding$/i.test(s)) return "일부 행동은 성공할 때까지 여러 번 시도해야 합니다.";
  if (/^Open the door by moving into it$/i.test(s)) return "문 쪽으로 이동하거나 클릭해서 문을 여세요.";
  if ((m = s.match(/^Close the door with '([^']+)'$/i))) return `'${m[1]}' 키나 타일 우클릭으로 문을 닫을 수 있습니다.`;
  if (/^You can leave the tutorial via the magic portal\.?$/i.test(s)) return "마법 포털을 통해 언제든 튜토리얼을 나갈 수 있습니다.";
  if ((m = s.match(/^This door is locked\. Kick it with '([^']+)'$/i))) return `이 문은 잠겨 있습니다. '${m[1]}' 키나 하단 '문 발로 차기' 버튼으로 부수세요.`;
  if ((m = s.match(/^Note: Outside the tutorial, Ctrl-key combinations are shown prefixed with a caret, like '([^']+)'$/i))) return `참고: 튜토리얼 밖에서는 Ctrl 조합키가 '${m[1]}'처럼 ^ 기호로 표시됩니다.`;
  if ((m = s.match(/^Look around the map with '([^']+)', press ESC when you're done$/i))) return `'${m[1]}' 키로 주변 지도를 살펴보고, 끝나면 ESC를 누르세요.`;
  if ((m = s.match(/^Use '([^']+)' to search for secret doors$/i))) return `'${m[1]}' 키로 주변 벽의 비밀 문을 탐색하세요.`;
  if (/^Wrong secret$/i.test(s)) return "잘못된 비밀 통로입니다.";
  if (/^Behind this door is a dark corridor$/i.test(s)) return "이 문 너머는 어두운 복도입니다.";
  if (/^There are four traps next to you! Search for them\.?$/i.test(s)) return "주변에 함정 4개가 숨어 있습니다! 탐색으로 찾아내세요.";
  if ((m = s.match(/^Some traps can be disabled with '([^']+)'$/i))) return `일부 함정은 '${m[1]}' 명령으로 해제할 수 있습니다.`;
  if ((m = s.match(/^Pick up items with '([^']+)'$/i))) return `'${m[1]}' 키나 하단 '줍기' 버튼으로 아이템을 주우세요.`;
  if ((m = s.match(/^Wear armor with '([^']+)'$/i))) return `'${m[1]}' 키나 가방에서 방어구를 착용하세요.`;
  if ((m = s.match(/^Wield weapons with '([^']+)'$/i))) return `'${m[1]}' 키나 가방에서 무기를 장착하세요.`;
  if (/^Hit monsters by walking into them\.?$/i.test(s)) return "몬스터 쪽으로 이동하거나 클릭해 근접 공격하세요.";
  if (/^Now you know the very basics\. You can leave the tutorial via the magic portal\.?$/i.test(s)) return "이제 기본 조작을 익혔습니다. 마법 포털로 튜토리얼을 마칠 수 있습니다.";
  if (/^Step into this portal to leave the tutorial$/i.test(s)) return "이 포털을 밟으면 튜토리얼을 종료합니다.";
  if (/^Push boulders by moving into them$/i.test(s)) return "바위 쪽으로 걸어가 바위를 밀어 움직이세요.";
  if ((m = s.match(/^Take off armor with '([^']+)'$/i))) return `'${m[1]}' 키나 가방에서 방어구를 벗으세요.`;
  if (/^Some items have shuffled descriptions, different each game$/i.test(s)) return "일부 아이템은 매 게임마다 외형과 설명이 무작위로 바뀝니다.";
  if ((m = s.match(/^Pick up this scroll, read it with '([^']+)', and try to remove the armor again$/i))) return `이 두루마리를 주워 '${m[1]}' 키로 읽은 뒤 다시 갑옷을 벗어 보세요.`;
  if (/^Another magic portal, a way to leave this tutorial$/i.test(s)) return "또 다른 마법 포털입니다. 여기서 튜토리얼을 나갈 수 있습니다.";
  if (/^Avoid being burdened, it slows you down$/i.test(s)) return "짐이 무거워지면 이동이 느려지니 과적을 피하세요.";
  if ((m = s.match(/^Drop items with '([^']+)'$/i))) return `'${m[1]}' 키나 가방에서 아이템을 버릴 수 있습니다.`;
  if (/^You can drop partial stacks by prefixing the item slot letter with a number$/i.test(s)) return "아이템 슬롯 앞에 숫자를 입력하면 일부 수량만 버릴 수 있습니다.";
  if ((m = s.match(/^Throw items with '([^']+)'$/i))) return `'${m[1]}' 키로 아이템을 던질 수 있습니다.`;
  if (/^Missiles, such as rocks, work better when fired from appropriate launcher$/i.test(s)) return "돌멩이 같은 투사체는 새총 등 알맞은 발사 도구와 함께 쓰면 훨씬 강력합니다.";
  if (/^Wield the sling$/i.test(s)) return "새총을 무기로 장착하세요.";
  if ((m = s.match(/^Use '([^']+)' to fire missiles with the wielded launcher$/i))) return `'${m[1]}' 키로 장착한 발사 도구에서 투사체를 쏘세요.`;
  if ((m = s.match(/^Firing launches items from your quiver; Use '([^']+)' to put items in it$/i))) return `사격은 화살통의 탄약을 사용합니다. '${m[1]}' 키로 화살통에 준비하세요.`;
  if ((m = s.match(/^You can wait a turn with '([^']+)'$/i))) return `'${m[1]}' 키로 제자리에서 1턴 대기할 수 있습니다.`;
  if ((m = s.match(/^You loot containers with '([^']+)'$/i))) return `'${m[1]}' 명령이나 하단 '열기 / 루팅'으로 상자와 가방을 열어보세요.`;
  if ((m = s.match(/^Containers can also be emptied with '([^']+)'$/i))) return `'${m[1]}' 명령으로 가방이나 상자 내용물을 바닥에 쏟아낼 수 있습니다.`;
  if ((m = s.match(/^Magic wands are used with '([^']+)'$/i))) return `마법봉은 '${m[1]}' 키로 발사할 수 있습니다.`;
  if ((m = s.match(/^You can run by prefixing a movement key with '([^']+)'$/i))) return `이동 키 앞에 '${m[1]}' 키를 누르면 빠르게 달릴 수 있습니다.`;
  if ((m = s.match(/^Travel across the level with '([^']+)'$/i))) return `'${m[1]}' 키나 타일 클릭으로 먼 곳까지 자동 이동할 수 있습니다.`;
  if ((m = s.match(/^Use '([^']+)' to eat edible things$/i))) return `'${m[1]}' 키로 식량이나 시체를 먹을 수 있습니다.`;
  if ((m = s.match(/^Use '([^']+)' to use two weapons at once$/i))) return `'${m[1]}' 키로 양손에 무기를 하나씩 드는 쌍수 전투를 켤 수 있습니다.`;
  if ((m = s.match(/^Swap weapons quickly with '([^']+)'$/i))) return `'${m[1]}' 키로 주 무기와 보조 무기를 빠르게 교체하세요.`;
  if ((m = s.match(/^Put on accessories with '([^']+)'$/i))) return `'${m[1]}' 키로 반지나 아뮬렛을 착용하세요.`;
  if ((m = s.match(/^Remove accessories with '([^']+)'$/i))) return `'${m[1]}' 키로 착용한 장신구를 해제하세요.`;
  if ((m = s.match(/^Use '([^']+)' to go down the stairs$/i))) return `'${m[1]}' 키나 하단 '내려가기'로 계단을 내려가세요.`;
  if ((m = s.match(/^Use '([^']+)' to go up the stairs$/i))) return `'${m[1]}' 키나 하단 '올라가기'로 계단을 올라가세요.`;
  if (/^UNDER CONSTRUCTION$/i.test(s)) return "공사 중";
  if (/^Can't get through\?\s+You're carrying too much\.?$/i.test(s)) return "지나갈 수 없나요? 짐을 너무 많이 들고 있습니다.";
  if ((m = s.match(/^Drop multiple items with '([^']+)'$/i))) return `'${m[1]}' 키로 여러 아이템을 한꺼번에 버릴 수 있습니다.`;
  if (/^Spellcasting$/i.test(s)) return "마법 시전 구역";
  if (/^Unfortunately you don't have enough energy to cast spells\.?$/i.test(s)) return "아쉽지만 현재 주문을 시전할 마력이 부족합니다.";
  if ((m = s.match(/^Use '([^']+)' to see what spells you know\.?$/i))) return `'${m[1]}' 키로 알고 있는 주문 목록을 확인하세요.`;
  if ((m = s.match(/^Pick up the spellbook with '([^']+)'$/i))) return `'${m[1]}' 키로 마법서를 주우세요.`;
  if ((m = s.match(/^Read the spellbook with '([^']+)'$/i))) return `'${m[1]}' 키로 마법서를 읽어 주문을 익히세요.`;
  if ((m = s.match(/^Use '([^']+)' to cast a spell$/i))) return `'${m[1]}' 키로 익힌 주문을 시전하세요.`;
  if ((m = s.match(/^You "quaff" potions with '([^']+)'$/i))) return `'${m[1]}' 키로 물약을 마실 수 있습니다.`;
  return s;
}

export function translateAttrSectionTitleKo(raw: string): string {
  const s = (raw || "").trim();
  const map: Record<string, string> = {
    "hero attributes": "영웅 능력치",
    "base attributes": "기본 능력치",
    "current attributes": "현재 능력치",
    "final attributes": "최종 능력치",
    "background": "배경 및 성향",
    "basics": "기본 정보",
    "status": "현재 상태",
    "skills": "무기·주문 숙련",
    "characteristics": "특성 및 저항",
    "intrinsics": "고유 특성",
    "traits": "특성",
    "miscellaneous": "기타 정보",
  };
  return map[s.toLowerCase()] || s;
}

export function translateAttributeLineKo(raw: string): string {
  const s = (raw || "").trim().replace(/\s+/g, " ");
  if (!s) return s;
  let m: RegExpMatchArray | null;

  if (/^Autopickup is on\.$/i.test(s)) return "자동 줍기: 켜짐";
  if (/^Autopickup is off\.$/i.test(s)) return "자동 줍기: 꺼짐";
  if (/^You are right-handed\.$/i.test(s)) return "오른손잡이입니다.";
  if (/^You are left-handed\.$/i.test(s)) return "왼손잡이입니다.";
  if (/^You are unencumbered\.$/i.test(s)) return "짐 무게: 정상 (과적 없음)";
  if (/^You are burdened\.$/i.test(s)) return "짐 무게: 무거움";
  if (/^You are stressed\.$/i.test(s)) return "짐 무게: 매우 무거움";
  if (/^You are strained\.$/i.test(s)) return "짐 무게: 과적";
  if (/^You are overtaxed\.$/i.test(s)) return "짐 무게: 극심한 과적";
  if (/^You are overloaded\.$/i.test(s)) return "짐 무게: 이동 불가";
  if (/^You aren't hungry\.$/i.test(s)) return "허기 상태: 양호";
  if (/^You are satiated\.$/i.test(s)) return "허기 상태: 포만";
  if (/^You are hungry\.$/i.test(s)) return "허기 상태: 배고픔";
  if (/^You are weak from hunger\.$/i.test(s)) return "허기 상태: 기력 저하";
  if (/^You are fainting from hunger\.$/i.test(s)) return "허기 상태: 기절 직전";
  if (/^You are stunned\.$/i.test(s)) return "상태 이상: 기절(어지러움)";
  if (/^You are confused\.$/i.test(s)) return "상태 이상: 혼란";
  if (/^You are blind\.$/i.test(s)) return "상태 이상: 실명";
  if (/^You are hallucinating\.$/i.test(s)) return "상태 이상: 환각";
  if (/^You are invisible\.$/i.test(s)) return "특수 상태: 투명";
  if (/^You are fast\.$/i.test(s)) return "특수 상태: 가속";
  if (/^You are very fast\.$/i.test(s)) return "특수 상태: 초가속";
  if (/^You are levitating\.$/i.test(s)) return "특수 상태: 부유 중";
  if (/^You have just started your adventure\.$/i.test(s)) return "막 모험을 시작했습니다.";
  if (/^It is nighttime\.$/i.test(s)) return "현재 시각: 밤입니다.";
  if (/^It is daytime\.$/i.test(s)) return "현재 시각: 낮입니다.";
  if (/^It is midnight\.$/i.test(s)) return "현재 시각: 자정입니다.";
  if (/^Today is a full moon\.$/i.test(s)) return "오늘 밤은 보름달이 떴습니다.";
  if (/^Today is a new moon\.$/i.test(s)) return "오늘 밤은 그믐달(신월)입니다.";
  if (/^Today is Friday the 13th\.$/i.test(s)) return "오늘은 13일의 금요일입니다.";

  if ((m = s.match(/^You are (?:a|an) ([^,]+), a level (\d+) (?:(male|female)\s+)?(\w+) (\w+)\.$/i))) {
    const rankKo = RANK_KO[m[1].trim().toLowerCase()] || m[1].trim();
    const raceMap: Record<string, string> = {
      dwarven: "드워프",
      human: "인간",
      elven: "엘프",
      gnomish: "노움",
      orcish: "오크",
    };
    const roleMap: Record<string, string> = {
      valkyrie: "발키리",
      wizard: "마법사",
      barbarian: "야만전사",
      samurai: "사무라이",
      rogue: "도적",
      knight: "기사",
      monk: "수도승",
      priest: "사제",
      priestess: "여사제",
      healer: "치유사",
      ranger: "레인저",
      archeologist: "고고학자",
      caveman: "원시인",
      cavewoman: "원시인",
      tourist: "관광객",
    };
    const raceKo = raceMap[m[4].toLowerCase()] || m[4];
    const roleKo = roleMap[m[5].toLowerCase()] || m[5];
    return `레벨 ${m[2]} ${raceKo} ${roleKo} · 칭호: ${rankKo}`;
  }
  if ((m = s.match(/^You are in (?:the )?([^,]+), on level (\d+)\.$/i))) {
    return `현재 위치: ${translateOverviewBranchKo(m[1])} 지하 ${m[2]}층`;
  }
  if ((m = s.match(/^You are (lawful|neutral|chaotic), on a mission for ([^.,]+)\.?$/i))) {
    const alignKo = m[1].toLowerCase() === "lawful" ? "질서" : m[1].toLowerCase() === "neutral" ? "중립" : "혼돈";
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `성향: ${alignKo} · ${deity}의 사명을 수행 중`;
  }
  if ((m = s.match(/^who is opposed by ([^(]+)\((lawful|neutral|chaotic)\) and ([^(]+)\((lawful|neutral|chaotic)\)\.?$/i))) {
    const alignLabel = (a: string) => (a.toLowerCase() === "lawful" ? "질서" : a.toLowerCase() === "neutral" ? "중립" : "혼돈");
    const d1 = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    const d2 = DEITY_KO[m[3].trim().toLowerCase()] || m[3].trim();
    return `대립 신: ${d1}(${alignLabel(m[2])}), ${d2}(${alignLabel(m[4])})`;
  }
  if ((m = s.match(/^You are in the endgame, on (?:the )?(.+?)\.?$/i))) {
    return `최종 단계: ${translateLevelDescKo(m[1])}`;
  }
  if ((m = s.match(/^You are on (.+?)\.?$/i))) {
    return `현재 위치: ${translateLevelDescKo(m[1])}`;
  }
  if ((m = s.match(/^You entered the dungeon (\d+) turns? ago\.$/i))) {
    return `던전 입장 후 ${Number(m[1]).toLocaleString("en-US")}턴 경과`;
  }
  if ((m = s.match(/^Total elapsed playing time is (.+)\.$/i))) {
    const dur = m[1]
      .replace(/\bdays?\b/gi, "일")
      .replace(/\bhours?\b/gi, "시간")
      .replace(/\bminutes?\b/gi, "분")
      .replace(/\bseconds?\b/gi, "초")
      .replace(/\s*,\s*/g, " ")
      .replace(/\s+and\s+/gi, " ");
    return `총 플레이 시간: ${dur}`;
  }
  if ((m = s.match(/^Your (strength|dexterity|constitution|intelligence|wisdom|charisma) is ([0-9/]+)(?:\s*\(([^)]+)\))?\.$/i))) {
    const statMap: Record<string, string> = {
      strength: "힘 (STR)",
      dexterity: "민첩 (DEX)",
      constitution: "체력 (CON)",
      intelligence: "지능 (INT)",
      wisdom: "지혜 (WIS)",
      charisma: "매력 (CHA)",
    };
    const detail = m[3]
      ? ` · ${m[3]
          .replace(/\bcurrent\b/gi, "현재")
          .replace(/\bbase:/gi, "기본:")
          .replace(/\bpeak:/gi, "최고:")
          .replace(/\blimit:/gi, "상한:")}`
      : "";
    return `${statMap[m[1].toLowerCase()]}: ${m[2]}${detail}`;
  }
  if ((m = s.match(/^Your armor class is (-?\d+)\.$/i))) {
    return `방어도 (AC): ${m[1]}`;
  }
  if ((m = s.match(/^You have (\d+) out of (\d+) hit points\.$/i))) {
    return `체력 (HP): ${m[1]} / ${m[2]}`;
  }
  if ((m = s.match(/^You have all (\d+) hit points\.$/i))) {
    return `체력 (HP): ${m[1]} / ${m[1]} (최대)`;
  }
  if ((m = s.match(/^You have all (\d+) energy points(?:\s*\(spell power\))?\.$/i))) {
    return `마력 (Pw): ${m[1]} / ${m[1]} (최대)`;
  }
  if ((m = s.match(/^You have (\d+) out of (\d+) energy points(?:\s*\(spell power\))?\.$/i))) {
    return `마력 (Pw): ${m[1]} / ${m[2]}`;
  }
  if ((m = s.match(/^You have (\d+) experience points?\.$/i))) {
    return `경험치 (XP): ${Number(m[1]).toLocaleString("en-US")}`;
  }
  if ((m = s.match(/^Your wallet contains (\d+) zorkmids?\.$/i))) {
    return `소지 금화: ${Number(m[1]).toLocaleString("en-US")} 조크미드`;
  }
  if ((m = s.match(/^You are wielding (.+)\.$/i))) {
    return `장착 무기: ${translateItemNameKo(m[1])}`;
  }
  if ((m = s.match(/^You have (unskilled|basic|skilled|expert|master|grand master) skill with (.+)\.$/i))) {
    const lvlMap: Record<string, string> = {
      unskilled: "미숙",
      basic: "초급",
      skilled: "숙련",
      expert: "전문가",
      master: "달인",
      "grand master": "그랜드 마스터",
    };
    return `${translateItemNameKo(m[2])} 숙련도: ${lvlMap[m[1].toLowerCase()] || m[1]}`;
  }
  return translateEngineMessageKo(s);
}

export function translateDeathCauseKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  let m: RegExpMatchArray | null;
  if (/ascend(?:ed)? to the status of demigod/i.test(s)) {
    return "반신의 경지에 올라 불멸의 영광을 이루었습니다!";
  }
  if (/escaped the dungeon/i.test(s)) {
    return "던전에서 무사히 탈출했습니다.";
  }
  if (/^quit$/i.test(s)) {
    return "모험을 스스로 포기했습니다.";
  }
  if ((m = s.match(/^killed by (?:a |an |the )?(.+?)(?:, while (.+))?\.?$/i))) {
    const mon = translateMonsterNameKo(m[1]);
    if (m[2]) {
      const cleanState = m[2].replace(/\.+$/, "").trim().toLowerCase();
      const stateMap: Record<string, string> = {
        "paralyzed": "마비된 상태에서",
        "helpless": "무방비 상태에서",
        "sleeping": "잠든 상태에서",
        "frozen": "얼어붙은 상태에서",
        "fainted": "기절한 상태에서",
        "blind": "실명 상태에서",
        "confused": "혼란 상태에서",
        "stunned": "기절 상태에서",
      };
      const st = stateMap[cleanState] || `${cleanState} 상태에서`;
      return `${st} ${mon}에게 사망`;
    }
    return `${mon}에게 사망`;
  }
  if ((m = s.match(/^petrified by (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateMonsterNameKo(m[1])}에 의해 석화됨`;
  }
  if (/turned to stone/i.test(s)) {
    return "돌로 굳어 석화됨";
  }
  if (/starvation|starved/i.test(s)) {
    return "극심한 굶주림으로 사망";
  }
  if (/poisoned/i.test(s)) {
    return "독에 중독되어 사망";
  }
  if (/drowned/i.test(s)) {
    return "익사함";
  }
  if (/burned|lava/i.test(s)) {
    return "화염과 용암에 삼켜져 사망";
  }
  if (/perished in the dungeons of doom/i.test(s)) {
    return "운명의 던전에서 쓰러짐";
  }
  return s;
}

export function translateSpellNameKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const low = s.toLowerCase();
  const bookKo = ITEM_BASE_KO[`spellbook of ${low}`];
  if (bookKo) {
    return bookKo.replace(/\s*마법서$/, "").replace(/의$/, "");
  }
  return s;
}

export function translateConductLineKo(raw: string): string {
  const s = (raw || "").trim().replace(/\s+/g, " ");
  if (!s) return s;
  const exact: Record<string, string> = {
    "voluntary challenges": "자발적 수행 기록",
    "you have followed no conducts.": "유지 중인 자발적 수행 기록이 없습니다.",
    "you have gone without food.": "음식을 전혀 먹지 않고 버텼습니다 (금식).",
    "you have followed a strict vegan diet.": "엄격한 비건 식단을 유지했습니다.",
    "you have been a vegetarian.": "채식주의를 유지했습니다.",
    "you have been vegetarian.": "채식주의를 유지했습니다.",
    "you have been an atheist.": "신을 믿거나 기도하지 않았습니다 (무신론).",
    "you have never hit with a wielded weapon.": "장착한 무기로 한 번도 공격하지 않았습니다 (무기 미사용).",
    "you have been a pacifist.": "몬스터를 직접 죽이지 않았습니다 (평화주의).",
    "you have been illiterate.": "두루마리나 마법서를 읽지 않았습니다 (문맹).",
    "you have never polymorphed an object.": "아이템을 변이시킨 적이 없습니다 (물체 변이 금지).",
    "you have never changed form.": "몸을 변신시킨 적이 없습니다 (자가 변이 금지).",
    "you have used no wishes.": "소원을 한 번도 사용하지 않았습니다 (무소원).",
    "you have attempted no wishes.": "소원을 한 번도 시도하지 않았습니다 (무소원).",
    "you have not made any wishes.": "소원을 한 번도 사용하지 않았습니다 (무소원).",
    "character rerolling was not enabled.": "캐릭터 다시 굴리기를 사용하지 않았습니다.",
    "you have not wished for any artifacts.": "유물을 소원으로 빌지 않았습니다 (유물 소원 금지).",
    "you have never genocided any monsters.": "몬스터를 멸종시킨 적이 없습니다 (무멸종).",
    "you have not genocided any monsters.": "몬스터를 멸종시킨 적이 없습니다 (무멸종).",
    "you have been a nudist.": "갑옷이나 옷을 입지 않고 모험했습니다.",
    "you reached the quest.": "직업 퀘스트에 도달했습니다.",
    "you completed your quest.": "직업 퀘스트를 완료했습니다.",
    "you reached the castle.": "성채에 도달했습니다.",
    "you entered gehennom.": "게헤놈에 진입했습니다.",
    "you obtained the bell of opening.": "열림의 종을 획득했습니다.",
    "you obtained the candelabrum of invocation.": "소환의 촛대를 획득했습니다.",
    "you obtained the book of the dead.": "사자의 서를 획득했습니다.",
    "you performed the invocation ritual.": "소환 의식을 완료했습니다.",
    "you obtained the amulet of yendor.": "옌도르의 아뮬렛을 손에 넣었습니다.",
    "you entered the elemental planes.": "원소의 차원에 진입했습니다.",
    "you entered the astral plane.": "아스트랄 차원에 진입했습니다.",
  };
  const low = s.toLowerCase();
  if (exact[low]) return exact[low];
  if (PACK_EXACT_KO[low]) return PACK_EXACT_KO[low];
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^You have (?:used|made) (\d+) wish(?:es)?\.$/i))) {
    return `소원을 ${m[1]}회 사용했습니다.`;
  }
  if ((m = s.match(/^You have genocided (\d+) (?:species|type)s? of monsters?\.$/i))) {
    return `몬스터 ${m[1]}종을 멸종시켰습니다.`;
  }
  if ((m = s.match(/^You have been polymorphed (\d+) times?\.$/i))) {
    return `${m[1]}회 변신했습니다.`;
  }
  if ((m = s.match(/^You have violated the special Sokoban rules (\d+) times?\.$/i))) {
    return `소코반 특수 규칙을 ${m[1]}회 위반했습니다.`;
  }
  return translateAttributeLineKo(s);
}

export function translateOverviewBranchKo(raw: string): string {
  const s = (raw || "").trim().replace(/\.+$/, "");
  const rangeM = s.match(/^(.+?):\s*levels?\s+(\d+)\s+(up\s+)?to\s+(\d+)$/i);
  if (rangeM) {
    const dir = rangeM[3] ? "에서 위로 " : "~";
    return `${translateOverviewBranchKo(rangeM[1])}: 지하 ${rangeM[2]}층${dir}${rangeM[4]}층`;
  }
  const lvInBranchM = s.match(/^(.+?),\s*level\s+(\d+)$/i);
  if (lvInBranchM) {
    return `${translateOverviewBranchKo(lvInBranchM[1])} ${lvInBranchM[2]}층`;
  }
  const map: Record<string, string> = {
    "the dungeons of doom": "운명의 던전",
    "dungeons of doom": "운명의 던전",
    "the gnomish mines": "노움 광산",
    "gnomish mines": "노움 광산",
    "sokoban": "소코반",
    "the quest": "직업 퀘스트",
    "quest": "직업 퀘스트",
    "fort ludios": "루디오스 요새",
    "gehennom": "게헤놈",
    "vlad's tower": "블라드의 탑",
    "elemental planes": "원소의 차원",
    "the elemental planes": "원소의 차원",
    "dungeon": "던전",
  };
  return map[s.toLowerCase()] || translateLevelDescKo(s);
}

export function translateOverviewLevelKo(raw: string): string {
  const s = (raw || "").trim();
  const m = s.match(/^Level\s+(\d+)(.*)$/i);
  if (m) {
    const rest = m[2].trim();
    return rest ? `지하 ${m[1]}층 (${translateLevelDescKo(rest.replace(/^\(|\)$/g, ""))})` : `지하 ${m[1]}층`;
  }
  return translateLevelDescKo(s);
}

function translateOverviewClauseKo(rawClause: string): string {
  const s = (rawClause || "").trim().replace(/\.+$/, "").trim();
  if (!s) return "";
  const low = s.toLowerCase();
  const exact: Record<string, string> = {
    "you are here": "현재 위치",
    "<- you are here": "← 현재 위치",
    "solved": "퍼즐 완료",
    "the castle": "성채",
    "oracle of delphi": "델파이의 신탁",
    "a primitive area": "원시 구역",
    "a fountain": "분수",
    "fountain": "분수",
    "some fountains": "분수 여러 곳",
    "many fountains": "분수 다수",
    "fountains": "분수 여러 곳",
    "a sink": "세면대",
    "sink": "세면대",
    "some sinks": "세면대 여러 곳",
    "a throne": "왕좌",
    "throne": "왕좌",
    "a grave": "무덤",
    "grave": "무덤",
    "some graves": "무덤 여러 곳",
    "many graves": "무덤 다수",
    "a tree": "나무",
    "some trees": "나무 여러 그루",
    "many trees": "숲 지대",
    "a temple": "신전",
    "temple": "신전",
    "a temple and an altar": "신전 및 제단",
    "a shop": "상점",
    "shop": "상점",
    "some shops": "상점 여러 곳",
    "many shops": "상점 다수",
    "a general store": "잡화점",
    "general store": "잡화점",
    "a scroll shop": "두루마리 상점",
    "a potion shop": "물약 상점",
    "a weapon shop": "무기 상점",
    "an armor shop": "방어구 상점",
    "a tool shop": "도구 상점",
    "a food shop": "식료품점",
    "a book shop": "마법서점",
    "a gem shop": "보석상",
    "a candle shop": "양초 상점",
    "a lighting shop": "조명 도구점",
    "a hardware store": "철물점",
    "used armor dealership": "중고 방어구점",
    "second-hand bookstore": "고서점",
    "liquor emporium": "주류 상점",
    "antique weapons outlet": "무기 상점",
    "delicatessen": "식료품점",
    "jewelers": "보석상",
    "quality apparel and accessories": "고급 의류·도구점",
    "hardware store": "철물점",
    "rare books": "희귀 마법서점",
    "lighting store": "조명 도구점",
    "candle shop": "양초 상점",
    "magic portal": "마법 포털",
    "vibrating square": "진동하는 바닥",
    "bones": "유골층",
  };
  if (exact[low]) return exact[low];
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^an? altar to (.+)$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${deity}의 제단`;
  }
  if ((m = s.match(/^altar\s*\((lawful|neutral|chaotic|unaligned)\)$/i))) {
    const aMap: Record<string, string> = { lawful: "질서", neutral: "중립", chaotic: "혼돈", unaligned: "무소속" };
    return `${aMap[m[1].toLowerCase()]}의 제단`;
  }
  if ((m = s.match(/^stairs (up|down) to (.+)$/i))) {
    const dir = m[1].toLowerCase() === "up" ? "올라가는 계단" : "내려가는 계단";
    return `${translateOverviewBranchKo(m[2])} 방면 ${dir}`;
  }
  if ((m = s.match(/^(?:magic )?portal to (.+)$/i))) {
    return `${translateOverviewBranchKo(m[1])} 방면 포털`;
  }
  if ((m = s.match(/^summoned by (?:the )?(.+)$/i))) {
    const leaderMap: Record<string, string> = {
      norn: "노른",
      "lord carnarvon": "카나본 경",
      pelias: "펠리아스",
      "shaman karnov": "주술사 카르노프",
      hippocrates: "히포크라테스",
      "king arthur": "아서 왕",
      "grand master": "그랜드 마스터",
      "arch priest": "대사제",
      orion: "오리온",
      "master of thieves": "도적 길드장",
      "lord sato": "사토 영주",
      "twoflower": "투플라워",
      "neferet the green": "녹색의 네페레트",
    };
    const ldr = leaderMap[m[1].trim().toLowerCase()] || m[1].trim();
    return `${ldr}의 소환을 받음`;
  }
  if ((m = s.match(/^(\d+)\s+(fountains|sinks|altars|shops|thrones|graves|trees)$/i))) {
    const nMap: Record<string, string> = {
      fountains: "분수",
      sinks: "세면대",
      altars: "제단",
      shops: "상점",
      thrones: "왕좌",
      graves: "무덤",
      trees: "나무",
    };
    return `${nMap[m[2].toLowerCase()]} ${m[1]}곳`;
  }
  return translateTerrainNameKo(s);
}

export function translateOverviewNoteKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  // Don't split "Stairs up to Sokoban, level 7." on the comma inside branch+level!
  if (/^stairs (?:up|down) to /i.test(s) || /^(?:magic )?portal to /i.test(s)) {
    return translateOverviewClauseKo(s);
  }
  const parts = s.split(/,\s*/).map(translateOverviewClauseKo).filter(Boolean);
  return parts.join(", ");
}
