/**
 * Reusable declarative template matcher for Korean NetHack engine translations.
 *
 * Allows topic message packs under `locales/ko/messages/` to declare concise
 * exact-match maps and regex->template pairs with automatic entity translation
 * and Korean postposition (josa) resolution:
 *
 *   "{1:mon:이/가} {2:item:을/를} 떨어뜨렸습니다."
 *   "{1:body:을/를} 다쳤습니다!"
 *   "{1:num}개의 금화를 발견했습니다."
 *
 * Supported slot kinds:
 *   raw | num | mon | item | terr | ent | spell | body | dir | deity | color
 * Supported josa suffixes:
 *   이/가 | 은/는 | 을/를 | 으로/로 | 과/와 | 아/야
 */

export interface KoSlotTranslators {
  withJosa: (noun: string, pair: "이/가" | "은/는" | "을/를" | "으로/로" | "과/와" | "아/야") => string;
  mon: (raw: string) => string;
  item: (raw: string) => string;
  terr: (raw: string) => string;
  spell: (raw: string) => string;
  deity: (raw: string) => string;
}

export type KoPatternRule = readonly [RegExp, string | ((m: RegExpMatchArray, tr: KoSlotTranslators) => string)];

export interface KoMessagePack {
  readonly exact?: Readonly<Record<string, string>>;
  readonly patterns?: readonly KoPatternRule[];
  readonly promptExact?: Readonly<Record<string, string>>;
  readonly promptPatterns?: readonly KoPatternRule[];
}

const BODY_PART_KO: Readonly<Record<string, string>> = {
  hand: "손",
  hands: "양손",
  "left hand": "왼손",
  "right hand": "오른손",
  finger: "손가락",
  fingers: "손가락",
  fingertip: "손가락 끝",
  fingertips: "손가락 끝",
  arm: "팔",
  arms: "양팔",
  leg: "다리",
  legs: "양다리",
  foot: "발",
  feet: "양발",
  toe: "발가락",
  toes: "발가락",
  head: "머리",
  face: "얼굴",
  eye: "눈",
  eyes: "양눈",
  nose: "코",
  mouth: "입",
  ear: "귀",
  ears: "양귀",
  neck: "목",
  throat: "목구멍",
  shoulder: "어깨",
  shoulders: "양어깨",
  chest: "가슴",
  back: "등",
  stomach: "배",
  belly: "배",
  skin: "피부",
  hair: "머리카락",
  forehead: "이마",
  jaw: "턱",
  claw: "발톱",
  claws: "발톱",
  paw: "앞발",
  paws: "앞발",
  "front paws": "앞발",
  "forepaws": "앞발",
  "rear paws": "뒷발",
  "hind paws": "뒷발",
  "rear limb": "뒷다리",
  "front limb": "앞다리",
  "gloved hand": "장갑 낀 손",
  "gloved hands": "장갑 낀 양손",
  "bare hand": "맨손",
  "bare hands": "맨손",
  lung: "폐",
  lungs: "폐",
  tongue: "혀",
  talon: "발톱",
  talons: "발톱",
  hoof: "발굽",
  hooves: "발굽",
  tentacle: "촉수",
  tentacles: "촉수",
  pseudopod: "위족",
  pseudopods: "위족",
  wing: "날개",
  wings: "양날개",
  tail: "꼬리",
  beak: "부리",
  fang: "송곳니",
  fangs: "송곳니",
  body: "몸",
};

const DIR_KO: Readonly<Record<string, string>> = {
  north: "북쪽",
  south: "남쪽",
  east: "동쪽",
  west: "서쪽",
  northeast: "북동쪽",
  northwest: "북서쪽",
  southeast: "남동쪽",
  southwest: "남서쪽",
  up: "위쪽",
  down: "아래쪽",
  left: "왼쪽",
  right: "오른쪽",
  upward: "위쪽",
  downward: "아래쪽",
  upwards: "위쪽",
  downwards: "아래쪽",
  forward: "앞쪽",
  backward: "뒤쪽",
  northward: "북쪽",
  southward: "남쪽",
  eastward: "동쪽",
  westward: "서쪽",
};

