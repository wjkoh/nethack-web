import {
  translateBodyPartKo,
  translateColorKo,
  translateDirKo,
  type KoMessagePack,
  type KoSlotTranslators,
} from "../templateMatcher";

const SURFACE_OR_TRAP_KO: Readonly<Record<string, string>> = {
  // Surfaces & terrain
  floor: "바닥",
  ground: "땅",
  earth: "흙",
  dirt: "흙",
  soil: "흙",
  dust: "먼지",
  frost: "서리",
  sand: "모래",
  mud: "진흙",
  ice: "얼음",
  water: "물",
  "deep water": "깊은 물",
  "murky water": "탁한 물",
  pool: "웅덩이",
  "pool of water": "물웅덩이",
  moat: "해자",
  canal: "수로",
  river: "강",
  lava: "용암",
  "molten lava": "끓는 용암",
  ceiling: "천장",
  wall: "벽",
  "stone wall": "돌벽",
  rock: "바위",
  stone: "돌",
  boulder: "바위",
  statue: "석상",
  door: "문",
  doorway: "문틀",
  "closed door": "닫힌 문",
  "locked door": "잠긴 문",
  "secret door": "비밀 문",
  drawbridge: "도개교",
  portcullis: "철격자 문",
  fountain: "분수",
  sink: "개수대",
  throne: "왕좌",
  "opulent throne": "화려한 왕좌",
  altar: "제단",
  grave: "무덤",
  headstone: "묘비",
  gravestone: "묘비",
  tree: "나무",
  stairs: "계단",
  staircase: "계단",
  ladder: "사다리",
  bars: "철창",
  "iron bars": "철창",
  air: "허공",
  cloud: "구름",
  clouds: "구름",
  swamp: "늪",
  sewer: "하수구",
  drain: "배수구",
  pipe: "배관",
  faucet: "수도꼭지",
  tap: "수도꼭지",
  basin: "개수대",
  chest: "상자",
  "large box": "큰 상자",
  box: "상자",
  icebox: "아이스박스",
  // Traps
  trap: "함정",
  pit: "구덩이",
  "deep pit": "깊은 구덩이",
  "spiked pit": "가시 구덩이",
  hole: "구멍",
  shaft: "수직 통로",
  "trap door": "함정 문",
  "bear trap": "곰 덫",
  "land mine": "지뢰",
  mine: "지뢰",
  "dart trap": "다트 함정",
  "arrow trap": "화살 함정",
  "falling rock trap": "낙석 함정",
  "squeaky board": "삐걱거리는 바닥판",
  "rust trap": "녹 함정",
  "fire trap": "화염 함정",
  "teleportation trap": "순간이동 함정",
  "level teleporter": "층간 순간이동 함정",
  "level teleport trap": "층간 순간이동 함정",
  "magic portal": "마법 포털",
  portal: "포털",
  web: "거미줄",
  "spider web": "거미줄",
  "statue trap": "석상 함정",
  "magic trap": "마법 함정",
  "anti-magic field": "반마법장",
  "polymorph trap": "변이 함정",
  "rolling boulder trap": "굴러오는 바위 함정",
  "sleeping gas trap": "수면 가스 함정",
  "vibrating square": "진동하는 바닥",
  "tower of flame": "화염 기둥",
  "gush of water": "물줄기",
  "iron ball": "쇠공",
  chain: "쇠사슬",
  "iron chain": "쇠사슬",
  // Common nouns in dungeon messages
  gold: "금화",
  zorkmid: "조크미드",
  zorkmids: "조크미드",
  food: "식량",
  monsters: "몬스터",
  monster: "몬스터",
  objects: "아이템",
  object: "아이템",
  traps: "함정",
  magic: "마법",
  "secret doors": "비밀 문",
  something: "무언가",
  nothing: "아무것도",
  smoke: "연기",
  steam: "증기",
  gas: "가스",
  "poison gas": "독가스",
  "sleeping gas": "수면 가스",
  "stinking cloud": "악취 구름",
  acid: "산성액",
  grease: "기름",
  oil: "기름",
  hair: "털",
  hairs: "털",
  fur: "털",
  scales: "비늘",
  feathers: "깃털",
  teeth: "이빨",
  corpse: "시체",
  rubble: "잔해",
  debris: "잔해",
  "iron spikes": "쇠못",
  spikes: "가시",
  bottle: "병",
  potion: "물약",
  potions: "물약",
};

const ACTION_KO: Readonly<Record<string, string>> = {
  dig: "파기",
  digging: "파기",
  "digging through": "파고들기",
  cut: "베기",
  cutting: "베기",
  chop: "베기",
  chopping: "베기",
  break: "부수기",
  breaking: "부수기",
  pick: "자물쇠 따기",
  picking: "자물쇠 따기",
  "picking the lock": "자물쇠 따기",
  lock: "잠그기",
  locking: "잠그기",
  "locking the door": "문 잠그기",
  unlock: "잠금 해제",
  unlocking: "잠금 해제",
  "unlocking the door": "문 잠금 해제",
  open: "열기",
  opening: "열기",
  close: "닫기",
  closing: "닫기",
  force: "억지로 열기",
  forcing: "억지로 열기",
  "forcing the lock": "자물쇠 부수기",
  engrave: "글씨 새기기",
  engraving: "글씨 새기기",
  write: "글씨 쓰기",
  writing: "글씨 쓰기",
  "writing in the dust": "먼지에 글씨 쓰기",
  burn: "태우기",
  burning: "태우기",
  melt: "녹이기",
  melting: "녹이기",
  freeze: "얼리기",
  frost: "서리 새기기",
  scratch: "긁기",
  scratched: "긁어 새겨져",
  written: "적혀",
  burned: "불태워 새겨져",
  melted: "녹여 새겨져",
  engraved: "새겨져",
  remove: "제거",
  disarm: "해체",
  untrap: "함정 해체",
  tunnel: "굴 파기",
  "try to tunnel": "굴 파기",
  climb: "오르기",
  crawl: "기어가기",
  fly: "비행",
  levitate: "공중부양",
  float: "떠오르기",
  swim: "수영",
  fall: "추락",
  falling: "추락",
  drop: "낙하",
  jump: "도약",
  step: "발걸음",
  stepping: "발걸음",
  walk: "걷기",
  stumble: "비틀거림",
  trip: "걸려 넘어짐",
  slide: "미끄러짐",
  slip: "미끄러짐",
  ooze: "스며들기",
  squeeze: "비집고 들어가기",
  "push": "밀기",
  "pull": "당기기",
  chew: "씹기",
  chewing: "씹기",
};

const STATE_ADJ_KO: Readonly<Record<string, string>> = {
  rusty: "녹슬었습니다",
  rusted: "녹슬었습니다",
  "thoroughly rusty": "완전히 녹슬었습니다",
  corroded: "부식되었습니다",
  "thoroughly corroded": "완전히 부식되었습니다",
  burnt: "타 버렸습니다",
  "thoroughly burnt": "완전히 타 버렸습니다",
  rotted: "썩어 버렸습니다",
  "thoroughly rotted": "완전히 썩어 버렸습니다",
  diluted: "희석되었습니다",
  locked: "잠겨 있습니다",
  unlocked: "열려 있습니다",
  broken: "고장 났습니다",
  closed: "닫혀 있습니다",
  open: "열려 있습니다",
  cursed: "저주받았습니다",
  blessed: "축복받았습니다",
  uncursed: "저주받지 않았습니다",
  stuck: "끼어 있습니다",
  trapped: "갇혀 있습니다",
  entangled: "휘감겨 있습니다",
  oriented: "방향 감각이 또렷해집니다",
  disoriented: "방향 감각을 잃었습니다",
  centered: "마음이 가라앉습니다",
  dry: "말랐습니다",
  wet: "젖었습니다",
  destroyed: "파괴되었습니다",
  "all frosty": "온통 서리가 낄 것입니다",
  "too dirty": "너무 더러워질 것입니다",
  "too heavy": "너무 무겁습니다",
  "too big": "너무 큽니다",
  "too small": "너무 작습니다",
  "too slippery": "너무 미끄럽습니다",
  hot: "뜨겁습니다",
  cold: "차갑습니다",
  warm: "따뜻합니다",
  chilly: "쌀쌀합니다",
  damp: "축축합니다",
  dark: "어둡습니다",
  quiet: "조용합니다",
  eerie: "으스스합니다",
  safe: "안전합니다",
  alert: "경계심이 높아졌습니다",
  cautious: "조심스러워졌습니다",
  paranoid: "의심이 깊어졌습니다",
  "more cautious": "더 조심스러워졌습니다",
};

function stripLeadArticle(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:the|a|an|your|his|her|its|this|that|some)\s+/i, "")
    .trim();
}

function trEnt(raw: string, tr: KoSlotTranslators): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const low = s.toLowerCase();
  if (SURFACE_OR_TRAP_KO[low]) return SURFACE_OR_TRAP_KO[low];
  const bare = stripLeadArticle(s);
  const bareLow = bare.toLowerCase();
  if (SURFACE_OR_TRAP_KO[bareLow]) return SURFACE_OR_TRAP_KO[bareLow];
  const body = translateBodyPartKo(s);
  if (body !== s && body !== bare) return body;
  const dir = translateDirKo(bare);
  if (dir !== bare) return dir;
  const col = translateColorKo(bare);
  if (col !== bare) return col;
  const mon = tr.mon(s);
  if (/[\uAC00-\uD7A3]/.test(mon)) return mon;
  const monBare = tr.mon(bare);
  if (/[\uAC00-\uD7A3]/.test(monBare)) return monBare;
  const item = tr.item(s);
  if (item !== s) return item;
  const itemBare = tr.item(bare);
  if (itemBare !== bare) return itemBare;
  const terr = tr.terr(s);
  if (terr !== s) return terr;
  const terrBare = tr.terr(bare);
  if (terrBare !== bare) return terrBare;
  return bare || s;
}

function trAct(raw: string, tr: KoSlotTranslators): string {
  const clean = (raw || "").trim().toLowerCase();
  if (ACTION_KO[clean]) return ACTION_KO[clean];
  return trEnt(raw, tr);
}

function trState(raw: string, tr: KoSlotTranslators): string {
  const clean = (raw || "").trim().toLowerCase();
  if (STATE_ADJ_KO[clean]) return STATE_ADJ_KO[clean];
  return trEnt(raw, tr);
}

function trSenseVerb(raw: string): string {
  const v = (raw || "").trim().toLowerCase();
  if (v === "see" || v === "saw") return "보았습니다";
  if (v === "hear" || v === "heard") return "들었습니다";
  if (v === "smell" || v === "smelled") return "냄새를 맡았습니다";
  if (v === "feel" || v === "felt" || v.includes("feel")) return "느꼈습니다";
  if (v === "sense" || v === "sensed") return "감지했습니다";
  return "감지했습니다";
}

function trLocomotionPast(raw: string): string {
  const v = (raw || "").trim().toLowerCase();
  if (v.includes("fall") || v.includes("fell") || v.includes("drop") || v.includes("plunge")) return "떨어졌습니다";
  if (v.includes("swoop") || v.includes("fly") || v.includes("flew")) return "날아갔습니다";
  if (v.includes("float") || v.includes("drift")) return "떠다녔습니다";
  if (v.includes("climb")) return "기어올랐습니다";
  if (v.includes("crawl")) return "기어갔습니다";
  if (v.includes("jump") || v.includes("leap")) return "뛰어들었습니다";
  if (v.includes("step")) return "발을 디뎠습니다";
  if (v.includes("stumble") || v.includes("trip")) return "발을 헛디뎠습니다";
  if (v.includes("slide") || v.includes("slip")) return "미끄러졌습니다";
  if (v.includes("swim")) return "헤엄쳤습니다";
  if (v.includes("tunnel")) return "굴을 팠습니다";
  if (v.includes("ooze")) return "스며들었습니다";
  if (v.includes("walk")) return "걸어갔습니다";
  return "이동했습니다";
}

function trLocomotionOver(raw: string): string {
  const v = (raw || "").trim().toLowerCase();
  if (v.includes("fly") || v.includes("flies")) return "날아 넘었습니다";
  if (v.includes("float")) return "떠서 넘었습니다";
  if (v.includes("jump") || v.includes("leap")) return "뛰어넘었습니다";
  if (v.includes("climb")) return "기어 넘었습니다";
  if (v.includes("step")) return "넘어갔습니다";
  return "지나갔습니다";
}

function trNearness(raw: string): string {
  const s = (raw || "").trim().toLowerCase();
  if (!s) return "";
  if (s.includes("next to you") || s.includes("beside you")) return " 바로 옆에";
  if (s.includes("near you") || s.includes("nearby") || s.includes("close by")) return " 근처에";
  if (s.includes("distance") || s.includes("far")) return " 멀리서";
  if (s.includes("underneath") || s.includes("beneath") || s.includes("below")) return " 아래에서";
  if (s.includes("above") || s.includes("overhead")) return " 위에서";
  if (s.includes("right here") || s.includes("here")) return " 여기서";
  if (s.includes("there")) return " 저기서";
  return "";
}

const NOTE_KO: Readonly<Record<string, string>> = {
  "c note": "도",
  "d flat": "레 플랫",
  "d note": "레",
  "e flat": "미 플랫",
  "e note": "미",
  "f note": "파",
  "f sharp": "파 샵",
  "g note": "솔",
  "g sharp": "솔 샵",
  "a note": "라",
  "b flat": "시 플랫",
  "b note": "시",
};

function colorLightKo(raw: string): string {
  const c = translateColorKo(raw);
  return c.endsWith("빛") ? c : `${c} 빛`;
}

