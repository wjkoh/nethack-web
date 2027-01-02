import type { KoMessagePack, KoSlotTranslators } from "../templateMatcher";
import { translateBodyPartKo, translateColorKo, translateDirKo } from "../templateMatcher";

const NOUN_KO: Readonly<Record<string, string>> = {
  something: "무언가",
  anything: "아무것",
  everything: "모든 것",
  nothing: "아무것도",
  someone: "누군가",
  anyone: "누구든",
  it: "그것",
  them: "그것들",
  that: "그것",
  those: "그것들",
  this: "이것",
  these: "이것들",
  one: "하나",
  some: "일부",
  more: "더 많은 것",
  another: "다른 것",
  all: "모두",
  "the rest": "나머지",
  creature: "생물",
  monster: "몬스터",
  "a monster": "몬스터",
  corpse: "시체",
  "the corpse": "시체",
  figurine: "작은 조각상",
  statue: "석상",
  boulder: "바위",
  stone: "돌",
  stones: "돌들",
  rock: "바위",
  "solid rock": "단단한 바위",
  tree: "나무",
  "a tree": "나무",
  "thin air": "허공",
  "a bubble of air": "공기 방울",
  air: "공기",
  "oxygen molecules": "산소 분자",
  water: "물",
  "the water": "물",
  lava: "용암",
  "molten lava": "녹은 용암",
  floor: "바닥",
  ground: "땅",
  ceiling: "천장",
  surface: "바닥",
  stairs: "계단",
  "the stairs": "계단",
  ladder: "사다리",
  "along the ladder": "사다리를 따라",
  pit: "구덩이",
  hole: "구멍",
  "trap door": "함정문",
  drain: "배수구",
  sink: "세면대",
  altar: "제단",
  fountain: "분수",
  grave: "무덤",
  door: "문",
  "secret door": "비밀문",
  drawbridge: "도개교",
  pool: "웅덩이",
  wall: "벽",
  candle: "양초",
  candles: "양초들",
  candelabrum: "촛대",
  lamp: "램프",
  "oil lamp": "기름 램프",
  "magic lamp": "마법 램프",
  lantern: "랜턴",
  "brass lantern": "황동 랜턴",
  mirror: "거울",
  "looking glass": "거울",
  leash: "목줄",
  saddle: "안장",
  whistle: "호루라기",
  stethoscope: "청진기",
  camera: "카메라",
  towel: "수건",
  blindfold: "안대",
  lenses: "렌즈",
  "some lenses": "렌즈",
  "a blindfold": "안대",
  box: "상자",
  "large box": "큰 상자",
  chest: "궤짝",
  bag: "가방",
  sack: "자루",
  "bag of holding": "보관의 가방",
  "bag of tricks": "속임수 가방",
  "oilskin sack": "방수 자루",
  icebox: "아이스박스",
  tin: "통조림",
  "tinning kit": "통조림 도구",
  "magic marker": "마법 펜",
  touchstone: "시금석",
  "unicorn horn": "유니콘의 뿔",
  bullwhip: "채찍",
  "grappling hook": "갈고리",
  bell: "종",
  "bell of opening": "열림의 종",
  "candelabrum of invocation": "소환의 촛대",
  "book of the dead": "사자의 서",
  "amulet of yendor": "옌도르의 아뮬렛",
  amulet: "아뮬렛",
  ring: "반지",
  rings: "반지들",
  sword: "검",
  axe: "도끼",
  weapon: "무기",
  weapons: "무기들",
  tool: "도구",
  tools: "도구들",
  armor: "갑옷",
  suit: "갑옷",
  shirt: "셔츠",
  cloak: "망토",
  helm: "투구",
  helmet: "투구",
  gloves: "장갑",
  gauntlets: "건틀릿",
  boots: "장화",
  shield: "방패",
  potion: "물약",
  potions: "물약들",
  scroll: "두루마리",
  scrolls: "두루마리들",
  spellbook: "마법서",
  wand: "마법봉",
  coin: "동전",
  coins: "동전",
  gold: "금화",
  "gold piece": "금화",
  "gold pieces": "금화",
  zorkmid: "조크미드",
  zorkmids: "조크미드",
  flies: "파리들",
  housecat: "집고양이",
  food: "음식",
  "some food": "음식",
  "dragon scales": "용 비늘",
  "dragon scale mail": "용 비늘 갑옷",
  "bear trap": "곰 덫",
  "land mine": "지뢰",
  web: "거미줄",
  "beartrap": "곰 덫",
  "ring-finger": "약지",
  "ring-fingers": "약지",
  "gloved fingers": "장갑 낀 손가락",
  "gloved hand": "장갑 낀 손",
  "gloved hands": "장갑 낀 양손",
  "dominant right hand": "주로 쓰는 오른손",
  "dominant left hand": "주로 쓰는 왼손",
  "left hand": "왼손",
  "right hand": "오른손",
  "left foot": "왼발",
  "right foot": "오른발",
  "left leg": "왼쪽 다리",
  "right leg": "오른쪽 다리",
  "hind feet": "뒷발",
  "front feet": "앞발",
  stomach: "뱃속",
  belly: "뱃속",
  gut: "뱃속",
  crop: "모이주머니",
  "attempted acquisition": "집어 들려는 손길",
  touch: "손길",
  "perm_invent": "상시 소지품창",
};

const VERB_KO: Readonly<Record<string, string>> = {
  drop: "버릴",
  throw: "던질",
  eat: "먹을",
  quaff: "마실",
  drink: "마실",
  read: "읽을",
  zap: "휘두를",
  wear: "착용할",
  wield: "장착할",
  "put on": "착용할",
  remove: "벗을",
  "take off": "벗을",
  apply: "사용할",
  use: "사용할",
  rub: "문지를",
  dip: "담글",
  engrave: "새길",
  offer: "바칠",
  sacrifice: "바칠",
  stash: "넣을",
  "put in": "넣을",
  refrigerate: "냉장 보관할",
  loot: "뒤질",
  tip: "쏟을",
  "pick up": "주울",
  pickup: "주울",
  take: "가져갈",
  carry: "들고 갈",
  ready: "준비할",
  quiver: "화살통에 넣을",
  unwield: "해제할",
  call: "이름 붙일",
  name: "이름 붙일",
  adjust: "정리할",
  identify: "식별할",
  charge: "충전할",
  enchant: "강화할",
  burn: "태울",
  light: "불을 붙일",
  break: "부술",
  snap: "부러뜨릴",
  steal: "훔칠",
  snatch: "낚아챌",
  grab: "움켜쥘",
  push: "밀",
  pull: "당길",
  open: "열",
  close: "닫을",
  unlock: "열",
  lock: "잠글",
  kick: "찰",
  pay: "지불할",
  sell: "팔",
  buy: "살",
  swap: "교체할",
  "two-weapon": "쌍수 장착할",
  "take out": "꺼낼",
  "put away": "집어넣을",
};

const STATE_ADJ_KO: Readonly<Record<string, string>> = {
  cursed: "저주받은 상태",
  blessed: "축복받은 상태",
  uncursed: "일반 상태",
  hot: "무덥습니다",
  cold: "춥습니다",
  warm: "따뜻합니다",
  cool: "서늘합니다",
  strong: "더 강해",
  weak: "더 약해",
  great: "더 강해",
  small: "더 약해",
  confused: "혼란스러워집니다",
  trippy: "몽롱해집니다",
  feminine: "여성스럽게 느껴집니다",
  masculine: "남성스럽게 느껴집니다",
  destroyed: "파괴되었습니다",
  killed: "목숨을 잃었습니다",
  "empty-handed": "빈손입니다",
  "bare-handed": "맨손입니다",
  "covered by a towel": "수건으로 얼굴을 감싸고 있습니다",
  "wearing a blindfold": "안대를 쓰고 있습니다",
  "wearing lenses": "렌즈를 끼고 있습니다",
  "being held": "붙잡혀 있어",
  swallowed: "삼켜진 상태라",
  engulfed: "집어삼켜진 상태라",
  "stuck in the floor": "바닥에 박혀 있습니다",
  "attached to the buried ball": "묻힌 철구에 묶여 있습니다",
  "rough and dry": "거칠고 메마른 느낌입니다",
  "freshly picked": "갓 딴 것처럼 느껴집니다",
  rustling: "바스락거리는",
  chuckling: "낄낄거리는",
  heads: "앞면",
  tails: "뒷면",
  remarkable: "놀라울 정도로 좋은",
  good: "좋은",
  fair: "그럭저럭 괜찮은",
  poor: "좋지 않은",
  bad: "나쁜",
  pretty: "예뻐",
  handsome: "멋져",
  ugly: "못생겨",
  hideous: "흉측해",
  attractive: "매력 있어",
  unattractive: "볼품없어",
  undernourished: "영양실조에 걸린 모습",
  "cock-eyed": "삐뚤어지게",
  crooked: "비뚤어지게",
  lawful: "질서",
  neutral: "중립",
  chaotic: "혼돈",
  unaligned: "무소속",
  primary: "주",
  secondary: "보조",
  up: "위로",
  down: "아래로",
  through: "통과해",
  here: "여기",
  there: "저기",
  moment: "잠시",
  while: "한동안",
  brightly: "밝게",
  dimly: "희미하게",
  "very brightly": "눈부시게",
  "faintly": "희미하게",
  "much brighter": "훨씬 더 밝게",
  "less brightly": "전보다 덜 밝게",
  "much less brightly": "훨씬 어둡게",
  brighter: "더 밝게",
  "too far away to see": "너무 멀어 어둠 속에서 보이지 않습니다",
  "has nothing written in it": "아무것도 적혀 있지 않습니다",
  "doesn't have much of a plot": "별다른 줄거리가 없어 보입니다",
  "still fresh": "아직 선명합니다",
  "slightly faded": "약간 바랬습니다",
  "moderately faded": "꽤 바랬습니다",
  "faded": "바랬습니다",
  "very faded": "많이 바랬습니다",
  "almost completely faded": "거의 다 지워졌습니다",
  "completely faded": "완전히 지워졌습니다",
};

const ITEM_CLASS_SYM_KO: Readonly<Record<string, string>> = {
  ")": "무기",
  "[": "방어구",
  "%": "음식",
  "/": "마법봉",
  "=": "반지",
  '"': "아뮬렛",
  "!": "물약",
  "?": "두루마리",
  "+": "마법서",
  "(": "도구",
  "*": "보석",
  "$": "금화",
  "`": "바위와 석상",
  "0": "철구",
  "_": "철사슬",
};

const QUANT_WORD_KO: Readonly<Record<string, string>> = {
  an: "물건이 하나",
  a: "물건이 하나",
  another: "또 다른 물건이",
  two: "물건이 두 개",
  "a few": "물건이 몇 개",
  several: "물건이 여러 개",
  many: "물건이 많이",
  "two more": "물건이 두 개 더",
  "a few more": "물건이 몇 개 더",
  "several more": "물건이 여러 개 더",
  "many more": "물건이 훨씬 더 많이",
  no: "물건이 전혀",
  "no more": "더 이상 물건이",
};

function stripLeadingArticle(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:the|an?|your|his|her|its|their|my|our|this|that|these|those|some|one of the|one of)\s+/i, "")
    .trim();
}

function trNoun(raw: string, tr: KoSlotTranslators, prefer: "item" | "mon" | "body" | "terr" = "item"): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  const lowFull = trimmed.toLowerCase();
  if (NOUN_KO[lowFull]) return NOUN_KO[lowFull];
  const stripped = stripLeadingArticle(trimmed);
  const low = stripped.toLowerCase();
  if (NOUN_KO[low]) return NOUN_KO[low];

  if (prefer === "body") {
    const b = translateBodyPartKo(trimmed);
    if (b !== trimmed) return b;
  }
  const c = translateColorKo(low);
  if (c !== low) return c;
  const d = translateDirKo(low);
  if (d !== low) return d;

  if (prefer === "mon") {
    const m = tr.mon(trimmed);
    if (m !== trimmed) return m;
    const m2 = tr.mon(stripped);
    if (m2 !== stripped) return m2;
    const it = tr.item(trimmed);
    if (it !== trimmed) return it;
    const b = translateBodyPartKo(trimmed);
    if (b !== trimmed) return b;
    return stripped || trimmed;
  }
  if (prefer === "terr") {
    const t = tr.terr(trimmed);
    if (t !== trimmed) return t;
    const t2 = tr.terr(stripped);
    if (t2 !== stripped) return t2;
    const it = tr.item(trimmed);
    if (it !== trimmed) return it;
    return stripped || trimmed;
  }
  const it = tr.item(trimmed);
  if (it !== trimmed) return it;
  const it2 = tr.item(stripped);
  if (it2 !== stripped) return it2;
  const m = tr.mon(trimmed);
  if (m !== trimmed) return m;
  const b = translateBodyPartKo(trimmed);
  if (b !== trimmed) return b;
  const t = tr.terr(trimmed);
  if (t !== trimmed) return t;
  return stripped || trimmed;
}

function trBodyOrHand(raw: string, tr: KoSlotTranslators): string {
  const trimmed = (raw || "").trim();
  const sideM = trimmed.match(/^(dominant\s+)?(left|right)\s+(.+)$/i);
  if (sideM) {
    const dom = sideM[1] ? "주로 쓰는 " : "";
    const side = sideM[2].toLowerCase() === "left" ? "왼" : "오른";
    const part = trNoun(sideM[3], tr, "body");
    if (/[\uAC00-\uD7A3]/.test(part)) return `${dom}${side}${part}`;
  }
  const res = trNoun(trimmed, tr, "body");
  return /[\uAC00-\uD7A3]/.test(res) ? res : "손";
}

function trVerb(raw: string, fallback = "다룰"): string {
  const low = (raw || "").trim().toLowerCase();
  return VERB_KO[low] || fallback;
}

function trSymWithJosa(sym: string, tr: KoSlotTranslators, pair: "을/를" | "이/가"): string {
  const label = ITEM_CLASS_SYM_KO[sym];
  if (label) {
    const suffixed = tr.withJosa(label, pair);
    return `${label}('${sym}')${suffixed.slice(label.length)}`;
  }
  return tr.withJosa(`'${sym}' 유형 물건`, pair);
}

function trState(raw: string, tr: KoSlotTranslators): string {
  const low = (raw || "").trim().toLowerCase();
  if (STATE_ADJ_KO[low]) return STATE_ADJ_KO[low];
  const c = translateColorKo(low);
  if (c !== low) return c;
  const d = translateDirKo(low);
  if (d !== low) return d;
  return trNoun(raw, tr, "item");
}

