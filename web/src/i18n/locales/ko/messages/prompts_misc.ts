import {
  translateBodyPartKo,
  translateColorKo,
  translateDirKo,
  type KoMessagePack,
  type KoSlotTranslators,
} from "../templateMatcher";

const MISC_NOUN_KO: Readonly<Record<string, string>> = {
  moat: "해자",
  lava: "용암",
  "molten lava": "용암",
  water: "물",
  pool: "웅덩이",
  floor: "바닥",
  ground: "지면",
  ice: "얼음",
  drawbridge: "도개교",
  portcullis: "성문 격자",
  scroll: "두루마리",
  spellbook: "마법서",
  book: "책",
  paper: "종이",
  parchment: "양피지",
  vellum: "양피지",
  papyrus: "파피루스",
  name: "이름",
  title: "칭호",
  acid: "산성액",
  venom: "독액",
  fire: "화염",
  flame: "불길",
  flames: "불길",
  cold: "냉기",
  frost: "서리",
  electricity: "전격",
  lightning: "번개",
  shock: "충격",
  blast: "폭발",
  explosion: "폭발",
  gas: "가스",
  human: "인간",
  wolf: "늑대",
  jackal: "자칼",
  rat: "쥐",
  cloak: "망토",
  robe: "로브",
  mummy: "미라",
  "mummy wrapping": "미라 붕대",
  "opera cloak": "오페라 망토",
  "ornamental cope": "장식용 망토",
  "tattered cape": "해진 망토",
  "piece of cloth": "천 조각",
  "elven cloak": "엘프 망토",
  "dwarvish cloak": "드워프 망토",
  "oilskin cloak": "방수 망토",
  "alchemy smock": "연금술사 가운",
  "leather cloak": "가죽 망토",
  "cloak of protection": "보호의 망토",
  "cloak of invisibility": "투명의 망토",
  "cloak of magic resistance": "마법 저항의 망토",
  "cloak of displacement": "변위의 망토",
  "under you": "발밑",
  there: "그곳",
  here: "이곳",
  it: "그것",
  them: "그것들",
  something: "무언가",
  someone: "누군가",
};

const STATE_ADJ_KO: Readonly<Record<string, string>> = {
  "burned completely": "완전히 불타 버렸습니다",
  destroyed: "파괴되었습니다",
  killed: "쓰러졌습니다",
  regurgitated: "밖으로 뱉어졌습니다",
  released: "풀려났습니다",
  expelled: "방출되었습니다",
  cursed: "저주받았습니다",
  blessed: "축복받았습니다",
  uncursed: "평범한 상태입니다",
  paralyzed: "마비되었습니다",
  stunned: "기절했습니다",
  confused: "혼란에 빠졌습니다",
  blind: "실명했습니다",
  asleep: "잠들었습니다",
  sleeping: "잠들어 있습니다",
  invisible: "투명해졌습니다",
  fleeing: "도망치고 있습니다",
  tame: "길들여졌습니다",
  peaceful: "우호적입니다",
  petrified: "돌로 굳었습니다",
  poisoned: "중독되었습니다",
  burned: "화상을 입었습니다",
  scorched: "그을렸습니다",
  charred: "까맣게 탔습니다",
  fried: "타 버렸습니다",
  frozen: "얼어붙었습니다",
  frostbitten: "동상에 걸렸습니다",
  chilled: "한기에 떨었습니다",
  shocked: "감전되었습니다",
  blasted: "폭발에 휘말렸습니다",
  dazzled: "눈이 부셨습니다",
  wet: "흠뻑 젖었습니다",
  splashed: "액체에 젖었습니다",
  dead: "숨졌습니다",
};

const STATUS_TAG_KO: Readonly<Record<string, string>> = {
  tame: "동료",
  peaceful: "우호적",
  hostile: "적대적",
  pet: "동료",
  leashed: "가죽끈",
  saddled: "안장",
  confused: "혼란",
  stunned: "기절",
  paralyzed: "마비",
  sleeping: "수면",
  asleep: "수면",
  blind: "실명",
  invisible: "투명",
  hungry: "배고픔",
  starving: "굶주림",
  fleeing: "도주",
  scared: "공포",
  cancelled: "무효화",
  chameleon: "변신",
  undead: "언데드",
};

function stripPossessive(raw: string): string {
  return raw.trim().replace(/(?:'s|')$/i, "").trim();
}

function translateOwnerKo(raw: string, tr: KoSlotTranslators): string {
  const clean = stripPossessive(raw);
  const low = clean.toLowerCase();
  if (low === "your" || low === "you") return "당신의";
  if (low === "his" || low === "her" || low === "its" || low === "their") return "그";
  const m = tr.mon(clean);
  if (m !== clean) return `${m}의`;
  const it = tr.item(clean);
  if (it !== clean) return `${it}의`;
  return `${clean}의`;
}

function prefixOwnerKo(raw: string, tr: KoSlotTranslators, omitYour = false): string {
  const low = stripPossessive(raw).toLowerCase();
  if (omitYour && (low === "your" || low === "you")) return "";
  return `${translateOwnerKo(raw, tr)} `;
}

function withRagoKo(word: string, tr: KoSlotTranslators): string {
  const hasBatchim = tr.withJosa(word, "이/가").endsWith("이");
  return `"${word}"${hasBatchim ? "이라고" : "라고"}`;
}

function withRaneunKo(word: string, tr: KoSlotTranslators): string {
  const hasBatchim = tr.withJosa(word, "이/가").endsWith("이");
  return `"${word}"${hasBatchim ? "이라는" : "라는"}`;
}

function withQuotedEuroKo(word: string, tr: KoSlotTranslators): string {
  const particle = tr.withJosa(word, "으로/로").slice(word.length);
  return `"${word}"${particle}`;
}

function withIyaKo(word: string, tr: KoSlotTranslators): string {
  const hasBatchim = tr.withJosa(word, "이/가").endsWith("이");
  return `${word}${hasBatchim ? "이야" : "야"}`;
}

function translateFlexibleEntityKo(raw: string, tr: KoSlotTranslators): string {
  const clean = raw
    .trim()
    .replace(/^(?:the|a|an|that|those|this|these|your|my|his|her|its|their)\s+/i, "")
    .trim();
  const low = clean.toLowerCase();
  if (low === "you" || low === "yourself") return "당신";
  if (MISC_NOUN_KO[low]) return MISC_NOUN_KO[low];
  const m = tr.mon(clean);
  if (/[\uAC00-\uD7A3]/.test(m)) return m;
  const it = tr.item(clean);
  if (/[\uAC00-\uD7A3]/.test(it)) return it;
  const te = tr.terr(clean);
  if (/[\uAC00-\uD7A3]/.test(te)) return te;
  const dir = translateDirKo(clean);
  if (dir !== clean) return dir;
  const col = translateColorKo(clean);
  if (col !== clean) return col;
  return clean;
}

function translateDbridgeSubjectKo(
  raw: string,
  verbStripRe: RegExp,
  tr: KoSlotTranslators
): string {
  const cleaned = raw.trim().replace(verbStripRe, "").trim();
  if (/^you$/i.test(cleaned)) return "";
  const ent = translateFlexibleEntityKo(cleaned, tr);
  return `${tr.withJosa(ent, "이/가")} `;
}

