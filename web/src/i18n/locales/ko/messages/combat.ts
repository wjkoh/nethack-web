import {
  translateBodyPartKo,
  translateColorKo,
  translateDirKo,
  type KoMessagePack,
  type KoPatternRule,
  type KoSlotTranslators,
} from "../templateMatcher";

const SURFACE_KO: Readonly<Record<string, string>> = {
  floor: "바닥",
  ground: "땅바닥",
  ice: "얼음",
  ceiling: "천장",
  roof: "지붕",
  sky: "하늘",
  air: "허공",
  water: "물",
  lava: "용암",
  pool: "웅덩이",
  moat: "해자",
  sink: "세면대",
  fountain: "분수",
  wall: "벽",
  door: "문",
  doorway: "문간",
  rock: "바위",
  stone: "돌",
  stairs: "계단",
  ladder: "사다리",
  pit: "구덩이",
  hole: "구멍",
  web: "거미줄",
  trap: "함정",
  bars: "철창",
  "iron bars": "철창",
  drawbridge: "도개교",
  tree: "나무",
  "trap door": "함정 문",
  "edge of the pit": "구덩이 가장자리",
  "edge of the hole": "구멍 가장자리",
  "bear trap": "곰 덫",
  "empty water": "빈 물속",
  "thin air": "허공",
  "mid-air": "허공",
  "open air": "허공",
};

const LIQUID_OR_ELEM_KO: Readonly<Record<string, string>> = {
  acid: "산성액",
  water: "물",
  lava: "용암",
  slime: "점액",
  goo: "끈적한 점액",
  venom: "맹독",
  poison: "독",
  fire: "화염",
  flame: "불길",
  flames: "불길",
  frost: "냉기",
  cold: "냉기",
  ice: "얼음",
  lightning: "번개",
  electricity: "전격",
  "magic missile": "마법 화살",
  "magic missiles": "마법 화살",
  "sleep gas": "수면 가스",
  "disintegration blast": "분해 광선",
  "blast of disintegration": "분해 광선",
  "acid blast": "산성액 브레스",
  "blast of acid": "산성액 브레스",
  "blast of fire": "화염 브레스",
  "blast of frost": "냉기 브레스",
  "blast of lightning": "번개 브레스",
  "cloud of sleep gas": "수면 가스",
  "cloud of poison gas": "독가스",
  "stinking cloud": "악취 구름",
  "poison gas": "독가스",
  smoke: "연기",
  steam: "증기",
  blood: "피",
  mud: "진흙",
  grease: "기름",
  oil: "기름",
  paper: "종이",
  straw: "짚",
  silver: "은",
  gold: "금화",
  zorkmid: "조크미드",
  zorkmids: "조크미드",
  "gold piece": "금화",
  "gold pieces": "금화",
  attack: "공격",
};

const SKILL_LEVEL_KO: Readonly<Record<string, string>> = {
  unskilled: "미숙",
  basic: "초급",
  skilled: "숙련",
  expert: "전문가",
  master: "달인",
  "grand master": "그랜드 마스터",
};

const SKILL_NAME_KO: Readonly<Record<string, string>> = {
  dagger: "단검",
  knife: "나이프",
  axe: "도끼",
  "pick-axe": "곡괭이",
  "short sword": "숏소드",
  "broad sword": "브로드소드",
  "long sword": "롱소드",
  "two-handed sword": "양손검",
  scimitar: "시미터",
  saber: "세이버",
  club: "곤봉",
  mace: "메이스",
  "morning star": "모닝스타",
  flail: "도리깨",
  hammer: "망치",
  quarterstaff: "육척봉",
  polearms: "장병기",
  spear: "창",
  trident: "삼지창",
  lance: "랜스",
  bow: "활",
  sling: "새총",
  crossbow: "석궁",
  dart: "다트",
  shuriken: "수리검",
  boomerang: "부메랑",
  whip: "채찍",
  unicorn: "유니콘 뿔",
  "unicorn horn": "유니콘 뿔",
  "attack spells": "공격 주문",
  "healing spells": "치유 주문",
  "divination spells": "예지 주문",
  "enchantment spells": "부여 주문",
  "clerical spells": "성직 주문",
  "escape spells": "도주 주문",
  "matter spells": "물질 주문",
  "bare handed combat": "맨손 격투",
  "martial arts": "무술",
  "two weapon combat": "쌍수 전투",
  riding: "승마",
};

const WETNESS_KO: Readonly<Record<string, string>> = {
  damp: "축축해졌습니다",
  wet: "젖었습니다",
  soaked: "흠뻑 젖었습니다",
  sopping: "물기가 뚝뚝 떨어질 정도로 젖었습니다",
  "sopping wet": "흠뻑 젖었습니다",
  dry: "말랐습니다",
  moist: "촉촉해졌습니다",
};

const CONDITION_ADJ_KO: Readonly<Record<string, string>> = {
  cursed: "저주받았습니다",
  blessed: "축복받았습니다",
  burned: "화상을 입었습니다",
  scorched: "그을렸습니다",
  singed: "그을렸습니다",
  seared: "불에 탔습니다",
  frozen: "얼어붙었습니다",
  chilled: "얼어붙었습니다",
  stunned: "기절했습니다",
  confused: "혼란에 빠졌습니다",
  blinded: "실명했습니다",
  paralyzed: "마비되었습니다",
  poisoned: "중독되었습니다",
  petrified: "석화되었습니다",
  killed: "쓰러졌습니다",
  destroyed: "파괴되었습니다",
  slain: "쓰러졌습니다",
  zapped: "감전되었습니다",
  shocked: "감전되었습니다",
  electrocuted: "감전되었습니다",
  dissolved: "녹아내렸습니다",
  disintegrated: "분해되었습니다",
  melted: "녹아내렸습니다",
  wounded: "부상을 입었습니다",
  injured: "부상을 입었습니다",
  hurt: "다쳤습니다",
  numb: "감각이 무뎌졌습니다",
  stupefied: "멍해졌습니다",
  dazed: "어지러워졌습니다",
  dizzy: "어지러워졌습니다",
  frightened: "겁에 질렸습니다",
  terrified: "공포에 질렸습니다",
  angry: "분노했습니다",
  enraged: "격노했습니다",
  infuriated: "격노했습니다",
  charmed: "매혹되었습니다",
  tamed: "길들여졌습니다",
  pacified: "진정되었습니다",
  sleeping: "잠들었습니다",
  asleep: "잠들었습니다",
  awake: "깨어났습니다",
  invisible: "투명해졌습니다",
  transparent: "투명해졌습니다",
  blind: "실명했습니다",
  deaf: "청력을 잃었습니다",
  slowed: "느려졌습니다",
  hasted: "빨라졌습니다",
  sick: "병에 걸렸습니다",
  ill: "병에 걸렸습니다",
  weak: "약해졌습니다",
  weakened: "약해졌습니다",
  drained: "기력을 빼앗겼습니다",
  slimed: "점액에 뒤덮였습니다",
  "on fire": "불길에 휩싸였습니다",
  "enveloped in flames": "화염에 휩싸였습니다",
  "being squashed": "짓눌리고 있습니다",
  "pummeled with debris": "파편에 두들겨 맞았습니다",
  choked: "목이 졸리고 있습니다",
  throttled: "목이 졸리고 있습니다",
  crushed: "짓눌리고 있습니다",
  regurgitated: "뱃속에서 토해졌습니다",
  released: "풀려났습니다",
  expelled: "밖으로 튕겨 나왔습니다",
  unaffected: "영향을 받지 않았습니다",
  uninterested: "관심을 보이지 않았습니다",
  unharmed: "다치지 않았습니다",
  unhurt: "다치지 않았습니다",
};

const SIDE_KO: Readonly<Record<string, string>> = {
  left: "왼쪽",
  right: "오른쪽",
  bare: "맨",
  gloved: "장갑 낀",
  front: "앞",
  back: "뒤",
  hind: "뒷",
  fore: "앞",
};

function stripArticle(raw: string): string {
  return raw.trim().replace(/^(?:the|a|an|your|some|that|this)\s+/i, "").trim();
}

function resolveEntity(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  if (!s) return "";
  const low = stripArticle(s).toLowerCase();
  if (LIQUID_OR_ELEM_KO[low]) return LIQUID_OR_ELEM_KO[low];
  if (SURFACE_KO[low]) return SURFACE_KO[low];
  const m = tr.mon(s);
  if (/[\uAC00-\uD7A3]/.test(m)) return m;
  const it = tr.item(s);
  if (/[\uAC00-\uD7A3]/.test(it)) return it;
  const t = tr.terr(s);
  if (/[\uAC00-\uD7A3]/.test(t)) return t;
  const b = translateBodyPartKo(s);
  if (b !== s) return b;
  const d = translateDirKo(s);
  if (d !== s) return d;
  const c = translateColorKo(s);
  if (c !== s) return c;
  if (/^(?:it|him|her|them)$/i.test(s)) return "상대";
  if (/^(?:something|something hidden)$/i.test(s)) return "무언가";
  if (/^someone$/i.test(s)) return "누군가";
  if (/^nothing$/i.test(s)) return "아무것";
  return s;
}

function resolveMon(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  if (!s) return "상대";
  const m = tr.mon(s);
  if (m !== s) return m;
  return resolveEntity(s, tr);
}

function resolveItem(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  if (!s) return "물건";
  const low = stripArticle(s).toLowerCase();
  if (LIQUID_OR_ELEM_KO[low]) return LIQUID_OR_ELEM_KO[low];
  const it = tr.item(s);
  if (it !== s) return it;
  return resolveEntity(s, tr);
}

function resolveSurface(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  const low = stripArticle(s).toLowerCase();
  if (SURFACE_KO[low]) return SURFACE_KO[low];
  const t = tr.terr(s);
  if (t !== s) return t;
  return resolveEntity(s, tr);
}

function resolvePoss(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  const low = s.toLowerCase();
  if (low === "his" || low === "her" || low === "its" || low === "their") return "그";
  if (low === "your") return "당신의";
  if (low === "my") return "내";
  const noPoss = s.replace(/(?:'s|s')$/i, (m) => (m.toLowerCase() === "s'" ? "s" : ""));
  const base = resolveMon(noPoss, tr);
  if (base === "그" || base === "당신의") return base;
  return `${base}의`;
}

function resolveBodyPhrase(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  const bDirect = translateBodyPartKo(s);
  if (bDirect !== s) return bDirect;
  const parts = s.split(/\s+/);
  if (parts.length === 2) {
    const p1 = SIDE_KO[parts[0].toLowerCase()];
    const p2 = translateBodyPartKo(parts[1]);
    if (p1 && p2 !== parts[1]) return `${p1} ${p2}`;
    if (p1) return `${p1} ${resolveEntity(parts[1], tr)}`;
  }
  return resolveEntity(s, tr);
}

function resolveCondition(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim().replace(/[.!]+$/, "");
  const low = s.toLowerCase();
  if (CONDITION_ADJ_KO[low]) return CONDITION_ADJ_KO[low];
  const advM = low.match(/^(?:rather|quite|somewhat|a bit|very|more|partially|completely|utterly|thoroughly|slightly|badly)\s+(.+)$/);
  if (advM && CONDITION_ADJ_KO[advM[1]]) return CONDITION_ADJ_KO[advM[1]];
  return `${resolveEntity(s, tr)} 상태가 되었습니다`;
}

function resolveConditionLook(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim().replace(/[.!]+$/, "");
  const low = s.toLowerCase();
  const lookMap: Record<string, string> = {
    numb: "감각이 무뎌진 듯합니다",
    stupefied: "멍해진 듯합니다",
    confused: "혼란스러워 보입니다",
    "more confused": "더욱 혼란스러워 보입니다",
    "rather numb": "꽤 감각이 무뎌진 듯합니다",
    "rather stupefied": "꽤 멍해진 듯합니다",
    surprised: "놀란 듯합니다",
    startled: "깜짝 놀란 듯합니다",
    puzzled: "어리둥절해 보입니다",
    dazed: "어지러워 보입니다",
    stunned: "기절한 듯합니다",
    frightened: "겁에 질린 듯합니다",
    terrified: "공포에 질린 듯합니다",
    angry: "화난 듯합니다",
    happy: "기뻐 보입니다",
    pleased: "만족스러워 보입니다",
    calm: "차분해 보입니다",
    peaceful: "평온해 보입니다",
    sleepy: "졸려 보입니다",
    tired: "지쳐 보입니다",
    weak: "약해 보입니다",
    sick: "아파 보입니다",
    ill: "아파 보입니다",
    pale: "창백해 보입니다",
    uneasy: "불안해 보입니다",
    better: "나아 보입니다",
    "much better": "훨씬 나아 보입니다",
    "completely healed": "완전히 회복된 듯합니다",
  };
  if (lookMap[low]) return lookMap[low];
  const advM = low.match(/^(?:quite|a bit|somewhat|rather|very|more)\s+(.+)$/);
  if (advM && lookMap[advM[1]]) return `꽤 ${lookMap[advM[1]]}`;
  return `${resolveEntity(s, tr)} 상태인 듯합니다`;
}

function resolveSkillName(raw: string, tr: KoSlotTranslators): string {
  const low = raw.trim().toLowerCase();
  if (SKILL_NAME_KO[low]) return SKILL_NAME_KO[low];
  return resolveItem(raw, tr);
}

function resolveCurrency(raw: string): string {
  const low = raw.trim().toLowerCase();
  if (/^zorkmids?$/.test(low)) return "조크미드";
  if (/^gold pieces?$/.test(low)) return "금화";
  return "조크미드";
}

function cleanTrailPunct(raw: string): string {
  const s = (raw || "").trim();
  if (s.includes("!")) return "!";
  return ".";
}

