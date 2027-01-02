import type { KoMessagePack, KoSlotTranslators } from "../templateMatcher";

const SHOP_TYPE_KO: Readonly<Record<string, string>> = {
  "general store": "잡화점",
  "used armor dealership": "중고 방어구점",
  "second-hand bookstore": "중고 서점",
  "liquor emporium": "주류 상점",
  "antique weapons outlet": "골동품 무기점",
  delicatessen: "식료품점",
  jewelers: "보석상",
  "quality apparel and accessories": "고급 의류점",
  "hardware store": "철물점",
  "rare books": "희귀 서점",
  "lighting store": "조명 가게",
  "health food store": "건강 식품점",
  shop: "상점",
  store: "상점",
};

const ALIGN_KO: Readonly<Record<string, string>> = {
  lawful: "질서",
  neutral: "중립",
  chaotic: "혼돈",
  unaligned: "무소속",
  "non-aligned": "무소속",
};

const MOOD_KO: Readonly<Record<string, string>> = {
  eating: "식사 중",
  trapped: "함정에 걸린 상태",
  "more amiable": "한결 온순해진 듯",
  "really chill": "아주 느긋해진 듯",
  friendly: "우호적인 듯",
  approachable: "친근해 보이는 듯",
  bummed: "울적함을",
  sad: "슬픔을",
  displeased: "불쾌해하는 듯",
  surprised: "놀란 듯",
  happy: "기뻐하는 듯",
  pleased: "만족스러운 듯",
  calmer: "한결 진정된 듯",
  miffed: "언짢은 듯",
  "slightly mollified": "조금 누그러진 듯",
  mollified: "화가 누그러진 듯",
  "cosmic (not a new fact)": "우주적인 듯(새삼스러운 사실은 아니지만)",
  groovy: "기분이 좋아진 듯",
  angry: "화난 듯",
  furious: "격노한 듯",
  enraged: "분노한 듯",
  irate: "몹시 화난 듯",
  upset: "언짢은 듯",
  outraged: "격분한 듯",
  infuriated: "격노한 듯",
  horrified: "경악한 듯",
  concerned: "걱정스러운 듯",
  cursed: "저주받은 상태",
  blessed: "축복받은 상태",
  uncursed: "일반 상태",
  restored: "복구되었습니다",
  refreshed: "새로워졌습니다",
  deserted: "버려진",
  untended: "주인이 없는",
  rusty: "녹슨",
  corroded: "부식된",
  "non-paying": "돈을 내지 않는",
  rude: "무례한",
  mortal: "필멸자",
  creature: "미물",
  sinner: "죄인",
  infidel: "이교도",
  choke: "질식하지",
  die: "죽지",
};

const GOD_VOICE_KO: Readonly<Record<string, string>> = {
  "booms out": "우렁차게 울려 퍼집니다",
  "rings out": "장엄하게 울려 퍼집니다",
  booms: "우렁차게 울립니다",
  thunders: "천둥처럼 울립니다",
  echoes: "메아리칩니다",
  resonates: "울려 퍼집니다",
  whispers: "속삭입니다",
  rumbles: "우르릉 울립니다",
  intones: "엄숙히 읊조립니다",
};

const GOD_QUOTE_KO: Readonly<Record<string, string>> = {
  '"thou hast angered me."': '"네가 나를 노하게 하였노라."',
  '"use my gift wisely!"': '"나의 선물을 지혜롭게 사용하라!"',
  '"how darest thou desecrate my altar!"': '"감히 나의 제단을 더럽히다니!"',
  '"thou hast pleased me with thy progress,"': '"네 정진이 나를 기쁘게 하였노라,"',
  '"vile creature, thou durst call upon me?"': '"추악한 존재여, 네가 감히 나를 부르느냐?"',
  '"walk no more, perversion of nature!"': '"자연의 섭리를 거스르는 자여, 더는 걷지 못하리라!"',
  '"i believe it not!"': '"믿을 수 없구나!"',
  '"mortal, thou hast done well!"': '"필멸자여, 참으로 잘하였노라!"',
  '"suffer, infidel!"': '"고통을 받으라, 이교도여!"',
};

const MON_NOISE_KO: Readonly<Record<string, string>> = {
  "makes no sound": "아무 소리도 내지 않습니다",
  "whispers inaudibly. all you can make out is \"moon\"":
    "들릴 듯 말 듯 속삭입니다. 겨우 알아들을 수 있는 말은 \"달\"뿐입니다",
  "describes a recent article in \"spelunker today\" magazine":
    "\"동굴 탐험가 투데이\" 최신호 기사에 대해 이야기합니다",
  "complains about unpleasant dungeon conditions": "열악한 던전 환경을 불평합니다",
  "is busy reading a copy of sandman #8": "샌드맨 8권을 읽느라 정신이 팔려 있습니다",
  "shouts \"fee fie foe foo!\" and guffaws": "\"피 파이 포 푸!\"라고 외치며 호탕하게 웃습니다",
  "complains about a diet of mutton": "양고기 식단을 불평합니다",
  "asks you about the one ring": "절대 반지에 대해 묻습니다",
  "wants nothing to do with you": "당신과 엮이고 싶어 하지 않습니다",
  "discusses dungeon exploration": "던전 탐험에 대해 이야기합니다",
  "asks for a potion of healing": "치유의 물약을 달라고 청합니다",
  "seems to mutter a cantrip": "짧은 주문을 중얼거리는 듯합니다",
  "mumbles incomprehensibly": "알아들을 수 없는 말을 중얼거립니다",
  "talks about spellcraft": "마법술에 대해 이야기합니다",
  "talks about mining": "채광에 대해 이야기합니다",
  "discusses hunting": "사냥에 대해 이야기합니다",
  "wails mournfully": "구슬프게 통곡합니다",
  "comes on to you": "은근히 추파를 던집니다",
  "buzzes angrily": "성난 듯 윙윙거립니다",
  "threatens you": "당신을 위협합니다",
  "imitates you": "당신을 흉내 냅니다",
  "cajoles you": "당신을 살살 구슬립니다",
  "curses orcs": "오크들을 저주합니다",
  howls: "울부짖습니다",
  whines: "낑낑거립니다",
  whimpers: "훌쩍거리며 웁니다",
  yips: "깽깽 짖습니다",
  barks: "짖습니다",
  growls: "으르렁거립니다",
  yowls: "날카롭게 웁니다",
  yelps: "깨갱 소리를 냅니다",
  meows: "야옹거립니다",
  purrs: "그르렁거립니다",
  mews: "야옹 하고 웁니다",
  snarls: "으르렁거리며 이빨을 드러냅니다",
  roars: "포효합니다",
  squeaks: "찍찍거립니다",
  squeals: "끽끽 비명을 지릅니다",
  squawks: "깩깩 울어댑니다",
  screeches: "날카롭게 깩 소리를 지릅니다",
  screaks: "끼익 소리를 냅니다",
  hisses: "쉬익거립니다",
  drones: "웅웅거립니다",
  buzzes: "윙윙거립니다",
  grunts: "낮게 끙 소리를 냅니다",
  neighs: "히히힝 하고 웁니다",
  whinnies: "낮게 히힝거립니다",
  whickers: "나직하게 콧소리를 냅니다",
  moos: "음메 하고 웁니다",
  lows: "나직이 음메 하고 웁니다",
  bellows: "우렁차게 포효합니다",
  chirps: "짹짹거립니다",
  wails: "통곡합니다",
  groans: "신음합니다",
  moans: "괴롭게 신음합니다",
  gurgles: "꾸르륵거립니다",
  burbles: "보글거리며 중얼거립니다",
  trumpets: "나팔처럼 우렁차게 울부짖습니다",
  shrieks: "날카롭게 비명을 지릅니다",
  screams: "비명을 지릅니다",
  giggles: "킥킥 웃습니다",
  chuckles: "키득키득 웃습니다",
  snickers: "낄낄거립니다",
  laughs: "웃음을 터뜨립니다",
  arches: "등을 바짝 세웁니다",
  recoils: "흠칫 뒤로 물러납니다",
  bluffs: "허세를 부립니다",
  quivers: "부르르 떱니다",
  thrashes: "몸부림칩니다",
  cringes: "움츠러듭니다",
  commotions: "소란을 피웁니다",
  beeps: "삐 소리를 냅니다",
  boings: "통 하고 튕기는 소리를 냅니다",
  sings: "노래를 부릅니다",
  belches: "크게 트림합니다",
  creaks: "삐걱거립니다",
  coughs: "기침합니다",
  rattles: "달그락거립니다",
  ululates: "구슬프게 울부짖습니다",
  pops: "뻥 소리를 냅니다",
  jingles: "딸랑거립니다",
  sniffles: "훌쩍거립니다",
  tinkles: "짤랑거립니다",
  eeps: "익 소리를 냅니다",
  clatters: "덜그럭거립니다",
  hums: "흥얼거립니다",
  sizzles: "지글거립니다",
  twitters: "지저귑니다",
  wheezes: "쉭쉭 숨을 몰아쉽니다",
  rustles: "바스락거립니다",
  honks: "빵빵거립니다",
  lisps: "혀 짧은 소리를 냅니다",
  yodels: "요들송을 부릅니다",
  coos: "구구거립니다",
  burps: "트림합니다",
  booms: "우렁차게 울립니다",
  murmurs: "중얼거립니다",
  oinks: "꿀꿀거립니다",
  quacks: "꽥꽥거립니다",
  rumbles: "우르릉거립니다",
  twangs: "팅 하고 튕기는 소리를 냅니다",
  toots: "뿌우 소리를 냅니다",
  gargles: "가글 소리를 냅니다",
  hoots: "부엉부엉 웁니다",
  warbles: "지저귀듯 노래합니다",
};

const MON_NOISE_RE = new RegExp(
  `^(.+?)\\s+(${Object.keys(MON_NOISE_KO)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})([.!])$`,
  "i"
);

const IZCHAK_LINE_KO: Readonly<Record<string, string>> = {
  "says: 'these shopping malls give me a headache.'":
    "말합니다: '이런 쇼핑몰들은 골치가 아프군요.'",
  "says: 'slow down. think clearly.'":
    "말합니다: '서두르지 마세요. 차분히 생각하세요.'",
  "says: 'you need to take things one at a time.'":
    "말합니다: '일은 한 번에 하나씩 차근차근 처리해야 합니다.'",
  "says: 'i don't like poofy coffee... give me colombian supremo.'":
    "말합니다: '거품만 잔뜩 든 커피는 별로예요... 콜롬비아 수프리모가 최고죠.'",
  "says that getting the devteam's agreement on anything is difficult.":
    "개발팀의 합의를 끌어내는 건 무엇이든 어렵다고 말합니다.",
  "says that he has noticed those who serve their deity will prosper.":
    "자신의 신을 섬기는 이들이 번영하는 것을 보아 왔다고 말합니다.",
  "says: 'don't try to steal from me - i have friends in high places!'":
    "말합니다: '내 물건을 훔칠 생각은 마세요. 높은 곳에 든든한 친구들이 있으니까요!'",
  "says: 'you may well need something from this shop in the future.'":
    "말합니다: '앞으로 이 가게의 물건이 꼭 필요해질 날이 올 겁니다.'",
  "comments about the valley of the dead as being a gateway.":
    "죽은 자의 계곡이 일종의 관문이라는 이야기를 꺼냅니다.",
};

const IZCHAK_RE = new RegExp(
  `^(.+?)\\s+(${Object.keys(IZCHAK_LINE_KO)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})$`,
  "i"
);

function stripPossessive(raw: string): string {
  return raw.trim().replace(/(?:'s|s')$/i, "");
}

function trMon(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  const low = s.toLowerCase();
  if (low === "he") return "그";
  if (low === "she") return "그녀";
  if (low === "it") return "그것";
  if (low === "the shopkeeper" || low === "shopkeeper") return "상점 주인";
  if (low === "the guard" || low === "guard" || low === "the vault guard") return "금고 경비병";
  if (low === "the priest" || low === "priest") return "사제";
  if (low === "the priestess" || low === "priestess") return "여사제";
  if (low === "a nearby voice") return "가까운 목소리";
  const m = tr.mon(s);
  return m;
}

function trDeity(raw: string, tr: KoSlotTranslators): string {
  const clean = stripPossessive(raw);
  const d = tr.deity(clean);
  if (d !== clean) return d;
  return trMon(clean, tr);
}

function trEnt(raw: string, tr: KoSlotTranslators): string {
  const s = raw.trim();
  const d = tr.deity(s);
  if (d !== s) return d;
  const m = trMon(s, tr);
  if (/[\uAC00-\uD7A3]/.test(m)) return m;
  const it = tr.item(s);
  if (/[\uAC00-\uD7A3]/.test(it)) return it;
  return tr.terr(s);
}

function trShopPlace(ownerRaw: string, shopRaw: string, tr: KoSlotTranslators): string {
  const ownerLow = ownerRaw.trim().toLowerCase();
  const shopKey = shopRaw.trim().toLowerCase();
  const shopKo = SHOP_TYPE_KO[shopKey] || `${tr.item(shopRaw.trim())} 상점`;
  if (ownerLow === "his" || ownerLow === "her" || ownerLow === "its" || ownerLow === "their") {
    return `자신의 ${shopKo}`;
  }
  const ownerClean = stripPossessive(ownerRaw);
  const ownerKo = trMon(ownerClean, tr);
  return `${ownerKo}의 ${shopKo}`;
}

function trCurrency(amount: string, unitRaw?: string): string {
  const u = (unitRaw || "").trim().toLowerCase();
  if (u.startsWith("gold piece")) return `금화 ${amount}닢`;
  return `${amount} 조크미드`;
}