function translateStatusTagListKo(raw: string): string {
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return "";
  return parts
    .map((p) => {
      const low = p.toLowerCase();
      return STATUS_TAG_KO[low] || p;
    })
    .join(", ");
}

function translateGlowColorKo(raw: string): string {
  const clean = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    brightly: "밝게",
    dimly: "희미하게",
    faintly: "은은하게",
    vividly: "선명하게",
    strangely: "기묘하게",
    bright: "눈부시게",
    dark: "어둡게",
    pale: "창백하게",
    glowing: "환하게",
    flickering: "일렁이며",
    black: "검게",
    white: "하얗게",
    red: "붉게",
    blue: "푸르게",
    green: "초록빛으로",
    yellow: "노랗게",
    orange: "주황빛으로",
    violet: "보랏빛으로",
    purple: "보랏빛으로",
    indigo: "남빛으로",
    gray: "회색빛으로",
    grey: "회색빛으로",
    brown: "갈색빛으로",
    pink: "분홍빛으로",
    magenta: "자홍빛으로",
    crimson: "진홍빛으로",
    emerald: "에메랄드빛으로",
    azure: "하늘빛으로",
    octarine: "옥타린빛으로",
    silver: "은빛으로",
    gold: "금빛으로",
    golden: "황금빛으로",
    cyan: "청록빛으로",
    amber: "호박빛으로",
  };
  if (map[clean]) return map[clean];
  const col = translateColorKo(clean);
  return col !== clean ? `${col} 빛으로` : `${raw.trim()} 빛으로`;
}