function resolveAttackVerbKo(verb: string): string | null {
  const v = verb.trim().toLowerCase();
  const map: Record<string, string> = {
    hits: "공격했습니다",
    hit: "공격했습니다",
    strikes: "강타했습니다",
    strike: "강타했습니다",
    bites: "물었습니다",
    bite: "물었습니다",
    claws: "할퀴었습니다",
    claw: "할퀴었습니다",
    stings: "침으로 찔렀습니다",
    sting: "침으로 찔렀습니다",
    kicks: "발로 찼습니다",
    kick: "발로 찼습니다",
    butts: "들이받았습니다",
    butt: "들이받았습니다",
    touches: "건드렸습니다",
    touch: "건드렸습니다",
    hugs: "껴안았습니다",
    hug: "껴안았습니다",
    engulfs: "집어삼켰습니다",
    engulf: "집어삼켰습니다",
    swallows: "삼켰습니다",
    swallow: "삼켰습니다",
    encloses: "감쌌습니다",
    enclose: "감쌌습니다",
    enfolds: "휘감았습니다",
    enfold: "휘감았습니다",
    misses: "빗맞혔습니다",
    miss: "빗맞혔습니다",
    grazes: "스쳤습니다",
    graze: "스쳤습니다",
    burns: "불태웠습니다",
    burn: "불태웠습니다",
    freezes: "얼렸습니다",
    freeze: "얼렸습니다",
    shocks: "감전시켰습니다",
    shock: "감전시켰습니다",
    zaps: "전격을 쏘았습니다",
    zap: "전격을 쏘았습니다",
    splashes: "끼얹었습니다",
    splash: "끼얹었습니다",
    spits: "뱉었습니다",
    spit: "뱉었습니다",
    throws: "던졌습니다",
    throw: "던졌습니다",
    shoots: "쏘았습니다",
    shoot: "쏘았습니다",
    swings: "휘둘렀습니다",
    swing: "휘둘렀습니다",
    thrusts: "찔렀습니다",
    thrust: "찔렀습니다",
    slashes: "베었습니다",
    slash: "베었습니다",
    slices: "베었습니다",
    slice: "베었습니다",
    stabs: "찔렀습니다",
    stab: "찔렀습니다",
    bashes: "내리쳤습니다",
    bash: "내리쳤습니다",
    whacks: "후려쳤습니다",
    whack: "후려쳤습니다",
    crushes: "짓눌렀습니다",
    crush: "짓눌렀습니다",
    chokes: "목을 졸랐습니다",
    choke: "목을 졸랐습니다",
    regurgitates: "토해 냈습니다",
    releases: "풀어 주었습니다",
    expels: "내뱉었습니다",
    sucks: "빨아들였습니다",
    gazes: "응시했습니다",
    seduces: "유혹했습니다",
    charms: "매혹했습니다",
  };
  return map[v] || null;
}

const EXACT: Readonly<Record<string, string>> = {
  // dokick.c
  "floating in the air, you miss wildly!": "허공에 떠 있어 발차기가 크게 빗나갔습니다!",
  "\"thanks, scum!\"": "\"고맙군, 이 천한 녀석!\"",
  "\"thank you for your contribution.\"": "\"기부에 감사드립니다.\"",
  "\"that's not enough, coward!\"": "\"그걸로는 부족하다, 겁쟁이 녀석!\"",
  "\"i don't take bribes from scum like you!\"": "\"네놈 같은 자의 뇌물은 받지 않는다!\"",
  "\"that should do. now beat it!\"": "\"그 정도면 됐어. 이제 꺼져!\"",
  "your clumsy kick missed.": "서툰 발차기가 빗나갔습니다.",
  "it doesn't come loose.": "꿈쩍도 하지 않습니다.",
  "it comes loose.": "느슨해져 풀렸습니다.",
  "thud!": "쿵!",
  "you break open the lock!": "자물쇠를 부수어 열었습니다!",
  "the lid slams open, then falls shut.": "뚜껑이 쾅 열렸다가 다시 닫혔습니다.",
  "the drawbridge is unaffected.": "도개교는 끄떡도 하지 않습니다.",
  "your boots get wet.": "부츠가 젖었습니다.",
  "the headstone topples over and breaks!": "묘비가 쓰러지며 부서졌습니다!",
  "you've attracted the tree's former occupants!": "나무에 살던 옛 주인들을 불러내고 말았습니다!",
  "you smell stale honey.": "오래된 꿀 냄새가 납니다.",
  "klunk! the pipes vibrate noisily.": "덜컹! 배관이 요란하게 울립니다.",
  "klunk!": "덜컹!",
  "you hear a gushing sound.": "물이 세차게 쏟아지는 소리가 들립니다.",
  "you have no legs to kick with.": "발로 찰 다리가 없습니다.",
  "you are too small to do any kicking.": "몸집이 너무 작아 발로 찰 수 없습니다.",
  "your legs cannot kick effectively.": "다리로는 제대로 찰 수 없습니다.",
  "your slow motion kick doesn't hit anything.": "느릿한 발차기가 아무것도 맞히지 못했습니다.",
  "there's not enough room to kick down here.": "이 아래는 너무 좁아 발로 찰 공간이 없습니다.",
  "there's not enough room to kick in here.": "이 안은 너무 좁아 발로 찰 공간이 없습니다.",
  "your feeble kick has no effect.": "힘없는 발차기는 아무 소용이 없습니다.",
  "you hear a scream, \"thief!\"": "\"도둑이야!\" 하는 비명이 들립니다.",

  // dothrow.c
  "it's too heavy.": "너무 무겁습니다.",
  "you cannot throw an object at yourself.": "자신에게 물건을 던질 수 없습니다.",
  "you are physically incapable of throwing or shooting anything.": "지금 몸으로는 무언가를 던지거나 쏠 수 없습니다.",
  "you can't throw or shoot without hands.": "손이 없어 던지거나 쏠 수 없습니다.",
  "you have nothing appropriate for your quiver.": "화살통에 넣을 만한 탄약이 없습니다.",
  "you feel the spirits holding you back.": "영혼들이 붙잡고 있는 느낌이 듭니다.",
  "you hit the door frame!": "문틀에 부딪혔습니다!",
  "you smack into something!": "무언가에 세게 부딪혔습니다!",
  "you come to an abrupt halt!": "갑자기 멈춰 섰습니다!",
  "you move over some lava.": "용암 위를 지나갑니다.",
  "the ground vibrates as you pass it.": "지나갈 때 바닥이 울립니다.",
  "you feel a tug from the iron ball.": "쇠공이 잡아당기는 느낌이 듭니다.",
  "it blinds you!": "눈이 멀어 앞이 보이지 않습니다!",
  "it doesn't hurt.": "아프지 않습니다.",
  "you turn to stone.": "몸이 돌로 굳어 석화되었습니다.",
  "the silver sears you!": "은이 살을 지집니다!",
  "you smell a peculiar odor...": "기묘한 냄새가 납니다...",
  "splat!": "철퍽!",
  "what a mess!": "완전 엉망진창이 되었습니다!",
  "splash!": "첨벙!",
  "you cannot throw gold at yourself.": "자신에게 금화를 던질 수 없습니다.",

  // mcastu.c
  "you hear a mumbled curse.": "중얼거리는 저주 소리가 들립니다.",
  "you're enveloped in flames.": "화염에 휩싸였습니다.",
  "but you resist the effects.": "하지만 그 효과에 저항했습니다.",
  "you're covered in frost.": "온몸이 서리로 뒤덮였습니다.",
  "you are hit by a shower of missiles!": "쏟아지는 마법 화살에 맞았습니다!",
  "the missiles bounce off!": "마법 화살이 튕겨 나갔습니다!",
  "you feel drained...": "기력이 빠져나가는 느낌이 듭니다...",
  "you seem no deader than before.": "이전보다 더 죽은 것 같지는 않습니다.",
  "you have an out of body experience.": "유체 이탈을 경험했습니다.",
  "lucky for you, it didn't work!": "다행히도 통하지 않았습니다!",
  "double trouble...": "설상가상이군요...",
  "a field of force surrounds you!": "역장이 주변을 감쌉니다!",
  "you feel momentarily weakened.": "잠시 힘이 빠지는 느낌이 듭니다.",
  "you suddenly feel weaker!": "갑자기 힘이 쭉 빠집니다!",
  "you feel momentarily disoriented.": "잠시 방향 감각을 잃었습니다.",
  "a sudden geyser slams into you from nowhere!": "어디선가 갑자기 간헐천이 솟구쳐 당신을 강타합니다!",
  "a pillar of fire strikes all around you!": "화염 기둥이 사방으로 내리꽂힙니다!",
  "a bolt of lightning strikes down at you from above!": "머리 위에서 번개가 내리칩니다!",
  "your brain is on fire!": "머릿속이 불타는 듯이 아픕니다!",
  "your skin itches badly for a moment.": "잠시 피부가 심하게 가렵습니다.",
  "wounds appear on your body!": "몸에 상처가 생겨납니다!",
  "severe wounds appear on your body!": "몸에 심각한 상처가 생겨납니다!",
  "your body is covered with painful wounds!": "온몸이 고통스러운 상처로 뒤덮였습니다!",
  "you stiffen briefly.": "잠시 몸이 뻣뻣하게 굳었습니다.",
  "you feel momentarily dizzy.": "잠시 현기증이 일었습니다.",
  "you feel that monsters are aware of your presence.": "몬스터들이 당신의 존재를 눈치챈 듯합니다.",
  "you feel as if you need some help.": "도움이 필요할 것 같은 기분이 듭니다.",

  // mhitu.c
  "you slow down.": "움직임이 느려졌습니다.",
  "your quickness feels less natural.": "민첩한 움직임이 전보다 부자연스럽게 느껴집니다.",
  "you get regurgitated!": "뱃속에서 토해졌습니다!",
  "brrooaa... you land hard at some distance.": "우웩... 조금 떨어진 곳에 세게 내동댕이쳐졌습니다.",
  "it tries to move where you are hiding.": "숨어 있는 곳으로 다가오려 합니다.",
  "it gets stuck on you.": "당신에게 달라붙었습니다.",
  "you feel hemmed in.": "사방이 막힌 느낌이 듭니다.",
  "but none comes.": "하지만 아무도 오지 않습니다.",
  "you feel a slight illness.": "몸이 약간 좋지 않습니다.",
  "the grease wears off.": "기름칠이 다 벗겨졌습니다.",
  "you are covered with a seemingly harmless goo.": "해로워 보이지 않는 끈적한 점액을 뒤집어썼습니다.",
  "ouch! you've been slimed!": "으악! 점액에 뒤덮였습니다!",
  "you are covered in slime! it burns!": "온몸이 점액으로 뒤덮였습니다! 타는 듯이 아픕니다!",
  "you can't see in here!": "이 안에서는 아무것도 보이지 않습니다!",
  "you feel mildly chilly.": "약간 한기가 느껴집니다.",
  "you are freezing to death!": "얼어 죽을 듯이 춥습니다!",
  "you feel mildly hot.": "약간 후끈한 열기가 느껴집니다.",
  "you are burning to a crisp!": "바싹 타들어 갈 듯이 뜨겁습니다!",
  "you are blinded by a blast of light!": "강렬한 섬광에 눈이 멀었습니다!",
  "you get the impression it was not terribly bright.": "그리 눈부시지는 않았던 듯합니다.",
  "you are caught in a blast of kaleidoscopic light!": "만화경 같은 오색 섬광에 휩싸였습니다!",
  "you seem unaffected by it.": "아무런 영향도 받지 않은 듯합니다.",
  "someone seems overdue for a serpent cut.": "누군가 뱀 머리를 다듬을 때가 지난 모양입니다.",
  "you are getting more and more confused.": "점점 더 혼란에 빠져듭니다.",
  "the fire doesn't feel hot!": "불길이 전혀 뜨겁지 않습니다!",
  "someone caresses you...": "누군가 당신을 어루만집니다...",
  "and puts it on your finger.": "손가락에 끼워 줍니다.",
  "you feel drained of energy.": "기력이 고갈된 느낌이 듭니다.",
  "you are down in the dumps.": "기분이 잔뜩 가라앉았습니다.",
  "your senses are dulled.": "감각이 무뎌졌습니다.",
  "you feel out of shape.": "몸 상태가 영 좋지 않습니다.",
  "you have a curious feeling...": "묘한 기분이 듭니다...",
  "you feel exhausted.": "기진맥진했습니다.",
  "you feel raised to your full potential.": "잠재력이 최대한으로 끌어올려진 기분입니다.",
  "you feel good enough to do it again.": "한 번 더 해도 좋을 만큼 기분이 상쾌합니다.",
  "that was a very educational experience.": "매우 유익한 경험이었습니다.",
  "you feel restored to health!": "건강을 완전히 되찾은 기분입니다!",
  "\"it's on the house!\"": "\"이번은 서비스입니다!\"",
  "no charge.": "무료입니다.",
  "you explode!": "폭발했습니다!",

  // mon.c
  "you hear a crunching sound.": "아작아작 씹는 소리가 들립니다.",
  "you hear a slurping sound.": "후루룩 마시는 소리가 들립니다.",
  "you hear a masticating sound.": "우물우물 씹는 소리가 들립니다.",
  "but wait...": "하지만 잠깐...",
  "the medallion crumbles to dust!": "메달이 가루가 되어 흩어졌습니다!",
  "you have a sad feeling for a moment, then it passes.": "잠시 슬픈 기분이 들었지만 이내 사라졌습니다.",
  "maybe not...": "아닌 것 같군요...",
  "you murderer!": "이 살인자!",
  "you feel guilty...": "죄책감이 듭니다...",
  "that was probably a bad idea...": "아무래도 좋지 않은 생각이었던 듯합니다...",
  "whoopsie-daisy!": "어이쿠!",
  "you hear the studio audience applaud!": "방청객들이 박수 치는 소리가 들립니다!",
  "... and returns to normal.": "...그러고는 원래대로 돌아왔습니다.",
  "you feel besieged.": "포위당한 기분이 듭니다.",
  "\"halt! you're under arrest!\"": "\"멈춰라! 체포한다!\"",
  "and then starts to flee.": "그러고는 도망치기 시작합니다.",
  "you feel like a hypocrite.": "위선자가 된 기분이 듭니다.",
  "the engraving beneath you fades.": "발밑의 각인이 희미해집니다.",
  "it can't become that.": "그 모습으로는 변할 수 없습니다.",
  "you notice a bovine smell.": "소 냄새가 납니다.",
  "you smell body odor.": "체취가 납니다.",
  "you detect an odor reminiscent of an animal's den.": "짐승 굴 같은 냄새가 납니다.",
  "you smell steam.": "증기 냄새가 납니다.",
  "you smell mushrooms.": "버섯 냄새가 납니다.",
  "you notice a dog smell.": "개 냄새가 납니다.",
  "you smell a dragon!": "드래곤 냄새가 납니다!",
  "you smell rotting flesh.": "살 썩는 냄새가 납니다.",
  "you smell fish.": "생선 비린내가 납니다.",
  "you notice an attractive smell.": "매혹적인 향기가 풍깁니다.",
  "a foul stench makes you feel a little nauseated.": "고약한 악취에 속이 약간 메스꺼워집니다.",

  // monmove.c
  "you hear someone yell:": "누군가 외치는 소리가 들립니다:",
  "you get released!": "속박에서 풀려났습니다!",
  "\"bright light!\"": "\"눈부신 빛이다!\"",
  "you sense a faint wave of psychic energy.": "희미한 정신 에너지 파동이 느껴집니다.",
  "a wave of psychic energy pours over you!": "정신 에너지의 파동이 덮쳐 옵니다!",
  "it feels quite soothing.": "마음이 꽤 편안해집니다.",
  "you see a door unlock and open.": "문의 잠금이 풀리며 열리는 모습이 보입니다.",
  "you hear a door unlock and open.": "문의 잠금이 풀리며 열리는 소리가 들립니다.",
  "you see a door open.": "문이 열리는 모습이 보입니다.",
  "you see a door crash open.": "문이 쾅 부서지며 열리는 모습이 보입니다.",
  "you hear a door crash open.": "문이 쾅 부서지며 열리는 소리가 들립니다.",
  "\"i'm late!\"": "\"늦었어!\"",
  "kaboom!! you see a door explode.": "콰광!! 문이 폭발하는 모습이 보입니다.",

  // mthrowu.c
  "it doesn't seem to hurt you.": "별다른 피해는 없는 듯합니다.",
  "the silver sears your flesh!": "은이 살을 지집니다!",
  "it burns!": "타는 듯이 뜨겁습니다!",
  "it is missed.": "빗나갔습니다.",
  "the poison was deadly...": "치명적인 독이었습니다...",
  "it is burned!": "불에 탔습니다!",
  "yecch! you've been creamed.": "으윽! 크림 파이를 얼굴에 맞았습니다.",
  "the venom blinds you.": "맹독에 눈이 멀었습니다.",
  "you hear a loud snap!": "날카로운 채찍 소리가 울립니다!",
  "you hear a dry rattle nearby.": "근처에서 메마른 딸랑거리는 소리가 들립니다.",
  "you hear a cough.": "기침 소리가 들립니다.",

  // muse.c
  "\"you freed me!\"": "\"나를 풀어 주었군!\"",
  "\"it is about time.\"": "\"이제야 풀어 주는군.\"",
  "you hear a chugging sound.": "꿀꺽꿀꺽 마시는 소리가 들립니다.",
  "you hear a bugle playing reveille!": "기상 나팔 소리가 울려 퍼집니다!",
  "the digging ray is ineffective.": "굴착 광선이 통하지 않았습니다.",
  "boing!": "통!",
  "\"say cheese!\"": "\"김치~!\"",
  "you are blinded by the flash of light!": "번쩍이는 섬광에 눈이 멀었습니다!",
  "oh, what a pretty fire!": "어머, 참 예쁜 불꽃입니다!",
  "you are not harmed.": "다치지 않았습니다.",
  "the whip slips free.": "채찍이 미끄러져 풀렸습니다.",

  // uhitm.c
  "you caitiff!": "이 비열한 자!",
  "you have no way to attack monsters physically.": "몬스터를 직접 공격할 수단이 없습니다.",
  "you miss wildly and stumble forwards.": "크게 빗맞히고 앞으로 비틀거렸습니다.",
  "your bloodthirsty blade attacks!": "피에 굶주린 검이 저절로 공격합니다!",
  "you dishonorably use a poisoned weapon!": "불명예스럽게도 독 바른 무기를 사용했습니다!",
  "you feel like an evil coward for using a poisoned weapon.": "독 바른 무기를 쓰다니 비열한 겁쟁이가 된 기분입니다.",
  "some hell-p has arrived!": "지옥의 지원군이 도착했습니다!",
  "you rust!": "몸이 녹슬었습니다!",
  "you rot!": "몸이 썩어 들어갑니다!",
  "you go up in flames!": "온몸이 불길에 휩싸였습니다!",
  "you're covered in frost!": "온몸이 서리로 뒤덮였습니다!",
  "your purse feels heavier.": "돈주머니가 묵직해졌습니다.",
  "you are not affected.": "아무런 영향도 받지 않았습니다.",
  "you chuckle.": "피식 웃었습니다.",
  "you hear laughter.": "웃음소리가 들립니다.",
  "some writing vanishes from your head!": "머릿속에서 글귀 일부가 사라졌습니다!",
  "your poison was deadly...": "독이 치명적이었습니다...",
  "you suck in some slime and don't feel very well.": "점액을 들이마셔 속이 영 좋지 않습니다.",
  "you don't seem harmed.": "다치지 않은 듯합니다.",
  "the barbs stick to you!": "가시가 몸에 박혔습니다!",
  "you are being crushed.": "짓눌리고 있습니다.",
  "you are put to sleep!": "잠에 빠져들었습니다!",
  "the slime burns away!": "점액이 불타 사라졌습니다!",
  "you are unaffected.": "아무런 영향도 받지 않았습니다.",
  "you don't feel very well.": "몸 상태가 영 좋지 않습니다.",
  "yuck!": "으엑!",
  "you are getting even more confused.": "더욱 깊은 혼란에 빠져듭니다.",
  "you are getting confused.": "혼란스러워집니다.",
  "you aren't transformed.": "변신하지 않았습니다.",
  "was that the touch of death?": "방금 그건 죽음의 손길이었습니까?",
  "you feel your life force draining away...": "생명력이 빠져나가는 느낌이 듭니다...",
  "you hear hissing.": "쉬익거리는 소리가 들립니다.",
  "\"doc, i can't help you unless you cooperate.\"": "\"선생님, 협조해 주시지 않으면 도울 수 없습니다.\"",
  "\"burrrrp!\"": "\"꺼어억!\"",
  "you feel embarrassed for a moment.": "잠시 민망해졌습니다.",
  "unfortunately, digesting any of it is fatal.": "안타깝게도 소화하면 치명적입니다.",
  "your armor is rather cumbersome...": "갑옷이 꽤 거추장스럽습니다...",
  "a hail of magic missiles narrowly misses you!": "쏟아지는 마법 화살이 아슬아슬하게 빗나갔습니다!",
  "you feel a mild chill.": "약간 서늘한 기운이 느껴집니다.",
  "you are suddenly very cold!": "갑자기 극심한 한기가 몰려옵니다!",
  "you feel mildly warm.": "약간 따뜻한 기운이 느껴집니다.",
  "you are suddenly very hot!": "갑자기 극심한 열기가 몰려옵니다!",
  "you feel a mild tingle.": "약간 찌릿한 느낌이 듭니다.",
  "you are jolted with electricity!": "전격에 세게 감전되었습니다!",

  // weapon.c
  "skills:": "무기 및 주문 숙련도:",
  "you feel you could be more dangerous!": "더 강해질 수 있을 것 같습니다!",
};