function trAlign(raw: string): string {
  const k = raw.trim().toLowerCase();
  return ALIGN_KO[k] || raw.trim();
}

function trMood(raw: string, tr: KoSlotTranslators): string {
  const k = raw.trim().toLowerCase();
  return MOOD_KO[k] || trEnt(raw, tr);
}

function trVocative(raw: string, tr: KoSlotTranslators): string {
  const noun = trMood(raw, tr);
  return tr.withJosa(noun, "이/가").endsWith("이") ? `${noun}이여` : `${noun}여`;
}

function withIrago(noun: string, tr: KoSlotTranslators): string {
  return tr.withJosa(noun, "이/가").endsWith("이") ? `${noun}이라고` : `${noun}라고`;
}

function trDeityMoodClause(raw: string, tr: KoSlotTranslators): string {
  const k = raw.trim().toLowerCase();
  const map: Readonly<Record<string, string>> = {
    displeased: "불쾌해하신다고",
    angry: "노여워하신다고",
    miffed: "언짢아하신다고",
    upset: "언짢아하신다고",
    furious: "격노하셨다고",
    enraged: "격노하셨다고",
    infuriated: "격노하셨다고",
    outraged: "격분하셨다고",
    irate: "몹시 노여워하신다고",
    horrified: "경악하셨다고",
    concerned: "우려하신다고",
    mollified: "화가 누그러지셨다고",
    "slightly mollified": "화가 조금 누그러지셨다고",
    calmer: "한결 진정되셨다고",
    happy: "기뻐하신다고",
    groovy: "기뻐하신다고",
    pleased: "흡족해하신다고",
  };
  if (map[k]) return `${map[k]} 느낍니다.`;
  const mood = trMood(raw, tr);
  return mood.endsWith("듯") ? `${mood} 느낍니다.` : `${mood} 있다고 느낍니다.`;
}

function trBody(raw: string): string {
  const clean = raw.trim().replace(/^(?:your|his|her|its|the|a|an)\s+/i, "").toLowerCase();
  const map: Readonly<Record<string, string>> = {
    hand: "손",
    hands: "양손",
    foot: "발",
    feet: "양발",
    head: "머리",
    eye: "눈",
    eyes: "양눈",
    arm: "팔",
    arms: "양팔",
    leg: "다리",
    legs: "양다리",
    neck: "목",
    stomach: "배",
    belly: "배",
    spine: "등골",
    back: "등",
    paw: "앞발",
    paws: "앞발",
    claw: "발톱",
    claws: "발톱",
    palm: "손바닥",
    face: "얼굴",
    shoulder: "어깨",
  };
  return map[clean] || raw.trim();
}

function trColor(raw: string): string {
  const clean = raw.trim().replace(/^(?:a|an)\s+/i, "").toLowerCase();
  const map: Readonly<Record<string, string>> = {
    amber: "호박빛",
    "light blue": "하늘빛",
    blue: "푸른",
    white: "하얀",
    black: "검은",
    gray: "회색",
    grey: "회색",
    red: "붉은",
    green: "초록빛",
    yellow: "노란",
    orange: "주황빛",
    purple: "보라빛",
    violet: "보라빛",
    silver: "은빛",
    gold: "금빛",
    golden: "황금빛",
    bright: "눈부신",
    dark: "어두운",
    brilliant: "찬란한",
    glowing: "빛나는",
    shimmering: "아른거리는",
  };
  return map[clean] || clean;
}

function trDamageVerb(raw: string): string {
  const k = raw.trim().toLowerCase();
  const map: Readonly<Record<string, string>> = {
    damage: "훼손하려",
    destroy: "파괴하려",
    break: "부수려",
    "break down": "부수려",
    dig: "파내려",
    "dig into": "파고들려",
    burn: "불태우려",
    kick: "걷어차려",
    steal: "훔치려",
    take: "가져가려",
    touch: "건드리려",
    "pick up": "주우려",
  };
  return map[k] || "건드리려";
}

function trShopVerb(raw: string): string {
  const k = raw.trim().toLowerCase();
  const map: Readonly<Record<string, string>> = {
    says: "말합니다",
    mentions: "언급합니다",
    "points out": "지적합니다",
    "makes it clear": "단호히 밝힙니다",
    "reminds you": "상기시킵니다",
    complains: "불평합니다",
    "warns you": "경고합니다",
    indicates: "내비칩니다",
    "indicates concern": "우려를 내비칩니다",
  };
  return map[k] || "알립니다";
}

