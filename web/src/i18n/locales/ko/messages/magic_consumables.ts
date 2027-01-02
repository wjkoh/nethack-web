import type { KoMessagePack, KoSlotTranslators } from "../templateMatcher";
import { translateBodyPartKo, translateColorKo, translateDirKo } from "../templateMatcher";

const ADJ_OR_WORD_KO: Readonly<Record<string, string>> = {
  // Degrees & modifiers
  much: "훨씬",
  very: "매우",
  really: "정말",
  quite: "꽤",
  rather: "제법",
  somewhat: "다소",
  slightly: "약간",
  mildly: "가볍게",
  lightly: "가볍게",
  faintly: "희미하게",
  feebly: "미약하게",
  barely: "겨우",
  hardly: "거의",
  briefly: "잠시",
  momentarily: "잠깐",
  suddenly: "갑자기",
  gradually: "서서히",
  violently: "격렬하게",
  wildly: "격렬하게",
  sharply: "날카롭게",
  loudly: "크게",
  softly: "부드럽게",
  quietly: "조용히",
  even: "더욱",
  more: "더",
  less: "덜",
  already: "이미",
  still: "여전히",
  almost: "거의",
  completely: "완전히",
  totally: "완전히",
  terribly: "지독하게",
  horribly: "끔찍하게",
  awfully: "몹시",
  extremely: "극도로",
  extraordinarily: "유난히",
  // Conditions & feelings
  confused: "혼란스러운",
  stunned: "기절한",
  dizzy: "어지러운",
  woozy: "어질어질한",
  light: "가벼운",
  heavy: "무거운",
  hungry: "배고픈",
  starving: "굶주린",
  satiated: "배부른",
  weak: "약해진",
  strong: "강해진",
  stronger: "더 강해진",
  weaker: "더 약해진",
  tough: "튼튼한",
  healthy: "건강한",
  healthier: "더 건강한",
  sick: "아픈",
  ill: "병든",
  nauseated: "메스꺼운",
  feverish: "열이 나는",
  poisoned: "중독된",
  terminally: "치명적으로",
  gravely: "심각하게",
  severely: "심하게",
  blind: "실명한",
  deaf: "청각을 잃은",
  sleepy: "졸린",
  tired: "피곤한",
  exhausted: "지친",
  frightened: "겁에 질린",
  scared: "두려운",
  paralyzed: "마비된",
  frozen: "얼어붙은",
  hallucinating: "환각에 빠진",
  trippy: "몽환적인",
  cosmic: "우주적인",
  drunk: "취한",
  tipsy: "알딸딸한",
  sober: "맨정신인",
  better: "나아진",
  worse: "악화된",
  good: "좋은",
  great: "훌륭한",
  wonderful: "경이로운",
  fine: "괜찮은",
  normal: "평범한",
  usual: "평소",
  ordinary: "평범한",
  strange: "기묘한",
  weird: "이상한",
  odd: "묘한",
  peculiar: "특이한",
  familiar: "익숙한",
  warm: "따뜻한",
  lukewarm: "미지근한",
  hot: "뜨거운",
  cold: "차가운",
  cool: "시원한",
  chilly: "서늘한",
  icy: "얼음장 같은",
  fiery: "불타는",
  burning: "타오르는",
  electric: "짜릿한",
  tingly: "저릿한",
  itchy: "가려운",
  numb: "감각이 없는",
  stiff: "뻣뻣한",
  agile: "민첩한",
  nimble: "날렵한",
  clumsy: "서툰",
  smart: "똑똑한",
  clever: "영리한",
  wise: "지혜로운",
  foolish: "어리석은",
  stupid: "둔한",
  charismatic: "매력적인",
  handsome: "멋진",
  ugly: "흉한",
  lucky: "운이 좋은",
  unlucky: "불운한",
  happy: "행복한",
  sad: "슬픈",
  empty: "공허한",
  hollow: "공허한",
  guilty: "죄책감이 드는",
  proud: "자랑스러운",
  lonely: "외로운",
  angry: "화난",
  furious: "격노한",
  calm: "차분한",
  relaxed: "편안한",
  peaceful: "평온한",
  tense: "긴장된",
  uneasy: "불안한",
  cursed: "저주받은",
  blessed: "축복받은",
  uncursed: "저주 없는",
  // Tastes & food
  delicious: "맛있는",
  tasty: "맛있는",
  yummy: "맛있는",
  yucky: "역겨운",
  awful: "끔찍한",
  horrible: "끔찍한",
  terrible: "형편없는",
  disgusting: "구역질 나는",
  foul: "역겨운",
  vile: "고약한",
  nasty: "고약한",
  rotten: "썩은",
  stale: "상한",
  rancid: "산패된",
  moldy: "곰팡이 핀",
  sour: "신",
  bitter: "쓴",
  sweet: "달콤한",
  salty: "짠",
  spicy: "매운",
  bland: "밍밍한",
  fruity: "과일 향이 나는",
  greasy: "기름진",
  oily: "기름진",
  slimy: "끈적한",
  slippery: "미끄러운",
  crunchy: "바삭한",
  chewy: "질긴",
  tougher: "더 질긴",
  refreshing: "상쾌한",
  invigorating: "활력이 도는",
  magical: "마법적인",
  // Visuals & states
  cloudy: "탁한",
  murky: "흐린",
  clear: "맑은",
  milky: "뿌연",
  smoky: "연기 자욱한",
  fizzy: "거품이 이는",
  effervescent: "보글거리는",
  sparkling: "반짝이는",
  glowing: "빛나는",
  shimmering: "일렁이는",
  transparent: "투명한",
  translucent: "반투명한",
  invisible: "투명한",
  visible: "보이는",
  solid: "단단한",
  firm: "단단한",
  soft: "부드러운",
  wet: "젖은",
  dry: "마른",
  rusty: "녹슨",
  corroded: "부식된",
  burnt: "그을린",
  rotted: "썩은",
  clean: "깨끗한",
  dirty: "더러운",
  // Attributes & skills
  strength: "힘",
  dexterity: "민첩",
  constitution: "체력",
  intelligence: "지능",
  wisdom: "지혜",
  charisma: "매력",
  luck: "행운",
  energy: "마력",
  power: "힘",
  stealth: "은신",
  searching: "탐색",
  telepathy: "텔레파시",
  infravision: "적외선 시야",
  warning: "위험 감지",
  speed: "속도",
  quickness: "민첩함",
  invisibility: "투명화",
  levitation: "공중 부양",
  flying: "비행",
  swimming: "수영",
  climbing: "등반",
  jumping: "도약",
  riding: "기승",
  buried: "파묻힌",
  trapped: "덫에 걸린",
  stuck: "갇힌",
  engulfed: "삼켜진",
  swallowed: "삼켜진",
  // Directions / Misc
  clockwise: "시계 방향으로",
  counterclockwise: "반시계 방향으로",
  increased: "증가했습니다",
  decreased: "감소했습니다",
  improved: "향상되었습니다",
  diminished: "약화되었습니다",
  returned: "돌아왔습니다",
  vanished: "사라졌습니다",
  faded: "사라졌습니다",
  grown: "커졌습니다",
  shrunk: "줄어들었습니다",
  fresh: "생생합니다",
  clearer: "더 또렷합니다",
  faint: "희미합니다",
  hazy: "흐릿합니다",
  forgotten: "잊혀졌습니다",
  gone: "사라졌습니다",
  "up to date": "최신 상태입니다",
  complete: "완전합니다",
  // Music & misc
  soothing: "평온한",
  melodious: "감미로운",
  discordant: "불협화음의",
  harsh: "거친",
  shrill: "날카로운",
  loud: "시끄러운",
  pleasant: "기분 좋은",
  sweetest: "감미로운",
  beautiful: "아름다운",
  lovely: "아름다운",
  awful_music: "끔찍한",
  terrible_music: "형편없는",
  dungeon: "던전",
  cavern: "동굴",
  room: "방",
  floor: "바닥",
  ground: "지면",
  ceiling: "천장",
  wall: "벽",
  water: "물",
  lava: "용암",
  ice: "얼음",
  pit: "구덩이",
  hole: "구멍",
  web: "거미줄",
  chasm: "심연",
  air: "공기",
  smoke: "연기",
  steam: "증기",
  mist: "안개",
  haze: "아지랑이",
  cloud: "구름",
  stinking: "악취 나는",
  poison: "독",
  acid: "산성",
  fire: "화염",
  flame: "불꽃",
  frost: "냉기",
  lightning: "번개",
  magic: "마법",
  energy_word: "에너지",
  life: "생명력",
  "life force": "생명력",
  soul: "영혼",
  "magic energy": "마력",
  "magical energy": "마력",
};

function translateTokenKo(raw: string, tr: KoSlotTranslators): string {
  const clean = (raw || "").trim();
  if (!clean) return "";
  const low = clean.toLowerCase();
  if (ADJ_OR_WORD_KO[low]) return ADJ_OR_WORD_KO[low];
  const color = translateColorKo(clean);
  if (color !== clean) return color;
  const body = translateBodyPartKo(clean);
  if (body !== clean) return body;
  const dir = translateDirKo(clean);
  if (dir !== clean) return dir;
  const mon = tr.mon(clean);
  if (mon !== clean) return mon;
  const item = tr.item(clean);
  if (item !== clean) return item;
  const terr = tr.terr(clean);
  if (terr !== clean) return terr;
  const sp = tr.spell(clean);
  if (sp !== clean) return sp;
  const deity = tr.deity(clean);
  if (deity !== clean) return deity;
  // Translate simple two-word phrases like "a little", "very much", "red glowing"
  const parts = clean.split(/\s+/);
  if (parts.length > 1 && parts.length <= 4) {
    const mapped = parts.map((p) => {
      const pl = p.toLowerCase();
      if (pl === "a" || pl === "an" || pl === "the" || pl === "some") return "";
      if (ADJ_OR_WORD_KO[pl]) return ADJ_OR_WORD_KO[pl];
      const c = translateColorKo(p);
      if (c !== p) return c;
      const b = translateBodyPartKo(p);
      if (b !== p) return b;
      const d = translateDirKo(p);
      if (d !== p) return d;
      const m = tr.mon(p);
      if (m !== p) return m;
      const it = tr.item(p);
      if (it !== p) return it;
      const te = tr.terr(p);
      if (te !== p) return te;
      return p;
    }).filter(Boolean);
    const joined = mapped.join(" ").trim();
    if (joined && joined !== clean) return joined;
  }
  return clean;
}

function translateEntKo(raw: string, tr: KoSlotTranslators): string {
  const clean = (raw || "").trim();
  if (!clean) return "";
  const m = tr.mon(clean);
  if (/[\uAC00-\uD7A3]/.test(m)) return m;
  const it = tr.item(clean);
  if (/[\uAC00-\uD7A3]/.test(it)) return it;
  const te = tr.terr(clean);
  if (/[\uAC00-\uD7A3]/.test(te)) return te;
  return translateTokenKo(clean, tr);
}