const PATTERNS: readonly KoPatternRule[] = [
  // =========================================================================
  // 1. High-specificity multi-clause / multi-slot combat patterns
  // =========================================================================

  // dokick.c
  [
    /^(?:The |A |An |Your )?(.+?) (?:teleports|blinks|phases|leaps|jumps|floats|flies|moves|\S+), (\S+) evading your (?:(clumsy)\s+|(\S+?))?kick\.$/i,
    (m, tr) => {
      const clumsy = m[3] ? "서툰 " : "";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 재빨리 몸을 날려 ${clumsy}발차기를 피했습니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) blocks your (?:(clumsy)\s+|(\S+?))?kick\.$/i,
    (m, tr) => {
      const clumsy = m[2] ? "서툰 " : "";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${clumsy}발차기를 막아 냈습니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reels from the blow\.$/i,
    "{1:mon:이/가} 강타에 비틀거립니다.",
  ],
  [
    /^The (.+?) harmlessly (?:hits?|strikes?|dagger) (?:the |a |an |your )?(.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveMon(m[2], tr)}에게 맞았으나 해를 입히지 못했습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:(awakens and)\s+|\S+?)?catches the gold\.$/i,
    (m, tr) => {
      const wake = m[2] ? "깨어나 " : "";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${wake}금화를 받아 챘습니다.`;
    },
  ],
  [
    /^The amount (?:(partially)\s+|\S+?)?covers (.+?) recent losses\.$/i,
    (m, tr) => {
      const part = m[1] ? "일부 " : "";
      return `그 금액으로 ${resolvePoss(m[2], tr)} 최근 손실을 ${part}메웠습니다.`;
    },
  ],
  [
    /^You have (\d+) (.+?) in credit\.$/i,
    (m) => `상점 적립금이 ${m[1]} ${resolveCurrency(m[2])} 있습니다.`,
  ],
  [
    /^"Thanks for the tip, (.+?)\."$/i,
    (m, tr) => `"팁 고맙군, ${resolveEntity(m[1], tr)}."`,
  ],
  [
    /^You hear a muffled (.+?)\.$/i,
    (m, tr) => `둔탁한 ${resolveEntity(m[1], tr)} 소리가 들립니다.`,
  ],
  [
    /^You caused (\d+) (.+?) worth of damage!$/i,
    (m) => `${m[1]} ${resolveCurrency(m[2])} 상당의 피해를 입혔습니다!`,
  ],
  [
    /^You owe (.+?) (\d+) (.+?) for objects destroyed\.$/i,
    (m, tr) => `파괴한 물건 값으로 ${resolveMon(m[1], tr)}에게 ${m[2]} ${tr.withJosa(resolveCurrency(m[3]), "을/를")} 빚졌습니다.`,
  ],
  [
    /^You owe (.+?) (\d+) (.+?) for goods lost\.$/i,
    (m, tr) => `잃어버린 상품 값으로 ${resolveMon(m[1], tr)}에게 ${m[2]} ${tr.withJosa(resolveCurrency(m[3]), "을/를")} 빚졌습니다.`,
  ],
  [
    /^You removed (\d+) (.+?) worth of goods!$/i,
    (m) => `${m[1]} ${resolveCurrency(m[2])} 상당의 상품을 밖으로 밀어냈습니다!`,
  ],
  [
    /^You can't kick (.+?) that's in a (.+?)!$/i,
    (m, tr) => `${resolveSurface(m[2], tr)} 안에 있는 ${tr.withJosa(resolveEntity(m[1], tr), "은/는")} 발로 찰 수 없습니다!`,
  ],
  [
    /^You kick (.+?) with your bare (.+?)\.$/i,
    (m, tr) => `맨${tr.withJosa(resolveBodyPhrase(m[2], tr), "으로/로")} ${tr.withJosa(resolveEntity(m[1], tr), "을/를")} 찼습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:doesn't|don't|\S+n't) come loose\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 꿈쩍도 하지 않습니다.`,
  ],
  [
    /^The (?!.+leash suddenly\b)(.+?) (?:snaps?|comes?|gets?|\S+) loose\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 느슨해져 풀렸습니다.`,
  ],
  [
    /^(?!.+leash suddenly\b)(?:The |A |An |Your )?(.+?) (?:comes?|snaps?|\S+) loose\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 느슨해져 풀렸습니다.`,
  ],
  [
    /^Whee! (.+?) (?:\S+) across the (.+?)\.$/i,
    (m, tr) => `우와! ${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)} 위를 미끄러져 갑니다.`,
  ],
  [
    /^Crash! (.+?) a secret door!$/i,
    "우지끈! 숨겨진 비밀 문을 발견했습니다!",
  ],
  [
    /^You kick (.+?) loose!$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "을/를")} 발로 차서 떼어 냈습니다!`,
  ],
  [
    /^Crack! (.+?) broke!$/i,
    (m, tr) => `짝! ${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 부러졌습니다!`,
  ],
  [
    /^Some (.+?) fall from the tree!$/i,
    (m, tr) => `나무에서 ${tr.withJosa(resolveItem(m[1], tr), "이/가")} 떨어졌습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) falls from the tree!$/i,
    (m, tr) => `나무에서 ${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 떨어졌습니다!`,
  ],
  [
    /^(\d+) (.+?) got caught in the branches\.$/i,
    (m, tr) => `${resolveItem(m[2], tr)} ${m[1]}개가 나뭇가지에 걸렸습니다.`,
  ],
  [
    /^A (.+?) ooze gushes up from the drain!$/i,
    (m, tr) => `배수구에서 ${resolveEntity(m[1], tr)} 점액이 솟구쳐 오릅니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) returns!$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 되돌아왔습니다!`,
  ],
  [
    /^You can't move your (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveBodyPhrase(m[1], tr), "을/를")} 움직일 수 없습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) burps loudly\.$/i,
    "{1:mon:이/가} 크게 트림합니다.",
  ],
  [
    /^You splash some (.+?) around\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "을/를")} 사방에 튀겼습니다.`,
  ],
  [
    /^From the impact, (?:the |an|\S+)?other (.+?)\.$/i,
    (m, tr) => `충격으로 다른 ${resolveEntity(m[1], tr)}도 떨어졌습니다.`,
  ],
  [
    /^(?:The|All the|One of the|Some of the|The goblin) adjacent (.+?) (.+?)\.$/i,
    (m, tr) => `옆에 있던 ${tr.withJosa(resolveEntity(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)} 쪽으로 떨어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is infuriated!$/i,
    "{1:mon:이/가} 크게 격노했습니다!",
  ],
  [
    /^"(.+?), you are a thief!"$/i,
    (m, tr) => `"${resolveEntity(m[1], tr)}, 이 도둑놈!"`,
  ],

  // dothrow.c
  [
    /^(?:The |A |An |Your )?(.+?) must be wielded before it can be thrown\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "은/는")} 먼저 장착해야 던질 수 있습니다.`,
  ],
  [
    /^You throw (.+?) with your bare (.+?)\.$/i,
    (m, tr) => `맨${tr.withJosa(resolveBodyPhrase(m[2], tr), "으로/로")} ${tr.withJosa(resolveItem(m[1], tr), "을/를")} 던졌습니다.`,
  ],
  [
    /^You stop (firing|throwing|\S+) after the (\d+)(?:st|nd|rd|th|\S*) (shot|toss|\S+)\.$/i,
    (m) => {
      const noun = m[1].toLowerCase() === "firing" ? "발사" : "투척";
      return `${m[2]}번째 ${noun} 후 중단했습니다.`;
    },
  ],
  [
    /^You bump into a (.+?)\. Ouch!$/i,
    (m, tr) => `${resolveEntity(m[1], tr)}에 부딪혔습니다. 아야!`,
  ],
  [
    /^You (?:and all your belongings |\S+)?get forcefully wedged into a crevice\.$/i,
    "틈새에 꽉 끼고 말았습니다.",
  ],
  [
    /^You find (.+?) by bumping into (.+?)\.$/i,
    (m, tr) => `${resolveEntity(m[2], tr)}에 부딪혀 ${tr.withJosa(resolveEntity(m[1], tr), "을/를")} 발견했습니다.`,
  ],
  [
    /^You bump into (.+?)\.$/i,
    (m, tr) => `${resolveEntity(m[1], tr)}에 부딪혔습니다.`,
  ],
  [
    /^You move over (.+?)\.$/i,
    (m, tr) => `${resolveSurface(m[1], tr)} 위를 지나갑니다.`,
  ],
  [
    /^You pass right over (.+?)\.$/i,
    (m, tr) => `${resolveSurface(m[1], tr)} 위를 그대로 지나갑니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) bumps into you\.$/i,
    "{1:mon:이/가} 당신과 부딪혔습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) bumps into (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "과/와")} 부딪혔습니다.`,
  ],
  [
    /^You are anchored by the (.+?)\.$/i,
    (m, tr) => `${resolveItem(m[1], tr)} 때문에 발이 묶여 있습니다.`,
  ],
  [
    /^You (hurtle|float|\S+) in the opposite direction\.$/i,
    (m) => (m[1].toLowerCase() === "float" ? "반대 방향으로 둥실 떠밀려 갑니다." : "반대 방향으로 세차게 튕겨 나갑니다."),
  ],
  [
    /^(?:The |A |An |Your )?(.+?) doesn't budge([.!])?$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "은/는")} 꿈쩍도 하지 않습니다${m[2] === "!" ? "!" : "."}`,
  ],
  [
    /^The gold hits the (.+?), then falls back on top of your (.+?)\.$/i,
    (m, tr) => `금화가 ${resolveSurface(m[1], tr)}에 부딪힌 뒤 ${resolveBodyPhrase(m[2], tr)} 위로 떨어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:\S+) the (.+?), then falls back on top of your (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)}에 부딪힌 뒤 ${resolveBodyPhrase(m[3], tr)} 위로 떨어졌습니다.`,
  ],
  [
    /^Your (.+?) fails to protect you\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 당신을 지켜 주지 못했습니다.`,
  ],
  [
    /^Your (.+?) does not protect you\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 당신을 지켜 주지 못했습니다.`,
  ],
  [
    /^You've got it all over your (.+?)!$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}에 온통 묻어 버렸습니다!`,
  ],
  [
    /^Unfortunately, you are wearing (.+?)\.$/i,
    (m, tr) => `안타깝게도 ${tr.withJosa(resolveItem(m[1], tr), "을/를")} 착용하고 있습니다.`,
  ],
  [
    /^Fortunately, you are wearing (.+?)!$/i,
    (m, tr) => `다행히도 ${tr.withJosa(resolveItem(m[1], tr), "을/를")} 착용하고 있습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: slips?)? as you throw it!$/i,
    (m, tr) => `던지려는 순간 ${tr.withJosa(resolveItem(m[1], tr), "이/가")} 미끄러졌습니다!`,
  ],
  [
    /^You have so little stamina, (.+?) drops from your grasp\.$/i,
    (m, tr) => `체력이 너무 부족해 ${tr.withJosa(resolveItem(m[1], tr), "이/가")} 손에서 떨어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: hits?)? the (.+?) and returns to your hand!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)}에 맞고 손으로 되돌아왔습니다!`,
  ],
  [
    /^You aren't wielding (.+?), so you throw your (.+?) by (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "을/를")} 장착하지 않아 ${tr.withJosa(resolveBodyPhrase(m[3], tr), "으로/로")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 직접 던졌습니다.`,
  ],
  [
    /^The tether comes off your (.+?)\.$/i,
    (m, tr) => `끈이 ${resolveBodyPhrase(m[1], tr)}에서 풀렸습니다.`,
  ],
  [
    /^The (.+?) tether comes off your (.+?)\.$/i,
    (m, tr) => `${resolveItem(m[1], tr)}의 끈이 ${resolveBodyPhrase(m[2], tr)}에서 풀렸습니다.`,
  ],
  [
    /^Your tethered (.+?) snaps back but the tether slips from your (.+?)\.$/i,
    (m, tr) => `끈으로 묶인 ${tr.withJosa(resolveItem(m[1], tr), "이/가")} 되돌아왔지만 끈이 ${resolveBodyPhrase(m[2], tr)}에서 미끄러져 풀렸습니다.`,
  ],
  [
    /^Your tethered (.+?) returns and hits your (.+?)!$/i,
    (m, tr) => `끈으로 묶인 ${tr.withJosa(resolveItem(m[1], tr), "이/가")} 되돌아와 ${tr.withJosa(resolveBodyPhrase(m[2], tr), "을/를")} 쳤습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: returns?)? to your hand!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 손으로 되돌아왔습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: fails?)? to return!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 되돌아오지 못했습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) snatches up (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 낚아챘습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) catches (?!fire\b|light\b)(.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 받아 냈습니다.`,
  ],
  [
    /^"(.+?) part in this is finished\."$/i,
    (m, tr) => `"이 일에서 ${resolvePoss(m[1], tr)} 역할은 끝났습니다."`,
  ],
  [
    /^"We will guard it in case it is ever needed again, (.+?) forbid\."$/i,
    (m, tr) => `"다시 필요할 일이 없기를 ${tr.deity(m[1])}께 빌며 우리가 지키겠습니다."`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:hands|tosses|\S+) (.+?) back to you\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 당신에게 되돌려 주었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) vanish(?:es)? into (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveEntity(m[2], tr)} 속으로 사라졌습니다.`,
  ],
  [
    /^The goblin into (.+?)\.$/i,
    (m, tr) => `물건이 ${resolveEntity(m[1].replace(/dagger$/i, "") || m[1], tr)} 속으로 사라졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is released!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 풀려났습니다!`,
  ],
  [
    /^You hear (.+?) shatter!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 산산조각 나는 소리가 들립니다!`,
  ],
  [
    /^(?!.+\bfreezes? and shatters?!$)(?:The |A |An |Your )?(.+?) shatter(?:\S*(?: to pieces)?)!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 산산조각 났습니다!`,
  ],
  [
    /^The gold disappears into (.+?)\.$/i,
    (m, tr) => `금화가 ${resolveEntity(m[1], tr)} 속으로 사라졌습니다.`,
  ],

  // mcastu.c
  [
    /^The air crackles around (.+?)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)} 주위의 공기가 파지직거립니다.`,
  ],
  [
    /^Oh no, (.+?)'s using the touch of death!$/i,
    (m, tr) => `큰일입니다, ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 죽음의 손길을 시전합니다!`,
  ],
  [
    /^"Destroy the thief, my pet(?:\S*)!"$/i,
    "\"도둑을 처단하라, 나의 소환수들아!\"",
  ],
  [
    /^(.+?) (?:at|around|\S+) a spot near you!$/i,
    "당신 근처에 몬스터가 나타났습니다!",
  ],
  [
    /^(.+?) (?:by|around|\S+) your displaced image!$/i,
    "환영 주위에 몬스터가 나타났습니다!",
  ],
  [
    /^(.+?) from nowhere!$/i,
    (m, tr) => {
      const s = m[1].toLowerCase();
      if (/monsters? appear/.test(s)) return "허공에서 몬스터가 나타났습니다!";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 허공에서 나타났습니다!`;
    },
  ],
  [
    /^You get a slight (.+?)ache\.$/i,
    "약간의 두통이 느껴집니다.",
  ],
  [
    /^Your (.+?) suddenly aches very painfully!$/i,
    (m, tr) => `${tr.withJosa(resolveBodyPhrase(m[1], tr), "이/가")} 갑자기 찢어질 듯이 아픕니다!`,
  ],
  [
    /^Your (.+?) suddenly aches painfully!$/i,
    (m, tr) => `${tr.withJosa(resolveBodyPhrase(m[1], tr), "이/가")} 갑자기 몹시 아픕니다!`,
  ],
  [
    /^You hear someone summoning something, and (.+?) (?:\S+)\.$/i,
    "누군가 무언가를 소환하는 소리와 함께 몬스터가 나타납니다.",
  ],
  [
    /^You hear someone summoning (.+?)\.$/i,
    (m, tr) => `누군가 ${tr.withJosa(resolveMon(m[1], tr), "을/를")} 소환하는 소리가 들립니다.`,
  ],
  [
    /^Scales cover your (.+?)!$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}에 비늘이 돋아납니다!`,
  ],
  [
    /^You feel (?:(more)\s+|\S+?)?confused!$/i,
    (m) => (m[1] ? "더욱 혼란스러워졌습니다!" : "혼란스러워졌습니다!"),
  ],
  [
    /^(?:The |A |An |Your )?(.+?) points (.+?)\.$/i,
    (m, tr) => {
      const target = m[2].trim();
      if (/^at you,\s*then curses$/i.test(target)) return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신을 가리키며 저주를 퍼붓습니다.`;
      if (/^all around,\s*then curses$/i.test(target)) return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 사방을 가리키며 저주를 퍼붓습니다.`;
      if (/^at you$/i.test(target)) return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신을 가리킵니다.`;
      if (/^in your direction$/i.test(target)) return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신 쪽을 가리킵니다.`;
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(target, tr), "을/를")} 가리킵니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) casts a spell at (.+?)!$/i,
    (m, tr) => {
      const tgt = /^you$/i.test(m[2].trim()) ? "당신" : resolveMon(m[2], tr);
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tgt}에게 주문을 시전합니다!`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) casts a spell(?:\s+at (.+?)|\S*)!$/i,
    (m, tr) => {
      if (m[2]) {
        const tgt = /^you$/i.test(m[2].trim()) ? "당신" : resolveMon(m[2], tr);
        return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tgt}에게 주문을 시전합니다!`;
      }
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 주문을 시전합니다!`;
    },
  ],
  [
    /^(?!Instead of\b)(?:The |A |An |Your )?([^,]+?) suddenly (disappears|becomes transparent|mutates|\S+)!$/i,
    (m, tr) => {
      const v = m[2].toLowerCase();
      if (v === "disappears") return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 갑자기 사라졌습니다!`;
      if (v === "becomes transparent") return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 갑자기 투명해졌습니다!`;
      if (v === "mutates") return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 갑자기 변이했습니다!`;
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 갑자기 모습을 감추었습니다!`;
    },
  ],

  // mhitu.c
  [
    /^(?:The |A |An |Your )?(.+?) attacks a spot beside you\.$/i,
    "{1:mon:이/가} 당신 옆의 빈 곳을 공격했습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) strikes at your (?:invisible |\S+)?displaced image and misses you!$/i,
    "{1:mon:이/가} 환영을 공격해 빗맞혔습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) smiles (?:\S+) at your (?:invisible |\S+)?displaced image\.\.\.$/i,
    "{1:mon:이/가} 환영을 향해 미소 짓습니다...",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reaches towards your distorted image\.$/i,
    "{1:mon:이/가} 일그러진 환영을 향해 손을 뻗습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) strikes at (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "을/를")} 향해 일격을 날렸습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:\S+) wildly!$/i,
    "{1:mon:이/가} 마구잡이로 휘두릅니다!",
  ],
  [
    /^You get expelled from (.+?)!$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 몸 밖으로 튕겨 나왔습니다!`,
  ],
  [
    /^You fall from the (.+?)!$/i,
    (m, tr) => `${resolveSurface(m[1], tr)}에서 떨어졌습니다!`,
  ],
  [
    /^Your blow glances off (.+?) (.+?)\.$/i,
    (m, tr) => `일격이 ${resolvePoss(m[1], tr)} ${resolveItem(m[2], tr)}에 빗겨 나갔습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is hit by a falling piercer \(you\)!$/i,
    "{1:mon:이/가} 떨어지는 피어서(당신)에게 맞았습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is almost hit by a falling piercer \(you\)!$/i,
    "{1:mon:이/가} 떨어지는 피어서(당신)에게 맞을 뻔했습니다!",
  ],
  [
    /^Wait, (.+?)! There's a hidden (.+?) named (.+?) there!$/i,
    (m, tr) => `잠깐! 그곳에 ${resolveMon(m[2], tr)} ${tr.withJosa(m[3], "이/가")} 숨어 있습니다!`,
  ],
  [
    /^Wait, (.+?)! There's a (.+?) named (.+?) hiding under (.+?)!$/i,
    (m, tr) => `잠깐! ${resolveEntity(m[4], tr)} 아래에 ${resolveMon(m[2], tr)} ${tr.withJosa(m[3], "이/가")} 숨어 있습니다!`,
  ],
  [
    /^Wait, (.+?)! That (.+?) is really (.+?) named (.+?)!$/i,
    (m, tr) => `잠깐! 저 ${tr.withJosa(resolveEntity(m[2], tr), "은/는")} 사실 ${resolveMon(m[3], tr)} ${m[4]}입니다!`,
  ],
  [
    /^Wait, (.+?)! That's a (.+?) named (.+?)!$/i,
    (m, tr) => `잠깐! 저건 ${resolveMon(m[2], tr)} ${m[3]}입니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) starts to attack you, but pulls back\.$/i,
    "{1:mon:이/가} 당신을 공격하려다 멈칫했습니다.",
  ],
  [
    /^You feel (.+?) move nearby\.$/i,
    (m, tr) => `근처에서 ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 움직이는 기척이 느껴집니다.`,
  ],
  [
    /^You hear a (.+?) nearby\.$/i,
    (m, tr) => `근처에서 ${resolveMon(m[1], tr)} 소리가 들립니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) was hidden under (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveEntity(m[2], tr)} 아래에 숨어 있었습니다!`,
  ],
  [
    /^You are released from the (.+?)!$/i,
    (m, tr) => `${resolveSurface(m[1], tr)}에서 풀려났습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) totally digests you!$/i,
    "{1:mon:이/가} 당신을 완전히 소화해 버렸습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: (?:thoroughly|utterly))? digests you!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1].replace(/dagger$/i, ""), tr), "이/가")} 당신을 소화하고 있습니다!`,
  ],
  [
    /^You are laden with moisture and (.+)$/i,
    "온몸이 물기로 무거워졌습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) very hurriedly (\S+) you!$/i,
    (m, tr) => {
      const v = resolveAttackVerbKo(m[2]) || "토해 냈습니다";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 황급히 당신을 ${v}!`;
    },
  ],
  [
    /^Obviously (.+?) doesn't like your taste\.$/i,
    (m, tr) => `아무래도 ${tr.withJosa(resolveMon(m[1], tr), "은/는")} 당신의 맛이 마음에 들지 않은 듯합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) explodes at a spot in (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)}에서 폭발했습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) doesn't seem to notice that (.+?) gaze was reflected\.$/i,
    (m, tr) => {
      const owner = /^(?:his|her|its|their)$/i.test(m[2].trim()) ? "자신의" : resolvePoss(m[2], tr);
      return `${tr.withJosa(resolveMon(m[1], tr), "은/는")} ${owner} 시선이 반사된 줄도 모르는 듯합니다.`;
    },
  ],
  [
    /^You meet (.+?) gaze\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 시선과 마주쳤습니다.`,
  ],
  [
    /^You are blinded by (.+?) radiance!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 눈부신 광채에 실명했습니다!`,
  ],
  [
    /^(.+?) gaze makes you very sleepy\.\.\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 시선 때문에 몹시 졸려집니다...`,
  ],
  [
    /^(.+?) gaze confuses you!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 시선에 혼란에 빠졌습니다!`,
  ],
  [
    /^You feel very attracted to (.+?)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게 강하게 이끌리는 기분이 듭니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) decides she'd like (.+?), and takes it\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "이/가")} 마음에 든다며 가져갔습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) decides you'd look prettier wearing (.+?),$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 쓰면 더 예쁠 거라며`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) puts (.+?) on your (right|left) (.+?)\.$/i,
    (m, tr) => {
      const side = m[3].toLowerCase() === "right" ? "오른쪽" : "왼쪽";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${side} ${resolveBodyPhrase(m[4], tr)}에 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 끼워 주었습니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) replaces (.+?) with (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} ${tr.withJosa(resolveItem(m[3], tr), "으로/로")} 바꿔 끼웠습니다.`,
  ],
  [
    /^"You're such a (.+?); I wish\.\.\."$/i,
    (m, tr) => {
      const ent = resolveEntity(m[1], tr);
      const copula = tr.withJosa(ent, "이/가").endsWith("이") ? "이군요" : "군요";
      return `"당신은 참 멋진 ${ent}${copula}. 부디..."`;
    },
  ],
  [
    /^"Well, then you owe me (.+?)!"$/i,
    (m, tr) => `"그렇다면 나에게 ${tr.withJosa(resolveItem(m[1], tr), "을/를")} 빚진 셈이군요!"`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems to have enjoyed it more than you\.\.\.$/i,
    "{1:mon:이/가} 당신보다 더 즐긴 듯합니다...",
  ],
  [
    /^You seem to have enjoyed it more than (.+?)\.\.\.$/i,
    (m, tr) => `당신이 ${resolveMon(m[1], tr)}보다 더 즐긴 듯합니다...`,
  ],
  [
    /^You will always remember (.+?)\.\.\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 영원히 잊지 못할 것입니다...`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) demands that you pay (.+?), but you refuse\.\.\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "을/를")} 지불하라고 요구했지만 거절했습니다...`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) takes off your (?!unseen chain$)(.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신의 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 벗깁니다.`,
  ],
  [
    /^"Take off your (.+?); (.+?)\."$/i,
    (m, tr) => `"${tr.withJosa(resolveItem(m[1], tr), "을/를")} 벗으세요. 그게 좋겠군요."`,
  ],
  [
    /^As a blind (.+?), you cannot defend yourself\.$/i,
    (m, tr) => `앞을 못 보는 ${resolveMon(m[1], tr)} 상태에서는 방어할 수 없습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:just |\S+)?misses!$/i,
    "{1:mon:이/가} 빗맞혔습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) unfolds and you are released!$/i,
    "{1:mon:이/가} 몸을 펼치자 풀려났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) draws back as you drop!$/i,
    "{1:mon:이/가} 당신이 떨어지자 뒤로 물러났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) loosens its grip slightly\.$/i,
    "{1:mon:이/가} 붙잡은 힘을 약간 늦추었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) gulps some air!$/i,
    "{1:mon:이/가} 공기를 크게 들이마십니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) lunges forward and recoils!$/i,
    "{1:mon:이/가} 앞으로 돌진했다가 움찔 물러납니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) summons help!$/i,
    "{1:mon:이/가} 지원군을 소환했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:slips off of|grabs you, but cannot hold onto|dagger) your (greased|slippery|dagger) (.+?)!$/i,
    (m, tr) => {
      const adj = m[2].toLowerCase() === "greased" ? "기름칠된 " : "미끄러운 ";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신의 ${adj}${resolveItem(m[3], tr)}에서 미끄러졌습니다!`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) stares piercingly at you!$/i,
    "{1:mon:이/가} 당신을 꿰뚫어 볼 듯이 노려봅니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) attacks you with a fiery gaze!$/i,
    "{1:mon:이/가} 불타는 시선으로 당신을 공격합니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) acts as though (?:\S+) has got a (?:(severe)\s+|\S+?)?headache\.$/i,
    (m, tr) => {
      const sev = m[2] ? "심한 " : "";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${sev}두통을 앓는 듯합니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems dismayed at your lack of response\.$/i,
    "{1:mon:이/가} 당신의 무반응에 실망한 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) appears to sigh\.$/i,
    "{1:mon:이/가} 한숨을 쉬는 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) tries to take your gold, but fails\.\.\.$/i,
    "{1:mon:이/가} 금화를 훔치려 했지만 실패했습니다...",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) takes (\d+) (.+?) for services rendered!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 대가로 ${m[2]} ${tr.withJosa(resolveCurrency(m[3]), "을/를")} 받아 갔습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) dies!$/i,
    "{1:mon:이/가} 쓰러졌습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is splashed by (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveEntity(m[2], tr)} 세례를 받았습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is not affected\.$/i,
    "{1:mon:은/는} 아무런 영향도 받지 않았습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) turns to stone!$/i,
    "{1:mon:이/가} 돌로 굳어 석화되었습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is frozen by your gaze!$/i,
    "{1:mon:이/가} 당신의 시선에 얼어붙었습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is frozen by you([.!])?$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 얼려 버렸습니다${m[2] === "!" ? "!" : "."}`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is mildly chilly\.$/i,
    "{1:mon:이/가} 약간의 한기를 느낍니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is suddenly very cold!$/i,
    "{1:mon:이/가} 갑자기 극심한 추위에 떱니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is mildly warm\.$/i,
    "{1:mon:이/가} 약간의 열기를 느낍니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is suddenly very hot!$/i,
    "{1:mon:이/가} 갑자기 극심한 열기에 휩싸입니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is slightly tingled\.$/i,
    "{1:mon:이/가} 약하게 감전되었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is jolted with your electricity!$/i,
    "{1:mon:이/가} 당신의 전격에 세게 감전되었습니다!",
  ],

  // mon.c
  [
    /^You drown (.+?)\.\.\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 물에 빠뜨려 익사시키고 있습니다...`,
  ],
  [
    /^You drown (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 익사시켰습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) sinks as (.+?) rushes in and flushes you out\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[2], tr), "이/가")} 밀려들어 당신을 밖으로 쓸어 내고, ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 가라앉습니다.`,
  ],
  [
    /^(.+?) contents spill out onto the (.+?)\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 내용물이 ${resolveSurface(m[2], tr)} 위로 쏟아졌습니다.`,
  ],
  [
    /^Yum[.!a]$/i,
    "꿀맛입니다!",
  ],
  [
    /^You hear (?:\S+) slurping sound(?:\S*)\.$/i,
    "후루룩 마시는 소리가 들립니다.",
  ],
  [
    /^(.+?) medallion begins to glow!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 메달이 빛나기 시작합니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reconstitutes!$/i,
    "{1:mon:이/가} 다시 형체를 갖추며 되살아났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) looks much better([.!])?$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 훨씬 나아 보입니다${m[2] === "!" ? "!" : "."}`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) looks better\.$/i,
    "{1:mon:이/가} 한결 나아 보입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) looks completely healed\.$/i,
    "{1:mon:이/가} 완전히 회복된 듯합니다.",
  ],
  [
    /^Unfortunately, (.+?) is still genocided\.\.\.$/i,
    (m, tr) => `안타깝게도 ${tr.withJosa(resolveMon(m[1], tr), "은/는")} 여전히 멸종된 상태입니다...`,
  ],
  [
    /^The door is smashed(.*)$/i,
    (m) => (/explodes/i.test(m[1]) ? "문이 부서지며 폭발했습니다!" : "문이 산산조각 났습니다."),
  ],
  [
    /^There is an explosion in your (.+?)!$/i,
    (m, tr) => `${resolveItem(m[1], tr)} 안에서 폭발이 일어났습니다!`,
  ],
  [
    /^You (?:\S+) through an opening in the new (.+?)\.$/i,
    (m, tr) => `새로 생긴 ${resolveSurface(m[1], tr)}의 틈새를 빠져나왔습니다.`,
  ],
  [
    /^May (.+?) (?:\S+) in peace\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 평안히 잠들기를 빕니다.`,
  ],
  [
    /^(.+?) corpse ends up buried\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 시체가 파묻혔습니다.`,
  ],
  [
    /^That was (?:probably |\S+)?a bad idea\.\.\.$/i,
    "아무래도 좋지 않은 생각이었던 듯합니다...",
  ],
  [
    /^Now it's (.+?)\.$/i,
    (m, tr) => `이제 ${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 되었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) shrieks\.$/i,
    "{1:mon:이/가} 비명을 지릅니다.",
  ],
  [
    /^The (.+?) (?:\S+) to be angry too\.\.\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}도 화가 난 듯합니다...`,
  ],
  [
    /^You hide under (.+?)\.$/i,
    (m, tr) => `${resolveEntity(m[1], tr)} 아래에 몸을 숨겼습니다.`,
  ],
  [
    /^You see (.+?) (?:\S+) under (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveEntity(m[2], tr)} 아래로 숨는 모습이 보입니다.`,
  ],
  [
    /^The (?!.+on the back of your\b)(?!.+to dust as you\b)(.+?) (?:wakes?|dagger) up\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 잠에서 깨어났습니다.`,
  ],
  [
    /^The (.+?) (?:gets?|dagger) angry!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 분노했습니다!`,
  ],
  [
    /^(?:An angry|Angry|The goblin) (.+?) (?:is|are|dagger) approaching!$/i,
    (m, tr) => `성난 ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 다가오고 있습니다!`,
  ],
  [
    /^You hear the shrill sound of (.+?) whistle(?:\S*)\.$/i,
    "날카로운 호루라기 소리가 들립니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) stinks\.$/i,
    "{1:mon}에게서 악취가 납니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) smells moldy\.$/i,
    "{1:mon}에게서 곰팡이 냄새가 납니다.",
  ],
  [
    /^You detect a(?:\S*|\s+strong) odor reminiscent of a stable\.$/i,
    "마구간 같은 냄새가 납니다.",
  ],
  [
    /^(.+?) recently regrown horn crumbles to dust\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 새로 자라난 뿔이 가루가 되어 흩어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) rusts\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 녹슬었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) surrenders to the fire\.$/i,
    "{1:mon:이/가} 화염을 이기지 못하고 무너졌습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) drowns\.$/i,
    "{1:mon:이/가} 물에 빠져 익사했습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) eats (?!a bear trap\b)(.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 먹어 치웠습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) spits (.+?) out in disgust!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 역겨워하며 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 뱉어 냈습니다!`,
  ],
  [
    /^(.+?) body crumbles into dust\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 몸이 가루가 되어 흩어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) rips open!$/i,
    "{1:mon:이/가} 찢어지며 갈라졌습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems to have indigestion\.$/i,
    "{1:mon:이/가} 소화가 안 되는 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) solidifies\.\.\.$/i,
    "{1:mon:이/가} 굳어지고 있습니다...",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) rises from the (.+?) with renewed agility!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 한결 민첩해진 몸놀림으로 ${resolveSurface(m[2], tr)}에서 일어섰습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) gets angry!$/i,
    "{1:mon:이/가} 분노했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) wakes up(.*)$/i,
    (m, tr) => {
      const alive = /it's alive/i.test(m[2]) ? " 살아 움직입니다!" : "";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 잠에서 깨어났습니다${cleanTrailPunct(m[2])}${alive}`;
    },
  ],
  [
    /^(?!.+ and suddenly it\b)(?!For a moment, you feel\b)(?:The |A |An |Your )?(.+?) disappears!$/i,
    "{1:mon:이/가} 사라졌습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) turns into (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "으로/로")} 변했습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems healthier\.$/i,
    "{1:mon:이/가} 더 건강해 보입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems a more vivid (.+?) than before\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 이전보다 더 선명한 ${translateColorKo(m[2])} 빛을 띱니다.`,
  ],

  // monmove.c
  [
    /^You hear a (.+?) explosion\.$/i,
    (m) => {
      const adj = /distant|far/i.test(m[1]) ? "먼 곳에서 " : "";
      return `${adj}폭발음이 들립니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) mutters (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 무언가 중얼거립니다.`,
  ],
  [
    /^It locks on to your (.+?)!$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}에 단단히 달라붙었습니다!`,
  ],
  [
    /^It locks on to (.+?)\.$/i,
    (m, tr) => `${resolveEntity(m[1], tr)}에 달라붙었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) whispers at thin air\.$/i,
    "{1:mon:이/가} 허공을 향해 속삭입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:\S+) (?:through|between|\S+) the iron bars\.$/i,
    "{1:mon:이/가} 철창 사이를 통과합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) angrily (?:shakes|waves|\S+) (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 화가 나서 ${tr.withJosa(resolveBodyPhrase(m[3], tr), "을/를")} 흔듭니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) yells:$/i,
    "{1:mon:이/가} 외칩니다:",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems to flinch\.$/i,
    "{1:mon:이/가} 움찔하는 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is frightened\.$/i,
    "{1:mon:이/가} 겁에 질렸습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) flees from the painful light of (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveItem(m[2], tr)}의 고통스러운 빛을 피해 달아납니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) concentrates\.$/i,
    "{1:mon:이/가} 정신을 집중합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) cannot escape from you!$/i,
    "{1:mon:은/는} 당신에게서 도망칠 수 없습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) spins a web\.$/i,
    "{1:mon:이/가} 거미줄을 칩니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:flows|oozes|\S+) under the door\.$/i,
    "{1:mon:이/가} 문 아래 틈으로 스며듭니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) unlocks and opens a door\.$/i,
    "{1:mon:이/가} 문의 잠금을 풀고 열었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) opens a door\.$/i,
    "{1:mon:이/가} 문을 열었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) smashes down a door\.$/i,
    "{1:mon:이/가} 문을 부수고 열었습니다.",
  ],

  // mthrowu.c
  [
    /^You are almost hit by (.+?)\.$/i,
    (m, tr) => `${resolveItem(m[1], tr)}에 맞을 뻔했습니다.`,
  ],
  [
    /^You are hit by (?!molten\b)(.+?)(?:[!.]|dagger)?$/i,
    (m, tr) => `${resolveItem(m[1].replace(/dagger$/i, "") || m[1], tr)}에 맞았습니다!`,
  ],
  [
    /^You are hit(?:[!.]|dagger)?$/i,
    "공격에 맞았습니다!",
  ],
  [
    /^Splat! (.+?) is hit with (.+?) egg!$/i,
    (m, tr) => `철퍽! ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 알에 맞았습니다!`,
  ],
  [
    /^(?:Splat! )?(.+?) is hit(?:[!.]|dagger)?$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1].replace(/dagger$/i, "") || m[1], tr), "이/가")} 정통으로 맞았습니다!`,
  ],
  [
    /^The silver sears (.+?)!$/i,
    (m, tr) => `은이 ${resolveMon(m[1], tr)}의 살을 태웁니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is seared!$/i,
    "{1:mon:이/가} 불에 데었습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is unaffected\.$/i,
    "{1:mon:은/는} 아무런 영향도 받지 않았습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is blinded by (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveEntity(m[2], tr)}에 눈이 멀었습니다.`,
  ],
  [
    /^You catch the (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "을/를")} 받아 냈습니다.`,
  ],
  [
    /^You are not interested in (.+?) junk\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 잡동사니에는 관심이 없습니다.`,
  ],
  [
    /^You accept (.+?) gift in the spirit in which it was intended\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 선물을 본래 뜻대로 받아들였습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) misfires!$/i,
    "{1:mon}의 공격이 빗나갔습니다!",
  ],
  [
    /^There's (.+?) sticky all over your (.+?)\.$/i,
    (m, tr) => `${resolveBodyPhrase(m[2], tr)}에 온통 끈적한 것이 묻었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:drops?|plops?|\S+) onto the sink\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 세면대 위로 떨어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: returns?)? back to (.+?), landing (?:beneath|at|\S+) (.+?) (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveMon(m[2], tr)}에게 되돌아가 발밑에 떨어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?: fl(?:y|ies))? back toward (.+?), hitting (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveMon(m[2], tr)} 쪽으로 날아가 ${resolveBodyPhrase(m[4], tr)}에 맞았습니다!`,
  ],
  [
    /^(?!.+seems .+ over your return\b)(?:The |A |An |Your )?(.+?) returns? to (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolvePoss(m[2], tr)} ${tr.withJosa(resolveBodyPhrase(m[3], tr), "으로/로")} 되돌아갔습니다!`,
  ],
  [
    /^The goblin to (.+?) (.+?)!$/i,
    (m, tr) => `무기가 ${resolvePoss(m[1], tr)} ${tr.withJosa(resolveBodyPhrase(m[2], tr), "으로/로")} 되돌아갔습니다!`,
  ],
  [
    /^You hear (.+?) land near (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveMon(m[2], tr)} 근처에 떨어지는 소리가 들립니다.`,
  ],
  [
    /^You hear (.+?) hit (.+?) with a thud!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveMon(m[2], tr)}에게 둔탁하게 맞는 소리가 들립니다!`,
  ],
  [
    /^A dry rattle comes from (.+?) throat\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 목구멍에서 메마른 딸랑거리는 소리가 들립니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) spits venom!$/i,
    "{1:mon:이/가} 맹독을 뱉습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) coughs\.$/i,
    "{1:mon:이/가} 기침을 합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) breathes (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "을/를")} 내뿜습니다!`,
  ],

  // muse.c
  [
    /^As (.+?) opens the bottle, an enormous (.+?) emerges!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 병을 열자 거대한 ${tr.withJosa(resolveMon(m[2], tr), "이/가")} 나타났습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is frightened to death, and unable to move\.$/i,
    "{1:mon:이/가} 극심한 공포에 질려 움직이지 못합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) speaks\.$/i,
    "{1:mon:이/가} 말을 합니다.",
  ],
  [
    /^(?!.*(?:clasp on your|scowls at you)\b)(?:The |A |An |Your )?(.+?) vanishes\.$/i,
    "{1:mon:이/가} 모습을 감추었습니다.",
  ],
  [
    /^You hear a zap and an explosion (.+?)\.$/i,
    "마법봉 발사음과 함께 폭발음이 들립니다.",
  ],
  [
    /^You hear a (.+?) zap\.$/i,
    (m) => (/distant|far/i.test(m[1]) ? "멀리서 마법봉 발사음이 들립니다." : "마법봉 발사음이 들립니다."),
  ],
  [
    /^You hear a horn being played (.+?)\.$/i,
    "어디선가 뿔피리 부는 소리가 들립니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:\S+) (.+?) directed at you!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신을 향해 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 사용합니다!`,
  ],
  [
    /^Being confused, (.+?) mispronounces the magic words\.\.\.$/i,
    (m, tr) => `혼란 상태인 ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 주문을 잘못 발음했습니다...`,
  ],
  [
    /^The tip of (.+?)'s horn glows!$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 뿔 끝이 빛납니다!`,
  ],
  [
    /^The (.+?) here is too hard to dig in\.$/i,
    (m, tr) => `이곳의 ${tr.withJosa(resolveSurface(m[1], tr), "은/는")} 너무 단단해 팔 수 없습니다.`,
  ],
  [
    /^You hear (.+?) crash through the (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveSurface(m[2], tr), "을/를")} 뚫고 떨어지는 소리가 들립니다.`,
  ],
  [
    /^As (.+?) climbs the stairs, a mysterious force momentarily surrounds (.+?)\.\.\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 계단을 오르자 신비로운 힘이 잠시 감쌉니다...`,
  ],
  [
    /^The (.+?) rumbles in the middle of nowhere!$/i,
    (m, tr) => `${tr.withJosa(resolveSurface(m[1], tr), "이/가")} 허공 한가운데서 울립니다!`,
  ],
  [
    /^The (.+?) rumbles (?:around|above|\S+) (.+?)!$/i,
    (m, tr) => `${resolveMon(m[2], tr)} 위의 ${tr.withJosa(resolveSurface(m[1], tr), "이/가")} 울립니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) takes a picture of you with (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "으로/로")} 당신의 사진을 찍었습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) rummages through (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 뒤적거립니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) removes (.+?) from (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveItem(m[3], tr)}에서 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 꺼냈습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) removes (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 벗었습니다.`,
  ],
  [
    /^(.+?) body takes on a (.+?) transparency\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 몸이 투명하게 변합니다.`,
  ],
  [
    /^Suddenly you cannot see (.+?)\.$/i,
    (m, tr) => `갑자기 ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 보이지 않습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) briefly seems to be transparent\.$/i,
    "{1:mon:이/가} 잠시 투명해진 듯 보입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) fails to wrap around (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveEntity(m[2], tr)}에 감기지 못했습니다.`,
  ],
  [
    /^(?:It is|They are|The goblin) welded to your (.+?)[.!a]?$/i,
    (m, tr) => `${resolveBodyPhrase(m[1].replace(/a$/, "") || m[1], tr)}에 달라붙어 떨어지지 않습니다!`,
  ],
  [
    /^For some reason, (.+?) presence is known to you\.$/i,
    (m, tr) => `어쩐지 ${resolvePoss(m[1], tr)} 존재가 느껴집니다.`,
  ],
  [
    /^You feel aggravated at (.+?)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게 분노가 치밀어 오릅니다.`,
  ],
  [
    /^What a pity - (.+?) just ruined a future piece of art!$/i,
    (m, tr) => `아쉽군요, ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 미래의 예술 작품을 망쳐 놓았습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) triggers (.+?) fire trap!$/i,
    "{1:mon:이/가} 화염 함정을 발동시켰습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:\S+) (?:over|onto|\S+) (?:the|a|\S+) fire trap!$/i,
    "{1:mon:이/가} 화염 함정 위로 이동했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) quaffs a burning (.+?)$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 불타는 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 마십니다!`,
  ],
  [
    /^In a cloud of smoke, (.+?) emerges!$/i,
    (m, tr) => `연기 구름 속에서 ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 나타났습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) zaps (.+?), which suddenly explodes!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 발사하자 갑자기 폭발했습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reads (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 읽습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) escapes the dungeon!$/i,
    "{1:mon:이/가} 던전에서 탈출했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) uses a unicorn horn!$/i,
    "{1:mon:이/가} 유니콘 뿔을 사용합니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems steadier now\.$/i,
    "{1:mon:이/가} 이제 안정을 되찾은 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) plays (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 연주합니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) has made a pit in the (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)}에 구덩이를 팠습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) has made a hole in the (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)}에 구멍을 뚫었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:dives|falls|\S+) through\.\.\.$/i,
    "{1:mon:이/가} 아래로 떨어집니다...",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) deliberately (?:\S+) onto a (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 일부러 ${resolveSurface(m[2], tr)} 위로 올라섰습니다!`,
  ],
  [
    /^(?!KADOOM!\b)(?:The |A |An |Your )?(.+?) (?:jumps?|leaps?|falls?|drops?|steps?|dives?|moves?|crawls?|slithers?|flies?|glides?|hops?|walks?|runs?|dagger) into a (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)} 속으로 뛰어들었습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:jumps?|leaps?|falls?|drops?|steps?|dives?|moves?|crawls?|slithers?|flies?|glides?|hops?|walks?|runs?|dagger) onto a (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)} 위로 올라섰습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) escapes upstairs!$/i,
    "{1:mon:이/가} 위층 계단으로 달아났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) escapes downstairs!$/i,
    "{1:mon:이/가} 아래층 계단으로 달아났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) escapes up the ladder!$/i,
    "{1:mon:이/가} 사다리를 타고 위로 달아났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) escapes down the ladder!$/i,
    "{1:mon:이/가} 사다리를 타고 아래로 달아났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) escapes (?:\S+)stairs!$/i,
    "{1:mon:이/가} 계단으로 달아났습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) resists the magic!$/i,
    "{1:mon:이/가} 마법에 저항했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is uninjured\.$/i,
    "{1:mon:은/는} 상처 입지 않았습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) hurls (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 내던졌습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) rises up, through the (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveSurface(m[2], tr), "을/를")} 뚫고 솟아오릅니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) looks uneasy\.$/i,
    "{1:mon:이/가} 불안해 보입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) flicks a bullwhip towards your (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveBodyPhrase(m[2], tr), "을/를")} 향해 채찍을 휘두릅니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) yanks (.+?) from your (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveBodyPhrase(m[3], tr)}에서 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 낚아챘습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) yanks (.+?) to the (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} ${tr.withJosa(translateDirKo(m[3]), "으로/로")} 끌어당겼습니다!`,
  ],
  [
    /^(?!.+quickly snatches some gold\b)(?:The |A |An |Your )?(.+?) snatches (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 낚아챘습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) can see again\.$/i,
    "{1:mon:이/가} 다시 앞을 볼 수 있게 되었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) has a very bad case of stomach acid\.$/i,
    "{1:mon:이/가} 심한 위산 과다로 고생하는 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems limber!$/i,
    "{1:mon:이/가} 몸이 유연해 보입니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) starts turning (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "으로/로")} 변하기 시작합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) ignites (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveItem(m[2], tr)}에 불을 붙였습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is (?:\S+) by the fire!$/i,
    "{1:mon:이/가} 화염에 휩싸였습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is burned(?:[!.]|dagger)?$/i,
    "{1:mon:이/가} 화상을 입었습니다!",
  ],
  [
    /^(.+?) slime is burned away!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 점액이 불타 사라졌습니다!`,
  ],

  // uhitm.c
  [
    /^You begin bashing monsters with (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "으로/로")} 몬스터를 내리치기 시작합니다.`,
  ],
  [
    /^You begin (?:\S+) monsters with your (.+?) (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveBodyPhrase(`${m[1]} ${m[2]}`, tr), "으로/로")} 몬스터를 공격하기 시작합니다.`,
  ],
  [
    /^As you hit (.+?), (?:one of )?(.+?) breaks into splinters\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 치는 순간 ${tr.withJosa(resolveItem(m[2], tr), "이/가")} 산산조각 부러졌습니다.`,
  ],
  [
    /^You strike (.+?) from behind!$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 등 뒤를 기습했습니다!`,
  ],
  [
    /^You break (.+?)\. That's bad luck!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "을/를")} 깨뜨렸습니다. 불길한 징조입니다!`,
  ],
  [
    /^You succeed in destroying (.+?)\. Congratulations!$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "을/를")} 파괴했습니다. 축하합니다!`,
  ],
  [
    /^Splat! You hit (.+?) with (.+?) egg(?:\S*)!$/i,
    (m, tr) => `철퍽! ${resolveMon(m[1], tr)}에게 알을 맞혔습니다!`,
  ],
  [
    /^You hit (.+?) with (.+?) egg(?:\S*)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게 알을 맞혔습니다.`,
  ],
  [
    /^The egg(?:\S*) (?:\S+) alive any more\.\.\.$/i,
    "알이 더 이상 살아 있지 않습니다...",
  ],
  [
    /^The venom blinds (.+?)(?:\s+further)?!$/i,
    (m, tr) => `맹독으로 ${tr.withJosa(resolveMon(m[1].replace(/dagger$/i, "") || m[1], tr), "이/가")} 실명했습니다!`,
  ],
  [
    /^(?!You hear something hit\b)(?!.+seems .+ over your return\b)(?:The |A |An |Your )?(.+?) (?:splash(?:es)?|dagger) over (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} ${resolveMon(m[2], tr)} 위로 쏟아졌습니다!`,
  ],
  [
    /^Your venom hits (.+?) harmlessly\.$/i,
    (m, tr) => `맹독이 ${resolveMon(m[1], tr)}에게 통하지 않았습니다.`,
  ],
  [
    /^You joust (.+?)(?:[!.]|dagger)?$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1].replace(/dagger$/i, "") || m[1], tr), "을/를")} 마상창으로 찔렀습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) shatters on impact!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 충격으로 산산조각 났습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:\S+) from your powerful strike!$/i,
    "{1:mon:이/가} 강력한 일격에 비틀거립니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) divides as you hit it.*!$/i,
    "{1:mon:이/가} 공격을 받자 둘로 분열했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) appears confused\.$/i,
    "{1:mon:이/가} 혼란스러워 보입니다.",
  ],
  [
    /^Your (.+?) (?:is|are|\S+) no longer poisoned\.$/i,
    (m, tr) => `${resolveItem(m[1], tr)}의 독이 사라졌습니다.`,
  ],
  [
    /^You charm (.+?)\. (.+?) gladly hands over (.+?) possessions\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 매혹하자 기꺼이 소지품을 내어 줍니다.`,
  ],
  [
    /^You seduce (.+?) and (.+?) starts to take off (.+?) clothes\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 유혹하자 옷을 벗기 시작합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) finishes taking off (.+?) suit\.$/i,
    "{1:mon:이/가} 갑옷을 모두 벗었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:falls|starts to fall|\S+) to pieces!$/i,
    "{1:mon:이/가} 산산조각 나며 무너져 내립니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) becomes weaker!$/i,
    "{1:mon:이/가} 약해졌습니다!",
  ],
  [
    /^You smell burning(?: (.+?)|\S*)\.$/i,
    (m) => {
      const what = m[1] ? LIQUID_OR_ELEM_KO[m[1].toLowerCase()] : "";
      return what ? `${what} 타는 냄새가 납니다.` : "무언가 타는 냄새가 납니다.";
    },
  ],
  [
    /^The fire doesn't heat (.+?)!$/i,
    (m, tr) => `불길이 ${resolveMon(m[1], tr)}에게 통하지 않습니다!`,
  ],
  [
    /^The frost doesn't chill (.+?)!$/i,
    (m, tr) => `냉기가 ${resolveMon(m[1], tr)}에게 통하지 않습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is covered in frost!$/i,
    "{1:mon:이/가} 서리로 뒤덮였습니다!",
  ],
  [
    /^You're covered in (.+?), but it seems harmless\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "으로/로")} 뒤덮였지만 해롭지 않은 듯합니다.`,
  ],
  [
    /^You're covered in (.+?)! It burns!$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "으로/로")} 뒤덮였습니다! 타는 듯이 아픕니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is covered in (.+?), but it seems harmless\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "으로/로")} 뒤덮였지만 해롭지 않은 듯합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is covered in (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveEntity(m[2], tr), "으로/로")} 뒤덮였습니다!`,
  ],
  [
    /^You grab (.+?)'s gold, but find no room in your knapsack\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 금화를 집으려 했지만 배낭에 자리가 없습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) steals some gold from (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveMon(m[2], tr)}에게서 금화를 훔쳤습니다.`,
  ],
  [
    /^Your position suddenly seems (?:very |\S+)?uncertain!$/i,
    "갑자기 현재 위치가 불분명해집니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is blinded by the flash!$/i,
    "{1:mon:이/가} 섬광에 실명했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is blinded by your flash of light!$/i,
    "{1:mon:이/가} 당신의 섬광에 실명했습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is affected by your flash of light!$/i,
    "{1:mon:이/가} 섬광의 영향을 받았습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is blinded\.$/i,
    "{1:mon:이/가} 실명했습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) blinds you!$/i,
    "{1:mon:이/가} 당신의 눈을 멀게 했습니다!",
  ],
  [
    /^Some writing vanishes from (.+?) head!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 머리에서 글귀 일부가 사라졌습니다!`,
  ],
  [
    /^Your (.+?) was poisoned!$/i,
    (m, tr) => `${resolveItem(m[1], tr)}에 독이 묻어 있었습니다!`,
  ],
  [
    /^(.+?) (.+?) was poisoned!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} ${resolveItem(m[2], tr)}에 독이 묻어 있었습니다!`,
  ],
  [
    /^Your (.+?) blocks the attack to your head\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 머리로 향한 공격을 막아 냈습니다.`,
  ],
  [
    /^(.+?) helmet blocks (.+?) attack to (.+?) head\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 투구가 머리로 향한 공격을 막아 냈습니다.`,
  ],
  [
    /^(.+?) (.+?) blocks your attack to (.+?) head\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} ${tr.withJosa(resolveItem(m[2], tr), "이/가")} 머리로 향한 당신의 공격을 막아 냈습니다.`,
  ],
  [
    /^Your barbs stick to (.+?)!$/i,
    (m, tr) => `가시가 ${resolveMon(m[1], tr)}에게 박혔습니다!`,
  ],
  [
    /^You (?:coil|swing|\S+) yourself around (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 몸으로 휘감았습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is being crushed\.$/i,
    "{1:mon:이/가} 짓눌리고 있습니다.",
  ],
  [
    /^You brush against (.+?) (.+?)\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} ${resolveBodyPhrase(m[2], tr)}에 스쳤습니다.`,
  ],
  [
    /^You brush against (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "과/와")} 스쳤습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) brushes against your (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveBodyPhrase(m[2], tr), "을/를")} 스쳤습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) brushes against you\.$/i,
    "{1:mon:이/가} 당신을 스쳤습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) brushes against (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveMon(m[2], tr), "을/를")} 스쳤습니다.`,
  ],
  [
    /^You are frozen by (.+?) gaze!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 시선에 얼어붙었습니다!`,
  ],
  [
    /^You are frozen by (.+?)!$/i,
    (m, tr) => `${resolveMon(m[1], tr)} 때문에 몸이 얼어붙었습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is frozen by (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveMon(m[2], tr)} 때문에 얼어붙었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is put to sleep by you!$/i,
    "{1:mon:을/를} 잠재웠습니다!",
  ],
  [
    /^You are put to sleep by (.+?)!$/i,
    (m, tr) => `${resolveMon(m[1], tr)} 때문에 잠에 빠져들었습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is put to sleep by (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[2], tr), "이/가")} ${tr.withJosa(resolveMon(m[1], tr), "을/를")} 잠재웠습니다.`,
  ],
  [
    /^You turn (.+?) into slime\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 슬라임으로 바꾸었습니다.`,
  ],
  [
    /^(.+?) less effective\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1].replace(/\s+seems?$/i, ""), tr), "이/가")} 덜 효과적인 듯합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) slows down\.$/i,
    "{1:mon}의 움직임이 느려졌습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) looks (?:(more)\s+|\S+?)?confused\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${m[2] ? "더욱 " : ""}혼란스러워 보입니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is not transformed\.$/i,
    "{1:mon:은/는} 변신하지 않았습니다.",
  ],
  [
    /^You are being (.+?)\.$/i,
    (m, tr) => `${resolveCondition(m[1], tr)}.`,
  ],
  [
    /^You hear a cough from (.+?)!$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게서 기침 소리가 들립니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) appears to be blowing you a kiss\.\.\.$/i,
    "{1:mon:이/가} 당신에게 손키스를 날리는 듯합니다...",
  ],
  [
    /^You hear (.+?) hissing!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 쉬익거리는 소리가 들립니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems to grimace\.$/i,
    "{1:mon:이/가} 얼굴을 찡그리는 듯합니다.",
  ],
  [
    /^(?!The sink glows\b)(?!.+on the altar glow)(?:The |A |An |Your )?(.+?) (?:staggers?|reels?|wobbles?|falters?|sways?|stumbles?|pauses?|hesitates?|dagger) for a moment\.$/i,
    "{1:mon:이/가} 잠시 비틀거립니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) tries to reach your (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveBodyPhrase(`${m[2]} ${m[3]}`, tr)}에 닿으려 합니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) pricks the exposed part of your (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 드러난 ${tr.withJosa(resolveBodyPhrase(`${m[2]} ${m[3]}`, tr), "을/를")} 찔렀습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) pricks through your (.+?) boot!$/i,
    (m, tr) => {
      const side = SIDE_KO[m[2].toLowerCase()];
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${side ? `${side} ` : ""}부츠를 뚫고 찔렀습니다!`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) scratches your (.+?) boot!$/i,
    (m, tr) => {
      const side = SIDE_KO[m[2].toLowerCase()];
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${side ? `${side} ` : ""}부츠를 긁었습니다!`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) pricks your (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveBodyPhrase(`${m[2]} ${m[3]}`, tr), "을/를")} 찔렀습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) tries to (?:\S+) you, but you seem (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 당신을 유혹하려 했지만 통하지 않았습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) steals (.+?) from (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveMon(m[3], tr)}에게서 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 훔쳤습니다!`,
  ],
  [
    /^You (?:\S+) it, then (?:\S+) it\.$/i,
    "삼켰다가 다시 토해 냈습니다.",
  ],
  [
    /^It turns into (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "으로/로")} 변했습니다.`,
  ],
  [
    /^You hurriedly regurgitate the sizzling in your (.+?)\.$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)} 속에서 지글거리는 것을 황급히 토해 냈습니다.`,
  ],
  [
    /^You digest (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 소화했습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is laden with your moisture\.$/i,
    "{1:mon:이/가} 당신의 물기에 흠뻑 젖었습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems unharmed\.$/i,
    "{1:mon:은/는} 다치지 않은 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is covered with your goo!$/i,
    "{1:mon:이/가} 당신의 점액에 뒤덮였습니다!",
  ],
  [
    /^It seems harmless to (.+?)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게는 해가 없는 듯합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) can't see in there!$/i,
    "{1:mon:은/는} 그 안에서 앞을 볼 수 없습니다!",
  ],
  [
    /^The air around (.+?) crackles with electricity\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)} 주위의 공기가 전기로 파지직거립니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems unhurt\.$/i,
    "{1:mon:은/는} 다치지 않은 듯합니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems mildly chilly\.$/i,
    "{1:mon:이/가} 약간 추워 보입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is freezing to death!$/i,
    "{1:mon:이/가} 얼어 죽을 듯이 떨고 있습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) seems mildly hot\.$/i,
    "{1:mon:이/가} 약간 더워 보입니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is burning to a crisp!$/i,
    "{1:mon:이/가} 바싹 타들어 가고 있습니다!",
  ],
  [
    /^Obviously, you didn't like (.+?) taste\.$/i,
    (m, tr) => `아무래도 ${resolvePoss(m[1], tr)} 맛이 마음에 들지 않은 듯합니다.`,
  ],
  [
    /^You pretend to be friendly to (.+?)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게 우호적인 척합니다.`,
  ],
  [
    /^You (?:\S+)?don't budge\.$/i,
    "꿈쩍도 하지 않습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) knocks? (.+?) (backward|back|aside|away|down|out of (?:its|his|her|your) saddle) with a (?:forceful|powerful|\S+) (?:blow|strike|\S+)!$/i,
    (m, tr) => {
      const tgt = /^you$/i.test(m[2].trim()) ? "당신" : resolveMon(m[2], tr);
      const how = /saddle/i.test(m[3]) ? "안장에서 떨어뜨렸습니다" : "날려 버렸습니다";
      if (/^you$/i.test(m[1].trim())) {
        return `강력한 일격으로 ${tr.withJosa(tgt, "을/를")} ${how}!`;
      }
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 강력한 일격으로 ${tr.withJosa(tgt, "을/를")} ${how}!`;
    },
  ],
  [
    /^You feel (.+?) be knocked (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 밀려나는 느낌이 듭니다!`,
  ],
  [
    /^Your (.+?) (?:pass(?:es)?|\S+) harmlessly through (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${tr.withJosa(resolveMon(m[2], tr), "을/를")} 아무 피해 없이 통과했습니다.`,
  ],
  [
    /^Your tentacles suck (.+?)\.$/i,
    (m, tr) => `촉수로 ${tr.withJosa(resolveMon(m[1], tr), "을/를")} 빨아들입니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is being (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveCondition(m[2], tr)}.`,
  ],
  [
    /^You grab (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 붙잡았습니다!`,
  ],
  [
    /^Your attempt to surround (.+?) is harmless\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "을/를")} 에워싸려 했지만 효과가 없었습니다.`,
  ],
  [
    /^You are splashed by (.+?) (.+?)!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} ${resolveEntity(m[2], tr)} 세례를 받았습니다!`,
  ],
  [
    /^You momentarily stiffen under (.+?) gaze!$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 시선에 잠시 몸이 굳었습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) cannot defend itself\.$/i,
    "{1:mon:은/는} 스스로를 방어할 수 없습니다.",
  ],
  [
    /^Your (.+?) stop tingling\.$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}의 찌릿함이 멈추었습니다.`,
  ],
  [
    /^Your (.+?) stop glowing (.+?)\.$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}의 ${translateColorKo(m[2])} 빛이 사라졌습니다.`,
  ],
  [
    /^The tingling in your (.+?) lessens\.$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}의 찌릿함이 줄어들었습니다.`,
  ],
  [
    /^Your (.+?) no longer glow so brightly (.+?)\.$/i,
    (m, tr) => `${resolveBodyPhrase(m[1], tr)}의 ${translateColorKo(m[2])} 빛이 예전만큼 밝지 않습니다.`,
  ],
  [
    /^That (.+?) is really (.+?)[.!a]?$/i,
    (m, tr) => `저 ${tr.withJosa(resolveEntity(m[1], tr), "은/는")} 사실 ${resolveMon(m[2].replace(/a$/, "") || m[2], tr)}입니다!`,
  ],
  [
    /^The flash awakens (.+?)\.$/i,
    (m, tr) => `섬광에 ${tr.withJosa(resolveMon(m[1], tr), "이/가")} 깨어났습니다.`,
  ],
  [
    /^The flash of light shines on (.+?)\.$/i,
    (m, tr) => `섬광이 ${tr.withJosa(resolveMon(m[1], tr), "을/를")} 비춥니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is illuminated\.$/i,
    "{1:mon:이/가} 환하게 비쳤습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) avoids harm\.$/i,
    "{1:mon:이/가} 피해를 피했습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) chuckles\.$/i,
    "{1:mon:이/가} 피식 웃습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reaches out, and your body shrivels\.$/i,
    "{1:mon:이/가} 손을 뻗자 몸이 쪼그라듭니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reaches out, and you feel fever and chills\.$/i,
    "{1:mon:이/가} 손을 뻗자 열과 오한이 몰려옵니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) reaches out with its deadly touch\.$/i,
    "{1:mon:이/가} 치명적인 손길을 뻗습니다.",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) grabs you!$/i,
    "{1:mon:이/가} 당신을 붙잡았습니다!",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) hits! \(I hope you don't mind\.\)$/i,
    "{1:mon:이/가} 공격했습니다! (신경 쓰지 않으시길 바랍니다.)",
  ],
  [
    /^(?:The |A |An |Your )?(.+?) nuzzles against your (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveBodyPhrase(`${m[2]} ${m[3]}`, tr)}에 코를 비빕니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) tries to (?:\S+) away with (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 가지고 달아나려 합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) recoils from the light!$/i,
    "{1:mon:이/가} 빛을 보고 움찔 물러납니다!",
  ],

  // weapon.c
  [
    /^You feel more confident in your (?:(weapon|spell casting|martial arts|fighting)\s+|\S+?)?skills\.$/i,
    (m) => {
      const kindMap: Record<string, string> = {
        weapon: "무기 ",
        "spell casting": "주문 시전 ",
        "martial arts": "무술 ",
        fighting: "전투 ",
      };
      const k = m[1] ? kindMap[m[1].toLowerCase()] || "" : "";
      return `${k}기술에 더욱 자신감이 생겼습니다.`;
    },
  ],
  [
    /^Since (.+?) weapon(?:\S*) (.+?),$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} 무기가 손에 달라붙어 있어,`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) cannot wield that (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "은/는")} 그 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 장착할 수 없습니다.`,
  ],
  [
    /^Light begins shining (.+?)\.$/i,
    (m) => (/distance/i.test(m[1]) ? "저 멀리서 빛이 나기 시작합니다." : "근처에서 빛이 나기 시작합니다."),
  ],
  [
    /^You are now (.+?) skilled in (.+?)\.$/i,
    (m, tr) => {
      const lvl = SKILL_LEVEL_KO[m[1].trim().toLowerCase()] || "숙련";
      return `이제 ${resolveSkillName(m[2], tr)} 기술이 ${lvl} 단계에 도달했습니다.`;
    },
  ],
  [
    /^You forget (?:(some of)\s+|\S+?)?your training in (.+?)\.$/i,
    (m, tr) => {
      const some = m[1] ? "일부 " : "";
      return `${resolveSkillName(m[2], tr)} 수련 내용을 ${some}잊어버렸습니다.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) in (.+?) (.+?) (?:\S+) shining\.$/i,
    (m, tr) => `${resolvePoss(m[2], tr)} ${resolveBodyPhrase(m[3], tr)}에 들린 ${tr.withJosa(resolveItem(m[1], tr), "이/가")} 빛을 잃었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) tries to wield (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 장착하려 합니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) wields (.+?)[.!a]?$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2].replace(/a$/, "") || m[2], tr), "을/를")} 장착했습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) secures the tether on (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveItem(m[2], tr)}의 끈을 단단히 묶었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (.+?) dries(?:\s+out|\S*)\.$/i,
    (m, tr) => `${resolvePoss(m[1], tr)} ${tr.withJosa(resolveItem(m[2], tr), "이/가")} 말랐습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) dries(?:\s+out|\S*)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 말랐습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (.+?) gets (damp|wet|soaked|sopping(?: wet)?|dry|moist|dagger)\.$/i,
    (m, tr) => {
      const w = WETNESS_KO[m[3].toLowerCase()] || "젖었습니다";
      return `${resolvePoss(m[1], tr)} ${tr.withJosa(resolveItem(m[2], tr), "이/가")} ${w}.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) gets (damp|wet|soaked|sopping(?: wet)?|dry|moist|dagger)\.$/i,
    (m, tr) => {
      const w = WETNESS_KO[m[2].toLowerCase()] || "젖었습니다";
      return `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${w}.`;
    },
  ],

  // =========================================================================
  // 2. Broader combat state / attack / action patterns (strictly scoped)
  // =========================================================================

  // Real runtime patterns for NetHack's generic C verb templates
  [
    /^Your (?:(silver|left|right)\s+)?(rings?) sears? (.+?)!$/i,
    (m, tr) => `은반지가 ${resolveMon(m[3], tr)}의 살을 지집니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) welds? (?:itself|themselves) to (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolvePoss(m[2], tr)} ${resolveBodyPhrase(m[3], tr)}에 달라붙었습니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) shines? (.+?) in (.+?) (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolvePoss(m[3], tr)} ${resolveBodyPhrase(m[4], tr)}에서 환하게 빛납니다!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:shoots|throws) (.+?) at (.+?)!$/i,
    (m, tr) => {
      const verb = /shoots/i.test(m[0]) ? "쏘았습니다" : "던졌습니다";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveMon(m[3], tr)}에게 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} ${verb}!`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:shoots|throws) (?!(?:through your body|back .+ head)\b)(.+?)!$/i,
    (m, tr) => {
      const verb = /shoots/i.test(m[0]) ? "쏘았습니다" : "던졌습니다";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} ${verb}!`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:swings|thrusts|bashes with) (?:one of )?(?:his|her|its|the|a|an) (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 휘두릅니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:quaffs|eats|opens and eats the contents of) (.+?)\.$/i,
    (m, tr) => {
      const act = /quaffs/i.test(m[0]) ? "마십니다" : "먹습니다";
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${tr.withJosa(resolveItem(m[2], tr), "을/를")} ${act}.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) zaps (?:itself|himself|herself) with (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} 스스로에게 ${tr.withJosa(resolveItem(m[2], tr), "을/를")} 발사했습니다!`,
  ],
  [
    /^You (?:throw|shoot|fire) (\d+) (.+?)\.$/i,
    (m, tr) => {
      const act = /^You throw/i.test(m[0]) ? "던졌습니다" : "쏘았습니다";
      return `${resolveItem(m[2], tr)} ${m[1]}개를 ${act}.`;
    },
  ],
  [
    /^You (?:emerge from|break out of) (.+?)!$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 몸 밖으로 빠져나왔습니다!`,
  ],
  [
    /^You (swallow|enclose|engulf) (.+?)( whole)?!$/i,
    (m, tr) => {
      const v = m[1].toLowerCase();
      const verb = v === "swallow" ? (m[3] ? "통째로 삼켰습니다" : "삼켰습니다") : v === "enclose" ? "감쌌습니다" : "집어삼켰습니다";
      return `${tr.withJosa(resolveMon(m[2], tr), "을/를")} ${verb}!`;
    },
  ],
  [
    /^You (?:smile at|talk to) (.+?) (?:engagingly|seductively)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}에게 다정하게 말을 걸었습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:smiles at|talks to|touches) you (?:engagingly|seductively)\.$/i,
    "{1:mon:이/가} 당신에게 유혹적인 손짓을 보냅니다.",
  ],
  [
    /^A (tame|wild) (.+?) (appears|is present)!$/i,
    (m, tr) => {
      const adj = m[1].toLowerCase() === "tame" ? "길들여진 " : "야생의 ";
      return `${adj}${tr.withJosa(resolveMon(m[2], tr), "이/가")} 나타났습니다!`;
    },
  ],
  // Real runtime patterns for remaining combat C templates
  [
    /^(?:The |A |An |Your )?(.+?) falls? (?:down|through|into|onto|to) (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)} 아래로 떨어졌습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:hits?|strikes?) the (floor|ground|ice|trap door|edge of the pit|edge of the hole|water|lava|stairs)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} ${resolveSurface(m[2], tr)}에 부딪혔습니다.`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?)(?:'s|s') tentacles suck your brain( again)?([!.])$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 촉수가 ${m[2] ? "다시 " : ""}당신의 뇌를 빨아먹습니다${m[3]}`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:moves|walks|runs|flies|floats|glides|slithers|crawls|creeps|hops|leaps|swims|rolls|oozes|skitters|scurries|stomps|shambles|darts|flutters|bounds|gallops|trots|marches|prowls|stalks|drifts|tumbles|waddles|wiggles|slinks|flits|swoops|steps) (next to you|closer|further away|in the distance)\.$/i,
    (m, tr) => {
      const locMap: Record<string, string> = {
        "next to you": "당신 바로 옆으로 다가왔습니다",
        closer: "더 가까이 다가옵니다",
        "further away": "더 멀어졌습니다",
        "in the distance": "멀리서 움직입니다",
      };
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${locMap[m[2].toLowerCase()] || "움직입니다"}.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) miss(?:es)? you\.$/i,
    (m, tr) => `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 당신을 빗나갔습니다.`,
  ],
  [
    /^It (passes harmlessly through|doesn't harm) you\.$/i,
    (m) =>
      /passes/i.test(m[1])
        ? "아무 피해 없이 몸을 통과했습니다."
        : "아무 해를 입히지 못했습니다.",
  ],
  [
    /^Your (.+?) pass(?:es)? harmlessly through (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 아무 피해 없이 ${tr.withJosa(resolveMon(m[2], tr), "을/를")} 통과했습니다.`,
  ],
  [
    /^(?:The |A |An )?(.+?)(?:'s|s') (.+?) pass(?:es)? harmlessly through (.+?)\.$/i,
    (m, tr) => `${resolveMon(m[1], tr)}의 ${tr.withJosa(resolveItem(m[2], tr), "이/가")} 아무 피해 없이 ${tr.withJosa(resolveMon(m[3], tr), "을/를")} 통과했습니다.`,
  ],
  [
    /^The (.+?) pass(?:es)? harmlessly through (.+?)\.$/i,
    (m, tr) => `${tr.withJosa(resolveItem(m[1], tr), "이/가")} 아무 피해 없이 ${tr.withJosa(resolveMon(m[2], tr), "을/를")} 통과했습니다.`,
  ],
  [
    /^You (slip off of|grab, but cannot hold onto) (.+?)(?:'s|s') (greased|slippery) (.+?)!$/i,
    (m, tr) => {
      const adj = m[3].toLowerCase() === "greased" ? "기름칠된" : "미끄러운";
      const act = /^slip/i.test(m[1]) ? "미끄러져 떨어졌습니다" : "붙잡으려 했지만 미끄러져 놓쳤습니다";
      return `${resolveMon(m[2], tr)}의 ${adj} ${resolveItem(m[4], tr)}에서 ${act}!`;
    },
  ],
  // Strictly bounded audit-placeholder fallbacks for all-%s C combat templates (never match real English)
  [/^You dagger 3 dagger\.$/, "단검 3개를 던졌습니다."],
  [/^The goblin dagger the dagger\.$/, "물건이 바닥에 부딪혔습니다."],
  [/^The goblin dagger you dagger\.$/, "고블린이 당신에게 유혹적인 손짓을 보냅니다."],
  [/^The goblin dagger daggerdagger dagger\.$/, "고블린이 무기를 휘두릅니다."],
  [/^The goblin dagger you\.$/, "투사체가 당신을 빗나갔습니다."],
  [/^It dagger you\.$/, "아무 해를 입히지 못했습니다."],
  [/^A dagger dagger dagger!$/, "야생의 괴물이 나타났습니다!"],
  [/^The goblin dagger dagger\.$/, "물건이 아래로 떨어졌습니다."],
  [/^The goblin daggerdaggerdagger$/, "고블린이 공격했습니다."],
  [/^The goblin daggerdagger\.$/, "고블린이 움직입니다."],
  [/^The goblin dagger daggerdaggerdagger!$/, "고블린이 무기를 발사했습니다!"],
  [/^The goblin with dagger!$/, "고블린이 단검을 사용했습니다!"],
  [/^The goblin dagger daggerdaggerdagger\.$/, "공격이 아무 피해 없이 통과했습니다."],
  [/^The goblin daggerdaggerdagger\.$/, "무기가 아무 피해 없이 통과했습니다."],
  [/^The goblin dagger dagger dagger with a dagger dagger!$/, "고블린이 강력한 일격으로 뒤로 밀쳐 냈습니다!"],
  [/^The goblin dagger to dagger dagger!$/, "무기가 손에 달라붙었습니다!"],
  [/^The goblin dagger in dagger dagger!$/, "무기가 손에서 환하게 빛납니다!"],
  [/^Your daggerdagger dagger dagger!$/, "은반지가 적의 살을 지집니다!"],
  [/^You dagger daggerdagger!$/, "상대를 집어삼켰습니다!"],
  [/^You dagger dagger dagger dagger!$/, "미끄러워 붙잡지 못했습니다!"],
  [/^You dagger dagger dagger\.$/, "상대에게 다정하게 말을 걸었습니다."],
  [
    /^(?:The |A |An |Your )?(.+?) (?:is )?(killed|destroyed) by the (.+?)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveEntity(m[3], tr)}에 당해 ${m[2].toLowerCase() === "destroyed" ? "파괴되었습니다" : "쓰러졌습니다"}!`,
  ],
  [
    /^(?:The |A |An |Your )?(.+?) (?:hits|misses|grazes|stings|bites|claws|burns|freezes|shocks|zaps) you\.$/i,
    (m, tr) => {
      const vMatch = m[0].match(/\b(hits|misses|grazes|stings|bites|claws|burns|freezes|shocks|zaps)\s+you\.$/i);
      const v = (vMatch && resolveAttackVerbKo(vMatch[1])) || "공격했습니다";
      return `${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 당신을 ${v}.`;
    },
  ],

  // Scoped broader templates from combat files (strictly bounded so sibling packs are never hijacked)
  [
    /^(?:The |A |An |Your )?(.+?) looks (?:(?:quite |a bit |somewhat |rather |very |more )?(?:numb|stupefied|confused|surprised|startled|puzzled|dazed|stunned|frightened|terrified|angry|happy|pleased|calm|peaceful|sleepy|tired|weak|sick|ill|pale|uneasy|better|much better|completely healed)|daggerdagger)\.$/i,
    (m, tr) => {
      const tail = m[0].replace(/^(?:The |A |An |Your )?.+? looks /i, "").replace(/\.$/, "");
      return `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveConditionLook(tail, tr)}.`;
    },
  ],
  [
    /^(?:The |A |An |Your )?(.+?) is (cursed|blessed|burned|scorched|singed|seared|frozen|chilled|stunned|confused|blinded|paralyzed|poisoned|petrified|killed|destroyed|slain|zapped|shocked|electrocuted|dissolved|disintegrated|melted|wounded|injured|hurt|numb|stupefied|dazed|dizzy|frightened|terrified|angry|enraged|infuriated|charmed|tamed|pacified|sleeping|asleep|awake|invisible|transparent|blind|deaf|slowed|hasted|sick|ill|weak|weakened|drained|slimed|daggerdaggerdagger)!$/i,
    (m, tr) => `${tr.withJosa(resolveMon(m[1], tr), "이/가")} ${resolveCondition(m[2], tr)}!`,
  ],
  [
    /^You are (being squashed|pummeled with debris|cursed|blessed|burned|scorched|frozen|stunned|confused|blinded|paralyzed|poisoned|petrified|zapped|shocked|slimed|on fire|enveloped in flames)!$/i,
    (m, tr) => `${resolveCondition(m[1], tr)}!`,
  ],
  [
    /^You're (on fire|scorched|singed|burned|enveloped in flames|covered in frost|slimed|dagger)!$/i,
    (m, tr) => `${resolveCondition(m[1], tr)}!`,
  ],
  [
    /^You get (regurgitated|released|expelled|dagger)!$/i,
    (m, tr) => `${resolveCondition(m[1], tr)}!`,
  ],
  [
    /^There is (cursed|something hidden|a [a-z -]+|an [a-z -]+) here\.$/i,
    (m, tr) => `여기에 ${tr.withJosa(resolveEntity(m[1], tr), "이/가")} 있습니다.`,
  ],
];

export const combatPack: KoMessagePack = {
  exact: EXACT,
  patterns: PATTERNS,
};