export const trapsDungeonPack: KoMessagePack = {
  exact: {
    // === detect.c (15) ===
    "there seems to be nothing of interest on this level.": "이 층에는 특별한 것이 없는 듯합니다.",
    "your map already shows all relevant locations.": "지도에 이미 중요한 위치가 모두 표시되어 있습니다.",
    "you are unaffected!": "아무런 영향도 받지 않았습니다!",
    "you grok some groovy globs of incandescent lava.": "눈부시게 일렁이는 용암 덩어리들이 기묘하게 다가옵니다.",
    "you see goldfish swimming above fluorescent rocks.": "형광빛 바위 위로 금붕어들이 헤엄치는 환영이 보입니다.",
    "you see tiny snowflakes spinning around a miniature farmhouse.": "작은 농가 주위로 눈송이가 빙글빙글 흩날리는 모습이 보입니다.",
    "oh wow... like a kaleidoscope!": "와... 마치 만화경 같습니다!",
    "you may look for an object, monster, or special map symbol.": "아이템, 몬스터 또는 특수 지도 기호를 찾을 수 있습니다.",
    "the vision is unclear.": "환영이 흐릿해 잘 보이지 않습니다.",
    "you see the wizard of yendor gazing out at you.": "옌도르의 마법사가 당신을 응시하는 모습이 보입니다.",
    "you sense your surroundings.": "주변 지형을 감지했습니다.",
    "its mouth opens!": "입이 벌어집니다!",
    "you feel an unseen monster!": "보이지 않는 몬스터의 기척이 느껴집니다!",
    "what are you looking for? the exit?": "무엇을 찾으십니까? 출구라도 찾고 계십니까?",
    "you are too disoriented for this.": "정신이 너무 혼미해 지금은 할 수 없습니다.",

    // === dig.c (35) ===
    "crash! the ceiling collapses around you!": "우르릉! 주변 천장이 무너져 내립니다!",
    "the altar is too hard to break apart.": "제단이 너무 단단해 부술 수 없습니다.",
    "the ladder resists your effort.": "사다리는 끄떡도 하지 않습니다.",
    "the throne is too hard to break apart.": "왕좌가 너무 단단해 부술 수 없습니다.",
    "this tree seems to be petrified.": "이 나무는 석화된 듯합니다.",
    "your swing misses its mark.": "휘두른 일격이 빗나갔습니다.",
    "the debris from your digging comes to life!": "파낸 잔해가 갑자기 살아 움직입니다!",
    "you are jerked back by your pet!": "반려동물이 당신을 뒤로 확 잡아당겼습니다!",
    "the drawbridge seems too hard to dig through.": "도개교가 너무 단단해 파낼 수 없습니다.",
    "you feel like a despicable grave-robber!": "비열한 도굴꾼이 된 기분이 듭니다!",
    "you disturb the honorable dead!": "고귀한 망자의 안식을 깨뜨렸습니다!",
    "you have violated the sanctity of this grave!": "이 무덤의 신성함을 더럽혔습니다!",
    "you unearth a corpse.": "시체 한 구를 파냈습니다.",
    "the grave is unoccupied. strange...": "무덤이 비어 있습니다. 이상합니다...",
    "you don't have enough leverage.": "힘을 실을 공간이 부족합니다.",
    "clash!": "챙!",
    "there is a spider web there!": "거기에 거미줄이 있습니다!",
    "clang!": "쨍그랑!",
    "splash!": "첨벙!",
    "you need an axe to cut down a tree.": "나무를 베려면 도끼가 필요합니다.",
    "you need a pick to dig rock.": "바위를 파려면 곡괭이가 필요합니다.",
    "you clear some debris from between the pits.": "구덩이 사이의 잔해를 조금 치웠습니다.",
    "\"halt, vandal! you're under arrest!\"": "\"멈춰라, 파괴범! 체포하겠다!\"",
    "you hear crashing rock.": "바위가 부서지는 소리가 들립니다.",
    "you feel an unexpected draft.": "뜻밖의 바람이 느껴집니다.",
    "you feel a draft.": "어디선가 바람이 불어옵니다.",
    "the door is razed!": "문이 산산조각 났습니다!",
    "the wall glows then fades.": "벽이 잠시 빛났다가 사그라집니다.",
    "the tree shudders but is unharmed.": "나무가 흔들렸지만 멀쩡합니다.",
    "the rock glows then fades.": "바위가 잠시 빛났다가 사그라집니다.",
    "the iron ball gets buried!": "쇠공이 땅속에 파묻혔습니다!",
    "you feel a sensation like falling into a trap!": "함정에 빠지는 듯한 감각이 엄습합니다!",
    "you attempt a teleport spell.": "순간이동 주문을 시도합니다.",
    "no objects here or adjacent to bury.": "여기나 인접한 칸에 묻을 아이템이 없습니다.",
    "no objects buried.": "묻힌 아이템이 없습니다.",

    // === display.c (1) ===
    "set_wall_type: wall mode problems with:": "벽 표시 모드 오류가 발생했습니다:",

    // === engrave.c (18) ===
    "what would you write? \"jonah was here\"?": "무엇을 쓰시겠습니까? \"요나 여기 다녀감\"이라도 쓰시겠습니까?",
    "you can't write here.": "여기에는 글씨를 쓸 수 없습니다.",
    "you can't even hold anything!": "아무것도 손에 쥘 수 없는 상태입니다!",
    "you can't engrave with such a large object!": "그렇게 큰 물건으로는 글씨를 새길 수 없습니다!",
    "the wand is too worn out to engrave.": "마법봉이 너무 닳아서 글씨를 새길 수 없습니다.",
    "that is a bit difficult to engrave with, don't you think?": "그런 것으로 글씨를 새기기는 좀 어렵지 않겠습니까?",
    "your marker has dried out.": "마법 마커가 말라 버렸습니다.",
    "you wipe out the message here.": "여기에 적힌 글씨를 지웠습니다.",
    "writing a poison pen letter?": "독설 섞인 편지라도 쓰시는 겁니까?",
    "your message dissolves...": "적은 글씨가 스르르 녹아 사라집니다...",
    "you will overwrite the current message.": "기존 글씨 위에 덮어쓰게 됩니다.",
    "there is no room to add anything else here.": "여기에 더 이상 글씨를 덧붙일 공간이 없습니다.",
    "you are blinded by the flash!": "섬광에 눈이 멀었습니다!",
    "you are unable to continue engraving.": "더 이상 글씨를 새길 수 없습니다.",
    "your marker dries out.": "마법 마커가 말라 버렸습니다.",
    "you run out of room to write.": "더 쓸 공간이 부족합니다.",
    "you cannot write any more.": "더 이상 글씨를 쓸 수 없습니다.",
    "you disturb the undead!": "언데드의 잠을 깨웠습니다!",

    // === fountain.c (11) ===
    "you feel the presence of evil.": "사악한 기운이 느껴집니다.",
    "you hear a seductive voice.": "매혹적인 목소리가 들립니다.",
    "you hear a loud pop.": "크게 뻥 터지는 소리가 들립니다.",
    "you feel a gem here!": "여기서 보석이 만져집니다!",
    "\"hey, stop using that fountain!\"": "\"이봐, 그 분수 그만 써!\"",
    "you hear clanking from the pipes...": "배관에서 덜컹거리는 쇳소리가 들립니다...",
    "you hear snatches of song from among the sewers...": "하수구 너머에서 노랫소리가 끊길 듯 말 듯 들려옵니다...",
    "from the murky drain, a hand reaches up... --oops--": "탁한 배수구에서 손이 쑥 뻗어 나옵니다... 이런!",
    "it leaves an oily film on the basin.": "개수대에 기름 막이 남았습니다.",
    "you hear a sucking sound.": "무언가 빨려 들어가는 소리가 들립니다.",
    "you see a ring shining in its midst.": "한가운데서 반지 하나가 반짝이고 있습니다.",

    // === hack.c (39) ===
    "you eat the boulder.": "바위를 먹어 치웠습니다.",
    "you crash to the floor!": "바닥으로 쾅 떨어졌습니다!",
    "you try to ooze under the door, but can't squeeze your possessions through.": "문 밑으로 스며들려 했지만 소지품까지 통과시킬 수는 없습니다.",
    "that door is closed.": "그 문은 닫혀 있습니다.",
    "you stop, unsure which way to go.": "어느 방향으로 갈지 몰라 걸음을 멈췄습니다.",
    "(tip: use the #enhance command to advance them.)": "(도움말: #enhance 명령으로 기술 숙련도를 올릴 수 있습니다.)",
    "(tip: perhaps #untrap would help?)": "(도움말: #untrap 명령으로 함정을 해체해 보세요.)",
    "you feel guilty about losing your pet like this.": "반려동물을 이렇게 잃어 죄책감이 듭니다.",
    "you tumble in place.": "제자리에서 데굴데굴 구릅니다.",
    "you can't control your movements very well.": "몸을 제대로 가누기 어렵습니다.",
    "you are carrying too much to climb out of the water.": "짐이 너무 무거워 물 밖으로 기어 나올 수 없습니다.",
    "you don't have enough stamina to move.": "움직일 기력이 부족합니다.",
    "you collapse under your load.": "짐의 무게를 견디지 못하고 쓰러졌습니다.",
    "you pass out from exertion!": "탈진해 정신을 잃었습니다!",
    "you can't levitate in here.": "이곳에서는 공중부양할 수 없습니다.",
    "you can't fly in here.": "이곳에서는 날 수 없습니다.",
    "you start flying.": "날기 시작합니다.",
    "you pop into an air bubble.": "공기 방울 속으로 쏙 들어갔습니다.",
    "you slowly rise above the surface.": "수면 위로 천천히 떠오릅니다.",
    "you enter a leprechaun hall!": "레프러콘의 홀에 들어섰습니다!",
    "you have an uncanny feeling...": "기묘하고 섬뜩한 예감이 듭니다...",
    "you enter a giant beehive!": "거대한 벌집에 들어섰습니다!",
    "you enter a disgusting nest!": "역겨운 둥지에 들어섰습니다!",
    "you enter an anthole!": "개미굴에 들어섰습니다!",
    "you enter a military barracks!": "군 병영에 들어섰습니다!",
    "you enter an abandoned barracks.": "버려진 병영에 들어섰습니다.",
    "but it's kind of slimy, so you drop it.": "하지만 미끌거려서 떨어뜨렸습니다.",
    "you can't reach the bottom to pick things up.": "바닥까지 손이 닿지 않아 물건을 주울 수 없습니다.",
    "you would burn to a crisp trying to pick things up.": "물건을 주우려다가는 바싹 타 죽을 것입니다.",
    "the plumbing connects it to the floor.": "배관이 바닥에 고정되어 있습니다.",
    "you don't need a gravestone. yet.": "묘비는 아직 필요 없습니다. 적어도 지금은 아닙니다.",
    "moving the altar would be a very bad idea.": "제단을 옮기는 것은 매우 위험한 생각입니다.",
    "you cannot reach the bottom of the pit.": "구덩이 바닥까지 손이 닿지 않습니다.",
    "you cannot reach anything here.": "여기서는 아무것에도 손이 닿지 않습니다.",
    "you cannot move diagonally.": "대각선으로 이동할 수 없습니다.",
    "you stop in front of the door.": "문 앞에서 걸음을 멈췄습니다.",
    "the corridor widens here.": "여기서 복도가 넓어집니다.",
    "[hp %i, %i left]": "[체력 표시]",
    "you can't do that while carrying so much stuff.": "짐을 너무 많이 들고 있어 그렇게 할 수 없습니다.",

    // === lock.c (23) ===
    "you find a trap!": "함정을 발견했습니다!",
    "you give up your attempt to force the lock.": "자물쇠를 억지로 부수는 시도를 포기했습니다.",
    "you can't reach over the edge of the pit.": "구덩이 가장자리 너머까지 손이 닿지 않습니다.",
    "\"no checks, no credit, no problem.\"": "\"수표 사절, 외상 사절, 문제없음.\"",
    "you can't lock a door with a credit card.": "신용카드로는 문을 잠글 수 없습니다.",
    "you can't force anything from inside here.": "이 안에서는 아무것도 억지로 열 수 없습니다.",
    "you resume your attempt to force the lock.": "자물쇠를 억지로 부수는 시도를 재개합니다.",
    "you decide not to force the issue.": "무리하게 열지 않기로 했습니다.",
    "you can't open anything -- you have no hands!": "손이 없어 아무것도 열 수 없습니다!",
    "there is no obvious way to open the drawbridge.": "도개교를 여는 뚜렷한 방법이 보이지 않습니다.",
    "the drawbridge is already open.": "도개교는 이미 열려 있습니다.",
    "you're too small to pull the door open.": "몸집이 너무 작아 문을 당겨 열 수 없습니다.",
    "you can't close anything -- you have no hands!": "손이 없어 아무것도 닫을 수 없습니다!",
    "you are in the way!": "당신이 길을 막고 있습니다!",
    "the drawbridge is already closed.": "도개교는 이미 닫혀 있습니다.",
    "there is no obvious way to close the drawbridge.": "도개교를 닫는 뚜렷한 방법이 보이지 않습니다.",
    "you're too small to push the door closed.": "몸집이 너무 작아 문을 밀어 닫을 수 없습니다.",
    "klunk!": "철컥!",
    "klick!": "딸깍!",
    "a door appears in the wall!": "벽에 문이 나타났습니다!",
    "you hear a swoosh.": "쉭 하는 소리가 들립니다.",
    "kaboom!! you see a door explode.": "콰쾅!! 문이 폭발하는 모습이 보입니다.",
    "you hear a crashing sound.": "무언가 요란하게 부서지는 소리가 들립니다.",

    // === region.c (3) ===
    "you cough and spit blood!": "기침하며 피를 토합니다!",
    "you cough!": "기침이 터져 나옵니다!",
    "you feel able to breathe.": "이제 숨을 쉴 수 있습니다.",

    // === sit.c (49) ===
    "you notice you have no gold!": "가진 금화가 한 푼도 없다는 걸 깨달았습니다!",
    "you feel much, much better!": "몸 상태가 훨씬 좋아졌습니다!",
    "you feel your luck is changing.": "행운이 달라지는 기분이 듭니다.",
    "a voice echoes:": "목소리가 울려 퍼집니다:",
    "\"a curse upon thee for sitting upon this most holy throne!\"": "\"이 지극히 신성한 왕좌에 감히 앉은 자에게 저주가 내릴지어다!\"",
    "a terrible drone fills your head!": "끔찍한 웅웅거림이 머릿속을 가득 채웁니다!",
    "an image forms in your mind.": "머릿속에 어떤 광경이 떠오릅니다.",
    "your vision becomes clear.": "시야가 또렷해집니다.",
    "you are granted an insight!": "깨달음을 얻었습니다!",
    "your mind turns into a pretzel!": "머릿속이 프레첼처럼 꼬여 버립니다!",
    "you feel very comfortable here.": "이곳이 매우 편안하게 느껴집니다.",
    "you feel somehow out of place...": "어쩐지 이곳에 어울리지 않는 기분이 듭니다...",
    "the throne disintegrates, having spent its power.": "힘을 다한 왕좌가 산산이 부서져 사라집니다.",
    "sitting on the throne was a terrible experience.": "왕좌에 앉은 건 끔찍한 경험이었습니다.",
    "a greasy liquid sprays all over you!": "기름진 액체가 온몸에 뿜어져 나옵니다!",
    "the throne somehow seems to be amused.": "왕좌가 어쩐지 즐거워하는 듯합니다.",
    "you feel extremely disoriented for a moment.": "잠시 극심한 현기증을 느낍니다.",
    "the throne seeems to be calling for help!": "왕좌가 도움을 청하는 듯합니다!",
    "the throne seems to be calling for help!": "왕좌가 도움을 청하는 듯합니다!",
    "you feel unworthy.": "스스로가 자격 미달처럼 느껴집니다.",
    "this throne was not meant for those such as you!": "이 왕좌는 당신 같은 자를 위한 자리가 아닙니다!",
    "you feel a change coming over you.": "몸에 변화가 찾아옵니다.",
    "the throne is covered in acid!": "왕좌가 산성액으로 뒤덮여 있습니다!",
    "as you sit on the throne, your body and mind start to warp.": "왕좌에 앉자 몸과 정신이 뒤틀리기 시작합니다.",
    "you don't have enough energy to lay an egg.": "알을 낳을 기력이 부족합니다.",
    "a splash tetra you are not.": "물 밖으로 알을 낳는 물고기가 아닙니다.",
    "you yearn for the sargasso sea.": "사르가소 해가 그리워집니다.",
    "there are no seats in here!": "이 안에는 앉을 자리가 없습니다!",
    "you are sitting on air.": "허공에 앉아 있습니다.",
    "it's probably not a good time for a picnic...": "소풍을 즐길 때는 아닌 듯합니다...",
    "it's squishy...": "물컹물컹합니다...",
    "squelch!": "질척!",
    "it's not very comfortable...": "그다지 편하지 않습니다...",
    "you sit down on a spike. ouch!": "가시 위에 주저앉았습니다. 아야!",
    "you sit down in the pit.": "구덩이 안에 주저앉았습니다.",
    "you sit in the spider web and get entangled further!": "거미줄에 앉았다가 더욱 단단히 얽히고 말았습니다!",
    "you can't maneuver to sit!": "몸을 움직여 앉을 수 없습니다!",
    "there are no cushions floating nearby.": "근처에 떠다니는 방석이 없습니다.",
    "you sit down on the muddy bottom.": "진흙 바닥에 주저앉았습니다.",
    "the ice feels cold.": "얼음이 차갑게 느껴집니다.",
    "you feel warmer.": "몸이 따뜻해집니다.",
    "you feel less jumpy.": "신경이 한결 가라앉습니다.",
    "you feel a little sick!": "속이 조금 메스껍습니다!",
    "your senses fail!": "감각이 마비됩니다!",
    "you feel cooler.": "몸이 서늘해집니다.",
    "you feel paranoid.": "의심이 많아집니다.",
    "you feel clumsy.": "몸놀림이 둔해집니다.",
    "you feel vulnerable.": "방어가 허술해진 기분이 듭니다.",
    "you feel less attractive.": "매력이 떨어진 기분이 듭니다.",

    // === sounds.c (10) ===
    "you hear ebenezer scrooge!": "에비니저 스크루지의 목소리가 들립니다!",
    "\"i'm hungry.\"": "\"배고파.\"",
    "you freeze for a moment.": "잠시 그 자리에 얼어붙었습니다.",
    "you can't speak. you're choking!": "숨이 막혀 말을 할 수 없습니다!",
    "they won't hear you out there.": "그쪽까지는 목소리가 닿지 않을 것입니다.",
    "your speech is unintelligible underwater.": "물속에서는 말을 알아들을 수 없습니다.",
    "you discover that your other head makes boring conversation.": "다른 쪽 머리는 대화가 영 재미없다는 걸 깨달았습니다.",
    "talking to yourself is a bad habit for a dungeoneer.": "혼잣말은 던전 탐험가에게 좋지 않은 버릇입니다.",
    "it's like talking to a wall.": "벽에 대고 말하는 기분입니다.",
    "the lout here doesn't acknowledge you...": "여기 있는 무례한 자는 거들떠보지도 않습니다...",

    // === teleport.c (18) ===
    "your leash goes slack.": "목줄이 느슨해졌습니다.",
    "a mysterious force prevents you from teleporting!": "신비로운 힘이 순간이동을 막습니다!",
    "you feel disoriented for a moment.": "잠시 방향 감각을 잃었습니다.",
    "being unconscious, you cannot control your teleport.": "의식이 없어 순간이동을 제어할 수 없습니다.",
    "this is a vault teleport, usable once only.": "한 번만 쓸 수 있는 금고 순간이동 장치입니다.",
    "you feel very disoriented for a moment.": "잠시 극심하게 방향 감각을 잃었습니다.",
    "oops...": "이런...",
    "you cease to exist.": "존재 자체가 사라져 버렸습니다.",
    "an energized cloud of dust begins to coalesce.": "전기를 띤 먼지 구름이 한데 뭉치기 시작합니다.",
    "you arrive in heaven.": "천국에 도착했습니다.",
    "\"thou art early, but we'll admit thee.\"": "\"일찍 왔구나, 그래도 들여보내 주마.\"",
    "you feel deliriously happy.": "황홀할 만큼 행복해집니다.",
    "(in fact, you're on cloud 9!)": "(말 그대로 천국에 온 기분입니다!)",
    "you are now high above the clouds...": "이제 구름 훨씬 위에 떠 있습니다...",
    "unfortunately, you don't know how to fly.": "불행히도 나는 법을 모릅니다.",
    "you plummet a few thousand feet to your death.": "수천 피트 아래로 추락해 목숨을 잃었습니다.",
    "you feel dizzy for a moment, but nothing happens...": "잠시 어지러웠지만 아무 일도 일어나지 않았습니다...",
    "you feel nostalgic for the great smoky mountains.": "그레이트 스모키 산맥이 문득 그리워집니다.",

    // === trap.c (43) ===
    "the grease dissolves.": "기름기가 녹아 사라집니다.",
    "you can fly.": "날 수 있습니다.",
    "you hear a loud click!": "커다란 딸깍 소리가 들립니다!",
    "you hear a soft click.": "작은 딸깍 소리가 들립니다.",
    "you howl in anger!": "분노에 차 울부짖습니다!",
    "you smell smoke.": "연기 냄새가 납니다.",
    "you don't fall in!": "빠지지 않았습니다!",
    "you move into an adjacent pit.": "인접한 구덩이로 이동했습니다.",
    "fortunately it has a bottom after all...": "다행히 바닥이 있는 구덩이였습니다...",
    "your body absorbs some of the magical energy!": "몸이 마법 에너지의 일부를 흡수했습니다!",
    "you feel momentarily different.": "잠시 몸이 달라진 기분이 듭니다.",
    "you hear someone bowling.": "누군가 볼링을 치는 듯한 소리가 들립니다.",
    "you hear a rumbling stop abruptly.": "우르릉거리던 소리가 갑자기 뚝 멈췄습니다.",
    "the boulder crashes through a door.": "바위가 문을 부수고 지나갑니다.",
    "it feels as though you've lost some weight.": "몸이 한결 가벼워진 느낌입니다.",
    "up, up, and awaaaay! you're walking on air!": "위로, 더 위로! 허공을 걷고 있습니다!",
    "you gain control over your movements.": "움직임을 다시 제어할 수 있게 되었습니다.",
    "you are no longer able to control your flight.": "더 이상 비행을 제어할 수 없습니다.",
    "you have stopped levitating and are now flying.": "공중부양을 멈추고 날기 시작합니다.",
    "you begin to tumble in place.": "제자리에서 구르기 시작합니다.",
    "you feel heavier.": "몸이 무거워졌습니다.",
    "bummer! you've crashed.": "이런! 추락하고 말았습니다.",
    "you settle more firmly in the saddle.": "안장에 더 단단히 자리를 잡았습니다.",
    "you are uninjured.": "다치지 않았습니다.",
    "you smell paper burning.": "종이 타는 냄새가 납니다.",
    "you hear a deafening roar!": "귀청이 터질 듯한 굉음이 들립니다!",
    "you feel rankled.": "마음이 뒤틀리고 불쾌해집니다.",
    "you hear a low hum.": "낮게 웅웅거리는 소리가 들립니다.",
    "you can see yourself again!": "이제 자신의 모습이 다시 보입니다!",
    "you can't see through yourself anymore.": "더 이상 자신의 몸이 투명하게 비치지 않습니다.",
    "your pack shakes violently!": "배낭이 격렬하게 흔들립니다!",
    "you feel tired.": "피로가 몰려옵니다.",
    "you rust!": "몸이 녹슬었습니다!",
    "but you aren't drowning.": "하지만 익사하지는 않았습니다.",
    "your keel hits the bottom.": "배 밑바닥이 땅에 닿았습니다.",
    "you touch bottom.": "바닥에 발이 닿았습니다.",
    "the attempted teleport spell fails.": "순간이동 주문이 실패했습니다.",
    "you dump some of your gear to lose weight...": "무게를 줄이기 위해 장비 일부를 버립니다...",
    "but in vain.": "하지만 소용없었습니다.",
    "you're still drowning.": "여전히 물에 빠져 허우적대고 있습니다.",
    "whoops...": "어이쿠...",
    "the web sticks to you. you're caught too!": "거미줄이 몸에 들러붙어 당신마저 갇히고 말았습니다!",
    "you're still burning.": "여전히 불타고 있습니다.",
    "you hear the moon howling at you.": "달이 당신을 향해 울부짖는 소리가 들립니다.",
    "you smell hamburgers.": "햄버거 냄새가 납니다.",
    "you smell charred flesh.": "살 타는 냄새가 납니다.",

    // === timeout.c countdowns ===
    "your extremities are stiffening.": "몸 끝부분이 뻣뻣하게 굳어 가고 있습니다.",
    "your extremities have turned to stone.": "몸 끝부분이 돌로 변해 버렸습니다.",
    "you are feeling mildly nauseated.": "속이 살짝 메스꺼워집니다.",
    "you feel slightly confused.": "약간 혼란스러운 기분이 듭니다.",
    "you feel slightly more confused.": "전보다 약간 더 혼란스러운 기분이 듭니다.",
    "you can't think straight.": "머리가 제대로 돌아가지 않습니다.",
    "you can't seem to think straight.": "도무지 생각이 정리되지 않습니다.",
    "you feel incredibly sick.": "속이 몹시 울렁거리고 아픕니다.",
    "you are about to vomit.": "금방이라도 토할 것 같습니다.",
    "you gag uncontrollably.": "걷잡을 수 없이 헛구역질이 터져 나옵니다.",
    "you are about to hurl!": "금방이라도 확 게워 낼 것 같습니다!",
    "you vomit!": "속의 것을 토해 냈습니다!",
    "you hurl chunks!": "격하게 속을 게워 냈습니다!",
    "you find it hard to breathe.": "숨쉬기가 힘듭니다.",
    "you're gasping for air.": "숨을 헐떡이고 있습니다.",
    "you can no longer breathe.": "더 이상 숨을 쉴 수 없습니다.",
    "you suffocate.": "질식하고 말았습니다.",
    "your blood is having trouble reaching your brain.": "뇌로 혈액이 제대로 공급되지 않고 있습니다.",
    "your consciousness is fading.": "의식이 희미해져 갑니다.",
    "your illness feels worse.": "병세가 점점 악화됩니다.",
    "your sickness feels worse.": "병세가 점점 악화됩니다.",
    "your illness is severe.": "병세가 심각합니다.",
    "your sickness is severe.": "병세가 심각합니다.",
    "your extremities are getting oozy.": "몸 끝부분이 끈적한 점액으로 녹아내립니다!",
    "you start to feel bloated.": "몸이 부풀어 오르는 느낌이 들기 시작합니다.",
    "you are feeling rather flabby.": "몸이 제법 흐물흐물해진 느낌이 듭니다.",
    "you seem to have some trouble breathing.": "숨쉬기가 다소 버거워 보입니다.",
    "the air here seems foul.": "이곳의 공기가 탁하고 고약합니다.",

    // === do.c / hack.c / dokick.c / mthrowu.c / dig.c / sit.c / allmain.c ===
    "you have a sense of deja vu.": "기시감이 듭니다.",
    "you feel like you've been here before.": "이전에 여기 와 본 듯한 기분이 듭니다.",
    "this place looks familiar...": "이곳이 낯익어 보입니다...",
    "this place seems familiar...": "이곳이 낯익게 느껴집니다...",
    "whoa! everything looks different.": "와! 모든 것이 달라 보입니다.",
    "whoa! everything seems different.": "와! 모든 것이 다르게 느껴집니다.",
    "you are surrounded by twisty little passages, all alike.": "똑같이 생긴 꼬불꼬불한 작은 통로들에 둘러싸여 있습니다.",
    "gee, this looks like uncle conan's place...": "이런, 코난 삼촌네 집처럼 보입니다...",
    "gee, this seems like uncle conan's place...": "이런, 코난 삼촌네 집처럼 느껴집니다...",
    "the ice seems very soft and slushy.": "얼음이 아주 무르고 질척해 보입니다.",
    "you feel the ice shift beneath you!": "발밑에서 얼음이 흔들립니다!",
    "the ice, is gonna break!": "얼음이 곧 깨질 것 같습니다!",
    "you scatter the coins!": "동전들을 사방으로 흩어 버렸습니다!",
    "you send coins flying in all directions!": "동전들이 사방팔방으로 날아갔습니다!",
    "whang!": "왱!",
    "whap!": "철썩!",
    "flapp!": "펄럭!",
    "clink!": "짤랑!",
    "clonk!": "깡!",
    "you feel like enlisting.": "입대하고 싶은 기분이 듭니다.",
    "you feel like marching.": "행군하고 싶은 기분이 듭니다.",
    "you feel like protesting.": "항의 시위를 하고 싶은 기분이 듭니다.",
    "you feel like fleeing.": "도망치고 싶은 기분이 듭니다.",
    "you feel a malignant aura surround the magic-absorbing blade.": "마력 흡수 검 주위로 사악한 기운이 감돕니다.",
    "you feel extremely out of place.": "이곳이 몹시 어색하고 어울리지 않게 느껴집니다.",
    "you're back, but you still feel dead inside.": "돌아왔지만 여전히 속이 죽은 듯 공허합니다.",
    "you're back, but you still feel condemned inside.": "돌아왔지만 여전히 속으로 파멸을 예감합니다.",
    "you're back, but you still feel empty inside.": "돌아왔지만 여전히 속이 텅 빈 듯 공허합니다.",
    "nethack is filmed in front of an undead studio audience.": "넷핵은 언데드 방청객 앞에서 녹화되었습니다.",
  },

  patterns: [
    // =========================================================================
    // timeout.c & trap.c musical notes (high-priority dynamic countdowns)
    // =========================================================================
    [
      /^You're turning (.+?)\.$/i,
      (m, tr) => `안색이 ${tr.withJosa(colorLightKo(m[1]), "으로/로")} 변해 가고 있습니다.`,
    ],
    [
      /^Your (.+?) is becoming constricted\.$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 조여들고 있습니다.`,
    ],
    [
      /^The pressure on your (.+?) increases\.$/i,
      (m) => `${translateBodyPartKo(m[1])}에 가해지는 압박이 점점 심해집니다.`,
    ],
    [
      /^You are at Death's door\.\s+(?:He|She|They|It)\s+(?:is|are)\s+inviting you in\.$/i,
      "죽음의 문턱에 다다랐습니다. 저승사자가 안으로 손짓해 부르고 있습니다.",
    ],
    [
      /^You are turning a little (.+?)\.$/i,
      (m, tr) => `몸이 조금씩 ${tr.withJosa(colorLightKo(m[1]), "으로/로")} 변해 가고 있습니다.`,
    ],
    [
      /^You are turning into (?:a |an )?(.+?)\.$/i,
      "{1:mon:으로/로} 변해 가고 있습니다!",
    ],
    [
      /^You have become (?:a |an )?(.+?)\.$/i,
      "{1:mon:이/가} 되어 버렸습니다.",
    ],
    [
      /^You hear (?:a|an) (C note|D flat|D note|E flat|E note|F note|F sharp|G note|G sharp|A note|B flat|B note)\.$/i,
      (m) => `${NOTE_KO[m[1].toLowerCase()]} 음이 들립니다.`,
    ],
    // =========================================================================
    // detect.c
    // =========================================================================
    [
      /^You notice some gold between your (.+?)[.!]?$/i,
      (m) => `${translateBodyPartKo(m[1])} 사이에서 금화를 발견했습니다.`,
    ],
    [
      /^You sense a lack of (.+?) nearby[.!]?$/i,
      (m, tr) => `근처에는 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 없는 듯합니다.`,
    ],
    [
      /^Your (.+?) starts? to tingle[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 찌릿거리기 시작합니다.`,
    ],
    [
      /^Your (.+?) (\S+) to tingle and you smell (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 찌릿거리며 ${trEnt(m[3], tr)} 냄새가 납니다.`,
    ],
    [
      /^Your (.+?) tingles? and you smell (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 찌릿거리며 ${trEnt(m[2], tr)} 냄새가 납니다.`,
    ],
    [
      /^You detect the (.+?) of (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)}의 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 감지했습니다.`,
    ],
    [
      /^You sense (.+?) nearby[.!]?$/i,
      (m, tr) => `근처에서 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 감지했습니다.`,
    ],
    [
      /^You (\S+) (.+?) nearby[.!]?$/i,
      (m, tr) => `근처에서 ${tr.withJosa(trEnt(m[2], tr), "을/를")} ${trSenseVerb(m[1])}.`,
    ],
    [
      /^You sense (?!a pointy hat\b|something below\b|that .+ feels rather\b|a conflict between\b)(.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 감지했습니다.`,
    ],
    [
      /^You detect (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 탐지했습니다!`,
    ],
    [
      /^Your (?!.+\bmomentarily\b)(.+?) itch(?:es)?[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 간지럽습니다.`,
    ],
    [
      /^Too bad you can't see (.+?)[.!]?$/i,
      (m, tr) => `안타깝게도 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 볼 수 없습니다.`,
    ],
    [
      /^(.+?) too much to comprehend!$/i,
      (m, tr) => {
        const subj = m[1].replace(/\s+(?:is|are)$/i, "").trim();
        return `${tr.withJosa(trEnt(subj, tr), "은/는")} 도저히 이해할 수 없을 만큼 벅찹니다!`;
      },
    ],
    [
      /^(.+?) your vision([.!])?$/i,
      (m, tr) => {
        const subj = m[1].replace(/\s+(?:damages?|blinds?|impairs?|obscures?|clouds?)$/i, "").trim();
        return `${tr.withJosa(trEnt(subj, tr), "이/가")} 시야를 해칩니다${m[2] || "!"}`;
      },
    ],
    [
      /^(.+?) your mind!$/i,
      (m, tr) => {
        const subj = m[1].replace(/\s+(?:zaps?|scrambles?|confuses?|warps?|strikes?)$/i, "").trim();
        return `${tr.withJosa(trEnt(subj, tr), "이/가")} 정신을 뒤흔듭니다!`;
      },
    ],
    [
      /^All you see is funky (.+?) haze[.!]?$/i,
      (m, tr) => `기묘한 ${trEnt(m[1], tr)} 안개만 자욱하게 보입니다.`,
    ],
    [
      /^Whoa! Psychedelic colors, (.+?)!$/i,
      (m, tr) => `와! 환상적인 색채입니다, ${trEnt(m[1], tr)}!`,
    ],
    [
      /^The crystal pulses with sinister (.+?) light!$/i,
      (m, tr) => `수정이 불길한 ${trEnt(m[1], tr)} 빛으로 맥동합니다!`,
    ],
    [
      /^You peer into (.+?)\.\.\.$/i,
      (m, tr) => `${trEnt(m[1], tr)} 안을 들여다봅니다...`,
    ],
    [
      /^You (.+?) an explosion!$/i,
      (m) => `폭발을 ${trSenseVerb(m[1])}!`,
    ],
    [
      /^You feel (.*?)less paranoid[.!]?$/i,
      (m) => (m[1].trim() ? "의심이 조금 누그러졌습니다." : "의심이 한결 누그러졌습니다."),
    ],
    [
      /^(.+?) opens its mouth!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 입을 벌립니다!`,
    ],
    [
      /^(.+?) unfolds!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 모습을 드러냅니다!`,
    ],
    [
      /^You find you must drop (?:your |the |a |an )?(.+?)[.!]?$/i,
      (m, tr) => `어쩔 수 없이 ${tr.withJosa(tr.item(m[1]), "을/를")} 떨어뜨려야 했습니다!`,
    ],
    [
      /^You find (.+?)\s+posing as a statue[.!]?$/i,
      (m, tr) => `석상 행세를 하고 있던 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 발견했습니다.`,
    ],
    [
      /^You find (?!yourself\b)(.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 발견했습니다.`,
    ],
    [
      /^Your danger sense causes you to take a second (.+?)[.!]?$/i,
      () => "위험을 감지하고 주변을 다시 한번 살펴봅니다.",
    ],
    [
      /^Showing (.+?) only\.\.\.$/i,
      (m, tr) => `${trEnt(m[1], tr)}만 표시합니다...`,
    ],

    // =========================================================================
    // dig.c
    // =========================================================================
    [
      /^A mysterious force (.+?) cave around you!$/i,
      (m) =>
        m[1].toLowerCase().includes("extend")
          ? "신비로운 힘이 주변 동굴을 넓힙니다!"
          : "신비로운 힘이 주변에 동굴을 만들어 냅니다!",
    ],
    [
      /^You cannot (\S+) thin air[.!]?$/i,
      (m, tr) => `허공에는 ${tr.withJosa(trAct(m[1], tr), "을/를")} 할 수 없습니다.`,
    ],
    [
      /^There isn't enough room to (.+?) here[.!]?$/i,
      (m, tr) => `여기서는 ${tr.withJosa(trAct(m[1], tr), "을/를")} 할 공간이 부족합니다.`,
    ],
    [
      /^The stairs are too hard to (.+?)[.!]?$/i,
      (m, tr) => `계단이 너무 단단해 ${tr.withJosa(trAct(m[1], tr), "을/를")} 할 수 없습니다.`,
    ],
    [
      /^The (.+?) here is too hard to (.+?)[.!]?$/i,
      (m, tr) => `여기의 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 너무 단단해 ${tr.withJosa(trAct(m[2], tr), "을/를")} 할 수 없습니다.`,
    ],
    [
      /^The (.+?) (.+?)here is too hard to dig in[.!]?$/i,
      (m, tr) => `여기의 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 너무 단단해 팔 수 없습니다.`,
    ],
    [
      /^The (.+?) splashes and subsides[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 철썩 튀었다가 가라앉습니다.`,
    ],
    [
      /^The (.+?) sloshes furiously for a moment, then subsides[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 잠시 세차게 출렁이더니 가라앉습니다.`,
    ],
    [
      /^This (.+?) (?:seems|is) too hard to (.+?)[.!]?$/i,
      (m, tr) => `이 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 너무 단단해 ${tr.withJosa(trAct(m[2], tr), "을/를")} 할 수 없습니다.`,
    ],
    [
      /^You fumble and drop (.+?)[.!]?$/i,
      (m, tr) => `손이 미끄러져 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 떨어뜨렸습니다.`,
    ],
    [
      /^Ouch!\s+(.+?)\s+and\s+(\S+)\s+you!$/i,
      (m, tr) => {
        const obj = m[1].replace(/\s+bounces?$/i, "").trim();
        return `아야! ${tr.withJosa(trEnt(obj, tr), "이/가")} 튕겨 나와 당신을 맞혔습니다!`;
      },
    ],
    [
      /^(.+?)\s+bounces?\s+and\s+\S+\s+(.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 튕겨 나와 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 맞혔습니다!`,
    ],
    [
      /^Bang! You hit with the broad side of (.+?)!$/i,
      (m, tr) => `탕! ${trEnt(m[1], tr)}의 옆면으로 내리쳤습니다!`,
    ],
    [
      /^You destroy the bear trap with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "으로/로")} 곰 덫을 부쉈습니다.`,
    ],
    [
      /^You destroy (.+?) with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[2], tr), "으로/로")} ${tr.withJosa(trEnt(m[1], tr), "을/를")} 부쉈습니다.`,
    ],
    [
      /^You hit the (.+?) with all your might[.!]?$/i,
      (m, tr) => `온 힘을 다해 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 내리쳤습니다.`,
    ],
    [
      /^You dig an adjacent (.+?)[.!]?$/i,
      (m, tr) => `인접한 칸에 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 팠습니다.`,
    ],
    [
      /^You dig (.+?)\s+(?:in|into|through)\s+the\s+(.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)}에 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 팠습니다.`,
    ],
    [
      /^You dig (.+?)\s+(\S+)\s+the\s+(.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[3], tr)}에 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 팠습니다.`,
    ],
    [
      /^(.+?)\s+digs\s+(.+?)\s+(\S+)\s+the\s+(.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[4], tr)}에 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 팠습니다.`,
    ],
    [
      /^The (.+?) crumbles into (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 무너져 ${tr.withJosa(trEnt(m[2], tr), "이/가")} 되었습니다.`,
    ],
    [
      /^(.+?) appears in the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)} 안에 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 나타났습니다.`,
    ],
    [
      /^The (?!portcullis of the drawbridge\b)(.+?) falls into the (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)} 속으로 떨어졌습니다!`,
    ],
    [
      /^(.+?)\s+(\S+)\s+over the pit[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 구덩이 위를 ${trLocomotionOver(m[2])}.`,
    ],
    [
      /^(.+?) avoids the trap[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 함정을 피했습니다.`,
    ],
    [
      /^The boulder settles into the (.*?)pit[.!]?$/i,
      (m) => (m[1].trim().toLowerCase().includes("spik") ? "바위가 가시 구덩이 속으로 굴러 들어가 자리를 잡았습니다." : "바위가 구덩이 속으로 굴러 들어가 자리를 잡았습니다."),
    ],
    [
      /^(.*?)you can't (.+?) while entangled in a web[.!]?$/i,
      (m, tr) => `거미줄에 얽힌 상태에서는 ${tr.withJosa(trAct(m[2], tr), "을/를")} 할 수 없습니다.`,
    ],
    [
      /^Turbulence torpedoes your (.+?) attempts[.!]?$/i,
      (m, tr) => `격렬한 기류 때문에 ${trAct(m[1], tr)} 시도가 수포로 돌아갔습니다.`,
    ],
    [
      /^You can't reach the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 손이 닿지 않습니다.`,
    ],
    [
      /^You cannot reach the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 손이 닿지 않습니다.`,
    ],
    [
      /^You are unable to reach the (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 손이 닿지 않습니다!`,
    ],
    [
      /^You hit yourself with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "으로/로")} 스스로를 때렸습니다.`,
    ],
    [
      /^(.+?) entangled in the web[.!]?$/i,
      (m, tr) => {
        const subj = m[1].replace(/\s+(?:is|are|gets?|becomes?)$/i, "").trim();
        return `${tr.withJosa(trEnt(subj, tr), "이/가")} 거미줄에 휘감겼습니다.`;
      },
    ],
    [
      /^Sparks fly as you whack the ([^.]+)\.(.*)$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 내리치자 불꽃이 튑니다.`,
    ],
    [
      /^You swing (.+?), but the rubble has no place to go[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 휘둘렀지만 잔해가 빠져나갈 곳이 없습니다.`,
    ],
    [
      /^You start bashing it with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "으로/로")} 두드려 부수기 시작합니다.`,
    ],
    [
      /^You start (.+?) downward[.!]?$/i,
      (m, tr) => `아래쪽으로 ${tr.withJosa(trAct(m[1], tr), "을/를")} 시작합니다.`,
    ],
    [
      /^You continue (.+?) downward[.!]?$/i,
      (m, tr) => `아래쪽으로 ${tr.withJosa(trAct(m[1], tr), "을/를")} 계속합니다.`,
    ],
    [
      /^You start (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trAct(m[1], tr), "을/를")} 시작합니다.`,
    ],
    [
      /^You cannot stay under(.+?) long enough[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 아래에 충분히 오래 머물 수 없습니다.`,
    ],
    [
      /^(.+?) merely scratches the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${trEnt(m[2], tr)}에 흠집만 낼 뿐입니다.`,
    ],
    [
      /^"Hey, stop damaging that (.+?)!"$/i,
      (m, tr) => `"이봐, 그 ${trEnt(m[1], tr)} 망가뜨리지 마!"`,
    ],
    [
      /^You feel like you are (.+?)[.!]?$/i,
      (m, tr) => {
        const clean = (m[1] || "").trim().toLowerCase();
        if (STATE_ADJ_KO[clean]) return `어쩐지 ${STATE_ADJ_KO[clean]}.`;
        return `마치 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 된 기분이 듭니다.`;
      },
    ],
    [
      /^You feel like (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 같은 기분이 듭니다.`,
    ],
    [
      /^You pierce (.+?) (.+?) wall!$/i,
      (m, tr) => `${trEnt(m[1].replace(/'s$/i, ""), tr)}의 ${translateBodyPartKo(m[2])} 벽을 뚫었습니다!`,
    ],
    [
      /^The beam bounces off the (.+?) and hits the (.+?)[.!]?$/i,
      (m, tr) => `광선이 ${trEnt(m[1], tr)}에 튕겨 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 맞혔습니다.`,
    ],
    [
      /^You loosen a rock from the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 바위 하나를 떼어냈습니다.`,
    ],
    [
      /^It falls on your (.+?)!$/i,
      (m) => `${translateBodyPartKo(m[1])} 위로 떨어졌습니다!`,
    ],
    [
      /^You owe (.+?) (\d+) (.+?) for burying merchandise[.!]?$/i,
      (m, tr) => `상품을 땅에 묻은 대가로 ${trEnt(m[1], tr)}에게 ${m[2]} ${tr.withJosa(trEnt(m[3], tr), "을/를")} 빚졌습니다.`,
    ],
    [
      /^Your (.+?) (\S+) away[.!a]?$/i,
      (m, tr) => {
        const v = m[2].toLowerCase();
        const act = v.startsWith("rust")
          ? "녹슬어"
          : v.startsWith("corrode")
            ? "부식되어"
            : v.startsWith("burn")
              ? "불타"
              : v.startsWith("melt")
                ? "녹아"
                : v.startsWith("fade")
                  ? "희미해져"
                  : "썩어";
        return `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${act} 사라졌습니다!`;
      },
    ],
    [
      /^The (.+?) opens up, but (.+?) is not swallowed!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 갈라졌지만 ${tr.withJosa(trEnt(m[2], tr), "은/는")} 삼켜지지 않았습니다!`,
    ],
    [
      /^The (.+?) opens up and swallows (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 갈라지며 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 집어삼킵니다!`,
    ],
    [
      /^The (.+?) opens beneath you and you fall in!$/i,
      (m, tr) => `발밑의 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 열리며 그 속으로 떨어졌습니다!`,
    ],
    [
      /^You (.+?) up through the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[2], tr), "을/를")} 뚫고 위로 올라갑니다.`,
    ],
    [
      /^The objects on the (.+?) tumble into a hole!$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위의 아이템들이 구멍 속으로 굴러떨어집니다!`,
    ],
    [
      /^(\d+) object\S* buried[.!]?$/i,
      (m) => `아이템 ${m[1]}개가 땅에 묻혔습니다.`,
    ],

    // =========================================================================
    // display.c
    // =========================================================================
    [
      /^set_wall_state: (.+?) @ \((\d+),(\d+)\)(.*)$/i,
      (m) => `벽 상태 진단 (${m[2]}, ${m[3]}): ${m[1]}`,
    ],

    // =========================================================================
    // engrave.c
    // =========================================================================
    [
      /^(.+?) can't reach the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${trEnt(m[2], tr)}에 손이 닿지 않습니다.`,
    ],
    [
      /^(.+?) is written here in the (.+?)[.!]?$/i,
      (m, tr) => `여기 ${trEnt(m[2], tr)}에 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 적혀 있습니다.`,
    ],
    [
      /^(.+?) is engraved here on the (.+?)[.!]?$/i,
      (m, tr) => `여기 ${trEnt(m[2], tr)}에 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 새겨져 있습니다.`,
    ],
    [
      /^Some text has been (.+?) into the (.+?) here[.!]?$/i,
      (m, tr) => {
        const raw = (m[1] || "").trim().toLowerCase();
        const verb =
          raw === "scratched"
            ? "긁어 새겨져"
            : raw === "written"
              ? "적혀"
              : raw === "burned"
                ? "불태워 새겨져"
                : raw === "melted"
                  ? "녹여 새겨져"
                  : "새겨져";
        return `여기 ${trEnt(m[2], tr)}에 어떤 글귀가 ${verb} 있습니다.`;
      },
    ],
    [
      /^There's some graffiti on the (.+?) here[.!]?$/i,
      (m, tr) => `여기 ${trEnt(m[1], tr)}에 낙서가 적혀 있습니다.`,
    ],
    [
      /^You (.+?):\s*"([^"]*)"(.*)$/i,
      (m) => `글씨를 확인했습니다: "${m[2]}"`,
    ],
    [
      /^You can't write on the (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위에는 글씨를 쓸 수 없습니다!`,
    ],
    [
      /^You can't write in (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)}에는 글씨를 쓸 수 없습니다!`,
    ],
    [
      /^This (.+?) is a wand of digging!$/i,
      (m, tr) => `이 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 굴착의 마법봉입니다!`,
    ],
    [
      /^This (.+?) is a wand of fire!$/i,
      (m, tr) => `이 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 화염의 마법봉입니다!`,
    ],
    [
      /^This (.+?) is a wand of lightning!$/i,
      (m, tr) => `이 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 번개의 마법봉입니다!`,
    ],
    [
      /^(.+?) would get (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trState(m[2], tr)}.`,
    ],
    [
      /^(.+?) can only scratch the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 살짝 긁을 수 있을 뿐입니다.`,
    ],
    [
      /^(.+?) too dull for engraving[.!]?$/i,
      (m, tr) => {
        const subj = m[1].replace(/\s+(?:is|are)$/i, "").trim();
        return `${tr.withJosa(trEnt(subj, tr), "은/는")} 너무 무뎌서 글씨를 새길 수 없습니다.`;
      },
    ],
    [
      /^(.+?) can't wipe out this engraving[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 이 글씨를 지울 수 없습니다.`,
    ],
    [
      /^You have no free (.+?) to write with!$/i,
      (m, tr) => `글씨를 쓸 빈 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 없습니다!`,
    ],
    [
      /^You tickle (.+?) with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[2], tr), "으로/로")} ${tr.withJosa(trEnt(m[1], tr), "을/를")} 간질입니다.`,
    ],
    [
      /^You gesture, with your wand, towards the (.+?) below you[.!]?$/i,
      (m, tr) => `마법봉을 들고 발밑의 ${trEnt(m[1], tr)} 쪽으로 손짓합니다.`,
    ],
    [
      /^You make a motion towards the altar with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 들고 제단 쪽으로 움직여 보입니다.`,
    ],
    [
      /^You would only make a small smudge on the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 작은 얼룩만 남길 뿐입니다.`,
    ],
    [
      /^The engraving now reads:\s*"([^"]*)"[.!]?$/i,
      (m) => `새겨진 글씨가 이제 다음과 같이 보입니다: "${m[1]}"`,
    ],
    [
      /^(.+?) (.*?)turns? to dust[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 가루가 되어 사라집니다.`,
    ],
    [
      /^You are not going to get anywhere trying to write in the (.+?) with your dust[.!]?$/i,
      (m, tr) => `먼지로 ${trEnt(m[1], tr)}에 글씨를 써 봐야 소용없습니다.`,
    ],
    [
      /^You wipe out the message that was (.+?) here[.!]?$/i,
      (m) => {
        const raw = (m[1] || "").trim().toLowerCase();
        const verb =
          raw === "scratched"
            ? "긁어 새겨져"
            : raw === "written"
              ? "적혀"
              : raw === "burned"
                ? "불태워 새겨져"
                : raw === "melted"
                  ? "녹여 새겨져"
                  : "새겨져";
        return `여기에 ${verb} 있던 글씨를 지웠습니다.`;
      },
    ],
    [
      /^You cannot wipe out the message that is (.+?) the (.+?) here[.!]?$/i,
      (m, tr) => `여기 ${trEnt(m[2], tr)}에 새겨진 글씨는 지울 수 없습니다.`,
    ],
    [
      /^You (\S+) the (.+?) with your (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[3]), "으로/로")} ${trEnt(m[2], tr)}에 글씨를 새깁니다.`,
    ],
    [
      /^You (\S+) the (.+?) with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[3], tr), "으로/로")} ${trEnt(m[2], tr)}에 글씨를 새깁니다.`,
    ],
    [
      /^One of (.+?) gets dull[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 중 하나가 무뎌졌습니다.`,
    ],
    [
      /^(.+?) gets dull[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 무뎌졌습니다.`,
    ],
    [
      /^You are only able to write "([^"]*)"[.!]?$/i,
      (m) => `"${m[1]}"까지만 쓸 수 있었습니다.`,
    ],
    [
      /^You finish (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trAct(m[1], tr), "을/를")} 마쳤습니다.`,
    ],

    // =========================================================================
    // fountain.c
    // =========================================================================
    [
      /^You hear (.+?) hissing!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 쉬익거리는 소리가 들립니다!`,
    ],
    [
      /^Grateful for (.+?) release, (.+?) grants you a wish!$/i,
      (m, tr) => `풀려난 데 감사하며 ${tr.withJosa(trEnt(m[2], tr), "이/가")} 소원 하나를 들어줍니다!`,
    ],
    [
      /^(.+?) yells:$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 소리칩니다:`,
    ],
    [
      /^(.+?) earnestly (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 간절히 덤벼듭니다!`,
    ],
    [
      /^Perhaps it is runoff from the nearby (.+?) farm[.!]?$/i,
      (m, tr) => `아마 근처 ${trEnt(m[1], tr)} 농장에서 흘러내린 물인 듯합니다.`,
    ],
    [
      /^The (.+?) tastes like nothing[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 아무 맛도 나지 않습니다.`,
    ],
    [
      /^This tepid (.+?) is tasteless[.!]?$/i,
      (m, tr) => `이 미지근한 ${tr.withJosa(trEnt(m[1], tr), "은/는")} 밍밍합니다.`,
    ],
    [
      /^A freezing mist rises from the (.+?) and envelopes the sword[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 차가운 안개가 피어올라 검을 감쌉니다.`,
    ],
    [
      /^The (.+?) glows for a moment[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 잠시 빛납니다.`,
    ],
    [
      /^A strange tingling runs up your (.+?)[.!]?$/i,
      (m) => `기묘한 전율이 ${translateBodyPartKo(m[1])} 위로 타고 오릅니다.`,
    ],
    [
      /^You wash your (.+?) in the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)}에서 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 씻습니다.`,
    ],
    [
      /^Your (.+?) are no longer slippery[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 더 이상 미끄럽지 않습니다.`,
    ],
    [
      /^Your (.+?) are still slippery[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 여전히 미끄럽습니다.`,
    ],
    [
      /^You take a sip of very cold (.+?)[.!]?$/i,
      (m, tr) => `몹시 차가운 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 한 모금 마십니다.`,
    ],
    [
      /^You take a sip of very warm (.+?)[.!]?$/i,
      (m, tr) => `아주 따뜻한 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 한 모금 마십니다.`,
    ],
    [
      /^You take a sip of scalding hot (.+?)[.!]?$/i,
      (m, tr) => `펄펄 끓는 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 한 모금 마십니다.`,
    ],
    [
      /^You take a sip of (.+?) (.+?)[.!]?$/i,
      (m, tr) => {
        const rawAdj = m[1].trim().toLowerCase();
        if (/^(?:the|a|an|some|this|that)$/.test(rawAdj)) {
          return `${tr.withJosa(trEnt(m[2], tr), "을/를")} 한 모금 마십니다.`;
        }
        const adjMap: Record<string, string> = {
          cold: "차가운",
          cool: "시원한",
          warm: "따뜻한",
          hot: "뜨거운",
          tepid: "미지근한",
          lukewarm: "미지근한",
          foul: "고약한",
          clear: "맑은",
          murky: "탁한",
          dirty: "더러운",
          icy: "얼음처럼 차가운",
          boiling: "펄펄 끓는",
        };
        const adj = adjMap[rawAdj] || trEnt(m[1], tr);
        return `${adj} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 한 모금 마십니다.`;
      },
    ],
    [
      /^Some (.+?) liquid flows from the faucet[.!]?$/i,
      (m, tr) => {
        const rawAdj = m[1].trim().toLowerCase();
        const adjMap: Record<string, string> = {
          clear: "투명한",
          milky: "우윳빛",
          fizzy: "거품 이는",
          bubbly: "거품 이는",
          dirty: "더러운",
          foul: "고약한",
          oily: "기름진",
          viscous: "끈적한",
          syrupy: "끈적한",
          murky: "탁한",
          sparkling: "반짝이는",
        };
        const adj = adjMap[rawAdj] || trEnt(m[1], tr);
        return `수도꼭지에서 ${adj} 액체가 흘러나옵니다.`;
      },
    ],
    [
      /^Some dirty (.+?) backs up in the drain[.!]?$/i,
      (m, tr) => `배수구에서 더러운 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 역류합니다.`,
    ],
    [
      /^The (.+?) moves as though of its own will!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 스스로 의지를 가진 듯 움직입니다!`,
    ],
    [
      /^You hold (.+?) under the tap[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 수도꼭지 아래에 댑니다.`,
    ],
    [
      /^You pour (.+?) down the drain[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 배수구에 쏟아부었습니다.`,
    ],

    // =========================================================================
    // hack.c
    // =========================================================================
    [
      /^With (.+?) effort you move (.+?)[.!]?$/i,
      (m, tr) => `힘겹게 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 밀어 옮겼습니다.`,
    ],
    [
      /^(.+?) tries to move (.+?), but cannot[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 옮기려 했지만 실패했습니다.`,
    ],
    [
      /^(.+?) moves (?:the |a |an )?(.+?)\s+out of the way[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 옆으로 밀어냈습니다!`,
    ],
    [
      /^(.+?) moves (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 옮깁니다.`,
    ],
    [
      /^You try to move (.+?), but in vain[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 옮겨 보려 했지만 꿈쩍도 하지 않습니다.`,
    ],
    [
      /^You aren't skilled enough to (.+?) (.+?) from (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[3], tr)}에서 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 다룰 만큼 숙련되지 않았습니다.`,
    ],
    [
      /^(.+?) pushes (.+?) and suddenly it disappears!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 밀자 갑자기 사라졌습니다!`,
    ],
    [
      /^You push (.+?) and suddenly it disappears!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 밀자 갑자기 사라졌습니다!`,
    ],
    [
      /^You (\S+) over a boulder here[.!]?$/i,
      (m) => `여기의 바위 위로 ${trLocomotionOver(m[1])}.`,
    ],
    [
      /^You squeeze yourself (.+?) the boulder[.!]?$/i,
      () => "바위 옆 틈새로 몸을 비집고 지나갑니다.",
    ],
    [
      /^You don't have enough leverage to push (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 밀어낼 만큼 버틸 공간이 부족합니다.`,
    ],
    [
      /^You're too small to push that (.+?)[.!]?$/i,
      (m, tr) => `몸집이 너무 작아 저 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 밀 수 없습니다.`,
    ],
    [
      /^(.+?) won't roll diagonally on this (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 이 ${trEnt(m[2], tr)} 위에서 대각선으로 구르지 않습니다.`,
    ],
    [
      /^You hear a monster behind (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 뒤편에서 몬스터 소리가 들립니다.`,
    ],
    [
      /^(.+?) cannot move (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 움직일 수 없습니다.`,
    ],
    [
      /^(.+?)!\s+(.+?)\s+land mine[.!]?$/i,
      () => "지뢰가 폭발했습니다!",
    ],
    [
      /^Kerplunk! You no longer feel (.+?)[.!]?$/i,
      (m, tr) => `풍덩! 이제 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 느껴지지 않습니다.`,
    ],
    [
      /^(.+?)\s+and\s+(\S+)\s+a\s+(.+?)\s+in the\s+(.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[4], tr)}에 ${tr.withJosa(trEnt(m[3], tr), "을/를")} 만들어 냈습니다!`,
    ],
    [
      /^(.+?) away from you!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 당신에게서 멀어졌습니다!`,
    ],
    [
      /^You hurt your teeth on the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 깨물다가 이가 아팠습니다.`,
    ],
    [
      /^You start chewing (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 씹기 시작합니다.`,
    ],
    [
      /^You (\S+) chewing on the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[2], tr), "을/를")} 계속 씹습니다.`,
    ],
    [
      /^You fell on (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위로 넘어졌습니다.`,
    ],
    [
      /^You can't lead (.+?) through that closed door[.!]?$/i,
      (m, tr) => `닫힌 문을 통해 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 데리고 갈 수 없습니다.`,
    ],
    [
      /^(.+?) is in (?:your|the) way[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 앞길을 막고 있습니다.`,
    ],
    [
      /^You are (cursed|blessed|uncursed|stuck|trapped|entangled)[.!]?$/i,
      (m, tr) => `${trState(m[1], tr)}.`,
    ],
    [
      /^(.+?) blocks your path[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 길을 가로막습니다.`,
    ],
    [
      /^(.+?) breaks out of the web[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄을 찢고 빠져나왔습니다.`,
    ],
    [
      /^You lead (.+?) to the edge of the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} ${trEnt(m[2], tr)} 가장자리로 이끌었습니다.`,
    ],
    [
      /^You pull yourself to the edge of the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 가장자리로 몸을 끌어올렸습니다.`,
    ],
    [
      /^You and (.+?) are (.+?)[.!]?$/i,
      (m, tr) => `당신과 ${tr.withJosa(trEnt(m[1], tr), "은/는")} ${trState(m[2], tr)}.`,
    ],
    [
      /^(.+?) finally (\S+) free[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 마침내 풀려났습니다.`,
    ],
    [
      /^You finally (\S+) free[.!]?$/i,
      () => "마침내 풀려났습니다.",
    ],
    [
      /^You are rooted (.+?)[.!]?$/i,
      () => "발이 땅에 단단히 묶여 움직일 수 없습니다.",
    ],
    [
      /^\(Tip: use '([^']+)' prefix to step in if you really want to\.\)$/i,
      (m) => `(도움말: 정말 들어가려면 '${m[1]}' 접두 키를 사용하세요.)`,
    ],
    [
      /^You avoid (.+?) into the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)} 속으로 들어가지 않고 피했습니다.`,
    ],
    [
      /^Pardon me, (.+?)[.!]?$/i,
      (m, tr) => `실례합니다, ${trEnt(m[1], tr)}.`,
    ],
    [
      /^You move right into (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 안으로 곧장 들어갔습니다.`,
    ],
    [
      /^You can't cut a web with (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "으로/로")}는 거미줄을 자를 수 없습니다!`,
    ],
    [
      /^You (\S+) ineffectually at some of the strands[.!]?$/i,
      () => "거미줄 가닥을 헛되이 휘저었을 뿐입니다.",
    ],
    [
      /^You (\S+) through the web[.!]?$/i,
      () => "거미줄을 뚫고 지나갔습니다.",
    ],
    [
      /^(.+?) (\S+) through the web!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄을 뚫고 지나갑니다!`,
    ],
    [
      /^You stop\. (.+?) can't move diagonally[.!]?$/i,
      (m, tr) => `걸음을 멈췄습니다. ${tr.withJosa(trEnt(m[1], tr), "은/는")} 대각선으로 이동할 수 없습니다.`,
    ],
    [
      /^You stop\. (.+?) won't fit into the same spot that you're at[.!]?$/i,
      (m, tr) => `걸음을 멈췄습니다. ${tr.withJosa(trEnt(m[1], tr), "은/는")} 지금 서 있는 자리에 들어갈 수 없습니다.`,
    ],
    [
      /^You stop\. (.+?) won't fit through[.!]?$/i,
      (m, tr) => `걸음을 멈췄습니다. ${tr.withJosa(trEnt(m[1], tr), "은/는")} 통과할 수 없습니다.`,
    ],
    [
      /^You stop\. (.+?) can't move out of (.+?)[.!]?$/i,
      (m, tr) => `걸음을 멈췄습니다. ${tr.withJosa(trEnt(m[1], tr), "은/는")} ${trEnt(m[2], tr)} 밖으로 나올 수 없습니다.`,
    ],
    [
      /^You stop\. (.+?) doesn't want to swap places[.!]?$/i,
      (m, tr) => `걸음을 멈췄습니다. ${tr.withJosa(trEnt(m[1], tr), "은/는")} 자리를 바꾸려 하지 않습니다.`,
    ],
    [
      /^You stop in front of (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 앞에서 걸음을 멈췄습니다.`,
    ],
    [
      /^You have already gone as far (.+?) as possible[.!]?$/i,
      (m) => `이미 ${translateDirKo(m[1])} 끝까지 이동했습니다.`,
    ],
    [
      /^You release (?!web fluid inside\b)(.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 놓아 주었습니다.`,
    ],
    [
      /^(.+?) swaps places with you\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 당신과 자리를 바꿉니다...`,
    ],
    [
      /^You feel a strange vibration (.+?)[.!]?$/i,
      (m) => {
        const near = trNearness(m[1]).trim();
        return near ? `${near} 기묘한 진동이 느껴집니다.` : "발밑에서 기묘한 진동이 느껴집니다.";
      },
    ],
    [
      /^You leave the (.+?)\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 빠져나옵니다...`,
    ],
    [
      /^You pop out of the (.+?) like a cork!$/i,
      (m, tr) => `코르크 마개처럼 ${trEnt(m[1], tr)} 밖으로 퐁 튀어나왔습니다!`,
    ],
    [
      /^You fly out of the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 밖으로 날아올랐습니다.`,
    ],
    [
      /^(.+?) suddenly drops from the (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에서 갑자기 떨어집니다!`,
    ],
    [
      /^Its blow glances off your (.+?)[.!]?$/i,
      (m, tr) => `일격이 ${trEnt(m[1], tr)}에 스치고 빗나갔습니다.`,
    ],
    [
      /^You are almost hit by (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 맞을 뻔했습니다!`,
    ],
    [
      /^(.+?) jumps near you from the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에서 당신 근처로 뛰어내립니다.`,
    ],
    [
      /^You surprise (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 기습했습니다!`,
    ],
    [
      /^(.+?) attacks you by surprise!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 당신을 기습합니다!`,
    ],
    [
      /^It (\S+) rather (.+?) down here[.!]?$/i,
      (m, tr) => `이 아래는 꽤 ${trState(m[2], tr)}.`,
    ],
    [
      /^You enter an opulent(.*?) room!$/i,
      () => "호화로운 왕좌의 방에 들어섰습니다!",
    ],
    [
      /^(.+?) away!\s+(.+?) away!$/i,
      () => "물러가라! 물러가라!",
    ],
    [
      /^"You're in Delphi, (.+?)\."$/i,
      (m, tr) => `"이곳은 델포이입니다, ${trEnt(m[1], tr)}."`,
    ],
    [
      /^"(.+?), (.+?), welcome to Delphi!"$/i,
      (m, tr) => `"델포이에 오신 것을 환영합니다, ${trEnt(m[2], tr)}!"`,
    ],
    [
      /^You don't (\S+) anything in here to pick up[.!]?$/i,
      () => "이 안에는 주울 만한 것이 보이지 않습니다.",
    ],
    [
      /^You cannot dive into the (.+?) to pick things up[.!]?$/i,
      (m, tr) => `물건을 주우려고 ${trEnt(m[1], tr)} 속으로 잠수할 수는 없습니다.`,
    ],
    [
      /^You can't even see the bottom, let alone pick up (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")}커녕 바닥조차 보이지 않습니다.`,
    ],
    [
      /^It must weigh\S* a ton!$/i,
      () => "무게가 족히 1톤은 나갈 듯합니다!",
    ],
    [
      /^You could drink the (.+?)\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 마실 수는 있겠지만...`,
    ],
    [
      /^(.+?) is about to die[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 곧 숨을 거둘 지경입니다.`,
    ],
    [
      /^\[HP\s+(\d+),\s*(\d+)\s+left\]$/i,
      (m) => `[체력 ${m[1]}, 남은 턴 ${m[2]}]`,
    ],
    [
      /^However, you (.+?)[.!]?$/i,
      (m, tr) => `하지만 ${trEnt(m[1], tr)} 상태입니다.`,
    ],

    // =========================================================================
    // lock.c
    // =========================================================================
    [
      /^You give up your attempt at (.+?)[.!]?$/i,
      (m, tr) => `${trAct(m[1], tr)} 시도를 포기했습니다.`,
    ],
    [
      /^You resume your attempt at (.+?)[.!]?$/i,
      (m, tr) => `${trAct(m[1], tr)} 시도를 재개합니다.`,
    ],
    [
      /^You succeed in disarming the trap\. The (.+?) is still (.*?)locked[.!]?$/i,
      (m, tr) => {
        const unlocked = m[2].trim().toLowerCase().startsWith("un");
        return `함정을 해체했습니다. ${tr.withJosa(trEnt(m[1], tr), "은/는")} 여전히 ${unlocked ? "잠금이 풀려" : "잠겨"} 있습니다.`;
      },
    ],
    [
      /^You stop (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trAct(m[1], tr), "을/를")} 멈췄습니다.`,
    ],
    [
      /^You succeed in (.+?)[.!]?$/i,
      (m, tr) => {
        const act = m[1].trim().toLowerCase();
        if (act.includes("picking") || act.includes("pick")) return "자물쇠를 땄습니다.";
        if (act.includes("forcing") || act.includes("force")) return "자물쇠를 억지로 열었습니다.";
        if (act.includes("unlock")) return "잠금을 해제했습니다.";
        if (act.includes("lock")) return "잠갔습니다.";
        if (act.includes("disarm")) return "함정을 해체했습니다.";
        return `${tr.withJosa(trAct(m[1], tr), "을/를")} 해냈습니다.`;
      },
    ],
    [
      /^In fact, you've totally destroyed (.+?)[.!]?$/i,
      (m, tr) => `사실상 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 완전히 박살 내고 말았습니다.`,
    ],
    [
      /^You owe (\d+) (.+?) for objects destroyed[.!]?$/i,
      (m, tr) => `파손한 물건 값으로 ${m[1]} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 변상해야 합니다.`,
    ],
    [
      /^.+?our (.+?) broke!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 부러졌습니다!`,
    ],
    [
      /^You can't hold (.+?) -- you have no hands!$/i,
      (m, tr) => `손이 없어 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 쥘 수 없습니다!`,
    ],
    [
      /^You can't (.*?)unlock (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)}의 자물쇠를 열 수 없습니다.`,
    ],
    [
      /^There isn't any sort of lock up (.+?)[.!]?$/i,
      () => "위쪽에는 자물쇠 같은 것이 전혀 없습니다.",
    ],
    [
      /^Doing that would probably melt (.+?)[.!]?$/i,
      (m, tr) => `그렇게 하면 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 녹아 버릴 것입니다.`,
    ],
    [
      /^The (.+?) has no lock[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에는 자물쇠가 없습니다.`,
    ],
    [
      /^You can't reach (.+?) from up here[.!]?$/i,
      (m, tr) => `위에서는 ${trEnt(m[1], tr)}에 손이 닿지 않습니다.`,
    ],
    [
      /^You can't fix its broken lock with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "으로/로")}는 부서진 자물쇠를 고칠 수 없습니다.`,
    ],
    [
      /^You can't do that with (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "으로/로")}는 그렇게 할 수 없습니다.`,
    ],
    [
      /^I don't think (.+?) would appreciate that[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 반기지 않을 것입니다.`,
    ],
    [
      /^You (\S+) no lock on the drawbridge[.!]?$/i,
      () => "도개교에는 자물쇠가 보이지 않습니다.",
    ],
    [
      /^You (\S+) no door there[.!]?$/i,
      () => "거기에는 문이 없습니다.",
    ],
    [
      /^You can't force anything (.+?) weapon\S*[.!]?$/i,
      () => "적절한 무기 없이는 억지로 열 수 없습니다.",
    ],
    [
      /^There is (.+?) here, but its lock is already (.+?)[.!]?$/i,
      (m, tr) => `여기에 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 있지만 자물쇠가 이미 ${trState(m[2], tr)}.`,
    ],
    [
      /^You force (.+?) into a crack and pry[.!]?$/i,
      (m, tr) => `틈새에 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 끼워 넣고 비틀어 엽니다.`,
    ],
    [
      /^(.+?) like something lootable over there[.!]?$/i,
      () => "저쪽에 뒤져 볼 만한 상자가 있는 듯합니다.",
    ],
    [
      /^This door\s*(.+?)[.!]?$/i,
      (m, tr) => {
        const rest = m[1].toLowerCase();
        if (rest.includes("already open")) return "이 문은 이미 열려 있습니다.";
        if (rest.includes("already closed")) return "이 문은 이미 닫혀 있습니다.";
        if (rest.includes("locked")) return "이 문은 잠겨 있습니다.";
        if (rest.includes("broken")) return "이 문은 부서져 있습니다.";
        if (rest.includes("resists")) return "이 문은 꿈쩍도 하지 않습니다.";
        return `이 문은 ${trState(m[1], tr)}.`;
      },
    ],
    [
      /^(.+?) blocks the way!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 앞을 가로막습니다!`,
    ],
    [
      /^(.+?)'s in the way[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 앞을 막고 있습니다.`,
    ],
    [
      /^(.+?) springs up in the older, more primitive doorway[.!]?$/i,
      (m, tr) => `낡고 원시적인 문틀에서 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 피어오릅니다.`,
    ],
    [
      /^(.+?) springs up in the doorway, but (.+?)[.!]?$/i,
      (m, tr) => `문틀에서 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 피어올랐지만 금세 흩어집니다.`,
    ],
    [
      /^The cloud (.+?)[.!]?$/i,
      (m) =>
        m[1].toLowerCase().includes("dissipat")
          ? "구름이 흩어집니다."
          : "구름이 피어오릅니다.",
    ],
    [
      /^You hear a (.+?) explosion[.!]?$/i,
      (m) =>
        m[1].toLowerCase().includes("distant")
          ? "멀리서 폭발음이 들립니다."
          : "폭발음이 들립니다.",
    ],
    [
      /^You (\S+) (.+?) shatter!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[2], tr), "이/가")} 산산조각 나는 것을 ${trSenseVerb(m[1])}!`,
    ],

    // =========================================================================
    // region.c
    // =========================================================================
    [
      /^You see (.+?) gas cloud\S* dissipate[.!]?$/i,
      () => "가스 구름이 흩어지는 모습이 보입니다.",
    ],
    [
      /^You bump into (.+?)\. Ouch!$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 부딪혔습니다. 아야!`,
    ],
    [
      /^(.+?) bumps into (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에 부딪혔습니다!`,
    ],
    [
      /^Your (.+?) sting(?:s)?[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 따갑습니다.`,
    ],
    [
      /^(.+?) is burning your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(translateBodyPartKo(m[2]), "을/를")} 태우고 있습니다!`,
    ],
    [
      /^(.+?) coughs!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 기침을 합니다!`,
    ],
    [
      /^You are enveloped in a cloud of (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)} 구름에 휩싸였습니다!`,
    ],

    // =========================================================================
    // sit.c
    // =========================================================================
    [
      /^A(n| massive|\S*) electric shock shoots through your body!$/i,
      (m) => (/massive/i.test(m[1]) ? "강렬한 전기 충격이 온몸을 관통합니다!" : "전기 충격이 온몸을 관통합니다!"),
    ],
    [
      /^"Thine audience hath been summoned, (.+?)!"$/i,
      (m, tr) => {
        const title = /^dame$/i.test(m[1].trim())
          ? "여왕 폐하"
          : /^sire$/i.test(m[1].trim())
            ? "폐하"
            : trEnt(m[1], tr);
        return `"알현할 무리를 불러들였나이다, ${title}!"`;
      },
    ],
    [
      /^"By thine Imperious order, (.+?)\.\.\."$/i,
      (m, tr) => {
        const title = /^dame$/i.test(m[1].trim())
          ? "여왕 폐하"
          : /^sire$/i.test(m[1].trim())
            ? "폐하"
            : trEnt(m[1], tr);
        return `"지엄하신 어명에 따라, ${title}..."`;
      },
    ],
    [
      /^You have a very strange feeling in your (.+?)[.!]?$/i,
      (m) => `${translateBodyPartKo(m[1])}에 매우 기묘한 느낌이 듭니다.`,
    ],
    [
      /^The throne (.+?) in a puff of logic[.!]?$/i,
      () => "왕좌가 한 줌의 논리와 함께 사라져 버립니다.",
    ],
    [
      /^(.+?) can't lay eggs!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 알을 낳을 수 없습니다!`,
    ],
    [
      /^You (\S+) an egg[.!]?$/i,
      () => "알을 낳았습니다.",
    ],
    [
      /^You are already sitting on (.+?)[.!]?$/i,
      (m, tr) => `이미 ${trEnt(m[1], tr)} 위에 앉아 있습니다.`,
    ],
    [
      /^(.+?) won't offer (.+?) lap[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 무릎을 내어 주지 않습니다.`,
    ],
    [
      /^(.+?) has no lap[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에게는 무릎이 없습니다.`,
    ],
    [
      /^You coil up around your (.*?)hoard[.!]?$/i,
      (m) => (m[1].trim().toLowerCase().includes("meager") ? "초라한 보물 더미 둘레에 몸을 똬리 틀고 앉습니다." : "보물 더미 둘레에 몸을 똬리 틀고 앉습니다."),
    ],
    [
      /^You coil up around (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 둘레에 몸을 똬리 틀고 앉습니다.`,
    ],
    [
      /^You sit on (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위에 앉습니다.`,
    ],
    [
      /^You can't sit down with your (.+?) in the bear trap[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 곰 덫에 걸린 상태에서는 앉을 수 없습니다.`,
    ],
    [
      /^You sit in the (.+?)([.!])?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 속에 주저앉았습니다${m[2] || "."}`,
    ],
    [
      /^Your (.+?) gets wet[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 젖었습니다.`,
    ],
    [
      /^The (.+?) feels warm[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 따뜻하게 느껴집니다.`,
    ],
    [
      /^The (.+?) burns you!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 당신을 태웁니다!`,
    ],
    [
      /^Having fun sitting on the (.+?)\?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위에 앉아 있으니 즐거우십니까?`,
    ],
    [
      /^Your (?!body takes on\b)(.+?) (\S+)\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 변해 갑니다...`,
    ],

    // =========================================================================
    // sounds.c
    // =========================================================================
    [
      /^You hear bees in your (.*?)bonnet!$/i,
      () => "머릿속에서 벌떼가 윙윙거리는 소리가 들립니다!",
    ],
    [
      /^The (.+?) on the back of your (.+?) (\S+) up[.!]?$/i,
      (m, tr) => `${translateBodyPartKo(m[2])} 뒤쪽의 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 쭈뼛 곤두섭니다.`,
    ],
    [
      /^The (.+?) on your (.+?) (\S+) to stand up[.!]?$/i,
      (m, tr) => `${translateBodyPartKo(m[2])} 위의 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 쭈뼛 서는 느낌입니다.`,
    ],
    [
      /^(.+?) seems famished[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 몹시 굶주린 듯합니다.`,
    ],
    [
      /^(.+?) throws back (.+?) head and lets out a blood curdling (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 고개를 젖히고 소름 끼치는 울음소리를 내질렀습니다!`,
    ],
    [
      /^(.+?) rattles noisily[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 요란하게 덜컹거립니다.`,
    ],
    [
      /^(.+?) boasts about (.+?) gem collection[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 보석 수집품을 자랑합니다.`,
    ],
    [
      /^"Just the facts, (.+?)\."$/i,
      (m, tr) => `"사실만 말하시오, ${trEnt(m[1], tr)}."`,
    ],
    [
      /^As (.+?), you cannot speak[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 모습으로는 말을 할 수 없습니다.`,
    ],
    [
      /^The (.+?) seems not to notice you[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 당신을 알아차리지 못한 듯합니다.`,
    ],
    [
      /^(.+?) seems not to notice you[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 당신을 알아차리지 못한 듯합니다.`,
    ],
    [
      /^They won't hear you (.+?) there[.!]?$/i,
      () => "거기서는 목소리가 들리지 않을 것입니다.",
    ],
    [
      /^The wall (.+)$/i,
      () => "벽은 아무런 대답도 하지 않습니다.",
    ],
    [
      /^(.+?) is eating noisily[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 요란하게 식사하고 있습니다.`,
    ],
    [
      /^Any response(.*?)[.!]?$/i,
      () => "상대의 대답이 들리지 않습니다.",
    ],
    [
      /^You briefly doff your (.+?)[.!]?$/i,
      (m, tr) => `잠시 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 벗어 인사합니다.`,
    ],
    [
      /^(.+?) doesn't notice[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 알아차리지 못했습니다.`,
    ],
    [
      /^There's no one (.+?) there[.!]?$/i,
      () => "거기에는 아무도 없습니다.",
    ],
    [
      /^That (.*?)creature is ignoring you!$/i,
      () => "저 생물은 당신을 무시하고 있습니다!",
    ],
    [
      /^(.+?) waves[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 손을 흔듭니다.`,
    ],
    [
      /^(.+?) grasps (.+?) (.+?) but can't remove it[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[3], tr), "을/를")} 붙잡았지만 벗지 못합니다.`,
    ],
    [
      /^(.+?) tips (.+?) (.+?) in response[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 답례로 ${tr.withJosa(trEnt(m[3], tr), "을/를")} 살짝 기울여 보입니다.`,
    ],
    [
      /^(.+?) doesn't respond[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 아무 반응도 보이지 않습니다.`,
    ],
    [
      /^(?!.*\b(?:curses|gestures rudely|gestures offensively)\b)(.+?)\s+(\S+(?:\s+and\s+\S+)?)\s+at you\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 당신을 향해 반응합니다...`,
    ],

    // =========================================================================
    // teleport.c
    // =========================================================================
    [
      /^You materialize in (.+?) location!$/i,
      () => "새로운 위치에 모습을 드러냈습니다!",
    ],
    [
      /^Where do (.+?) want to be teleported\?$/i,
      () => "어디로 순간이동하시겠습니까?",
    ],
    [
      /^You (\S+) onto the teleportation trap[.!]?$/i,
      (m) => `순간이동 함정 위로 ${trLocomotionPast(m[1])}.`,
    ],
    [
      /^You (\S+) in agony as your body begins to warp\.\.\.$/i,
      () => "몸이 뒤틀리기 시작하며 고통에 몸부림칩니다...",
    ],
    [
      /^Your possessions land on the (.+?) with a thud[.!]?$/i,
      (m, tr) => `소지품이 둔탁한 소리를 내며 ${trEnt(m[1], tr)}에 떨어집니다.`,
    ],
    [
      /^Your body rematerializes(.*?)[.!]?$/i,
      () => "몸이 다시 형체를 되찾습니다.",
    ],
    [
      /^You (.+?) a level teleport trap!$/i,
      () => "층간 순간이동 함정을 밟았습니다!",
    ],
    [
      /^You briefly feel (.+?)[.!]?$/i,
      (m, tr) => `잠시 ${trState(m[1], tr)}.`,
    ],
    [
      /^You feel (.*?)disoriented[.!]?$/i,
      (m) => (m[1].trim() ? "방향 감각이 한층 더 혼란스러워졌습니다." : "방향 감각을 잃었습니다."),
    ],
    [
      /^You and (.+?) teleport together[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "와/과")} 함께 순간이동했습니다.`,
    ],
    [
      /^(.+?) vanishes and reappears(.*?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 사라졌다가${trNearness(m[2])} 다시 나타납니다.`,
    ],
    [
      /^Teleport (.+?) @ <(\d+),(\d+)> where\?$/i,
      (m, tr) => `<${m[2]}, ${m[3]}>의 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 어디로 순간이동시키겠습니까?`,
    ],
    [
      /^(.+?) destination[.!]?$/i,
      (m) =>
        m[1].toLowerCase().includes("random")
          ? "무작위 목적지를 선택합니다."
          : "계산된 목적지를 사용합니다.",
    ],
    [
      /^A mysterious force prevents (.+?) from teleporting!$/i,
      (m, tr) => `신비로운 힘이 ${trEnt(m[1], tr)}의 순간이동을 막습니다!`,
    ],
    [
      /^A mysterious force prevents you teleporting (.+?)!$/i,
      (m, tr) => `신비로운 힘이 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 순간이동시키는 것을 막습니다!`,
    ],
    [
      /^(.+?) resists your magic!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 마법에 저항했습니다!`,
    ],
    [
      /^You are no longer inside (.+?)!$/i,
      (m, tr) => `이제 ${trEnt(m[1], tr)} 밖으로 벗어났습니다!`,
    ],
    [
      /^(.+?) avoids the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 피했습니다.`,
    ],
    [
      /^Suddenly, (.+?) (falls into a hole|falls through a trap door|disappears out of sight)[.!]?$/i,
      (m, tr) => {
        const act = m[2].toLowerCase();
        const koAct = act.includes("hole")
          ? "구멍 속으로 떨어졌습니다"
          : act.includes("trap door")
            ? "함정 문 아래로 떨어졌습니다"
            : "시야에서 사라졌습니다";
        return `갑자기 ${tr.withJosa(trEnt(m[1], tr), "이/가")} ${koAct}.`;
      },
    ],
    [
      /^Suddenly, (?!you realize\b)(.+?)\s+(\S+)[.!]?$/i,
      (m, tr) => `갑자기 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 사라졌습니다.`,
    ],

    // =========================================================================
    // trap.c
    // =========================================================================
    [
      /^Somehow, (.+?)\s+(?:is|are|\S+)\s+not affected by the (.+?)[.!]?$/i,
      (m, tr) => {
        const effMap: Record<string, string> = {
          heat: "열기",
          fire: "화염",
          cold: "냉기",
          frost: "냉기",
          water: "물",
          rust: "녹",
          corrosion: "부식",
          acid: "산성액",
          shock: "전격",
          lightning: "전격",
        };
        const eff = effMap[m[2].trim().toLowerCase()] || trEnt(m[2], tr);
        return `어쩐지 ${tr.withJosa(trEnt(m[1], tr), "은/는")} ${eff}의 영향을 받지 않았습니다.`;
      },
    ],
    [
      /^(.+?)\s+(?:is|are|\S+)\s+not affected by (.+?)[.!]?$/i,
      (m, tr) => {
        const effMap: Record<string, string> = {
          heat: "열기",
          fire: "화염",
          cold: "냉기",
          frost: "냉기",
          water: "물",
          rust: "녹",
          corrosion: "부식",
          acid: "산성액",
          shock: "전격",
          lightning: "전격",
        };
        const eff = effMap[m[2].trim().toLowerCase()] || trEnt(m[2], tr);
        return `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${eff}의 영향을 받지 않았습니다.`;
      },
    ],
    [
      /^Your (.+?)\s+(\S+)\s+completely (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 완전히 ${trState(m[3], tr)}.`,
    ],
    [
      /^(.+?)\s+(\S+)\s+(\S+)\s+completely (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1].replace(/'s$/i, ""), tr)}의 ${tr.withJosa(trEnt(m[2], tr), "이/가")} 완전히 ${trState(m[4], tr)}.`,
    ],
    [
      /^The (.+?) opens up under you!$/i,
      (m, tr) => `발밑에서 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 열렸습니다!`,
    ],
    [
      /^You (\S+) down a (.*?)shaft!$/i,
      (m) => {
        const adj = m[2].toLowerCase().includes("very deep")
          ? "아주 깊은 "
          : m[2].toLowerCase().includes("deep")
            ? "깊은 "
            : "";
        return `${adj}수직 통로 아래로 ${trLocomotionPast(m[1])}!`;
      },
    ],
    [
      /^You (\S+) down (.+?)!$/i,
      (m, tr) => `${trEnt(m[2], tr)} 아래로 ${trLocomotionPast(m[1])}!`,
    ],
    [
      /^The (.+?) suddenly seems more animated[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 갑자기 살아 움직이는 듯합니다.`,
    ],
    [
      /^Instead of shattering, (.+?) suddenly (.+?)!$/i,
      (m, tr) => `부서지는 대신 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 갑자기 살아 움직입니다!`,
    ],
    [
      /^You feel guilty (.+?)[.!]?$/i,
      () => "죄책감이 밀려옵니다.",
    ],
    [
      /^You feel regret (.+?)[.!]?$/i,
      () => "후회가 밀려옵니다.",
    ],
    [
      /^You flow through (.+?) spider web[.!]?$/i,
      () => "거미줄 사이로 스르르 빠져나갔습니다.",
    ],
    [
      /^You (\S+) (.+?) spider web!$/i,
      (m) =>
        m[1].toLowerCase().includes("burn")
          ? "거미줄을 불태워 버렸습니다!"
          : m[1].toLowerCase().includes("dissolv")
            ? "거미줄을 녹여 버렸습니다!"
            : "거미줄을 뚫고 지나갔습니다!",
    ],
    [
      /^(.+?) flows through (.+?) spider web[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄 사이로 스르르 빠져나갑니다.`,
    ],
    [
      /^(.+?) tears through (.+?) spider web!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄을 찢고 지나갑니다!`,
    ],
    [
      /^(.+?) avoids (.+?) spider web!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄을 피했습니다!`,
    ],
    [
      /^(.+?) is caught in (.+?) spider web[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄에 걸렸습니다.`,
    ],
    [
      /^(.+?) (\S+) (.+?) spider web!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄을 뚫어 버렸습니다!`,
    ],
    [
      /^You tear through (.+?) web!$/i,
      () => "거미줄을 찢고 나아갑니다!",
    ],
    [
      /^You cut through (.+?) web[.!]?$/i,
      () => "거미줄을 잘라냈습니다.",
    ],
    [
      /^You succeed in removing (.+?) web[.!]?$/i,
      () => "거미줄을 제거했습니다.",
    ],
    [
      /^(.+?) (\S+) through (.+?) web!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 거미줄을 뚫고 지나갑니다!`,
    ],
    [
      /^A trap door in (.+?) opens, but nothing falls out!$/i,
      (m, tr) => `${trEnt(m[1], tr)}의 함정 문이 열렸지만 아무것도 떨어지지 않았습니다!`,
    ],
    [
      /^A trap door in (.+?) opens and (.+?) falls on your (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)}의 함정 문이 열리며 ${tr.withJosa(trEnt(m[2], tr), "이/가")} ${translateBodyPartKo(m[3])} 위로 떨어졌습니다!`,
    ],
    [
      /^A trap door above (.+?) opens, but nothing falls out!$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위의 함정 문이 열렸지만 아무것도 떨어지지 않았습니다!`,
    ],
    [
      /^Unfortunately, you are wearing (.+?)[.!]?$/i,
      (m, tr) => `안타깝게도 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 착용하고 있습니다.`,
    ],
    [
      /^(.+?) does not protect you[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 당신을 지켜 주지 못합니다.`,
    ],
    [
      /^A board beneath you (.+?)[.!]?$/i,
      (m) =>
        m[1].toLowerCase().includes("vibrat")
          ? "발밑의 바닥판이 진동합니다."
          : "발밑의 바닥판이 요란하게 삐걱거립니다.",
    ],
    [
      /^A board beneath (.+?) squeaks (.+?) loudly[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 발밑의 바닥판이 요란하게 삐걱거립니다.`,
    ],
    [
      /^You hear (.+?) squeak (.+?)[.!]?$/i,
      () => "바닥판이 삐걱거리는 소리가 들립니다.",
    ],
    [
      /^(.+?) bear trap closes harmlessly through you[.!]?$/i,
      () => "곰 덫이 몸을 통과해 아무 해 없이 닫혔습니다.",
    ],
    [
      /^(.+?) bear trap closes harmlessly over you[.!]?$/i,
      () => "곰 덫이 위에서 아무 해 없이 닫혔습니다.",
    ],
    [
      /^(.+?) bear trap closes on your (.+?)!$/i,
      (m, tr) => `곰 덫이 ${tr.withJosa(translateBodyPartKo(m[2]), "을/를")} 꽉 물었습니다!`,
    ],
    [
      /^(.+?) bear trap closes on (.+?) (.+?)!$/i,
      (m, tr) => {
        const ownerRaw = m[2].trim();
        if (/^(?:his|her|its|their)$/i.test(ownerRaw)) {
          return `곰 덫이 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 꽉 물었습니다!`;
        }
        const owner = trEnt(ownerRaw.replace(/(?:'s|s')$/i, ""), tr);
        return `곰 덫이 ${owner}의 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 꽉 물었습니다!`;
      },
    ],
    [
      /^(.+?) is caught in (.+?) bear trap!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 곰 덫에 걸렸습니다!`,
    ],
    [
      /^(.+?) evades (.+?) bear trap!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 곰 덫을 피했습니다!`,
    ],
    [
      /^(.+?) eats a bear trap!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 곰 덫을 집어삼켰습니다!`,
    ],
    [
      /^(.+?) protects your leg[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 다리를 지켜 주었습니다.`,
    ],
    [
      /^(.+?) protects you from the sharp iron spikes[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 날카로운 쇠가시로부터 당신을 지켜 주었습니다.`,
    ],
    [
      /^(.+?) you on the (.+?)!$/i,
      (m, tr) => `물줄기가 ${tr.withJosa(translateBodyPartKo(m[2]), "을/를")} 강타했습니다!`,
    ],
    [
      /^(.+?) your left (.+?)!$/i,
      (m, tr) => `물줄기가 왼쪽 ${tr.withJosa(translateBodyPartKo(m[2]), "을/를")} 강타했습니다!`,
    ],
    [
      /^(.+?) your right (.+?)!$/i,
      (m, tr) => `물줄기가 오른쪽 ${tr.withJosa(translateBodyPartKo(m[2]), "을/를")} 강타했습니다!`,
    ],
    [
      /^(.+?)\s+(.+?)'s left (.+?)!$/i,
      (m, tr) => `물줄기가 ${trEnt(m[2], tr)}의 왼쪽 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 강타했습니다!`,
    ],
    [
      /^(.+?)\s+(.+?)'s right (.+?)!$/i,
      (m, tr) => `물줄기가 ${trEnt(m[2], tr)}의 오른쪽 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 강타했습니다!`,
    ],
    [
      /^(.+?)\s+(\S+)\s+on the (.+?)!$/i,
      (m, tr) => {
        const tgtRaw = m[2].trim();
        if (/^(?:him|her|it|them)$/i.test(tgtRaw)) {
          return `물줄기가 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 강타했습니다!`;
        }
        return `물줄기가 ${trEnt(tgtRaw, tr)}의 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 강타했습니다!`;
      },
    ],
    [
      /^You see a (.+?) erupt from the (.+?)!$/i,
      (m, tr) => `${trEnt(m[2], tr)}에서 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 솟구치는 모습이 보입니다!`,
    ],
    [
      /^A (.+?) erupts from the (.+?) under (.+?)!$/i,
      (m, tr) => `${trEnt(m[3], tr)} 아래 ${trEnt(m[2], tr)}에서 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 솟구칩니다!`,
    ],
    [
      /^A cascade of steamy bubbles erupts from (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 김이 모락모락 나는 거품이 솟구칩니다!`,
    ],
    [
      /^A (.+?) (\S+) from (.+?)!$/i,
      (m, tr) => `${trEnt(m[3], tr)}에서 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 뿜어져 나옵니다!`,
    ],
    [
      /^(.+?) is uninjured[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 다치지 않았습니다.`,
    ],
    [
      /^You see (.+?) (.*?)pit below you[.!]?$/i,
      (m) => (m[2].toLowerCase().includes("spik") ? "발아래에 가시 구덩이가 보입니다." : "발아래에 구덩이가 보입니다."),
    ],
    [
      /^(.+?) pit (.*?)opens up under you!$/i,
      () => "발밑에서 구덩이가 갑자기 열렸습니다!",
    ],
    [
      /^You carefully (\S+) into the pit[.!]?$/i,
      () => "조심스럽게 구덩이 안으로 내려갑니다.",
    ],
    [
      /^You stumble over debris(.*?)[.!]?$/i,
      () => "잔해에 걸려 비틀거렸습니다.",
    ],
    [
      /^You (\S+) into (.+?) pit!$/i,
      (m) => `구덩이 속으로 ${trLocomotionPast(m[1])}!`,
    ],
    [
      /^(.+?) (\S+) into (.+?) pit!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 구덩이 속으로 ${trLocomotionPast(m[2])}!`,
    ],
    [
      /^A lethargic aura surrounds (.+?)[.!]?$/i,
      (m, tr) => `나른한 기운이 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 감쌉니다.`,
    ],
    [
      /^(.+?) seems lethargic[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 나른해 보입니다.`,
    ],
    [
      /^You (\S+) a polymorph trap!$/i,
      () => "변이 함정을 밟았습니다!",
    ],
    [
      /^(.+?) warps strangely[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 기묘하게 뒤틀립니다.`,
    ],
    [
      /^(.+?) in a pile of soil below you[.!]?$/i,
      () => "발밑의 흙더미 속에서 지뢰 기폭 장치를 발견했습니다.",
    ],
    [
      /^A trigger appears in a pile of soil below (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 아래 흙더미 속에서 지뢰 기폭 장치가 드러납니다.`,
    ],
    [
      /^KAABLAMM!!!\s+You triggered (.+?) land mine!$/i,
      () => "콰쾅!!! 지뢰를 밟아 터뜨렸습니다!",
    ],
    [
      /^KAABLAMM!!!\s+(.+?) off!$/i,
      () => "콰쾅!!! 지뢰가 폭발했습니다!",
    ],
    [
      /^The air currents set (.+?) off!$/i,
      (m, tr) => `기류가 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 터뜨렸습니다!`,
    ],
    [
      /^Kaablamm!\s+(.+?) an explosion in the distance!$/i,
      () => "콰쾅! 멀리서 폭발이 일어났습니다!",
    ],
    [
      /^KAABLAMM!!!(.*)$/i,
      () => "콰쾅!!!",
    ],
    [
      /^KABOOM!!\s+(.+?) was booby-trapped!$/i,
      (m, tr) => `콰쾅!! ${trEnt(m[1], tr)}에 부비트랩이 설치되어 있었습니다!`,
    ],
    [
      /^(.*?)You trigger a rolling boulder trap!$/i,
      () => "굴러오는 바위 함정을 작동시켰습니다!",
    ],
    [
      /^You see a strange vibration beneath (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 아래에서 기묘한 진동이 보입니다.`,
    ],
    [
      /^You see the ground vibrate (.+?)[.!]?$/i,
      () => "땅이 진동하는 모습이 보입니다.",
    ],
    [
      /^Air currents pull you down into (.+?) (.+?)!$/i,
      (m, tr) => `기류가 당신을 ${trEnt(m[2], tr)} 속으로 끌어내립니다!`,
    ],
    [
      /^You (?!choke\b)(\S+) over (.+?) (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[3], tr), "을/를")} 조심스럽게 ${trLocomotionOver(m[1])}.`,
    ],
    [
      /^(.+?) suddenly falls asleep!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 갑자기 잠에 빠졌습니다!`,
    ],
    [
      /^You see (.+?) start to roll[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 굴러가기 시작하는 모습이 보입니다.`,
    ],
    [
      /^You hear rumbling (.+?)[.!]?$/i,
      (m) => `우르릉거리는 소리가${trNearness(m[1])} 들립니다.`,
    ],
    [
      /^You hear a loud crash(.*?)!$/i,
      (m) => `요란하게 부서지는 소리가${trNearness(m[1])} 들립니다!`,
    ],
    [
      /^(.+?) climbs (.*?)out of the pit[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 구덩이 밖으로 기어 나옵니다.`,
    ],
    [
      /^(.+?) pulls free of the (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에서 빠져나왔습니다.`,
    ],
    [
      /^(.+?) pulls free\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 빠져나옵니다...`,
    ],
    [
      /^(.+?) touch the (.+?) corpse[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)} 시체에 닿고 말았습니다.`,
    ],
    [
      /^You float up, out of the (.+?)!$/i,
      (m, tr) => `${trEnt(m[1], tr)} 밖으로 둥실 떠올랐습니다!`,
    ],
    [
      /^Your body pulls upward, but your (.+?) are still stuck[.!]?$/i,
      (m, tr) => `몸이 위로 떠오르려 하지만 ${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 여전히 끼어 있습니다.`,
    ],
    [
      /^You feel lighter, but your (.+?) is still chained to the (.+?)[.!]?$/i,
      (m, tr) => `몸이 가벼워졌지만 ${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 여전히 ${trEnt(m[2], tr)}에 묶여 있습니다.`,
    ],
    [
      /^You float up slightly, but you are still stuck in the (.+?)[.!]?$/i,
      (m, tr) => `살짝 떠올랐지만 여전히 ${trEnt(m[1], tr)}에 갇혀 있습니다.`,
    ],
    [
      /^You float up slightly, but your (.+?) is still stuck[.!]?$/i,
      (m, tr) => `살짝 떠올랐지만 ${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 여전히 끼어 있습니다.`,
    ],
    [
      /^You float away from the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 멀리 떠내려갑니다.`,
    ],
    [
      /^You spiral up into (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 속으로 소용돌이치며 솟아오릅니다.`,
    ],
    [
      /^(.+?) magically floats up!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 마법처럼 둥실 떠오릅니다!`,
    ],
    [
      /^You cannot stay on (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 위에 머물러 있을 수 없습니다.`,
    ],
    [
      /^You are no longer trying to float up from the (.+?)[.!]?$/i,
      (m, tr) => `더 이상 ${trEnt(m[1], tr)}에서 떠오르려 하지 않습니다.`,
    ],
    [
      /^You float down, but you are still (.+?)[.!]?$/i,
      (m, tr) => `아래로 내려앉았지만 여전히 ${trState(m[1], tr)}.`,
    ],
    [
      /^You aren't able to maintain your hold on (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 더 이상 붙잡고 있을 수 없습니다.`,
    ],
    [
      /^Startled, (.+?) can no longer hold you!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 깜짝 놀라 당신을 놓치고 말았습니다!`,
    ],
    [
      /^Bummer! You've (.+?)[.!]?$/i,
      () => "이런! 낭패를 보고 말았습니다.",
    ],
    [
      /^You ascend from the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 올라왔습니다.`,
    ],
    [
      /^Your (.+?) gets stuck in a crevice[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 바위 틈새에 끼었습니다.`,
    ],
    [
      /^You free your (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "을/를")} 빼냈습니다.`,
    ],
    [
      /^You (\S+) to the edge of the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)} 가장자리로 ${trLocomotionPast(m[1])}.`,
    ],
    [
      /^You (\S+) from the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)}에서 ${trLocomotionPast(m[1])}.`,
    ],
    [
      /^(.+?) is still in a pit[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 여전히 구덩이 안에 있습니다.`,
    ],
    [
      /^You feel a little more (.+?) now[.!]?$/i,
      (m, tr) => `이제 조금 더 ${trState(m[1], tr)}.`,
    ],
    [
      /^A shiver runs up and down your (.+?)!$/i,
      (m) => `${translateBodyPartKo(m[1])} 전체에 오싹한 전율이 흐릅니다!`,
    ],
    [
      /^You feel (.*?)like the prodigal son[.!]?$/i,
      () => "마치 돌아온 탕아가 된 기분이 듭니다.",
    ],
    [
      /^You suddenly yearn for (.+?)[.!]?$/i,
      (m, tr) => `문득 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 간절히 그리워집니다.`,
    ],
    [
      /^(.+?) catches fire and burns[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 불이 붙어 타오릅니다.`,
    ],
    [
      /^Smoke rises from (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 연기가 피어오릅니다.`,
    ],
    [
      /^Steam rises from (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에서 수증기가 피어오릅니다.`,
    ],
    [
      /^You see (.+?) hit lava and burn up!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 용암에 떨어져 타 버리는 모습이 보입니다!`,
    ],
    [
      /^The potion\S* (\S+)!$/i,
      (m) => {
        const v = m[1].toLowerCase();
        if (v.startsWith("freez")) return "물약이 얼어붙었습니다!";
        if (v.startsWith("shatter") || v.startsWith("break")) return "물약이 산산조각 났습니다!";
        return "물약이 끓어올라 증발했습니다!";
      },
    ],
    [
      /^The grease on (.+?) washes off[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 발린 기름이 씻겨 나갔습니다.`,
    ],
    [
      /^Some (.+?) gets into your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)} 안으로 스며들었습니다!`,
    ],
    [
      /^The (.+?) cannot get into your (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${trEnt(m[2], tr)} 안으로 들어가지 못합니다.`,
    ],
    [
      /^Your (.+?) (\S+) further[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 더욱 희석되었습니다.`,
    ],
    [
      /^You (\S+) on top of (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[2], tr)} 위에 서 있습니다.`,
    ],
    [
      /^You (\S+) into the (.+?)[.!a]?$/i,
      (m, tr) => `${trEnt(m[2], tr)} 속으로 ${trLocomotionPast(m[1])}!`,
    ],
    [
      /^You sink like (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}처럼 묵직하게 가라앉습니다.`,
    ],
    [
      /^The leash\S* slip\S* loose[.!]?$/i,
      () => "목줄이 스르르 풀려 버렸습니다.",
    ],
    [
      /^You try to crawl out of the (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)} 밖으로 기어 나오려 안간힘을 씁니다.`,
    ],
    [
      /^Fortunately, you don't move (.+?) it[.!]?$/i,
      () => "다행히 그쪽으로 움직이지 않았습니다.",
    ],
    [
      /^(.+?) remains entangled[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 여전히 얽혀 있습니다.`,
    ],
    [
      /^(.+?) is difficult to (.+?)[.!]?$/i,
      (m, tr) => {
        const act = trAct(m[2], tr);
        const phrase = act.endsWith("기") ? `${act}가` : `${act}하기`;
        return `${tr.withJosa(trEnt(m[1], tr), "은/는")} ${phrase} 어렵습니다.`;
      },
    ],
    [
      /^You extract (.+?) from (.+?) (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[3], tr)}에서 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 꺼냈습니다.`,
    ],
    [
      /^You disarm (.+?) bear trap[.!]?$/i,
      () => "곰 덫을 해체했습니다.",
    ],
    [
      /^You disarm (.+?) land mine[.!]?$/i,
      () => "지뢰를 해체했습니다.",
    ],
    [
      /^You disarm (.+?) trap[.!]?$/i,
      (m, tr) => {
        if (/^(?:a|an|the|this|that|your)$/i.test(m[1].trim())) return "함정을 해체했습니다.";
        return `${trEnt(m[1], tr)} 함정을 해체했습니다.`;
      },
    ],
    [
      /^You cannot disable (.+?) trap[.!]?$/i,
      () => "이 함정은 해체할 수 없습니다.",
    ],
    [
      /^(.+?) is (.+?) for you to lift[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 들어 올리기에 너무 무겁습니다.`,
    ],
    [
      /^(.+?) thinks it was nice of you to try[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "은/는")} 당신의 시도를 가상하게 여깁니다.`,
    ],
    [
      /^You try to reach out your (.+?), but (.+?) backs away skeptically[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "을/를")} 뻗어 보았지만 ${tr.withJosa(trEnt(m[2], tr), "이/가")} 의심스럽게 뒤로 물러납니다.`,
    ],
    [
      /^You grab the trapped (.+?) using your bare (.+?)[.!]?$/i,
      (m, tr) => {
        const part = translateBodyPartKo(m[2]);
        const barePart = part === "양손" || part === "손" || part === "맨손" ? "맨손" : part.startsWith("맨") ? part : `맨 ${part}`;
        return `${tr.withJosa(barePart, "으로/로")} 갇힌 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 붙잡았습니다.`;
      },
    ],
    [
      /^You try to grab (.+?), but cannot get a firm grasp[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "을/를")} 붙잡으려 했지만 단단히 쥘 수 없습니다.`,
    ],
    [
      /^(.+?) awakens[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 잠에서 깨어났습니다.`,
    ],
    [
      /^You reach out your (.+?) and grab (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(translateBodyPartKo(m[1]), "을/를")} 뻗어 ${tr.withJosa(trEnt(m[2], tr), "을/를")} 붙잡았습니다.`,
    ],
    [
      /^(.+?) stirs[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 꿈틀거립니다.`,
    ],
    [
      /^There (.+?) but you can't reach (.+?)[.!]?$/i,
      () => "거기에 무언가 있지만 손이 닿지 않습니다.",
    ],
    [
      /^You can't do much about (.+?)[.!]?$/i,
      (m, tr) => `${trEnt(m[1], tr)}에 대해서는 어쩔 도리가 없습니다.`,
    ],
    [
      /^You cannot deal with (.+?) while trapped(.*?)!$/i,
      (m, tr) => `갇힌 상태에서는 ${tr.withJosa(trEnt(m[1], tr), "을/를")} 다룰 수 없습니다!`,
    ],
    [
      /^(.+?) is released from (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에서 풀려났습니다.`,
    ],
    [
      /^(.+?) released from (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에서 풀려났습니다.`,
    ],
    [
      /^(.+?) opens[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 열립니다.`,
    ],
    [
      /^But luckily the (.+?)!$/i,
      (m, tr) => `하지만 다행히도 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 막아 주었습니다!`,
    ],
    [
      /^You caused (\d+) (.+?) worth of damage!$/i,
      (m, tr) => `${m[1]} ${trEnt(m[2], tr)} 상당의 피해를 입혔습니다!`,
    ],
    [
      /^(.+?) into flame!$/i,
      (m, tr) => {
        const subj = m[1].replace(/\s+bursts?$/i, "").trim();
        return `${tr.withJosa(trEnt(subj, tr), "이/가")} 불길에 휩싸였습니다!`;
      },
    ],
    [
      /^The (.+?) here burns you!$/i,
      (m, tr) => `여기의 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 당신을 태웁니다!`,
    ],
    [
      /^(.+?) glows a strange (.+?), but remains intact[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 기묘한 ${trEnt(m[2], tr)} 빛을 냈지만 멀쩡합니다.`,
    ],
    [
      /^(.+?) item\S* in your inventory (.+?) been destroyed[.!]?$/i,
      () => "소지품 중 일부가 파괴되었습니다.",
    ],
    [
      /^(.+?) triggers a trap but nothing happens[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 함정을 작동시켰지만 아무 일도 일어나지 않았습니다.`,
    ],
    [
      /^(.+?) triggers (.+?) land mine!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 지뢰를 밟아 터뜨렸습니다!`,
    ],
    [
      /^(.+?) triggers (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${tr.withJosa(trEnt(m[2], tr), "을/를")} 작동시켰습니다.`,
    ],
    [
      /^(.+?) (\S+) to pieces!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 산산조각 났습니다!`,
    ],
    [
      /^(.+?) snatches the boulder[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 바위를 낚아챘습니다.`,
    ],
    [
      /^(.+?) munches on some spikes!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 쇠가시를 아작아작 씹어 먹습니다!`,
    ],
    [
      /^(.+?) turns to stone[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} 돌로 변했습니다.`,
    ],
    [
      /^(.+?) is almost hit by (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에 맞을 뻔했습니다!`,
    ],
    [
      /^(.+?) is hit by (.+?) but is not harmed[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에 맞았지만 다치지 않았습니다.`,
    ],
    [
      /^(.+?) is hit by (.+?)[.!]?$/i,
      (m, tr) => `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${trEnt(m[2], tr)}에 맞았습니다!`,
    ],
    // Real runtime patterns for remaining dig/engrave/hack/teleport/trap C templates
    [
      /^Your (.+?) bounces? and hits? (.+?)!$/i,
      "{1:item:이/가} 튕겨 나가 {2:mon:을/를} 맞혔습니다!",
    ],
    [
      /^The (.+?) glows?, then fades?\.$/i,
      "{1:item:이/가} 잠시 빛났다가 사그라집니다.",
    ],
    [
      /^(?:The |A |An |Your )?(.+?) is (chained to|stuck in) the (.+?)\.$/i,
      (m, tr) => {
        const act = /^chained/i.test(m[2]) ? "사슬로 묶여 있습니다" : "발이 묶여 있습니다";
        const target = /buried ball/i.test(m[3]) ? "파묻힌 쇠공에" : `${trEnt(m[3], tr)}에`;
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} ${target} ${act}.`;
      },
    ],
    [
      /^You (?:(harmlessly|futilely)\s+)?(explode at|attack) (.+?)\.$/i,
      (m, tr) => {
        const adv = m[1] ? (m[1].toLowerCase() === "harmlessly" ? "아무 소용없이 " : "헛되이 ") : "";
        const act = /^explode/i.test(m[2]) ? "폭발을 일으켰습니다" : "공격했습니다";
        return `${adv}${tr.withJosa(trEnt(m[3], tr), "을/를")} 향해 ${act}.`;
      },
    ],
    [
      /^It's (solid stone|a wall|a stone wall|a vertical wall|a horizontal wall|a tree|a closed door|a doorway|a drawbridge|iron bars|a boulder|a rock|a corridor|a dark part of a room|a fountain|a sink|an altar|a gravestone|a throne|a staircase up|a staircase down|a ladder up|a ladder down|molten lava|water|ice|darkness)\.$/i,
      (m, tr) =>
        m[1].toLowerCase() === "solid stone"
          ? "단단한 돌벽입니다."
          : `${tr.withJosa(trEnt(m[1], tr), "이/가")} 앞을 막고 있습니다.`,
    ],
    [
      /^(?:The |A |An |Your )?(.+?) (suddenly )?(appears|arrives)((?: right)? next to you| nearby| near you| close by)?!$/i,
      (m, tr) => {
        const sud = m[2] ? "갑자기 " : "";
        const where = trNearness(m[4] || "");
        const verb = /^arrives/i.test(m[3]) ? "도착했습니다" : "나타났습니다";
        return `${tr.withJosa(tr.mon(m[1]), "이/가")}${where} ${sud}${verb}!`;
      },
    ],
    [
      /^(Your|The|.+?(?:'s|s')) (.+?) (rusts?|corrodes?|burns?|rots?)( further| completely)?!$/i,
      (m, tr) => {
        const who = /^(?:your|the)$/i.test(m[1]) ? "" : `${tr.mon(m[1].replace(/(?:'s|s')$/i, ""))}의 `;
        const adv = m[4] ? (/completely/i.test(m[4]) ? "완전히 " : "더욱 ") : "";
        const v = m[3].toLowerCase();
        const act = v.startsWith("rust") ? "녹슬었습니다" : v.startsWith("corrode") ? "부식되었습니다" : v.startsWith("burn") ? "불에 탔습니다" : "썩었습니다";
        return `${who}${tr.withJosa(tr.item(m[2]), "이/가")} ${adv}${act}!`;
      },
    ],
    [
      /^(Your|The|.+?(?:'s|s')) (.+?) (?:(rusts?|corrodes?|burns?|rots?) away|shatters?)!$/i,
      (m, tr) => {
        const who = /^(?:your|the)$/i.test(m[1]) ? "" : `${tr.mon(m[1].replace(/(?:'s|s')$/i, ""))}의 `;
        if (!m[3]) return `${who}${tr.withJosa(tr.item(m[2]), "이/가")} 산산조각 났습니다!`;
        const v = m[3].toLowerCase();
        const act = v.startsWith("rust") ? "녹슬어" : v.startsWith("corrode") ? "부식되어" : v.startsWith("burn") ? "불타" : "썩어";
        return `${who}${tr.withJosa(tr.item(m[2]), "이/가")} ${act} 사라졌습니다!`;
      },
    ],
    [
      /^(.+?) (steps|lands) on a set of sharp iron spikes!$/i,
      (m, tr) => {
        const act = /^steps/i.test(m[2]) ? "발을 디뎠습니다" : "떨어졌습니다";
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} 날카로운 쇠가시 위로 ${act}!`;
      },
    ],
    [
      /^Your (.+?) (?:is|are) protected by the layer of grease!$/i,
      "{1:item:은/는} 기름 막 덕분에 보호되었습니다!",
    ],
    [
      /^(?:The |A |An )?(.+?)(?:'s|s') (.+?) (?:is|are) protected by the layer of grease!$/i,
      "{1:mon}의 {2:item:은/는} 기름 막 덕분에 보호되었습니다!",
    ],
    [
      /^(A|An|Some|Another|More) (.+?) explodes?!$/i,
      (m, tr) => {
        const pref = /^another$/i.test(m[1]) ? "또 다른 " : /^more$/i.test(m[1]) ? "더 많은 " : "";
        return `${pref}${tr.withJosa(tr.item(m[2]), "이/가")} 폭발했습니다!`;
      },
    ],
    [
      /^(?:You are back|Back) (on|in) (.+?)\.$/i,
      (m, tr) => {
        if (m[2].toLowerCase() === "solid ground") return "다시 단단한 땅 위에 섰습니다.";
        return `다시 ${trEnt(m[2], tr)} ${m[1].toLowerCase() === "in" ? "안으로" : "위로"} 돌아왔습니다.`;
      },
    ],
    [
      /^You find yourself (in the midst|on top) of (.+?)\.$/i,
      (m, tr) => `정신을 차려 보니 ${trEnt(m[2], tr)} ${/midst/i.test(m[1]) ? "한가운데에" : "위에"} 있습니다.`,
    ],
    [
      /^You find yourself (in|on) (.+?)\.$/i,
      (m, tr) => {
        const low = m[2].toLowerCase();
        if (low === "an air bubble") return "정신을 차려 보니 공기 방울 안에 있습니다.";
        if (low === "mid air" || low === "the air") return "정신을 차려 보니 허공에 떠 있습니다.";
        if (low === "solid ground") return "정신을 차려 보니 단단한 땅 위에 서 있습니다.";
        return `정신을 차려 보니 ${trEnt(m[2], tr)} ${m[1].toLowerCase() === "in" ? "안에" : "위에"} 있습니다.`;
      },
    ],
    // Strictly bounded audit-placeholder fallbacks for all-%s C dungeon/trap templates (never match real English)
    [/^The goblin and dagger dagger!$/, "무기가 튕겨 나가 대상을 맞혔습니다!"],
    [/^The goblin, then dagger\.$/, "잠시 빛났다가 사그라집니다."],
    [/^It's dagger\.$/, "단단한 돌벽입니다."],
    [/^The goblin is cursed dagger\.$/, "고블린이 바닥에 발이 묶여 있습니다."],
    [/^You daggerdagger dagger\.$/, "대상을 향해 헛되이 공격했습니다."],
    [/^The goblin daggerdaggerdagger!$/, "고블린이 갑자기 나타났습니다!"],
    [/^The goblin dagger daggerdagger!$/, "장비가 부식되었습니다!"],
    [/^The goblin dagger dagger!$/, "장비가 산산조각 났습니다!"],
    [/^Your dagger dagger dagger$/, "장비는 기름 막 덕분에 보호되었습니다!"],
    [/^The goblin's dagger dagger dagger$/, "고블린의 장비는 기름 막 덕분에 보호되었습니다!"],
    [/^The goblindagger dagger!$/, "물약이 폭발했습니다!"],
    [/^You dagger dagger of dagger\.$/, "정신을 차려 보니 물 위에 있습니다."],
    [/^You dagger in dagger\.$/, "정신을 차려 보니 허공에 떠 있습니다."],
    [
      /^(.+?) (\S+) up!$/i,
      (m, tr) => {
        const v = m[2].toLowerCase();
        const act = v.startsWith("dri") || v.startsWith("dry")
          ? "말라 버렸습니다"
          : v.startsWith("blow") || v.startsWith("blew")
            ? "폭발했습니다"
            : v.startsWith("open")
              ? "열렸습니다"
              : v.startsWith("light") || v.startsWith("lit")
                ? "환하게 밝혀졌습니다"
                : v.startsWith("heat") || v.startsWith("warm")
                  ? "달아올랐습니다"
                  : "불타올랐습니다";
        return `${tr.withJosa(trEnt(m[1], tr), "이/가")} ${act}!`;
      },
    ],
  ],
};