export const promptsMiscPack: KoMessagePack = {
  exact: {
    // cfgfiles.c
    "strange, could not figure out config file name.": "이상합니다. 설정 파일 이름을 알아낼 수 없습니다.",
    "warning: saveoptions is highly experimental!": "경고: 설정 저장 기능은 매우 실험적입니다!",
    "some settings are not saved!": "일부 설정은 저장되지 않습니다!",
    "all manual customization and comments are removed from the file!":
      "파일에 수동으로 작성한 설정과 주석이 모두 제거됩니다!",
    "an error occurred, wrote only partial data (%zu/%zu).":
      "오류가 발생해 일부 데이터만 기록했습니다 (%zu/%zu).",

    // dbridge.c
    "you hear a crushing sound.": "무언가 으스러지는 소리가 들립니다.",
    "you tumble towards the closed portcullis!": "닫힌 성문 격자 쪽으로 굴러떨어졌습니다!",
    "you pass through it!": "그대로 통과해 버렸습니다!",
    "the drawbridge closes in...": "도개교가 서서히 닫히고 있습니다...",
    "you hear chains rattling and gears turning.":
      "쇠사슬이 덜컹거리고 톱니바퀴가 돌아가는 소리가 들립니다.",
    "you hear smashing and crushing.": "부서지고 으스러지는 소리가 들립니다.",
    "you hear gears turning and chains rattling.":
      "톱니바퀴가 돌아가고 쇠사슬이 덜컹거리는 소리가 들립니다.",
    "you hear a loud *splash*!": "요란하게 첨벙 하는 소리가 들립니다!",
    "you hear a loud *crash*!": "요란하게 쾅 하고 무너지는 소리가 들립니다!",

    // do_name.c
    "you would never recognize it anyway.": "어차피 알아보지 못할 것입니다.",
    "i see no monster there.": "그곳에는 몬스터가 보이지 않습니다.",
    "you would never recognize another one.": "다른 것을 봐도 알아보지 못할 것입니다.",
    "you know those as well as you ever will.": "그 물건은 이미 알 만큼 다 알고 있습니다.",

    // explode.c
    "you hear a blast.": "폭발음이 들립니다.",
    "you are unharmed!": "아무런 피해도 입지 않았습니다!",
    "it is fatal.": "치명적이었습니다.",
    "the chain shatters!": "쇠사슬이 산산조각 났습니다!",
    "you hear stone breaking.": "돌이 깨지는 소리가 들립니다.",
    "you hear stone crumbling.": "돌이 무너져 내리는 소리가 들립니다.",

    // insight.c
    "no chronicled events.": "연대기에 기록된 사건이 없습니다.",
    "chronicle was turned off during compile-time.":
      "연대기 기록 기능이 컴파일 시점에 비활성화되었습니다.",

    // mail.c
    '"excuse me."': '"실례합니다."',
    '"this place\'s too crowded. i\'m outta here."': '"여긴 너무 붐비네. 난 이만 가야겠어."',
    '"catch!"': '"받으세요!"',
    "unfortunately you cannot see what it says.": "안타깝게도 무슨 내용인지 볼 수 없습니다.",
    "it reads:": "다음과 같이 적혀 있습니다:",
    "it appears to be all gibberish.": "온통 알아볼 수 없는 횡설수설뿐인 것 같습니다.",

    // mhitm.c
    "but nothing happens.": "하지만 아무 일도 일어나지 않았습니다.",
    "your leash falls slack.": "가죽끈이 힘없이 느슨해졌습니다.",
    "you are subjected to a freakish metamorphosis.": "기괴한 변신을 겪었습니다.",
    "you feel an unnatural urge coming on.": "부자연스러운 충동이 밀려옵니다.",
    "you feel a natural urge coming on.": "자연스러운 충동이 밀려옵니다.",

    // role.c
    "incompatible role!": "호환되지 않는 직업입니다!",
    "incompatible race!": "호환되지 않는 종족입니다!",
    "incompatible gender!": "호환되지 않는 성별입니다!",
    "incompatible alignment!": "호환되지 않는 성향입니다!",

    // rumors.c
    "rumors not accessible.": "소문 데이터를 불러올 수 없습니다.",
    "what a pity that you cannot read it!": "안타깝게도 읽을 수 없습니다!",
    "there is no one here to consult.": "이곳에는 조언을 구할 사람이 없습니다.",
    "you have no gold.": "금화를 한 푼도 가지고 있지 않습니다.",
    "you don't even have enough gold for that!": "그만한 금화도 가지고 있지 않습니다!",

    // were.c
    "you feel purified.": "몸과 마음이 정화되는 기분이 듭니다.",

    // wizcmds.c
    "there is no monster there.": "그곳에는 몬스터가 없습니다.",
    "that file name is too long.": "파일 이름이 너무 깁니다.",
    "you are already that experienced.": "이미 그 경험치 레벨에 도달해 있습니다.",
    "you are already as inexperienced as you can get.": "이미 더 내려갈 수 없는 최저 레벨입니다.",
    "you are already as experienced as you can get.": "이미 도달할 수 있는 최고 레벨입니다.",
    "pick a monster to hurtle.": "밀쳐낼 몬스터를 선택하세요.",
    "the fuzz tester will make nethack execute random keypresses.":
      "무작위 입력 테스트를 시작하면 NetHack이 임의의 키 입력을 자동으로 실행합니다.",
    "there is no conventional way out of this mode.":
      "이 모드에서 빠져나갈 정상적인 방법은 없습니다.",
    "you are incapable of detecting odors in your present form.":
      "현재 모습으로는 냄새를 맡을 수 없습니다.",
    "you can move the cursor to a monster that you want to smell.":
      "냄새를 맡고 싶은 몬스터 위로 커서를 이동할 수 있습니다.",
    "pick a monster to smell.": "냄새를 맡을 몬스터를 선택하세요.",
    "you don't smell any monster there.": "그곳에서는 아무 몬스터의 냄새도 나지 않습니다.",
    "no monsters currently migrating.": "현재 다른 층으로 이동 중인 몬스터가 없습니다.",
    "none.": "없습니다.",
    "can't get there from here.": "여기서는 그곳으로 갈 수 없습니다.",

    // worn.c
    "you hear a cracking sound.": "쩍 하고 갈라지는 소리가 들립니다.",
    "you hear a ripping sound.": "찌익 하고 찢어지는 소리가 들립니다.",
    "you hear a thud.": "털썩 하는 소리가 들립니다.",
    "you hear a clank.": "철커덩 하는 금속음이 들립니다.",

    // write.c
    "you need hands to be able to write!": "글을 쓰려면 손이 있어야 합니다!",
    "you can't write that!": "적을 수 없습니다!",
    "it's obscene!": "지나치게 외설적인 내용입니다!",
    "you give up on the idea.": "그 생각은 접었습니다.",
    "you tear it up.": "갈기갈기 찢어 버렸습니다.",
    "no mere dungeon adventurer could write that.":
      "평범한 던전 모험가가 적을 수 있는 내용이 아닙니다.",
    "unfortunately you don't have enough information to go on.":
      "아쉽지만 계속 진행하기에 정보가 부족합니다.",
    "your marker is too dry to write that!": "마법 마커가 너무 말라서 적을 수 없습니다!",
    "your marker dries out!": "마법 마커의 잉크가 완전히 말라 버렸습니다!",
    "the spellbook is left unfinished and your writing fades.":
      "마법서를 완성하지 못해 적은 글씨가 흐려지며 사라졌습니다.",
    "the scroll is now useless and disappears!": "두루마리가 쓸모없어지며 사라졌습니다!",
    'you write in your best handwriting: "my diary", but it quickly fades.':
      '정성스러운 필체로 "나의 일기"라고 적었지만 금세 희미해져 사라졌습니다.',
    "you fail to write the scroll correctly and it disappears.":
      "두루마리를 제대로 적지 못해 그대로 사라져 버렸습니다.",
  },

  patterns: [
    // cfgfiles.c
    [
      /^An error occurred, wrote only partial data \((\d+)\/(\d+)\)\.$/i,
      "오류가 발생해 일부 데이터만 기록했습니다 ({1}/{2}).",
    ],
    [
      /^Unable to write (.+?):\s*(.+)\.$/i,
      "{1}에 기록할 수 없습니다: {2}.",
    ],
    [
      /^(\d+)\s+error(\S*)\s+(\S+)\s+(.+)\.$/i,
      (m) => `${m[4]}에서 오류 ${m[1]}건이 발생했습니다.`,
    ],
    [
      /^(?:Error:|\*)\s+(?:Line (\d+):\s*)?(.+)$/i,
      (m) => (m[1] ? `설정 오류 (${m[1]}행): ${m[2]}` : `설정 오류: ${m[2]}`),
    ],
    [
      /^The goblin daggerdaggerdagger$/i,
      "설정 오류가 발생했습니다.",
    ],

    // dbridge.c
    [
      /^A (\S+) force teleports you away\.\.\.$/i,
      (m) => {
        const low = m[1].toLowerCase();
        const adj = low === "strange" ? "기묘한" : low === "normal" ? "평범한" : m[1];
        return `${adj} 힘에 이끌려 멀리 순간이동합니다...`;
      },
    ],
    [
      /^Unfortunately for (.+?),\s+(.+?)\s+is still crushed\.$/i,
      (m, tr) => `${tr.mon(m[1])}에게는 안타깝게도, 결국 짓눌리고 말았습니다.`,
    ],
    [
      /^The (.+?)\s+passes through (.+)!$/i,
      (m, tr) => {
        const subj = translateFlexibleEntityKo(m[1], tr);
        const obj = translateFlexibleEntityKo(m[2], tr);
        return `${tr.withJosa(subj, "이/가")} ${tr.withJosa(obj, "을/를")} 그대로 통과했습니다!`;
      },
    ],
    [
      /^(.+?)\s+crushed underneath the drawbridge\.$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+(?:is|are|was|were)$/i, tr)}도개교 아래에 짓눌렸습니다.`,
    ],
    [
      /^(.+?)\s+crushed by the falling portcullis!$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+(?:is|are|was|were)$/i, tr)}떨어지는 성문 격자에 짓눌렸습니다!`,
    ],
    [
      /^(.+?)\s+behind the drawbridge\.$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+disappears?$/i, tr)}도개교 뒤로 사라졌습니다.`,
    ],
    [
      /^(.+?)\s+from the bridge\.$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+falls?$/i, tr)}다리에서 떨어졌습니다.`,
    ],
    [
      /^You see a drawbridge (.+?)\s+up!$/i,
      "도개교가 올라가는 것이 보입니다!",
    ],
    [
      /^You see a drawbridge (.+?)\s+down!$/i,
      "도개교가 내려오는 것이 보입니다!",
    ],
    [
      /^The portcullis of the drawbridge falls into the (.+)!$/i,
      (m, tr) =>
        `도개교의 성문 격자가 ${translateFlexibleEntityKo(m[1], tr)} 속으로 떨어졌습니다!`,
    ],
    [
      /^The drawbridge collapses into the (.+)!$/i,
      (m, tr) =>
        `도개교가 ${translateFlexibleEntityKo(m[1], tr)} 속으로 무너져 내렸습니다!`,
    ],
    [
      /^(.+?)\s+blown apart by flying debris\.$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+(?:is|are|was|were)$/i, tr)}날아온 파편에 산산조각 났습니다.`,
    ],
    [
      /^(.+?)\s+into some heavy metal!$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+(?:gets?|runs?|crashes?)$/i, tr)}무거운 쇠붙이에 부딪혔습니다!`,
    ],
    [
      /^(.+?)\s+hit by a huge chunk of metal!$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+(?:is|are|was|were|gets?)$/i, tr)}거대한 금속 덩어리에 맞았습니다!`,
    ],

    // do_name.c
    [
      /^(.+?)\s+would rather keep (\S+)\s+existing (\S+)\.$/i,
      (m, tr) => {
        const what = translateFlexibleEntityKo(m[3], tr);
        return `${tr.withJosa(tr.mon(m[1]), "은/는")} 기존 ${tr.withJosa(what, "을/를")} 그대로 유지하고 싶어 합니다.`;
      },
    ],
    [
      /^(.+?)\s+is already called that\.$/i,
      "{1:mon:은/는} 이미 그렇게 불리고 있습니다.",
    ],
    [
      /^(.+?)\s+is already called (.+)\.$/i,
      (m, tr) => `${tr.withJosa(tr.mon(m[1]), "은/는")} 이미 ${withRagoKo(m[2], tr)} 불리고 있습니다.`,
    ],
    [
      /^(.+?)\s+doesn't like being called names!$/i,
      "{1:mon:은/는} 별명으로 불리는 것을 싫어합니다!",
    ],
    [
      /^(.+?)\s+doesn't like being called (.+)\.$/i,
      (m, tr) => `${tr.withJosa(tr.mon(m[1]), "은/는")} ${withRagoKo(m[2], tr)} 불리는 것을 싫어합니다.`,
    ],
    [
      /^This (.+?)\s+creature is called (.+?)\s+and cannot be renamed\.$/i,
      "이 존재의 이름은 {2}입니다. 이름은 바꿀 수 없습니다.",
    ],
    [
      /^"I'm (.+?),\s*not (.+)\."$/i,
      (m, tr) => `"나는 ${tr.withJosa(m[2], "이/가")} 아니라 ${withIyaKo(m[1], tr)}."`,
    ],
    [
      /^(.+?)\s+will not accept the name (.+)\.$/i,
      (m, tr) => `${tr.withJosa(tr.mon(m[1]), "은/는")} ${withRaneunKo(m[2], tr)} 이름을 받아들이지 않습니다.`,
    ],
    [
      /^(.+?)\s+already has a published name\.$/i,
      "{1:item:은/는} 이미 널리 알려진 이름이 있습니다.",
    ],
    [
      /^(.+?)\s+resists the attempt\.$/i,
      "{1:ent:이/가} 그 시도에 저항합니다.",
    ],
    [
      /^While engraving, your (.+?)\s+slips\.$/i,
      (m, tr) =>
        `글씨를 새기는 도중 ${tr.withJosa(translateBodyPartKo(m[1]), "이/가")} 미끄러졌습니다.`,
    ],
    [
      /^You engrave:\s*"(.*)"\.$/i,
      (m, tr) =>
        m[1].trim() ? `바닥에 ${withRagoKo(m[1], tr)} 새겼습니다.` : "바닥에 아무것도 새기지 않았습니다.",
    ],
    [
      /^There doesn't seem to be any object (.+)\.$/i,
      (m, tr) => `${translateFlexibleEntityKo(m[1], tr)}에 물건이 없는 것 같습니다.`,
    ],
    [
      /^(.+?)\s+\S+\s+to call you "(.+)\."$/i,
      (m, tr) => {
        const ent = translateFlexibleEntityKo(m[1], tr);
        return `${tr.withJosa(ent, "이/가")} 당신을 ${withRagoKo(m[2], tr)} 부르기로 했습니다.`;
      },
    ],
    [
      /^(.+?)\s+can't be assigned a type name\.$/i,
      (m, tr) =>
        `${translateFlexibleEntityKo(m[1], tr)}에는 종류별 별칭을 붙일 수 없습니다.`,
    ],
    [
      /^You don't know (?:that|those|\S+)\s+(.+?)\s+well enough to name (.+)\.$/i,
      "{1:item:을/를} 아직 충분히 알지 못해 이름을 붙일 수 없습니다.",
    ],

    // dungeon.c
    [
      /^You sense something below your (.+)\.$/i,
      "{1:body} 아래에서 무언가가 감지됩니다.",
    ],
    [
      /^You remember this level as (.+)\.$/i,
      (m, tr) => `이 층을 ${withQuotedEuroKo(m[1], tr)} 기억해 두었습니다.`,
    ],

    // explode.c (specific before broader)
    [
      /^(.+?)\s+gets slightly (.+)!$/i,
      (m, tr) => {
        const adj = STATE_ADJ_KO[m[2].trim().toLowerCase()];
        return adj
          ? `${tr.withJosa(tr.mon(m[1]), "이/가")} 살짝 ${adj}!`
          : `${tr.withJosa(tr.mon(m[1]), "이/가")} 살짝 ${m[2]} 상태가 되었습니다!`;
      },
    ],
    [
      /^(.+?)\s+gets (.+)!$/i,
      (m, tr) => {
        const adj = STATE_ADJ_KO[m[2].trim().toLowerCase()];
        return adj
          ? `${tr.withJosa(tr.mon(m[1]), "이/가")} ${adj}!`
          : `${tr.withJosa(tr.mon(m[1]), "이/가")} ${m[2]} 상태가 되었습니다!`;
      },
    ],
    [
      /^(.+?)\s+resists the (.+)!$/i,
      (m, tr) => {
        const force = translateFlexibleEntityKo(m[2], tr);
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} ${force} 공격에 저항했습니다!`;
      },
    ],
    [
      /^The (.+?)\s+is fatal\.$/i,
      (m, tr) => `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} 치명적이었습니다.`,
    ],

    // insight.c
    [
      /^Status of (.+?)\s+\(([^,)]+),\s*([^)]+)\):\s*Level (\d+) HP (\d+)\((\d+)\) AC (-?\d+)(.*)\.$/i,
      (m, tr) => {
        const mon = tr.mon(m[1]);
        const t1 = translateStatusTagListKo(m[2]);
        const t2 = translateStatusTagListKo(m[3]);
        const extra = translateStatusTagListKo(m[8].replace(/^,\s*/, ""));
        const extraStr = extra ? `, ${extra}` : "";
        return `${mon} 상태 (${t1}, ${t2}): 레벨 ${m[4]} HP ${m[5]}(${m[6]}) AC ${m[7]}${extraStr}.`;
      },
    ],
    [
      /^Status of (.+?)\s+\(([^)]+)\):\s*Level (\d+) HP (\d+)\((\d+)\) AC (-?\d+)(.*)\.$/i,
      (m, tr) => {
        const mon = tr.mon(m[1]);
        const t1 = translateStatusTagListKo(m[2]);
        const extra = translateStatusTagListKo(m[7].replace(/^,\s*/, ""));
        const extraStr = extra ? `, ${extra}` : "";
        return `${mon} 상태 (${t1}): 레벨 ${m[3]} HP ${m[4]}(${m[5]}) AC ${m[6]}${extraStr}.`;
      },
    ],
    [
      /^No creatures have been genocided(.*)\.$/i,
      (m) =>
        /yet/i.test(m[1])
          ? "아직 멸종된 몬스터가 없습니다."
          : "멸종된 몬스터가 없습니다.",
    ],
    [
      /^You are (already|now|cursed)\s+(.+)\.$/i,
      (m, tr) => {
        const adv =
          m[1].toLowerCase() === "already"
            ? "이미"
            : m[1].toLowerCase() === "now"
              ? "이제"
              : "저주받아";
        return `${adv} ${translateFlexibleEntityKo(m[2], tr)} 상태입니다.`;
      },
    ],

    // mail.c
    [
      /^Cannot get status of MAIL="(.+)" anymore\.$/i,
      '더 이상 메일함("{1}") 상태를 확인할 수 없습니다.',
    ],
    [
      /^Cannot get status of MAIL="(.+)"\.$/i,
      '메일함("{1}") 상태를 확인할 수 없습니다.',
    ],
    [
      /^Message:\s*(.+)\.$/i,
      "메시지: {1}.",
    ],
    [
      /^Hark!\s*"(.+)"$/i,
      '들어 보라! "{1}"',
    ],
    [
      /^There is a(\S*)\s+message on this scroll\.$/i,
      (m) =>
        /nother/i.test(m[1])
          ? "이 두루마리에 또 다른 메시지가 적혀 있습니다."
          : "이 두루마리에 메시지가 적혀 있습니다.",
    ],
    [
      /^This message is from '(.+)'\.$/i,
      "{1}에게서 온 메시지입니다.",
    ],
    [
      /^"dagger"dagger$/i,
      '메시지: "단검"',
    ],
    [
      /^"([^",]+),\s+([^"!]+)!\s+([^"]+)"$/i,
      (m) => {
        const gLow = m[1].trim().toLowerCase();
        const greet =
          gLow === "hello" || gLow === "hi"
            ? "안녕하세요"
            : gLow === "greetings"
              ? "반갑습니다"
              : gLow === "salutations"
                ? "인사드립니다"
                : m[1];
        return `"${greet}, ${m[2]}님! ${m[3]}"`;
      },
    ],

    // makemon.c
    [
      /^cnt=(\d+) using (\d+), cnttmp=(\d+), cntdiv=(\d+)$/i,
      "몬스터 생성 카운트: 총 {1}, 사용 {2}, 임시 {3}, 분모 {4}",
    ],
    [
      /^(.+?)( suddenly)? appears?( next to you| close by)?([!.])?$/i,
      (m, tr) => {
        const sud = m[2] ? "갑자기 " : "";
        const where = m[3]
          ? /next to you/i.test(m[3])
            ? " 바로 곁에"
            : " 가까운 곳에"
          : "";
        const punct = m[4] === "!" ? "!" : ".";
        return `${sud}${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")}${where} 나타났습니다${punct}`;
      },
    ],
    [
      /^The goblindagger daggerdaggera$/i,
      "갑자기 몬스터가 나타났습니다!",
    ],
    [
      /^As (.+?)\s+grows up into (.+?),\s+(.+?)\s+(.+)!$/i,
      (m, tr) =>
        `${tr.withJosa(tr.mon(m[1]), "이/가")} ${tr.withJosa(tr.mon(m[2]), "으로/로")} 성장하며 쓰러졌습니다!`,
    ],
    [
      /^(.+?)\s+(changes into|becomes|grows up into)\s+(.+)\.$/i,
      (m, tr) => {
        const vLow = m[2].toLowerCase();
        const verb =
          vLow === "grows up into"
            ? "자라났습니다"
            : vLow === "becomes"
              ? "되었습니다"
              : "변했습니다";
        const josa = vLow === "becomes" ? "이/가" : "으로/로";
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} ${tr.withJosa(tr.mon(m[3]), josa)} ${verb}.`;
      },
    ],

    // mhitm.c
    [
      /^(.+?)\s+releases you!$/i,
      "{1:mon:이/가} 놓아 주었습니다!",
    ],
    [
      /^(.+?)\s+tries to move (.+?)\s+out of (.+?)\s+way\.$/i,
      "{1:mon:이/가} {2:mon:을/를} 길에서 밀어내려 했습니다.",
    ],
    [
      /^(.+?)\s+moves (.+?)\s+out of (.+?)\s+way!$/i,
      "{1:mon:이/가} {2:mon:을/를} 길에서 밀어냈습니다!",
    ],
    [
      /^You dream of (.+)\.$/i,
      "꿈속에서 {1:mon:을/를} 보았습니다.",
    ],
    [
      /^Suddenly, you notice (.+)\.$/i,
      "갑자기 {1:mon:이/가} 눈에 띄었습니다.",
    ],
    [
      /^You notice (.+)\.$/i,
      "{1:mon:이/가} 눈에 띄었습니다.",
    ],
    [
      /^(.+?)\s+attempt to engulf (.+?)\s+is futile\.$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(tr.mon(m[2]), "을/를")} 삼키려던 시도가 헛수고로 돌아갔습니다.`,
    ],
    [
      /^(.+?)\s+\S+\s+attempt\s+(.+?)\s+([^!\s]+)!$/i,
      (m, tr) => {
        const owner = prefixOwnerKo(m[1], tr, true);
        const target = tr.mon(m[3]);
        if (/passes right through/i.test(m[2])) {
          return `${owner}공격 시도가 ${tr.withJosa(target, "을/를")} 그대로 통과했습니다!`;
        }
        if (/fails to hold/i.test(m[2])) {
          return `${owner}붙잡기 시도가 ${tr.withJosa(target, "을/를")} 잡지 못했습니다!`;
        }
        return `${owner}공격 시도가 ${target}에게 닿지 않았습니다!`;
      },
    ],
    [
      /^(.+?(?:'s|'))\s+(.+?)\s+sears (.+)!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(tr.item(m[2]), "이/가")} ${tr.withJosa(tr.mon(m[3]), "을/를")} 불태웠습니다!`,
    ],
    [
      /^(.+?)\s+(\S+)\s+sears (.+)!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(tr.item(m[2]), "이/가")} ${tr.withJosa(tr.mon(m[3]), "을/를")} 불태웠습니다!`,
    ],
    [
      /^(.+?)\s+doesn't seem to notice that (\S+)\s+gaze was reflected\.$/i,
      "{1:mon:은/는} 자신의 시선이 반사된 것을 눈치채지 못한 것 같습니다.",
    ],
    [
      /^(.+?)\s+expels (.+)\.$/i,
      "{1:mon:이/가} {2:ent:을/를} 토해 냈습니다.",
    ],
    [
      /^It turns into (.+)\.$/i,
      "{1:mon:으로/로} 변했습니다.",
    ],
    [
      /^(.+?)\s+shudders!$/i,
      "{1:mon:이/가} 몸을 부르르 떨었습니다!",
    ],
    [
      /^(.+?)\s+turns to stone!$/i,
      "{1:mon:이/가} 돌로 굳어 버렸습니다!",
    ],
    [
      /^(.+?)\s+turns into (.+)\.$/i,
      "{1:mon:이/가} {2:mon:으로/로} 변했습니다.",
    ],
    [
      /^(.+?)\s+is splashed by (.+?)\s+(\S+)!$/i,
      (m, tr) => {
        const liq = translateFlexibleEntityKo(m[3], tr);
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} ${translateOwnerKo(m[2], tr)} ${tr.withJosa(liq, "을/를")} 뒤집어썼습니다!`;
      },
    ],
    [
      /^(.+?)\s+is not affected\.$/i,
      "{1:mon:은/는} 아무런 영향을 받지 않았습니다.",
    ],
    [
      /^(.+?)\s+is frozen by (.+?)\s+gaze!$/i,
      (m, tr) =>
        `${tr.withJosa(tr.mon(m[1]), "이/가")} ${translateOwnerKo(m[2], tr)} 시선에 얼어붙었습니다!`,
    ],
    [
      /^(.+?)\s+is frozen by (.+)\.$/i,
      "{2:mon:이/가} {1:mon:을/를} 얼려 버렸습니다.",
    ],
    [
      /^(.+?)\s+emerges from hiding\.$/i,
      "{1:mon:이/가} 숨어 있던 곳에서 모습을 드러냈습니다.",
    ],
    [
      /^(.+?)\s+grip relaxes\.$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}손아귀 힘이 풀렸습니다.`,
    ],
    [
      /^(.+?)\s+is mildly chilly\.$/i,
      "{1:mon:이/가} 살짝 서늘해 보입니다.",
    ],
    [
      /^(.+?)\s+is suddenly very cold!$/i,
      "{1:mon:이/가} 갑자기 몹시 차가워졌습니다!",
    ],
    [
      /^(.+?)\s+is mildly warmed\.$/i,
      "{1:mon:이/가} 살짝 따뜻해졌습니다.",
    ],
    [
      /^(.+?)\s+is suddenly very hot!$/i,
      "{1:mon:이/가} 갑자기 몹시 뜨거워졌습니다!",
    ],
    [
      /^(.+?)\s+is mildly tingled\.$/i,
      "{1:mon:이/가} 살짝 찌릿한 충격을 받았습니다.",
    ],
    [
      /^(.+?)\s+is jolted with electricity!$/i,
      "{1:mon:이/가} 강력한 전격에 감전되었습니다!",
    ],
    [
      /^(.+?)\s+seems lethargic\.$/i,
      "{1:mon:이/가} 무기력해 보입니다.",
    ],
    [
      /^(.+?)\s+(?:swings|thrusts|lashes|bashes with)\s+(?:one of\s+)?(?:his|her|its|their)\s+(.+?)\s+at\s+(.+)\.$/i,
      "{1:mon:이/가} {3:mon:을/를} 향해 {2:item:을/를} 휘둘렀습니다.",
    ],
    [
      /^The goblin dagger daggerdagger dagger at dagger\.$/i,
      "고블린이 상대를 향해 무기를 휘둘렀습니다.",
    ],
    [
      /^(.+?)\s+pretends to be friendly to (.+)\.$/i,
      "{1:mon:이/가} {2:mon}에게 친근한 척합니다.",
    ],
    [
      /^(.+?)\s+smiles at (.+?)\s+(?:engagingly|seductively)\.$/i,
      "{1:mon:이/가} {2:mon}에게 매혹적인 미소를 짓습니다.",
    ],
    [
      /^(.+?)\s+talks to (.+?)\s+(?:engagingly|seductively)\.$/i,
      "{1:mon:이/가} {2:mon}에게 매혹적으로 말을 겁니다.",
    ],
    [
      /^(.+?)\s+(?:swallows|encloses|engulfs) (.+)\.$/i,
      "{1:mon:이/가} {2:mon:을/를} 통째로 삼켰습니다.",
    ],
    [
      /^(.+?)\s+misses (.+)\.$/i,
      "{1:mon:이/가} {2:mon:을/를} 빗맞혔습니다.",
    ],
    [
      /^(.+?)\s+gazes (?:at|toward) (.+?)\.\.\.$/i,
      "{1:mon:이/가} {2:mon:을/를} 응시합니다...",
    ],
    [
      /^(.+?)\s+(?:staggers|wobbles|flutters|falters|trembles|pulsates|dagger)\.\.\.$/i,
      "{1:mon:이/가} 비틀거립니다...",
    ],

    // mplayer.c
    [
      /^"Talk\?\s*--\s*(.+)"$/i,
      '"대화라고? -- {1}"',
    ],

    // pline.c & report.c
    [
      /^Please report these messages to (.+)\.$/i,
      "이 메시지를 {1:raw:으로/로} 제보해 주세요.",
    ],
    [
      /^Alternatively, contact local support:\s*(.+)$/i,
      "또는 담당 지원처로 문의하세요: {1}",
    ],
    [
      /^Unable to send bug report\. Please visit (.+?) instead\.$/i,
      "버그 보고서를 전송할 수 없습니다. 대신 {1}에 방문해 주세요.",
    ],

    // rumors.c
    [
      /^True to her word, the Oracle (.+):$/i,
      "약속대로 신탁의 여사제가 차분히 말했습니다:",
    ],
    [
      /^(.+?)\s+is in no mood for consultations\.$/i,
      "{1:mon:은/는} 지금은 상담해 줄 기분이 아닌 것 같습니다.",
    ],

    // sfstruct.c
    [
      /^Read (\d+) instead of (\d+) bytes\.$/i,
      "{2}바이트 대신 {1}바이트를 읽었습니다.",
    ],

    // shknam.c
    [
      /^Room at \((\d+),(\d+)\),\((\d+),(\d+)\)\.$/i,
      "방 좌표: ({1},{2})~({3},{4}).",
    ],
    [
      /^doormax=(\d+) doorct=(\d+) fdoor=(\d+)$/i,
      "문 최대치={1}, 문 개수={2}, 첫 문={3}",
    ],
    [
      /^door \[(\d+),(\d+)\]$/i,
      "문 위치 [{1},{2}]",
    ],

    // were.c
    [
      /^You hear a (.+?)\s+howling at the moon\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} 달을 향해 울부짖는 소리가 들립니다.`,
    ],
    [
      /^(.+?)\s+changes into (?:a|an) (.+)\.$/i,
      (m, tr) =>
        `${tr.withJosa(tr.mon(m[1]), "이/가")} ${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "으로/로")} 변신했습니다.`,
    ],

    // wizcmds.c
    [
      /^You surreptitiously sniff under your (.+)\.$/i,
      "슬쩍 {1:body} 밑 냄새를 맡아 보았습니다.",
    ],
    [
      /^(.+?)\s+to not give off any smell\.$/i,
      (m, tr) => {
        const low = m[1].trim().toLowerCase();
        if (low.startsWith("you")) return "몸에서 아무런 냄새도 나지 않는 것 같습니다.";
        if (low.startsWith("that monster")) {
          return "저 몬스터에게서는 아무런 냄새도 나지 않는 것 같습니다.";
        }
        const subj = m[1].trim().replace(/\s+seems?$/i, "").trim();
        return `${tr.mon(subj)}에게서는 아무런 냄새도 나지 않는 것 같습니다.`;
      },
    ],
    [
      /^Timeout for (.+?)\s+(increased by|set to|\S+)\s+(\d+)\.$/i,
      (m, tr) => {
        const act =
          m[2].toLowerCase() === "increased by"
            ? `${m[3]}만큼 증가했습니다.`
            : `${tr.withJosa(m[3], "으로/로")} 설정되었습니다.`;
        return `${m[1]} 지속 시간이 ${act}`;
      },
    ],
    [
      /^(\d+)\s+mon\S*\s+pending for current level,\s*(\d+) for next level,\s*(\d+) for others\.$/i,
      "이동 대기 몬스터: 현재 층 {1}마리, 다음 층 {2}마리, 기타 층 {3}마리.",
    ],
    [
      /^The NHUUID for this game is \{\s*(.+?)\s*\}\.$/i,
      "이 게임의 고유 식별자(NHUUID)는 { {1} }입니다.",
    ],

    // worm.c
    [
      /^Part of (.+?)\s+tail has been cut off\.$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}꼬리 일부가 잘려 나갔습니다.`,
    ],
    [
      /^You cut part of the tail off of (.+)\.$/i,
      "{1:mon}의 꼬리 일부를 베어 냈습니다.",
    ],
    [
      /^(.+?)\s+is cut in half\.$/i,
      "{1:mon:이/가} 반으로 동강 났습니다.",
    ],
    [
      /^You cut (.+?)\s+in half\.$/i,
      "{1:mon:을/를} 반으로 베어 동강 냈습니다.",
    ],

    // worn.c (specific before broader)
    [
      /^(.+?)\s+(\S+)\s+(\S+)\s+(\S+)\s+for a moment\.$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 잠시 ${translateGlowColorKo(m[4])} 빛났습니다.`,
    ],
    [
      /^(.+?)\s+begins to shine (.+)\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} ${translateGlowColorKo(m[2])} 빛나기 시작했습니다.`,
    ],
    [
      /^(.+?)\s+is shining (.+)\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} ${translateGlowColorKo(m[2])} 빛나고 있습니다.`,
    ],
    [
      /^(.+?)\s+\S+\s+to shine (.+)\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} ${translateGlowColorKo(m[2])} 빛나기 시작했습니다.`,
    ],
    [
      /^(.+?)\s+\S+\s+shining (.+)\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} ${translateGlowColorKo(m[2])} 빛나고 있습니다.`,
    ],
    [
      /^Suddenly you cannot see (.+)\.$/i,
      "갑자기 {1:mon:이/가} 보이지 않게 되었습니다.",
    ],
    [
      /^You can no longer ride (.+)\.$/i,
      "더 이상 {1:mon:을/를} 탈 수 없습니다.",
    ],
    [
      /^You touch (.+)\.$/i,
      "{1:mon:을/를} 만졌습니다.",
    ],
    [
      /^(.+?)\s+is slowing down\.$/i,
      "{1:mon:이/가} 느려지고 있습니다.",
    ],
    [
      /^(.+?)\s+is suddenly moving (.*)faster\.$/i,
      "{1:mon:이/가} 갑자기 더 빠르게 움직이기 시작했습니다.",
    ],
    [
      /^(.+?)\s+seems to be moving (.*)slower\.$/i,
      "{1:mon:이/가} 더 느리게 움직이는 것 같습니다.",
    ],
    [
      /^(.+?)\s+puts on (.+)\.$/i,
      "{1:mon:이/가} {2:item:을/를} 착용했습니다.",
    ],
    [
      /^(.+?)\s+breaks out of (\S+)\s+armor!$/i,
      "{1:mon:이/가} 갑옷을 뚫고 터져 나왔습니다!",
    ],
    [
      /^(.+?)\s+saddle falls off\.$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}안장이 떨어져 나갔습니다.`,
    ],
    [
      /^(.+?(?:'s|'))\s+(.+?)\s+falls, unsupported!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 고정되지 못하고 떨어졌습니다!`,
    ],
    [
      /^(.+?)\s+(\S+)\s+falls, unsupported!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 고정되지 못하고 떨어졌습니다!`,
    ],
    [
      /^(.+?(?:'s|'))\s+(.+?)\s+falls off!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 벗겨져 떨어졌습니다!`,
    ],
    [
      /^(.+?)\s+(\S+)\s+falls off!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 벗겨져 떨어졌습니다!`,
    ],
    [
      /^(.+?(?:'s|'))\s+(.+?)\s+tears apart!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 갈기갈기 찢어졌습니다!`,
    ],
    [
      /^(.+?)\s+(\S+)\s+tears apart!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}${tr.withJosa(translateFlexibleEntityKo(m[2], tr), "이/가")} 갈기갈기 찢어졌습니다!`,
    ],
    [
      /^(.+?)\s+shirt rips to shreds!$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}셔츠가 갈기갈기 찢어졌습니다!`,
    ],
    [
      /^(.+?)\s+armor falls around (.+)!$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}갑옷이 바닥으로 스르르 흘러내렸습니다!`,
    ],
    [
      /^(.+?)\s+shrinks out of (\S+)\s+(.+)!$/i,
      (m, tr) =>
        `${tr.withJosa(tr.mon(m[1]), "이/가")} 작아지며 ${translateFlexibleEntityKo(m[3], tr)}에서 빠져나왔습니다!`,
    ],
    [
      /^(.+?)\s+seeps right through (\S+)\s+shirt!$/i,
      "{1:mon:이/가} 셔츠 사이로 스며 빠져나갔습니다!",
    ],
    [
      /^(.+?)\s+becomes much too small for (\S+)\s+shirt!$/i,
      "{1:mon:이/가} 셔츠에 비해 너무 작아졌습니다!",
    ],
    [
      /^(.+?)\s+drops (\S+)\s+gloves(.*)!$/i,
      (m, tr) => {
        const what = /weapon/i.test(m[3]) ? "장갑과 무기를" : "장갑을";
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} ${what} 떨어뜨렸습니다!`;
      },
    ],
    [
      /^(.+?)\s+can no longer hold (\S+)\s+shield!$/i,
      "{1:mon:은/는} 더 이상 방패를 들 수 없습니다!",
    ],
    [
      /^(.+?)\s+helmet falls to the (.+)!$/i,
      (m, tr) =>
        `${prefixOwnerKo(m[1], tr, true)}투구가 ${translateFlexibleEntityKo(m[2], tr)}에 떨어졌습니다!`,
    ],
    [
      /^(.+?)\s+boots fall away!$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}장화가 벗겨져 떨어졌습니다!`,
    ],
    [
      /^(.+?)\s+boots (.+?)\s+off (\S+)\s+feet!$/i,
      (m, tr) => `${prefixOwnerKo(m[1], tr, true)}장화가 발에서 벗겨졌습니다!`,
    ],

    // write.c
    [
      /^You don't know whether that (.+?)\s+is blank or not\.$/i,
      (m, tr) =>
        `그 ${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "이/가")} 백지인지 아닌지 알 수 없습니다.`,
    ],
    [
      /^(.+?)\s+can't create braille text\.$/i,
      (m, tr) =>
        `${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "으로/로")}는 점자 글을 적을 수 없습니다.`,
    ],
    [
      /^You are in a rectangular (\d+) by (\d+) (room|area)\.$/i,
      (m) => `가로 ${m[1]}, 세로 ${m[2]} 크기의 직사각형 ${m[3].toLowerCase() === "room" ? "방" : "구역"} 안에 있습니다.`,
    ],
    [
      /^The '([^']+)' prefix should be followed by a movement command\.$/i,
      "'{1:raw}' 접두사 뒤에는 이동 명령을 입력해야 합니다.",
    ],
    [
      /^Someone stole (.+?)\.$/i,
      "누군가 {1:item:을/를} 훔쳐 갔습니다.",
    ],
    [
      /^That (.+?)\s+is not blank!$/i,
      (m, tr) => `그 ${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "은/는")} 백지가 아닙니다!`,
    ],
    [
      /^There is no such (.+)!$/i,
      (m, tr) => `그런 ${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "은/는")} 존재하지 않습니다!`,
    ],
    [
      /^You (.+?)\s+to write the Great Yendorian Novel, but (.+?)\s+inspiration\.$/i,
      (m) => {
        const reason = /too much/i.test(m[2])
          ? "영감이 지나치게 넘쳐흘러 실패했습니다."
          : "영감이 부족했습니다.";
        return `위대한 옌도르 대하소설을 쓰려 했지만 ${reason}`;
      },
    ],
    [
      /^You (.*)produce really (.+?)\s+fan-fiction\.$/i,
      (m) => {
        const low = m[2].trim().toLowerCase();
        const adj =
          low === "awesome" ? "끝내주는" : low === "lame" ? "형편없는" : "기묘한";
        return `정말 ${adj} 팬픽을 써 내려갔습니다.`;
      },
    ],
    [
      /^You (.+?)\s+to write that\.$/i,
      (m) =>
        /don't know how/i.test(m[1])
          ? "어떻게 적는지 모릅니다."
          : "제대로 적지 못했습니다.",
    ],
    [
      /^You write "(.+)" and the scroll disappears\.$/i,
      (m, tr) => `${withRagoKo(m[1], tr)} 적자 두루마리가 사라졌습니다.`,
    ],
    [
      /^The spellbook warps strangely, then turns (.+)\.$/i,
      (m, tr) =>
        `마법서가 기묘하게 뒤틀리더니 ${tr.withJosa(translateFlexibleEntityKo(m[1], tr), "으로/로")} 변했습니다.`,
    ],
    [
      /^(.+?)\s+from your (.+)\.$/i,
      (m, tr) => {
        const subj = m[1].trim().replace(/\s+slips?$/i, "").trim();
        return `${tr.withJosa(translateFlexibleEntityKo(subj, tr), "이/가")} ${translateBodyPartKo(m[2])}에서 미끄러져 떨어졌습니다.`;
      },
    ],

    // Broad specific-anchor fallbacks (ordered last so specific patterns always win)
    [
      /^(.+?)\s+into the (.+)\.$/i,
      (m, tr) =>
        `${translateDbridgeSubjectKo(m[1], /\s+(?:falls?|plunges?|drops?|tumbles?|slides?)$/i, tr)}${translateFlexibleEntityKo(m[2], tr)} 속으로 떨어졌습니다.`,
    ],
    [
      /^(.+?)\s+apart\.$/i,
      (m, tr) => {
        const subj = m[1].trim().replace(/\s+(?:breaks?|shatters?|splits?|falls?|tears?)$/i, "").trim();
        return `${tr.withJosa(translateFlexibleEntityKo(subj, tr), "이/가")} 산산조각 났습니다.`;
      },
    ],
    [
      /^(.+?)\s+is\s+(burned completely|destroyed|killed|regurgitated|released|expelled|cursed|blessed|uncursed|paralyzed|stunned|confused|blind|asleep|sleeping|invisible|fleeing|tame|peaceful|petrified|poisoned|burned|frozen|shocked|dead)([!.])$/i,
      (m, tr) => {
        const st = STATE_ADJ_KO[m[2].toLowerCase()] || m[2];
        return `${tr.withJosa(tr.mon(m[1]), "이/가")} ${st}${m[3] === "!" ? "!" : "."}`;
      },
    ],
  ],

  promptExact: {
    // end.c
    "enter debugger?": "디버거를 실행하시겠습니까?",
    "create snapshot?": "스냅샷을 생성하시겠습니까?",
    "dump core?": "코어 덤프를 생성하시겠습니까?",
    "save bones?": "유골 데이터를 저장하시겠습니까?",

    // fountain.c
    "dry up fountain?": "분수를 말리시겠습니까?",

    // music.c (engine strips trailing "[5 notes, A-G]")
    "what tune are you playing?": "어떤 선율을 연주하시겠습니까? (A~G 5음 입력)",

    // o_init.c
    "dump information about all artifacts?": "모든 유물 정보를 출력하시겠습니까?",

    // objnam.c
    "override glob weight limit?": "점액 덩어리 무게 제한을 무시하시겠습니까?",

    // pline.c
    "report now?": "지금 보고하시겠습니까?",

    // polyself.c (engine strips trailing "[type the name]")
    "become what kind of monster?": "어떤 몬스터로 변신하시겠습니까? (이름 입력)",

    // pray.c
    "gift an artifact?": "유물을 하사받으시겠습니까?",

    // quest.c
    "adjust?": "성향 수치를 조정하시겠습니까?",

    // read.c
    'reading mail will violate "illiterate" conduct. read anyway?':
      "편지를 읽으면 문맹 수행이 깨집니다. 그래도 읽으시겠습니까?",

    // sit.c (engine strips trailing "[0=random]")
    "throne sit effect (1..13)": "왕좌 착석 효과를 선택하세요 (1~13, 0은 무작위):",
    "analyze throne?": "왕좌를 분석하시겠습니까?",

    // steed.c
    "force the mount to succeed?": "탑승을 강제로 성공시키시겠습니까?",

    // teleport.c
    "override?": "제한을 무시하고 강행하시겠습니까?",

    // weapon.c
    "advance skills without practice?": "수련 없이 숙련도를 올리시겠습니까?",

    // were.c
    "remain in beast form?": "야수 형태를 유지하시겠습니까?",

    // wizcmds.c
    "load which lua file?": "어떤 Lua 파일을 불러오시겠습니까?",
    "load which des lua file?": "어떤 맵 정의 Lua 파일을 불러오시겠습니까?",
    "to what experience level do you want to be set?":
      "경험치 레벨을 몇으로 설정하시겠습니까?",
    "do you want to call panic() and end your game?":
      "강제 오류 종료를 호출해 게임을 끝내시겠습니까?",
    "do you want to start fuzz testing?": "무작위 입력 테스트를 시작하시겠습니까?",
    "do you want to call panic() after impossible()?":
      "치명적 오류 발생 후 즉시 게임을 종료하시겠습니까?",
    "list which?": "어느 목록을 보시겠습니까?",
    "how many random monsters to migrate to next level?":
      "다음 층으로 이동시킬 무작위 몬스터 수를 입력하세요 (기본 0):",
    "to what level do you want to teleport?": "몇 층으로 순간이동할까요?",
    "in what direction do you want to chop?": "어느 방향으로 베어 낼까요?",
    "loot in what direction?": "어느 방향을 뒤질까요?",
    "do what?": "무엇을 할까요?",
    "what do you want to grease?": "무엇에 기름을 바를까요?",
    "for what do you wish (enter 'help' for assistance)?": "무엇을 소원으로 빌까요?",
    "extended command list search phrase?": "확장 명령 검색어를 입력하세요:",
    "which intrinsics?": "어떤 고유 능력을 선택할까요?",
    "what new autopickup exception pattern?": "새 자동 줍기 예외 패턴을 입력하세요:",
    "what new menucolor pattern?": "새 메뉴 색상 패턴을 입력하세요:",
    "choose status conditions to toggle": "전환할 상태 이상을 선택하세요",
    "select 'autounlock' actions:": "'자동 잠금 해제' 동작을 선택하세요:",
  },

  promptPatterns: [
    [
      /^Reordering spells;\s*swap '([^']+)' with$/i,
      (m, tr) => {
        const particle = tr.withJosa(m[1], "과/와").slice(m[1].length);
        return `주문 순서 변경: '${m[1]}'${particle} 바꿀 슬롯을 선택하세요`;
      },
    ],
    [
      /^Reading (.+?) will violate "(.+?)" conduct\.\s*Read anyway\?$/i,
      "{1:item:을/를} 읽으면 수행 규칙이 깨집니다. 그래도 읽으시겠습니까?",
    ],
    [
      /^Throne sit effect \((\d+)\.\.(\d+)\)$/i,
      "왕좌 착석 효과를 선택하세요 ({1}~{2}, 0은 무작위):",
    ],
  ],
};