function stripTrailingVerb(raw: string, verbRe: RegExp): string {
  return raw.trim().replace(verbRe, "").trim();
}

export const itemsToolsPack: KoMessagePack = {
  exact: {
    // apply.c (84 unique static)
    "using your camera underwater would void the warranty.": "물속에서 카메라를 사용하면 보증이 무효가 됩니다.",
    "you cannot use it while you're wearing it!": "착용한 상태에서는 사용할 수 없습니다!",
    "you've got the glop off.": "끈적한 오물을 닦아냈습니다.",
    "you have no hands!": "손이 없습니다!",
    "you can't hear anything!": "아무 소리도 들리지 않습니다!",
    "you hear faint splashing.": "희미한 물장구 소리가 들립니다.",
    "you hear the crackling of hellfire.": "지옥불이 타닥거리는 소리가 들립니다.",
    "you hear your heart beat.": "심장 박동 소리가 들립니다.",
    "you hear a faint typing noise.": "희미한 타자 소리가 들립니다.",
    "the invisible monster must have moved.": "보이지 않던 몬스터가 자리를 옮긴 것 같습니다.",
    "your leash falls slack.": "목줄이 힘없이 늘어졌습니다.",
    "you cannot leash any more pets.": "더 이상 애완동물에게 목줄을 채울 수 없습니다.",
    "leash yourself? very funny...": "스스로에게 목줄을 채운다고요? 참 재미있군요...",
    "there is no creature there.": "그곳에는 아무 생물도 없습니다.",
    "the leash would just fall off.": "목줄을 채워도 그냥 벗겨질 것입니다.",
    "this leash is not attached to that creature.": "이 목줄은 그 생물에게 채워져 있지 않습니다.",
    "the leash would not come off!": "목줄이 풀리지 않습니다!",
    "you pull on the leash.": "목줄을 당겼습니다.",
    "you stiffen momentarily under your gaze.": "스스로의 시선에 잠시 몸이 굳었습니다.",
    "yikes! you've frozen yourself!": "으악! 스스로를 얼려 버렸습니다!",
    "you don't have a reflection.": "거울에 모습이 비치지 않습니다.",
    "huh? that doesn't look like you!": "어라? 저건 당신 모습이 아닌 것 같습니다!",
    "you feel a bit silly gesturing the mirror in that direction.": "그쪽으로 거울을 내미니 조금 우스꽝스럽게 느껴집니다.",
    "but the sound is muffled.": "하지만 소리가 먹먹하게 묻힙니다.",
    "but it makes no sound.": "하지만 아무 소리도 나지 않습니다.",
    "things open around you...": "주변의 것들이 열리기 시작합니다...",
    "you cannot make fire under water.": "물속에서는 불을 피울 수 없습니다.",
    "your lantern is out of power.": "랜턴의 연료가 바닥났습니다.",
    "there is not enough oxygen to sustain a fire.": "불을 유지할 산소가 충분하지 않습니다.",
    "\"that's in addition to the cost of the potion, of course.\"": "\"물론 물약 값은 별도입니다.\"",
    "you aren't able to rub anything without hands.": "손이 없어 아무것도 문지를 수 없습니다.",
    "rubbing the electric lamp is not particularly rewarding.": "전기 램프를 문질러도 별다른 소득이 없습니다.",
    "anyway, nothing exciting happens.": "어쨌든 별다른 일은 일어나지 않았습니다.",
    "illegal move!": "규칙에 어긋나는 이동입니다!",
    "you cannot jump there!": "그곳으로는 도약할 수 없습니다!",
    "you cannot see where to land!": "착지할 곳이 보이지 않습니다!",
    "you can't jump diagonally out of a doorway.": "출입구에서 대각선으로는 도약할 수 없습니다.",
    "there is an obstacle preventing that jump.": "장애물이 있어 도약할 수 없습니다.",
    "you can't jump; you have no legs!": "다리가 없어 도약할 수 없습니다!",
    "you bounce around a little.": "제자리에서 살짝 통통 튀었습니다.",
    "you've got to be kidding!": "설마 농담이시겠죠!",
    "you swish around a little.": "물속에서 살짝 휘저어 보았습니다.",
    "this calls for swimming, not jumping!": "여기서는 도약이 아니라 헤엄을 쳐야 합니다!",
    "you flail around a little.": "허공에서 살짝 버둥거렸습니다.",
    "you don't have enough traction to jump.": "발이 미끄러워 도약할 수 없습니다.",
    "you are carrying too much to jump!": "짐이 너무 무거워 도약할 수 없습니다!",
    "you lack the strength to jump!": "힘이 부족해 도약할 수 없습니다!",
    "where do you want to jump?": "어디로 도약하시겠습니까?",
    "you rip yourself free of the bear trap! ouch!": "곰 덫에서 억지로 몸을 빼냈습니다! 아야!",
    "you leap from the pit!": "구덩이에서 뛰어올라 탈출했습니다!",
    "you tear the web apart as you pull yourself free!": "거미줄을 찢고 빠져나왔습니다!",
    "you seem to be out of tins.": "빈 깡통이 다 떨어진 것 같습니다.",
    "\"yes... but war does not preserve its enemies...\"": "\"그렇지... 하지만 전쟁은 적을 보존하지 않는다...\"",
    "the corpse evades your grasp.": "시체가 손아귀에서 빠져나갔습니다.",
    "that's too insubstantial to tin.": "실체가 희미해 통조림으로 만들 수 없습니다.",
    "you don't have enough room in here.": "이곳에는 공간이 충분하지 않습니다.",
    "you cannot put the figurine there.": "그곳에는 작은 조각상을 놓을 수 없습니다.",
    "you cannot fit the figurine on the boulder.": "바위 위에는 작은 조각상을 올려놓을 수 없습니다.",
    "you feel something shatter.": "무언가 산산조각 나는 것이 느껴집니다.",
    "oh, wow, look at the pretty shards.": "와, 저 예쁜 조각들 좀 보세요.",
    "oh wow, man: fractals!": "와, 대단합니다! 프랙탈입니다!",
    "you must think this is a wetstone, do you?": "이걸 숫돌이라고 생각하신 건가요?",
    "your trap setting attempt fails.": "함정 설치에 실패했습니다.",
    "you miss.": "빗나갔습니다.",
    "there is not enough room to flick your bullwhip.": "채찍을 휘두를 공간이 부족합니다.",
    "there is too much resistance to flick your bullwhip.": "저항이 너무 커서 채찍을 휘두를 수 없습니다.",
    "you cause a small splash.": "작은 물보라를 일으켰습니다.",
    "why beat a dead horse?": "죽은 말을 채찍질해 봐야 무슨 소용이겠습니까?",
    "you yank yourself out of the pit!": "채찍으로 몸을 끌어당겨 구덩이에서 탈출했습니다!",
    "don't know what to hit.": "무엇을 쳐야 할지 모르겠습니다.",
    "too close!": "너무 가깝습니다!",
    "the blade doesn't reach there!": "칼날이 거기까지 닿지 않습니다!",
    "shkinng!": "챙강!",
    "you miss; there is no one there to hit.": "빗나갔습니다. 그곳에는 맞힐 대상이 없습니다.",
    "you give yourself a facial.": "얼굴에 그대로 팩을 하고 말았습니다.",
    "you hook yourself!": "갈고리에 스스로 걸리고 말았습니다!",
    "a wall of force smashes down around you!": "거대한 역장의 벽이 주변을 내리쳤습니다!",
    "you aren't able to use or apply tools in your current form.": "현재 모습으로는 도구를 사용할 수 없습니다.",
    "it rings! ... but no-one answers.": "벨이 울립니다! ...하지만 아무도 받지 않습니다.",
    "you don't want to get the pages even more soggy, do you?": "책장이 더 눅눅해지는 건 원치 않으시겠죠?",
    "you feel the pages tremble.": "책장이 미세하게 떨리는 것이 느껴집니다.",
    "you enjoy the animated initials.": "살아 움직이는 듯한 머리글자 장식을 감상했습니다.",
    "this looks like it might be interesting to read.": "읽어 보면 흥미로울 것 같습니다.",
    "it tumbles away.": "데구루루 굴러가 버렸습니다.",

    // do.c (37 unique static)
    "now you can cross it!": "이제 건널 수 있습니다!",
    "you find yourself on dry land again!": "다시 마른 땅 위에 서 있습니다!",
    "it sinks without a trace!": "흔적도 없이 가라앉아 버렸습니다!",
    "you hear a crash! beneath you.": "발밑에서 쾅! 하고 부서지는 소리가 들립니다.",
    "splash!": "첨벙!",
    "plop!": "풍덩!",
    "you hear a shattering noise.": "무언가 깨지는 소리가 들립니다.",
    "the sink vanishes.": "세면대가 사라졌습니다.",
    "the ring is regurgitated!": "반지가 배수구에서 도로 튀어나왔습니다!",
    "the sink quivers upward for a moment.": "세면대가 잠시 위로 들썩였습니다.",
    "static electricity surrounds the sink.": "세면대 주위에 정전기가 감돕니다.",
    "several flies buzz around the sink.": "파리 몇 마리가 세면대 주위를 윙윙거리며 날아다닙니다.",
    "the faucets flash brightly for a moment.": "수도꼭지가 잠시 밝게 번쩍였습니다.",
    "the sink looks as good as new.": "세면대가 새것처럼 멀쩡해 보입니다.",
    "you don't see anything happen to the sink.": "세면대에 아무 일도 일어나지 않은 것 같습니다.",
    "you see the ring slide right down the drain!": "반지가 배수구로 쑥 미끄러져 내려가는 것이 보입니다!",
    "the sink seems to blend into the floor for a moment.": "세면대가 잠시 바닥에 스며들어 투명해 보였습니다.",
    "the sink looks nothing like a fountain.": "세면대는 분수와 전혀 닮지 않았습니다.",
    "the sink looks like it is being beamed aboard somewhere.": "세면대가 어딘가로 전송되는 것처럼 보입니다.",
    "the sink momentarily looks like a regularly erupting geyser.": "세면대가 잠시 규칙적으로 분출하는 간헐천처럼 보였습니다.",
    "you hear the ring bouncing down the drainpipe.": "반지가 배수관을 타고 통통 튀며 내려가는 소리가 들립니다.",
    "you have nothing to drop.": "버릴 물건이 없습니다.",
    "your latent levitation ceases.": "잠재된 공중 부양 효과가 사라졌습니다.",
    "you fly out of hiding.": "은신처에서 날아올랐습니다.",
    "you are standing at the gate to gehennom.": "게헤놈으로 향하는 관문 앞에 서 있습니다.",
    "unspeakable cruelty and harm lurk down there.": "이루 말할 수 없는 잔혹함과 위험이 아래에 도사리고 있습니다.",
    "so be it.": "뜻대로 하십시오.",
    "(monster in hero's way)": "(몬스터가 길을 막고 있습니다)",
    "a mysterious force momentarily surrounds you...": "신비로운 힘이 잠시 당신을 감쌉니다...",
    "a mysterious force prevents you from descending.": "신비로운 힘이 아래로 내려가는 것을 막고 있습니다.",
    "you arrive at the valley of the dead...": "죽은 자들의 계곡에 도착했습니다...",
    "the odor of burnt flesh and decay pervades the air.": "살 타는 냄새와 썩은 악취가 사방에 진동합니다.",
    "you hear groans and moans everywhere.": "사방에서 신음 소리와 탄식이 들려옵니다.",
    "you have penetrated a high security area!": "삼엄한 보안 구역에 침입했습니다!",
    "you enter what seems to be an older, more primitive world.": "더 오래되고 원시적인 세계로 들어선 듯합니다.",
    "you are out of the cold.": "추위에서 벗어났습니다.",
    "you feel squirming in your backpack!": "배낭 속에서 무언가 꿈틀거리는 것이 느껴집니다!",

    // do_wear.c (31 unique static)
    "you move very quietly.": "아주 조용하게 움직입니다.",
    "you float imperceptibly.": "기척도 없이 공중에 떠 있습니다.",
    "you walk very quietly.": "아주 조용히 걷습니다.",
    "my brain hurts!": "머리가 지끈거립니다!",
    "you slow down.": "움직임이 느려졌습니다.",
    "you are no longer bothered by the poison gas.": "더 이상 독가스의 영향을 받지 않습니다.",
    "it constricts your throat!": "목구멍을 조여 옵니다!",
    "you are now in flight.": "이제 공중을 날고 있습니다.",
    "you are breathing poison gas!": "독가스를 들이마시고 있습니다!",
    "you can breathe more easily!": "숨쉬기가 훨씬 편해졌습니다!",
    "suddenly you are transparent, but there!": "갑자기 몸이 투명해졌지만 여전히 윤곽이 보입니다!",
    "suddenly you cannot see yourself.": "갑자기 자신의 모습이 보이지 않습니다.",
    "you can't see any more.": "더 이상 앞이 보이지 않습니다.",
    "for the first time in your life, you can see!": "태어나서 처음으로 앞이 보입니다!",
    "you can see!": "앞이 보입니다!",
    "you still cannot see.": "여전히 앞이 보이지 않습니다.",
    "you can't see anything now!": "이제 아무것도 보이지 않습니다!",
    "you can't wear any armor in your current form.": "현재 모습으로는 어떤 갑옷도 입을 수 없습니다.",
    "you cannot wear a shield while wielding two weapons.": "무기 두 개를 들고서는 방패를 착용할 수 없습니다.",
    "you have no feet...": "발이 없습니다...",
    "you narrowly avoid losing all chance at your goal.": "목표를 달성할 기회를 영영 잃을 뻔했으나 간신히 피했습니다.",
    "you are suddenly overcome with shame and change your mind.": "갑자기 부끄러움이 밀려와 마음을 바꿨습니다.",
    "you cannot make the ring stick to your body.": "반지를 몸에 끼울 수 없습니다.",
    "you can't wear that!": "착용할 수 없습니다!",
    "don't even bother.": "애초에 시도할 필요도 없습니다.",
    "you are already wearing a full complement of armor.": "이미 모든 부위에 방어구를 빠짐없이 착용하고 있습니다.",
    "the ring is stuck.": "반지가 빠지지 않습니다.",
    "you are no longer wielding either weapon.": "더 이상 어느 무기도 들고 있지 않습니다.",
    "you no longer have ammunition readied.": "더 이상 준비된 탄약이 없습니다.",
    "you are not wearing anything.": "아무것도 착용하고 있지 않습니다.",
    "there is nothing else you can remove or unwield.": "더 이상 벗거나 해제할 수 있는 장비가 없습니다.",

    // invent.c (20 unique static)
    "no count allowed with this command.": "이 명령에는 횟수를 지정할 수 없습니다.",
    "the lrs would be very interested to know you have that much.": "그렇게 많은 돈을 가지고 있다면 세무서에서 무척 관심을 갖겠군요.",
    "you don't have that object.": "그 물건을 가지고 있지 않습니다.",
    "the amulet doesn't like being called names.": "아뮬렛은 별명으로 불리는 것을 싫어합니다.",
    "not applicable.": "해당 사항이 없습니다.",
    "you are not wielding anything.": "무기를 들고 있지 않습니다.",
    "you are not wearing rings.": "반지를 끼고 있지 않습니다.",
    "you are not wearing a blindfold.": "안대를 쓰고 있지 않습니다.",
    "that was all.": "그게 전부였습니다.",
    "no applicable objects.": "해당하는 물건이 없습니다.",
    "choose an item; use esc to decline.": "물건을 선택하세요. 취소하려면 ESC를 누르세요.",
    "persistent inventory ('perm_invent' option) is not presently enabled.": "상시 소지품창('perm_invent' 옵션)이 현재 비활성화되어 있습니다.",
    "you are not carrying any unpaid objects.": "미결제 물건을 가지고 있지 않습니다.",
    "you try to feel what is here.": "이곳에 무엇이 있는지 더듬어 봅니다.",
    "you try to feel what is on it.": "그 위에 무엇이 있는지 더듬어 봅니다.",
    "but you can't reach it!": "하지만 손이 닿지 않습니다!",
    "you have no money.": "가진 돈이 없습니다.",
    "you are not wearing or wielding anything.": "착용하거나 들고 있는 장비가 없습니다.",
    "select an inventory slot letter.": "소지품 칸의 알파벳을 선택하세요.",
    "your pack is too full.": "배낭이 가득 찼습니다.",

    // mkobj.c (3 unique static)
    "you see parts of the floor melting!": "바닥 일부가 녹아내리는 것이 보입니다!",
    "your pack reaches out and grabs something!": "배낭이 스스로 뻗어 나가 무언가를 움켜쥐었습니다!",
    "you hear a faint sloshing sound.": "희미하게 출렁이는 소리가 들립니다.",

    // o_init.c (2 unique static)
    "you haven't discovered anything yet...": "아직 식별한 물건이 없습니다...",
    "none of your discoveries can be assigned names...": "식별한 항목 중 이름을 붙일 수 있는 것이 없습니다...",

    // objnam.c (11 unique static)
    "a throne.": "왕좌입니다.",
    "a sink.": "세면대입니다.",
    "can't place a grave here.": "이곳에는 무덤을 만들 수 없습니다.",
    "a tree.": "나무입니다.",
    "iron bars.": "철창입니다.",
    "a cloud.": "구름입니다.",
    "a wall.": "벽입니다.",
    "secret corridor.": "비밀 통로입니다.",
    "secret corridor requires corridor location.": "비밀 통로는 통로 위치에만 배치할 수 있습니다.",
    "room floor.": "방 바닥입니다.",
    "room|floor|ground not allowed here.": "이곳에는 방이나 바닥 지형을 놓을 수 없습니다.",

    // pickup.c (14 unique static)
    "you are physically incapable of picking anything up.": "신체 구조상 아무것도 집어 들 수 없습니다.",
    "you can't pick yourself up!": "자기 자신을 집어 들 수는 없습니다!",
    "no relevant items selected.": "해당하는 물건이 선택되지 않았습니다.",
    "it develops a huge set of teeth and bites you!": "갑자기 거대한 이빨이 돋아나 당신을 물었습니다!",
    "being confused, you find nothing to loot.": "혼란스러워 뒤질 물건을 찾지 못했습니다.",
    "you need to dig up the grave to effectively loot it...": "무덤을 제대로 뒤지려면 먼저 파헤쳐야 합니다...",
    "you have to be at a container to loot it.": "상자나 가방 바로 옆이나 위에 있어야 뒤질 수 있습니다.",
    "ok, now there is loot here.": "좋습니다. 이제 이곳에 전리품이 생겼습니다.",
    "\"thank you for your contribution to reduce the debt.\"": "\"빚을 갚는 데 보태 주셔서 감사합니다.\"",
    "the exchequer accepts your contribution.": "국고에서 헌납금을 수령했습니다.",
    "you can't do that without limbs.": "팔다리 없이는 그렇게 할 수 없습니다.",
    "you must be kidding.": "농담이시겠죠.",
    "that would be an interesting topological exercise.": "그건 참 흥미로운 위상수학 실습이 되겠군요.",
    "tipping contents to floor only...": "내용물을 바닥에만 쏟아붓습니다...",

    // steal.c (2 unique static)
    "your purse feels lighter.": "지갑이 가벼워진 느낌입니다.",
    "somebody tries to rob you, but finds nothing to steal.": "누군가 물건을 털려 했지만 훔칠 것이 없었습니다.",

    // wield.c (8 unique static)
    "you secure the tether.": "연결 줄을 단단히 묶었습니다.",
    "you have an uneasy feeling about wielding cold iron.": "차가운 철제 무기를 드니 불길한 기분이 듭니다.",
    "don't be ridiculous!": "말도 안 되는 소리입니다!",
    "you now have no ammunition readied.": "이제 준비된 탄약이 없습니다.",
    "you already have no ammunition readied!": "이미 준비된 탄약이 없습니다!",
    "you can't ready only part of your gold.": "금화의 일부만 따로 준비할 수는 없습니다.",
    "that ammunition is already readied!": "그 탄약은 이미 준비되어 있습니다!",
    "you can't do that.": "그렇게 할 수 없습니다.",
  },

  patterns: [
    // =========================================================================
    // 1. apply.c — Camera, towel, stethoscope, whistle, leash, mirror
    // =========================================================================
    [
      /^You take a picture of the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")}의 사진을 찍었습니다.`,
    ],
    [
      /^You take a picture of (.+?) (\S+)\.$/i,
      (m, tr) => {
        const who = trNoun(m[1].replace(/'s$/i, ""), tr, "mon");
        const part = trNoun(m[2], tr, "body");
        return `${who}의 ${part} 사진을 찍었습니다.`;
      },
    ],
    [
      /^You have no free (.+?)([.!])?$/i,
      (m, tr) => `비어 있는 ${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 없습니다${m[2] === "!" ? "!" : "."}`,
    ],
    [
      /^Yecch! Your (.+?) (?:now has|has more|\S+) gunk on it!$/i,
      (m, tr) => `으악! ${trNoun(m[1], tr, "body")}에 끈적한 오물이 묻었습니다!`,
    ],
    [
      /^You push your (.+?) off\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 밀어 벗겼습니다.`,
    ],
    [
      /^You push your (.+?) (\S+)\.$/i,
      (m, tr) => {
        const item = trNoun(m[1], tr, "item");
        const adj = STATE_ADJ_KO[m[2].toLowerCase()] || "비뚤어지게";
        return `${tr.withJosa(item, "을/를")} ${adj} 밀었습니다.`;
      },
    ],
    [
      /^You wipe off your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "을/를")} 깨끗이 닦았습니다.`,
    ],
    [
      /^Your (.+?) and (.+?) are already clean\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "과/와")} ${tr.withJosa(trNoun(m[2], tr, "body"), "은/는")} 이미 깨끗합니다.`,
    ],
    [
      /^Your (.+?) feels clean now\.$/i,
      (m, tr) => `이제 ${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 깨끗해진 느낌입니다.`,
    ],
    [
      /^Your (.+?) is already clean\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "은/는")} 이미 깨끗합니다.`,
    ],
    [
      /^You hear a voice say, "(.+?), Jim\."$/i,
      (m) => {
        const txt = m[1].trim();
        if (/^he's dead$/i.test(txt)) return `어디선가 "그는 죽었소, 짐." 하는 목소리가 들립니다.`;
        if (/^she's dead$/i.test(txt)) return `어디선가 "그녀는 죽었소, 짐." 하는 목소리가 들립니다.`;
        if (/^it's dead$/i.test(txt)) return `어디선가 "죽었소, 짐." 하는 목소리가 들립니다.`;
        return `어디선가 "죽었소, 짐." 하는 목소리가 들립니다.`;
      },
    ],
    [
      /^You determine that (?:this|that|these|those|\S+) unfortunate being\S* .+ dead\.$/i,
      (m) =>
        /mostly\s+dead/i.test(m[0])
          ? "이 불운한 존재가 거의 죽은 상태임을 확인했습니다."
          : "이 불운한 존재가 이미 죽었음을 확인했습니다.",
    ],
    [
      /^(.+?) is in (.+?) health for a statue\.$/i,
      (m, tr) => {
        const who = trNoun(m[1], tr, "mon");
        const cond = STATE_ADJ_KO[m[2].toLowerCase()] || "매우 좋은";
        return `${tr.withJosa(who, "은/는")} 석상치고는 ${cond} 건강 상태입니다.`;
      },
    ],
    [
      /^(.+?) interferes\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 방해합니다.`,
    ],
    [
      /^The (.+?) seems healthy enough\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "terr"), "은/는")} 별다른 이상이 없어 보입니다.`,
    ],
    [
      /^There is (.+?) hidden there\.$/i,
      (m, tr) => `그곳에 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 숨어 있습니다.`,
    ],
    [
      /^(?:That|Those|\S+) (.+?) (?:is|are|\S+) really (.+?)\.$/i,
      (m, tr) => `저 ${tr.withJosa(trNoun(m[1], tr, "item"), "은/는")} 사실 ${trNoun(m[2], tr, "mon")}입니다.`,
    ],
    [
      /^There is (.+?) there\.$/i,
      (m, tr) => `그곳에 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 있습니다.`,
    ],
    [
      /^You feel rushing air tickle your (.+?)\.$/i,
      (m, tr) => `스치는 바람이 ${tr.withJosa(trNoun(m[1], tr, "body"), "을/를")} 간질입니다.`,
    ],
    [
      /^You produce a .*high-(.+?)\.$/i,
      (m) =>
        /vibration/i.test(m[1])
          ? "고주파 진동을 일으켰습니다."
          : "날카롭게 윙윙거리는 소리를 냈습니다.",
    ],
    [
      /^You fail to (.*?)leash something\.$/i,
      (m) =>
        /^un/i.test(m[1])
          ? "무언가의 목줄을 풀지 못했습니다."
          : "무언가에게 목줄을 채우지 못했습니다.",
    ],
    [
      /^(.+?) (cannot be|is not|\S+) leashed!$/i,
      (m, tr) => {
        const mon = trNoun(m[1], tr, "mon");
        if (/^is not$/i.test(m[2])) return `${tr.withJosa(mon, "은/는")} 목줄에 묶여 있지 않습니다!`;
        return `${mon}에게는 목줄을 채울 수 없습니다!`;
      },
    ],
    [
      /^This (.+?) is already leashed\.$/i,
      (m, tr) => `이 ${trNoun(m[1], tr, "mon")}에게는 이미 목줄이 채워져 있습니다.`,
    ],
    [
      /^(.+?) has no extremities the leash would fit\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 목줄을 채울 만한 부위가 없습니다.`,
    ],
    [
      /^The leash won't fit onto (?:your )?(.+?)\.$/i,
      (m, tr) => `목줄이 ${trNoun(m[1], tr, "mon")}에게 맞지 않습니다.`,
    ],
    [
      /^You slip the leash around (?:your )?(.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}에게 목줄을 채웠습니다.`,
    ],
    [
      /^You remove the leash from (?:your )?(.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}에게서 목줄을 풀었습니다.`,
    ],
    [
      /^You feel (?:a|the|\S+) leash go slack\.$/i,
      () => "목줄이 느슨해지는 것이 느껴집니다.",
    ],
    [
      /^Your leash chokes (.+?) to death!$/i,
      (m, tr) => `목줄이 ${tr.withJosa(trNoun(m[1], tr, "mon"), "을/를")} 졸라 죽였습니다!`,
    ],
    [
      /^(.+?)(?:'s)? leash snaps loose!$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}의 목줄이 툭 끊어져 풀렸습니다!`,
    ],
    [
      /^(.+?) pulls free of (?:his|her|its|their|\S+) leash!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 목줄에서 빠져나왔습니다!`,
    ],
    [
      /^(.+?) is choked by the leash!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 목줄에 목이 졸립니다!`,
    ],
    [
      /^The (.+?) fogs up and doesn't reflect!$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}에 김이 서려 비치지 않습니다!`,
    ],
    [
      /^You can't see your (.+?) (\S+)\.$/i,
      (m, tr) => `자신의 ${tr.withJosa(trNoun(m[2], tr, "body"), "을/를")} 볼 수 없습니다.`,
    ],
    [
      /^Yow! The (.+?) stares back!$/i,
      (m, tr) => `으악! ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 되려 노려봅니다!`,
    ],
    [
      /^You look as (.+?) as ever\.$/i,
      (m) => {
        const adj = STATE_ADJ_KO[m[1].toLowerCase()];
        return adj ? `여전히 ${adj} 보입니다.` : "여전히 변함없는 모습입니다.";
      },
    ],
    [
      /^You look like (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}처럼 보입니다.`,
    ],
    [
      /^You reflect the (.+?)\.$/i,
      (m, tr) => `거울에 ${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 비춰 보았습니다.`,
    ],
    [
      /^You reflect (.+?) (\S+)\.$/i,
      (m, tr) => `${trNoun(m[1].replace(/'s$/i, ""), tr, "mon")}의 ${tr.withJosa(trNoun(m[2], tr, "body"), "을/를")} 거울에 비췄습니다.`,
    ],
    [
      /^(.+?) is too tired to look at your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 너무 피곤해서 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 보지 않습니다.`,
    ],
    [
      /^(.+?) can't see anything right now\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 지금 아무것도 보지 못합니다.`,
    ],
    [
      /^(.+?) fails to notice your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 알아차리지 못했습니다.`,
    ],
    [
      /^(.+?) (?:is|are) too far away to see in the dark\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 어둠 속에서 너무 멀어 잘 보이지 않습니다.`,
    ],
    [
      /^(.+?) in the dark\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 어둠 속에 가려 보이지 않습니다.`,
    ],
    [
      /^(.+?) doesn't have a reflection\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 거울에 모습이 비치지 않습니다.`,
    ],
    [
      /^(.+?) is frozen by its reflection\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 거울에 비친 자기 모습에 얼어붙었습니다.`,
    ],
    [
      /^You hear (.+?) stop moving\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 움직임을 멈추는 소리가 들립니다.`,
    ],
    [
      /^(.+?) confuses itself!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 스스로 혼란에 빠졌습니다!`,
    ],
    [
      /^(.+?) admires (?:himself|herself|itself) in your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${trNoun(m[2], tr, "item")}에 비친 자기 모습에 감탄합니다.`,
    ],
    [
      /^(?!You\b|Oh,\s+look\b)(?!.+\bis no longer in your clutches\.$)(?!.+\bis not interested in your\b)(.+?) in your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${trNoun(m[2], tr, "item")}에 비친 모습을 들여다봅니다.`,
    ],
    [
      /^(.+?) takes it!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 가져갔습니다!`,
    ],
    [
      /^It steals your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 훔쳐 갔습니다!`,
    ],
    [
      /^You discern no obvious reaction from (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}에게서 별다른 반응이 보이지 않습니다.`,
    ],
    [
      /^(.+?) is frightened by its reflection\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 거울에 비친 자기 모습에 겁을 먹었습니다.`,
    ],
    [
      /^(.+?) doesn't seem to notice (?:his|her|its|their|\S+) reflection\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 거울에 비친 자기 모습을 눈치채지 못한 것 같습니다.`,
    ],
    [
      /^(.+?) ignores (?:his|her|its|their|\S+) reflection\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 거울에 비친 자기 모습을 무시합니다.`,
    ],

    // =========================================================================
    // 2. apply.c — Bell, candelabrum, candles, lamps, lanterns, oil potions
    // =========================================================================
    [
      /^You ring (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 울렸습니다.`,
    ],
    [
      /^You summon (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "을/를")} 소환했습니다!`,
    ],
    [
      /^(.+?)(?:\s+(?:has|have))? shattered!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 산산조각 났습니다!`,
    ],
    [
      /^(.+?)(?:\s+issues?)? an unsettling shrill sound\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 불길하고 날카로운 소리를 냅니다...`,
    ],
    [
      /^(.+?) opens\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 열립니다...`,
    ],
    [
      /^You snuff the (.*?)lit potion\S*\.$/i,
      (m) => {
        const num = m[1].trim().match(/^\d+/);
        return num ? `불붙은 물약 ${num[0]}병의 불을 껐습니다.` : "불붙은 물약의 불을 껐습니다.";
      },
    ],
    [
      /^You snuff out (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}의 불을 껐습니다.`,
    ],
    [
      /^You snuff the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}의 불을 껐습니다.`,
    ],
    [
      /^This (.+?) has no oil\.$/i,
      (m, tr) => `이 ${trNoun(m[1], tr, "item")}에는 기름이 없습니다.`,
    ],
    [
      /^This (.+?) has no (.+?)\.$/i,
      (m, tr) => `이 ${trNoun(m[1], tr, "item")}에는 ${tr.withJosa(trNoun(m[2], tr, "item"), "이/가")} 없습니다.`,
    ],
    [
      /^To attach candles, apply them instead of the (.+?)\.$/i,
      (m, tr) => `양초를 꽂으려면 ${trNoun(m[1], tr, "item")} 대신 양초를 사용하세요.`,
    ],
    [
      /^The (.+?) \S+ for a moment, then \S+\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 잠시 깜빡이다가 꺼졌습니다.`,
    ],
    [
      /^(.+?) for a moment, then \S+\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(stripTrailingVerb(m[1], /\s+flickers?$/i), tr, "item"), "이/가")} 잠시 깜빡이다가 꺼졌습니다.`,
    ],
    [
      /^There (?:is|are|\S+) only (\d+) (.+?) in (.+?)\.$/i,
      (m, tr) => `${trNoun(m[3], tr, "item")}에는 ${tr.withJosa(trNoun(m[2], tr, "item"), "이/가")} ${m[1]}개밖에 없습니다.`,
    ],
    [
      /^(.+?) lit\. (.+?) dimly\.$/i,
      () => "불이 붙었습니다. 희미하게 빛납니다.",
    ],
    [
      /^(.+?)'s (.+?) burn\S*(?:\s+brightly!|\.)?$/i,
      (m, tr) =>
        /brightly/i.test(m[0])
          ? `${trNoun(m[1], tr, "item")}의 ${tr.withJosa(trNoun(m[2], tr, "item"), "이/가")} 밝게 타오릅니다!`
          : `${trNoun(m[1], tr, "item")}의 ${tr.withJosa(trNoun(m[2], tr, "item"), "이/가")} 타오릅니다.`,
    ],
    [
      /^The (.+?) (?:is|are|\S+) being rapidly consumed!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 빠르게 타들어가고 있습니다!`,
    ],
    [
      /^(.+?)(?:\s+radiates?)? a strange warmth!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 기묘한 온기를 내뿜습니다!`,
    ],
    [
      /^(.+?)(?:\s+glows?)? with a strange light!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 기묘한 빛으로 빛납니다!`,
    ],
    [
      /^You attach (\d+)\S*(?: more)? (.+?) to (.+?)\.$/i,
      (m, tr) => `${trNoun(m[3], tr, "item")}에 ${trNoun(m[2], tr, "item")} ${m[1]}개를 꽂았습니다.`,
    ],
    [
      /^The new (.+?) magically \S+!$/i,
      (m, tr) => `새로 꽂은 ${trNoun(m[1], tr, "item")}에 마법처럼 불이 붙었습니다!`,
    ],
    [
      /^"You burn (.+?), you bought (.+?)!"$/i,
      () => `"태워 버렸으니 값을 치르셔야 합니다!"`,
    ],
    [
      /^"You \S+ (.+?), you bought (.+?)!"$/i,
      () => `"사용했으니 값을 치르셔야 합니다!"`,
    ],
    [
      /^"That's in addition to the cost of (.+?), of course\."$/i,
      (m, tr) => `"물론 ${trNoun(m[1].replace(/\s+(?:itself|themselves)$/i, ""), tr, "item")} 값은 별도입니다."`,
    ],
    [
      /^(.+?) now has seven(?: lit|\S*)? candles attached\.$/i,
      (m, tr) =>
        /seven\s+lit/i.test(m[0])
          ? `이제 ${trNoun(m[1], tr, "item")}에 불붙은 양초 일곱 자루가 모두 꽂혔습니다.`
          : `이제 ${trNoun(m[1], tr, "item")}에 양초 일곱 자루가 모두 꽂혔습니다.`,
    ],
    [
      /^.+candle\S*\s+flame\S*\s+extinguished\.$/i,
      () => "양초의 불꽃이 꺼졌습니다.",
    ],
    [
      /^(.+?) (?:goes?|went|\S+) out!$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}의 불이 꺼졌습니다!`,
    ],
    [
      /^(.+?) is now off\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 껐습니다.`,
    ],
    [
      /^(.+?) is now on\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 켰습니다.`,
    ],
    [
      /^The lamp spills and covers your (.+?) with oil\.$/i,
      (m, tr) => `램프에서 기름이 쏟아져 ${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 온통 기름투성이가 되었습니다.`,
    ],
    [
      /^(.+?)(?:'s)? flame\S*\s+\S+.*$/i,
      (m, tr) =>
        /brightly/i.test(m[0])
          ? `${trNoun(m[1], tr, "item")}의 불꽃이 밝게 타오릅니다!`
          : `${trNoun(m[1], tr, "item")}의 불꽃이 타오릅니다.`,
    ],
    [
      /^You light (.*?)potion\.(.*)$/i,
      (m) =>
        /dim light/i.test(m[2])
          ? "물약에 불을 붙였습니다. 희미한 빛을 냅니다."
          : "물약에 불을 붙였습니다.",
    ],
    [
      /^You (?:see a puff of|smell|\S+) smoke\.$/i,
      (m) =>
        /smell/i.test(m[0])
          ? "연기 냄새가 납니다."
          : "연기가 피어오르는 것이 보입니다.",
    ],
    [
      /^You (?:smell|sense|\S+) smoke\.\.\.$/i,
      () => "연기 기운이 느껴집니다...",
    ],

    // =========================================================================
    // 3. apply.c — Jumping, tinning, figurines, grease, touchstone, traps, whip, hook, breaking, spellbook, coin
    // =========================================================================
    [
      /^You writhe a little in the grasp of (.+?)!$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}의 손아귀에서 살짝 몸부림쳤습니다!`,
    ],
    [
      /^(.+?) is stuck in a trap\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 함정에 걸려 있습니다.`,
    ],
    [
      /^(.+?) isn't capable of jumping in place\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 제자리에서 도약할 수 없습니다.`,
    ],
    [
      /^You pull yourself above the (.+?)!$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 위로 몸을 끌어올렸습니다!`,
    ],
    [
      /^You strain your (.+?), but you're still (.+?)\.$/i,
      (m, tr) => {
        const part = trNoun(m[1], tr, "body");
        const st = STATE_ADJ_KO[m[2].toLowerCase()] || "빠져나오지 못했습니다";
        return `${part}에 힘을 주었지만 여전히 ${st}.`;
      },
    ],
    [
      /^You jump up and (?:come|fly|\S+) back down\.$/i,
      () => "위로 뛰어올랐다가 다시 내려왔습니다.",
    ],
    [
      /^You cannot tin (.+?) which is partly eaten\.$/i,
      (m, tr) => `이미 일부를 먹은 ${tr.withJosa(trNoun(m[1], tr, "item"), "은/는")} 통조림으로 만들 수 없습니다.`,
    ],
    [
      /^You tin (.+?) without wearing gloves\.$/i,
      (m, tr) => `장갑을 끼지 않은 채 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 통조림으로 만들었습니다.`,
    ],
    [
      /^Tinning (.+?) without wearing gloves is a fatal mistake\.\.\.$/i,
      (m, tr) => `장갑 없이 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 통조림으로 만든 것은 치명적인 실수였습니다...`,
    ],
    [
      /^You suddenly feel (.+?)\.$/i,
      (m, tr) => {
        const st = trState(m[1], tr);
        if (st.endsWith("다")) return `갑자기 ${st}.`;
        if (st.endsWith("해")) return `갑자기 ${st}진 느낌이 듭니다.`;
        return `갑자기 ${st} 느낌이 듭니다.`;
      },
    ],
    [
      /^You feel (.+?) \S+ from your pack!$/i,
      (m, tr) => `배낭에서 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 빠져나가는 것이 느껴집니다!`,
    ],
    [
      /^You see (.+?) \S+ out of your pack.*!$/i,
      (m, tr) => `배낭에서 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 빠져나오는 것이 보입니다!`,
    ],
    [
      /^You see a figurine transform into (.+?)!$/i,
      (m, tr) => `작은 조각상이 ${tr.withJosa(trNoun(m[1].replace(/\s+and vanish$/i, ""), tr, "mon"), "으로/로")} 변하는 것이 보입니다!`,
    ],
    [
      /^You see (.+?) \S+ out of (.+?)!$/i,
      (m, tr) => `${trNoun(m[2].replace(/\s+and vanish$/i, ""), tr, "item")}에서 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 나오는 것이 보입니다!`,
    ],
    [
      /^You cannot place a figurine in (.+?)!$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 안에는 작은 조각상을 놓을 수 없습니다!`,
    ],
    [
      /^You .+ and it .*transforms\.$/i,
      () => "작은 조각상을 내려놓자 모습이 변하기 시작합니다.",
    ],
    [
      /^You cover (.+?) with a thick layer of grease\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}에 기름을 두껍게 발랐습니다.`,
    ],
    [
      /^Some of the grease gets all over your (.+?)\.$/i,
      (m, tr) => `기름이 ${trNoun(m[1], tr, "body")}에 잔뜩 묻었습니다.`,
    ],
    [
      /^You coat your (.+?) with grease\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "body")}에 기름을 발랐습니다.`,
    ],
    [
      /^(.+?)(?:\s+evades?)? your grasp and \S+ from your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 손아귀를 벗어나 ${trBodyOrHand(m[2], tr)}에서 떨어졌습니다!`,
    ],
    [
      /^(?:Your|The) (other )?(.+?)\s+(also\s+)?slips? from your (.+?)\.$/i,
      (m, tr) => {
        const pfx = m[1] ? "다른 " : "";
        const also = m[3] ? "역시 " : "";
        return `${pfx}${tr.withJosa(trNoun(m[2], tr, "item"), "이/가")} ${also}${trBodyOrHand(m[4], tr)}에서 미끄러져 떨어졌습니다.`;
      },
    ],
    [
      /^Your (\S+)\s+\S+\s+from your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${trBodyOrHand(m[2], tr)}에서 미끄러져 떨어졌습니다.`,
    ],
    [
      /^(?!You\b)(.+?)\s+\S+\s+\S+\s+from your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${trBodyOrHand(m[2], tr)}에서 미끄러져 떨어졌습니다.`,
    ],
    [
      /^(.+?)(?:\s+slips?)? from your (.+?)([.!])?$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${trBodyOrHand(m[2], tr)}에서 미끄러져 떨어졌습니다${m[3] === "!" ? "!" : "."}`,
    ],
    [
      /^(.+?)(?:\s+(?:is|are))? empty\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 비어 있습니다.`,
    ],
    [
      /^(.+?)(?:\s+seems?)? to be empty\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 비어 있는 것 같습니다.`,
    ],
    [
      /^You can't rub (.+?) on itself\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 자기 자신에게 문지를 수는 없습니다.`,
    ],
    [
      /^A sharp crack shatters (?:one of )?(.+?)\.$/i,
      (m, tr) => `날카로운 파열음과 함께 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 산산조각 났습니다.`,
    ],
    [
      /^(.+?)(?:\s+looks?)? a little more polished now\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 이제 조금 더 매끈하게 닦인 것 같습니다.`,
    ],
    [
      /^(.+?)(?:\s+(?:is|are))? a little wetter now\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 이제 조금 더 젖었습니다.`,
    ],
    [
      /^You make (.*?)scratch marks on the (.+?)\.$/i,
      (m, tr) => {
        const col = m[1].trim();
        const colKo = col ? translateColorKo(col) : "";
        const st = trNoun(m[2], tr, "item");
        return colKo && colKo !== col
          ? `${st} 위에 ${colKo} 긁힌 자국을 남겼습니다.`
          : `${st} 위에 긁힌 자국을 남겼습니다.`;
      },
    ],
    [
      /^You see (.+?) streaks on the (.+?)\.$/i,
      (m, tr) => {
        const col = translateColorKo(m[1].trim());
        const colText = col !== m[1].trim() ? `${col} ` : "";
        return `${trNoun(m[2], tr, "item")} 위에 ${colText}줄무늬 자국이 보입니다.`;
      },
    ],
    [
      /^You can't set a trap (.+?)!$/i,
      () => "이곳에는 함정을 설치할 수 없습니다!",
    ],
    [
      /^You resume setting (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 설치를 다시 이어 갑니다.`,
    ],
    [
      /^You begin setting (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 설치를 시작합니다.`,
    ],
    [
      /^You finish arming (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 설치를 마쳤습니다.`,
    ],
    [
      /^You aren't very skilled at reaching from (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")} 위에서 손을 뻗어 다루기에는 아직 서툽니다.`,
    ],
    [
      /^You drop (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 떨어뜨렸습니다!`,
    ],
    [
      /^You flick a bug off of the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 위의 벌레를 채찍으로 털어냈습니다.`,
    ],
    [
      /^You whip (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "을/를")} 채찍으로 후려쳤습니다!`,
    ],
    [
      /^You wrap your bullwhip around (.+?) on the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[2], tr, "terr")} 위의 ${trNoun(m[1], tr, "item")}에 채찍을 휘감았습니다.`,
    ],
    [
      /^You wrap your bullwhip around (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}에 채찍을 휘감았습니다.`,
    ],
    [
      /^You hit your (.+?) with your bullwhip\.$/i,
      (m, tr) => `채찍으로 자신의 ${tr.withJosa(trNoun(m[1], tr, "body"), "을/를")} 때리고 말았습니다.`,
    ],
    [
      /^The bullwhip slips out of your (.+?)\.$/i,
      (m, tr) => `채찍이 ${trNoun(m[1], tr, "body")}에서 미끄러져 빠져나갔습니다.`,
    ],
    [
      /^(.+?) is there that you (.+?)\.$/i,
      (m, tr) => `보이지 않던 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 그곳에 있습니다.`,
    ],
    [
      /^(.+?) welded to your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(stripTrailingVerb(m[1], /\s+(?:is|are)$/i), tr, "item"), "이/가")} ${trNoun(m[2], tr, "body")}에 단단히 달라붙어 있습니다!`,
    ],
    [
      /^(.+?) welded to (.+?) (\S+)[.!a-z]?$/i,
      (m, tr) => `상대의 ${trNoun(m[3], tr, "body")}에 단단히 달라붙어 있습니다!`,
    ],
    [
      /^You yank (.+?) from (.+?) (\S+)!$/i,
      (m, tr) => `${trNoun(m[2].replace(/'s$/i, ""), tr, "mon")}의 ${trNoun(m[3], tr, "body")}에서 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 확 잡아챘습니다!`,
    ],
    [
      /^You yank (.+?) to the (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} ${tr.withJosa(trNoun(m[2], tr, "terr"), "으로/로")} 끌어당겼습니다!`,
    ],
    [
      /^You snatch (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 낚아챘습니다!`,
    ],
    [
      /^Snatching (.+?) is a fatal mistake\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 맨손으로 낚아챈 것은 치명적인 실수였습니다.`,
    ],
    [
      /^You flick your bullwhip towards (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")} 쪽으로 채찍을 휘둘렀습니다.`,
    ],
    [
      /^You uselessly attack (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 헛되이 공격했습니다.`,
    ],
    [
      /^You immerse your (.+?) in (?:one of )?(.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "을/를")} ${trNoun(m[2], tr, "item")} 속에 푹 파묻었습니다.`,
    ],
    [
      /^There's .*sticky goop all over your (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "body")}에 끈적한 오물이 온통 묻어 있습니다.`,
    ],
    [
      /^You can't see through all the sticky goop on your (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "body")}에 묻은 끈적한 오물 때문에 앞을 볼 수 없습니다.`,
    ],
    [
      /^You smear royal jelly all over (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}에 로열젤리를 잔뜩 발랐습니다.`,
    ],
    [
      /^The (.+?) \S+ feebly\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 힘없이 움찔거렸습니다.`,
    ],
    [
      /^The (.+?) \S+ briefly\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 잠시 움찔거렸습니다.`,
    ],
    [
      /^You snag an object from the (.+?)!$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")}에서 물건 하나를 갈고리로 걸어 냈습니다!`,
    ],
    [
      /^You pull in (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "을/를")} 끌어당겼습니다!`,
    ],
    [
      /^The hook slices through the (.+?)\.$/i,
      (m, tr) => `갈고리가 ${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 가르고 지나갔습니다.`,
    ],
    [
      /^You are yanked toward the (.+?)!$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 쪽으로 강하게 끌려갔습니다!`,
    ],
    [
      /^You can't break (.+?) without hands!$/i,
      (m, tr) => `손이 없어 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 부술 수 없습니다!`,
    ],
    [
      /^Your (.+?) are occupied!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 모두 차 있습니다!`,
    ],
    [
      /^You don't have the strength to break (.+?)!$/i,
      (m, tr) => `힘이 부족해 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 부술 수 없습니다!`,
    ],
    [
      /^Raising (.+?) high above your (.+?), you \S+ it in two!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} ${trNoun(m[2], tr, "body")} 위로 높이 들어 두 동강으로 부러뜨렸습니다!`,
    ],
    [
      /^You hear the pages make an unpleasant (.+?) sound\.$/i,
      (m) => {
        const s = STATE_ADJ_KO[m[1].toLowerCase()] || "바스락거리는";
        return `책장에서 불쾌한 ${s} 소리가 들립니다.`;
      },
    ],
    [
      /^You see the pages glow faintly (.+?)\.$/i,
      (m) => {
        const c = translateColorKo(m[1].trim());
        return c !== m[1].trim()
          ? `책장이 희미한 ${c} 빛을 내는 것이 보입니다.`
          : "책장이 희미하게 빛나는 것이 보입니다.";
      },
    ],
    [
      /^The pages feel (.+?)\.$/i,
      (m) => {
        const s = STATE_ADJ_KO[m[1].toLowerCase()] || "거칠고 메말라 보입니다";
        return `책장이 ${s}.`;
      },
    ],
    [
      /^This spellbook (.+?)\.$/i,
      (m) => {
        const s = STATE_ADJ_KO[m[1].toLowerCase()] || "아무것도 적혀 있지 않습니다";
        return `이 마법서에는 ${s}.`;
      },
    ],
    [
      /^The\S* ink in this spellbook is (.+?)\.$/i,
      (m) => {
        const magic = /magical/i.test(m[0]) ? "마법 " : "";
        const st = STATE_ADJ_KO[m[1].toLowerCase()] || "바래고 있습니다";
        return `이 마법서의 ${magic}잉크가 ${st}.`;
      },
    ],
    [
      /^You flip (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 튕겨 올렸습니다.`,
    ],
    [
      /^It slips between your (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "body")} 사이로 빠져나갔습니다.`,
    ],
    [
      /^It comes up (.+?)\.$/i,
      (m, tr) => {
        const side = STATE_ADJ_KO[m[1].toLowerCase()] || "앞면";
        return `${tr.withJosa(side, "이/가")} 나왔습니다.`;
      },
    ],

    // =========================================================================
    // 4. do.c — Boulders, pits, lava, altars, sinks, dropping, stairs, reviving corpses
    // =========================================================================
    [
      /^There is a large splash as (.+?) (?:fills|falls into|\S+) the (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${trNoun(m[2], tr, "terr")}에 빠지며 큰 물보라가 일었습니다.`,
    ],
    [
      /^You hear a.* splash\.$/i,
      (m) =>
        /sizzling/i.test(m[0])
          ? "치이익거리는 물보라 소리가 들립니다."
          : "첨벙하는 물보라 소리가 들립니다.",
    ],
    [
      /^You are hit by molten (.+?)[.!a-z]?$/i,
      (m, tr) => `녹아내린 ${trNoun(m[1], tr, "terr")}에 맞았습니다!`,
    ],
    [
      /^(?:A|The|\S+) boulder \S+ into the pit(.*)\.$/i,
      (m) =>
        /with you/i.test(m[1])
          ? "바위가 당신이 있는 구덩이 속으로 굴러떨어졌습니다."
          : "바위가 구덩이 속으로 굴러떨어졌습니다.",
    ],
    [
      /^The boulder (?:triggers and )?(plugs a trap door|plugs a hole|fills a pit|\S+)\.$/i,
      (m) => {
        if (/trap door/i.test(m[1])) return "바위가 함정문을 막아 버렸습니다.";
        if (/hole/i.test(m[1])) return "바위가 구멍을 메웠습니다.";
        return "바위가 구덩이를 메웠습니다.";
      },
    ],
    [
      /^You hear a boulder (.+?)\.$/i,
      () => "바위가 굴러떨어지는 소리가 들립니다.",
    ],
    [
      /^You hear (.+?) tumble downwards\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 아래로 굴러떨어지는 소리가 들립니다.`,
    ],
    [
      /^(.+?)(?:\s+tumbles?)? into (?:the|your|\S+) pit\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 구덩이 속으로 굴러떨어졌습니다.`,
    ],
    [
      /^(.+?)(?:\s+heats?)? up as .+ the hot ground\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 뜨거운 바닥에 닿아 달아오릅니다.`,
    ],
    [
      /^(.+?)(?:\s+shatters?)? from the heat!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 열기를 견디지 못하고 산산조각 났습니다!`,
    ],
    [
      /^There is (.+?) flash as (.+?) \S+ the altar\.$/i,
      (m, tr) => {
        const colRaw = stripLeadingArticle(m[1]);
        const col = translateColorKo(colRaw);
        const colText = col !== colRaw ? `${col} ` : "";
        return `${tr.withJosa(trNoun(m[2], tr, "item"), "이/가")} 제단에 닿자 ${colText}섬광이 번쩍였습니다.`;
      },
    ],
    [
      /^(.+?) \S+ on the altar\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 제단 위에 놓였습니다.`,
    ],
    [
      /^The sink transforms into (.+?)!$/i,
      (m, tr) => `세면대가 ${tr.withJosa(trNoun(m[1], tr, "terr"), "으로/로")} 변했습니다!`,
    ],
    [
      /^You drop (.+?) down the drain\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 배수구에 떨어뜨렸습니다.`,
    ],
    [
      /^You thought (.+?) got lost in the sink, but there it is!$/i,
      (m, tr) => `세면대에 빠뜨려 잃어버린 줄 알았던 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 그대로 있습니다!`,
    ],
    [
      /^You smell rotten (.+?)\.$/i,
      (m, tr) => `썩은 ${trNoun(m[1], tr, "item")} 냄새가 납니다.`,
    ],
    [
      /^Several (.+?) buzz angrily around the sink\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")} 몇 마리가 세면대 주위를 성난 듯 윙윙거리며 날아다닙니다.`,
    ],
    [
      /^The (.+?) flow seems fixed\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 줄기가 일정하게 고정된 것 같습니다.`,
    ],
    [
      /^The (.+?) flow seems (\S+)er now\.$/i,
      (m, tr) => {
        const adj = /weak/i.test(m[2]) ? "약해진" : "세진";
        return `이제 ${trNoun(m[1], tr, "terr")} 줄기가 더 ${adj} 것 같습니다.`;
      },
    ],
    [
      /^The (.+?) flow (\S+) the drain\.$/i,
      (m, tr) => {
        const act = /miss/i.test(m[2]) ? "배수구를 빗나갑니다" : "배수구로 정확히 떨어집니다";
        return `${trNoun(m[1], tr, "terr")} 줄기가 ${act}.`;
      },
    ],
    [
      /^The water's force seems (\S+)er now\.$/i,
      (m) => {
        const adj = /small/i.test(m[1]) ? "약해진" : "세진";
        return `이제 물줄기의 힘이 더 ${adj} 것 같습니다.`;
      },
    ],
    [
      /^Suddenly, (.+?) \S+ from the sink!$/i,
      (m, tr) => `갑자기 세면대에서 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 사라졌습니다!`,
    ],
    [
      /^The sink .*vanishes\.$/i,
      (m) =>
        /momentarily/i.test(m[0])
          ? "세면대가 잠시 사라졌습니다."
          : "세면대가 사라졌습니다.",
    ],
    [
      /^You see some (.+?) in the sink\.$/i,
      (m, tr) => `세면대 안에서 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 보입니다.`,
    ],
    [
      /^The hot (.+?) faucet flashes brightly for a moment\.$/i,
      () => "온수 수도꼭지가 잠시 밝게 번쩍였습니다.",
    ],
    [
      /^The cold (.+?) faucet flashes brightly for a moment\.$/i,
      () => "냉수 수도꼭지가 잠시 밝게 번쩍였습니다.",
    ],
    [
      /^The sink glows (.+?) for a moment\.$/i,
      (m) => {
        const c = translateColorKo(m[1].trim());
        return c !== m[1].trim()
          ? `세면대가 잠시 ${c} 빛을 냅니다.`
          : "세면대가 잠시 빛을 냅니다.";
      },
    ],
    [
      /^The sink backs up, leaving (.+?)\.$/i,
      (m, tr) => `세면대가 역류하며 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 남겼습니다.`,
    ],
    [
      /^You cannot (\S+) (.+?) you are wearing\.$/i,
      (m, tr) => `착용 중인 ${tr.withJosa(trNoun(m[2], tr, "item"), "은/는")} ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^You cannot (\S+) (.+?) welded to your (.+?)\.$/i,
      (m, tr) => `${trNoun(m[3], tr, "body")}에 달라붙은 ${tr.withJosa(trNoun(m[2], tr, "item"), "은/는")} ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^You cannot (\S+) (.+?) you are sitting on\.$/i,
      (m, tr) => `올라타고 있는 ${tr.withJosa(trNoun(m[2], tr, "item"), "은/는")} ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^For some reason, you cannot (\S+)(?: any of)?\S* the stones?\S*!$/i,
      (m) => `어째서인지 그 돌을 ${trVerb(m[1])} 수 없습니다!`,
    ],
    [
      /^The leash is tied around your (.+?)\.$/i,
      (m, tr) => `목줄이 ${trNoun(m[1], tr, "body")}에 묶여 있습니다.`,
    ],
    [
      /^(.+?)(?:\s+(?:is|are))? instantly digested!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 순식간에 소화되어 버렸습니다!`,
    ],
    [
      /^You are (.+?), and cannot go (.+?)\.$/i,
      (m) => {
        const st = STATE_ADJ_KO[m[1].toLowerCase()] || "움직일 수 없는 상태라";
        const dir = STATE_ADJ_KO[m[2].toLowerCase()] || "이동할";
        return `${st} ${dir} 갈 수 없습니다.`;
      },
    ],
    [
      /^You release (?!web fluid inside\b)(.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "을/를")} 놓아 주었습니다.`,
    ],
    [
      /^You are floating in the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 속에 떠 있습니다.`,
    ],
    [
      /^You are floating in (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 속에 떠 있습니다.`,
    ],
    [
      /^You can't go down here(.*)\.$/i,
      (m) =>
        /yet/i.test(m[1])
          ? "아직 이곳에서는 아래로 내려갈 수 없습니다."
          : "이곳에서는 아래로 내려갈 수 없습니다.",
    ],
    [
      /^You don't fit (.+?) easily\.$/i,
      () => "몸이 커서 쉽게 통과하지 못합니다.",
    ],
    [
      /^You were unable to fit (.+?)\.$/i,
      () => "몸이 커서 통과할 수 없었습니다.",
    ],
    [
      /^Your load is too heavy to climb the (.+?)\.$/i,
      (m, tr) => `짐이 너무 무거워 ${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 오를 수 없습니다.`,
    ],
    [
      /^(.+?) \S+ up\S*(?: along)? the (stairs|ladder|\S+)\.$/i,
      (m, tr) => {
        const effort = /great effort/i.test(m[1]) ? "힘겹게 " : "";
        return `${effort}${tr.withJosa(trNoun(m[2], tr, "terr"), "을/를")} 올라갔습니다.`;
      },
    ],
    [
      /^You fly down (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 날아서 내려갔습니다.`,
    ],
    [
      /^You fall down the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 아래로 굴러떨어졌습니다.`,
    ],
    [
      /^You \S+ (?:down|through|\S+) the (hole|trap door|\S+)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 통해 아래로 내려갔습니다.`,
    ],
    [
      /^It is (.+?) here\.$/i,
      (m) => {
        const st = STATE_ADJ_KO[m[1].toLowerCase()];
        return st ? `이곳은 ${st}.` : "이곳의 기온이 범상치 않습니다.";
      },
    ],
    [
      /^The heat (?:and smoke are|is|\S+) gone\.$/i,
      (m) =>
        /smoke/i.test(m[0])
          ? "열기와 연기가 사라졌습니다."
          : "열기가 사라졌습니다.",
    ],
    [
      /^The (.+?) writhes out of your grasp!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 손아귀에서 꿈틀거리며 빠져나갔습니다!`,
    ],
    [
      /^(.+?) rises from the dead.*!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 죽음에서 되살아났습니다!`,
    ],
    [
      /^(?!For a moment, you feel\b)(.+?) disappears.*!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 사라져 버렸습니다!`,
    ],
    [
      /^Startled, (.+?) drops (.+?) as it \S+!$/i,
      (m, tr) => `깜짝 놀란 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 떨어뜨렸습니다!`,
    ],
    [
      /^(.+?) \S+ out of (.+?) in your pack!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 배낭 속 ${trNoun(m[2], tr, "item")}에서 기어 나왔습니다!`,
    ],
    [
      /^(.+?) writhes out of (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${trNoun(m[2], tr, "item")}에서 꿈틀거리며 빠져나왔습니다!`,
    ],
    [
      /^(.+?) escapes from (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${trNoun(m[2], tr, "item")}에서 탈출했습니다!`,
    ],
    [
      /^(.+?) claws itself out of the ground!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 땅속을 파헤치고 기어 나왔습니다!`,
    ],
    [
      /^(?!.*(?:clasp on your|scowls at you)\b)(.+?) vanishes\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 사라졌습니다.`,
    ],
    [
      /^(.+?) teleports\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 순간이동했습니다.`,
    ],
    [
      /^You feel .*less hassled\.$/i,
      (m) =>
        /much\s+less/i.test(m[0])
          ? "한결 덜 성가신 기분이 듭니다."
          : "조금 덜 성가신 기분이 듭니다.",
    ],
    [
      /^(.+?) doesn't feel like a good idea right now\.$/i,
      () => "지금은 그리 좋은 생각 같지 않습니다.",
    ],
    [
      /^Your (.+?) (?:is|are|\S+) in no shape for (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 지금 상태로는 무리입니다.`,
    ],
    [
      /^(.+?) is in no shape for (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "은/는")} 지금 상태로는 무리입니다.`,
    ],
    [
      /^Your (.+?) (?:feels?|\S+) better\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 한결 나아졌습니다.`,
    ],
    [
      /^(?:The|A|The \S+) boulder \S+ into the pit(.*?)\.$/i,
      (m) =>
        /with you/i.test(m[1])
          ? "바위가 당신이 있는 구덩이 속으로 떨어졌습니다."
          : "바위가 구덩이 속으로 떨어졌습니다.",
    ],
    [
      /^(?!Your \d+\b)(.+?) (?:push(?:es)?|shoves?|rolls?|dagger) (.+?) into the (.+?)\.$/i,
      (m, tr) => {
        const actor = /^you$/i.test(m[1].trim()) ? "" : `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} `;
        return `${actor}${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} ${trNoun(m[3], tr, "terr")} 속으로 밀어 넣었습니다.`;
      },
    ],

    // =========================================================================
    // 5. do_wear.c — Equipment effects, wearing/removing conflicts, slipping
    // =========================================================================
    [
      /^You (?:sure|and .+?|\S+) are noisy\.$/i,
      (m, tr) => {
        const steedM = m[0].match(/^You and (.+?) are noisy\.$/i);
        return steedM
          ? `당신과 ${tr.withJosa(trNoun(steedM[1], tr, "mon"), "은/는")} 꽤 요란합니다.`
          : "발소리가 꽤 요란합니다.";
      },
    ],
    [
      /^You feel that monsters.* have difficulty pinpointing your location\.$/i,
      (m) =>
        /no longer/i.test(m[0])
          ? "이제 몬스터들이 당신의 위치를 파악하기 쉬워진 것 같습니다."
          : "몬스터들이 당신의 위치를 쉽게 파악하지 못할 것 같습니다.",
    ],
    [
      /^You feel yourself speed up.*\.$/i,
      (m) =>
        /a bit more/i.test(m[0])
          ? "몸이 조금 더 빨라지는 것이 느껴집니다."
          : "몸이 빨라지는 것이 느껴집니다.",
    ],
    [
      /^You feel yourself slow down.*\.$/i,
      (m) =>
        /a bit/i.test(m[0])
          ? "몸이 조금 느려지는 것이 느껴집니다."
          : "몸이 느려지는 것이 느껴집니다.",
    ],
    [
      /^You speed up.*\.$/i,
      (m) =>
        /a bit more/i.test(m[0])
          ? "속도가 조금 더 빨라졌습니다."
          : "속도가 빨라졌습니다.",
    ],
    [
      /^Suddenly you can(?:not see| see through|\S*) yourself\.$/i,
      (m) =>
        /see through/i.test(m[0])
          ? "갑자기 자신의 몸이 투명하게 비쳐 보입니다."
          : "갑자기 자신의 모습이 보이지 않게 되었습니다.",
    ],
    [
      /^Suddenly you can (no longer see through yourself|see yourself|.+?)\.$/i,
      (m) =>
        /no longer see through/i.test(m[1])
          ? "갑자기 자신의 몸이 더 이상 투명하게 비치지 않습니다."
          : "갑자기 자신의 모습이 다시 보입니다.",
    ],
    [
      /^You can (no longer see through yourself|see through yourself|no longer see yourself|see yourself|\S+)([.!])?$/i,
      (m) => {
        if (/no longer see through/i.test(m[1])) return "더 이상 자신의 몸이 투명하게 비치지 않습니다!";
        if (/see through/i.test(m[1])) return "자신의 몸이 투명하게 비쳐 보입니다.";
        if (/no longer see/i.test(m[1])) return "더 이상 자신의 모습이 보이지 않습니다.";
        return "자신의 모습이 보입니다.";
      },
    ],
    [
      /^(.+?)(?:\s+fits?)? very tightly\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 몸에 아주 꽉 맞습니다.`,
    ],
    [
      /^You (?:now wield|are wielding|wield|\S+) (.+?) in your bare (.+?)\.$/i,
      (m, tr) => {
        const rawPart = trNoun(m[2], tr, "body");
        const barePart = rawPart.startsWith("맨") ? rawPart : `맨${rawPart}`;
        return `${tr.withJosa(barePart, "으로/로")} ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 들었습니다.`;
      },
    ],
    [
      /^(.+?) \S+ to shine (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 환하게 빛나기 시작합니다!`,
    ],
    [
      /^(.+?)(?:\s+begins?)? to shine (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 환하게 빛나기 시작합니다!`,
    ],
    [
      /^(.+?)(?:\s+stops?)? shining\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 빛나기를 멈췄습니다.`,
    ],
    [
      /^You are suddenly very (.+?)!$/i,
      (m) => {
        const low = m[1].toLowerCase();
        if (low === "hot") return "갑자기 몹시 더워집니다!";
        if (low === "cold") return "갑자기 몹시 추워집니다!";
        if (low === "warm") return "갑자기 아주 따뜻해집니다!";
        if (low === "cool") return "갑자기 아주 서늘해집니다!";
        const st = STATE_ADJ_KO[low];
        if (st?.endsWith("다")) return `갑자기 몹시 ${st}!`;
        return "갑자기 묘한 기분이 듭니다!";
      },
    ],
    [
      /^You suddenly inhale an unhealthy amount of (.+?)!$/i,
      (m, tr) => `갑자기 해로울 정도로 많은 ${tr.withJosa(trNoun(m[1], tr, "terr"), "을/를")} 들이마셨습니다!`,
    ],
    [
      /^Your (.+?) is no longer constricted!$/i,
      (m, tr) => `이제 ${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 더 이상 조이지 않습니다!`,
    ],
    [
      /^Your body seems to unfade.*\.$/i,
      (m) =>
        /completely/i.test(m[0])
          ? "몸이 완전히 다시 뚜렷해지는 것 같습니다."
          : "몸의 윤곽이 다시 또렷해지는 것 같습니다.",
    ],
    [
      /^You can't take that off(.*)\.$/i,
      (m) =>
        /embedded/i.test(m[1])
          ? "피부에 박혀 있어 벗을 수 없습니다."
          : "벗을 수 없습니다.",
    ],
    [
      /^The (.+?) merged with your skin!$/i,
      (m, tr) => `${tr.withJosa(trNoun(stripTrailingVerb(m[1], /\s+(?:is|are)$/i), tr, "item"), "이/가")} 피부와 하나로 융합되었습니다!`,
    ],
    [
      /^You can't\. (?:It is|They are|\S+) cursed\.$/i,
      () => "할 수 없습니다. 저주에 걸려 있습니다.",
    ],
    [
      /^You can't wear (.+?) because you're wearing (.+?) there already\.$/i,
      (m, tr) => `이미 그 부위에 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 착용 중이라 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 입을 수 없습니다.`,
    ],
    [
      /^You are already wearing (.+?)[.!a-z]?$/i,
      (m, tr) => `이미 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 착용하고 있습니다.`,
    ],
    [
      /^The (.+?) will not fit on your body\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 몸에 맞지 않습니다.`,
    ],
    [
      /^You cannot do that while holding your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 들고 있는 동안에는 그렇게 할 수 없습니다.`,
    ],
    [
      /^The (.+?) won't fit over your horns?\S*\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 뿔 때문에 머리에 맞지 않습니다.`,
    ],
    [
      /^You cannot wear a shield while wielding a two-handed (.+?)\.$/i,
      (m, tr) => `양손 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 들고서는 방패를 착용할 수 없습니다.`,
    ],
    [
      /^You have too many hooves to wear (.+?)\.$/i,
      (m, tr) => `발굽이 너무 많아 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 신을 수 없습니다.`,
    ],
    [
      /^Your (.+?) is trapped!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 덫에 걸려 있습니다!`,
    ],
    [
      /^Your (.+?) are stuck in the (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} ${trNoun(m[2], tr, "terr")}에 빠져 꼼짝 못 합니다!`,
    ],
    [
      /^Your (.+?) is attached to the buried ball!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 땅에 묻힌 철구에 묶여 있습니다!`,
    ],
    [
      /^You cannot wear gloves over your (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 위에는 장갑을 낄 수 없습니다.`,
    ],
    [
      /^Your (.+?) are too slippery to pull on (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 너무 미끄러워 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 낄 수 없습니다.`,
    ],
    [
      /^You can't wear that over your (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 위에는 입을 수 없습니다.`,
    ],
    [
      /^You cannot wear armor over a (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 위에는 갑옷을 입을 수 없습니다.`,
    ],
    [
      /^There are no more (.+?) to fill\.$/i,
      () => "더 이상 반지를 끼울 손가락이 남아 있지 않습니다.",
    ],
    [
      /^Your (.+?) are too slippery to remove, so you cannot put on the ring\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 너무 미끄러워 벗지 못해 반지를 낄 수 없습니다.`,
    ],
    [
      /^You cannot remove your (.+?) to put on the ring\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 벗을 수 없어 반지를 낄 수 없습니다.`,
    ],
    [
      /^You cannot free your weapon (.+?) to put on the ring\.$/i,
      (m, tr) => `무기를 쥔 ${tr.withJosa(trNoun(m[1], tr, "body"), "을/를")} 비울 수 없어 반지를 낄 수 없습니다.`,
    ],
    [
      /^You have no head to wear (.+?) on\.$/i,
      (m, tr) => `머리가 없어 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 쓸 수 없습니다.`,
    ],
    [
      /^Your (.+?) is already covered by a towel\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "은/는")} 이미 수건으로 덮여 있습니다.`,
    ],
    [
      /^Your (.+?) are full, and you're already wearing an amulet and (.+?)\.$/i,
      (m, tr) => `손가락이 모두 차 있고, 이미 아뮬렛과 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 착용하고 있습니다.`,
    ],
    [
      /^Your (.+?) off your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(stripTrailingVerb(m[1], /\s+slips?$/i), tr, "item"), "이/가")} ${trNoun(m[2], tr, "body")}에서 미끄러져 빠졌습니다.`,
    ],
    [
      /^You cannot (.+?) to remove the ring\.$/i,
      () => "반지를 뺄 수 없는 상태입니다.",
    ],
    [
      /^You are unable to take off your (.+?) while wielding that (.+?)\.$/i,
      (m, tr) => `그 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 들고 있는 동안에는 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 벗을 수 없습니다.`,
    ],
    [
      /^(?:Your|The|\S+) (.+?) are too slippery to take off\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 너무 미끄러워 벗을 수 없습니다.`,
    ],
    [
      /^The bear trap prevents you from pulling your (.+?) out\.$/i,
      (m, tr) => `곰 덫 때문에 ${tr.withJosa(trNoun(m[1], tr, "body"), "을/를")} 빼낼 수 없습니다.`,
    ],
    [
      /^You cannot (.+?) to take off (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 벗을 수 없는 상태입니다.`,
    ],
    [
      /^You .*no longer (wielding two weapons at once|have a second weapon readied|\S+)\.$/i,
      (m) =>
        /two weapons/i.test(m[1])
          ? "더 이상 무기 두 개를 동시에 들고 있지 않습니다."
          : "더 이상 보조 무기를 준비하고 있지 않습니다.",
    ],
    [
      /^You finish (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 작업을 마쳤습니다.`,
    ],
    [
      /^You continue (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 작업을 계속합니다.`,
    ],
    [
      /^(.+?)(?:\s+glows?)? (red|orange|yellow|green|blue|violet|purple|white|black|silver|gold|golden|amber|crimson|cyan|gray|grey|brown|pink|bright|dark) for a moment\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 잠시 ${translateColorKo(m[2])} 빛을 냅니다.`,
    ],
    [
      /^(?!.+\bspins?\s+\S*clockwise\b)(.+?)\s+vibrates? for a moment\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 잠시 진동합니다.`,
    ],

    // =========================================================================
    // 6. invent.c — Inventory commands, selection, floor/container feel, money
    // =========================================================================
    [
      /^You decipher the label on (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")}에 적힌 표식을 해독했습니다.`,
    ],
    [
      /^You mime .+ something.*\.$/i,
      () => "무언가를 다루는 시늉만 했습니다.",
    ],
    [
      /^You don't have anything\S*(?: else)? to (.+?)\.$/i,
      (m) => `${trVerb(m[1])} 물건이 없습니다.`,
    ],
    [
      /^You don't have anything .*to (.+?)\.$/i,
      (m) => `더 이상 ${trVerb(m[1])} 물건이 없습니다.`,
    ],
    [
      /^You cannot (\S+) gold\.$/i,
      (m) => `금화는 ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^You don't have that many! You have only (\d+)\.$/i,
      (m) => `그렇게 많이 가지고 있지 않습니다! ${m[1]}개뿐입니다.`,
    ],
    [
      /^You only have (\d+).*\.$/i,
      (m) => `${m[1]}개밖에 가지고 있지 않습니다.`,
    ],
    [
      /^Use the '([^']+)' command to (\S+) (.+?)\.$/i,
      (m) => `${trVerb(m[2])} 때는 '${m[1]}' 명령을 사용하세요.`,
    ],
    [
      /^You have nothing to (.+?)\.$/i,
      (m) => `${trVerb(m[1])} 물건이 없습니다.`,
    ],
    [
      /^You don't have any (.)'s\.$/i,
      (m, tr) => `${trSymWithJosa(m[1], tr, "을/를")} 가지고 있지 않습니다.`,
    ],
    [
      /^You have already identified (.+?) of your possessions\.$/i,
      (m) =>
        /rest/i.test(m[1])
          ? "나머지 소지품은 이미 모두 식별했습니다."
          : "모든 소지품을 이미 식별했습니다.",
    ],
    [
      /^Persistent inventory display is not supported by '([^']+)'\.$/i,
      (m) => `'${m[1]}' 화면에서는 상시 소지품창 표시를 지원하지 않습니다.`,
    ],
    [
      /^You aren't carrying any unpaid items but there \S+ (\d+) (.+?)\.$/i,
      (m) => `미결제 소지품은 없지만 바닥에 미결제 물건이 ${m[1]}개 있습니다.`,
    ],
    [
      /^No used-up objects(.*)\.$/i,
      (m) =>
        /bill/i.test(m[1])
          ? "계산서에 다 써 버린 물건은 없습니다."
          : "다 써 버린 물건이 없습니다.",
    ],
    [
      /^You have no .*objects.*\.$/i,
      () => "해당하는 물건이 없습니다.",
    ],
    [
      /^You .+ to \S+ what is lying in (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "item")} 안에 무엇이 들어 있는지 살펴봅니다.`,
    ],
    [
      /^You \S+ no objects here\.$/i,
      () => "이곳에는 아무 물건도 보이지 않습니다.",
    ],
    [
      /^There is (.+?) object here\.$/i,
      (m) =>
        /another/i.test(m[1])
          ? "이곳에 또 다른 물건이 하나 있습니다."
          : "이곳에 물건이 하나 있습니다.",
    ],
    [
      /^There are (.+?) objects here\.$/i,
      (m) => {
        const key = m[1].trim().toLowerCase();
        if (key === "no") return "이곳에는 물건이 없습니다.";
        if (key === "no more") return "이곳에는 더 이상 물건이 없습니다.";
        const q = QUANT_WORD_KO[key];
        return q ? `이곳에 ${q} 있습니다.` : "이곳에 여러 물건이 있습니다.";
      },
    ],
    [
      /^There (?:is|are|\S+) (.+?) under the (.+?) here\.$/i,
      (m, tr) => `이곳 ${trNoun(m[2], tr, "terr")} 아래에 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 있습니다.`,
    ],
    [
      /^There is (.+?) here\.$/i,
      (m, tr) => `이곳에 ${tr.withJosa(trNoun(m[1], tr, "terr"), "이/가")} 있습니다.`,
    ],
    [
      /^You try to feel what is (.+?)\.$/i,
      () => "무엇이 있는지 손으로 더듬어 봅니다.",
    ],
    [
      /^You (?:see|feel|\S+) here (.+?)\.$/i,
      (m, tr) => `이곳에서 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 확인했습니다.`,
    ],
    [
      /^You touched (.+?) with your bare (.+?)\.$/i,
      (m, tr) => {
        const rawPart = trNoun(m[2], tr, "body");
        const barePart = rawPart.startsWith("맨") ? rawPart : `맨${rawPart}`;
        return `${tr.withJosa(barePart, "으로/로")} ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 만졌습니다.`;
      },
    ],
    [
      /^Touching (.+?) is a fatal mistake(?:\.\.\.|\.)?$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 맨손으로 만진 것은 치명적인 실수였습니다...`,
    ],
    [
      /^You are carrying a total of (\d+) (.+?)\.$/i,
      (m) => `총 ${m[1]} 조크미드를 가지고 있습니다.`,
    ],
    [
      /^You are not wearing armor but have (.+?) embedded in your skin\.$/i,
      (m, tr) => `갑옷은 입고 있지 않지만 피부에 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 박혀 있습니다.`,
    ],
    [
      /^You aren't carrying anything (.+?)\.$/i,
      () => "해당하는 물건을 가지고 있지 않습니다.",
    ],
    [
      /^(.+?) at least 1\.$/i,
      () => "분리할 수량은 최소 1 이상이어야 합니다.",
    ],
    [
      /^(.+?) less than (\d+)\.$/i,
      (m) => `분리할 수량은 ${m[2]}보다 작아야 합니다.`,
    ],
    [
      /^Only gold coins may be moved into the '(.)' slot\.$/i,
      (m) => `'${m[1]}' 칸에는 금화만 옮길 수 있습니다.`,
    ],
    [
      /^(.+?) could not be enabled\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 활성화할 수 없습니다.`,
    ],
    [
      /^(.+?) needs a terminal that is at least (\d+)x(\d+), yours is (\d+)x(\d+)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "은/는")} 최소 ${m[2]}×${m[3]} 크기의 터미널이 필요하지만, 현재 크기는 ${m[4]}×${m[5]}입니다.`,
    ],

    // =========================================================================
    // 7. pickup.c — Picking up, encumbrance, looting, containers, bags
    // =========================================================================
    [
      /^There are no (.)'s (.+?)\.$/i,
      (m, tr) => `그곳에는 ${trSymWithJosa(m[1], tr, "이/가")} 없습니다.`,
    ],
    [
      /^You have no (.)'s\.$/i,
      (m, tr) => `${trSymWithJosa(m[1], tr, "을/를")} 가지고 있지 않습니다.`,
    ],
    [
      /^At your (.+?), the corpse suddenly moves\.\.\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "body")}에 시체가 갑자기 꿈틀거립니다...`,
    ],
    [
      /^You can't pick (.+?) up\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "은/는")} 집어 들 수 없습니다.`,
    ],
    [
      /^You can only (\S+) (\S+) of the (.+?) (\S+)\.$/i,
      (m, tr) => {
        const amt = /one/i.test(m[2]) ? "하나" : "일부";
        return `${trNoun(m[3], tr, "item")} 중 ${amt}만 ${trVerb(m[1])} 수 있습니다.`;
      },
    ],
    [
      /^There \S+ (.+?)(?:\s+here)?, but .+\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 있지만 들고 갈 수 없습니다.`,
    ],
    [
      /^You cannot get your (.+?) around this (.+?)\.$/i,
      (m, tr) => `이 ${tr.withJosa(trNoun(m[2], tr, "item"), "은/는")} ${tr.withJosa(trNoun(m[1], tr, "body"), "으로/로")} 감싸 들 수 없습니다.`,
    ],
    [
      /^You are carrying too much stuff to pick up (?:another|more|\S+) (.+?)\.$/i,
      (m, tr) => `짐이 너무 많아 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 더 주울 수 없습니다.`,
    ],
    [
      /^Your knapsack cannot accommodate any more items(.*)\.$/i,
      (m) =>
        /except gold/i.test(m[1])
          ? "배낭에 금화를 제외한 물건을 더 이상 넣을 수 없습니다."
          : "배낭에 더 이상 물건을 넣을 수 없습니다.",
    ],
    [
      /^The scrolls?\S* \S+ to dust as you \S+ (?:it|them|\S+) up\.$/i,
      () => "두루마리를 집어 들자마자 먼지로 바스라져 버렸습니다.",
    ],
    [
      /^You \S+ under your heavy load\. Movement is very hard\.$/i,
      () => "무거운 짐에 비틀거립니다. 이동하기가 매우 힘듭니다.",
    ],
    [
      /^You \S+ under your load\. Movement is still very hard\.$/i,
      () => "짐의 무게에 비틀거립니다. 이동하기가 여전히 매우 힘듭니다.",
    ],
    [
      /^You (?:can barely|can't even|\S+) move a handspan with this load!$/i,
      (m) =>
        /can't even/i.test(m[1])
          ? "이 짐을 지고서는 한 뼘도 움직일 수 없습니다!"
          : "이 짐을 지고서는 겨우 한 뼘 정도만 움직일 수 있습니다!",
    ],
    [
      /^You cannot (\S+) things that are deep in the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[2], tr, "terr")} 깊은 곳에 있는 물건은 ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^Without limbs, you cannot (\S+) anything\.$/i,
      (m) => `팔다리가 없어 아무것도 ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^Without a free (.+?), you cannot loot anything\.$/i,
      (m, tr) => `비어 있는 ${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 없어 아무것도 뒤질 수 없습니다.`,
    ],
    [
      /^(?:It is|Hmmm, it turns out to be|.+?) locked\.$/i,
      () => "잠겨 있습니다.",
    ],
    [
      /^You carefully open (.+?)\.\.\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 조심스럽게 열어 봅니다...`,
    ],
    [
      /^You .+ to loot on the (.+?)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 위에서는 뒤질 물건을 찾지 못했습니다.`,
    ],
    [
      /^You can't loot anything .*there with (.+?) in the way\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 가로막고 있어 그곳을 뒤질 수 없습니다.`,
    ],
    [
      /^You .+here to loot\.$/i,
      () => "이곳에서는 뒤질 만한 것을 찾지 못했습니다.",
    ],
    [
      /^You .+ to loot\.$/i,
      () => "뒤질 만한 것을 찾지 못했습니다.",
    ],
    [
      /^You can't\. The saddle seems to be stuck to (.+?)\.$/i,
      (m, tr) => `벗길 수 없습니다. 안장이 ${trNoun(m[1], tr, "mon")}에게 달라붙은 것 같습니다.`,
    ],
    [
      /^You take (.+?) off of (.+?)\.$/i,
      (m, tr) => `${trNoun(m[2], tr, "mon")}에게서 ${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 벗겨 냈습니다.`,
    ],
    [
      /^The stones?\S* won't leave your person\.$/i,
      () => "그 돌이 몸에서 떨어지지 않습니다.",
    ],
    [
      /^(.+?) cannot be confined in such trappings\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "은/는")} 이런 곳에 가둬 둘 수 없습니다.`,
    ],
    [
      /^(.+?)(?:\s+(?:is|are))? attached to your pet\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 애완동물에게 묶여 있습니다.`,
    ],
    [
      /^You cannot fit (.+?) into (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} ${trNoun(m[2], tr, "item")} 안에 넣을 수 없습니다.`,
    ],
    [
      /^(.+?) (?:has|have|\S+) vanished!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 감쪽같이 사라졌습니다!`,
    ],
    [
      /^You (?:see|notice|\S+) (.+?) disappear!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 사라지는 것이 보입니다!`,
    ],
    [
      /^You think (.+?) brushed your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "body"), "을/를")} 스치고 지나간 것 같습니다.`,
    ],
    [
      /^(.+?) inside the box is still alive!$/i,
      (m, tr) => `상자 속 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 아직 살아 있습니다!`,
    ],
    [
      /^The (.+?) inside the box is dead!$/i,
      (m, tr) => `상자 속 ${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 죽어 있습니다!`,
    ],
    [
      /^You owe (\d+) (.+?) for lost merchandise\.$/i,
      (m) => `분실한 상품 값으로 ${m[1]} 조크미드를 빚졌습니다.`,
    ],
    [
      /^Some (.+?) \S+ onto the (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${trNoun(m[2], tr, "terr")} 위로 쏟아졌습니다.`,
    ],
    [
      /^The (.+?) (?:is|are|\S+) securely sealed\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 단단히 밀봉되어 있습니다.`,
    ],
    [
      /^(.+?)\s+(?:tumbles?|spills?|falls?|drops?|pours?) into (.+?)\.$/i,
      (m, tr) => `물건이 ${trNoun(m[2], tr, "item")} 안으로 쏟아져 들어갔습니다.`,
    ],
    [
      /^(.+?)\s+(?:spills?|tumbles?|falls?) out[.:a-z]?$/i,
      () => "내용물이 밖으로 쏟아져 나왔습니다.",
    ],
    [
      /^.+box is now empty\.$/i,
      () => "이제 상자가 비었습니다.",
    ],

    // =========================================================================
    // 8. steal.c — Theft, chain removal, absorbing items
    // =========================================================================
    [
      /^(.+?) quickly snatches some gold from .+!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 재빠르게 금화를 낚아챘습니다!`,
    ],
    [
      /^(.+?) steals (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 훔쳐 갔습니다!`,
    ],
    [
      /^(?!You\b)(.+?) stole (.+?)\.$/i,
      (m, tr) => {
        const rawSubj = m[1].trim();
        const subjLow = rawSubj.toLowerCase();
        const subj =
          subjLow === "she"
            ? "그녀"
            : subjLow === "he"
              ? "그"
              : subjLow === "it"
                ? "그것"
                : subjLow === "someone"
                  ? "누군가"
                  : subjLow === "something"
                    ? "무언가"
                    : trNoun(rawSubj, tr, "mon");
        return `${tr.withJosa(subj, "이/가")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 훔쳐 갔습니다.`;
      },
    ],
    [
      /^(.+?) charms you\.\s+You gladly (let her take|hand over|continue removing|start removing) your (.+?)\.$/i,
      (m, tr) => {
        const rawSubj = m[1].trim();
        const subj = rawSubj.toLowerCase() === "she" ? "그녀" : trNoun(rawSubj, tr, "mon");
        const actMap: Record<string, string> = {
          "let her take": "가져가도록 내버려 둡니다",
          "hand over": "건네줍니다",
          "continue removing": "계속 벗습니다",
          "start removing": "벗기 시작합니다",
        };
        const actKo = actMap[m[2].toLowerCase()] || "건네줍니다";
        return `${tr.withJosa(subj, "이/가")} 당신을 매혹합니다. 기꺼이 ${tr.withJosa(trNoun(m[3], tr, "item"), "을/를")} ${actKo}.`;
      },
    ],
    [
      /^(.+?) seduces you and (helps you to take|you take|you continue taking|you start taking) off your (.+?)\.$/i,
      (m, tr) => {
        const rawSubj = m[1].trim();
        let subj: string;
        if (rawSubj.toLowerCase() === "she") {
          subj = "그녀";
        } else {
          const bm = rawSubj.match(/^(?:The |A |An )?beautiful\s+(.+)$/i);
          subj = bm ? `아름다운 ${trNoun(bm[1], tr, "mon")}` : trNoun(rawSubj, tr, "mon");
        }
        const actMap: Record<string, string> = {
          "helps you to take": "벗도록 돕습니다",
          "you take": "벗습니다",
          "you continue taking": "계속 벗습니다",
          "you start taking": "벗기 시작합니다",
        };
        const actKo = actMap[m[2].toLowerCase()] || "벗습니다";
        return `${tr.withJosa(subj, "이/가")} 당신을 유혹해 ${tr.withJosa(trNoun(m[3], tr, "item"), "을/를")} ${actKo}.`;
      },
    ],
    [
      /^(.+?) takes off your unseen chain\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 보이지 않던 사슬을 풀어 버렸습니다.`,
    ],
    [
      /^(.+?) tries to rob you, but isn't interested in gold\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 물건을 털려 했지만 금화에는 관심이 없습니다.`,
    ],
    [
      /^(.+?) tries to rob you, but there is nothing to steal!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 물건을 털려 했지만 훔칠 것이 아무것도 없습니다!`,
    ],
    [
      /^(.+?) tries to \S+ (.+?) but gives up\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 빼앗으려다 포기했습니다.`,
    ],
    [
      /^(.+?) pulls (.+?) away from you and absorbs (?:it|them|\S+)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 끌어당겨 흡수했습니다!`,
    ],
    [
      /^(.+?) (?:is|are|\S+) pulled from your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${trNoun(m[2], tr, "body")}에서 강하게 끌려 나갔습니다!`,
    ],
    [
      /^(.+?) absorbs (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 흡수했습니다!`,
    ],
    [
      /^(.+?)(?:'s)? gold (?:vanishes|seems to vanish)\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "mon")}의 금화가 사라졌습니다.`,
    ],

    // =========================================================================
    // 9. wield.c — Wielding, readying, two-weapon, enchanting/sharpening
    // =========================================================================
    [
      /^You cannot (\S+) a two-handed (.+?) while wearing a shield\.$/i,
      (m, tr) => `방패를 착용한 상태에서는 양손 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^(.+?) (?:itself|themselves|\S+) to your (.+?)!$/i,
      (m, tr) => {
        const subj = stripTrailingVerb(m[1], /\s+welds?$/i);
        return `${tr.withJosa(trNoun(subj, tr, "item"), "이/가")} ${trBodyOrHand(m[2], tr)}에 단단히 달라붙어 버렸습니다!`;
      },
    ],
    [
      /^(.+?) \S+ "You be careful with my (.+?)!"$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} "내 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 조심해서 다루세요!"라고 외칩니다.`,
    ],
    [
      /^(.+?) looks apprehensive about your wielding (?:his|her|its|their|\S+) (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 자신의 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 드는 모습을 불안하게 쳐다봅니다.`,
    ],
    [
      /^(?!.+\brattle of battle gear being\b)(.+?) (?:remains?|\S+) readied\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 그대로 준비되어 있습니다.`,
    ],
    [
      /^(.+?) (?:remains?|\S+) wielded\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 그대로 장착되어 있습니다.`,
    ],
    [
      /^(.+?) (?:remains?|\S+) as secondary weapon\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 보조 무기로 유지됩니다.`,
    ],
    [
      /^You cannot (\S+) that!$/i,
      (m) => `${trVerb(m[1])} 수 없습니다!`,
    ],
    [
      /^You can't (\S+) (.+?) while wearing (?:it|them|\S+)\.$/i,
      (m, tr) => `착용 중인 ${tr.withJosa(trNoun(m[2], tr, "item"), "은/는")} ${trVerb(m[1])} 수 없습니다.`,
    ],
    [
      /^You can't hold (.+?) strongly enough\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "을/를")} 충분히 단단히 쥘 수 없습니다.`,
    ],
    [
      /^Your (.+?) (?:is|are|\S+) empty\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 비어 있습니다.`,
    ],
    [
      /^(.+?) (?:isn't a|aren't|\S+) suitable (.+?) weapons?\S*\.$/i,
      (m, tr) => {
        const slot = STATE_ADJ_KO[m[2].toLowerCase()] || "보조";
        return `${tr.withJosa(trNoun(m[1], tr, "item"), "은/는")} ${slot} 무기로 적합하지 않습니다.`;
      },
    ],
    [
      /^(.+?)(?:\s+resists?)? being held second to another weapon!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 다른 무기의 보조 무기로 쓰이길 거부합니다!`,
    ],
    [
      /^Your (.+?) spasms and drops (.+?)!$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 경련을 일으키며 ${tr.withJosa(trNoun(m[2], tr, "item"), "을/를")} 떨어뜨렸습니다!`,
    ],
    [
      /^Your (.+?) (?:fuse, and become|is|\S+) much sharper now\.$/i,
      (m, tr) => `이제 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 훨씬 더 날카로워졌습니다.`,
    ],
    [
      /^Your (.+?) (?:fuse, and become|is|\S+) much duller now\.$/i,
      (m, tr) => `이제 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 훨씬 더 무뎌졌습니다.`,
    ],
    [
      /^(.+?) (\S+) for a while and then \S+\.$/i,
      (m, tr) => {
        const item = stripTrailingVerb(m[1], /\s+(?:violently\s+)?glows?$/i);
        const col = translateColorKo(m[2].trim());
        const colText = col !== m[2].trim() ? `${col} 빛으로 ` : "";
        return `${tr.withJosa(trNoun(item, tr, "item"), "이/가")} 잠시 ${colText}격렬히 빛나더니 증발해 버렸습니다.`;
      },
    ],
    [
      /^(?!.+looks puzzled\b)(?!.+on the altar glow)(.+?) (\S+) for a (moment|while|\S+)\.$/i,
      (m, tr) => {
        const item = stripTrailingVerb(m[1], /\s+(?:violently\s+)?glows?$/i);
        const col = translateColorKo(m[2].trim());
        const colText = col !== m[2].trim() ? `${col} 빛으로 ` : "";
        const dur = /while/i.test(m[3]) ? "한동안" : "잠시";
        return `${tr.withJosa(trNoun(item, tr, "item"), "이/가")} ${dur} ${colText}빛납니다.`;
      },
    ],
    [
      /^Your right (.+?) (?:it|flin|\S+)ches!$/i,
      (m, tr) =>
        /flinches/i.test(m[0])
          ? `오른${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 움찔합니다!`
          : `오른${tr.withJosa(trNoun(m[1], tr, "body"), "이/가")} 근질거립니다!`,
    ],
    [
      /^(.+?)(?:\s+suddenly vibrates?)? unexpectedly\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 느닷없이 진동합니다.`,
    ],
    [
      /^You are already (empty-handed|bare-handed|covered by a towel|wearing a blindfold|wearing lenses|\S+)\.$/i,
      (m, tr) => {
        const st = STATE_ADJ_KO[m[1].toLowerCase()];
        return st ? `이미 ${st}.` : `이미 ${trNoun(m[1], tr, "item")} 상태입니다.`;
      },
    ],
    [
      /^You are now (empty-handed|bare-handed|\S+)\.$/i,
      (m, tr) => {
        const st = STATE_ADJ_KO[m[1].toLowerCase()];
        return st ? `이제 ${st}.` : `이제 ${trNoun(m[1], tr, "item")} 상태입니다.`;
      },
    ],
    [
      /^You are (empty-handed|bare-handed|cursed)\.$/i,
      (m) => {
        if (m[1].toLowerCase() === "cursed") return "저주에 걸린 상태입니다.";
        const st = STATE_ADJ_KO[m[1].toLowerCase()] || "빈손입니다";
        return `${st}${st.endsWith("다") ? "." : "입니다."}`;
      },
    ],

    // =========================================================================
    // 10. mkobj.c & objnam.c — Shop fines, weight, coalescing, terrain creation
    // =========================================================================
    [
      /^"You \S+ .+, you pay for (?:it|them|\S+)!"$/i,
      () => `"손을 댔으니 값을 치르셔야 합니다!"`,
    ],
    [
      /^(.+?) (?:becomes|seems|\S+)(?: slightly)? lighter\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 가벼워진 것 같습니다.`,
    ],
    [
      /^(.+?) fades away\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 희미해지며 사라졌습니다.`,
    ],
    [
      /^(.+?) (?:spills?|\S+) out\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 쏟아져 나왔습니다.`,
    ],
    [
      /^(.+?) (?:drops?|falls?|tumbles?|rolls?|crashes?|clatters?|slips?|sinks?|dagger) to the (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${tr.withJosa(trNoun(m[2], tr, "terr"), "으로/로")} 떨어졌습니다.`,
    ],
    [
      /^The (.*?) coalesce(.*)\.$/i,
      (m, tr) => {
        const loc = /pack/i.test(m[2]) ? "배낭 속에서 " : "";
        return `${loc}${tr.withJosa(trNoun(m[1].replace(/^adjacent\s+/i, ""), tr, "item"), "이/가")} 하나로 뭉쳤습니다.`;
      },
    ],
    [
      /^Creation of (.+?) failed\.$/i,
      (m, tr) => `${trNoun(m[1], tr, "terr")} 생성에 실패했습니다.`,
    ],
    [
      /^A (magic )?fountain\.$/i,
      (m) => (m[1] ? "마법 분수입니다." : "분수입니다."),
    ],
    [
      /^A (.+?)fountain\.$/i,
      () => "분수입니다.",
    ],
    [
      /^A (.+?) of molten lava\.$/i,
      (m) =>
        /wall/i.test(m[1])
          ? "녹은 용암 벽입니다."
          : "녹은 용암 웅덩이입니다.",
    ],
    [
      /^(.+?) altar\.$/i,
      (m) => {
        const align = stripLeadingArticle(m[1]).toLowerCase();
        if (align === "unaligned") return "어느 신에도 속하지 않은 제단입니다.";
        const ko = STATE_ADJ_KO[align];
        return ko ? `${ko}의 제단입니다.` : "제단입니다.";
      },
    ],
    [
      /^A (disturbed )?grave\.$/i,
      (m) => (m[1] ? "파헤쳐진 무덤입니다." : "무덤입니다."),
    ],
    [
      /^A (.+?)grave\.$/i,
      () => "무덤입니다.",
    ],
    [
      /^(.+?) requires door or wall location\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "terr"), "은/는")} 문이나 벽 위치에만 배치할 수 있습니다.`,
    ],
    [
      /^(.+?) (?:in front of|under|\S+) the drawbridge\.$/i,
      (m, tr) => {
        const pos = /in front of/i.test(m[0]) ? "앞" : "아래";
        return `도개교 ${pos}의 ${trNoun(m[1], tr, "terr")}입니다.`;
      },
    ],
    [
      /^For a moment, you feel (.+?) in your (.+?), but it disappears!$/i,
      (m, tr) => `잠시 ${trNoun(m[2], tr, "body")}에 ${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 잡힌 듯했으나 곧 사라져 버렸습니다!`,
    ],

    // Specific safe runtime patterns for the remaining generic C-formatters (crackles/flickers, shines brighter, killed/destroyed)
    [
      /^(.+?) crackles(?: and flickers)?\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 타닥거리며 깜빡입니다.`,
    ],
    [
      /^(.+?) flickers\.$/i,
      (m, tr) => `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 깜빡입니다.`,
    ],
    [
      /^(.+?) shines? (?:much )?(brighter|less brightly)\.$/i,
      (m, tr) => {
        const dir = /brighter/i.test(m[2]) ? "더 밝게" : "더 어둡게";
        return `${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} ${dir} 빛납니다.`;
      },
    ],
    [
      /^(.+?) is (destroyed|killed|cursed)!$/i,
      (m, tr) => {
        const low = m[2].toLowerCase();
        if (low === "cursed") return `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} 저주에 걸렸습니다!`;
        const st = STATE_ADJ_KO[low] || "파괴되었습니다";
        const suffix = st.endsWith("다") ? "!" : "입니다!";
        return `${tr.withJosa(trNoun(m[1], tr, "mon"), "이/가")} ${st}${suffix}`;
      },
    ],
    [
      /^(.+?) catch(?:es)? light!$/i,
      "{1:item}에 불이 붙었습니다!",
    ],
    [
      /^(.+?) feels? warm\.$/i,
      "{1:item:이/가} 따뜻하게 느껴집니다.",
    ],
    [
      /^Including (.+?)(, unfortunately)?\.$/i,
      (m, tr) => `${m[2] ? "안타깝게도 " : ""}${tr.withJosa(trNoun(m[1], tr, "item"), "이/가")} 포함되어 있습니다.`,
    ],
    [
      /^(?:It's|They're) (.+?)(, unfortunately)?\.$/i,
      (m, tr) => `${m[2] ? "안타깝게도 " : ""}${trNoun(m[1], tr, "item")}입니다.`,
    ],
    [
      /^(.+?) disarms (.+?)\.$/i,
      "{1:mon:이/가} {2:item:을/를} 무장 해제했습니다.",
    ],
    [
      /^(.+?) removes (.+?)\.$/i,
      "{1:mon:이/가} {2:item:을/를} 벗겨 갔습니다.",
    ],
  ],
};