function translatePossessiveSubjectKo(raw: string, tr: KoSlotTranslators): string {
  const clean = (raw || "").trim();
  if (/^your$/i.test(clean)) return "당신의";
  if (/^(?:its|his|her)$/i.test(clean)) return "그것의";
  if (/^their$/i.test(clean)) return "그들의";
  const possM = clean.match(/^(.+?)'s?$/i);
  if (possM) {
    return `${translateEntKo(possM[1], tr)}의`;
  }
  return `${translateEntKo(clean, tr)}의`;
}

function translateActionVerbKo(rawVerb: string): string {
  const v = (rawVerb || "").trim().toLowerCase();
  if (!v) return "반응했습니다";
  if (/^(?:hit|hits|strike|strikes)$/.test(v)) return "강타했습니다";
  if (/^(?:freeze|freezes|chill|chills)$/.test(v)) return "얼려버렸습니다";
  if (/^(?:burn|burns|scorch|scorches|sear|sears)$/.test(v)) return "불태웠습니다";
  if (/vaporiz/.test(v)) return "일부를 증발시켰습니다";
  if (/^(?:shock|shocks|zap|zaps)$/.test(v)) return "감전시켰습니다";
  if (/^(?:drain|drains|absorb|absorbs)$/.test(v)) return "기력을 흡수했습니다";
  if (/^(?:probe|probes)$/.test(v)) return "탐지했습니다";
  if (/^(?:corrode|corrodes)$/.test(v)) return "부식되었습니다";
  if (/^(?:melt|melts)$/.test(v)) return "녹아내렸습니다";
  if (/^(?:vibrate|vibrates|shake|shakes|shudder|shudders)$/.test(v)) return "진동했습니다";
  if (/^(?:glow|glows|shine|shines|flash|flashes|gleam|gleams)$/.test(v)) return "빛났습니다";
  if (/^(?:tingle|tingles)$/.test(v)) return "저릿거렸습니다";
  if (/^(?:evaporate|evaporates)$/.test(v)) return "증발했습니다";
  if (/^(?:bubble|bubbles|boil|boils)$/.test(v)) return "보글거렸습니다";
  if (/^(?:disappear|disappears|vanish|vanishes)$/.test(v)) return "사라졌습니다";
  if (/^(?:crumble|crumbles|disintegrate|disintegrates)$/.test(v)) return "부서져 사라졌습니다";
  if (/^(?:explode|explodes)$/.test(v)) return "폭발했습니다";
  if (/^(?:shatter|shatters)$/.test(v)) return "산산조각 났습니다";
  if (/^(?:crack|cracks)$/.test(v)) return "금이 갔습니다";
  if (/^(?:writhe|writhes|shriek|shrieks|scream|screams|groan|groans|howl|howls|cry|cries)$/.test(v)) return "고통스럽게 몸부림쳤습니다";
  if (/^(?:slip|slips|slide|slides|skid|skids)$/.test(v)) return "미끄러졌습니다";
  if (/^(?:fall|falls|drop|drops|tumble|tumbles)$/.test(v)) return "떨어졌습니다";
  if (/^(?:crawl|crawls|slither|slithers|hop|hops|fly|flies|flutter|flutters|leap|leaps|jump|jumps|wiggle|wiggles|wriggle|wriggles|scurry|scurries|run|runs|walk|walks|step|steps|march|marches|ooze|oozes|float|floats|drift|drifts)$/.test(v)) {
    return "빠져나왔습니다";
  }
  if (/^(?:read|decipher|study|memorize|comprehend|understand)$/.test(v)) return "해독했습니다";
  if (/^(?:mumble|mispronounce|garble|botch|slur|mangle)$/.test(v)) return "웅얼거리며 잘못 읽었습니다";
  if (/^(?:eat|eating|finish|finishing|consume|consuming|devour|devouring)$/.test(v)) return "먹었습니다";
  if (/^(?:stop|stops|quit|quits|cease|ceases)$/.test(v)) return "멈췄습니다";
  if (/^(?:resume|resumes|continue|continues)$/.test(v)) return "계속했습니다";
  if (/^(?:feel|feels|look|looks|seem|seems|appear|appears)$/.test(v)) return "보입니다";
  return "작용했습니다";
}

const KEY_HEAT_KO: Readonly<Record<string, string>> = {
  cool: "서늘하게",
  "slightly warm": "살짝 따뜻하게",
  lukewarm: "미지근하게",
  warm: "따뜻하게",
  "very warm": "매우 따뜻하게",
  hot: "뜨겁게",
  "very hot": "매우 뜨겁게",
  "like fire": "불처럼 뜨겁게",
};

const TINTXT_KO: Readonly<Record<string, string>> = {
  rotten: "썩은",
  homemade: "수제",
  "soup made from": "수프로 끓인",
  "french fried": "기름에 튀긴",
  pickled: "절인",
  boiled: "삶은",
  smoked: "훈제",
  dried: "말린",
  "deep fried": "바삭하게 튀긴",
  szechuan: "사천식",
  broiled: "석쇠에 구운",
  "stir fried": "볶은",
  sauteed: "소테한",
  candied: "설탕에 절인",
  pureed: "으깬",
};

const FOODWORD_KO: Readonly<Record<string, string>> = {
  meal: "식사",
  liquid: "액체",
  wax: "밀랍",
  food: "음식",
  meat: "고기",
  flesh: "살점",
  paper: "종이",
  cloth: "천",
  leather: "가죽",
  wood: "나무",
  bone: "뼈",
  scale: "비늘",
  "dragon hide": "드래곤 가죽",
  metal: "금속",
  iron: "철",
  copper: "구리",
  silver: "은",
  gold: "금",
  platinum: "백금",
  mithril: "미스릴",
  plastic: "플라스틱",
  glass: "유리",
  mineral: "광물",
  gemstone: "보석",
  ice: "얼음",
  "rich food": "호화로운 식사",
  stone: "돌",
};

const BOTTLE_KO: Readonly<Record<string, string>> = {
  bottle: "병",
  phial: "약병",
  flagon: "술병",
  carafe: "유리병",
  flask: "플라스크",
  jar: "단지",
  vial: "유리 약병",
  jug: "주전자",
  pitcher: "물병",
  barrel: "나무통",
  tin: "깡통",
  bag: "자루",
  box: "상자",
  glass: "유리잔",
  beaker: "비커",
  tumbler: "텀블러",
  vase: "꽃병",
  flowerpot: "화분",
  pan: "냄비",
  thingy: "물건",
  mug: "머그잔",
  teacup: "찻잔",
  teapot: "찻주전자",
  keg: "술통",
  bucket: "양동이",
  thermos: "보온병",
  amphora: "암포라",
  wineskin: "가죽 물병",
  parcel: "꾸러미",
  bowl: "사발",
  ampoule: "앰플",
};

const FLASH_TYPE_KO: Readonly<Record<string, string>> = {
  "magic missile": "마법 화살",
  "bolt of fire": "화염 광선",
  "bolt of cold": "냉기 광선",
  "sleep ray": "수면 광선",
  "death ray": "죽음의 광선",
  "bolt of lightning": "번개 광선",
  fireball: "화염구",
  "cone of cold": "냉기 원뿔",
  "finger of death": "죽음의 손가락",
  "blast of missiles": "마법 화살 폭풍",
  "blast of fire": "화염 브레스",
  "blast of frost": "냉기 브레스",
  "blast of sleep gas": "수면 가스 브레스",
  "blast of disintegration": "분해 광선",
  "blast of lightning": "번개 브레스",
  "blast of poison gas": "독가스 브레스",
  "blast of acid": "산성액 브레스",
};

export const magicConsumablesPack: KoMessagePack = {
  exact: {
    // ===== artifact.c =====
    "you lose magical energy!": "마력이 빠져나갔습니다!",
    "you absorb magical energy!": "마력을 흡수했습니다!",
    "good job henry, but that wasn't anne.": "잘했네 헨리, 하지만 그건 앤이 아니었어.",
    "you feel a surge of power, but nothing seems to happen.": "힘의 파동이 느껴졌지만 아무 일도 일어나지 않았습니다.",
    "you feel re-energized.": "기운이 되살아나는 느낌이 듭니다.",
    "you feel very disoriented for a moment.": "잠시 극심한 방향 감각 상실을 느꼈습니다.",
    "you are surrounded by a shimmering sphere!": "일렁이는 구형 결계가 당신을 감쌌습니다!",
    "you feel weightless for a moment.": "잠시 몸이 무중력 상태처럼 가벼워졌습니다.",
    "you feel drained...": "기력이 빠져나가는 느낌이 듭니다...",
    "you feel like a rabble-rouser.": "선동가가 된 듯한 기분이 듭니다.",
    "you feel the tension decrease around you.": "주변의 긴장감이 누그러지는 것이 느껴집니다.",
    "your body seems to unfade...": "투명하던 몸이 서서히 원래대로 드러납니다...",

    // ===== attrib.c =====
    "your cap constricts briefly, then relaxes again.": "모자가 잠시 머리를 조였다가 다시 느슨해졌습니다.",
    "the poison was deadly...": "독이 치명적이었습니다...",
    "you feel weaker!": "힘이 빠지며 약해진 기분이 듭니다!",
    "you feel weaker.": "힘이 빠지며 약해진 기분이 듭니다.",
    "you feel innately weaker!": "타고난 힘이 약해진 기분이 듭니다!",
    "you feel innately weaker.": "타고난 힘이 약해진 기분이 듭니다.",
    "your brain is on fire!": "머릿속이 불타는 듯이 뜨겁습니다!",
    "your brain is on fire.": "머릿속이 불타는 듯이 뜨겁습니다.",
    "your judgement is impaired!": "판단력이 흐려졌습니다!",
    "your judgement is impaired.": "판단력이 흐려졌습니다.",
    "your muscles won't obey you!": "근육이 말을 듣지 않습니다!",
    "you feel very sick!": "속이 몹시 아프고 메스껍습니다!",
    "you feel sick inside!": "몸속 깊은 곳부터 병든 기분이 듭니다!",
    "you feel sick inside.": "몸속 깊은 곳부터 병든 기분이 듭니다.",
    "you break out in hives!": "온몸에 두드러기가 돋았습니다!",

    // ===== eat.c =====
    "you be chillin'.": "몸이 쿨하게 식는 기분이 듭니다.",
    "you feel very firm.": "몸이 아주 단단해진 기분이 듭니다.",
    "you feel totally together, man.": "온몸이 완벽하게 하나로 뭉친 기분입니다, 이봐요.",
    "you feel especially healthy.": "유난히 건강해진 기분이 듭니다.",
    "you feel diffuse.": "몸이 사방으로 흩어지는 듯한 기분이 듭니다.",
    "you feel centered in your personal space.": "나만의 공간 중심에 딱 자리 잡은 기분이 듭니다.",
    "you feel in touch with the cosmos.": "우주와 하나 되어 교감하는 기분이 듭니다.",
    "you feel secure from flashbacks.": "플래시백으로부터 안전해진 기분이 듭니다.",
    "you feel unusually limber.": "몸이 유난히 유연해진 기분이 듭니다.",
    "tastes great! less filling!": "끝내주는 맛! 부담 없는 가벼움!",
    "four out of five dentists agree.": "치과의사 다섯 명 중 네 명이 추천하는 맛입니다.",
    "you now have a lesser case of the munchies.": "이제 출출함이 조금 덜해졌습니다.",
    "you still have the munchies.": "여전히 군것질이 당깁니다.",
    "you feel like a glutton!": "폭식가가 된 기분입니다!",
    "you choke, but recover your composure.": "목이 메었지만 이내 평정을 되찾았습니다.",
    "you stuff yourself and then vomit voluminously.": "너무 많이 먹어 결국 한꺼번에 토해내고 말았습니다.",
    "you choke over it.": "그것을 먹다 목에 걸렸습니다.",
    "your brain is eaten!": "뇌를 파먹혔습니다!",
    "you have a sad thought for a moment, then it passes.": "잠시 슬픈 생각이 스쳤다가 사라졌습니다.",
    "ingesting that is fatal.": "그것을 삼키면 치명적입니다.",
    "unfortunately your brain is still gone.": "유감스럽게도 뇌는 여전히 없는 상태입니다.",
    "your last thought fades away.": "마지막 의식이 희미하게 사라져 갑니다.",
    "you feel like a scarecrow.": "뇌 없는 허수아비가 된 기분입니다.",
    "you have a bad feeling deep inside.": "뱃속 깊은 곳에서 불길한 느낌이 듭니다.",
    "you cannibal! you will regret this!": "동족을 먹다니! 반드시 후회하게 될 것입니다!",
    "you turn to stone.": "몸이 돌로 변해 석화되었습니다.",
    "eating that is instantly fatal.": "그것을 먹으면 즉시 사망합니다.",
    "you don't feel very well.": "속이 영 좋지 않습니다.",
    "you feel wide awake.": "정신이 말똥말똥해졌습니다.",
    "you feel full of hot air.": "몸이 뜨거운 공기로 가득 찬 기분입니다.",
    "you feel grounded in reality.": "현실에 발을 단단히 딛고 선 기분입니다.",
    "your health currently feels amplified!": "지금 건강 상태가 한층 강화된 기분입니다!",
    "you feel a mild buzz.": "가볍게 기분이 붕 뜨는 느낌이 듭니다.",
    "you feel hidden!": "몸이 감춰진 느낌이 듭니다!",
    "your velocity suddenly seems very uncertain!": "갑자기 움직임의 속도가 종잡을 수 없게 느껴집니다!",
    "you seem slower.": "움직임이 느려진 것 같습니다.",
    "you seem faster.": "움직임이 빨라진 것 같습니다.",
    "you feel momentarily different.": "잠시 평소와 다른 기분이 들었습니다.",
    "you discard the open tin.": "빈 통조림을 버렸습니다.",
    "you give up your attempt to open the tin.": "통조림 따기를 포기했습니다.",
    "you cannot handle the tin properly to open it.": "지금 상태로는 통조림을 제대로 다뤄 열 수 없습니다.",
    "the tin seems easy to open.": "통조림이 쉽게 열릴 것 같습니다.",
    "you feel rather trippy.": "제법 몽환적인 환각 기분이 듭니다.",
    "it doesn't seem at all sickening, though...": "하지만 전혀 속이 메스껍지는 않습니다...",
    "you have a very bad case of stomach acid.": "극심한 위산 역류로 속이 쓰립니다.",
    "you peck the eyeball with delight.": "즐겁게 눈알을 쪼아 먹었습니다.",
    "a little goes a long way.": "적은 양으로도 효과가 오래갑니다.",
    "suddenly you can see yourself.": "갑자기 자신의 모습이 보이기 시작했습니다.",
    "this junk mail is less than satisfying.": "이런 정크 메일은 영 만족스럽지 않습니다.",
    "yabba-dabba delicious!": "야바다바, 기가 막힌 맛이군요!",
    "\"heigh-ho, ho-hum, i think i'll skip work today.\"": "\"에이, 심심한데 오늘은 일 좀 쉴까.\"",
    "you fall asleep.": "잠에 빠져들었습니다.",
    "you hear sinister laughter as you fall asleep...": "잠드는 가운데 불길한 웃음소리가 들려옵니다...",
    "if you can't breathe air, how can you consume solids?": "숨도 못 쉬는 상태에서 고체 음식을 어떻게 삼키겠습니까?",
    "you pause to swallow.": "잠시 멈춰 음식물을 삼킵니다.",
    "this ring is indigestible!": "이 반지는 소화할 수 없습니다!",
    "you have no tin to open.": "열 수 있는 통조림이 없습니다.",
    "you die from hunger and exhaustion.": "극심한 굶주림과 탈진으로 쓰러져 사망했습니다.",
    "your jaw gapes convulsively.": "턱이 경련하듯 크게 벌어집니다.",
    "you breathe acid on yourself...": "자신에게 산성 숨결을 내뿜어 버렸습니다...",

    // ===== exper.c =====
    "you feel more experienced.": "더 많은 경험을 쌓은 기분이 듭니다.",

    // ===== music.c =====
    "you hear a scream!": "비명 소리가 들렸습니다!",
    "your chain breaks!": "당신을 묶던 쇠사슬이 끊어졌습니다!",
    "a chasm opens up under you!": "발밑에 깊은 심연이 갈라졌습니다!",
    "you don't fall in!": "다행히 빠지지 않았습니다!",
    "you are jostled around violently!": "격렬한 진동에 사방으로 흔들렸습니다!",
    "you hear a thump.": "둔탁한 쿵 소리가 들렸습니다.",
    "a secret corridor is revealed.": "숨겨진 비밀 통로가 드러났습니다.",
    "a secret door is revealed.": "숨겨진 비밀 문이 드러났습니다.",
    "the door collapses.": "문이 무너져 내렸습니다.",
    "you radiate an obnoxious droning sound.": "귀에 거슬리는 웅웅거리는 소음을 퍼뜨렸습니다.",
    "you feel a monotonous vibration.": "단조로운 진동이 느껴집니다.",
    "you generate a raucous noise.": "요란하고 귀청을 울리는 소음을 냈습니다.",
    "you feel a jarring vibration.": "거칠고 불쾌한 진동이 느껴집니다.",
    "you disseminate a kaleidoscopic display of floating butterflies.": "만화경처럼 화려하게 날아다니는 나비 떼를 퍼뜨렸습니다.",
    "what you perform is quite far from music...": "당신이 연주한 것은 음악과는 거리가 멉니다...",
    "you blow into the horn.": "뿔피리를 불었습니다.",
    "you blow into the bugle.": "나팔을 불었습니다.",
    "you feel very soothing vibrations.": "매우 평온한 진동이 느껴집니다.",
    "you feel soothing vibrations.": "마음을 가라앉히는 진동이 느껴집니다.",
    "you produce a heavy, thunderous rolling!": "천둥처럼 묵직하고 우렁찬 북소리를 울렸습니다!",
    "you pound on the drum.": "북을 힘껏 두드렸습니다.",
    "you can't play music underwater!": "물속에서는 악기를 연주할 수 없습니다!",

    // ===== polyself.c =====
    "you are no longer being strangled.": "더 이상 목이 졸리지 않습니다.",
    "your body transforms, but there is still slime on you.": "몸이 변신했지만 여전히 점액이 묻어 있습니다.",
    "you fail to transform!": "변신에 실패했습니다!",
    "i've never heard of such monsters.": "그런 몬스터는 들어본 적이 없습니다.",
    "you can't polymorph into any of those.": "그 어떤 몬스터로도 변신할 수 없습니다.",
    "you merge with your scaly armor.": "비늘 갑옷이 몸과 하나로 융합되었습니다.",
    "you no longer feel sick.": "더 이상 속이 아프지 않습니다.",
    "the rock seems to no longer trap you.": "바위가 더 이상 당신을 가두지 못하는 것 같습니다.",
    "the buried ball is no longer bound to you.": "땅에 파묻힌 쇠공이 더 이상 당신에게 묶여 있지 않습니다.",
    "you slip out of the iron chain.": "쇠사슬에서 스르르 빠져나왔습니다.",
    "you slip free of the buried ball and chain.": "파묻힌 쇠공과 사슬에서 자유롭게 빠져나왔습니다.",
    "you orient yourself on the web.": "거미줄 위에서 자세를 가다듬었습니다.",
    "you break out of your armor!": "몸이 커지며 갑옷을 뚫고 터뜨렸습니다!",
    "your shirt rips to shreds!": "셔츠가 갈기갈기 찢어졌습니다!",
    "your armor falls around you!": "갑옷이 몸 주위로 흘러내려 떨어졌습니다!",
    "you seep right through your shirt!": "셔츠를 그대로 통과해 스며 나왔습니다!",
    "you become much too small for your shirt!": "몸이 너무 작아져 셔츠가 헐렁하게 벗겨졌습니다!",
    "you can no longer hold your shield!": "더 이상 방패를 들고 있을 수 없습니다!",
    "your boots fall away!": "장화가 발에서 벗겨져 떨어졌습니다!",
    "your old form was not healthy enough to survive.": "원래 모습의 체력이 버티지 못해 생존할 수 없었습니다.",
    "you can't breathe. sorry.": "숨결을 내뿜을 수 없습니다. 유감입니다.",
    "you don't have enough energy to breathe!": "숨결을 내뿜을 마력이 부족합니다!",
    "you are not chained to anything!": "아무것에도 사슬로 묶여 있지 않습니다!",
    "you cannot spin webs while stuck in a trap.": "덫에 걸린 상태에서는 거미줄을 칠 수 없습니다.",
    "you spin a web, covering up the pit.": "거미줄을 쳐서 구덩이 위를 덮었습니다.",
    "you make the web thicker.": "거미줄을 더 두껍게 보강했습니다.",
    "you spin a web, jamming the trigger.": "거미줄을 쳐서 장치의 방아쇠를 막았습니다.",
    "you have triggered a trap!": "덫을 발동시켜 버렸습니다!",
    "you spin a web.": "거미줄을 쳤습니다.",
    "you lack the energy to send forth a call for help!": "도움을 요청할 마력이 부족합니다!",
    "you call upon your brethren for help!": "동족들에게 도움을 요청했습니다!",
    "but none arrive.": "하지만 아무도 나타나지 않았습니다.",
    "you can't see anything to gaze at.": "응시할 대상이 전혀 보이지 않습니다.",
    "you can't gaze at anything you can see.": "보이는 것 중에는 응시할 수 있는 대상이 없습니다.",
    "you lack the energy to use your special gaze!": "특수한 시선 공격을 사용할 마력이 부족합니다!",
    "you gaze at no place in particular.": "특별히 정해진 곳 없이 허공을 응시했습니다.",
    "the fountain is not deep enough to hide in.": "분수가 몸을 숨길 만큼 깊지 않습니다.",
    "there is nothing to hide under here.": "이곳에는 밑에 숨을 만한 물건이 없습니다.",
    "there is nowhere to hide above you.": "머리 위에는 숨을 곳이 없습니다.",
    "there is nowhere to hide beneath you.": "발밑에는 숨을 곳이 없습니다.",
    "you concentrate but lack the energy to maintain doing so.": "정신을 집중했지만 유지할 마력이 부족합니다.",
    "you concentrate.": "정신을 집중했습니다.",
    "a wave of psychic energy pours out.": "강렬한 정신 에너지의 파동이 쏟아져 나왔습니다.",
    "your skin returns to its original form.": "피부가 원래의 모습으로 되돌아왔습니다.",
    "strangely, you feel better than before.": "이상하게도 전보다 컨디션이 더 좋아진 기분입니다.",

    // ===== potion.c =====
    "you wobble in the saddle.": "안장 위에서 비틀거렸습니다.",
    "you feel cured. what a relief!": "병이 말끔히 나았습니다. 정말 다행입니다!",
    "you feel much less nauseated now.": "이제 메스꺼움이 한결 가라앉았습니다.",
    "far out! everything is all cosmic again!": "끝내주는군요! 온 세상이 다시 우주빛 환각으로 물들었습니다!",
    "oh, bummer! everything is dark! help!": "아뿔싸! 눈앞이 온통 깜깜합니다! 살려주세요!",
    "you are frightened to death, and unable to move.": "극심한 공포에 질려 꼼짝도 할 수 없습니다.",
    "if you can't breathe air, how can you drink liquid?": "숨도 못 쉬는 상태에서 물약을 어떻게 마시겠습니까?",
    "do you know what lives in this water?": "이 물 속에 무엇이 살고 있는지 알고 계십니까?",
    "ulch! this makes you feel mediocre!": "우웩! 어쩐지 기분이 영 별로입니다!",
    "you perceive yourself...": "자신의 존재를 또렷이 감지했습니다...",
    "your awareness re-normalizes.": "감각이 다시 정상으로 돌아왔습니다.",
    "you feel quite proud of yourself.": "스스로가 꽤 자랑스럽게 느껴집니다.",
    "you feel full of dread.": "불길한 공포가 온몸을 휘감습니다.",
    "you pass out.": "정신을 잃고 쓰러졌습니다.",
    "you have an uneasy feeling...": "불안한 예감이 듭니다...",
    "you have an uneasy feeling.": "불안한 예감이 듭니다.",
    "for some reason, you feel your presence is known.": "어쩐지 누군가 당신의 존재를 눈치챈 듯한 기분이 듭니다.",
    "you can see through yourself, but you are visible!": "자신의 몸이 투명하게 비치지만 남들 눈에는 여전히 보입니다!",
    "you stiffen momentarily.": "잠시 몸이 뻣뻣하게 굳었습니다.",
    "you are motionlessly suspended.": "공중에 꼼짝없이 매달린 채 멈춰 있습니다.",
    "you yawn.": "하품이 나옵니다.",
    "you suddenly fall asleep!": "갑자기 깊은 잠에 빠져들었습니다!",
    "you feel lonely.": "외로운 기분이 듭니다.",
    "fortunately, you have been immunized.": "다행히 면역이 되어 있었습니다.",
    "you are shocked back to your senses!": "충격으로 정신이 번쩍 들었습니다!",
    "what a trippy feeling!": "정말 몽환적인 환각 기분입니다!",
    "your quickness feels very natural.": "빠른 움직임이 아주 자연스럽게 느껴집니다.",
    "you feel lackluster.": "기운이 빠지고 의욕이 사라졌습니다.",
    "crash!": "쨍그랑!",
    "you have a momentary vision.": "찰나의 환영이 눈앞을 스쳤습니다.",
    "you feel rather tired.": "제법 피곤함이 몰려옵니다.",
    "your knees seem more flexible now.": "이제 무릎이 한결 부드럽게 움직이는 것 같습니다.",
    "that is a potion bottle, not a klein bottle!": "그건 물약 병이지 클라인 병이 아닙니다!",
    "the towel soaks it up!": "수건이 물약을 흠뻑 빨아들였습니다!",
    "interesting...": "흥미롭군요...",
    "you smell acrid fumes.": "코를 찌르는 매캐한 연기가 맡아집니다.",
    "\"i am in your debt. i will grant one wish!\"": "\"은혜를 입었소. 소원을 하나 들어주겠소!\"",
    "\"thank you for freeing me!\"": "\"나를 풀어주어 고맙소!\"",
    "\"you freed me!\"": "\"당신이 나를 해방시켜 주었군!\"",
    "\"it is about time!\"": "\"이제야 나올 때가 됐군!\"",
    "\"you disturbed me, fool!\"": "\"감히 나를 방해하다니, 어리석은 놈!\"",
    "everything feels so boring now.": "이제 모든 것이 너무 지루하게 느껴집니다.",
    "oh wow! everything feels so cosmic!": "와! 모든 것이 너무나 우주적으로 느껴집니다!",
    "you are unable to hear anything.": "아무 소리도 들리지 않습니다.",

    // ===== read.c =====
    "you can't feel any braille writing.": "점자 글씨가 전혀 만져지지 않습니다.",
    "you break up the cookie and throw away the pieces.": "포춘 쿠키를 부숴 조각을 버렸습니다.",
    "it reads:": "다음과 같이 적혀 있습니다:",
    "you feel the embossed numbers:": "손끝으로 양각된 숫자가 만져집니다:",
    "you feel the embossed words:": "손끝으로 양각된 글자가 만져집니다:",
    "\"1 zorkmid. 857 gue. in frobs we trust.\"": "\"1 조크미드. 857 GUE. 우리는 프로브를 믿노라.\"",
    "you feel the engraved signature:": "손끝으로 새겨진 서명이 만져집니다:",
    "it is signed:": "다음과 같이 서명되어 있습니다:",
    "\"odin.\"": "\"오딘.\"",
    "the candy bar's wrapper is blank.": "초콜릿 바 포장지에는 아무것도 적혀 있지 않습니다.",
    "being so trippy, you screw up...": "환각 상태라 두루마리를 제대로 읽지 못하고 망쳤습니다...",
    "your marker seems permanently dried out.": "마법 마커가 완전히 말라버린 것 같습니다.",
    "your mind releases itself from mundane concerns.": "마음이 세속적인 근심에서 벗어납니다.",
    "as your mind turns inward on itself, you forget everything else.": "의식이 내면으로 향하면서 다른 모든 것을 잊어버렸습니다.",
    "thinking of maud you forget everything else.": "모드를 떠올리다가 다른 모든 것을 잊어버렸습니다.",
    "you hear rumbling.": "우르릉거리는 소리가 들립니다.",
    "wow! modern art.": "우와! 현대 예술이군요.",
    "that was a scroll of mail?": "방금 읽은 게 우편 두루마리였나요?",
    "you hear a clanging sound.": "금속이 부딪히는 쨍 소리가 들렸습니다.",
    "the ambient light seems dimmer.": "주변의 빛이 어두워진 것 같습니다.",
    "it seems even darker in here than before.": "이곳이 아까보다 훨씬 더 어두워진 것 같습니다.",
    "you are surrounded by darkness!": "칠흑 같은 어둠이 당신을 감쌌습니다!",
    "all such monsters are already nonexistent.": "그 종류의 몬스터는 이미 모두 멸종해 존재하지 않습니다.",
    "you aren't permitted to genocide such monsters.": "그 몬스터들은 멸종시킬 수 없습니다.",
    "a thunderous voice booms through the caverns:": "천둥 같은 목소리가 동굴 전체에 울려 퍼집니다:",
    "\"no, mortal! that will not be done.\"": "\"안 된다, 필멸자여! 그 일은 허락하지 않겠다.\"",
    "you are being punished for your misbehavior!": "불경한 행동에 대한 벌을 받고 있습니다!",
    "your iron ball gets heavier.": "발목의 쇠공이 더 무거워졌습니다.",
    "a ball and chain appears, then falls away.": "쇠공과 사슬이 나타났다가 곧장 떨어져 나갔습니다.",
    "ugh... someone cut the cheese.": "으악... 누가 지독한 방귀를 뀌었군요.",
    "try again (type * for random, esc to cancel).": "다시 시도하세요 (무작위는 *, 취소는 ESC).",

    // ===== spell.c =====
    "you hear a faint chime...": "희미한 종소리가 들려옵니다...",
    "vlad's doppelganger is amused.": "블라드의 도플갱어가 즐거워하고 있습니다.",
    "the invocation fails!": "소환 의식에 실패했습니다!",
    "at least one of your relics is cursed...": "지니고 있는 성물 중 적어도 하나가 저주받아 있습니다...",
    "you raised the dead!": "죽은 자들을 되살려 냈습니다!",
    "your ancestors are annoyed with you!": "조상님들이 당신에게 불쾌감을 드러냈습니다!",
    "the headstones in the cemetery begin to move!": "묘지의 비석들이 움직이기 시작했습니다!",
    "oh my! your name appears in the book!": "세상에! 마법서 안에 당신의 이름이 적혀 있습니다!",
    "you are too impaired to cast a spell.": "지금 상태가 너무 좋지 않아 마법을 시전할 수 없습니다.",
    "you are unable to chant the incantation.": "주문을 외울 수 없는 상태입니다.",
    "your arms are not free to cast!": "양팔이 자유롭지 않아 마법을 시전할 수 없습니다!",
    "that's enough tries.": "시도는 그쯤이면 충분합니다.",
    "you strain to recall the spell.": "마법을 떠올리려 애를 썼습니다.",
    "you have difficulty remembering the spell.": "그 마법이 잘 기억나지 않습니다.",
    "your knowledge of this spell is growing faint.": "이 마법에 대한 기억이 점차 희미해지고 있습니다.",
    "your recall of this spell is gradually fading.": "이 마법을 떠올리는 감각이 서서히 흐려지고 있습니다.",
    "you lack the strength to cast spells.": "마법을 시전할 기력이 부족합니다.",
    "you feel the amulet draining your energy away.": "아뮬렛이 당신의 마력을 빨아들이는 것이 느껴집니다.",
    "you fail to cast the spell correctly.": "마법을 제대로 시전하지 못했습니다.",
    "the magical energy is released!": "응축된 마력이 방출되었습니다!",
    "you're joking! in this weather?": "농담이시죠! 이런 날씨에 말입니까?",
    "you had better wait for the sun to come out.": "해가 뜰 때까지 기다리는 편이 좋겠습니다.",
    "where do you want to cast the spell?": "어디에 마법을 시전하시겠습니까?",
    "the spell dissipates over the distance!": "마법이 거리를 넘지 못하고 흩어져 사라졌습니다!",
    "the spell is cut short!": "마법이 도중에 끊겼습니다!",
    "your mind fails to lock onto that location!": "정신이 그 위치에 고정되지 못했습니다!",
    "you didn't know any spells.": "알고 있는 마법이 하나도 없었습니다.",
    "spells:": "마법 목록:",

    // ===== timeout.c =====
    "you land.": "바닥에 착지했습니다.",
    "your temporary ability to survive burning has ended.": "화염을 견디는 일시적인 능력이 끝났습니다.",
    "your temporary ability to walk on liquid has ended.": "액체 위를 걷는 일시적인 능력이 끝났습니다.",
    "you feel hemmed in again.": "다시 사방이 막힌 답답함이 느껴집니다.",
    "you make a lot of noise!": "큰 소음을 내고 말았습니다!",
    "\"gleep!\"": "\"글립!\"",
    "you lose your balance.": "균형을 잃었습니다.",
    "you flounder.": "허우적거렸습니다.",
    "you stumble.": "발을 헛디뎌 비틀거렸습니다.",
    "you let go of the reins.": "고삐를 놓치고 말았습니다.",
    "you bang into the saddle-horn.": "안장 앞머리에 세게 부딪혔습니다.",
    "you slide to one side of the saddle.": "안장 한쪽으로 미끄러졌습니다.",
    "your lantern is getting dim.": "랜턴의 불빛이 어두워지고 있습니다.",
    "batteries have not been invented yet.": "배터리는 아직 발명되지 않았습니다.",
    "you see a lantern getting dim.": "랜턴 불빛이 어두워지는 것이 보입니다.",
    "you see a burning potion of oil go out.": "타오르던 기름 물약의 불이 꺼지는 것이 보입니다.",
    "you see a lantern run out of power.": "랜턴의 연료가 다 떨어져 꺼지는 것이 보입니다.",
    "kaboom!!! boom!! boom!!": "콰광!!! 쾅!! 쾅!!",
    "you hear a rumbling noise.": "우르릉거리는 진동 소리가 들립니다.",

    // ===== zap.c =====
    "boing!": "통!",
    "a huge hole opens up...": "거대한 구멍이 뚫렸습니다...",
    "you feel a sudden rush of air!": "갑작스러운 공기의 소용돌이가 느껴졌습니다!",
    "a corpse is resuscitated.": "시체가 되살아났습니다.",
    "you shudder in dread.": "섬뜩한 공포에 몸서리쳤습니다.",
    "you smell the odor of meat.": "고기 냄새가 풍겨옵니다.",
    "you smell a delicious smell.": "맛있는 냄새가 풍겨옵니다.",
    "you hear a crumbling sound.": "무너져 부서지는 소리가 들렸습니다.",
    "the statue shatters.": "석상이 산산조각 났습니다.",
    "you hear a defibrillator.": "제세동기 작동음이 들렸습니다.",
    "you wrest one last charge from the worn-out wand.": "다 닳아빠진 마법봉에서 마지막 충전 횟수 하나를 쥐어짜 냈습니다.",
    "unfortunately, nothing happens.": "유감스럽게도 아무 일도 일어나지 않았습니다.",
    "you aren't able to zap anything in your current form.": "현재 변신한 모습으로는 마법봉을 휘두를 수 없습니다.",
    "you shock yourself!": "스스로 전격에 감전되었습니다!",
    "you zap yourself, but seem unharmed.": "자신에게 마법봉을 겨눴지만 다치지 않은 것 같습니다.",
    "you explode a fireball on top of yourself!": "자신의 머리 위에서 화염구를 터뜨려 버렸습니다!",
    "you feel rather warm.": "몸이 제법 따뜻해졌습니다.",
    "you've set yourself afire!": "자신의 몸에 불을 붙여 버렸습니다!",
    "you feel a little chill.": "약간의 한기가 느껴졌습니다.",
    "you imitate a popsicle!": "얼음 막대처럼 꽁꽁 얼어붙었습니다!",
    "the missiles bounce!": "마법 화살이 튕겨 나갔습니다!",
    "idiot! you've shot yourself!": "바보 같으니! 자기 자신을 쏘고 말았습니다!",
    "you don't feel sleepy!": "전혀 졸리지 않습니다!",
    "your amulet grows hot for a moment, then cools.": "아뮬렛이 잠시 뜨거워졌다가 곧 식었습니다.",
    "your probe reveals nothing.": "탐지 마법봉에 아무것도 잡히지 않았습니다.",
    "the stairs seem to ripple momentarily.": "계단이 잠시 물결치듯 일렁였습니다.",
    "there's a trapdoor beneath you; it shatters.": "발밑에 숨겨진 함정문이 있었으나 산산조각 났습니다.",
    "the trapdoor beneath you shatters.": "발밑의 함정문이 산산조각 났습니다.",
    "a trapdoor appears beneath you.": "발밑에 함정문이 나타났습니다.",
    "you feel shuddering vibrations.": "몸이 떨릴 정도의 진동이 느껴졌습니다.",
    "probing reveals a secret door.": "탐지 결과 숨겨진 비밀 문이 드러났습니다.",
    "probing exposes a secret corridor.": "탐지 결과 숨겨진 비밀 통로가 드러났습니다.",
    "you skillfully catch the boomerang.": "부메랑을 능숙하게 받아냈습니다.",
    "klonk!": "깡!",
    "the missiles bounce off!": "마법 화살이 튕겨 나갔습니다!",
    "you don't feel hot!": "전혀 뜨겁지 않습니다!",
    "you don't feel cold.": "전혀 춥지 않습니다.",
    "you don't feel sleepy.": "전혀 졸리지 않습니다.",
    "you are not disintegrated.": "분해 광선에 당하지 않았습니다.",
    "you seem unaffected.": "아무런 영향도 받지 않은 것 같습니다.",
    "you aren't affected.": "아무런 영향도 받지 않았습니다.",
    "it seems even stronger than before.": "전보다 훨씬 더 강해진 것 같습니다.",
    "for some reason you are not affected.": "어째서인지 아무런 영향도 받지 않았습니다.",
    "a web bursts into flames!": "거미줄이 화염에 휩싸여 타올랐습니다!",
    "steam billows from the fountain.": "분수에서 증기가 뭉게뭉게 피어오릅니다.",
    "you hear a soft crackling.": "부드러운 지직거리는 소리가 들립니다.",
    "you hear a crackling sound.": "지직거리는 소리가 들립니다.",
    "you pass through the now-solid rock.": "이제 단단히 굳은 바위를 그대로 통과했습니다.",
    "you are firmly stuck in the cooling rock.": "식어 굳어가는 바위 속에 단단히 갇혀 버렸습니다.",
    "the door remains intact.": "문은 멀쩡히 버텼습니다.",
    "you feel vibrations.": "진동이 느껴집니다.",
    "you feel guilty about damaging such a historic statue.": "이토록 유서 깊은 석상을 손상시켜 죄책감이 듭니다.",
    "you aren't hurt!": "다치지 않았습니다!",
    "nothing fitting that description exists in the game.": "그 설명에 해당하는 것은 이 게임에 존재하지 않습니다.",
    "the iron bars corrode away.": "철창이 부식되어 녹아 없어졌습니다.",
    "the iron bars melt.": "철창이 녹아내렸습니다.",
  },

  patterns: [
    // =========================================================================
    // 1. artifact.c (specific patterns first)
    // =========================================================================
    [
      /^You are blasted by (.+?)(?:'s)? power!$/i,
      (m, tr) => `${translateEntKo(m[1], tr)}의 강력한 힘에 강타당했습니다!`,
    ],
    [
      /^(.+?)\s+evades?\s+your grasp!$/i,
      "{1:ent:이/가} 당신의 손아귀를 빠져나갔습니다!",
    ],
    [
      /^(.+?)\s+your grasp!$/i,
      "{1:ent:이/가} 당신의 손아귀를 빠져나갔습니다!",
    ],
    [
      /^(.+?)\s+(?:is|are)\s+beyond your control!$/i,
      "{1:ent:은/는} 당신의 통제를 벗어났습니다!",
    ],
    [
      /^(.+?)\s+beyond your control!$/i,
      "{1:ent:은/는} 당신의 통제를 벗어났습니다!",
    ],
    [
      /^The magic-absorbing blade (\S+)\s+(.+?)!$/i,
      (m, tr) => `마력 흡수 검이 ${tr.withJosa(translateEntKo(m[2], tr), "을/를")} ${translateActionVerbKo(m[1])}!`,
    ],
    [
      /^You release (.+?)!$/i,
      "{1:ent:을/를} 놓아주었습니다!",
    ],
    [
      /^The (.+?) is insightful\.$/i,
      "{1:item:이/가} 통찰력을 발휘합니다.",
    ],
    [
      /^The fiery blade (vaporizes part of|\S+)\s+(.+?)([.!a]?)$/i,
      (m, tr) => {
        const verb = translateActionVerbKo(m[1]);
        const target = translateEntKo(m[2], tr);
        return `불타는 검이 ${tr.withJosa(target, "을/를")} ${verb}!`;
      },
    ],
    [
      /^The ice-cold blade (\S+)\s+(.+?)([.!a]?)$/i,
      (m, tr) => {
        const verb = translateActionVerbKo(m[1]);
        const target = translateEntKo(m[2], tr);
        return `얼음처럼 차가운 검이 ${tr.withJosa(target, "을/를")} ${verb}!`;
      },
    ],
    [
      /^The massive hammer hits(.*?)\s+(.+?)([.!a]?)$/i,
      (m, tr) => {
        const extra = (m[1] || "").trim();
        const target = translateEntKo(m[2], tr);
        if (/lightning/i.test(extra)) {
          return `거대한 망치가 명중했습니다! 번개가 ${tr.withJosa(target, "을/를")} 내리쳤습니다!`;
        }
        return `거대한 망치가 ${tr.withJosa(target, "을/를")} 강타했습니다!`;
      },
    ],
    [
      /^The imaginary widget hits(.*?)\s+(.+?)([.!a]?)$/i,
      (m, tr) => `상상의 장치가 ${tr.withJosa(translateEntKo(m[2], tr), "을/를")} 강타했습니다!`,
    ],
    [
      /^You slice (.+?) wide open!$/i,
      "{1:mon:을/를} 크게 베어 갈랐습니다!",
    ],
    [
      /^You slice deeply into (.+?)!$/i,
      "{1:mon:을/를} 깊숙이 베었습니다!",
    ],
    [
      /^(.+?) cuts deeply into you!$/i,
      "{1:ent:이/가} 당신을 깊숙이 베었습니다!",
    ],
    [
      /^(.+?) cuts you in half!$/i,
      "{1:ent:이/가} 당신을 두 동강 냈습니다!",
    ],
    [
      /^(.+?) cuts deeply into (.+?)!$/i,
      "{1:ent:이/가} {2:mon:을/를} 깊숙이 베었습니다!",
    ],
    [
      /^(.+?) cuts (.+?) in half!$/i,
      "{1:ent:이/가} {2:mon:을/를} 두 동강 냈습니다!",
    ],
    [
      /^Somehow, you miss (.+?) wildly\.$/i,
      "어째서인지 {1:mon:을/를} 크게 빗맞혔습니다.",
    ],
    [
      /^Somehow, (.+?) misses you wildly\.$/i,
      "어째서인지 {1:mon:이/가} 당신을 크게 빗맞혔습니다.",
    ],
    [
      /^Somehow, (.+?) misses wildly\.$/i,
      "어째서인지 {1:mon:이/가} 크게 빗맞혔습니다.",
    ],
    [
      /^(.+?) slices through your (.+?)\.$/i,
      "{1:ent:이/가} 당신의 {2:body:을/를} 단칼에 베어 넘겼습니다.",
    ],
    [
      /^(.+?) slices through (.+?)\s+(\S+)\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} ${translatePossessiveSubjectKo(m[2], tr)} ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} 단칼에 베어 넘겼습니다.`,
    ],
    [
      /^The (.+?) blade draws the (.+?) from (.+?)!$/i,
      (m, tr) => `${translateTokenKo(m[1], tr)} 검날이 ${translateEntKo(m[3], tr)}에게서 ${tr.withJosa(translateTokenKo(m[2], tr), "을/를")} 빨아들였습니다!`,
    ],
    [
      /^(.+?) draws the (.+?) from (.+?)!$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} ${translateEntKo(m[3], tr)}에게서 ${tr.withJosa(translateTokenKo(m[2], tr), "을/를")} 빨아들였습니다!`,
    ],
    [
      /^You feel an? (.+?) drain your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 당신의 ${tr.withJosa(translateTokenKo(m[2], tr), "을/를")} 빨아들이는 것이 느껴집니다!`,
    ],
    [
      /^The (.+?) blade drains your (.+?)!$/i,
      (m, tr) => `${translateTokenKo(m[1], tr)} 검날이 당신의 ${tr.withJosa(translateTokenKo(m[2], tr), "을/를")} 빨아들였습니다!`,
    ],
    [
      /^(.+?) drains your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 당신의 ${tr.withJosa(translateTokenKo(m[2], tr), "을/를")} 빨아들였습니다!`,
    ],
    [
      /^You feel (.+?)?\s*better\.$/i,
      (m, tr) => {
        const mod = (m[1] || "").trim();
        if (!mod || /dagger/i.test(mod)) return "기분이 한결 나아졌습니다.";
        return `기분이 ${translateTokenKo(mod, tr)} 나아졌습니다.`;
      },
    ],
    [
      /^(.+?) in a cloud of brimstone!$/i,
      (m, tr) => {
        const clean = m[1].replace(/\b(?:vanish(?:es)?|disappears?)\b/gi, "").trim();
        return `${tr.withJosa(translateEntKo(clean, tr), "이/가")} 유황 연기 구름 속으로 사라졌습니다!`;
      },
    ],
    [
      /^You feel that (.+?)\s+(?:is|are|\S+)\s+ignoring you\.$/i,
      "{1:ent:이/가} 당신을 무시하고 있는 것 같습니다.",
    ],
    [
      /^Your body takes on a (.+?) transparency\.\.\.$/i,
      (m, tr) => `몸이 ${translateTokenKo(m[1], tr)} 투명해지기 시작합니다...`,
    ],
    [
      /^(.+?) stops (\S+)\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} ${translateTokenKo(m[2], tr)} 동작을 멈췄습니다.`,
    ],
    [
      /^You can't handle (.+?)!$/i,
      "{1:ent:을/를} 감당할 수 없습니다!",
    ],
    [
      /^The Key feels (.+?)([.!a]?)$/i,
      (m, tr) => {
        const key = m[1].trim().toLowerCase();
        const punct = m[2] === "!" ? "!" : ".";
        return `열쇠가 ${KEY_HEAT_KO[key] || translateTokenKo(m[1], tr)} 느껴집니다${punct}`;
      },
    ],

    // =========================================================================
    // 2. attrib.c
    // =========================================================================
    [
      /^You're (.+?) as (.+?) as you can get\.$/i,
      (m, tr) => `당신은 이미 더 이상 ${translateTokenKo(m[2], tr)} 상태가 될 수 없는 한계에 도달했습니다.`,
    ],
    [
      /^Your innate (.+?) has (.+?)\.$/i,
      (m, tr) => `타고난 ${tr.withJosa(translateTokenKo(m[1], tr), "이/가")} ${translateTokenKo(m[2], tr)}.`,
    ],
    [
      /^(.+?) poisoned!$/i,
      (m, tr) => {
        const clean = m[1].replace(/\b(?:is|are|was|were|looks?|feels?|gets?)\b/gi, "").trim();
        return `${tr.withJosa(translateEntKo(clean, tr), "이/가")} 독에 중독되었습니다!`;
      },
    ],
    [
      /^You feel less (.+?) now\.$/i,
      (m, tr) => `이제 덜 ${translateTokenKo(m[1], tr)} 기분이 듭니다.`,
    ],
    [
      /^You feel less (.+?)!$/i,
      (m, tr) => `전보다 덜 ${translateTokenKo(m[1], tr)} 기분이 듭니다!`,
    ],
    [
      /^You have a (.+?)?sense of a new direction\.$/i,
      "새로운 방향을 향한 감각이 깨어났습니다.",
    ],
    [
      /^Your mind oscillates (.+?)\.$/i,
      (m, tr) => `정신이 ${translateTokenKo(m[1], tr)} 요동쳤습니다.`,
    ],
    [
      /^Your mind is (.+?)\.$/i,
      (m, tr) => `정신이 ${translateTokenKo(m[1], tr)} 상태입니다.`,
    ],

    // =========================================================================
    // 3. eat.c
    // =========================================================================
    [
      /^You choke over your (.+?)\.$/i,
      (m, tr) => {
        const fw = FOODWORD_KO[m[1].trim().toLowerCase()] || translateEntKo(m[1], tr);
        return `${tr.withJosa(fw, "을/를")} 먹다 목에 걸렸습니다.`;
      },
    ],
    [
      /^You finish (\S+)\s+(.+?)\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[2], tr), "을/를")} 다 먹었습니다.`,
    ],
    [
      /^(.+?) brain is unharmed\.$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 뇌는 무사합니다.`,
    ],
    [
      /^You eat (.+?) brain!$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 뇌를 파먹었습니다!`,
    ],
    [
      /^(.+?) brain is eaten!$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 뇌가 파먹혔습니다!`,
    ],
    [
      /^(.+?) turns to stone!$/i,
      "{1:mon:이/가} 돌로 변해 석화되었습니다!",
    ],
    [
      /^(.+?) doesn't notice\.$/i,
      "{1:mon:은/는} 눈치채지 못했습니다.",
    ],
    [
      /^(.+?) last thought fades away\.\.\.$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 마지막 의식이 사라져 갑니다...`,
    ],
    [
      /^You can't resist the temptation to mimic (.+?)\.$/i,
      "{1:ent:을/를} 흉내 내고 싶은 유혹을 참을 수 없습니다.",
    ],
    [
      /^It's full of (.+?)\.$/i,
      "{1:ent:이/가} 가득 들어 있습니다.",
    ],
    [
      /^It smells like (.+?)\.$/i,
      "{1:ent} 냄새가 납니다.",
    ],
    [
      /^You consume (rotten|homemade|soup made from|french fried|pickled|boiled|smoked|dried|deep fried|szechuan|broiled|stir fried|sauteed|candied|pureed) (.+?)\.$/i,
      (m, tr) => {
        const key = m[1].toLowerCase();
        const mon = tr.mon(m[2]);
        const dish = key === "soup made from" ? `${mon} 수프` : `${TINTXT_KO[key]} ${mon}`;
        return `${tr.withJosa(dish, "을/를")} 먹어 치웠습니다.`;
      },
    ],
    [
      /^You consume (.+?)\.$/i,
      "{1:item:을/를} 먹어 치웠습니다.",
    ],
    [
      /^Eating (.+?) food made your (.+?)\s+(very|even more)\s+slippery\.$/i,
      (m, tr) => {
        const prep = TINTXT_KO[m[1].trim().toLowerCase()] || translateTokenKo(m[1], tr);
        const partRaw = m[2].trim();
        const part = /^gloves$/i.test(partRaw) ? "장갑" : translateBodyPartKo(partRaw);
        const deg = /^even/i.test(m[3]) ? "훨씬 더" : "매우";
        return `${prep} 음식을 먹어 ${tr.withJosa(part, "이/가")} ${deg} 미끄러워졌습니다.`;
      },
    ],
    [
      /^Eating (.+?) food made your (.+?) slippery\.$/i,
      (m, tr) => `${TINTXT_KO[m[1].trim().toLowerCase()] || translateTokenKo(m[1], tr)} 음식을 먹어 ${tr.withJosa(translateBodyPartKo(m[2]), "이/가")} 미끄러워졌습니다.`,
    ],
    [
      /^It contains some decaying(.*?) substance\.$/i,
      "부패해 가는 정체불명의 물질이 들어 있습니다.",
    ],
    [
      /^This makes you feel like (.+?)!$/i,
      "{1:ent:이/가} 된 듯한 기분이 듭니다!",
    ],
    [
      /^Using (.+?) you try to open the tin\.$/i,
      "{1:item:을/를} 사용해 통조림을 열려고 시도합니다.",
    ],
    [
      /^The tin slips from your (.+?)\.$/i,
      "통조림이 당신의 {1:body}에서 미끄러졌습니다.",
    ],
    [
      /^Blecch!\s+(.+?)!$/i,
      (m, tr) => `우웩! 정말 고약한 ${translateTokenKo(m[1], tr)}입니다!`,
    ],
    [
      /^You feel rather (.+?)-ish\.$/i,
      (m, tr) => `어쩐지 ${translateEntKo(m[1], tr)} 같은 기분이 듭니다.`,
    ],
    [
      /^You feel rather (.+?)\.$/i,
      (m, tr) => `제법 ${translateTokenKo(m[1], tr)} 기분이 듭니다.`,
    ],
    [
      /^The world spins and (.+?)\.$/i,
      "세상이 빙글빙글 돌며 중심을 잃고 쓰러졌습니다.",
    ],
    [
      /^This tastes like (.+?)!$/i,
      "{1:ent} 맛이 납니다!",
    ],
    [
      /^This tastes like (.+?)\.$/i,
      "{1:ent} 맛이 납니다.",
    ],
    [
      /^This tastes (.+?)[.!]*$/i,
      (m, tr) => `${translateTokenKo(m[1], tr)} 맛이 납니다.`,
    ],
    [
      /^This satiates your (.+?)!$/i,
      (m, tr) => `${tr.withJosa(translateTokenKo(m[1], tr), "이/가")} 만족스럽게 채워졌습니다!`,
    ],
    [
      /^My, this is a (.+?)!$/i,
      (m, tr) => `어머나, 정말 ${translateTokenKo(m[1], tr)}입니다!`,
    ],
    [
      /^(.+?) -- core dumped\.$/i,
      (m) => {
        const err = m[1].trim();
        if (/segmentation fault/i.test(err)) return "세그멘테이션 오류 -- 코어 덤프됨.";
        if (/bus error/i.test(err)) return "버스 오류 -- 코어 덤프됨.";
        return `${err} -- 코어 덤프됨.`;
      },
    ],
    [
      /^(?!This book is so dull\b)(?!This .+ creature is called\b)(?!This message is from\b)This (.+?) is (.+?)[.!]*$/i,
      (m, tr) => `이 ${tr.withJosa(translateEntKo(m[1], tr), "은/는")} ${translateTokenKo(m[2], tr)} 상태입니다.`,
    ],
    [
      /^Magic spreads through your body as you digest the (.+?)\.$/i,
      "{1:ent:을/를} 소화하자 마력이 온몸으로 퍼져 나갑니다.",
    ],
    [
      /^You are suddenly very (.+?)!$/i,
      (m, tr) => `갑자기 매우 ${translateTokenKo(m[1], tr)} 상태가 되었습니다!`,
    ],
    [
      /^Yuck([.!a]?)$/i,
      "우웩!",
    ],
    [
      /^Yum([.!a]?)$/i,
      "음, 맛있군요!",
    ],
    [
      /^Your (.+?) stops tingling and your sense of smell returns to normal\.$/i,
      "{1:body}의 저릿함이 가라앉고 후각이 정상으로 돌아왔습니다.",
    ],
    [
      /^You can't eat (.+?) you're wearing\.$/i,
      "착용 중인 {1:item:은/는} 먹을 수 없습니다.",
    ],
    [
      /^Ulch - that (.+?) was rustproofed!$/i,
      "우웩, 그 {1:item:은/는} 녹 방지 처리가 되어 있었습니다!",
    ],
    [
      /^You spit (.+?) out onto the (.+?)\.$/i,
      "{1:ent:을/를} {2:terr} 위로 뱉어냈습니다.",
    ],
    [
      /^You spit out (.+?)\.$/i,
      "{1:ent:을/를} 뱉어냈습니다.",
    ],
    [
      /^You (.+?) your meal\.$/i,
      (m) => {
        const v = m[1].trim().toLowerCase();
        if (/stop|interrupt/.test(v)) return "식사를 중단했습니다.";
        if (/resume|continue/.test(v)) return "식사를 다시 이어갑니다.";
        if (/finish/.test(v)) return "식사를 마쳤습니다.";
        return "식사 동작을 조정했습니다.";
      },
    ],
    [
      /^You (.+?) weak\.$/i,
      (m) => {
        const v = m[1].trim().toLowerCase();
        if (/still/.test(v)) return "여전히 기운이 빠져 허약한 상태입니다.";
        if (/beginning/.test(v)) return "슬슬 기운이 빠지기 시작합니다.";
        return "기운이 빠져 허약해졌습니다.";
      },
    ],
    [
      /^(.+?) but you (.+?) eat them\.$/i,
      "먹고 싶지만 먹을 수 없는 상태입니다.",
    ],
    [
      /^You can't (\S+) that!$/i,
      (m) => {
        const v = m[1].trim().toLowerCase();
        if (v === "eat" || v === "swallow" || v === "digest") return "그것은 먹을 수 없습니다!";
        if (v === "drink" || v === "quaff") return "그것은 마실 수 없습니다!";
        if (v === "read") return "그것은 읽을 수 없습니다!";
        return "그렇게 할 수 없습니다!";
      },
    ],
    [
      /^Your (.+?) heaves convulsively!$/i,
      "{1:body:이/가} 경련하듯 격하게 요동칩니다!",
    ],

    // =========================================================================
    // 4. exper.c
    // =========================================================================
    [
      /^Welcome (.*?)to experience level (\d+)\.$/i,
      (m) => {
        const back = /back/i.test(m[1] || "") ? "다시 " : "";
        return `경험치 레벨 ${m[2]}에 ${back}도달하신 것을 환영합니다.`;
      },
    ],
    [
      /^(Welcome(?: back)? to|Goodbye|Farewell|You (?:reach|drop to|advance to)) (?:experience )?level (\d+)\.$/i,
      (m) => {
        const s = m[1].trim();
        if (/goodbye|farewell|drop/i.test(s)) return `레벨 ${m[2]}에서 내려왔습니다.`;
        return `레벨 ${m[2]}에 도달했습니다.`;
      },
    ],

    // =========================================================================
    // 5. music.c
    // =========================================================================
    [
      /^You notice (.+?), swaying with the music\.$/i,
      "{1:mon:이/가} 음악에 맞춰 몸을 흔드는 것을 눈치챘습니다.",
    ],
    [
      /^(.+?) freezes, then sways with the music(.*?)\.$/i,
      "{1:mon:이/가} 동작을 멈추더니 음악에 맞춰 몸을 흔듭니다.",
    ],
    [
      /^(.+?) listens cheerfully to the music, then seems quieter\.$/i,
      "{1:mon:이/가} 즐겁게 음악을 듣더니 한결 얌전해진 것 같습니다.",
    ],
    [
      /^(.+?) is now ready for battle!$/i,
      "{1:mon:이/가} 이제 전투 태세를 갖추었습니다!",
    ],
    [
      /^(.+?) the rattle of battle gear being readied\.$/i,
      "전투 장비를 갖추는 철커덕거리는 소리가 들립니다.",
    ],
    [
      /^KADOOM! The boulder falls into a chasm(.*?)!$/i,
      "콰광! 바위가 심연 속으로 굴러 떨어졌습니다!",
    ],
    [
      /^(.+?) falls into a chasm!$/i,
      "{1:ent:이/가} 심연 속으로 떨어졌습니다!",
    ],
    [
      /^(.+?) is shaken loose from the ceiling!$/i,
      "{1:ent:이/가} 진동에 흔들려 천장에서 떨어져 내렸습니다!",
    ],
    [
      /^The fountain falls(.*?)\.$/i,
      "분수가 무너져 떨어졌습니다.",
    ],
    [
      /^The kitchen sink falls(.*?)\.$/i,
      "세면대가 무너져 떨어졌습니다.",
    ],
    [
      /^The (.+?) altar falls(.*?)\.$/i,
      "{1:ent} 제단이 무너져 떨어졌습니다.",
    ],
    [
      /^The headstone topples(.*?)\.$/i,
      "묘비가 쓰러졌습니다.",
    ],
    [
      /^The throne falls(.*?)\.$/i,
      "왕좌가 무너져 떨어졌습니다.",
    ],
    [
      /^You start playing (.+?)\.$/i,
      "{1:item:을/를} 연주하기 시작했습니다.",
    ],
    [
      /^You (.*?)produce (.+?) music\.$/i,
      (m, tr) => `${translateTokenKo(m[2], tr)} 음악을 연주해 냈습니다.`,
    ],
    [
      /^A (.+?) blasts out of the horn!$/i,
      "뿔피리에서 {1:ent:이/가} 쏟아져 나왔습니다!",
    ],
    [
      /^You produce a frightful, grave(.*?) sound\.$/i,
      "섬뜩하고 장중한 소리를 울려 퍼뜨렸습니다.",
    ],
    [
      /^You extract a loud(.*?) noise from (.+?)\.$/i,
      "{2:item}에서 요란한 소음을 끌어냈습니다.",
    ],
    [
      /^(.+?) very attractive(.*?) music\.$/i,
      "매우 매혹적인 음악 선율이 울려 퍼졌습니다.",
    ],
    [
      /^The entire (.+?) is shaking around you!$/i,
      (m, tr) => `주변의 ${translateTokenKo(m[1], tr)} 전체가 크게 흔들리고 있습니다!`,
    ],
    [
      /^You beat a (.*?)deafening row!$/i,
      "귀청이 터질 듯한 요란한 북소리를 울렸습니다!",
    ],
    [
      /^You are incapable of playing (.+?)\.$/i,
      "{1:item:은/는} 연주할 수 없습니다.",
    ],
    [
      /^You hear (\d+) tumbler\S* click and (\d+) gear\S* turn\.$/i,
      "자물쇠 핀 {1:num}개가 딸깍거리고 톱니바퀴 {2:num}개가 돌아가는 소리가 들렸습니다.",
    ],
    [
      /^You hear (\d+) tumbler\S* click\.$/i,
      "자물쇠 핀 {1:num}개가 딸깍거리는 소리가 들렸습니다.",
    ],
    [
      /^You hear (\d+) gear\S* turn\.$/i,
      "톱니바퀴 {1:num}개가 돌아가는 소리가 들렸습니다.",
    ],

    // =========================================================================
    // 6. polyself.c
    // =========================================================================
    [
      /^You can't polymorph into (.+?)\.$/i,
      "{1:mon:으로/로}는 변신할 수 없습니다.",
    ],
    [
      /^Your (.+?) reverts to scales as you merge with them\.$/i,
      "{1:item:이/가} 비늘로 되돌아가며 몸과 융합되었습니다.",
    ],
    [
      /^(.+?) can no longer contain you\.$/i,
      "{1:mon:이/가} 더 이상 당신을 가두어 둘 수 없습니다.",
    ],
    [
      /^(.+?) loses its grip on you\.$/i,
      "{1:mon:이/가} 당신을 붙잡던 힘을 놓쳤습니다.",
    ],
    [
      /^(.+?) touch (.+?)\.$/i,
      "{1:ent:이/가} {2:ent}에 닿았습니다.",
    ],
    [
      /^The (.+?) now feels soothing\.$/i,
      "이제 {1:terr:이/가} 오히려 기분 좋게 느껴집니다.",
    ],
    [
      /^You are no longer stuck in the (.+?)\.$/i,
      "더 이상 {1:terr}에 갇혀 있지 않습니다.",
    ],
    [
      /^Your (.+?) tears apart!$/i,
      "{1:item:이/가} 갈기갈기 찢어졌습니다!",
    ],
    [
      /^The knot on your (.+?) is pulled apart!$/i,
      "{1:item}의 매듭이 풀려 터졌습니다!",
    ],
    [
      /^The clasp on your (.+?) breaks open!$/i,
      "{1:item}의 걸쇠가 부러지며 열렸습니다!",
    ],
    [
      /^Your (.+?) falls, unsupported!$/i,
      "{1:item:이/가} 지탱되지 못하고 바닥으로 떨어졌습니다!",
    ],
    [
      /^You shrink out of your (.+?)!$/i,
      "몸이 작아져 {1:item}에서 빠져나왔습니다!",
    ],
    [
      /^Your (.+?) falls to the (.+?)!$/i,
      "{1:item:이/가} {2:terr:으로/로} 떨어졌습니다!",
    ],
    [
      /^You drop your gloves(.*?)!$/i,
      "장갑을 떨어뜨렸습니다!",
    ],
    [
      /^Your boots (\S+) off your feet!$/i,
      "장화가 발에서 벗겨져 떨어졌습니다!",
    ],
    [
      /^Your (.+?) (\S+) through (.+?)\.$/i,
      "{1:item:이/가} {3:ent:을/를} 통과해 빠져나갔습니다.",
    ],
    [
      /^Your (.+?) (\S+) off!$/i,
      "{1:item:이/가} 벗겨져 떨어졌습니다!",
    ],
    [
      /^Your (.+?) (\S+) your (.+?)!$/i,
      (m, tr) => `당신의 ${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 당신의 ${tr.withJosa(translateBodyPartKo(m[3]), "을/를")} ${translateActionVerbKo(m[2])}!`,
    ],
    [
      /^You find you must (.+?)!$/i,
      "몸의 변화 때문에 장비를 내려놓아야 했습니다!",
    ],
    [
      /^You and (.+?) return gently to the (.+?)\.$/i,
      "당신과 {1:mon:은/는} 부드럽게 {2:terr:으로/로} 내려앉았습니다.",
    ],
    [
      /^The ball and chain are buried firmly in the (.+?)\.$/i,
      "쇠공과 사슬이 {1:terr} 속에 단단히 파묻혔습니다.",
    ],
    [
      /^You must be on (.+?) ground to spin a web\.$/i,
      (m, tr) => `거미줄을 치려면 ${translateTokenKo(m[1], tr)} 땅 위에 있어야 합니다.`,
    ],
    [
      /^You release web fluid inside (.+?)\.$/i,
      "{1:ent} 내부에 거미줄 점액을 내뿜었습니다.",
    ],
    [
      /^The web (.*?)is swept away!$/i,
      "거미줄이 휩쓸려 사라졌습니다!",
    ],
    [
      /^The web dissolves into (.+?)\.$/i,
      "거미줄이 {1:terr} 속으로 녹아 사라졌습니다.",
    ],
    [
      /^You web over the (.+?)\.$/i,
      "{1:terr} 위를 거미줄로 덮었습니다.",
    ],
    [
      /^Your web fails to impede access to the (.+?)\.$/i,
      (m, tr) => {
        const low = m[1].trim().toLowerCase();
        const dest = low === "stairs" ? "계단" : low === "ladder" ? "사다리" : translateEntKo(m[1], tr);
        return `거미줄이 ${dest} 쪽 통행을 막지 못했습니다.`;
      },
    ],
    [
      /^(.+?) seems not to notice your gaze\.$/i,
      "{1:mon:은/는} 당신의 시선을 눈치채지 못한 것 같습니다.",
    ],
    [
      /^You can't see where to gaze at (.+?)\.$/i,
      "{1:mon:을/를} 어디로 응시해야 할지 보이지 않습니다.",
    ],
    [
      /^You avoid gazing at (.+?)\.$/i,
      "{1:mon:을/를} 응시하지 않도록 시선을 피했습니다.",
    ],
    [
      /^Your gaze confuses (.+?)!$/i,
      "당신의 시선이 {1:mon:을/를} 혼란에 빠뜨렸습니다!",
    ],
    [
      /^(.+?) is getting more and more confused\.$/i,
      "{1:mon:이/가} 점점 더 심하게 혼란스러워하고 있습니다.",
    ],
    [
      /^You attack (.+?) with a fiery gaze!$/i,
      "불타는 시선으로 {1:mon:을/를} 공격했습니다!",
    ],
    [
      /^The fire doesn't burn (.+?)!$/i,
      "불길이 {1:mon:을/를} 태우지 못했습니다!",
    ],
    [
      /^You are frozen by (.+?) gaze!$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 시선에 얼어붙었습니다!`,
    ],
    [
      /^You stiffen momentarily under (.+?) gaze\.$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 시선 아래 잠시 몸이 굳었습니다.`,
    ],
    [
      /^Gazing at the awake (.+?) is not a very good idea\.$/i,
      "깨어 있는 {1:mon:을/를} 응시하는 것은 좋은 생각이 아닙니다.",
    ],
    [
      /^You can't hide while you're (.+?)\.$/i,
      (m, tr) => `${translateTokenKo(m[1], tr)} 상태에서는 숨을 수 없습니다.`,
    ],
    [
      /^There is no (.+?) to hide in here\.$/i,
      "이곳에는 몸을 숨길 {1:terr:이/가} 없습니다.",
    ],
    [
      /^Hiding under (.+?) is a fatal mistake\.\.\.$/i,
      "{1:ent} 아래에 숨는 것은 치명적인 실수입니다...",
    ],
    [
      /^You transform into (.+?)\.$/i,
      "{1:mon:으로/로} 변신했습니다.",
    ],
    [
      /^(.+?) is no longer in your clutches\.$/i,
      "{1:mon:이/가} 더 이상 당신의 손아귀에 잡혀 있지 않습니다.",
    ],

    // =========================================================================
    // 7. potion.c
    // =========================================================================
    [
      /^You feel (.+?) worse\.$/i,
      (m, tr) => {
        const mod = m[1].trim();
        if (/dagger/i.test(mod)) return "상태가 더 나빠진 기분이 듭니다.";
        return `상태가 ${translateTokenKo(mod, tr)} 더 나빠졌습니다.`;
      },
    ],
    [
      /^As you open the bottle, an enormous (.+?) emerges!$/i,
      "병을 열자 거대한 {1:mon:이/가} 나타났습니다!",
    ],
    [
      /^As you open the bottle, (.+?) emerges\.$/i,
      "병을 열자 {1:ent:이/가} 나타났습니다.",
    ],
    [
      /^You have a (.+?) feeling for a moment, then it passes\.$/i,
      (m, tr) => `잠시 ${translateTokenKo(m[1], tr)} 느낌이 들더니 이내 사라졌습니다.`,
    ],
    [
      /^Wow! This makes you feel (.+?)!$/i,
      (m, tr) => `우와! 기분이 정말 ${translateTokenKo(m[1], tr)} 느낌입니다!`,
    ],
    [
      /^This burns like (.+?)!$/i,
      (m, tr) => {
        const low = m[1].trim().toLowerCase();
        const burnMap: Record<string, string> = {
          acid: "산성액",
          fire: "불",
          lava: "용암",
          "molten lava": "녹아내린 용암",
          "boiling water": "끓는 물",
        };
        return `${burnMap[low] || translateEntKo(m[1], tr)}처럼 타는 듯이 따갑습니다!`;
      },
    ],
    [
      /^Your affinity to (.+?) disappears!$/i,
      "{1:ent}에 대한 친화력이 사라졌습니다!",
    ],
    [
      /^Ooph! This tastes like (.+?)!$/i,
      (m, tr) => {
        const what = /^liquid fire$/i.test(m[1].trim()) ? "불타는 독주" : translateEntKo(m[1], tr);
        return `윽! ${what} 같은 맛이 납니다!`;
      },
    ],
    [
      /^You feel rather itchy under (.+?)\.$/i,
      "{1:item} 아래쪽 피부가 제법 가렵습니다.",
    ],
    [
      /^Yecch! This tastes (.+?)\.$/i,
      (m, tr) => `우웩! ${translateTokenKo(m[1], tr)} 맛이 납니다.`,
    ],
    [
      /^Your (.+?) are frozen to the (.+?)!$/i,
      "{1:body:이/가} {2:terr}에 꽁꽁 얼어붙었습니다!",
    ],
    [
      /^\(But in fact it was mildly stale (.+?)\.\)$/i,
      "(사실은 약간 상한 {1:item}였습니다.)",
    ],
    [
      /^\(But in fact it was biologically contaminated (.+?)\.\)$/i,
      "(사실은 생물학적으로 오염된 {1:item}였습니다.)",
    ],
    [
      /^You rise up, through the (.+?)!$/i,
      "{1:terr:을/를} 뚫고 위로 떠올랐습니다!",
    ],
    [
      /^You burn your (.+?)\.$/i,
      "{1:body}에 화상을 입었습니다.",
    ],
    [
      /^This burns(.*?)!$/i,
      "타는 듯이 따갑습니다!",
    ],
    [
      /^You feel a little (.+?)\.$/i,
      (m, tr) => `약간 ${translateTokenKo(m[1], tr)} 기분이 듭니다.`,
    ],
    [
      /^(.+?) with (.+?) aura\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} ${translateTokenKo(m[2], tr)} 오라를 두르고 빛납니다.`,
    ],
    [
      /^Your (.+?) momentarily (itch(?:es)?|twitch(?:es)?)\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 잠시 ${/^itch/i.test(m[2]) ? "가려웠습니다" : "씰룩거렸습니다"}.`,
    ],
    [
      /^Your vision seems to (brighten|dim|flatten) for a moment but is (normal|sadder|happier) now\.$/i,
      (m) => {
        const v = m[1].toLowerCase();
        const s = m[2].toLowerCase();
        const vKo = v === "brighten" ? "밝아지는" : v === "dim" ? "어두워지는" : "평평해지는";
        const sKo = s === "sadder" ? "더 우울해" : s === "happier" ? "더 행복해" : "정상으로 돌아온";
        return `시야가 잠시 ${vKo} 듯하더니 이제 ${sKo} 것 같습니다.`;
      },
    ],
    [
      /^The (.+?) crashes on your (.+?) and breaks into shards\.$/i,
      (m, tr) => {
        const b = BOTTLE_KO[m[1].trim().toLowerCase()] || tr.item(m[1]);
        return `${tr.withJosa(b, "이/가")} 당신의 ${translateBodyPartKo(m[2])}에 부딪혀 산산조각 났습니다.`;
      },
    ],
    [
      /^The (.+?) crashes on (.+?) and breaks into shards\.$/i,
      (m, tr) => {
        const b = BOTTLE_KO[m[1].trim().toLowerCase()] || tr.item(m[1]);
        const tgtM = m[2].match(/^(.+?)'s?\s+(head|body|saddle)$/i);
        const tgtKo = tgtM
          ? `${tr.mon(tgtM[1])}의 ${tgtM[2].toLowerCase() === "saddle" ? "안장" : translateBodyPartKo(tgtM[2])}`
          : translateEntKo(m[2], tr);
        return `${tr.withJosa(b, "이/가")} ${tgtKo}에 부딪혀 산산조각 났습니다.`;
      },
    ],
    [
      /^(.+?) (\S+) wet\.$/i,
      "{1:ent:이/가} 젖었습니다.",
    ],
    [
      /^(.+?) looks sound and hale again\.$/i,
      "{1:mon:이/가} 다시 건강하고 튼튼해 보입니다.",
    ],
    [
      /^(.+?) looks unharmed\.$/i,
      "{1:mon:은/는} 다치지 않은 것 같습니다.",
    ],
    [
      /^(.+?) looks rather ill\.$/i,
      "{1:mon:이/가} 제법 아파 보입니다.",
    ],
    [
      /^(.+?) briefly seems to be transparent\.$/i,
      "{1:mon:이/가} 잠시 투명해진 것처럼 보입니다.",
    ],
    [
      /^(.+?) falls asleep\.$/i,
      "{1:mon:이/가} 잠들었습니다.",
    ],
    [
      /^(.+?) (\S+) in pain!$/i,
      "{1:mon:이/가} 고통스럽게 몸부림칩니다!",
    ],
    [
      /^(.+?) looks healthier\.$/i,
      "{1:mon:이/가} 더 건강해 보입니다.",
    ],
    [
      /^(.+?) rusts\.$/i,
      "{1:ent:이/가} 녹슬었습니다.",
    ],
    [
      /^For an instant you (.+?)!$/i,
      (m, tr) => `순간적으로 ${translateTokenKo(m[1], tr)} 느낌이 들었습니다!`,
    ],
    [
      /^(.+?) seems to be holding you\.$/i,
      "{1:mon:이/가} 당신을 붙잡고 있는 것 같습니다.",
    ],
    [
      /^(.*?)They explode!$/i,
      (m) => (/boom/i.test(m[1] || "") ? "콰광! 그것들이 폭발했습니다!" : "그것들이 폭발했습니다!"),
    ],
    [
      /^You can't fit your (.+?) into the mouth of the bottle!$/i,
      "{1:item:을/를} 물약 병 입구에 넣을 수 없습니다!",
    ],
    [
      /^(.+?) (\S+) (\S+) with (.+?)\.\.\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} ${tr.withJosa(translateEntKo(m[4], tr), "과/와")} 반응합니다...`,
    ],
    [
      /^The mixture (.*?)evaporates\.$/i,
      "혼합물이 증발해 버렸습니다.",
    ],
    [
      /^The mixture bubbles(.*?)\.$/i,
      "혼합물이 보글보글 끓어오릅니다.",
    ],
    [
      /^The mixture looks (.+?)\.$/i,
      (m, tr) => `혼합물이 ${translateTokenKo(m[1], tr)} 상태처럼 보입니다.`,
    ],
    [
      /^(.+?) around the edges\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1].split(/\s+/)[0] || m[1], tr), "이/가")} 가장자리부터 변하기 시작합니다.`,
    ],
    [
      /^(.+?) forms a coating on (.+?)\.$/i,
      "{1:ent:이/가} {2:item} 표면에 막을 형성했습니다.",
    ],
    [
      /^A coating wears off (.+?)\.$/i,
      "{1:item}의 코팅이 벗겨졌습니다.",
    ],
    [
      /^The potion spills and covers your (.+?) with oil\.$/i,
      "물약이 쏟아져 {1:item:을/를} 기름으로 뒤덮었습니다.",
    ],
    [
      /^(.+?) (\S+) with an oily sheen\.$/i,
      "{1:item:이/가} 기름기 어린 광택을 띱니다.",
    ],
    [
      /^(.+?) (\S+) oily\.$/i,
      "{1:item:이/가} 기름지게 변했습니다.",
    ],
    [
      /^(.+?) (\S+) less (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 덜 ${translateTokenKo(m[3], tr)} 상태가 되었습니다.`,
    ],
    [
      /^(.+?) (\S+) full\.$/i,
      "{1:item:이/가} 가득 찼습니다.",
    ],
    [
      /^You fill (.+?) with oil\.$/i,
      "{1:item:을/를} 기름으로 채웠습니다.",
    ],
    [
      /^The (.*?)potion(.*?)\s+(\S+)\.$/i,
      (m) => `물약이 ${translateActionVerbKo(m[3])}.`,
    ],
    [
      /^In a cloud of smoke, (.+?) emerges!$/i,
      "자욱한 연기 구름 속에서 {1:mon:이/가} 나타났습니다!",
    ],
    [
      /^(.+?) speaks\.$/i,
      "{1:mon:이/가} 입을 열었습니다.",
    ],
    [
      /^(.+?) vanishes\.$/i,
      "{1:ent:이/가} 사라졌습니다.",
    ],
    [
      /^You multiply(.*?)!$/i,
      "몸이 분열해 늘어났습니다!",
    ],
    [
      /^(.+?) multiplies(.*?)!$/i,
      "{1:mon:이/가} 분열해 늘어났습니다!",
    ],
    [
      /^You are suddenly moving (.*?)faster\.$/i,
      "갑자기 움직임이 훨씬 빨라졌습니다.",
    ],
    [
      /^Your (.+?) get new energy\.$/i,
      "{1:body}에 새로운 활력이 솟아납니다.",
    ],

    // =========================================================================
    // 8. read.c
    // =========================================================================
    [
      /^(.+?) shirt is obscured by (.+?)\.$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 셔츠가 ${translateEntKo(m[2], tr)}에 가려져 보이지 않습니다.`,
    ],
    [
      /^(?:The design|It) features (.+?) on an? (.+?) background\.$/i,
      (m, tr) => {
        const bg = translateColorKo(m[2]);
        const motif = m[1]
          .split(/\s+and\s+|,\s*/i)
          .map((part) => translateEntKo(part.trim(), tr))
          .join(", ");
        return `${bg} 바탕에 ${motif} 무늬가 그려져 있습니다.`;
      },
    ],
    [
      /^(.+?) features (.+?)\.$/i,
      "{1:item}에는 {2:raw} 문양이 새겨져 있습니다.",
    ],
    [
      /^You can't find anything to read on this (.+?)\.$/i,
      "이 {1:item}에서는 읽을 만한 글자를 찾을 수 없습니다.",
    ],
    [
      /^(.+?) on the (.+?)\. It reads: (.+?)\.$/i,
      "{2:item} 위에 글귀가 적혀 있습니다. 내용은 다음과 같습니다: {3:raw}.",
    ],
    [
      /^"(\d+\s+\d+\s+\d+)"(.*)$/i,
      "\"{1:raw}\"라고 새겨져 있습니다.",
    ],
    [
      /^This (.+?) has no label\.$/i,
      "이 {1:item}에는 라벨이 붙어 있지 않습니다.",
    ],
    [
      /^"Magic Marker\(TM\) (.+?) Red Ink Marker Pen\.\s+Water Soluble\."$/i,
      (m) => {
        const brand = m[1].trim().toLowerCase() === "scorpion" ? "스콜피온" : m[1].trim();
        return `"매직 마커(TM) ${brand} 붉은 잉크 마커펜. 수용성."`;
      },
    ],
    [
      /^The wrapper reads: "(.+?)"\.$/i,
      "포장지에 다음과 같이 적혀 있습니다: \"{1:raw}\".",
    ],
    [
      /^Being blind, you cannot read the (.+?)\.$/i,
      "실명 상태라 {1:item:을/를} 읽을 수 없습니다.",
    ],
    [
      /^Being confused, you (.+?) the magic words\.\.\.$/i,
      "혼란 상태라 마법 주문을 엉망으로 웅얼거렸습니다...",
    ],
    [
      /^(.+?) violently (.+?) for a while, then (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 한동안 격렬하게 반응하더니 이내 ${translateActionVerbKo(m[3])}.`,
    ],
    [
      /^(.+?) feebly(.*?) for a moment\.$/i,
      "{1:ent:이/가} 잠시 미약하게 반응했습니다.",
    ],
    [
      /^(.+?) momentarily, then (.+?)!$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 잠시 반응하더니 곧 ${translateActionVerbKo(m[2])}!`,
    ],
    [
      /^(.+?) spins (.*?)clockwise for a moment\.$/i,
      (m, tr) => {
        const dir = /counter/i.test(m[2] || "") ? "반시계 방향으로" : "시계 방향으로";
        return `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 잠시 ${dir} 회전했습니다.`;
      },
    ],
    [
      /^(.+?) warm for a moment\.$/i,
      "{1:ent:이/가} 잠시 따뜻해졌습니다.",
    ],
    [
      /^(.+?) covered by a (.+?)!$/i,
      "{1:ent:이/가} 마법의 막으로 뒤덮였습니다!",
    ],
    [
      /^(.+?) as good as new!$/i,
      "{1:ent:이/가} 새것처럼 말끔해졌습니다!",
    ],
    [
      /^(.+?) merges and hardens!$/i,
      "{1:ent:이/가} 하나로 합쳐지며 단단하게 굳었습니다!",
    ],
    [
      /^(.+?) for a moment\.$/i,
      "{1:ent:이/가} 잠시 빛나며 반응했습니다.",
    ],
    [
      /^(.+?) briefly\.$/i,
      "{1:ent:이/가} 잠시 반응했습니다.",
    ],
    [
      /^Your (.+?) begin to (.+?)\.$/i,
      (m, tr) => `당신의 ${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} ${translateTokenKo(m[2], tr)} 시작했습니다.`,
    ],
    [
      /^A (.+?) surrounds your (.+?)\.$/i,
      (m, tr) => `${tr.withJosa(translateTokenKo(m[1], tr), "이/가")} 당신의 ${tr.withJosa(translateBodyPartKo(m[2]), "을/를")} 감쌌습니다.`,
    ],
    [
      /^Your (.+?) tingle (.+?) sharply\.$/i,
      "{1:body:이/가} 날카롭게 저릿거립니다.",
    ],
    [
      /^Your (.+?) tingle(\S*)\.$/i,
      "{1:body:이/가} 저릿거립니다.",
    ],
    [
      /^The (.+?) glow of your (.+?) intensifies\.$/i,
      (m, tr) => `당신의 ${translateBodyPartKo(m[2])}에서 나는 ${translateTokenKo(m[1], tr)} 빛이 더욱 강해졌습니다.`,
    ],
    [
      /^The clasp on your (.+?) vanishes\.$/i,
      "{1:item}의 걸쇠가 사라졌습니다.",
    ],
    [
      /^Nothing interesting (.+?)\.$/i,
      "특별한 일은 일어나지 않았습니다.",
    ],
    [
      /^The neighborhood (\S+) (.*?)friendlier\.$/i,
      "주변 분위기가 한결 우호적으로 느껴집니다.",
    ],
    [
      /^A little (.+?) around you vaporizes\.$/i,
      "주변의 {1:terr:이/가} 조금 증발했습니다.",
    ],
    [
      /^Oh, look, what a pretty fire in your (.+?)\.$/i,
      "어머나, 당신의 {1:body} 위에서 예쁜 불꽃이 피어올랐군요.",
    ],
    [
      /^You feel a pleasant warmth in your (.+?)\.$/i,
      "{1:body}에서 기분 좋은 온기가 느껴집니다.",
    ],
    [
      /^The scroll catches fire and you burn your (.+?)\.$/i,
      "두루마리에 불이 붙어 {1:body}에 화상을 입었습니다.",
    ],
    [
      /^The (.+?) around you vaporizes violently!$/i,
      "주변의 {1:terr:이/가} 격렬하게 증발했습니다!",
    ],
    [
      /^The (.+?) rumbles (\S+) you!$/i,
      "{1:terr:이/가} 당신 주변에서 우르릉거리며 울립니다!",
    ],
    [
      /^(.+?) of boulders (.+?) you!$/i,
      "수많은 바위들이 당신 주변으로 쏟아져 내렸습니다!",
    ],
    [
      /^You're not carrying anything(.*?) to be identified\.$/i,
      "감정할 수 있는 아이템을 가지고 있지 않습니다.",
    ],
    [
      /^Your (.+?) spins in bewilderment\.$/i,
      "{1:body:이/가} 어리둥절하게 빙글 돌았습니다.",
    ],
    [
      /^Your (.+?) spins as (.+?) blocks the spell!$/i,
      "{2:ent:이/가} 마법을 막아내자 당신의 {1:body:이/가} 빙글 돌았습니다!",
    ],
    [
      /^This scroll is marked "(.+?)"\.$/i,
      "이 두루마리에는 \"{1:raw}\"라고 적혀 있습니다.",
    ],
    [
      /^This seems to be (.+?)\.$/i,
      "이것은 {1:item}인 것 같습니다.",
    ],
    [
      /^(.+?)'s (.+?) does not protect (.+?)\.$/i,
      "{1:mon}의 {2:item:이/가} {3:mon:을/를} 보호하지 못했습니다.",
    ],
    [
      /^(.+?) does not protect you\.$/i,
      "{1:item:이/가} 당신을 보호하지 못했습니다.",
    ],
    [
      /^(.+?) is hit by (.+?)!$/i,
      "{1:mon:이/가} {2:ent}에 맞았습니다!",
    ],
    [
      /^You hear something hit (.+?) over your (.+?)!$/i,
      "당신의 {2:body} 위로 무언가가 {1:ent:을/를} 때리는 소리가 들렸습니다!",
    ],
    [
      /^Fortunately, (.+?) is wearing a hard helmet\.$/i,
      "다행히 {1:mon:은/는} 단단한 투구를 쓰고 있습니다.",
    ],
    [
      /^(.+?) is killed\.$/i,
      "{1:mon:이/가} 쓰러져 죽었습니다.",
    ],
    [
      /^(.+?) (\S+) is lit\.$/i,
      (m, tr) => `${translateEntKo(m[1], tr)} 주변이 환하게 밝혀졌습니다.`,
    ],
    [
      /^(.+?) shines briefly\.$/i,
      "{1:ent:이/가} 잠시 반짝였습니다.",
    ],
    [
      /^(.+?) glistens\.$/i,
      "{1:ent:이/가} 윤기 나게 빛납니다.",
    ],
    [
      /^A lit field (.*?)surrounds you!$/i,
      "환한 빛의 영역이 당신을 감쌌습니다!",
    ],
    [
      /^Eliminated (\d+) monster\S*\.$/i,
      "몬스터 {1:num}마리를 멸종시켰습니다.",
    ],
    [
      /^That (.+?) does not represent any monster\.$/i,
      "그 {1:raw:은/는} 어떤 몬스터도 나타내지 않습니다.",
    ],
    [
      /^Wiped out all (.+?)\.$/i,
      "모든 {1:mon:을/를} 완전히 멸종시켰습니다.",
    ],
    [
      /^You feel (.+?) inside\.$/i,
      (m, tr) => `마음속이 ${translateTokenKo(m[1], tr)} 느낌입니다.`,
    ],
    [
      /^(.+?) are already nonexistent\.$/i,
      "{1:mon:은/는} 이미 모두 멸종해 존재하지 않습니다.",
    ],
    [
      /^You aren't permitted to genocide (.+?)\.$/i,
      "{1:mon:은/는} 멸종시킬 수 없습니다.",
    ],
    [
      /^Such creatures (.+?) exist in this world\.$/i,
      "그런 생물은 이 세상에 존재하지 않습니다.",
    ],
    [
      /^Wiped out (.+?)\.$/i,
      "{1:mon:을/를} 멸종시켰습니다.",
    ],
    [
      /^Sent in (.+?)\.$/i,
      "{1:mon:을/를} 소환해 보냈습니다.",
    ],
    [
      /^Where do you want to center the (.*?)cloud\?$/i,
      "악취 구름의 중심을 어디에 두시겠습니까?",
    ],
    [
      /^(.+?) a whiff of rotten eggs\.$/i,
      "썩은 달걀 냄새가 풍겨옵니다.",
    ],
    [
      /^(.+?) for a (\S+)\.$/i,
      "{1:ent:이/가} 잠시 동안 마법의 반응을 보였습니다.",
    ],

    // =========================================================================
    // 9. spell.c
    // =========================================================================
    [
      /^The book (.+?), but you are unharmed!$/i,
      "마법서가 격렬히 반응했지만 당신은 다치지 않았습니다!",
    ],
    [
      /^As you read the book, it (.+?) in your (.+?)!$/i,
      "마법서를 읽자 그것이 당신의 {2:body} 안에서 갑자기 반응했습니다!",
    ],
    [
      /^You find yourself reading the (.+?) line over and over again\.$/i,
      "같은 줄을 계속해서 반복해 읽고 있는 자신을 발견했습니다.",
    ],
    [
      /^A chill runs down your (.+?)\.$/i,
      "{1:body:을/를} 타고 오싹한 한기가 흘러내렸습니다.",
    ],
    [
      /^You have a feeling that (.+?) is amiss\.\.\.$/i,
      "{1:ent}에 무언가 잘못된 점이 있다는 예감이 듭니다...",
    ],
    [
      /^(.+?) shut!$/i,
      "{1:item:이/가} 탁 소리를 내며 닫혔습니다!",
    ],
    [
      /^Your knowledge of (.+?) is (.+?)\.$/i,
      (m, tr) => `${tr.spell(m[1])} 마법에 대한 지식이 ${translateTokenKo(m[2], tr)}.`,
    ],
    [
      /^You learn (.+?)\.$/i,
      "{1:spell} 마법을 배웠습니다.",
    ],
    [
      /^You add (.+?) to your repertoire, as '([^']+)'\.$/i,
      "{1:spell} 마법을 '{2:raw}' 슬롯에 등록했습니다.",
    ],
    [
      /^This book is so dull that you can't keep your (.+?) open\.$/i,
      "이 마법서는 너무 지루해서 {1:body:을/를} 뜨고 있을 수가 없습니다.",
    ],
    [
      /^You continue your efforts to (.+?)\.$/i,
      "계속해서 마법서를 해독하려 애씁니다.",
    ],
    [
      /^You begin to (.+?) the runes\.$/i,
      "룬 문자를 해독하기 시작했습니다.",
    ],
    [
      /^You shock (.+?)$/i,
      "{1:mon:을/를} 전격으로 감전시켰습니다!",
    ],
    [
      /^(.+?) resists\.$/i,
      "{1:mon:이/가} 마법에 저항했습니다.",
    ],
    [
      /^The (.+?) haze around you becomes more dense\.$/i,
      (m, tr) => `주변의 ${translateTokenKo(m[1], tr)} 아지랑이가 더욱 짙어졌습니다.`,
    ],
    [
      /^You don't have enough energy to cast that spell(.*?)\.$/i,
      "그 마법을 시전할 마력이 부족합니다.",
    ],
    [
      /^You are (.+?) ill\.$/i,
      (m, tr) => `당신은 ${translateTokenKo(m[1], tr)} 병든 상태입니다.`,
    ],
    [
      /^You sense a pointy hat on top of your (.+?)\.$/i,
      "{1:body} 위에 뾰족한 마법사 모자가 씌워진 느낌이 듭니다.",
    ],

    // =========================================================================
    // 10. timeout.c
    // =========================================================================
    [
      /^The (.+?) haze around you (.+?)\.$/i,
      (m, tr) => `주변의 ${translateTokenKo(m[1], tr)} 아지랑이가 ${translateTokenKo(m[2], tr)}.`,
    ],
    [
      /^(.+?) stops galloping\.$/i,
      "{1:mon:이/가} 질주를 멈췄습니다.",
    ],
    [
      /^You feel yourself slow down(.*?)\.$/i,
      "움직임이 느려지는 것이 느껴집니다.",
    ],
    [
      /^You are no longer warned about (.+?)\.$/i,
      "더 이상 {1:mon}에 대한 경고가 느껴지지 않습니다.",
    ],
    [
      /^You're back to your (.+?) self again\.$/i,
      "다시 원래의 모습으로 돌아왔습니다.",
    ],
    [
      /^You cough(.*)$/i,
      "기침이 터져 나왔습니다.",
    ],
    [
      /^You feel (.+?) (\S+) from your pack!$/i,
      "배낭에서 {1:ent:이/가} 빠져나가는 느낌이 들었습니다!",
    ],
    [
      /^You see (.+?) (\S+) out of your pack!$/i,
      "배낭에서 {1:ent:이/가} 빠져나오는 것이 보입니다!",
    ],
    [
      /^(.+?) like "(.+?)"$/i,
      "\"{2:raw}\" 같은 소리를 냈습니다.",
    ],
    [
      /^You see (.+?) hatch\.$/i,
      "{1:ent:이/가} 부화하는 것이 보입니다.",
    ],
    [
      /^You see (.+?) (\S+) out of (.+?)!$/i,
      "{3:ent}에서 {1:ent:이/가} 빠져나오는 것이 보입니다!",
    ],
    [
      /^Egads! (.+?) bite\S* your (.+?)!$/i,
      "아뿔싸! {1:mon:이/가} 당신의 {2:body:을/를} 물었습니다!",
    ],
    [
      /^You trip over your own (.+?)\.$/i,
      "자신의 {1:body}에 걸려 넘어졌습니다.",
    ],
    [
      /^You trip over (.+?)\.$/i,
      "{1:ent}에 걸려 넘어졌습니다.",
    ],
    [
      /^(.+?) the ice\.$/i,
      (m, tr) => {
        const subj = m[1].split(/\s+/)[0] || "";
        if (/^you$/i.test(subj)) return "얼음 위에서 미끄러졌습니다.";
        return `${tr.withJosa(translateEntKo(subj, tr), "이/가")} 얼음 위에서 미끄러졌습니다.`;
      },
    ],
    [
      /^You slip (.+?)\.$/i,
      "미끄러지고 말았습니다.",
    ],
    [
      /^Your (.+?) slip out of the stirrups\.$/i,
      "{1:body:이/가} 등자에서 미끄러져 빠졌습니다.",
    ],
    [
      /^You see (.*?)candle\S* flame\S* flicker low!$/i,
      "양초 불꽃이 낮게 흔들리는 것이 보입니다!",
    ],
    [
      /^(.*?)candle\S* flame\S* flicker\S* low!$/i,
      "양초 불꽃이 낮게 흔들리고 있습니다!",
    ],
    [
      /^You see a candelabrum's flame\S* die\.$/i,
      "촛대의 불꽃이 꺼지는 것이 보입니다.",
    ],
    [
      /^(.*?)candelabrum's flame(.*?)\.$/i,
      "촛대의 불꽃이 꺼졌습니다.",
    ],
    [
      /^You see (.*?)candle\S* getting short\.$/i,
      "양초가 짧아지고 있는 것이 보입니다.",
    ],
    [
      /^(.*?)candle\S* getting short\.$/i,
      "양초가 점점 짧아지고 있습니다.",
    ],
    [
      /^You see (.+?) flicker(.*?)\.$/i,
      "{1:item:이/가} 깜빡이는 것이 보입니다.",
    ],
    [
      /^(.+?) flickers(.*?)\.$/i,
      "{1:item:이/가} 깜빡입니다.",
    ],
    [
      /^(.+?) lantern is getting dim\.$/i,
      "랜턴의 불빛이 어두워지고 있습니다.",
    ],
    [
      /^(.*?)potion of oil has burnt away\.$/i,
      "기름 물약이 다 타버렸습니다.",
    ],
    [
      /^You see (.+?) about to go out\.$/i,
      "{1:item:이/가} 곧 꺼지려는 것이 보입니다.",
    ],
    [
      /^(.+?) seems about to go out\.$/i,
      "{1:item:이/가} 곧 꺼질 것 같습니다.",
    ],
    [
      /^(.*?)lantern has run out of power\.$/i,
      "랜턴의 연료가 다 떨어졌습니다.",
    ],
    [
      /^(.+?) has gone out\.$/i,
      "{1:item}의 불이 꺼졌습니다.",
    ],
    [
      /^You see (.+?) go out\.$/i,
      "{1:item}의 불이 꺼지는 것이 보입니다.",
    ],
    [
      /^You see (.+?) consumed!$/i,
      "{1:item:이/가} 다 타서 사라지는 것이 보입니다!",
    ],
    [
      /^(.+?) consumed!$/i,
      (m, tr) => {
        const clean = m[1].replace(/\b(?:is|are|was|were)\b/gi, "").trim();
        return `${tr.withJosa(translateEntKo(clean, tr), "이/가")} 다 타서 사라졌습니다!`;
      },
    ],

    // =========================================================================
    // 11. zap.c
    // =========================================================================
    [
      /^You disrupt (.+?)!$/i,
      "{1:mon:을/를} 교란시켜 흐트러뜨렸습니다!",
    ],
    [
      /^(.+?) shudders!$/i,
      "{1:mon:이/가} 몸서리쳤습니다!",
    ],
    [
      /^(.+?) turns transparent!$/i,
      "{1:mon:이/가} 투명하게 변했습니다!",
    ],
    [
      /^(.+?) is knocked back!$/i,
      "{1:mon:이/가} 뒤로 밀려났습니다!",
    ],
    [
      /^(.+?) doesn't budge\.$/i,
      "{1:ent:은/는} 꿈쩍도 하지 않습니다.",
    ],
    [
      /^(.+?) falls to the (.+?)\.$/i,
      "{1:ent:이/가} {2:terr:으로/로} 떨어졌습니다.",
    ],
    [
      /^(.+?) falls off\.$/i,
      "{1:mon:이/가} 떨어져 내렸습니다.",
    ],
    [
      /^(.+?) looks(.*?) better\.$/i,
      "{1:mon:이/가} 한결 나아 보입니다.",
    ],
    [
      /^(.+?) suddenly seems weaker!$/i,
      "{1:mon:이/가} 갑자기 약해진 것 같습니다!",
    ],
    [
      /^(.+?) opens its mouth!$/i,
      "{1:mon:이/가} 입을 크게 벌렸습니다!",
    ],
    [
      /^You are released (.+?)\.$/i,
      "구속에서 풀려났습니다.",
    ],
    [
      /^(.+?) is not carrying anything(.*?)\.$/i,
      "{1:mon:은/는} 아무것도 지니고 있지 않습니다.",
    ],
    [
      /^(.+?) twitches feebly\.$/i,
      "{1:mon:이/가} 힘없이 움찔거렸습니다.",
    ],
    [
      /^(.+?) glows iridescently\.$/i,
      "{1:ent:이/가} 무지갯빛으로 영롱하게 빛납니다.",
    ],
    [
      /^(.+?) is suddenly drawn into its former body!$/i,
      "{1:mon:이/가} 갑자기 원래의 육신 속으로 빨려 들어갔습니다!",
    ],
    [
      /^You feel frightened and (.*?)stunned\.$/i,
      "겁에 질린 채 정신이 아찔하게 멍해졌습니다.",
    ],
    [
      /^Some (.*?)objects meld, and (.+?) arises from the pile!$/i,
      "물건들이 하나로 뭉쳐지더니 그 더미에서 {2:mon:이/가} 일어섰습니다!",
    ],
    [
      /^(.+?) gets angry!$/i,
      "{1:mon:이/가} 화가 났습니다!",
    ],
    [
      /^(.+?) is furious!$/i,
      "{1:mon:이/가} 극도로 분노했습니다!",
    ],
    [
      /^The figurine (.*?)animates!$/i,
      "작은 조각상에 생명이 깃들어 움직이기 시작합니다!",
    ],
    [
      /^(.+?) trapped!$/i,
      (m, tr) => {
        const clean = m[1].replace(/\b(?:is|are)\b/gi, "").trim();
        return `${translateEntKo(clean, tr)}에 덫이 설치되어 있습니다!`;
      },
    ],
    [
      /^(.+?) empty\.$/i,
      (m, tr) => {
        const clean = m[1].replace(/\b(?:is|are)\b/gi, "").trim();
        return `${tr.withJosa(translateEntKo(clean, tr), "은/는")} 비어 있습니다.`;
      },
    ],
    [
      /^You aren't sure whether (.+?) has (.+?) or its corpse inside\.$/i,
      "{1:item} 안에 살아 있는 {2:mon:이/가} 있는지 시체가 있는지 알 수 없습니다.",
    ],
    [
      /^The (.+?) shatters\.$/i,
      "{1:ent:이/가} 산산조각 났습니다.",
    ],
    [
      /^(.+?) is resurrected!$/i,
      "{1:mon:이/가} 되살아났습니다!",
    ],
    [
      /^You hear (.+?) reviving\.$/i,
      "{1:mon:이/가} 되살아나는 소리가 들립니다.",
    ],
    [
      /^(.+?) glows and fades\.$/i,
      "{1:ent:이/가} 잠시 빛나더니 희미하게 사라졌습니다.",
    ],
    [
      /^(.+?) to dust\.$/i,
      (m, tr) => {
        const clean = m[1].replace(/\b(?:turns?|crumbles?)\b/gi, "").trim();
        return `${tr.withJosa(translateEntKo(clean, tr), "이/가")} 먼지가 되어 부서졌습니다.`;
      },
    ],
    [
      /^Ow, that light hurts([.!a]?)$/i,
      "악, 저 빛이 눈을 찌릅니다!",
    ],
    [
      /^You feel (.+?) headed\.$/i,
      (m, tr) => `머리가 ${translateTokenKo(m[1], tr)} 느낌이 듭니다.`,
    ],
    [
      /^You probe towards the (.+?)\.$/i,
      "{1:dir} 방향을 탐지했습니다.",
    ],
    [
      /^You probe beneath (.+?)\.$/i,
      "{1:ent} 아래를 탐지했습니다.",
    ],
    [
      /^A rock is dislodged from the (.+?) and falls on your (.+?)\.$/i,
      "{1:terr}에서 바위가 떨어져 당신의 {2:body} 위로 낙하했습니다.",
    ],
    [
      /^(.+?) beneath you shatters\.$/i,
      "발밑의 {1:terr:이/가} 산산조각 났습니다.",
    ],
    [
      /^Some (.+?) swirls beneath you\.$/i,
      "발밑에서 {1:terr:이/가} 소용돌이칩니다.",
    ],
    [
      /^Blood drips on your (.+?)\.$/i,
      "피가 당신의 {1:body} 위로 뚝뚝 떨어집니다.",
    ],
    [
      /^Blood (\S+) (\S+) your (.+?)\.$/i,
      "피가 당신의 {3:body} 위로 흘러내립니다.",
    ],
    [
      /^You find (?!it hard to breathe\b|yourself\b)(.+?)([.!a]?)$/i,
      "{1:ent:을/를} 발견했습니다!",
    ],
    [
      /^(.+?) gets stuck in a web!$/i,
      "{1:mon:이/가} 거미줄에 걸려 움직이지 못합니다!",
    ],
    [
      /^You hear (.+?) skip\.$/i,
      "{1:item:이/가} 통통 튀어 나가는 소리가 들립니다.",
    ],
    [
      /^(.+?) (flies|fly|skips?|sails?|glides?|soars?|passes?|arcs?|bounces?|leaps?|jumps?) over (.+?)\.$/i,
      "{1:ent:이/가} {3:terr} 위로 날아갔습니다.",
    ],
    [
      /^(.+?) jerks to an abrupt halt\.$/i,
      "{1:ent:이/가} 갑자기 급정거했습니다.",
    ],
    [
      /^The (.+?) doesn't hurt\.$/i,
      "{1:ent:은/는} 아프지 않았습니다.",
    ],
    [
      /^The (.+?) burns!$/i,
      "{1:ent:이/가} 불타오릅니다!",
    ],
    [
      /^(\d+) (.+?) burn\.$/i,
      "{2:item} {1:num}개가 불타 버렸습니다.",
    ],
    [
      /^(.+?) burns\.$/i,
      "{1:ent:이/가} 불타 버렸습니다.",
    ],
    [
      /^(.+?) is disintegrated!$/i,
      "{1:ent:이/가} 흔적도 없이 분해되었습니다!",
    ],
    [
      /^(.+?) rips into (.+?)$/i,
      "{1:ent:이/가} {2:mon:을/를} 찢어발겼습니다!",
    ],
    [
      /^(.+?) body reintegrates before your (.+?)!$/i,
      (m, tr) => `${translatePossessiveSubjectKo(m[1], tr)} 몸이 당신의 ${translateBodyPartKo(m[2])} 앞에서 다시 합쳐졌습니다!`,
    ],
    [
      /^(.+?) resurrects!$/i,
      "{1:mon:이/가} 되살아났습니다!",
    ],
    [
      /^(.+?) absorbs the deadly (.+?)!$/i,
      "{1:mon:이/가} 치명적인 {2:ent:을/를} 흡수했습니다!",
    ],
    [
      /^(.+?) whizzes by you!$/i,
      "{1:ent:이/가} 당신 옆을 휙 스쳐 지나갔습니다!",
    ],
    [
      /^Your (.+?) tingles\.$/i,
      "{1:body:이/가} 저릿거립니다.",
    ],
    [
      /^The (.+?) vanishes into the aether!$/i,
      "{1:ent:이/가} 허공 속으로 사라졌습니다!",
    ],
    [
      /^The (.+?) bounces!$/i,
      "{1:ent:이/가} 튕겨 나갔습니다!",
    ],
    [
      /^(.+?) settles\.\.\.$/i,
      "{1:ent:이/가} 가라앉습니다...",
    ],
    [
      /^The (.+?) cools and solidifies\.$/i,
      "{1:terr:이/가} 식으며 단단히 굳었습니다.",
    ],
    [
      /^The (.+?) is bridged with ice!$/i,
      "{1:terr} 위에 얼음 다리가 놓였습니다!",
    ],
    [
      /^The (.+?) freezes\.$/i,
      "{1:terr:이/가} 꽁꽁 얼어붙었습니다.",
    ],
    [
      /^The (.+?) (\S+) somewhat but remain intact\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 약간 ${translateActionVerbKo(m[2])}만 여전히 멀쩡합니다.`,
    ],
    [
      /^(.+?) reveals a secret door\.$/i,
      "{1:ent:이/가} 숨겨진 비밀 문을 드러냈습니다.",
    ],
    [
      /^The door absorbs (.+?)!$/i,
      "문이 {1:ent:을/를} 흡수했습니다!",
    ],
    [
      /^You (.+?) of smoke\.$/i,
      (m) => (/smell|whiff/i.test(m[1]) ? "연기 냄새가 살짝 맡아집니다." : "연기가 피어오르는 것이 보입니다."),
    ],
    [
      /^You fracture (.+?)\.$/i,
      "{1:ent}에 금을 냈습니다.",
    ],
    [
      /^(.+?) glows a strange (.+?), but remains intact\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 기묘한 ${translateTokenKo(m[2], tr)} 빛을 내지만 여전히 멀쩡합니다.`,
    ],
    [
      /^(.+?) suddenly (.+?)!$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 갑자기 ${translateTokenKo(m[2], tr)} 변했습니다!`,
    ],
    [
      /^(.+?) slightly\.$/i,
      (m, tr) => `${tr.withJosa(translateEntKo(m[1], tr), "이/가")} 살짝 반응했습니다.`,
    ],
    [
      /^You release (.+?)\.$/i,
      "{1:ent:을/를} 놓아주었습니다.",
    ],
    [
      /^(.+?) to the (north|south|east|west|northeast|northwest|southeast|southwest|left|right|up|down)\.$/i,
      "{1:ent:이/가} {2:dir} 방향을 가리킵니다.",
    ],
    // exper.c:224 — Goodbye() level %d.
    [
      /^(?:Goodbye|Fare thee well|Sayonara|Aloha|Farvel|The goblin) level (\d+)\.$/i,
      "레벨 {1:num:과/와} 작별했습니다. 경험 레벨이 떨어졌습니다.",
    ],
    // artifact.c:1428 — stun/confuse hit feedback
    [
      /^(.+?) (?:is|are) stunned and confused([.!])$/i,
      "{1:mon:이/가} 기절하고 혼란에 빠졌습니다{2:raw}",
    ],
    [
      /^(.+?) (?:is|are) (stunned|confused)([.!])$/i,
      (m, tr) =>
        `${tr.withJosa(tr.mon(m[1]), "이/가")} ${m[2].toLowerCase() === "stunned" ? "기절했습니다" : "혼란에 빠졌습니다"}${m[3]}`,
    ],
    // artifact.c:2489 — Sting/Orcrist/Grimtooth glow
    [
      /^(.+?) (?:quivers?|flickers?|glimmers?|gleams?) (blue|red|green|yellow|white|black|orange|violet|purple|silver|gold|cyan)([.!])$/i,
      "{1:item:이/가} {2:color} 빛을 발합니다{3:raw}",
    ],
    // eat.c:2014 — corpse taste feedback
    [
      /^(?:This |The )?(.+?) (?:is|tastes) (delicious|gr-r-reat|gnarly|okay|copacetic|stringy|gamey|fatty|tough|terrible|grody)([.!])$/i,
      (m, tr) => {
        const t = m[2].toLowerCase();
        const desc =
          t === "delicious" || t === "gr-r-reat" || t === "gnarly"
            ? "정말 맛있습니다!"
            : t === "okay" || t === "copacetic"
            ? "그럭저럭 먹을 만합니다."
            : t === "stringy"
            ? "질기고 실처럼 찢어집니다."
            : t === "gamey"
            ? "누린내가 납니다."
            : t === "fatty"
            ? "기름집니다."
            : t === "tough"
            ? "질깁니다."
            : "끔찍한 맛입니다!";
        return `${tr.withJosa(translateEntKo(m[1], tr), "은/는")} ${desc}`;
      },
    ],
    // zap.c:3994 — skipping stones/weapons over water
    [
      /^(.+?) skips?( again)?\.$/i,
      (m, tr) => `${tr.withJosa(tr.item(m[1]), "이/가")} 물 위를 ${m[2] ? "다시 " : ""}통통 튀었습니다.`,
    ],
    // zap.c:73 — flash_types hits/misses <mon>[.!]
    [
      /^The (magic missile|bolt of fire|bolt of cold|sleep ray|death ray|bolt of lightning|fireball|cone of cold|finger of death|blast of missiles|blast of fire|blast of frost|blast of sleep gas|blast of disintegration|blast of lightning|blast of poison gas|blast of acid) (hits|misses) (.+?)([.!])$/i,
      (m, tr) => {
        const fx = FLASH_TYPE_KO[m[1].toLowerCase()] || m[1];
        const rawTgt = m[3].trim();
        const tgt = /^you$/i.test(rawTgt) ? "당신" : /^it$/i.test(rawTgt) ? "그것" : tr.mon(rawTgt);
        if (m[2].toLowerCase() === "misses") {
          return `${tr.withJosa(fx, "이/가")} ${tgt}에게 빗나갔습니다${m[4]}`;
        }
        return `${tr.withJosa(fx, "이/가")} ${tr.withJosa(tgt, "을/를")} 강타했습니다${m[4]}`;
      },
    ],
    // zap.c:5959 & trap.c:4545 — destroy_items() feedback
    [
      /^(One of |Some of |Both of |All of |(\d+) of )?(.+?) (freezes? and shatters?|boils? and explodes?|ignites? and explodes?|catch(?:es)? fire and burns?|turns? to dust and vanish(?:es)?|breaks? apart and explodes?)([.!])$/i,
      (m, tr) => {
        const multLow = (m[1] || "").trim().toLowerCase();
        const multKo = m[2]
          ? ` 중 ${m[2]}개`
          : multLow === "one of"
            ? " 중 하나"
            : multLow === "some of"
              ? " 일부"
              : multLow === "both of"
                ? " 둘 다"
                : multLow === "all of"
                  ? " 모두"
                  : "";
        const subj = `${tr.item(m[3])}${multKo}`;
        const v = m[4].toLowerCase();
        const punct = m[5] || "!";
        const act = v.startsWith("freeze")
          ? `얼어 산산조각 났습니다${punct}`
          : v.startsWith("boil")
            ? `끓어올라 폭발했습니다${punct}`
            : v.startsWith("ignite")
              ? `불이 붙어 폭발했습니다${punct}`
              : v.startsWith("catch")
                ? `불이 붙어 타 버렸습니다${punct}`
                : v.startsWith("turn")
                  ? `먼지가 되어 사라졌습니다${punct}`
                  : `부서지며 폭발했습니다${punct}`;
        return `${tr.withJosa(subj, "이/가")} ${act}`;
      },
    ],
  ],
};