export const shopsReligionPack: KoMessagePack = {
  exact: {
    // ball.c (6)
    "startled, you drop the iron ball.": "깜짝 놀라 쇠구슬을 떨어뜨렸습니다.",
    "you feel a tug from the iron ball.": "쇠구슬이 잡아당기는 느낌이 듭니다.",
    "you are jerked back by the iron ball!": "쇠구슬에 뒤로 확 끌려갔습니다!",
    "you lose your grip on the iron ball.": "쇠구슬을 놓치고 말았습니다.",
    "the iron ball drags you downstairs!": "쇠구슬이 아래층으로 끌어내립니다!",
    "the iron ball smacks into you!": "쇠구슬에 세게 얻어맞았습니다!",

    // dog.c (4)
    "... into a pile of dust.": "... 그대로 한 줌의 재가 되었습니다.",
    "there seems to be nothing available for a familiar.": "사역마로 삼을 만한 존재가 없는 듯합니다.",
    "the figurine writhes and then shatters into pieces!": "조각상이 꿈틀거리더니 산산조각 나 버렸습니다!",
    "you get a bad feeling about this.": "불길한 예감이 듭니다.",

    // dogmove.c (2)
    "your leash goes slack.": "목줄이 느슨해졌습니다.",
    "you get released!": "속박에서 풀려났습니다!",

    // end.c (6)
    "you are a very tricky wizard, it seems.": "꽤나 교활한 마법사이신 듯하군요.",
    "but wait...": "하지만 잠깐...",
    "you vomit ...": "토해 냈습니다...",
    "you feel much better!": "기분이 훨씬 나아졌습니다!",
    "the medallion crumbles to dust!": "생명의 아뮬렛이 가루가 되어 흩어졌습니다!",
    "unfortunately you are still genocided...": "안타깝게도 여전히 멸종된 종족입니다...",

    // minion.c (12)
    "\"thou shalt pay for thine indiscretion!\"": "\"네 경솔함의 대가를 치르리라!\"",
    "you feel tension building.": "팽팽한 긴장감이 감돕니다.",
    "you refuse.": "거절했습니다.",
    "\"since you desire conflict, have some more!\"": "\"분쟁을 원한다면 더 안겨 주지!\"",
    "a voice booms:": "목소리가 우렁차게 울립니다:",
    "you feel a booming voice:": "우렁찬 목소리의 울림이 느껴집니다:",
    "\"thy desire for conflict shall be fulfilled!\"": "\"분쟁을 향한 네 갈망을 채워 주리라!\"",
    "a voice whispers:": "목소리가 속삭입니다:",
    "you feel a soft voice:": "부드러운 목소리의 울림이 느껴집니다:",
    "\"thou hast been worthy of me!\"": "\"너는 내게 합당한 자였노라!\"",
    "an angel appears near you.": "곁에 천사가 나타났습니다.",
    "you feel the presence of a friendly angel near you.": "곁에 우호적인 천사의 기운이 느껴집니다.",

    // pray.c (41)
    "you can breathe again.": "다시 숨을 쉴 수 있습니다.",
    "your surroundings change.": "주변 풍경이 바뀌었습니다.",
    "you feel much slimmer.": "몸이 한결 가벼워진 기분입니다.",
    "your shape becomes uncertain.": "형체가 불분명해집니다.",
    "there's a tiger in your tank.": "몸속에서 호랑이 같은 활력이 솟구칩니다.",
    "you feel in good health again.": "건강을 되찾은 기분입니다.",
    "looks like you are back in kansas.": "제자리로 돌아온 듯합니다.",
    "suddenly a bolt of lightning comes down at you from the heavens!": "갑자기 하늘에서 벼락이 내리꽂혔습니다!",
    "suddenly, a bolt of lightning strikes you!": "갑자기 벼락이 내리쳤습니다!",
    "for some reason you're unaffected.": "어쩐지 아무런 피해도 입지 않았습니다.",
    "it seems not to affect you.": "아무 영향도 없는 듯합니다.",
    "a wide-angle disintegration beam hits you!": "광역 분해 광선에 정통으로 맞았습니다!",
    "\"thou cannot escape my wrath, mortal!\"": "\"필멸자여, 나의 분노를 피할 수 없으리라!\"",
    "\"thou must relearn thy lessons!\"": "\"가르침을 처음부터 다시 배워야 하리라!\"",
    "\"i crown thee... the hand of elbereth!\"": "\"그대를 엘베레스의 손으로 봉하노라!\"",
    "\"thou shalt be my envoy of balance!\"": "\"그대는 내 균형의 사자가 되리라!\"",
    "your sword shines brightly for a moment.": "검이 잠시 눈부시게 빛났습니다.",
    "you feel unworthy.": "스스로 자격이 부족하다고 느껴집니다.",
    "\"to enter the castle, thou must play the right tune!\"": "\"성에 들어가려면 올바른 선율을 연주해야 하느니라!\"",
    "you hear a divine music...": "신성한 음악 소리가 들려옵니다...",
    "\"use it wisely in my name!\"": "\"나의 이름으로 지혜롭게 사용하라!\"",
    "your sacrifice sprouts wings and a propeller and roars away!": "제물에 날개와 프로펠러가 돋아나더니 굉음을 내며 날아가 버렸습니다!",
    "your sacrifice puffs up, swelling bigger and bigger, and pops!": "제물이 점점 크게 부풀어 오르더니 펑 하고 터져 버렸습니다!",
    "you feel the air around you grow charged...": "주변 공기에 강렬한 기운이 감돌기 시작합니다...",
    "then mercilessly snuffs out your life.": "그리고는 자비 없이 목숨을 거두어 갔습니다.",
    "you hear a nearby thunderclap.": "가까운 곳에서 천둥소리가 울렸습니다.",
    "oh, no.": "이런, 큰일 났습니다.",
    "you find the idea very satisfying.": "그 생각이 몹시 흡족합니다.",
    "you'll regret this infamous offense!": "이 불경한 죄를 뼈저리게 후회하게 될 것입니다!",
    "the blood covers the altar!": "피가 제단을 뒤덮었습니다!",
    "you are terrified, and unable to move.": "공포에 질려 몸을 움직일 수 없습니다.",
    "you are too impaired to perform the rite.": "상태가 온전치 않아 의식을 치를 수 없습니다.",
    "you feel you are thoroughly on the right path.": "올바른 길을 굳건히 걷고 있다고 느낍니다.",
    "so this is how you repay loyalty?": "충성심에 대한 보답이 고작 이것입니까?",
    "the gods seem tall.": "신들이 유난히 커 보입니다.",
    "you have a feeling of inadequacy.": "스스로 한없이 부족하게 느껴집니다.",
    "you realize that the gods are not like you and i.": "신들은 우리와 전혀 다른 존재임을 깨달았습니다.",
    "overall, there is a smell of fried onions.": "어쩐지 사방에서 양파 볶는 냄새가 납니다.",
    "you feel like you are falling apart.": "몸이 산산이 무너져 내리는 기분입니다.",
    "unfortunately, your voice falters.": "안타깝게도 목소리가 갈라져 나오지 않습니다.",
    "\"thou shalt pay, infidel!\"": "\"이교도여, 대가를 치르리라!\"",
    "you feel an urge to return to the surface.": "지상으로 돌아가고 싶은 충동이 듭니다.",
    "you feel ashamed.": "부끄러움이 밀려옵니다.",
    "you feel homesick.": "고향이 그리워집니다.",

    // sounds.c dialogues & ambient hallucination sounds
    "you hear queen beruthiel's cats!": "베루시엘 여왕의 고양이들 소리가 들립니다!",
    "you hear doctor dolittle!": "두리틀 박사의 목소리가 들립니다!",
    "you hear someone say \"no more woodchucks!\"": "누군가 \"마멋은 이제 그만!\"이라고 외치는 소리가 들립니다.",
    "you hear a loud zot!": "커다란 '조트!' 소리가 들립니다!",
    "you hear a soda fountain!": "탄산음료 기계 소리가 들립니다!",
    "you hear dishes being washed!": "설거지하는 소리가 들립니다!",
    "you hear donald duck!": "도널드 덕의 목소리가 들립니다!",
    "you hear general macarthur!": "맥아더 장군의 목소리가 들립니다!",
    "you hear neiman and marcus arguing!": "니먼과 마커스가 다투는 소리가 들립니다!",
    "you hear the quarterback calling the play.": "쿼터백이 작전을 외치는 소리가 들립니다.",
    "\"nevermore!\"": "\"다시는 없으리라!\"",
    "\"sorry, i'm all out of wishes.\"": "\"미안하지만 소원이 다 떨어졌소.\"",
    "\"i'm free!\"": "\"난 자유다!\"",
    "\"this will teach you not to disturb me!\"": "\"나를 방해하면 어떻게 되는지 똑똑히 보여 주마!\"",
    "\"get me out of here.\"": "\"여기서 나를 꺼내 줘.\"",
    "\"huh?\"": "\"응?\"",
    "\"what?\"": "\"뭐라고?\"",
    "\"eh?\"": "\"어?\"",
    "\"i can't see!\"": "\"앞이 보이지 않아!\"",
    "\"i'm trapped!\"": "\"덫에 걸렸어!\"",
    "\"phase one, collect underpants.\"": "\"1단계, 속옷을 모은다.\"",
    "\"phase three, profit!\"": "\"3단계, 이윤 창출!\"",
    "\"many enter the dungeon, and few return to the sunlit lands.\"": "\"수많은 이들이 던전에 들어오지만 햇빛 드는 땅으로 돌아가는 자는 극소수뿐이지.\"",
    "\"aloha.\"": "\"알로하.\"",
    "\"hello, sailor.\"": "\"안녕, 선원 아저씨.\"",
    "\"just the facts, sir.\"": "\"사실만 말씀해 주십시오, 나리.\"",
    "\"just the facts, ma'am.\"": "\"사실만 말씀해 주십시오, 부인.\"",
    "\"anything you say can be used against you.\"": "\"지금 하는 말은 모두 불리한 증거로 쓰일 수 있소.\"",
    "\"you're under arrest!\"": "\"당신을 체포한다!\"",
    "\"stop in the name of the law!\"": "\"법의 이름으로 멈춰라!\"",
    "\"it's not too late.\"": "\"아직 늦지 않았습니다.\"",
    "\"we're all doomed.\"": "\"우리는 모두 끝장났어.\"",
    "\"i hate this job!\"": "\"이 일은 정말 지긋지긋해!\"",
    "\"put that weapon away before you hurt someone!\"": "\"누구 다치기 전에 그 무기 치워요!\"",
    "\"doc, i can't help you unless you cooperate.\"": "\"선생님, 협조해 주셔야 도와드릴 수 있어요.\"",
    "\"please undress so i can examine you.\"": "\"진찰할 수 있게 옷을 벗어 주세요.\"",
    "\"take off your shirt, please.\"": "\"셔츠를 벗어 주세요.\"",
    "\"relax, this won't hurt a bit.\"": "\"긴장 푸세요, 조금도 안 아플 거예요.\"",
    "\"resistance is useless!\"": "\"저항은 무의미하다!\"",
    "\"you're dog meat!\"": "\"넌 개밥 신세다!\"",
    "\"surrender!\"": "\"항복하라!\"",
    "\"what lousy pay we're getting here!\"": "\"여기 급여가 정말 형편없군!\"",
    "\"the food's not fit for orcs!\"": "\"밥이 오크도 못 먹을 수준이야!\"",
    "\"my feet hurt, i've been on them all day!\"": "\"하루 종일 서 있었더니 발이 아파 죽겠네!\"",
    "\"who do you think you are, war?\"": "\"네가 무슨 전쟁이라도 되는 줄 아느냐?\"",
    "who do you think you are, war?": "네가 무슨 전쟁이라도 되는 줄 아느냐?",
    "\"15 minutes could save you 15 zorkmids.\"": "\"15분만 투자하면 15 조크미드를 아낄 수 있습니다.\"",
    "\"good evening to you master!\"": "\"좋은 밤입니다, 주인님!\"",
    "\"good day to you master. why do we not rest?\"": "\"안녕하십니까, 주인님. 잠시 쉬지 않으시겠습니까?\"",
    "\"i can stand this craving no longer!\"": "\"이 갈증을 더는 견딜 수 없소!\"",
    "\"child of the night, i can stand this craving no longer!\"": "\"밤의 아이여, 이 갈증을 더는 견딜 수 없소!\"",
    "\"i beg you, help me satisfy this growing craving!\"": "\"부탁하오, 커져 가는 이 갈증을 채울 수 있게 도와주오!\"",
    "\"child of the night, i beg you, help me satisfy this growing craving!\"": "\"밤의 아이여, 커져 가는 이 갈증을 채울 수 있게 도와주오!\"",
    "\"i find myself growing a little weary.\"": "\"조금 피로해지는군.\"",
    "\"child of the night, i find myself growing a little weary.\"": "\"밤의 아이여, 조금 피로해지는군.\"",
    "\"good feeding brother!\"": "\"풍성한 사냥 되길, 형제여!\"",
    "\"good feeding sister!\"": "\"풍성한 사냥 되길, 자매여!\"",
    "\"how nice to hear you, child of the night!\"": "\"목소리를 들으니 반갑구나, 밤의 아이여!\"",
    "\"i only drink... potions.\"": "\"나는 오직... 물약만 마실 뿐이오.\"",
    "\"this is my hunting ground that you dare to prowl!\"": "\"감히 내 사냥터를 어슬렁거리다니!\"",
    "\"fool! your silver sheen does not frighten me!\"": "\"어리석은 자여! 네 은빛 광택 따위는 두렵지 않다!\"",
    "\"young fool! your silver sheen does not frighten me!\"": "\"어린 애송이여! 네 은빛 광택 따위는 두렵지 않다!\"",
    "moreover, you have no gold.": "게다가 가진 금화도 없습니다.",
    "moreover, you seem to have no gold.": "게다가 가진 금화도 없는 듯합니다.",

    // priest.c (12)
    "you have an eerie feeling...": "으스스한 기분이 듭니다...",
    "you feel like you are being watched.": "누군가 지켜보는 듯한 기분이 듭니다.",
    "you sense a presence close by!": "가까운 곳에서 어떤 기척이 느껴집니다!",
    "you are frightened to death, and unable to move.": "죽을 만큼 겁에 질려 움직일 수 없습니다.",
    "\"begone! thou desecratest this holy place with thy presence.\"": "\"물러가라! 네 존재만으로도 이 성스러운 곳이 더럽혀진다.\"",
    "\"thou shalt regret thine action!\"": "\"네 행동을 후회하리라!\"",
    "\"cheapskate.\"": "\"구두쇠 같으니.\"",
    "\"i thank thee for thy contribution.\"": "\"시주에 감사하노라.\"",
    "\"thou art indeed a pious individual.\"": "\"참으로 독실한 신도이로구나.\"",
    "\"i bestow upon thee a blessing.\"": "\"그대에게 축복을 내리노라.\"",
    "\"thou hast been rewarded for thy devotion.\"": "\"그대의 헌신에 보답이 내려졌노라.\"",
    "\"thy selfless generosity is deeply appreciated.\"": "\"그대의 아낌없는 베풂에 깊이 감사하노라.\"",

    // quest.c (3)
    "you have converted.": "개종했습니다.",
    "\"sorry to say, this is a mere imitation of the true amulet of yendor.\"": "\"유감이지만 이것은 진짜 옌도르의 아뮬렛이 아니라 모조품일 뿐이네.\"",
    "\"i'm finally free!\"": "\"드디어 자유다!\"",

    // shk.c (34)
    "you have no room for the gold!": "금화를 담을 공간이 없습니다!",
    "the keystone kops appear!": "키스톤 경찰대가 나타났습니다!",
    "the keystone kops are after you!": "키스톤 경찰대가 뒤를 쫓고 있습니다!",
    "\"invisible customers are not welcome!\"": "\"투명한 손님은 사절입니다!\"",
    "the price is deducted from your credit.": "대금이 예치금에서 차감되었습니다.",
    "the price is partially covered by your credit.": "대금의 일부가 예치금으로 정산되었습니다.",
    "you can't see...": "앞이 보이지 않습니다...",
    "try again...": "다시 시도해 보십시오...",
    "you are generous to yourself.": "자기 자신에게는 참 후하시군요.",
    "there is no one there to receive your payment.": "그곳에는 대금을 받을 사람이 없습니다.",
    "but you have some gold stashed away.": "하지만 따로 숨겨 둔 금화가 있습니다.",
    "but you have hidden gold!": "하지만 숨겨 둔 금화가 있습니다!",
    "you pay that debt.": "그 빚을 갚았습니다.",
    "that debt is partially offset by your credit.": "빚의 일부가 예치금으로 상쇄되었습니다.",
    "you pay the remainder.": "나머지 금액을 지불했습니다.",
    "maybe you have some gold stashed away?": "어딘가에 숨겨 둔 금화가 있지 않을까요?",
    "\"no thanks, i'd hang onto that if i were you.\"": "\"사양하겠습니다. 저라면 그건 잘 간직해 두겠습니다.\"",
    "\"i won't stock that. take it out of here!\"": "\"그런 물건은 취급하지 않습니다. 당장 들고 나가십시오!\"",
    "you have no credit remaining.": "남은 예치금이 없습니다.",
    "you hear a scream, \"thief!\"": "\"도둑이야!\" 하는 외침이 들렸습니다.",
    "\"thank you, scum!\"": "\"고맙군, 이 악당아!\"",
    "\"thank you for your contribution to restock this recently plundered shop.\"": "\"최근 털린 상점의 재고를 채우는 데 보태 주셔서 감사합니다.\"",
    "\"out of my way, scum!\"": "\"비켜라, 이 악당아!\"",
    "you hear someone muttering an incantation.": "누군가 주문을 중얼거리는 소리가 들립니다.",
    "\"get your junk out of my wall!\"": "\"내 벽에서 잡동사니를 치워라!\"",
    "suddenly, a section of the wall closes up!": "갑자기 벽 한쪽이 닫히며 막혔습니다!",
    "suddenly, the shop door reappears!": "갑자기 상점 문이 다시 나타났습니다!",
    "you feel more claustrophobic than before.": "전보다 더 답답한 폐쇄감이 듭니다.",
    "the dungeon acoustics noticeably change.": "던전의 울림이 눈에 띄게 달라졌습니다.",
    "you feel like a common thief.": "좀도둑이 된 기분입니다.",
    "you hear an angry voice:": "분노에 찬 목소리가 들립니다:",
    "\"oh, yes! you'll pay!\"": "\"오, 물론이지! 톡톡히 대가를 치르게 해 주마!\"",
    "your credit is erased.": "예치금이 모두 말소되었습니다.",
    "\"you set it, you buy it!\"": "\"건드려 놓았으니 네가 사야 한다!\"",

    // steed.c (12)
    "saddle yourself? very funny...": "자기 자신에게 안장을 얹겠다고요? 참 재미있군요...",
    "shame on you!": "부끄러운 줄 아십시오!",
    "you can't saddle such a creature.": "그런 생물에게는 안장을 얹을 수 없습니다.",
    "maybe you should find a designated driver.": "대리운전 기사를 부르시는 편이 좋겠습니다.",
    "you won't fit on a saddle.": "안장에 몸이 맞지 않습니다.",
    "you can't do that while carrying so much stuff.": "짐을 너무 많이 들고 있어 할 수 없습니다.",
    "you are stuck here for now.": "당분간 이곳에서 꼼짝할 수 없습니다.",
    "you can't ride such a creature.": "그런 생물은 탈 수 없습니다.",
    "you aren't stealthy anymore.": "더는 은밀하게 움직일 수 없습니다.",
    "you can't. there isn't anywhere for you to stand.": "내릴 수 없습니다. 발을 디딜 곳이 없습니다.",
    "it felt good to get out of the rain.": "비를 피하고 나니 한결 기분이 좋습니다.",
    "you seem less noisy now.": "이제 소음이 한결 줄어든 듯합니다.",

    // vault.c (20 unique; "out of my way, scum!" already above)
    "you are encased in rock.": "바위 속에 갇혀 있습니다.",
    "someone else has entered the vault.": "다른 누군가가 금고에 들어왔습니다.",
    "\"what's going on here?\"": "\"여기서 무슨 일이 벌어지고 있는 거지?\"",
    "the other presence vanishes.": "다른 기척이 사라졌습니다.",
    "\"i'll be back when you're ready to speak to me!\"": "\"말할 준비가 되면 다시 오겠다!\"",
    "\"oh, yes, of course. sorry to have disturbed you.\"": "\"아, 그렇군요. 방해해서 죄송합니다.\"",
    "\"back from the dead, are you? i'll remedy that!\"": "\"죽음에서 돌아왔다고? 다시 돌려보내 주지!\"",
    "\"i don't know you.\"": "\"난 당신을 모르오.\"",
    "\"please follow me.\"": "\"저를 따라오십시오.\"",
    "\"you have hidden gold.\"": "\"금화를 숨기고 있군요.\"",
    "\"most likely all your gold was stolen from this vault.\"": "\"가진 금화는 십중팔구 이 금고에서 훔친 것이겠지.\"",
    "\"please drop that gold and follow me.\"": "\"그 금화를 내려놓고 저를 따라오십시오.\"",
    "you hear a distant chant.": "멀리서 주문 외는 소리가 들립니다.",
    "a mysterious force moves the gold into the vault.": "신비한 힘이 금화를 금고 안으로 옮겼습니다.",
    "the damaged vault's walls are magically restored!": "손상된 금고 벽이 마법으로 복구되었습니다!",
    "\"you've been warned, knave!\"": "\"분명히 경고했다, 이 악한아!\"",
    "\"well, begone.\"": "\"그럼, 어서 물러가거라.\"",
    "\"drop all your gold, scoundrel!\"": "\"가진 금화를 전부 내려놓아라, 이 불한당아!\"",
    "\"so be it, rogue!\"": "\"좋다, 네 뜻대로 해 주마, 이 도적놈아!\"",
    "\"move along!\"": "\"어서 지나가라!\"",
  },

  patterns: [
    // =========================================================================
    // ball.c — iron ball & chain
    // =========================================================================
    [
      /^The iron ball falls on your (.+)\.$/i,
      (m) => `쇠구슬이 ${trBody(m[1])} 위로 떨어졌습니다.`,
    ],
    [
      /^(.+?) does not protect you\.$/i,
      "{1:item:은/는} 제대로 막아 주지 못했습니다.",
    ],
    [
      /^You cannot (.*?)drag the heavy iron ball\.$/i,
      (m) => {
        const extra = m[1].trim().toLowerCase();
        if (extra.includes("carry all that")) {
          return "짐을 다 들고 있으면서 무거운 쇠공까지 끌 수는 없습니다.";
        }
        return "무거운 쇠공을 끌 수 없습니다.";
      },
    ],
    [
      /^Your (left|right) (.+?) is severely damaged\.$/i,
      (m, tr) => {
        const side = m[1].toLowerCase() === "left" ? "왼쪽" : "오른쪽";
        return `${side} ${tr.withJosa(trBody(m[2]), "이/가")} 심하게 다쳤습니다.`;
      },
    ],
    [
      /^Your (\S+) (\S+) is severely damaged\.$/i,
      (m, tr) => `${tr.withJosa(trBody(m[2]), "이/가")} 심하게 다쳤습니다.`,
    ],
    [
      /^You drop (.+?) and (.+?) (.+?) down the stairs with you\.$/i,
      "{1:item:을/를} 놓치는 바람에 함께 계단 아래로 굴러떨어졌습니다.",
    ],

    // =========================================================================
    // dog.c & dogmove.c — pets, leashes, feeding, shop theft
    // =========================================================================
    [
      /^(.+?) leash suddenly comes loose\.$/i,
      (m, tr) => `${trMon(stripPossessive(m[1]), tr)}의 목줄이 갑자기 풀려 버렸습니다.`,
    ],
    [
      /^(.+?) leash goes slack\.$/i,
      (m, tr) => `${trMon(stripPossessive(m[1]), tr)}의 목줄이 느슨해졌습니다.`,
    ],
    [
      /^(.+?) is still eating\.$/i,
      "{1:mon:은/는} 아직 식사 중입니다.",
    ],
    [
      /^(.+?) is still (eating|trapped|cursed|dagger)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "은/는")} 아직 ${trMood(m[2], tr)}입니다.`,
    ],
    [
      /^(.+?) seems quite (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "은/는")} 꽤 ${trMood(m[2], tr)} 보입니다.`,
    ],
    [
      /^(.+?) seems uninterested(?: in the rest)?(.*)\.$/i,
      (m, tr) =>
        m[0].toLowerCase().includes("in the rest")
          ? `${tr.withJosa(trMon(m[1], tr), "은/는")} 나머지에는 관심이 없어 보입니다.`
          : `${tr.withJosa(trMon(m[1], tr), "은/는")} 관심이 없어 보입니다.`,
    ],
    [
      /^(.+?) seems unaffected\.$/i,
      "{1:mon:은/는} 아무런 영향을 받지 않은 듯합니다.",
    ],
    [
      /^(.+?) seems to be demanding something\.$/i,
      "{1:mon:이/가} 무언가를 요구하는 듯합니다.",
    ],
    [
      /^(.+?) seems (.+?) over your return to (.+?) (.+)!$/i,
      (m, tr) => {
        const a = m[2].trim().toLowerCase();
        const mood =
          a === "quite upset"
            ? "몹시 언짢아하는"
            : a === "ticked off"
              ? "단단히 화가 난"
              : a === "furious"
                ? "극도로 격노한"
                : "매우 화가 난";
        return `${tr.withJosa(trMon(m[1], tr), "은/는")} ${trShopPlace(m[3], m[4], tr)}에 돌아온 것을 보고 ${mood} 듯합니다!`;
      },
    ],
    [
      /^(.+?) seems (.+?) that you want to sell that\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "은/는")} 그 물건을 팔려 하자 ${trMood(m[2], tr)} 보입니다.`,
    ],
    [
      /^(.+?) seems (more amiable|really chill|slightly mollified|mollified|cosmic \(not a new fact\)|groovy|happy|pleased|calmer|dagger)\.$/i,
      (m, tr) => `${tr.withJosa(trDeity(m[1], tr), "은/는")} ${trMood(m[2], tr)} 보입니다.`,
    ],
    [
      /^(.+?) catches (?!fire\b|light\b)(.+?)(, or vice versa!|\.)?$/i,
      (m, tr) => {
        const vice = (m[3] || "").includes("vice versa") ? ", 어쩌면 그 반대일지도 모릅니다!" : ".";
        return `${tr.withJosa(trMon(m[1], tr), "이/가")} ${tr.withJosa(tr.item(m[2]), "을/를")} 받아 물었습니다${vice}`;
      },
    ],
    [
      /^(.+?) (?:seems unable|refuses|\S+) to look you in the (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "은/는")} ${tr.withJosa(trBody(m[2]), "을/를")} 똑바로 마주 보지 못합니다.`,
    ],
    [
      /^(.+?) avoids your gaze\.$/i,
      "{1:mon:이/가} 시선을 피합니다.",
    ],
    [
      /^(.+?) spits (.+?) out in disgust!$/i,
      "{1:mon:이/가} 역겨워하며 {2:item:을/를} 뱉어 냈습니다!",
    ],
    [
      /^That (.+?) will cost you (\d+) (.+)\.$/i,
      (m, tr) => `그 ${tr.item(m[1])} 값은 ${trCurrency(m[2], m[3])}입니다.`,
    ],
    [
      /^You feel worried about (.+)\.$/i,
      "{1:mon:이/가} 걱정됩니다.",
    ],
    [
      /^You feel (sad|bummed|dagger) for a moment\.$/i,
      (m, tr) => `잠시 ${trMood(m[1], tr)} 느낍니다.`,
    ],
    [
      /^You (?:see|sense that|\S+) (.+?) (?:appear|has appeared|\S+) where (.+?) was!$/i,
      (m, tr) => `${tr.withJosa(trMon(m[2], tr), "이/가")} 있던 자리에 ${tr.withJosa(trEnt(m[1], tr), "이/가")} 나타났습니다!`,
    ],
    [
      /^You sense that (.+?) feels rather (.+?)-ish\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 어딘가 ${trEnt(m[2], tr)} 같은 기분을 느끼는 듯합니다.`,
    ],
    [
      /^(.+?) digs in\.$/i,
      "{1:mon:이/가} 먹기 시작합니다.",
    ],
    [
      /^(.+?) starves\.$/i,
      "{1:mon:이/가} 굶어 죽었습니다.",
    ],
    [
      /^(.+?) is confused from hunger\.$/i,
      "{1:mon:이/가} 굶주림으로 혼란에 빠졌습니다.",
    ],
    [
      /^(.+?) breaks loose of (.+?) leash!$/i,
      "{1:mon:이/가} 목줄을 끊고 풀려났습니다!",
    ],
    [
      /^(.+?) (\S+) reluctantly (?:over|onto|\S+) (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 마지못해 ${tr.terr(m[3])} 위로 발을 옮겼습니다.`,
    ],
    [
      /^It (devours|eats|dagger) (.+)\.$/i,
      (m, tr) =>
        m[1].toLowerCase() === "devours"
          ? `무언가가 ${tr.withJosa(tr.item(m[2]), "을/를")} 게걸스럽게 삼켰습니다.`
          : `무언가가 ${tr.withJosa(tr.item(m[2]), "을/를")} 먹었습니다.`,
    ],
    [
      /^(.+?) devours (.+)\.$/i,
      "{1:mon:이/가} {2:item:을/를} 게걸스럽게 삼켰습니다.",
    ],
    [
      /^(.+?) eats (.+)\.$/i,
      "{1:mon:이/가} {2:item:을/를} 먹었습니다.",
    ],
    [
      /^The goblin dagger dagger\.$/i,
      "고블린이 단검을 먹었습니다.",
    ],

    // =========================================================================
    // end.c — life saving, release, death prompts
    // =========================================================================
    [
      /^You release (.+)\.$/i,
      "{1:mon:을/를} 놓아 주었습니다.",
    ],
    [
      /^(.+?) releases you\.$/i,
      "{1:mon:이/가} 당신을 놓아 주었습니다.",
    ],
    [
      /^Your medallion (.+)!$/i,
      (m) => {
        const low = m[1].toLowerCase();
        if (low.includes("warm")) return "생명의 아뮬렛이 따뜻해집니다!";
        return "생명의 아뮬렛이 빛나기 시작합니다!";
      },
    ],
    [
      /^OK, so you don't (.+)\.$/i,
      (m, tr) => `좋습니다, ${trMood(m[1], tr)} 않았습니다.`,
    ],
    [
      /^Do not pass Go\. Do not collect 200 (.+)\.$/i,
      "출발지를 지나지 마십시오. 200 조크미드도 받을 수 없습니다.",
    ],
    [
      /^Your (?:body rises from the dead|revenant persists|\S+) as (.+?)\.\.\.$/i,
      "육신이 {1:mon:으로/로} 되살아납니다...",
    ],

    // =========================================================================
    // minion.c — summoned minions, demons, angels
    // =========================================================================
    [
      /^(.+?) looks puzzled for a moment\.$/i,
      "{1:mon:이/가} 잠시 어리둥절한 표정을 짓습니다.",
    ],
    [
      /^(.+?) appears in a (.+?) of (.+)!$/i,
      "{1:mon:이/가} {3:ent} 구름 속에서 나타났습니다!",
    ],
    [
      /^The voice of (.+?) booms:$/i,
      "{1:deity}의 목소리가 우렁차게 울립니다:",
    ],
    [
      /^You feel (.+?) booming voice:$/i,
      (m, tr) => `${trDeity(m[1], tr)}의 우렁찬 목소리가 느껴집니다:`,
    ],
    [
      /^(.+?) appears before you\.$/i,
      "{1:mon:이/가} 눈앞에 나타났습니다.",
    ],
    [
      /^(.+?) looks very angry\.$/i,
      "{1:mon:이/가} 몹시 화가 난 표정입니다.",
    ],
    [
      /^(.+?) says, "Good hunting, (.+)\."$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 말합니다: "좋은 사냥 되길, ${m[2]}."`,
    ],
    [
      /^(.+?) demands (\d+) (.+?) for safe passage\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 안전한 통행의 대가로 ${tr.withJosa(trCurrency(m[2], m[3]), "을/를")} 요구합니다.`,
    ],
    [
      /^(.+?) vanishes, laughing about cowardly mortals\.$/i,
      "{1:mon:이/가} 겁쟁이 필멸자를 비웃으며 사라졌습니다.",
    ],
    [
      /^(.+?) scowls at you menacingly, then vanishes\.$/i,
      "{1:mon:이/가} 험악하게 노려보더니 사라졌습니다.",
    ],
    [
      /^(.+?) gets angry\.\.\.$/i,
      "{1:mon:이/가} 분노하기 시작합니다...",
    ],
    [
      /^You try to shortchange (.+?), but fumble\.$/i,
      "{1:mon:을/를} 속여 덜 주려다 그만 실수했습니다.",
    ],
    [
      /^You give (.+?) all your(?: openly kept|\S*) gold\.$/i,
      "{1:mon}에게 가진 금화를 모두 건넸습니다.",
    ],
    [
      /^You give (.+?) the (\d+) gold piece\S* (.+?) asked for\.$/i,
      (m, tr) => `${trMon(m[1], tr)}에게 요구받은 금화 ${m[2]}닢을 건넸습니다.`,
    ],
    [
      /^You give (.+?) (\d+) (.+)\.$/i,
      (m, tr) => `${trMon(m[1], tr)}에게 ${tr.withJosa(trCurrency(m[2], m[3]), "을/를")} 건넸습니다.`,
    ],
    [
      /^(.+?) rebukes you, saying:$/i,
      "{1:mon:이/가} 꾸짖으며 말합니다:",
    ],
    [
      /^(.+?) signs something\.$/i,
      "{1:mon:이/가} 수화로 무언가를 전합니다.",
    ],
    [
      /^(.+?) (?:says|mutters|whispers|mumbles|chants|growls|hisses|snarls|murmurs|utters|dagger) something\.$/i,
      "{1:mon:이/가} 무언가를 중얼거립니다.",
    ],

    // =========================================================================
    // pray.c — altars, sacrifices, prayers, divine wrath & boons
    // =========================================================================
    [
      /^Your (.+?) are no longer slippery\.$/i,
      (m, tr) => `${tr.withJosa(trBody(m[1]), "이/가")} 더 이상 미끄럽지 않습니다.`,
    ],
    [
      /^Your (.+?) feels content\.$/i,
      (m, tr) => `${tr.withJosa(trBody(m[1]), "이/가")} 든든하고 편안해졌습니다.`,
    ],
    [
      /^You feel (.*?)stronger\.$/i,
      (m) =>
        m[1].toLowerCase().includes("much")
          ? "몸이 훨씬 더 강해진 기분입니다."
          : "몸이 더 강해진 기분입니다.",
    ],
    [
      /^It strikes (.+)!$/i,
      "벼락이 {1:mon:을/를} 강타했습니다!",
    ],
    [
      /^(.+?) fries to a crisp!$/i,
      "{1:mon:이/가} 바삭하게 타 버렸습니다!",
    ],
    [
      /^(.+?) is not deterred\.\.\.$/i,
      "{1:deity:은/는} 굴하지 않습니다...",
    ],
    [
      /^A wide-angle disintegration beam aimed at you hits (.+)!$/i,
      "당신을 겨눈 광역 분해 광선이 {1:mon:을/를} 강타했습니다!",
    ],
    [
      /^(.+?) disintegrates into a pile of dust!$/i,
      "{1:mon:이/가} 한 줌의 재로 흩어졌습니다!",
    ],
    [
      /^You bask in its (.+?) glow for a minute\.\.\.$/i,
      (m) => `잠시 동안 ${trColor(m[1])} 광채에 휩싸였습니다...`,
    ],
    [
      /^"Destroy (.+?), my servants!"$/i,
      "\"나의 종복들이여, 저 자를 파멸시켜라!\"",
    ],
    [
      /^You feel that (.+?) is (well-pleased|pleased as punch|pleased|satisfied|ticklish|full)\.$/i,
      (m, tr) => {
        const k = m[2].toLowerCase();
        const moodKo =
          k === "well-pleased"
            ? "몹시 흡족해하신다고"
            : k === "pleased"
              ? "흡족해하신다고"
              : k === "satisfied"
                ? "만족해하신다고"
                : k === "pleased as punch"
                  ? "더없이 신나하신다고"
                  : k === "ticklish"
                    ? "간지러워하신다고"
                    : "배불러하신다고";
        return `${tr.withJosa(trDeity(m[1], tr), "이/가")} ${moodKo} 느낍니다.`;
      },
    ],
    [
      /^You feel that (.+?) is (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trDeity(m[1], tr), "이/가")} ${trDeityMoodClause(m[2], tr)}`,
    ],
    [
      /^"Thou (.+?), (.+)\."$/i,
      (m, tr) => {
        const clause = m[1].toLowerCase().includes("strayed")
          ? "그릇된 길로 벗어났구나"
          : "참으로 오만하구나";
        return `"${clause}, ${trVocative(m[2], tr)}."`;
      },
    ],
    [
      /^(.+?) glow surrounds you\.$/i,
      (m) => `${trColor(m[1])} 광채가 몸을 감쌉니다.`,
    ],
    [
      /^"Thou durst (.+?) me\?"$/i,
      (m) =>
        m[1].toLowerCase().includes("scorn")
          ? "\"네가 감히 나를 모독하느냐?\""
          : "\"네가 감히 나를 부르느냐?\"",
    ],
    [
      /^"Then die, (.+)!"$/i,
      (m, tr) => `"그렇다면 죽어라, ${trVocative(m[1], tr)}!"`,
    ],
    [
      /^"Thou art chosen to (.+?) for My Glory!"$/i,
      "\"그대를 나의 영광을 위해 싸울 자로 택하였노라!\"",
    ],
    [
      /^Your (.+?) goes snicker-snack!$/i,
      "{1:item:이/가} 날카로운 소리를 내며 번뜩입니다!",
    ],
    [
      /^Your (.+?) hums ominously!$/i,
      "{1:item:이/가} 불길하게 웅웅 울립니다!",
    ],
    [
      /^Divine knowledge of (.+?) fills your mind! Spell '([a-zA-Z])'\.$/i,
      "{1:spell} 주문에 대한 신성한 지식이 머릿속에 가득 찹니다! 주문 '{2}'.",
    ],
    [
      /^Your knowledge of spell '([a-zA-Z])' - (.+?) is (.+)\.$/i,
      (m, tr) => `주문 '${m[1]}' - ${tr.spell(m[2])}에 대한 기억이 ${trMood(m[3], tr)}.`,
    ],
    [
      /^You feel the power of (.+?) over (.+)\.$/i,
      "{2:item} 위로 {1:deity}의 권능이 깃듭니다.",
    ],
    [
      /^(.+?) with (.+?) aura(.*)\.$/i,
      (m, tr) => `${tr.withJosa(tr.item(m[1]), "이/가")} ${trColor(m[2])} 오라를 발합니다.`,
    ],
    [
      /^You feel the blessing of (.+?) over (.+)\.$/i,
      "{2:item} 위로 {1:deity}의 축복이 내립니다.",
    ],
    [
      /^(.+?) as good as new!$/i,
      "{1:item:이/가} 새것처럼 말끔해졌습니다!",
    ],
    [
      /^"Hark, (.+)!"$/i,
      (m, tr) => `"들어라, ${trVocative(m[1], tr)}!"`,
    ],
    [
      /^It sounds like: "(.+)"\.$/i,
      "\"{1}\" 같은 선율이 들려옵니다.",
    ],
    [
      /^You are surrounded by (.+?) glow\.$/i,
      (m) => `${trColor(m[1])} 광채가 몸을 감쌉니다.`,
    ],
    [
      /^You feel the power of (.+?) increase\.$/i,
      "{1:deity}의 권능이 강해짐을 느낍니다.",
    ],
    [
      /^Unluckily, you feel the power of (.+?) decrease\.$/i,
      "불행히도 {1:deity}의 권능이 약해짐을 느낍니다.",
    ],
    [
      /^You feel the power of (.+)\.$/i,
      "{1:deity}의 권능이 느껴집니다.",
    ],
    [
      /^You are surrounded by (.+?) aura\.$/i,
      (m) => `${trColor(m[1])} 오라가 몸을 감쌉니다.`,
    ],
    [
      /^(.+?) potion\S* on the altar glow\S* (.+?) for a moment\.$/i,
      (m) => `제단 위의 물약이 잠시 ${trColor(m[2])} 빛을 발했습니다.`,
    ],
    [
      /^The voice of (.+?) (booms out|rings out|booms|thunders|echoes|resonates|whispers|rumbles|intones):(?:\s*(.+))?$/i,
      (m, tr) => {
        const voiceKo = GOD_VOICE_KO[m[2].toLowerCase()] || "울려 퍼집니다";
        const rawQ = (m[3] || "").trim();
        if (!rawQ) return `${trDeity(m[1], tr)}의 목소리가 ${voiceKo}:`;
        const desecM = rawQ.match(/^"So, mortal!\s+You dare desecrate my (High Temple|altar)!"$/i);
        const qKo = desecM
          ? `"이런, 필멸자여! 감히 나의 ${/temple/i.test(desecM[1]) ? "대신전" : "제단"}을 더럽히다니!"`
          : GOD_QUOTE_KO[rawQ.toLowerCase()] || rawQ;
        return `${trDeity(m[1], tr)}의 목소리가 ${voiceKo}: ${qKo}`;
      },
    ],
    [
      /^"and thus I grant thee the gift of (Telepathy|Speed|Stealth|my protection)!"$/i,
      (m) => {
        const k = m[1].toLowerCase();
        if (k === "my protection") return `"그리하여 그대에게 나의 가호를 내리노라!"`;
        const gift =
          k === "telepathy"
            ? "텔레파시"
            : k === "speed"
              ? "신속"
              : "은신";
        return `"그리하여 그대에게 ${gift}의 선물을 내리노라!"`;
      },
    ],
    [
      /^A cloud of (.+?) smoke surrounds you\.\.\.$/i,
      (m) => `${trColor(m[1])} 연기 구름이 주위를 감쌉니다...`,
    ],
    [
      /^Your sacrifice is consumed in a (.+)!$/i,
      "제물이 불꽃에 휩싸여 사라졌습니다!",
    ],
    [
      /^Suddenly, you realize that (.+?) has noticed you\.\.\.$/i,
      "문득 {1:deity:이/가} 당신을 주시하고 있음을 깨달았습니다...",
    ],
    [
      /^(.+?) shrugs and retains dominion over (.+),$/i,
      "{1:deity:이/가} 어깨를 으쓱하며 {2:deity}에 대한 지배권을 유지하고,",
    ],
    [
      /^(.+?) snarls and tries again\.\.\.$/i,
      "{1:deity:이/가} 으르렁거리며 다시 시도합니다...",
    ],
    [
      /^(.+?) accepts your gift, and gains dominion over (.+)\.\.\.$/i,
      "{1:deity:이/가} 제물을 받아들이고 {2:deity}에 대한 지배권을 얻었습니다...",
    ],
    [
      /^(.+?) is enraged\.\.\.$/i,
      "{1:deity:이/가} 격노했습니다...",
    ],
    [
      /^Fortunately, (.+?) permits you to live\.\.\.$/i,
      "다행히도 {1:deity:이/가} 목숨을 살려 주었습니다...",
    ],
    [
      /^You ascend to the status of Demigod\S*\.\.\.$/i,
      "반신의 지위로 승천합니다...",
    ],
    [
      /^You realize you have made a (.+)\.$/i,
      "큰 실수를 저질렀음을 깨달았습니다.",
    ],
    [
      /^You have a strong feeling that (.+?) is angry\.\.\.$/i,
      "{1:deity:이/가} 노여워한다는 강한 예감이 듭니다...",
    ],
    [
      /^(.+?) accepts your allegiance\.$/i,
      "{1:deity:이/가} 충성 맹세를 받아들였습니다.",
    ],
    [
      /^(.+?) rejects your sacrifice!$/i,
      "{1:deity:이/가} 제물을 거부했습니다!",
    ],
    [
      /^You sense a conflict between (.+?) and (.+)\.$/i,
      "{1:deity:과/와} {2:deity} 사이의 갈등이 느껴집니다.",
    ],
    [
      /^The altar glows (.+)\.$/i,
      (m) => `제단이 ${trColor(m[1])} 빛을 발합니다.`,
    ],
    [
      /^The altar is stained with (.+?) blood\.$/i,
      "제단이 피로 물들었습니다.",
    ],
    [
      /^The blood floods the altar, which vanishes in (.+?) cloud!$/i,
      "피가 제단을 뒤덮자 제단이 연기 구름 속으로 사라졌습니다!",
    ],
    [
      /^You have summoned (.+)!$/i,
      "{1:mon:을/를} 소환했습니다!",
    ],
    [
      /^You are not (\S+) an altar\.$/i,
      "제단 위에 서 있지 않습니다.",
    ],
    [
      /^Such an action is an insult to (.+)!$/i,
      "그런 행동은 {1:deity}에 대한 모독입니다!",
    ],
    [
      /^You feel appropriately (.+)\.$/i,
      (m) => `${trAlign(m[1])} 성향에 걸맞은 마음이 듭니다.`,
    ],
    [
      /^You think (.+?) brushed your (.+)\.$/i,
      (m) => `무언가가 ${trBody(m[2])}에 스친 듯합니다.`,
    ],
    [
      /^The very idea of praying to a (.+?) god is repugnant to you\.$/i,
      (m) => `${trAlign(m[1])} 성향의 신에게 기도한다는 생각만으로도 역겹습니다.`,
    ],
    [
      /^You begin praying to (.+)\.$/i,
      "{1:deity}에게 기도를 올리기 시작합니다.",
    ],
    [
      /^You (\S+) diabolical laughter all around you\.\.\.$/i,
      "사방에서 사악한 웃음소리가 울려 퍼집니다...",
    ],
    [
      /^Since you are in Gehennom, (.+?) can't help you\.$/i,
      "게헤놈 안에서는 {1:deity:이/가} 도울 수 없습니다.",
    ],
    [
      /^Since you are in Gehennom, (.+?) (\S+) help you\.$/i,
      "게헤놈 안에서는 {1:deity:이/가} 도울 수 없습니다.",
    ],
    [
      /^You are (.+?) upon (.+?) to turn aside evilness\.$/i,
      "악을 물리치기 위해 {2:deity}의 이름을 부를 수 없는 상태입니다.",
    ],
    [
      /^For some reason, (.+?) seems to ignore you\.$/i,
      "어쩐지 {1:deity:이/가} 당신을 외면하는 듯합니다.",
    ],
    [
      /^Calling upon (.+?), you chant an arcane formula\.$/i,
      "{1:deity}의 이름을 부르며 비전의 주문을 외웁니다.",
    ],
    [
      /^(.+?) drops? into (.+?)'s (.+)\.$/i,
      (m, tr) => `${tr.withJosa(tr.item(m[1]), "이/가")} ${trMon(m[2], tr)}의 ${trBody(m[3])} 안으로 떨어졌습니다.`,
    ],
    [
      /^(.+?) (?:lands?|appears?|dagger) (?:at|beneath|dagger) your (.+)!$/i,
      "{1:ent:이/가} {2:body} 아래에 나타났습니다!",
    ],
    [
      /^(.+?) softly glows? (.+?)(?: and (?:is|are) now as good as new)?\.$/i,
      (m, tr) => {
        const repaired = /as good as new/i.test(m[0]) ? " 새것처럼 말끔해졌습니다." : "";
        return `${tr.withJosa(tr.item(m[1]), "이/가")} 은은한 ${trColor(m[2])} 빛을 발합니다.${repaired}`;
      },
    ],
    [
      /^The goblin daggerdagger\.$/i,
      "고블린의 무기가 은은한 빛을 발합니다.",
    ],
    [
      /^A voice \(could it be (.+?)\?\) whispers:$/i,
      "어디선가 {1:deity}의 것인 듯한 목소리가 속삭입니다:",
    ],
    [
      /^Despite your deafness, you seem to hear (.+?) say:$/i,
      "귀가 들리지 않는데도 {1:deity:이/가} 말하는 소리가 들리는 듯합니다:",
    ],
    [
      /^The goblin daggerdagger:$/i,
      "신의 목소리가 속삭입니다:",
    ],

    // =========================================================================
    // priest.c — temples, priests, donations, wrath
    // =========================================================================
    [
      /^Your displaced image doesn't fool (.+)!$/i,
      "환영이 {1:mon:을/를} 속이지 못했습니다!",
    ],
    [
      /^(.+?) intones:$/i,
      "{1:mon:이/가} 엄숙히 읊조립니다:",
    ],
    [
      /^A shiver runs down your (.+)\.$/i,
      (m) => `${trBody(m[1])}에 오한이 스칩니다.`,
    ],
    [
      /^A(\S*) ghost appears next to you([!.a-z])$/i,
      (m) => {
        const big = m[1].toLowerCase().includes("enormous") ? "거대한 " : "";
        const punct = m[2] === "!" ? "!" : ".";
        return `곁에 ${big}유령이 나타났습니다${punct}`;
      },
    ],
    [
      /^(.+?) doesn't want anything to do with you!$/i,
      "{1:mon:은/는} 당신과 상종하고 싶어 하지 않습니다!",
    ],
    [
      /^(.+?) breaks out of (.+?) reverie!$/i,
      "{1:mon:이/가} 명상에서 깨어났습니다!",
    ],
    [
      /^(.+?) gives you (.+?) for an ale\.$/i,
      "{1:mon:이/가} 술값으로 푼돈을 건넸습니다.",
    ],
    [
      /^(.+?) preaches the virtues of poverty\.$/i,
      "{1:mon:이/가} 청빈의 미덕을 설교합니다.",
    ],
    [
      /^(.+?) is not interested\.$/i,
      "{1:mon:은/는} 관심이 없습니다.",
    ],
    [
      /^(.+?) asks you for a contribution for the temple \(base (\d+)\)\.$/i,
      "{1:mon:이/가} 신전 시주를 권합니다 (기준 {2} 조크미드).",
    ],
    [
      /^(.+?) asks you for a contribution for the temple\.$/i,
      "{1:mon:이/가} 신전 시주를 권합니다.",
    ],
    [
      /^(.+?) roars in anger: "Thou shalt suffer!"$/i,
      "{1:deity:이/가} 분노에 차 포효합니다: \"고통을 겪으리라!\"",
    ],
    [
      /^(.+?) voice booms: "How darest thou harm my servant!"$/i,
      (m, tr) => `${trDeity(m[1], tr)}의 목소리가 우렁차게 울립니다: "감히 나의 종복을 해치다니!"`,
    ],
    [
      /^(.+?) roars: "Thou dost profane my shrine!"$/i,
      "{1:deity:이/가} 포효합니다: \"감히 나의 성소를 더럽혔구나!\"",
    ],

    // =========================================================================
    // quest.c — quest leader & alignment checks
    // =========================================================================
    [
      /^You are currently (\d+) and require (\d+)\.$/i,
      "현재 성향 수치는 {1}이며, {2} 이상이 필요합니다.",
    ],
    [
      /^You are currently (.+?) instead of (.+)\.$/i,
      (m, tr) => `현재 성향이 ${tr.withJosa(trAlign(m[2]), "이/가")} 아니라 ${trAlign(m[1])}입니다.`,
    ],
    [
      /^"Ah, I see you've found (.+)\."$/i,
      "\"아, {1:item:을/를} 찾아오셨군요.\"",
    ],
    [
      /^(.+?) speaks:$/i,
      "{1:mon:이/가} 말합니다:",
    ],

    // =========================================================================
    // shk.c — shopkeepers, pricing, debt, credit, shoplifting, Keystone Kops
    // =========================================================================
    [
      /^(.+?) (points out|makes it clear|dagger) that you need to pay before leaving(.*)$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 나가기 전에 계산해야 한다고 ${trShopVerb(m[2])}.`,
    ],
    [
      /^Your credit of (\d+) (.+?) is used to cover your shopping bill\.$/i,
      (m, tr) => `예치금 ${tr.withJosa(trCurrency(m[1], m[2]), "으로/로")} 물건값이 정산되었습니다.`,
    ],
    [
      /^Your credit is reduced by (\d+) (.+)\.$/i,
      (m) => `예치금이 ${trCurrency(m[1], m[2])}만큼 차감되었습니다.`,
    ],
    [
      /^Your debt increases by (\d+) (.+)\.$/i,
      (m) => `빚이 ${trCurrency(m[1], m[2])}만큼 늘었습니다.`,
    ],
    [
      /^Your debt is (.*?)paid off\.$/i,
      (m) =>
        m[1].toLowerCase().includes("partially")
          ? "빚의 일부가 청산되었습니다."
          : "빚이 모두 청산되었습니다.",
    ],
    [
      /^Your (.+?) by (\d+) (.+)\.$/i,
      (m) => {
        const low = m[1].toLowerCase();
        const amt = trCurrency(m[2], m[3]);
        if (low.includes("credit")) return `예치금이 ${amt}만큼 변동되었습니다.`;
        if (low.includes("debt")) return `빚이 ${amt}만큼 변동되었습니다.`;
        return `잔액이 ${amt}만큼 변동되었습니다.`;
      },
    ],
    [
      /^You stole (\d+) (.+?) worth of merchandise\.$/i,
      (m) => `${trCurrency(m[1], m[2])} 상당의 물건을 훔쳤습니다.`,
    ],
    [
      /^This shop (?:seems to be|is|\S+) (.+)\.$/i,
      (m, tr) => `이 상점은 ${trMood(m[1], tr)} 듯합니다.`,
    ],
    [
      /^(.+?) senses your presence\.$/i,
      "{1:mon:이/가} 기척을 눈치챘습니다.",
    ],
    [
      /^(.+?) stands firm as if (.+?) knows you are there\.$/i,
      "{1:mon:이/가} 거기 있는 줄 안다는 듯 꿈쩍도 하지 않습니다.",
    ],
    [
      /^"So, (.+?), you dare return to (.+?) (.+)\?!"$/i,
      (m, tr) => `"이런, ${m[1]}, 감히 ${trShopPlace(m[2], m[3], tr)}에 다시 발을 들이다니?!"`,
    ],
    [
      /^"Back again, (.+?)\? I've got my (.+?) on you\."$/i,
      (m) => `"또 왔군, ${m[1]}? 두 눈 크게 뜨고 지켜보고 있겠어."`,
    ],
    [
      /^The atmosphere at (.+?) (.+?) seems unwelcoming\.$/i,
      (m, tr) => `${trShopPlace(m[1], m[2], tr)}의 분위기가 심상치 않습니다.`,
    ],
    [
      /^(.+?) mutters imprecations against shoplifters\.$/i,
      "{1:mon:이/가} 좀도둑들을 향해 욕설을 중얼거립니다.",
    ],
    [
      /^(.+?) is combing through (.+?) inventory list\.$/i,
      "{1:mon:이/가} 재고 목록을 꼼꼼히 훑어보고 있습니다.",
    ],
    [
      /^"([^,]+), ([^!]+)! Welcome( again)? to (.+?) (.+)!"$/i,
      (m, tr) => {
        const again = m[3] ? " 다시" : "";
        return `"어서 오십시오, ${m[2]}님! ${trShopPlace(m[4], m[5], tr)}에${again} 오신 것을 환영합니다!"`;
      },
    ],
    [
      /^"(.+?), no charge!"$/i,
      "\"{1:item}, 무료입니다!\"",
    ],
    [
      /^You (bought|sold|paid for) (.+?) (?:for|at a cost of) (\d+) (gold pieces?|zorkmids?)\.$/i,
      (m, tr) => {
        const act = m[1].toLowerCase();
        const verb = act === "bought" ? "구입했습니다" : act === "sold" ? "판매했습니다" : "값을 치렀습니다";
        const objKo = act === "paid for" ? `${tr.item(m[2])}의` : tr.withJosa(tr.item(m[2]), "을/를");
        return `${objKo} ${trCurrency(m[3], m[4])}에 ${verb}.`;
      },
    ],
    [
      /^You sold some items inside (.+?) for (\d+) (gold pieces?|zorkmids?)\.$/i,
      (m, tr) => `${tr.item(m[1])} 안의 물건 일부를 ${trCurrency(m[2], m[3])}에 판매했습니다.`,
    ],
    [
      /^(.+?); you (bought|sold|paid for) (?:it|them) (?:for|at a cost of) (\d+) (gold pieces?|zorkmids?)\.$/i,
      (m, tr) => {
        const act = m[2].toLowerCase();
        const verb = act === "bought" ? "구입했습니다" : act === "sold" ? "판매했습니다" : "값을 치렀습니다";
        return `${tr.item(m[1])}; ${trCurrency(m[3], m[4])}에 ${verb}.`;
      },
    ],
    [
      /^(?:(.+?); you|You) (?:traded|relinquish) (.+?) (?:for|and acquire) (\d+) (zorkmids?) in (additional )?credit\.$/i,
      (m, tr) => {
        const add = m[5] ? "추가 " : "";
        const amt = trCurrency(m[3], m[4]);
        if (m[1]) return `${tr.item(m[1])}; ${add}예치금 ${tr.withJosa(amt, "과/와")} 교환했습니다.`;
        return `${tr.withJosa(tr.item(m[2]), "을/를")} 넘기고 ${add}예치금 ${tr.withJosa(amt, "을/를")} 받았습니다.`;
      },
    ],
    [
      /^You relinquish (.+?) and receive (\d+) (gold pieces?) in compensation\.$/i,
      (m, tr) => `${tr.withJosa(tr.item(m[1]), "을/를")} 넘기고 보상으로 ${tr.withJosa(trCurrency(m[2], m[3]), "을/를")} 받았습니다.`,
    ],
    [
      /^"(?:This is no free library, (cad|minx|beast|fiend)!\s+)?You owe( an additional)? (\d+) (zorkmids?)\."$/i,
      (m, tr) => {
        const insultMap: Record<string, string> = {
          cad: "무례한 놈",
          minx: "얄미운 것",
          beast: "짐승 같은 놈",
          fiend: "악귀 같은 놈",
        };
        const pref = m[1] ? `여기는 무료 도서관이 아니오, ${insultMap[m[1].toLowerCase()] || m[1]}! ` : "";
        const add = m[2] ? "추가로 " : "";
        const amt = tr.withJosa(trCurrency(m[3], m[4]), "을/를");
        return m[1] ? `"${pref}${add}${amt} 내야 하오."` : `"${add}${amt} 내셔야 합니다."`;
      },
    ],
    [
      /^"That will cost you (\d+) (zorkmids?) \(Yendorian Fuel Tax\)\."$/i,
      (m) => `"그건 ${trCurrency(m[1], m[2])}입니다 (옌도르 연료세 포함)."`,
    ],
    [
      /^"(Whoa!|Watch it!)?\s*Emptying that will cost you (\d+) (zorkmids?)\."$/i,
      (m, tr) => {
        const pref = !m[1] ? "" : /^whoa/i.test(m[1]) ? "잠깐! " : "조심하십시오! ";
        return `"${pref}그걸 비우면 ${tr.withJosa(trCurrency(m[2], m[3]), "을/를")} 내셔야 합니다."`;
      },
    ],
    [
      /^"(Hey!)?\s*(Ahem\.)?\s*Usage fee, (\d+) (zorkmids?)\."$/i,
      (m) => {
        const p1 = m[1] ? "저기요! " : "";
        const p2 = m[2] ? "흠. " : "";
        return `"${p1}${p2}사용료 ${trCurrency(m[3], m[4])}입니다."`;
      },
    ],
    [
      /^Besides, you don't have enough to interest (him|her|it|them)\.$/i,
      "게다가 상대의 관심을 끌 만큼 충분한 금화도 없습니다.",
    ],
    [
      IZCHAK_RE,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${IZCHAK_LINE_KO[m[2].toLowerCase()]}`,
    ],
    [
      /^You enter ((?:.+?(?:'s|s'))|dagger) (.+?)( again)?!$/i,
      (m, tr) =>
        m[3]
          ? `${trShopPlace(m[1], m[2], tr)}에 다시 들어섰습니다!`
          : `${trShopPlace(m[1], m[2], tr)}에 들어섰습니다!`,
    ],
    [
      /^(.+?) (is hesitant|refuses|dagger) to let you in with your (.+)\.$/i,
      (m, tr) =>
        m[2].toLowerCase() === "refuses"
          ? `${tr.withJosa(trMon(m[1], tr), "이/가")} 도구를 든 채 들어오지 못하게 막습니다.`
          : `${tr.withJosa(trMon(m[1], tr), "이/가")} 도구를 든 채 들어오는 것을 꺼립니다.`,
    ],
    [
      /^(.+?) (doesn't want|refuses|dagger) to let you in while you're riding (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${tr.withJosa(trMon(m[3], tr), "을/를")} 탄 채 들어오는 것을 막습니다.`,
    ],
    [
      /^"You sneaky (.+)! Get out of here with that pick!"$/i,
      "\"이 교활한 놈! 그 곡괭이 들고 당장 나가라!\"",
    ],
    [
      /^(.+?) (glares at|is dismayed because of|dagger) your pick!$/i,
      "{1:mon:이/가} 곡괭이를 노려봅니다!",
    ],
    [
      /^You have (\d+) (.+?) credit at (.+?) (.+)\.$/i,
      (m, tr) => `${trShopPlace(m[3], m[4], tr)}에 ${trCurrency(m[1], m[2])}의 예치금이 있습니다.`,
    ],
    [
      /^You have (\d+) (.+?) credit remaining\.$/i,
      (m) => `${trCurrency(m[1], m[2])}의 예치금이 남아 있습니다.`,
    ],
    [
      /^You owe (.+?) (\d+) (zorkmids?|gold pieces?|dagger)\.$/i,
      (m, tr) => `${trMon(m[1], tr)}에게 ${trCurrency(m[2], m[3])}의 빚이 있습니다.`,
    ],
    [
      /^(.+?) returns to (.+?) shop\.$/i,
      "{1:mon:이/가} 상점으로 돌아갑니다.",
    ],
    [
      /^(.+?) calms down\.$/i,
      "{1:mon:이/가} 진정했습니다.",
    ],
    [
      /^(.+?) is not near enough to receive your payment\.$/i,
      "{1:mon:은/는} 대금을 받기에는 너무 멀리 있습니다.",
    ],
    [
      /^You can't (\S+) anyone there\.$/i,
      "그곳에는 아무도 보이지 않습니다.",
    ],
    [
      /^(.+?) is not interested in your payment\.$/i,
      "{1:mon:은/는} 대금을 받을 생각이 없습니다.",
    ],
    [
      /^(.+?) is too far to receive your payment\.$/i,
      "{1:mon:은/는} 대금을 받기에는 너무 멀리 떨어져 있습니다.",
    ],
    [
      /^You do not owe (.+?) anything\.$/i,
      "{1:mon}에게 갚을 빚이 없습니다.",
    ],
    [
      /^You (.*?)have no gold or credit left\.$/i,
      "남은 금화나 예치금이 없습니다.",
    ],
    [
      /^You (.*?)have no gold or credit(.*)\.$/i,
      "가진 금화나 예치금이 없습니다.",
    ],
    [
      /^You (.*?)have no gold\.$/i,
      "가진 금화가 없습니다.",
    ],
    [
      /^Unfortunately, (.+?) doesn't look satisfied\.$/i,
      "안타깝게도 {1:mon:은/는} 만족하지 않은 듯합니다.",
    ],
    [
      /^(.+?) is after blood, not gold!$/i,
      "{1:mon:이/가} 노리는 것은 금화가 아니라 피입니다!",
    ],
    [
      /^But since (.+?) shop has been robbed recently,$/i,
      "하지만 최근 상점이 털렸기 때문에,",
    ],
    [
      /^you (.*?)compensate (.+?) for (.+?) losses\.$/i,
      (m, tr) => {
        const part = m[1].toLowerCase().includes("partially") ? "일부 " : "";
        return `${trMon(m[2], tr)}의 손실을 ${part}배상했습니다.`;
      },
    ],
    [
      /^(.+?) is after your hide, not your gold!$/i,
      "{1:mon:이/가} 노리는 것은 금화가 아니라 목숨입니다!",
    ],
    [
      /^You try to appease (.+?) by giving (.+?) 1000 gold pieces\.$/i,
      "{1:mon}에게 금화 1000닢을 건네며 달래 보려 합니다.",
    ],
    [
      /^But (.+?) is as angry as ever\.$/i,
      "하지만 {1:mon:은/는} 여전히 화가 풀리지 않았습니다.",
    ],
    [
      /^But you don't(.*?) have enough gold(.*)\.$/i,
      (m) =>
        m[2].toLowerCase().includes("credit")
          ? "하지만 가진 금화와 예치금이 충분하지 않습니다."
          : "하지만 가진 금화가 충분하지 않습니다.",
    ],
    [
      /^"Thank you for shopping in (.+?) (.+?)([!.])?"$/i,
      (m, tr) => `"${tr.withJosa(trShopPlace(m[1], m[2], tr), "을/를")} 이용해 주셔서 감사합니다!"`,
    ],
    [
      /^(.+?) nods(\S*) at you for shopping in (.+?) (.+?)([!.])?$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${tr.withJosa(trShopPlace(m[3], m[4], tr), "을/를")} 이용해 주어 고맙다는 듯 고개를 끄덕입니다.`,
    ],
    [
      /^You don't have enough gold to buy(.*?) the item\S* (.+)\.$/i,
      "계산할 물건을 살 금화가 부족합니다.",
    ],
    [
      /^"You need to remove any unpaid items from that (.+?) and buy them separately\."$/i,
      "\"그 {1:item} 안에 든 미결제 물건을 꺼내 따로 계산하셔야 합니다.\"",
    ],
    [
      /^"(.+?) for the other (.+?) before buying (.+)\."$/i,
      "\"{3:item:을/를} 사기 전에 다른 {2:item} 대금부터 먼저 치르십시오.\"",
    ],
    [
      /^(.+?) ((?:angrily )?(?:motions to|points out)|dagger\S*) your bill for the other (.+?) first\.$/i,
      "{1:mon:이/가} 다른 {3:item}의 계산서부터 먼저 가리킵니다.",
    ],
    [
      /^You don't(.*?) have gold(.*?) enough to pay for (.+)\.$/i,
      "{3:item} 값을 치를 금화가 부족합니다.",
    ],
    [
      /^(.+?) (.*?)looks at your corpse(.*?) and (.+)\.$/i,
      "{1:mon:이/가} 시신을 바라보더니 물건을 챙기고 돌아섭니다.",
    ],
    [
      /^(.+?) gratefully inherits all your possessions\.$/i,
      "{1:mon:이/가} 소지품을 모두 감사히 물려받았습니다.",
    ],
    [
      /^(.+?) (?:(?:wakes up and )?(?:comes and )?takes|claims|confiscates|seizes|dagger) all your possessions\.$/i,
      "{1:mon:이/가} 소지품을 모두 가져갔습니다.",
    ],
    [
      /^(.+?) (takes|claims|confiscates|seizes|dagger) the (\d+) (.+?) (.*?)owed (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 밀린 ${tr.withJosa(trCurrency(m[3], m[4]), "을/를")} 회수해 갔습니다.`,
    ],
    [
      /^"You'll need (\d+)(.*?) candle\S* to go along with it\."$/i,
      "\"함께 쓸 양초 {1}개가 더 필요하실 겁니다.\"",
    ],
    [
      /^(.+?) shakes (.+?) (.+?) in refusal\.$/i,
      "{1:mon:이/가} 거절의 뜻으로 고개를 가로젓습니다.",
    ],
    [
      /^(.+?) has no interest in (.+)\.$/i,
      "{1:mon:은/는} {2:item}에 관심이 없습니다.",
    ],
    [
      /^(.+?) will cost you (\d+) (.+?)( each)?\.$/i,
      (m, tr) => {
        const each = m[4] ? "개당 " : "";
        return `${tr.withJosa(tr.item(m[1]), "은/는")} ${each}${trCurrency(m[2], m[3])}입니다.`;
      },
    ],
    [
      /^The list price of (.+?) is (\d+) (.+?)( each)?\.$/i,
      (m, tr) => {
        const each = m[4] ? "개당 " : "";
        return `${tr.item(m[1])}의 정가는 ${each}${trCurrency(m[2], m[3])}입니다.`;
      },
    ],
    [
      /^(.+?) (\d+) (zorkmids?|gold pieces?|dagger) (per|for this|for the contents of this|dagger) (.+?)\."$/i,
      (m, tr) => {
        const cleanItem = m[5].replace(/\s+and its contents$/i, "");
        const itemKo = cleanItem.toLowerCase() === "daggerdagger" ? "물건" : tr.item(cleanItem);
        const withCont = /\band its contents$/i.test(m[5]) ? " 및 내용물" : "";
        const per = m[4].toLowerCase() === "per" ? " 개당" : "";
        return `"${itemKo}${withCont}의 가격은${per} ${trCurrency(m[2], m[3])}입니다."`;
      },
    ],
    [
      /^(.+?) does not notice\.$/i,
      "{1:mon:은/는} 눈치채지 못했습니다.",
    ],
    [
      /^(.+?) booms: "(.+?), you are a thief!"$/i,
      "{1:mon:이/가} 우렁차게 외칩니다: \"{2}, 이 도둑놈아!\"",
    ],
    [
      /^You have (.*?)established (\d+) (.+?) credit\.$/i,
      (m) => `${trCurrency(m[2], m[3])}의 예치금이 적립되었습니다.`,
    ],
    [
      /^(\d+) (.+?) added(.*?) to your credit; total is now (\d+) (.+)\.$/i,
      (m, tr) => `예치금에 ${tr.withJosa(trCurrency(m[1], m[2]), "이/가")} 추가되어 총 ${tr.withJosa(trCurrency(m[4], m[5]), "이/가")} 되었습니다.`,
    ],
    [
      /^(.+?) smirks with satisfaction\.$/i,
      "{1:mon:이/가} 만족스럽게 히죽 웃습니다.",
    ],
    [
      /^(.+?) cannot pay you at present\.$/i,
      "{1:mon:은/는} 지금 당장 돈을 치를 수 없습니다.",
    ],
    [
      /^(.+?) nimbly(.*?) catches (.+)\.$/i,
      "{1:mon:이/가} 재빠르게 {3:item:을/를} 잡아챘습니다.",
    ],
    [
      /^(.+?) whispers an incantation\.$/i,
      "{1:mon:이/가} 주문을 속삭입니다.",
    ],
    [
      /^(.+?) whispers (an incantation|something|dagger)\.$/i,
      (m, tr) => {
        const what = m[2].toLowerCase().includes("incantation") ? "주문을" : "무언가를";
        return `${tr.withJosa(trMon(m[1], tr), "이/가")} ${what} 속삭입니다.`;
      },
    ],
    [
      /^(.+?) untraps (.+)\.$/i,
      "{1:mon:이/가} {2:item} 함정을 해제했습니다.",
    ],
    [
      /^The (.+?) vanishes\.$/i,
      "{1:ent:이/가} 사라졌습니다.",
    ],
    [
      /^The (.+?) is filled in\.$/i,
      "{1:terr:이/가} 메워졌습니다.",
    ],
    [
      /^"([^!]+)! I was looking for (.+)\."$/i,
      "\"잠깐! 마침 {2:item:을/를} 찾고 있었습니다.\"",
    ],
    [
      /^"([^!]+)! Didn't you forget to pay\?"$/i,
      "\"잠깐! 계산을 잊으신 것 아닙니까?\"",
    ],
    [
      /^(.+?) holds out (.+?) upturned (.+)\.$/i,
      "{1:mon:이/가} 손바닥을 위로 펴 내밉니다.",
    ],
    [
      /^(.+?) doesn't like customers who don't pay\.$/i,
      "{1:mon:은/는} 돈 안 내는 손님을 좋아하지 않습니다.",
    ],
    [
      /^"Be careful, (.+?), or you might fall through the floor\."$/i,
      "\"조심하십시오, {1}님. 바닥 아래로 떨어질 수도 있습니다.\"",
    ],
    [
      /^"(.+?), do not damage the floor here!"$/i,
      "\"{1}, 여기 바닥을 훼손하지 마십시오!\"",
    ],
    [
      /^(.+?) curses (.+?) inability to grab your backpack!$/i,
      "{1:mon:이/가} 배낭을 붙잡지 못해 욕설을 내뱉습니다!",
    ],
    [
      /^(.+?) curses you in anger and frustration!$/i,
      "{1:mon:이/가} 분노와 좌절감에 욕설을 퍼붓습니다!",
    ],
    [
      /^(.+?) (\S+), and (\S+) your backpack!$/i,
      "{1:mon:이/가} 달려들어 배낭을 움켜쥐었습니다!",
    ],
    [
      /^(.+?) knocks off your backpack!$/i,
      "{1:mon:이/가} 배낭을 쳐서 떨어뜨렸습니다!",
    ],
    [
      /^(.+?) (?:grabs|seizes|snatches|clutches|dagger) your backpack!$/i,
      "{1:mon:이/가} 배낭을 움켜쥐었습니다!",
    ],
    [
      /^"How dare you (.+?) my (.+)\?"$/i,
      (m) => {
        const tgt = m[2].toLowerCase() === "door" ? "문을" : "상점을";
        return `"감히 내 ${tgt} ${trDamageVerb(m[1])} 들다니?"`;
      },
    ],
    [
      /^(.+?) is (.+?) that you decided to (.+?) (.+?) (.+)!$/i,
      (m, tr) => {
        const tgt = m[5].toLowerCase() === "door" ? "문을" : "상점을";
        return `${tr.withJosa(trMon(m[1], tr), "이/가")} ${tgt} ${trDamageVerb(m[3])} 한 것에 격노했습니다!`;
      },
    ],
    [
      /^(.+?) shouts:$/i,
      "{1:mon:이/가} 소리칩니다:",
    ],
    [
      /^"Who dared (.+?) my (.+)\?"$/i,
      (m) => {
        const tgt = m[2].toLowerCase() === "door" ? "문을" : "상점을";
        return `"감히 누가 내 ${tgt} ${trDamageVerb(m[1])} 들었느냐?"`;
      },
    ],
    [
      /^(.+?) is (.+?) that someone decided to (.+?) (.+?) (.+)!$/i,
      (m, tr) => {
        const tgt = m[5].toLowerCase() === "door" ? "문을" : "상점을";
        return `${tr.withJosa(trMon(m[1], tr), "이/가")} 누군가 ${tgt} ${trDamageVerb(m[3])} 한 것에 격노했습니다!`;
      },
    ],
    [
      /^(.+?) leaps towards you!$/i,
      "{1:mon:이/가} 이쪽으로 덮쳐 옵니다!",
    ],
    [
      /^Your invisibility does not fool (.+)!$/i,
      "투명화 상태도 {1:mon:을/를} 속이지 못했습니다!",
    ],
    [
      /^Mollified, (.+?) accepts your restitution\.$/i,
      "화가 누그러진 {1:mon:이/가} 배상을 받아들였습니다.",
    ],
    [
      /^(.+?) lunges (.+?) (.+?) toward your (.+)!$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${tr.withJosa(trBody(m[4]), "을/를")} 향해 손을 뻗어 덮칩니다!`,
    ],
    [
      /^"(.+?), price (\d+) ([^"!?.]+)(.*?)"$/i,
      (m, tr) => `"${tr.item(m[1])}, 가격은 ${trCurrency(m[2], m[3])}입니다."`,
    ],
    [
      /^(.+?) asks whether you've seen any untended shops recently\.$/i,
      "{1:mon:이/가} 최근 주인 없는 상점을 본 적 있느냐고 묻습니다.",
    ],
    [
      /^(.+?) (mentions|indicates|dagger) how much (.+?) dislikes (.+?) customers\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${trMood(m[4], tr)} 손님을 얼마나 싫어하는지 ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) taps you on the (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${tr.withJosa(trBody(m[2]), "을/를")} 톡톡 두드립니다.`,
    ],
    [
      /^(.+?) (says|indicates|dagger) that your bill comes to (\d+) (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 총 계산 금액이 ${withIrago(trCurrency(m[3], m[4]), tr)} ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) (reminds you|indicates|dagger) that you owe (.+?) (\d+) (.+)\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${trCurrency(m[4], m[5])}의 빚이 있다고 ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) encourages you to use your (\d+) (.+?) of credit\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 예치금 ${tr.withJosa(trCurrency(m[2], m[3]), "을/를")} 사용하라고 권합니다.`,
    ],
    [
      /^(.+?) (complains|indicates concern|dagger) about a recent robbery\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 최근 겪은 도난 사건에 대해 ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) (warns you|indicates|dagger) that (.+?) is watching you carefully\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 유심히 지켜보고 있다고 ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) (complains|indicates|dagger) that business is bad\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 요즘 장사가 안 된다고 ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) (says|mentions|indicates|dagger) that business is good\.$/i,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} 요즘 장사가 잘 된다고 ${trShopVerb(m[2])}.`,
    ],
    [
      /^(.+?) talks about the problem of shoplifters\.$/i,
      "{1:mon:이/가} 좀도둑 문제에 대해 이야기합니다.",
    ],
    [
      /^The Kop\S* \(disappointed\) vanish\S* into thin air\.$/i,
      "키스톤 경찰대가 실망한 채 허공으로 사라졌습니다.",
    ],
    [
      /^(.+?) blocks your way!$/i,
      (m, tr) => {
        const cleaned = m[1].replace(/\s+senses your motion and$/i, "");
        return `${tr.withJosa(trMon(cleaned, tr), "이/가")} 앞을 가로막습니다!`;
      },
    ],
    [
      /^The donated (.+?) (.*?)pays off your debt\.$/i,
      (m, tr) => {
        const part = m[2].toLowerCase().includes("partially") ? "일부 " : "";
        return `건넨 ${tr.withJosa(tr.item(m[1]), "으로/로")} 빚이 ${part}청산되었습니다.`;
      },
    ],
    [
      /^The (.+?) established (\d+) (.+?) credit\.$/i,
      (m, tr) => `${tr.withJosa(tr.item(m[1]), "으로/로")} ${trCurrency(m[2], m[3])}의 예치금이 적립되었습니다.`,
    ],
    [
      /^The (.+?) added (\d+) (.+?) (?:to your credit; total is now|\S+) (\d+) (.+)\.$/i,
      (m, tr) => `${tr.withJosa(tr.item(m[1]), "으로/로")} 예치금 ${tr.withJosa(trCurrency(m[2], m[3]), "이/가")} 추가되어 총 ${tr.withJosa(trCurrency(m[4], m[5]), "이/가")} 되었습니다.`,
    ],
    [
      /^"You owe me (\d+) (.+?) for my (.+?) that you (.+?) with your(.*)"$/i,
      (m, tr) => `"섞어 버린 내 ${tr.item(m[3])} 값으로 ${tr.withJosa(trCurrency(m[1], m[2]), "을/를")} 내셔야 합니다!"`,
    ],

    // =========================================================================
    // steed.c — saddling, mounting, riding, dismounting
    // =========================================================================
    [
      /^You aren't skilled enough to reach from (.+)\.$/i,
      "기승술이 부족해 {1:mon} 위에서는 손이 닿지 않습니다.",
    ],
    [
      /^(.+?) doesn't need another one\.$/i,
      "{1:mon}에게는 안장이 더 필요하지 않습니다.",
    ],
    [
      /^You touch (.+)\.$/i,
      "{1:mon:을/를} 만졌습니다.",
    ],
    [
      /^I think (.+?) would mind\.$/i,
      "{1:mon:이/가} 싫어할 것 같습니다.",
    ],
    [
      /^You put the saddle on (.+)\.$/i,
      "{1:mon}에게 안장을 얹었습니다.",
    ],
    [
      /^You are already riding (.+)\.$/i,
      "이미 {1:mon:을/를} 타고 있습니다.",
    ],
    [
      /^You couldn't ride (.+?), let alone its tail\.$/i,
      "{1:mon:은/는} 물론이고 그 꼬리조차 탈 수 없습니다.",
    ],
    [
      /^You are unable to swing your (.+?) over\.$/i,
      (m, tr) => `${tr.withJosa(trBody(m[1]), "을/를")} 안장 너머로 넘길 수 없습니다.`,
    ],
    [
      /^(.+?) is not saddled\.$/i,
      "{1:mon}에는 안장이 얹혀 있지 않습니다.",
    ],
    [
      /^You can't mount (.+?) while (.+?)'s trapped in (.+)\.$/i,
      "{1:mon:이/가} {3:terr}에 걸려 있는 동안에는 올라탈 수 없습니다.",
    ],
    [
      /^(.+?) resists( and its leash comes off|dagger)?!$/i,
      (m, tr) =>
        (m[2] || "").toLowerCase().includes("leash")
          ? `${tr.withJosa(trMon(m[1], tr), "이/가")} 저항하다 목줄이 풀려 버렸습니다!`
          : `${tr.withJosa(trMon(m[1], tr), "이/가")} 저항합니다!`,
    ],
    [
      /^You can't ride that creature while under (.+)\.$/i,
      "{1:terr} 아래에서는 그 생물을 탈 수 없습니다.",
    ],
    [
      /^You cannot reach (.+)\.$/i,
      "{1:mon}에 손이 닿지 않습니다.",
    ],
    [
      /^Your (.+?) armor is too stiff to be able to mount (.+)\.$/i,
      (m, tr) => `${trMood(m[1], tr)} 갑옷이 너무 뻣뻣해 ${trMon(m[2], tr)}에 올라탈 수 없습니다.`,
    ],
    [
      /^(.+?) slips away from you\.$/i,
      "{1:mon:이/가} 미끄러져 빠져나갔습니다.",
    ],
    [
      /^You slip while trying to get on (.+)\.$/i,
      "{1:mon}에 올라타려다 미끄러졌습니다.",
    ],
    [
      /^(.+?) magically floats up!$/i,
      "{1:mon:이/가} 마법처럼 공중으로 떠오릅니다!",
    ],
    [
      /^You mount (.+)\.$/i,
      "{1:mon}에 올라탔습니다.",
    ],
    [
      /^You and (.+?) take flight together\.$/i,
      "{1:mon:과/와} 함께 하늘로 날아올랐습니다.",
    ],
    [
      /^(.+?) stirs\.$/i,
      "{1:mon:이/가} 몸을 뒤척입니다.",
    ],
    [
      /^(.+?) does not respond\.$/i,
      "{1:mon:이/가} 반응하지 않습니다.",
    ],
    [
      /^(.+?) gallops!$/i,
      "{1:mon:이/가} 힘차게 질주합니다!",
    ],
    [
      /^You (\S+) off of (.+)!$/i,
      "{2:mon}에서 떨어졌습니다!",
    ],
    [
      /^You can no longer ride (.+)\.$/i,
      "더 이상 {1:mon:을/를} 탈 수 없습니다.",
    ],
    [
      /^You can't\. The saddle (\S+) cursed\.$/i,
      "내릴 수 없습니다. 안장이 저주에 걸렸습니다.",
    ],
    [
      /^You've been through the dungeon on (.+?) with no name\.$/i,
      "이름 없는 {1:mon:을/를} 타고 던전을 누볐습니다.",
    ],
    [
      /^You dismount (.+)\.$/i,
      "{1:mon}에서 내렸습니다.",
    ],
    [
      /^(.+?) falls into the (.+)!$/i,
      "{1:mon:이/가} {2:terr} 속으로 빠졌습니다!",
    ],
    [
      /^(.+?) is pulled into the (.+)!$/i,
      "{1:mon:이/가} {2:terr} 속으로 빨려 들어갔습니다!",
    ],
    [
      /^You adjust yourself in the saddle on (.+)\.$/i,
      "{1:mon} 위의 안장에서 자세를 바로잡았습니다.",
    ],
    [
      /^(.+?) won't move!$/i,
      "{1:mon:이/가} 움직이지 않습니다!",
    ],

    // =========================================================================
    // vault.c — vault guard & Magic Memory Vault
    // =========================================================================
    [
      /^(.+?) becomes irate\.$/i,
      "{1:mon:이/가} 몹시 화를 냅니다.",
    ],
    [
      /^Suddenly one of the Vault's (.+?) enters!$/i,
      "갑자기 금고 경비병 한 명이 들어왔습니다!",
    ],
    [
      /^"Hey! Who left that (.+?) in here\?"$/i,
      "\"이봐! 누가 여기에 저 {1:item:을/를} 두고 갔지?\"",
    ],
    [
      /^Puzzled, (.+?) turns around and leaves\.$/i,
      "{1:mon:이/가} 의아해하며 돌아서서 나갔습니다.",
    ],
    [
      /^(.+?) huffs and turns to leave\.$/i,
      "{1:mon:이/가} 씩씩거리며 돌아서서 나갑니다.",
    ],
    [
      /^(.+?) waves goodbye\.$/i,
      "{1:mon:이/가} 작별 인사로 손을 흔듭니다.",
    ],
    [
      /^(.+?) mouths something and looks very angry!$/i,
      "{1:mon:이/가} 입을 달싹이며 몹시 화난 표정을 짓습니다!",
    ],
    [
      /^(.+?) doesn't (.*?)recognize you\.$/i,
      "{1:mon:이/가} 당신을 알아보지 못하는 듯합니다.",
    ],
    [
      /^(.+?) stomps(.*)\.$/i,
      (m, tr) =>
        m[2].toLowerCase().includes("beckons")
          ? `${tr.withJosa(trMon(m[1], tr), "이/가")} 발을 구르며 손짓합니다.`
          : `${tr.withJosa(trMon(m[1], tr), "이/가")} 발을 쿵 구릅니다.`,
    ],
    [
      /^(.+?) glares at you(.*)\.$/i,
      (m, tr) =>
        m[2].toLowerCase().includes("stuff")
          ? `${tr.withJosa(trMon(m[1], tr), "이/가")} 짐을 노려봅니다.`
          : `${tr.withJosa(trMon(m[1], tr), "이/가")} 당신을 노려봅니다.`,
    ],
    [
      /^(.+?) holds out (.+?) palm and beckons with (.+?) other hand\.$/i,
      "{1:mon:이/가} 한쪽 손바닥을 내밀고 다른 손으로 이리 오라고 손짓합니다.",
    ],
    [
      /^(.+?) picks up the gold(.*)\.$/i,
      (m, tr) => {
        const cleaned = m[1].replace(/\s+calms down and$/i, "");
        const calm = /\bcalms down and$/i.test(m[1]) ? " 진정하고" : "";
        const under = m[2].toLowerCase().includes("beneath") ? " 발밑의" : "";
        return `${tr.withJosa(trMon(cleaned, tr), "이/가")}${calm}${under} 금화를 주웠습니다.`;
      },
    ],
    [
      /^"How dare you (.+?) that gold, scoundrel!"$/i,
      (m) => `"감히 그 금화를 ${trDamageVerb(m[1])} 들다니, 이 불한당아!"`,
    ],
    [
      /^"I repeat, (.+)"$/i,
      "\"다시 한번 말하겠다, {1}\"",
    ],
    [
      /^(.+?) holds out (.+?) palm demandingly!$/i,
      "{1:mon:이/가} 내놓으라는 듯 손바닥을 뻗어 내밉니다!",
    ],
    [
      /^(.+?) rubs (.+?) hands with enraged delight!$/i,
      "{1:mon:이/가} 분노와 희열에 차 두 손을 비빕니다!",
    ],
    [
      /^(.+?) picks up some gold\.$/i,
      "{1:mon:이/가} 금화를 조금 주웠습니다.",
    ],
    [
      /^Your (\d+) (.+?) goes into the Magic Memory Vault\.$/i,
      (m, tr) => `${tr.withJosa(trCurrency(m[1], m[2]), "이/가")} 마법 기억 금고로 들어갔습니다.`,
    ],
    [
      /^(.+?) remits your gold to the vault\.$/i,
      "{1:mon:이/가} 금화를 금고로 입금했습니다.",
    ],

    // =========================================================================
    // sounds.c — monster noises, vampire quotes, gasps, tiphat reactions
    // =========================================================================
    [
      /^"I vant to suck your (.+?)!"$/i,
      (m, tr) => {
        const b = m[1].trim().toLowerCase();
        const ko = b === "blood" ? "피" : b === "ichor" ? "영액" : b === "juice" ? "즙" : b === "sap" ? "수액" : trBody(m[1]);
        return `"네 ${tr.withJosa(ko, "을/를")} 빨아먹어 주지!"`;
      },
    ],
    [
      /^"I vill come after (.+?) without regret!"$/i,
      (m, tr) => `"나는 후회 없이 ${tr.withJosa(trMon(m[1], tr), "을/를")} 쫓아갈 것이다!"`,
    ],
    [
      /^(.+?)\s+gasps([.!])$/i,
      "{1:mon:이/가} 깜짝 놀라 숨을 들이쉽니다{2}",
    ],
    [
      /^(.+?)\s+exclaims\s+"(Uh-oh\.|Oh my!|What\?|Why\?)"$/i,
      (m, tr) => {
        const exMap: Record<string, string> = {
          "uh-oh.": "이런.",
          "oh my!": "세상에!",
          "what?": "뭐라고?",
          "why?": "어째서?",
        };
        return `${tr.withJosa(trMon(m[1], tr), "이/가")} "${exMap[m[2].toLowerCase()]}" 하고 외칩니다.`;
      },
    ],
    [
      /^(.+?)\s+(curses|gestures rudely|gestures offensively)(?:\s+and\s+(gestures rudely|gestures offensively))?\s+at you\.\.\.$/i,
      (m, tr) => {
        const act1 = m[2].toLowerCase();
        const act2 = (m[3] || "").toLowerCase();
        const mon = tr.withJosa(trMon(m[1], tr), "이/가");
        if (act2) {
          const second = act2.includes("rudely") ? "무례한 손짓을 합니다" : "모욕적인 손짓을 합니다";
          return `${mon} 당신을 향해 욕설을 내뱉으며 ${second}...`;
        }
        const single =
          act1 === "curses"
            ? "욕설을 내뱉습니다"
            : act1.includes("rudely")
              ? "무례한 손짓을 합니다"
              : "모욕적인 손짓을 합니다";
        return `${mon} 당신을 향해 ${single}...`;
      },
    ],
    [
      MON_NOISE_RE,
      (m, tr) => `${tr.withJosa(trMon(m[1], tr), "이/가")} ${MON_NOISE_KO[m[2].toLowerCase()]}${m[3]}`,
    ],
  ],
};