const COLOR_KO: Readonly<Record<string, string>> = {
  red: "붉은",
  orange: "주황빛",
  yellow: "노란",
  green: "초록빛",
  blue: "푸른",
  indigo: "남빛",
  violet: "보라빛",
  purple: "보라빛",
  white: "하얀",
  black: "검은",
  gray: "회색",
  grey: "회색",
  silver: "은빛",
  gold: "금빛",
  golden: "황금빛",
  cyan: "청록빛",
  magenta: "자홍빛",
  pink: "분홍빛",
  brown: "갈색",
  amber: "호박빛",
  emerald: "에메랄드빛",
  crimson: "진홍빛",
  azure: "하늘빛",
  bright: "눈부신",
  dark: "어두운",
  pale: "창백한",
  glowing: "빛나는",
  flickering: "일렁이는",
  octarine: "옥타린빛",
};

export function translateBodyPartKo(raw: string): string {
  const clean = raw.trim().replace(/^(?:your|his|her|its|the|a|an)\s+/i, "").toLowerCase();
  return BODY_PART_KO[clean] || raw.trim();
}

export function translateDirKo(raw: string): string {
  const clean = raw.trim().toLowerCase();
  return DIR_KO[clean] || raw.trim();
}

export function translateColorKo(raw: string): string {
  const clean = raw.trim().toLowerCase();
  return COLOR_KO[clean] || raw.trim();
}

function resolveSlot(rawVal: string, kind: string, tr: KoSlotTranslators): string {
  const val = (rawVal || "").trim();
  switch (kind) {
    case "mon":
      return tr.mon(val);
    case "item":
      return tr.item(val);
    case "terr":
      return tr.terr(val);
    case "ent": {
      const m = tr.mon(val);
      if (/[\uAC00-\uD7A3]/.test(m)) return m;
      const it = tr.item(val);
      if (/[\uAC00-\uD7A3]/.test(it)) return it;
      return tr.terr(val);
    }
    case "spell":
      return tr.spell(val);
    case "body":
      return translateBodyPartKo(val);
    case "dir":
      return translateDirKo(val);
    case "deity":
      return tr.deity(val);
    case "color":
      return translateColorKo(val);
    case "num":
    case "raw":
    default:
      return val;
  }
}

export function interpolateKoTemplate(
  template: string,
  match: RegExpMatchArray,
  tr: KoSlotTranslators
): string {
  return template.replace(/\{(\d+)(?::([a-z]+))?(?::(이\/가|은\/는|을\/를|으로\/로|과\/와|아\/야))?\}/g, (
    _full,
    idxStr: string,
    kind: string | undefined,
    josa: "이/가" | "은/는" | "을/를" | "으로/로" | "과/와" | "아/야" | undefined
  ) => {
    const rawVal = match[Number(idxStr)] ?? "";
    const resolved = resolveSlot(rawVal, kind || "raw", tr);
    return josa ? tr.withJosa(resolved, josa) : resolved;
  });
}

export function runKoPatternRules(
  input: string,
  rules: readonly KoPatternRule[],
  tr: KoSlotTranslators
): string | null {
  for (const [re, handler] of rules) {
    const m = input.match(re);
    if (!m) continue;
    return typeof handler === "function" ? handler(m, tr) : interpolateKoTemplate(handler, m, tr);
  }
  return null;
}

export function mergeKoExactMaps(
  packs: readonly KoMessagePack[],
  field: "exact" | "promptExact"
): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const pack of packs) {
    const src = pack[field];
    if (!src) continue;
    for (const [k, v] of Object.entries(src)) {
      const norm = k.toLowerCase().replace(/\s+/g, " ").trim();
      if (!(norm in merged)) {
        merged[norm] = v;
      }
    }
  }
  return merged;
}

export function collectKoPatternRules(
  packs: readonly KoMessagePack[],
  field: "patterns" | "promptPatterns"
): KoPatternRule[] {
  const out: KoPatternRule[] = [];
  for (const pack of packs) {
    const rules = pack[field];
    if (rules) out.push(...rules);
  }
  return out;
}
