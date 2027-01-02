import {
  HAWAIIAN_MOTIF_KO,
  TINTXT_KO,
  collectKoPatternRules,
  compileKoPatternIndex,
  mergeKoExactMaps,
  runKoPatternIndex,
  translateBodyPartKo,
  type KoSlotTranslators,
} from "./templateMatcher";
import { KO_MESSAGE_PACKS } from "./messages/index";
import { DEITY_KO, MONSTER_KO, RANK_KO } from "./data/monsters";
import { APPEARANCE_ADJ_KO, GENERIC_NOUN_KO, ITEM_BASE_KO } from "./data/items";
import { TERRAIN_KO } from "./data/terrain";
import { EXACT_MSG_KO, EXACT_PROMPT_KO } from "./data/exactMessages";
export { ITEM_BASE_KO, MONSTER_KO, TERRAIN_KO };

const PACK_EXACT_KO = mergeKoExactMaps(KO_MESSAGE_PACKS, "exact");
const PACK_PATTERNS_INDEX_KO = compileKoPatternIndex(
  collectKoPatternRules(KO_MESSAGE_PACKS, "patterns")
);
const PACK_PROMPT_EXACT_KO = mergeKoExactMaps(KO_MESSAGE_PACKS, "promptExact");
const PACK_PROMPT_PATTERNS_INDEX_KO = compileKoPatternIndex(
  collectKoPatternRules(KO_MESSAGE_PACKS, "promptPatterns")
);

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
    const isRieul =
      (ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 === 8) || /[178lr]$/i.test(cleaned);
    return `${word}${has && !isRieul ? "으로" : "로"}`;
  }
  const [withB, withoutB] = pair.split("/");
  return `${word}${has ? withB : withoutB}`;
}






function lookupWithPlural(dict: Record<string, string>, low: string): string | undefined {
  if (dict[low]) return dict[low];
  const tryStem = (stem: string): string | undefined => {
    if (dict[stem]) return dict[stem];
    if (stem.endsWith("s") && !stem.endsWith("ss")) {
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
  // Handle context bubble titles like "Little Dog (Pet)", "Gargoyle · Statue",
  // vanquished multi-kills like "Wizard of Yendor (5 Times)", and genocided/extinct tags like "erinyes (extinct)"
  const petM = trimmed.match(/^(.+?)\s*\(Pet\)$/i);
  if (petM) return `${translateMonsterNameKo(petM[1])} (동료)`;
  const timesM = trimmed.match(/^(.+?)\s*\((\d+)\s+times?|twice|thrice\)$/i);
  if (timesM) {
    const countPart = trimmed.match(/\(([^)]+)\)$/)?.[1]?.toLowerCase() || "";
    const nStr = countPart === "twice" ? "2" : countPart === "thrice" ? "3" : timesM[2] || "2";
    return `${translateMonsterNameKo(timesM[1])} (${nStr}회)`;
  }
  const extinctM = trimmed.match(/^(.+?)\s*\((extinct|genocided)\)$/i);
  if (extinctM) {
    const tagKo = extinctM[2].toLowerCase() === "extinct" ? "절멸" : "멸종";
    return `${translateMonsterNameKo(extinctM[1])} (${tagKo})`;
  }
  const statueDotM = trimmed.match(/^(.+?)\s*·\s*Statue$/i);
  if (statueDotM) return `${translateMonsterNameKo(statueDotM[1])} 석상`;
  let core = trimmed.replace(/^(?:(?:the|a|an|your|peaceful|tame|hostile)\s+)+/i, "").trim();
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
    if (low === "lit") return "불 켜짐";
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
          .replace(/\s*(두루마리|물약|마법봉|지팡이|반지|아뮬렛|마법서)$/, "")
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
    const baseBeforeCalled = s.slice(0, calledM.index).trim().toLowerCase();
    const labelLow = label.toLowerCase();
    const classPrefix = /\bpotions?\b/.test(baseBeforeCalled)
      ? "potion of "
      : /\bscrolls?\b/.test(baseBeforeCalled)
        ? "scroll of "
        : /\bwands?\b/.test(baseBeforeCalled)
          ? "wand of "
          : /\brings?\b/.test(baseBeforeCalled)
            ? "ring of "
            : /\bamulets?\b/.test(baseBeforeCalled)
              ? "amulet of "
              : /\bspellbooks?\b/.test(baseBeforeCalled)
                ? "spellbook of "
                : "";
    const rawKnownCalled =
      (classPrefix && ITEM_BASE_KO[`${classPrefix}${labelLow}`]) ||
      ITEM_BASE_KO[labelLow] ||
      (!classPrefix
        ? ITEM_BASE_KO[`potion of ${labelLow}`] ||
          ITEM_BASE_KO[`scroll of ${labelLow}`] ||
          ITEM_BASE_KO[`wand of ${labelLow}`] ||
          ITEM_BASE_KO[`ring of ${labelLow}`]
        : undefined);
    const knownCalled =
      classPrefix && rawKnownCalled
        ? rawKnownCalled.replace(/\s*(?:의\s*)?(?:물약|두루마리|마법봉|지팡이|반지|아뮬렛|마법서)$/, "") || rawKnownCalled
        : rawKnownCalled;
    calledSuffix = ` [${tag}: ${knownCalled || label}]${extraTail}`;
    s = s.slice(0, calledM.index).trim();
  }

  // Extract NetHack 5.0.1 endgame/readable item suffixes:
  // "Hawaiian shirt with a palm tree motif", "T-shirt with text \"...\"", "candy bar labeled \"...\""
  const motifM = s.match(/\s+with\s+(?:an?\s+)?(.+?)\s+motif$/i);
  if (motifM) {
    const rawMotif = motifM[1].trim().toLowerCase();
    const motifKo = HAWAIIAN_MOTIF_KO[rawMotif] || translateMonsterNameKo(rawMotif);
    suffixes.unshift(`${motifKo} 무늬`);
    s = s.slice(0, motifM.index).trim();
  }
  const withTextM = s.match(/\s+with\s+text\s+"([^"]+)"$/i);
  if (withTextM) {
    suffixes.unshift(`"${withTextM[1]}" 문구`);
    s = s.slice(0, withTextM.index).trim();
  }
  const labeledQuoteM = s.match(/\s+labeled\s+"([^"]+)"$/i);
  if (labeledQuoteM) {
    suffixes.unshift(`"${labeledQuoteM[1]}" 라벨`);
    s = s.slice(0, labeledQuoteM.index).trim();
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
      [/^homemade\s+/i, "수제"],
      [/^thoroughly tattered\s+/i, "완전히 해진"],
      [/^very tattered\s+/i, "심하게 해진"],
      [/^tattered\s+/i, "해진"],
      [/^thoroughly frayed\s+/i, "완전히 닳은"],
      [/^very frayed\s+/i, "심하게 닳은"],
      [/^frayed\s+/i, "닳은"],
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
  } else if (/^figurines?\s+of\s+(?:a|an|the)\s+(.+)$/i.test(low)) {
    const m = low.match(/^figurines?\s+of\s+(?:a|an|the)\s+(.+)$/i)!;
    coreKo = `${translateMonsterNameKo(m[1])} 조각상`;
  } else if (/^(.+?)\s+eggs?$/i.test(low)) {
    const m = low.match(/^(.+?)\s+eggs?$/i)!;
    coreKo = `${translateMonsterNameKo(m[1])} 알`;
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
  } else if (/^tins?\s+of\s+spinach$/i.test(low)) {
    coreKo = "시금치 통조림";
  } else if (/^tins?\s+of\s+(.+)$/i.test(low)) {
    const m = low.match(/^tins?\s+of\s+(.+)$/i)!;
    let bodyTin = m[1].replace(/\s+meat$/i, "").trim();
    const prepM = bodyTin.match(
      /^(rotten|homemade|soup made from|french fried|pickled|boiled|smoked|dried|deep fried|szechuan|broiled|stir fried|sauteed|candied|pureed)\s+(.+)$/i,
    );
    if (prepM) {
      const prepKey = prepM[1].toLowerCase();
      const monKo = translateMonsterNameKo(prepM[2].trim());
      coreKo = prepKey === "soup made from" ? `${monKo} 수프 통조림` : `${TINTXT_KO[prepKey]} ${monKo} 통조림`;
    } else {
      coreKo = `${translateMonsterNameKo(bodyTin)} 통조림`;
    }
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

  const exact = EXACT_PROMPT_KO;

  const low = clean.toLowerCase();
  if (exact[low]) return exact[low];
  if (PACK_PROMPT_EXACT_KO[low]) return PACK_PROMPT_EXACT_KO[low];

  let m: RegExpMatchArray | null;
  if (/^voluntary challenges:?$/i.test(clean)) {
    return "자발적 수행 기록";
  }
  if ((m = clean.match(/^(.+?)'s attributes:?$/i))) {
    return `${translateHeroTitleKo(m[1])}의 능력치 및 특성`;
  }
  if ((m = clean.match(/^(?:Farvel|Goodbye|Sayonara|Aloha|Fare thee well|So long)\s+(.+?)\s+the\s+(.+?)\.{0,3}$/i))) {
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
      demigod: "반신",
      demigoddess: "반신",
    };
    const roleKo = roleMap[m[2].trim().toLowerCase()] || RANK_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `안녕히 가십시오, ${m[1].trim()} · ${roleKo}...`;
  }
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
    const itemKo = translateItemNameKo(m[1]);
    const targetKo = /[\uAC00-\uD7A3]/.test(itemKo) ? itemKo : translateTerrainNameKo(m[1]);
    return `${targetKo}에 함정이 있는지 확인하시겠습니까?`;
  }
  if ((m = clean.match(/^There is (.+?) here\.\s+Check it for traps\?$/i))) {
    return `이곳에 ${withJosa(translateItemNameKo(m[1]), "이/가")} 있습니다. 함정이 있는지 확인하시겠습니까?`;
  }
  if ((m = clean.match(/^Disarm this (.+?)\?$/i))) {
    const itemKo = translateItemNameKo(m[1]);
    const targetKo = /[\uAC00-\uD7A3]/.test(itemKo) ? itemKo : translateTerrainNameKo(m[1]);
    return `이 ${withJosa(targetKo, "을/를")} 해제하시겠습니까?`;
  }
  if (/^What do you want to untrap with\?$/i.test(clean)) {
    return "무엇으로 함정을 해제하시겠습니까?";
  }
  if ((m = clean.match(/^There (?:is|are) (.+?) here;\s*eat (?:it|one)\?$/i))) {
    const noun = translateItemNameKo(m[1]);
    const eatQ = /eat one\?$/i.test(clean) ? "하나 드시겠습니까?" : "드시겠습니까?";
    return `바닥에 ${withJosa(noun, "이/가")} 있습니다. ${eatQ}`;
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
    const destItem = translateItemNameKo(m[2]);
    const destKo = /[\uAC00-\uD7A3]/.test(destItem) ? destItem : translateTerrainNameKo(m[2]);
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} ${destKo}에 담그시겠습니까?`;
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
    return "캐릭터 구성을 자동으로 선택하시겠습니까?";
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
    const verbMap: Record<string, string> = {
      wear: "입으시겠습니까",
      wield: "장착하시겠습니까",
      remove: "해제하시겠습니까",
      "take off": "벗으시겠습니까",
      "put on": "착용하시겠습니까",
      drop: "버리시겠습니까",
      eat: "드시겠습니까",
      drink: "마시시겠습니까",
      read: "읽으시겠습니까",
      zap: "발사하시겠습니까",
      apply: "사용하시겠습니까",
      use: "사용하시겠습니까",
      cast: "시전하시겠습니까",
      throw: "던지시겠습니까",
      ready: "준비하시겠습니까",
      charge: "충전하시겠습니까",
      identify: "감정하시겠습니까",
    };
    const actKo = verbMap[m[2].trim().toLowerCase()] || "선택하시겠습니까";
    return `어떤 ${withJosa(translateItemNameKo(m[1]), "을/를")} ${actKo}?`;
  }

  const packPromptPat = runKoPatternIndex(clean, PACK_PROMPT_PATTERNS_INDEX_KO, getKoSlotTranslators());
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

  const exact = EXACT_MSG_KO;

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
      repulsive: "매력이 크게 떨어져 몹시 흉해진 기분이 듭니다!",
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
    const monKo = /[\uAC00-\uD7A3]/.test(terrKo) ? terrKo : translateMonsterNameKo(rawDesc);
    const finalKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(rawDesc);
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
    return `${vKo}에는 적합하지 않은 물건입니다.`;
  }

  // Spellbook study & learning
  if ((m = s.match(/^You know "([^"]+)" quite well already\.$/i))) {
    return `"${translateSpellNameKo(m[1])}" 주문은 이미 충분히 잘 알고 있습니다.`;
  }
  if ((m = s.match(/^You learn the "([^"]+)" spell\.$/i))) {
    return `"${translateSpellNameKo(m[1])}" 주문을 익혔습니다!`;
  }
  if ((m = s.match(/^You flip through the pages of (?:the |a |an )?(.+?)\.$/i))) {
    return `${translateItemNameKo(m[1])}의 페이지를 넘겨 봅니다.`;
  }
  if ((m = s.match(/^You aren't wielding (?:a|an) (.+?),\s+so you throw your (.+?) by hand\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 들고 있지 않아 ${withJosa(translateItemNameKo(m[2]), "을/를")} 손으로 던졌습니다.`;
  }
  if ((m = s.match(/^You stop eating (?:the |a |an )?(.+?)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 먹다 멈췄습니다.`;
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
        ? "당신에게 명중했습니다!"
        : m[2].toLowerCase() === "bounces"
          ? "벽에 반사되어 튕겨 나갑니다!"
          : "바로 옆을 아슬아슬하게 스쳐 지나갔습니다!";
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
  if ((m = s.match(/^(You are|(?:The |A |An )?.+? is) caught in (?:the |a |an )?(.+?)!$/i)) && !/bear trap/i.test(m[2])) {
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
    const killerMon = translateMonsterNameKo(m[2]);
    if (/[\uAC00-\uD7A3]/.test(killerMon) && !/\bcorpse$/i.test(m[2])) {
      return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${killerMon}에게 쓰러졌습니다!`;
    }
    const killerItem = translateItemNameKo(m[2]);
    const killerKo = /[\uAC00-\uD7A3]/.test(killerItem) ? killerItem : translateTerrainNameKo(m[2]);
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${killerKo}에 맞아 쓰러졌습니다!`;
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
    const monKo = translateMonsterNameKo(m[1]);
    const itemKo = /[\uAC00-\uD7A3]/.test(monKo) ? monKo : translateItemNameKo(m[1]);
    const subjKo = /[\uAC00-\uD7A3]/.test(itemKo) ? itemKo : translateTerrainNameKo(m[1]);
    return `${withJosa(subjKo, "이/가")} 파괴되었습니다!`;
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
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+throws (.+?)!$/i)) && !/^back .+ head\b/i.test(m[2])) {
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
    const very = m[2] ? "완전히 " : "";
    const moment = /for a moment/i.test(s) ? "잠시 " : "";
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${moment}${very}방향 감각을 잃은 듯합니다.`;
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
    return "곰 덫이 아무 피해 없이 헛물었습니다.";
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
    return `곰 덫이 ${withJosa(part, "을/를")} 꽉 물었습니다!`;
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
    return `${withJosa(translateItemNameKo(m[1]), "으로/로")} 물방울을 불었습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+shifts location\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 위치를 옮겼습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+appears\.$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 나타났습니다.`;
  }
  if ((m = s.match(/^(?:Your |The |A |An )?(.+?)\s+disappears\.$/i)) && !/^You write /i.test(s)) {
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
    return "마법서가 폭발했지만 다치지 않았습니다!";
  }
  if (/^As you read the book, it explodes(?:\s+in a shower of sparks)? in your .+?!/i.test(s)) {
    return "마법서를 읽는 순간 눈앞에서 폭발했습니다!";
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
      const tgt = /^you$/i.test(m[3].trim()) ? "당신" : translateMonsterNameKo(m[3]);
      return `${withJosa(subj, "이/가")} ${tgt}에게 ${withJosa(wep, "을/를")} 휘둘렀습니다.`;
    }
    return `${withJosa(subj, "이/가")} ${withJosa(wep, "을/를")} 휘둘렀습니다.`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+yelps!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 외마디 비명을 지릅니다!`;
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
  if ((m = s.match(/^You hit (?:the |a |an )?(.+?)([!.])$/i)) && !/(?:\bwith\b|\byourself\b)/i.test(m[1])) {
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
    const vKo = m[1].toLowerCase() === "dig" ? "팔" : "벨";
    return `허공은 ${vKo} 수 없습니다.`;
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
  if ((m = s.match(/^You strike (?:the |a |an )?(.+?)!$/i)) && !/\bfrom behind$/i.test(m[1])) {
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
  if ((m = s.match(/^You are hit by (.+?)[!.]$/i)) && !/^molten\b/i.test(m[1])) {
    return `${translateItemNameKo(m[1])}에 맞았습니다!`;
  }

  // Combat: monster-vs-monster (pets & conflict) — must run before monster-vs-you catch-all!
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(kills|destroys)\s+(?:the |a |an |your )?(.+?)([!.])$/i)) && !/^(?:you|again|you again)$/i.test(m[3])) {
    const subj = /^your\s/i.test(s) ? `동료 ${translateMonsterNameKo(m[1])}` : translateMonsterNameKo(m[1]);
    const verb = m[2].toLowerCase() === "destroys" ? "파괴했습니다" : "처치했습니다";
    return `${withJosa(subj, "이/가")} ${withJosa(translateMonsterNameKo(m[3]), "을/를")} ${verb}${m[4]}`;
  }
  if ((m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(just misses|barely misses|misses|miss)\s+(?:the |a |an |your )?(.+?)[!.]$/i)) && !/^(?:you|again|you again)$/i.test(m[3]) && !/^Somehow,/i.test(s) && !/^The (?:fireball|cone of cold|finger of death|blast of )\b/i.test(s)) {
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
  if (
    (m = s.match(/^(?:The |A |An |Your )?(.+?)\s+(hits|bites|claws|stings|kicks|butts|touches|burns|freezes)\s+(?:the |a |an |your )?(.+?)([!.])$/i)) &&
    !/^(?:you|again|you again)$/i.test(m[3]) &&
    !/(?:^This burns\b|^The (?:fireball|cone of cold|finger of death|blast of )\b|claws itself out|returns and hits|bounces off|falls back on top|aimed at you|harmlessly\b|\band (?:shatters|explodes|burns|vanishes)\b)/i.test(s)
  ) {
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
    return `${translateMonsterNameKo(m[1])}의 촉수가 뇌를 빨아들였습니다${m[2]}`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+tries to touch you and misses[!.]$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 건드리려다 빗나갔습니다!`;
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
    return `육신이 ${withJosa(translateMonsterNameKo(m[1]), "으로/로")} 되살아납니다...`;
  }
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+summons insects!$/i))) {
    return `${withJosa(translateMonsterNameKo(m[1]), "이/가")} 벌레 떼를 소환했습니다!`;
  }
  if ((m = s.match(/^You (bite|claw|kick|butt|sting|hug|engulf|crush) (?:the |a |an )?(.+?)([!.])$/i)) && !/\bwith your bare\b/i.test(m[2])) {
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
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+(hits|bites|claws|stings|kicks|butts|touches|explodes)(?:\s+you)?(\s+again)?([!.])$/i)) && !/\bzaps .+? suddenly explodes!/i.test(s)) {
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
  if ((m = s.match(/^(?:The |A |An )?(.+?)\s+misses(?:\s+you)?([!.])$/i)) && !/\bdisplaced image\b/i.test(m[1])) {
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
  if ((m = s.match(/^(Your |The |A |An )?(.+?)\s+picks up (.+)\.$/i)) && !/^(?:the gold|some gold)/i.test(m[3])) {
    const prefix = m[1] && /^your/i.test(m[1]) ? "동료 " : "";
    return `${prefix}${withJosa(translateMonsterNameKo(m[2]), "이/가")} ${withJosa(translateItemNameKo(m[3]), "을/를")} 주웠습니다.`;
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

  if (/^Genocided or extinct species:?$/i.test(s)) return "멸종 및 절멸한 몬스터 종";
  if (/^Genocided species:?$/i.test(s)) return "멸종시킨 몬스터 종";
  if (/^Extinct species:?$/i.test(s)) return "절멸한 몬스터 종";
  if ((m = s.match(/^(\d+)\s+species\s+genocided\.\s*(\d+)\s+species\s+extinct\.?$/i))) {
    return `${m[1]}종 멸종 · ${m[2]}종 절멸.`;
  }
  if ((m = s.match(/^(\d+)\s+species\s+genocided\.?$/i))) return `${m[1]}종 멸종.`;
  if ((m = s.match(/^(\d+)\s+species\s+extinct\.?$/i))) return `${m[1]}종 절멸.`;

  // Ascension reward summary paragraph (end.c) & Top-10 scoreboard rows (topten.c)
  if (
    (m = s.match(
      /^You went to your reward with (\d+) points,([\s\S]*?)and (\d+) pieces? of gold, after (\d+) moves\.\s*You were level (\d+) with a maximum of (\d+) hit points when you ascended\.?$/i,
    ))
  ) {
    const pts = Number(m[1]).toLocaleString("ko-KR");
    const gold = Number(m[3]).toLocaleString("ko-KR");
    const moves = Number(m[4]).toLocaleString("ko-KR");
    const artChunk = m[2] || "";
    const arts: string[] = [];
    const artRe = /([^,()]+?)\s*\(worth (\d+) zorkmids and (\d+) points\)/gi;
    let am: RegExpExecArray | null;
    while ((am = artRe.exec(artChunk)) !== null) {
      const nm = translateItemNameKo(am[1].trim());
      const z = Number(am[2]).toLocaleString("ko-KR");
      const p = Number(am[3]).toLocaleString("ko-KR");
      arts.push(`${nm} (금화 ${z}닢 · ${p}점)`);
    }
    const artTail = arts.length > 0 ? ` 보유 유물: ${arts.join(", ")}.` : "";
    const hpCopula = withJosa(m[6], "이/가").endsWith("가") ? `${m[6]}였습니다` : `${m[6]}이었습니다`;
    return `${pts}점과 금화 ${gold}닢을 얻어 ${moves}턴 만에 영원한 보상을 받았습니다. 승천 당시 레벨 ${m[5]}, 최대 체력 ${hpCopula}.${artTail}`;
  }
  if (/^No\s+Points\s+Name\s+Hp\s+\[max\]$/i.test(s)) {
    return "순위  점수  이름  체력 [최대]";
  }
  const topTenKo = translateTopTenLineKo(s);
  if (topTenKo) return topTenKo;

  // Inventory pickup / drop / wield / wear
  if ((m = s.match(/^([a-zA-Z])\s+-\s+(.+)\.$/))) {
    return `${m[1]} - ${translateItemNameKo(m[2])}`;
  }
  if ((m = s.match(/^You drop (.+)\.$/i)) && !/\bdown the (?:drain|stairs)\b/i.test(m[1])) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 버렸습니다.`;
  }
  if ((m = s.match(/^You are now wearing (?:a |an |your )?(wet )?towel around your head\.$/i))) {
    return m[1] ? "머리에 젖은 수건을 둘러썼습니다." : "머리에 수건을 둘러썼습니다.";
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
    return "모든 힘이 사라지려 합니다...";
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
    return `으악! ${withJosa(translateItemNameKo(m[1]), "이/가")} 상해 있었습니다!`;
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
    return `"어서 오세요, ${m[1]}님! ${m[2]}에 오신 것을 환영합니다!"`;
  }
  if ((m = s.match(/^You find (\d+) gold pieces?\.$/i))) {
    return `금화 ${m[1]}개를 발견했습니다.`;
  }
  if ((m = s.match(/^You owe (\d+) zorkmids?\.$/i))) {
    return `현재 미결제 금액은 ${m[1]} 조크미드입니다.`;
  }

  // Discovery / secret doors / traps / spells / two-weapon
  if ((m = s.match(/^You find a (hidden door|secret door)[!.]?$/i))) {
    return "숨겨진 비밀 문을 발견했습니다!";
  }
  if ((m = s.match(/^You find a (secret corridor|hidden passage)[!.]?$/i))) {
    return "비밀 복도를 발견했습니다!";
  }
  if ((m = s.match(/^You find a (.+ trap|pit|spiked pit|hole|bear trap|land mine|web|squeaky board|level teleporter|anti-magic field|magic portal)[!.]?$/i))) {
    return `${withJosa(translateTerrainNameKo(m[1]), "을/를")} 발견했습니다!`;
  }
  if ((m = s.match(/^You learn "([^"]+)"\.$/i))) {
    return `"${translateSpellNameKo(m[1])}" 주문을 배웠습니다.`;
  }
  if ((m = s.match(/^You add (?:the )?"([^"]+)"(?: spell)? to your repertoire, as '([^']+)'\.$/i))) {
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
    return `${withJosa(koList, "을/를")} 발견했습니다!`;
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
  if ((m = s.match(/^There is an? (lawful|neutral|chaotic) altar to (.+?) here\.$/i))) {
    const alignKo = m[1].toLowerCase() === "lawful" ? "질서의" : m[1].toLowerCase() === "neutral" ? "중립의" : "혼돈의";
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `이곳에 ${deity}의 ${alignKo} 제단이 있습니다.`;
  }
  if ((m = s.match(/^You offer (.+) to ([^.]+?)(\.{1,3})$/i))) {
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `${deity}에게 ${withJosa(translateItemNameKo(m[1]), "을/를")} 제물로 바쳤습니다${m[3]}`;
  }
  if ((m = s.match(/^The voice of (.+?) (booms out|rings out|thunders|booms|roars|rings|speaks):(?:\s*(.+))?$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    const quote = (m[3] || "").trim();
    if (/^"Mortal, thou hast done well!"$/i.test(quote)) {
      return `${deity}의 장엄한 음성이 울려 퍼집니다: "필멸자여, 참으로 훌륭히 해냈노라!"`;
    }
    const voiceMap: Record<string, string> = {
      "booms out": "우렁차게 울려 퍼집니다",
      "rings out": "낭랑하게 울려 퍼집니다",
      thunders: "천둥처럼 울려 퍼집니다",
      booms: "우렁차게 울립니다",
      roars: "포효하듯 울려 퍼집니다",
      rings: "맑게 울려 퍼집니다",
      speaks: "울려 퍼집니다",
    };
    const voiceKo = voiceMap[m[2].toLowerCase()] || "울려 퍼집니다";
    if (!quote) return `${deity}의 목소리가 ${voiceKo}:`;
    const quoteMap: Record<string, string> = {
      '"thou hast angered me."': '"네놈이 나를 분노케 했노라."',
      '"i believe it not!"': '"믿을 수 없노라!"',
      '"suffer, infidel!"': '"고통받아라, 이교도여!"',
      '"use my gift wisely!"': '"내가 내린 선물을 현명하게 사용하라!"',
      '"how darest thou desecrate my altar!"': '"네놈이 감히 나의 제단을 더럽히느냐!"',
      '"so, mortal! you dare desecrate my altar!"': '"필멸자여! 감히 나의 제단을 더럽히다니!"',
      '"so, mortal! you dare desecrate my high temple!"': '"필멸자여! 감히 나의 대신전을 더럽히다니!"',
      '"thou hast pleased me with thy progress,"': '"그대의 정진이 나를 기쁘게 하였노라,"',
      '"vile creature, thou durst call upon me?"': '"추악한 괴물이여, 감히 나를 부르느냐?"',
      '"walk no more, perversion of nature!"': '"자연의 섭리를 거스른 자여, 더 이상 걷지 못하리라!"',
    };
    return `${deity}의 목소리가 ${voiceKo}: ${quoteMap[quote.toLowerCase()] || quote}`;
  }
  if (/^"In return for thy service, I grant thee the gift of Immortality!"$/i.test(s)) {
    return `"그대의 충성에 보답하여 불멸의 축복을 내리노라!"`;
  }
  if ((m = s.match(/^You ascend to the status of Demigod(?:dess)?(\.{1,3}|!)?$/i))) {
    return `당신은 반신의 경지에 올랐습니다${m[1] || "!"}`;
  }

  if (/^(?:Farvel|Goodbye|Sayonara|Aloha|Fare thee well|So long)\s+.+?\s+the\s+.+?\.{0,3}$/i.test(s)) {
    return translateEnginePromptKo(s);
  }

  // Endgame summary lines (end.c really_done)
  const endSummary = translateEndSummaryLineKo(s);
  if (endSummary) return endSummary;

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
    const adv = /very hungry/i.test(s) ? "몹시 " : "";
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${adv}배고파 보입니다.`;
  }
  if ((m = s.match(/^Your (.+?) looks (?:confused|stunned|sleepy)\.?$/i))) {
    const stateKo = /confused/i.test(s) ? "혼란스러워" : /stunned/i.test(s) ? "어지러워" : "졸려";
    return `동료 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} ${stateKo} 보입니다.`;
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
    return `풀려난 데 감사하며 ${withJosa(translateMonsterNameKo(m[1]), "이/가")} 소원을 하나 들어줍니다!`;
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
  if ((m = s.match(/^You wield (.+)\.$/i)) && !/\bin your bare\b/i.test(m[1])) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 장착했습니다.`;
  }
  if ((m = s.match(/^You put on (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 착용했습니다.`;
  }
  if ((m = s.match(/^You remove (.+)\.$/i)) && !/^the leash from /i.test(m[1])) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 해제했습니다.`;
  }
  if ((m = s.match(/^You read (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 읽었습니다.`;
  }
  if ((m = s.match(/^You drink (.+)\.$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 마셨습니다.`;
  }
  if ((m = s.match(/^You throw (.+)\.$/i)) && !/\bwith your bare\b/i.test(m[1])) {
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
  if ((m = s.match(/^Your (.+?)\s+(faintly\s+|feebly\s+)?glows?\s+([a-z ]+?)\.$/i)) && !/\bno longer$/i.test(m[1])) {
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
    return `${translateItemNameKo(m[1])}입니다!`;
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
    return `${translateItemNameKo(m[1])}에는 함정이 없음을 알고 있습니다.`;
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
    const objKo = translateItemNameKo(m[1]);
    return /^You unlock/i.test(s)
      ? `${objKo}의 잠금을 해제했습니다.`
      : `${withJosa(objKo, "을/를")} 잠갔습니다.`;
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
    if (phase === "stop") return `${objKo} ${withJosa(actNoun, "을/를")} 중단했습니다.`;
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
    return `모던 모드에서는 "${m[1]}" 키가 지정되지 않았습니다. '/'로 행동 메뉴를, '?'로 조작 안내를 여세요.`;
  }

  // Modular C-corpus topic packs (declarative pattern templates)
  const packPat = runKoPatternIndex(s, PACK_PATTERNS_INDEX_KO, getKoSlotTranslators());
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
      return "태초의 창조 이후, 잔혹한 신 몰로크가 창조주 마르두크의 권위에 반기를 들었습니다. 몰로크는 마르두크에게서 신들의 가장 강력한 성물인 옌도르의 아뮬렛을 훔쳐, 지하 세계 게헤놈의 어두운 심연 속에 감추었습니다.";
    }
    if (/seeks to possess the Amulet/i.test(clean) || /desires to possess the Amulet/i.test(clean)) {
      return `당신이 섬기는 신 ${withJosa(deityKo, "은/는")} 옌도르의 아뮬렛을 되찾아 모든 신 위에 마땅한 권위를 세우고자 합니다.`;
    }
    if (/destined to recover the Amulet/i.test(clean) || /Go bravely/i.test(clean)) {
      return `갓 수련을 마친 선택받은 자여, 당신은 ${deityKo}의 대리인으로 부름받았습니다. 신을 위해 아뮬렛을 되찾거나 그 길에서 쓰러질 운명입니다. 마침내 때가 이르렀습니다. ${deityKo}의 가호와 함께 용감히 나아가십시오!`;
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
      "녹방지 처리가 안 된 철제 무기는 교체하거나 원거리에서 처치하세요.",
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
      "우호적인 사제는 신전을 지키며, 적대적인 몰로크의 사제는 성직 주문과 벌레 소환을 사용합니다.",
    "do not attack unless prepared; killing angers guards or gods.":
      "준비 없이 공격하지 마세요. 처치하면 경비병이나 신의 분노를 삽니다.",
  };
  let koT = exactT[tip.trim().toLowerCase()] || tip;
  if (koT === tip) {
    const tMap: Array<[RegExp, string]> = [
      [/blindfold|towel|gloves/i, "눈을 가리거나 원거리 공격을 사용하세요. 시체를 만질 때는 반드시 장갑을 착용해야 합니다."],
      [/reflection|mirror/i, "반사 효과나 거울로 시선을 되돌리거나, 눈을 가린 채 전투하세요."],
      [/never melee|ranged|wand/i, "근접전을 피하고 마법봉·투척 무기 등 원거리 수단으로 처치하세요."],
      [/free action/i, "자유 행동의 반지 없이는 근접 공격 시 마비될 수 있습니다. 원거리에서 처치하세요."],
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
    "final characteristics": "최종 특성 및 저항",
    "final status": "최종 상태",
    "final skills": "최종 숙련",
    "final basics": "최종 기본 정보",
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

const END_VERBS_KO: Record<string, [string, string]> = {
  died: ["사망했습니다", "사망할"],
  choked: ["질식사했습니다", "질식사할"],
  "were poisoned": ["독에 중독되어 사망했습니다", "중독되어 사망할"],
  starved: ["굶어 죽었습니다", "굶어 죽을"],
  drowned: ["익사했습니다", "익사할"],
  burned: ["불타 죽었습니다", "불타 죽을"],
  "dissolved in the lava": ["용암에 녹아 죽었습니다", "용암에 녹아 죽을"],
  "were crushed": ["깔려 죽었습니다", "압사할"],
  "turned to stone": ["돌로 굳어 석화되었습니다", "석화될"],
  "turned into slime": ["슬라임으로 변해 사망했습니다", "슬라임으로 변할"],
  "were genocided": ["종족 멸종으로 소멸했습니다", "멸종으로 소멸할"],
  panicked: ["엔진 오류로 비정상 종료되었습니다", "비정상 종료될"],
  "were tricked": ["속임수로 사망했습니다", "속임수로 사망할"],
  quit: ["모험을 포기했습니다", "모험을 포기할"],
  escaped: ["탈출했습니다", "던전을 탈출할"],
  ascended: ["승천했습니다", "승천할"],
  "passed away": ["세상을 떠났습니다", "세상을 떠날"],
};

const END_HOW_PAT =
  "dissolved in the lava|turned to stone|turned into slime|were poisoned|were crushed|were genocided|were tricked|passed away|died|choked|starved|drowned|burned|panicked|quit|escaped|ascended";
const END_IN_DUNGEON_RE = new RegExp(
  `^You (${END_HOW_PAT}) in (.+?)(?: on dungeon level (\\d+))? with (\\d+) points?,?$`,
  "i"
);
const END_BEYOND_RE = new RegExp(
  `^You (${END_HOW_PAT}) beyond the confines of the dungeon with (\\d+) points?,?$`,
  "i"
);
const END_WHEN_RE = new RegExp(
  `^You were level (\\d+) with a maximum of (\\d+) hit points? when you (${END_HOW_PAT})\\.?$`,
  "i"
);

function translateTopTenLineKo(s: string): string | null {
  let m: RegExpMatchArray | null;
  // Extract optional trailing HP [max] column ("- [49]" or "216 [216]")
  let body = s;
  let hpTail = "";
  const hpM = body.match(/\s+(-|\d+)\s*\[(\d+)\]\s*$/);
  if (hpM) {
    hpTail = `  체력 ${hpM[1]} [${hpM[2]}]`;
    body = body.slice(0, hpM.index).trim();
  }

  const translateTopTenTail = (tailRaw: string): string => {
    let t = tailRaw.trim();
    if (!t) return "";
    const pieces: string[] = [];
    let tm: RegExpMatchArray | null;
    if ((tm = t.match(/^(?:in|on)\s+the\s+Astral\s+Plane\.?\s*/i))) {
      pieces.push("아스트랄 차원에서");
      t = t.slice(tm[0].length).trim();
    } else if ((tm = t.match(/^on\s+the\s+Plane\s+of\s+(Earth|Air|Fire|Water|Void)\.?\s*/i))) {
      const planeMap: Record<string, string> = {
        earth: "대지의 차원",
        air: "바람의 차원",
        fire: "불의 차원",
        water: "물의 차원",
        void: "공허의 차원",
      };
      pieces.push(`${planeMap[tm[1].toLowerCase()] || tm[1]}에서`);
      t = t.slice(tm[0].length).trim();
    } else if ((tm = t.match(/^in\s+(.+?)(?=\s+on\s+level\s+\d|\s+\[max|\.\s*$|\.\s+|$)/i))) {
      pieces.push(`${translateOverviewBranchKo(tm[1].trim())}에서`);
      t = t.slice(tm[0].length).replace(/^\.\s*/, "").trim();
    }
    if ((tm = t.match(/^on\s+level\s+(-?\d+)(?:\s+\[max\s+(\d+)\])?\.?\s*/i))) {
      pieces.push(tm[2] ? `지하 ${tm[1]}층 (최대 ${tm[2]}층)` : `지하 ${tm[1]}층`);
      t = t.slice(tm[0].length).trim();
    } else if ((tm = t.match(/^\[max(?:\s+level)?\s+(\d+)\]\.?\s*/i))) {
      pieces.push(`최대 ${tm[1]}층`);
      t = t.slice(tm[0].length).trim();
    }
    if (t) {
      pieces.push(translateDeathCauseKo(t.replace(/\.$/, "")));
    }
    return pieces.join(" · ");
  };

  // Primary scoreboard row: "<rank> <points> <name-role-race-gen-align> <outcome...>"
  if (
    (m = body.match(
      /^(\d+)\s+(\d+)\s+([A-Za-z0-9_-]+)\s+(ascended to (?:demigod|demigoddess)-hood|escaped the dungeon(?:\s*\([^)]*\))?(?:\s*\[max level \d+\])?|died|quit|starved to death|choked on (?:his|her) food|was poisoned|was crushed to death|turned to stone)\b\.?\s*(.*)$/i,
    ))
  ) {
    const rank = m[1];
    const pts = Number(m[2]).toLocaleString("ko-KR");
    const heroTag = m[3];
    const actRaw = m[4].trim();
    const rest = m[5].trim();
    let actKo: string;
    const actLow = actRaw.toLowerCase();
    if (actLow.startsWith("ascended")) {
      actKo = "반신으로 승천";
    } else if (actLow.startsWith("escaped")) {
      const maxM = actRaw.match(/\[max level (\d+)\]/i);
      const withAmu = /in celestial disgrace/i.test(actRaw)
        ? " (불명예 탈출)"
        : /with the Amulet/i.test(actRaw)
          ? " (아뮬렛 소지)"
          : "";
      actKo = `던전 탈출${withAmu}${maxM ? ` (최대 ${maxM[1]}층)` : ""}`;
    } else if (actLow === "quit") {
      actKo = "중도 포기";
    } else if (actLow.startsWith("starved")) {
      actKo = "아사";
    } else if (actLow.startsWith("choked")) {
      actKo = "질식사";
    } else if (actLow === "was poisoned") {
      actKo = "중독 사망";
    } else if (actLow.startsWith("was crushed")) {
      actKo = "압사";
    } else if (actLow === "turned to stone") {
      actKo = "석화 사망";
    } else {
      actKo = "사망";
    }
    const tailKo = translateTopTenTail(rest);
    const desc = tailKo ? `${tailKo} ${actKo}` : actKo;
    return `${rank}위  ${pts}점  ${heroTag}  ${desc}${hpTail}`;
  }

  // Wrapped continuation line of a Top-10 row:
  // e.g. "on level 10. Killed by a vampire bat. - [49]" or "[max 12]. Killed by ... - [49]"
  if (
    /^on level -?\d+/i.test(body) ||
    /^\[max(?:\s+level)?\s+\d+\]/i.test(body) ||
    (hpTail && /^(?:Killed|Poisoned|Petrified|Choked|Crushed|Burned|Drowned|Fell|Died|Slipped|Zapped|Blasted|Shot|Bitten|Struck|Eaten|Digest|Turned|Starved|Quit|Escaped|While)\b/i.test(body))
  ) {
    const tailKo = translateTopTenTail(body);
    if (tailKo) return `${tailKo}${hpTail}`;
  }
  return null;
}

function translateEndSummaryLineKo(s: string): string | null {
  let m: RegExpMatchArray | null;
  if ((m = s.match(END_IN_DUNGEON_RE))) {
    const howKo = END_VERBS_KO[m[1].toLowerCase()]?.[0] || "여정을 마쳤습니다";
    const placeKo = translateOverviewBranchKo(m[2].trim());
    const lvl = m[3] ? ` 지하 ${m[3]}층` : "";
    const pts = Number(m[4]).toLocaleString("en-US");
    return `${placeKo}${lvl}에서 ${pts}점으로 ${howKo}.`;
  }
  if ((m = s.match(END_BEYOND_RE))) {
    const howKo = END_VERBS_KO[m[1].toLowerCase()]?.[0] || "세상을 떠났습니다";
    const pts = Number(m[2]).toLocaleString("en-US");
    return `던전 너머에서 ${pts}점으로 ${howKo}.`;
  }
  if ((m = s.match(/^(?:You )?(went to your reward|escaped from the dungeon) with (\d+) points?,?$/i))) {
    const pts = Number(m[2]).toLocaleString("en-US");
    const act = m[1].toLowerCase().startsWith("went")
      ? "영광의 보상을 받았습니다"
      : "던전에서 탈출했습니다";
    return `${pts}점으로 ${act}.`;
  }
  if ((m = s.match(/^and (\d+) pieces? of gold, after (\d+) moves?\.?$/i))) {
    const gold = Number(m[1]).toLocaleString("en-US");
    const moves = Number(m[2]).toLocaleString("en-US");
    return `금화 ${gold}개와 함께 ${moves}턴을 보냈습니다.`;
  }
  if ((m = s.match(END_WHEN_RE))) {
    const whenKo = END_VERBS_KO[m[3].toLowerCase()]?.[1] || "여정을 마칠";
    return `${whenKo} 당시 레벨 ${m[1]}, 최대 체력 ${m[2]} 상태였습니다.`;
  }
  return null;
}

function parseNTimesKo(raw: string): string {
  const low = raw.trim().toLowerCase();
  if (low === "once") return "1회";
  if (low === "twice") return "2회";
  if (low === "thrice") return "3회";
  const m = low.match(/^(\d+)\s+times?$/);
  return m ? `${m[1]}회` : raw.trim();
}

function translateSkillNameKo(raw: string): string {
  const low = raw.trim().toLowerCase();
  const map: Record<string, string> = {
    "no skill": "기술 없음",
    "bare hands": "맨손 격투",
    "bare handed combat": "맨손 격투",
    "martial arts": "무술",
    "two weapon combat": "쌍수 전투",
    "two weapons": "쌍수 전투",
    riding: "승마",
    polearms: "장병기",
    saber: "세이버",
    hammer: "망치",
    whip: "채찍",
    "attack spells": "공격 주문",
    "healing spells": "치유 주문",
    "divination spells": "예지 주문",
    "enchantment spells": "부여 주문",
    "clerical spells": "성직 주문",
    "escape spells": "탈출 주문",
    "matter spells": "물질 주문",
  };
  return map[low] || translateItemNameKo(raw);
}

const SKILL_LVL_KO: Record<string, string> = {
  no: "습득 불가",
  unskilled: "미숙",
  basic: "초급",
  skilled: "숙련",
  expert: "전문가",
  master: "달인",
  "grand master": "그랜드 마스터",
  "grand-master": "그랜드 마스터",
};

function formatAttrSourceTailKo(tail?: string): string {
  const raw = (tail || "").trim();
  if (!raw) return "";
  if (/^\(\d+\)$/.test(raw)) return ` ${raw}`;
  const parenM = raw.match(/^\((?:from\s+)?([^)]+)\)$/i);
  const inner = parenM ? parenM[1].trim() : raw;
  const low = inner.toLowerCase();
  if (low === "from birth") return " (태생적)";
  if (low === "innately") return " (타고남)";
  if (low === "intrinsically") return " (고유 특성)";
  if (low === "because of your experience") return " (경험치 레벨)";
  if (low === "due to your lycanthropy") return " (수인화)";
  if (low === "from your creature form") return " (변신 형태)";
  if (low === "because of a potion or spell") return " (물약·주문)";
  if (low === "because of worn equipment") return " (착용 장비)";
  const goopM = inner.match(/^due to goop covering your (.+)$/i);
  if (goopM) return ` (${translateBodyPartKo(goopM[1])}의 점액)`;
  const srcM = inner.match(/^(?:because of|by your|from)\s+(.+)$/i);
  if (srcM) return ` (${translateItemNameKo(srcM[1].trim())})`;
  return ` (${translateItemNameKo(inner)})`;
}

const ATTR_SRC_OPT =
  "(?:\\s+(\\([^)]+\\)|from birth|innately|intrinsically|because of your experience|due to your lycanthropy|from your creature form|because of .+|by your .+|due to goop covering your .+|from .+))?";
const ATTR_SRC_SPLIT_RE =
  /^(.+?)\s+(\([^)]+\)|from birth|innately|intrinsically|because of your experience|due to your lycanthropy|from your creature form|because of .+|by your .+|due to goop covering your .+)$/i;
const ATTR_SRC_FROM_RE = /^(.+)\s+(from .+)$/i;

function lookupAttrWithSource(
  dict: Record<string, [string, string]>,
  rawBody: string,
  past: boolean
): string | null {
  const clean = rawBody.trim().replace(/\s*<\d+>$/, "");
  const direct = dict[clean.toLowerCase()];
  if (direct) return direct[past ? 1 : 0];
  const m1 = clean.match(ATTR_SRC_SPLIT_RE);
  if (m1) {
    const hit = dict[m1[1].trim().toLowerCase()];
    if (hit) return `${hit[past ? 1 : 0]}${formatAttrSourceTailKo(m1[2])}`;
  }
  const m2 = clean.match(ATTR_SRC_FROM_RE);
  if (m2) {
    const hit = dict[m2[1].trim().toLowerCase()];
    if (hit) return `${hit[past ? 1 : 0]}${formatAttrSourceTailKo(m2[2])}`;
  }
  return null;
}

const ATTR_BE_KO: Record<string, [string, string]> = {
  "the hand of elbereth": ["엘베레스의 손입니다.", "엘베레스의 손이었습니다."],
  "the envoy of balance": ["균형의 사자입니다.", "균형의 사자였습니다."],
  "the glory of arioch": ["아리오크의 영광입니다.", "아리오크의 영광이었습니다."],
  "piously aligned": ["성향에 지극히 충실합니다.", "성향에 지극히 충실했습니다."],
  "devoutly aligned": ["성향을 매우 독실하게 따르고 있습니다.", "성향을 매우 독실하게 따랐습니다."],
  "fervently aligned": ["성향에 열렬히 충실합니다.", "성향에 열렬히 충실했습니다."],
  "stridently aligned": ["성향을 굳건히 따르고 있습니다.", "성향을 굳건히 따랐습니다."],
  aligned: ["성향에 충실합니다.", "성향에 충실했습니다."],
  "haltingly aligned": ["성향을 다소 미온적으로 따르고 있습니다.", "성향을 다소 미온적으로 따랐습니다."],
  "nominally aligned": ["명목상으로만 성향을 유지하고 있습니다.", "명목상으로만 성향을 유지했습니다."],
  warded: ["마법 효과로부터 약하게 보호받고 있습니다.", "마법 효과로부터 약하게 보호받고 있었습니다."],
  guarded: ["마법 효과로부터 단단히 보호받고 있습니다.", "마법 효과로부터 단단히 보호받고 있었습니다."],
  protected: ["마법 효과로부터 강하게 보호받고 있습니다.", "마법 효과로부터 강하게 보호받고 있었습니다."],
  invulnerable: ["무적 상태입니다.", "무적 상태였습니다."],
  "magic-protected": ["마법 저항을 지니고 있습니다.", "마법 저항을 지니고 있었습니다."],
  "fire resistant": ["화염 저항이 있습니다.", "화염 저항이 있었습니다."],
  "cold resistant": ["냉기 저항이 있습니다.", "냉기 저항이 있었습니다."],
  "sleep resistant": ["수면 저항이 있습니다.", "수면 저항이 있었습니다."],
  "disintegration resistant": ["분해 저항이 있습니다.", "분해 저항이 있었습니다."],
  "shock resistant": ["전격 저항이 있습니다.", "전격 저항이 있었습니다."],
  "poison resistant": ["독 저항이 있습니다.", "독 저항이 있었습니다."],
  "acid resistant": ["산성 저항이 있습니다.", "산성 저항이 있었습니다."],
  "temporarily acid resistant": ["일시적인 산성 저항이 있습니다.", "일시적인 산성 저항이 있었습니다."],
  "level-drain resistant": ["레벨 흡수 저항이 있습니다.", "레벨 흡수 저항이 있었습니다."],
  "immune to sickness": ["질병에 면역입니다.", "질병에 면역이었습니다."],
  "petrification resistant": ["석화 저항이 있습니다.", "석화 저항이 있었습니다."],
  "temporarily petrification resistant": ["일시적인 석화 저항이 있습니다.", "일시적인 석화 저항이 있었습니다."],
  "not subject to light-induced blindness": ["섬광 실명에 면역입니다.", "섬광 실명에 면역이었습니다."],
  telepathic: ["텔레파시 능력이 있습니다.", "텔레파시 능력이 있었습니다."],
  warned: ["위험 감지 능력이 있습니다.", "위험 감지 능력이 있었습니다."],
  "warned of undead": ["언데드 감지 능력이 있습니다.", "언데드 감지 능력이 있었습니다."],
  clairvoyant: ["천리안 능력이 있습니다.", "천리안 능력이 있었습니다."],
  "sensing the presence of monsters": ["몬스터의 기척을 감지하고 있습니다.", "몬스터의 기척을 감지하고 있었습니다."],
  charismatic: ["카리스마가 있습니다.", "카리스마가 있었습니다."],
  "more charismatic": ["카리스마가 더욱 높아져 있습니다.", "카리스마가 더욱 높아져 있었습니다."],
  "less charismatic": ["카리스마가 낮아져 있습니다.", "카리스마가 낮아져 있었습니다."],
  invisible: ["투명 상태입니다.", "투명 상태였습니다."],
  "invisible to others": ["다른 이들에게 보이지 않는 상태입니다.", "다른 이들에게 보이지 않는 상태였습니다."],
  visible: ["모습이 드러난 상태입니다.", "모습이 드러난 상태였습니다."],
  displaced: ["위치가 어긋나 보입니다.", "위치가 어긋나 보였습니다."],
  stealthy: ["은신 능력이 있습니다.", "은신 능력이 있었습니다."],
  "protected from shape changers": ["변신 괴물로부터 보호받고 있습니다.", "변신 괴물로부터 보호받고 있었습니다."],
  "polymorphing periodically": ["주기적으로 변신하고 있습니다.", "주기적으로 변신하고 있었습니다."],
  "harmed by silver": ["은 재질에 피해를 입습니다.", "은 재질에 피해를 입었습니다."],
  fast: ["가속 상태입니다.", "가속 상태였습니다."],
  "very fast": ["초가속 상태입니다.", "초가속 상태였습니다."],
  lucky: ["행운이 따르고 있습니다.", "행운이 따르고 있었습니다."],
  "very lucky": ["큰 행운이 따르고 있습니다.", "큰 행운이 따르고 있었습니다."],
  "extremely lucky": ["엄청난 행운이 따르고 있습니다.", "엄청난 행운이 따르고 있었습니다."],
  unlucky: ["불운이 따르고 있습니다.", "불운이 따르고 있었습니다."],
  "very unlucky": ["큰 불운이 따르고 있습니다.", "큰 불운이 따르고 있었습니다."],
  "extremely unlucky": ["극심한 불운이 따르고 있습니다.", "극심한 불운이 따르고 있었습니다."],
  dead: ["사망했습니다.", "사망했습니다."],
  "wielding two weapons at once": ["양손에 무기를 하나씩 들고 있습니다.", "양손에 무기를 하나씩 들고 있었습니다."],
  "not wearing any armor": ["갑옷을 전혀 입지 않고 있습니다.", "갑옷을 전혀 입지 않고 있었습니다."],
  "empty-handed": ["맨손 상태입니다.", "맨손 상태였습니다."],
  "empty-handed (except for gloves)": ["장갑 외에는 맨손 상태입니다.", "장갑 외에는 맨손 상태였습니다."],
  transformed: ["변신한 상태입니다.", "변신한 상태였습니다."],
  levitating: ["공중에 떠 있습니다.", "공중에 떠 있었습니다."],
  "levitating, at will": ["의지대로 공중에 떠 있습니다.", "의지대로 공중에 떠 있었습니다."],
  flying: ["비행 중입니다.", "비행 중이었습니다."],
  underwater: ["물속에 잠겨 있습니다.", "물속에 잠겨 있었습니다."],
  swimming: ["헤엄치고 있습니다.", "헤엄치고 있었습니다."],
  "in water": ["물속에 있습니다.", "물속에 있었습니다."],
  "walking on water": ["물 위를 걷고 있습니다.", "물 위를 걷고 있었습니다."],
  "walking on lava": ["용암 위를 걷고 있습니다.", "용암 위를 걷고 있었습니다."],
  buried: ["땅속에 파묻혀 있습니다.", "땅속에 파묻혀 있었습니다."],
  deaf: ["귀가 들리지 않습니다.", "귀가 들리지 않았습니다."],
  nauseated: ["메스꺼움을 느끼고 있습니다.", "메스꺼움을 느끼고 있었습니다."],
  "turning to stone": ["몸이 돌로 굳어 가고 있습니다.", "몸이 돌로 굳어 가고 있었습니다."],
  "turning into slime": ["몸이 슬라임으로 변해 가고 있습니다.", "몸이 슬라임으로 변해 가고 있었습니다."],
  "being strangled": ["목이 졸리고 있습니다.", "목이 졸리고 있었습니다."],
  "terminally sick from food poisoning": ["식중독으로 위독한 상태입니다.", "식중독으로 위독한 상태였습니다."],
  "terminally sick from illness": ["치명적인 질병으로 위독한 상태입니다.", "치명적인 질병으로 위독한 상태였습니다."],
  stunned: ["기절(어지러움) 상태입니다.", "기절(어지러움) 상태였습니다."],
  confused: ["혼란 상태입니다.", "혼란 상태였습니다."],
  blind: ["실명 상태입니다.", "실명 상태였습니다."],
  hallucinating: ["환각 상태입니다.", "환각 상태였습니다."],
  satiated: ["배부른 상태입니다.", "배부른 상태였습니다."],
  hungry: ["배고픈 상태입니다.", "배고픈 상태였습니다."],
  "not hungry": ["허기지지 않습니다.", "허기지지 않았습니다."],
  "weak from hunger": ["허기로 기력이 약해져 있습니다.", "허기로 기력이 약해져 있었습니다."],
  "weak from severe hunger": ["심한 허기로 기력이 약해져 있습니다.", "심한 허기로 기력이 약해져 있었습니다."],
  "fainting from hunger": ["허기로 기절하기 직전입니다.", "허기로 기절하기 직전이었습니다."],
  "fainting due to starvation": ["굶주림으로 기절하기 직전입니다.", "굶주림으로 기절하기 직전이었습니다."],
  "fainted due to starvation": ["굶주림으로 기절한 상태입니다.", "굶주림으로 기절한 상태였습니다."],
  unencumbered: ["짐 무게: 정상 (과적 없음)", "짐 무게: 정상 (과적 없음)"],
  burdened: ["짐 무게: 무거움", "짐 무게: 무거움"],
  stressed: ["짐 무게: 매우 무거움", "짐 무게: 매우 무거움"],
  strained: ["짐 무게: 과적", "짐 무게: 과적"],
  overtaxed: ["짐 무게: 극심한 과적", "짐 무게: 극심한 과적"],
  overloaded: ["짐 무게: 이동 불가", "짐 무게: 이동 불가"],
};

const ATTR_HAVE_KO: Record<string, [string, string]> = {
  strayed: ["성향에서 다소 벗어났습니다.", "성향에서 다소 벗어나 있었습니다."],
  sinned: ["신께 죄를 지었습니다.", "신께 죄를 지은 상태였습니다."],
  transgressed: ["신께 큰 죄악을 저질렀습니다.", "신께 큰 죄악을 저지른 상태였습니다."],
  "automatic searching": ["자동 탐색 능력을 지니고 있습니다.", "자동 탐색 능력을 지니고 있었습니다."],
  infravision: ["적외선 시야를 지니고 있습니다.", "적외선 시야를 지니고 있었습니다."],
  "teleport control": ["순간이동 제어 능력을 지니고 있습니다.", "순간이동 제어 능력을 지니고 있었습니다."],
  "slower digestion": ["소화 속도 저하 특성을 지니고 있습니다.", "소화 속도 저하 특성을 지니고 있었습니다."],
  "polymorph control": ["변신 제어 능력을 지니고 있습니다.", "변신 제어 능력을 지니고 있었습니다."],
  reflection: ["반사 능력을 지니고 있습니다.", "반사 능력을 지니고 있었습니다."],
  "free action": ["자유 행동 특성을 지니고 있습니다.", "자유 행동 특성을 지니고 있었습니다."],
  "fixed abilities": ["능력치 유지 특성을 지니고 있습니다.", "능력치 유지 특성을 지니고 있었습니다."],
  "extra luck": ["추가 행운을 지니고 있습니다.", "추가 행운을 지니고 있었습니다."],
  "reduced luck": ["행운이 감소된 상태입니다.", "행운이 감소된 상태였습니다."],
};

const ATTR_CAN_KO: Record<string, [string, string]> = {
  "recognize detrimental food": ["해로운 음식을 구분할 수 있습니다.", "해로운 음식을 구분할 수 있었습니다."],
  "walk on water": ["물 위를 걸을 수 있습니다.", "물 위를 걸을 수 있었습니다."],
  swim: ["헤엄칠 수 있습니다.", "헤엄칠 수 있었습니다."],
  jump: ["도약할 수 있습니다.", "도약할 수 있었습니다."],
  teleport: ["순간이동할 수 있습니다.", "순간이동할 수 있었습니다."],
  see: ["앞을 볼 수 있습니다.", "앞을 볼 수 있었습니다."],
  "cling to the ceiling": ["천장에 매달릴 수 있습니다.", "천장에 매달릴 수 있었습니다."],
  "lay eggs": ["알을 낳을 수 있습니다.", "알을 낳을 수 있었습니다."],
  "survive without air": ["공기 없이도 숨 쉴 수 있습니다.", "공기 없이도 숨 쉴 수 있었습니다."],
  "breathe water": ["물속에서 숨 쉴 수 있습니다.", "물속에서 숨 쉴 수 있었습니다."],
  "walk through walls": ["벽을 통과해 걸을 수 있습니다.", "벽을 통과해 걸을 수 있었습니다."],
  "not change from your current form": ["현재 모습에서 변신할 수 없습니다.", "현재 모습에서 변신할 수 없었습니다."],
  "safely pray": ["안전하게 기도할 수 있습니다.", "안전하게 기도할 수 있었습니다."],
  "not safely pray": ["안전하게 기도할 수 없습니다.", "안전하게 기도할 수 없었습니다."],
};

const ATTR_BE_LOOKUP_RE = /^You (are|were) (not )?(.+)\.$/i;
const ATTR_BE_NEG_RE = /^You (aren't|weren't) (.+)\.$/i;
const ATTR_HAVE_LOOKUP_RE = /^You (have|had) (.+)\.$/i;
const ATTR_CAN_LOOKUP_RE = /^You (can|could|can't|couldn't|cannot) (.+)\.$/i;

export function translateAttributeLineKo(raw: string): string {
  const s = (raw || "").trim().replace(/\s+/g, " ");
  if (!s) return s;
  let m: RegExpMatchArray | null;

  if ((m = s.match(/^Autopickup (?:is|was) (on|off)(?: .+)?\.$/i))) {
    return m[1].toLowerCase() === "on" ? "자동 줍기: 켜짐" : "자동 줍기: 꺼짐";
  }
  if ((m = s.match(/^You (are|were) (?:normally )?(right|left)-handed\.$/i))) {
    const past = m[1].toLowerCase() === "were";
    const hand = m[2].toLowerCase() === "right" ? "오른손잡이" : "왼손잡이";
    return `${hand}${past ? "였습니다." : "입니다."}`;
  }
  if ((m = s.match(/^You (?:have|had) just started your adventure\.$/i))) return "막 모험을 시작했습니다.";
  if ((m = s.match(/^It (is|was) (nighttime|daytime|midnight|the midnight hour)\.$/i))) {
    const past = m[1].toLowerCase() === "was";
    const tLow = m[2].toLowerCase();
    const label = tLow === "daytime" ? "낮" : tLow === "nighttime" ? "밤" : "자정";
    return `${past ? "당시" : "현재"} 시각: ${label}${past ? "이었습니다." : "입니다."}`;
  }
  if ((m = s.match(/^Today is a (full|new) moon\.$/i))) {
    return m[1].toLowerCase() === "full" ? "오늘 밤은 보름달이 떴습니다." : "오늘 밤은 그믐달(신월)입니다.";
  }
  if (/^Today is Friday the 13th\.$/i.test(s)) return "오늘은 13일의 금요일입니다.";
  if ((m = s.match(/^There (is|was) a (full|new) moon in effect( when your adventure ended)?\.$/i))) {
    const past = m[1].toLowerCase() === "was";
    const moon = m[2].toLowerCase() === "full" ? "보름달" : "그믐달";
    if (m[3]) return `모험이 끝났을 때 ${moon}의 영향이 작용하고 있었습니다.`;
    return `${moon}의 영향이 작용하고 있${past ? "었습니다." : "습니다."}`;
  }
  if ((m = s.match(/^Bad things (can happen|could have happened|happened) on Friday the 13th\.$/i))) {
    const v = m[1].toLowerCase();
    if (v === "happened") return "13일의 금요일에 불길한 일이 벌어졌습니다.";
    return v === "can happen"
      ? "13일의 금요일에는 불길한 일이 벌어질 수 있습니다."
      : "13일의 금요일에는 불길한 일이 벌어질 수 있었습니다.";
  }

  // Basics & Background (present + past tense)
  if ((m = s.match(/^You (?:are|were) (?:actually )?(?:a|an) ([^,]+), (?:a )?level (\d+) (?:(male|female)\s+)?(\w+)(?:\s+(\w+))?\.$/i))) {
    const rankKo = RANK_KO[m[1].trim().toLowerCase()] || m[1].trim();
    const raceMap: Record<string, string> = {
      dwarven: "드워프",
      dwarf: "드워프",
      human: "인간",
      elven: "엘프",
      elf: "엘프",
      gnomish: "노움",
      gnome: "노움",
      orcish: "오크",
      orc: "오크",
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
    const roleKo = m[5] ? ` ${roleMap[m[5].toLowerCase()] || m[5]}` : "";
    return `레벨 ${m[2]} ${raceKo}${roleKo} · 칭호: ${rankKo}`;
  }
  if ((m = s.match(/^You (?:are|were) in (?:the )?([^,]+), on level (\d+)(?:, .+)?\.$/i))) {
    return `현재 위치: ${translateOverviewBranchKo(m[1])} 지하 ${m[2]}층`;
  }
  if ((m = s.match(/^You (?:are|were) (lawful|neutral|chaotic), (?:(?:currently|temporarily|now|belatedly|nominally)\s+)?on a mission for ([^.,]+)\.?$/i))) {
    const alignKo = m[1].toLowerCase() === "lawful" ? "질서" : m[1].toLowerCase() === "neutral" ? "중립" : "혼돈";
    const deity = DEITY_KO[m[2].trim().toLowerCase()] || m[2].trim();
    return `성향: ${alignKo} · ${deity}의 사명을 수행 중`;
  }
  if ((m = s.match(/^who (?:is|was) opposed by ([^(]+)\((lawful|neutral|chaotic)\) and ([^(]+)\((lawful|neutral|chaotic)\)\.?$/i))) {
    const alignLabel = (a: string) => (a.toLowerCase() === "lawful" ? "질서" : a.toLowerCase() === "neutral" ? "중립" : "혼돈");
    const d1 = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    const d2 = DEITY_KO[m[3].trim().toLowerCase()] || m[3].trim();
    return `대립 신: ${d1}(${alignLabel(m[2])}), ${d2}(${alignLabel(m[4])})`;
  }
  if ((m = s.match(/^You (?:are|were) in the endgame, on (?:the )?(.+?)\.?$/i))) {
    return `최종 단계: ${translateLevelDescKo(m[1])}`;
  }
  if ((m = s.match(/^You (?:are|were) on (?:the )?(.+?)\.?$/i))) {
    return `현재 위치: ${translateLevelDescKo(m[1])}`;
  }
  if (/^You (?:have|had) just started your adventure\.$/i.test(s)) {
    return "막 모험을 시작한 상태였습니다.";
  }
  if ((m = s.match(/^You (?:are|were) (right|left)-handed\.$/i))) {
    return m[1].toLowerCase() === "left" ? "왼손잡이입니다." : "오른손잡이입니다.";
  }
  if ((m = s.match(/^Autopickup (?:is|was) (on|off)\.$/i))) {
    return m[1].toLowerCase() === "on" ? "자동 줍기: 켜짐" : "자동 줍기: 꺼짐";
  }
  if ((m = s.match(/^You entered the dungeon (\d+) turns? ago\.$/i))) {
    return `던전 입장 후 ${Number(m[1]).toLocaleString("en-US")}턴 경과`;
  }
  if ((m = s.match(/^Total elapsed playing time (?:is|was) (.+)\.$/i))) {
    const dur = m[1]
      .replace(/\bdays?\b/gi, "일")
      .replace(/\bhours?\b/gi, "시간")
      .replace(/\bminutes?\b/gi, "분")
      .replace(/\bseconds?\b/gi, "초")
      .replace(/\s*,\s*/g, " ")
      .replace(/\s+and\s+/gi, " ");
    return `총 플레이 시간: ${dur}`;
  }
  if ((m = s.match(/^Your (strength|dexterity|constitution|intelligence|wisdom|charisma) (?:is|was) ([0-9/]+)(?:\s*\(([^)]+)\))?\.$/i))) {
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
          .replace(/\binnate limit:/gi, "타고난 상한:")
          .replace(/\blimit:/gi, "상한:")}`
      : "";
    return `${statMap[m[1].toLowerCase()]}: ${m[2]}${detail}`;
  }
  if ((m = s.match(/^Your armor class (?:is|was) (-?\d+)(?:, the (best|worst) possible)?\.$/i))) {
    const ext = m[2] ? (m[2].toLowerCase() === "best" ? " (최고치)" : " (최저치)") : "";
    return `방어도 (AC): ${m[1]}${ext}`;
  }
  if ((m = s.match(/^You (?:have|had) (\d+) out of (\d+) hit points?\.$/i))) {
    return `체력 (HP): ${m[1]} / ${m[2]}`;
  }
  if ((m = s.match(/^You (?:have|had) all (\d+) hit points\.$/i))) {
    return `체력 (HP): ${m[1]} / ${m[1]} (최대)`;
  }
  if ((m = s.match(/^You (?:have|had) (no|both) energy points(?:\s*\(spell power\))?\.$/i))) {
    return m[1].toLowerCase() === "no" ? "마력 (Pw): 0 / 0" : "마력 (Pw): 2 / 2 (최대)";
  }
  if ((m = s.match(/^You (?:have|had) all (\d+) energy points(?:\s*\(spell power\))?\.$/i))) {
    return `마력 (Pw): ${m[1]} / ${m[1]} (최대)`;
  }
  if ((m = s.match(/^You (?:have|had) (\d+) out of (\d+) energy points(?:\s*\(spell power\))?\.$/i))) {
    return `마력 (Pw): ${m[1]} / ${m[2]}`;
  }
  if ((m = s.match(/^You (?:have|had) (\d+) experience points?(?:, .+)?\.$/i))) {
    return `경험치 (XP): ${Number(m[1]).toLocaleString("en-US")}`;
  }
  if ((m = s.match(/^Your wallet contain(?:s|ed) (\d+) zorkmids?(?:,\s*(?:and|but))?\.?$/i))) {
    return `소지 금화: ${Number(m[1]).toLocaleString("en-US")} 조크미드`;
  }
  if (/^Your wallet (?:is|was) empty(?:,\s*but)?\.?$/i.test(s)) {
    return "소지 금화: 0 조크미드";
  }

  // Encumbrance with movement detail
  if ((m = s.match(/^You (are|were) (burdened|stressed|strained|overtaxed|overloaded)(?:\s*<\d+>)?;\s*movement (?:is|was) (?:slightly|moderately|very|extremely)?\s*(?:slowed|not possible)\.$/i))) {
    const past = m[1].toLowerCase() === "were";
    const enc = m[2].toLowerCase();
    const encMap: Record<string, [string, string]> = {
      burdened: ["짐이 무거워 이동이 약간 느려집니다.", "짐이 무거워 이동이 약간 느려졌습니다."],
      stressed: ["짐이 매우 무거워 이동이 눈에 띄게 느려집니다.", "짐이 매우 무거워 이동이 눈에 띄게 느려졌습니다."],
      strained: ["과적 상태여서 이동이 크게 느려집니다.", "과적 상태여서 이동이 크게 느려졌습니다."],
      overtaxed: ["극심한 과적 상태여서 이동이 극도로 느려집니다.", "극심한 과적 상태여서 이동이 극도로 느려졌습니다."],
      overloaded: ["한계를 초과해 움직일 수 없습니다.", "한계를 초과해 움직일 수 없었습니다."],
    };
    return encMap[enc][past ? 1 : 0];
  }

  // Blindness degrees
  if ((m = s.match(new RegExp(`^You (are|were) (permanently|innately|deliberately|temporarily) blind(?: \\(\\d+\\))?${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "were";
    const advMap: Record<string, string> = {
      permanently: "영구적으로",
      innately: "타고나기를",
      deliberately: "스스로 눈을 가려",
      temporarily: "일시적으로",
    };
    const src = formatAttrSourceTailKo(m[3]);
    return `${advMap[m[2].toLowerCase()]} 실명 상태${past ? "였습니다" : "입니다"}.${src}`;
  }

  // Chained, aware of presence, polymorphed into
  if ((m = s.match(/^You (are|were) chained to (.+)\.$/i))) {
    const past = m[1].toLowerCase() === "were";
    return `${translateItemNameKo(m[2])}에 사슬로 묶여 있${past ? "었습니다." : "습니다."}`;
  }
  if ((m = s.match(new RegExp(`^You (are|were) aware of the presence of (.+?)${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "were";
    const gLow = m[2].trim().toLowerCase();
    const grpMap: Record<string, string> = {
      orcs: "오크",
      elves: "엘프",
      demons: "악마",
      humans: "인간",
      "humans and elves": "인간과 엘프",
      "certain monsters": "특정 몬스터",
      something: "무언가",
    };
    const grpKo = grpMap[gLow] || translateMonsterNameKo(m[2]);
    return `${grpKo}의 기척을 감지하고 있${past ? "었습니다" : "습니다"}.${formatAttrSourceTailKo(m[3])}`;
  }
  if ((m = s.match(/^You (are|were) polymorphed into (?:a |an )?(.+?)(?: in (.+?) form)?(?:\s*\(\d+\))?\.$/i))) {
    const past = m[1].toLowerCase() === "were";
    const monKo = translateMonsterNameKo(m[2]);
    const formPrefix = m[3] ? `${translateMonsterNameKo(m[3])} 모습의 ` : "";
    return `${formPrefix}${withJosa(monKo, "으로/로")} 변신한 상태${past ? "였습니다." : "입니다."}`;
  }

  // Wounded legs & slippery fingers/gloves
  if ((m = s.match(/^You (have|had) a wounded (left|right) (.+)\.$/i))) {
    const past = m[1].toLowerCase() === "had";
    const side = m[2].toLowerCase() === "left" ? "왼쪽" : "오른쪽";
    return `${side} ${translateBodyPartKo(m[3])}에 부상을 입${past ? "은 상태였습니다." : "었습니다."}`;
  }
  if ((m = s.match(/^You (have|had) wounded (.+)\.$/i))) {
    const past = m[1].toLowerCase() === "had";
    return `${translateBodyPartKo(m[2])}에 부상을 입${past ? "은 상태였습니다." : "었습니다."}`;
  }
  if ((m = s.match(/^You (have|had) slippery (.+?)(?:\s*\(\d+\))?\.$/i))) {
    const past = m[1].toLowerCase() === "had";
    const rawPart = m[2].trim();
    const itemPart = translateItemNameKo(rawPart);
    const partKo = /[\uAC00-\uD7A3]/.test(itemPart) ? itemPart : translateBodyPartKo(rawPart);
    return `${withJosa(partKo, "이/가")} 미끄러운 상태${past ? "였습니다." : "입니다."}`;
  }

  // Skills & weapon wielding (must run before generic ATTR_BE_KO and generic "wielding")
  if ((m = s.match(/^You (are|were) (unskilled|skilled|basic|expert|master|grand master|grand-master) in (.+?)(?: and (can enhance|could have enhanced) that)?\.$/i))) {
    const past = m[1].toLowerCase() === "were";
    const lvlKo = SKILL_LVL_KO[m[2].toLowerCase()] || m[2];
    const enh = m[4] ? (past ? " (향상 가능했음)" : " (향상 가능)") : "";
    return `${translateSkillNameKo(m[3])} 숙련도가 ${lvlKo} 단계${past ? "였습니다" : "입니다"}.${enh}`;
  }
  if ((m = s.match(/^You (have|had) (no|unskilled|basic|skilled|expert|master|grand master|grand-master) skill with (.+?)(?: and (can enhance|could have enhanced) that)?\.$/i))) {
    const past = m[1].toLowerCase() === "had";
    const skillKo = translateSkillNameKo(m[3]);
    if (m[2].toLowerCase() === "no") {
      return `${skillKo} 숙련도가 없${past ? "었습니다." : "습니다."}`;
    }
    const lvlKo = SKILL_LVL_KO[m[2].toLowerCase()] || m[2];
    const enh = m[4] ? (past ? " (향상 가능했음)" : " (향상 가능)") : "";
    return `${skillKo} 숙련도가 ${lvlKo} 단계${past ? "였습니다" : "입니다"}.${enh}`;
  }
  if ((m = s.match(/^You (are|were) wielding two weapons at once\.$/i))) {
    const past = m[1].toLowerCase() === "were";
    return `양손에 무기를 하나씩 들고 있${past ? "었습니다." : "습니다."}`;
  }
  if ((m = s.match(/^You (?:are|were) wielding (.+)\.$/i))) {
    return `장착 무기: ${translateItemNameKo(m[1])}`;
  }

  // Item elemental protection
  if ((m = s.match(new RegExp(`^Your items (are|were) (somewhat )?protected from (fire|cold|disintegration|electric shocks|acid)${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "were";
    const sw = m[2] ? "어느 정도 " : "";
    const elMap: Record<string, string> = {
      fire: "화염",
      cold: "냉기",
      disintegration: "분해",
      "electric shocks": "전격",
      acid: "산성",
    };
    const elKo = elMap[m[3].toLowerCase()] || m[3];
    return `소지품이 ${withJosa(elKo, "으로/로")}부터 ${sw}보호받고 있${past ? "었습니다" : "습니다"}.${formatAttrSourceTailKo(m[4])}`;
  }

  // Divine protection defense bonus & bones level encounters (insight.c)
  if (
    (m = s.match(
      /^You (have|had) (?:a )?(?:tiny|slight|small|medium|moderate|large|big|huge|great|tremendous|extraordinary|significant)\s+defense bonus\s*\(([+-]?\d+)\)\.$/i,
    ))
  ) {
    const past = m[1].toLowerCase() === "had";
    return `신성 보호 방어 보너스 (${m[2]})를 받${past ? "았습니다." : "고 있습니다."}`;
  }
  if (/^You (?:didn't|did not|have not|haven't) encounter(?:ed)? any bones levels\.$/i.test(s)) {
    return "유골 층을 마주친 적이 없습니다.";
  }
  if ((m = s.match(/^You (?:have )?encountered (\d+) bones levels?\.$/i))) {
    return `유골 층을 ${m[1]}회 마주쳤습니다.`;
  }

  // Standalone verb intrinsics & luck/prayer/mortality lines
  if ((m = s.match(new RegExp(`^You (resist|resisted) hallucinations${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "resisted";
    return `환각에 저항${past ? "했습니다" : "합니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(new RegExp(`^You (see|saw) invisible${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "saw";
    return `투명한 존재를 볼 수 있${past ? "었습니다" : "습니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(/^You (will see|would see|would have seen) invisible (?:when|if) not blind\.$/i))) {
    const past = m[1].toLowerCase() === "would have seen";
    return past
      ? "실명 상태가 아니었다면 투명한 존재를 볼 수 있었습니다."
      : "실명 상태가 아니면 투명한 존재를 볼 수 있습니다.";
  }
  if ((m = s.match(/^You (will confuse|would have confused) monsters when hitting them(?:\s*\([^)]+\))?\.$/i))) {
    const past = m[1].toLowerCase() === "would have confused";
    return past
      ? "몬스터를 공격할 때 혼란에 빠뜨릴 수 있었습니다."
      : "몬스터를 공격할 때 혼란에 빠뜨립니다.";
  }
  if ((m = s.match(new RegExp(`^You (aggravate|aggravated) monsters${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "aggravated";
    return `몬스터들을 자극해 화나게 만들${past ? "었습니다" : "니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(new RegExp(`^You (cause|caused) conflict${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "caused";
    return `주변에 분쟁을 일으${past ? "켰습니다" : "킵니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(new RegExp(`^You (regenerate|regenerated)${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "regenerated";
    return `체력이 빠르게 재생${past ? "되었습니다" : "됩니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(new RegExp(`^You (take|took) (reduced|half) (physical|spell|poison gas) damage${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "took";
    const kindMap: Record<string, string> = { physical: "물리", spell: "주문", "poison gas": "독가스" };
    const kindKo = kindMap[m[3].toLowerCase()] || m[3];
    const amt = m[2].toLowerCase() === "half" ? "절반만" : "적게";
    return `${kindKo} 피해를 ${amt} 받${past ? "았습니다" : "습니다"}.${formatAttrSourceTailKo(m[4])}`;
  }
  if ((m = s.match(/^Your life (will be|would have been) saved\.$/i))) {
    const past = m[1].toLowerCase() === "would have been";
    return past ? "죽음에 이르러도 생명이 구원될 예정이었습니다." : "죽음에 이르러도 생명이 구원됩니다.";
  }
  if ((m = s.match(/^(Good|Bad) luck (does|did) not time out for you\.$/i))) {
    const past = m[2].toLowerCase() === "did";
    if (m[1].toLowerCase() === "good") {
      return `행운이 시간이 지나도 줄어들지 않${past ? "았습니다." : "습니다."}`;
    }
    return `불운이 시간이 지나도 사라지지 않${past ? "았습니다." : "습니다."}`;
  }
  if ((m = s.match(/^(.+?) (is|was) (very |extremely )?angry with you(?:\s*\(\d+\))?\.$/i))) {
    const past = m[2].toLowerCase() === "was";
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    const mod = (m[3] || "").trim().toLowerCase();
    const deg = mod === "extremely" ? "극도로 분노해" : mod === "very" ? "매우 화나" : "화나";
    return `${withJosa(deity, "이/가")} 당신에게 ${deg} 있${past ? "었습니다." : "습니다."}`;
  }
  if (/^You survived\.$/i.test(s)) return "살아남았습니다.";
  if ((m = s.match(/^You survived after being killed (once|twice|thrice|\d+ times?)\.$/i))) {
    return `${parseNTimesKo(m[1])} 죽음을 겪고도 살아남았습니다.`;
  }
  if ((m = s.match(/^You have been killed (once|twice|thrice|\d+ times?)\.$/i))) {
    return `${parseNTimesKo(m[1])} 사망한 적이 있습니다.`;
  }
  if ((m = s.match(/^You (?:are|were) dead \((\d+)(?:st|nd|rd|th) time!\)\.$/i))) {
    return `사망했습니다 (${m[1]}번째).`;
  }
  if (/^You turned into stone\.$/i.test(s)) return "돌로 굳어 석화되었습니다.";
  if (/^You turned into slime\.$/i.test(s)) return "슬라임으로 변해 버렸습니다.";
  if (/^You died from strangulation\.$/i.test(s)) return "질식으로 사망했습니다.";
  if (/^You died from terminal illness\.$/i.test(s)) return "치명적인 질병으로 사망했습니다.";
  if (/^You died from food poisoning\.$/i.test(s)) return "식중독으로 사망했습니다.";
  if ((m = s.match(new RegExp(`^You (fumble|fumbled)${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "fumbled";
    return `자주 발을 헛디디거나 물건을 떨어뜨${past ? "렸습니다" : "립니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(new RegExp(`^You (fall|fell) asleep uncontrollably${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "fell";
    return `갑작스럽게 잠에 빠져${past ? "들었습니다" : "듭니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(new RegExp(`^You (hunger|hungered) rapidly${ATTR_SRC_OPT}\\.$`, "i")))) {
    const past = m[1].toLowerCase() === "hungered";
    return `빠르게 배가 고파${past ? "졌습니다" : "집니다"}.${formatAttrSourceTailKo(m[2])}`;
  }
  if ((m = s.match(/^You (do|did) not wear any armor\.$/i))) {
    return `갑옷을 전혀 입지 않${m[1].toLowerCase() === "did" ? "았습니다." : "습니다."}`;
  }

  // Table-driven You {are|were|have|had|can|could} <attr>[ <source>].
  if ((m = s.match(ATTR_BE_NEG_RE))) {
    const past = m[1].toLowerCase() === "weren't";
    const hit = lookupAttrWithSource(ATTR_BE_KO, `not ${m[2]}`, past);
    if (hit) return hit;
  }
  if ((m = s.match(ATTR_BE_LOOKUP_RE))) {
    const past = m[1].toLowerCase() === "were";
    const hit = lookupAttrWithSource(ATTR_BE_KO, `${m[2] ? "not " : ""}${m[3]}`, past);
    if (hit) return hit;
  }
  if ((m = s.match(ATTR_HAVE_LOOKUP_RE))) {
    const past = m[1].toLowerCase() === "had";
    const hit = lookupAttrWithSource(ATTR_HAVE_KO, m[2], past);
    if (hit) return hit;
  }
  if ((m = s.match(ATTR_CAN_LOOKUP_RE))) {
    const verb = m[1].toLowerCase();
    const past = verb === "could" || verb === "couldn't";
    const neg = verb === "can't" || verb === "couldn't" || verb === "cannot";
    const hit = lookupAttrWithSource(ATTR_CAN_KO, `${neg ? "not " : ""}${m[2]}`, past);
    if (hit) return hit;
  }

  return translateEngineMessageKo(s);
}

const DEATH_KILLER_PHRASES_KO: Readonly<Record<string, string>> = {
  "falling rock": "떨어지는 낙석",
  "rolling boulder": "굴러온 바위",
  "boulder": "바위",
  "dart": "다트",
  "little dart": "작은 다트",
  "poisoned dart": "독 다트",
  "arrow": "화살",
  "poisoned arrow": "독화살",
  "bear trap": "곰 덫",
  "land mine": "지뢰",
  "trap": "함정",
  "pit": "구덩이",
  "spiked pit": "가시 구덩이",
  "falling into a pit": "구덩이 추락",
  "falling into a spiked pit": "가시 구덩이 추락",
  "falling down the stairs": "계단 추락",
  "falling down a flight of stairs": "계단 추락",
  "falling into a chasm": "심연 추락",
  "death ray": "죽음의 광선",
  "magic missile": "마법 화살",
  "bolt of fire": "화염 광선",
  "bolt of cold": "냉기 광선",
  "bolt of lightning": "전격 광선",
  "fireball": "화염구",
  "cone of cold": "냉기 원뿔",
  "finger of death": "죽음의 손가락",
  "blast of fire": "화염 폭발",
  "blast of frost": "냉기 폭발",
  "blast of cold": "냉기 폭발",
  "blast of lightning": "전격 폭발",
  "blast of acid": "산성 폭발",
  "blast of disintegration": "분해 광선",
  "blast of poison gas": "독가스 폭발",
  "blast of sleep gas": "수면 가스",
  "blast of missiles": "마법 화살 세례",
  "wide-angle disintegration beam": "광역 분해 광선",
  "lethal dose of poison": "치사량의 독",
  "poison": "독",
  "system shock": "전신 쇼크",
  "brainlessness": "뇌 기능 상실",
  "exhaustion": "극심한 탈진",
  "starvation": "극심한 굶주림",
  "life drainage": "생명력 고갈",
  "self-immolation": "분신",
  "contaminated water": "오염된 물",
  "boiling water": "끓는 물",
  "molten lava": "용암",
  "lava": "용암",
  "acid": "산성액",
  "gas cloud": "가스 구름",
  "poisonous cloud": "독구름",
  "vapor cloud": "수증기 구름",
  "explosion": "폭발",
  "scroll of earth": "대지의 두루마리 낙석",
  "scroll of fire": "화염의 두루마리 폭발",
  "wand": "마법봉 폭발",
  "very rich meal": "기름진 진수성찬",
  "quick snack": "급하게 삼킨 간식",
  "rotten lump of royal jelly": "상한 로열 젤리",
  "deep water": "깊은 물",
  "water": "물",
  "trickery": "속임수",
  "cadaver": "시체",
  "burning": "화염",
  "electrocution": "감전",
  "poisoned spike": "독이 묻은 가시",
};

function translateKillerEntityKo(raw: string): string {
  const clean = raw.trim().replace(/\.+$/, "").trim();
  const bare = clean.replace(/^(?:a|an|the)\s+/i, "").trim();
  const low = bare.toLowerCase();
  if (DEATH_KILLER_PHRASES_KO[low]) return DEATH_KILLER_PHRASES_KO[low];

  let m: RegExpMatchArray | null;
  if ((m = bare.match(/^wrath of (.+)$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${deity}의 분노`;
  }
  if ((m = bare.match(/^bolt of lightning from (.+)$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${deity}의 번개`;
  }
  if ((m = bare.match(/^(?:contact-poisoned|poisoned)\s+(.+)$/i))) {
    return `독이 묻은 ${translateKillerEntityKo(m[1])}`;
  }
  if ((m = bare.match(/^exploding\s+(.+)$/i))) {
    return `폭발한 ${translateKillerEntityKo(m[1])}`;
  }
  if ((m = bare.match(/^kicking\s+(?:a |an |the )?(.+?)(\s+barefoot)?$/i))) {
    const bareNote = m[2] ? "맨발로 " : "";
    return `${bareNote}${withJosa(translateKillerEntityKo(m[1]), "을/를")} 걷어찬 충격`;
  }
  if ((m = bare.match(/^bumping into\s+(?:a |an |the )?(.+)$/i))) {
    return `${translateKillerEntityKo(m[1])}에 부딪힌 충격`;
  }
  if ((m = bare.match(/^(?:eating|tasting)\s+(?:a |an |the )?(.+?)(?:\s+meat)?$/i))) {
    const what = translateKillerEntityKo(m[1]);
    return /meat$/i.test(bare) ? `${what} 고기를 맛본 것` : `${withJosa(what, "을/를")} 먹은 것`;
  }
  if ((m = bare.match(/^drinking\s+(?:a |an |the )?(.+)$/i))) {
    return `${withJosa(translateItemNameKo(m[1]), "을/를")} 마신 것`;
  }
  if ((m = bare.match(/^touching\s+(?:a |an |the )?(.+)$/i))) {
    return `${withJosa(translateKillerEntityKo(m[1]), "을/를")} 만진 것`;
  }
  if ((m = bare.match(/^(.+?)'s ghost$/i))) {
    return `${m[1]}의 유령`;
  }
  if ((m = bare.match(/^(.+?)\s+(?:called|named)\s+(.+)$/i))) {
    return `${translateMonsterNameKo(m[1])} (${m[2].trim()})`;
  }

  const mon = translateMonsterNameKo(bare);
  if (/[\uAC00-\uD7A3]/.test(mon)) return mon;
  const item = translateItemNameKo(bare);
  if (/[\uAC00-\uD7A3]/.test(item)) return item;
  const terr = translateTerrainNameKo(bare);
  if (/[\uAC00-\uD7A3]/.test(terr)) return terr;
  return bare;
}

export function translateDeathCauseKo(raw: string): string {
  let s = (raw || "").trim();
  if (!s) return s;

  // Extract optional endgame suffix (" (with the Amulet)", " (in celestial disgrace)", " (with a fake Amulet)")
  let tailKo = "";
  const tailM = s.match(/\s*\((with the Amulet|in celestial disgrace|with a fake Amulet)\)\.?$/i);
  if (tailM) {
    const tLow = tailM[1].toLowerCase();
    tailKo =
      tLow === "with the amulet"
        ? " (아뮬렛 소지)"
        : tLow === "in celestial disgrace"
          ? " (천상의 불명예)"
          : " (가짜 아뮬렛 소지)";
    s = s.slice(0, tailM.index).trim();
  }

  const isKillerMonster = (rawEntity: string): boolean => {
    const bare = rawEntity.replace(/^(?:a|an|the)\s+/i, "").trim();
    if (
      DEATH_KILLER_PHRASES_KO[bare.toLowerCase()] ||
      /^(?:wrath of|bolt of|exploding|kicking|bumping into|eating|tasting|drinking|touching)\b|\bcorpse$/i.test(bare)
    ) {
      return false;
    }
    return /[\uAC00-\uD7A3]/.test(translateMonsterNameKo(bare));
  };

  let m: RegExpMatchArray | null;
  if (/ascend(?:ed)? to the status of demigod/i.test(s)) {
    return `반신의 경지에 올라 불멸의 영광을 이루었습니다!${tailKo}`;
  }
  if (/^ascended\.?$/i.test(s)) {
    return `반신의 경지에 올라 승천했습니다!${tailKo}`;
  }
  if (/^escaped(?:\s+the\s+dungeon)?\.?$/i.test(s)) {
    return `던전에서 무사히 탈출했습니다.${tailKo}`;
  }
  if (/^quit while already on Charon's boat\.?$/i.test(s)) {
    return `죽음의 문턱에서 모험을 포기했습니다.${tailKo}`;
  }
  if (/^quit\.?$/i.test(s)) {
    return `모험을 스스로 포기했습니다.${tailKo}`;
  }
  if (/^(?:died|you die)\.{0,3}$/i.test(s)) {
    return `사망${tailKo}`;
  }
  if (/^choked\.?$/i.test(s)) {
    return `음식에 목이 막혀 질식사${tailKo}`;
  }
  if ((m = s.match(/^choked on (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 목이 막혀 질식사${tailKo}`;
  }
  if (/^drowning\.?$/i.test(s)) {
    return `익사${tailKo}`;
  }
  if ((m = s.match(/^drowned in (?:a |an |the )?(.+?)(?: by (?:a |an |the )?(.+))?\.?$/i))) {
    const place = translateKillerEntityKo(m[1]);
    return m[2]
      ? `${translateKillerEntityKo(m[2])}에게 끌려 ${place}에 빠져 익사${tailKo}`
      : `${place}에 빠져 익사${tailKo}`;
  }
  if (/^burning\.?$/i.test(s)) {
    return `화염에 불타 사망${tailKo}`;
  }
  if ((m = s.match(/^burned by (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 불타 사망${tailKo}`;
  }
  if ((m = s.match(/^frozen by (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}의 냉기에 얼어 사망${tailKo}`;
  }
  if ((m = s.match(/^electrocuted by (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 감전되어 사망${tailKo}`;
  }
  if ((m = s.match(/^strangled by (?:a |an |the )?(.+?)\.?$/i))) {
    const particle = isKillerMonster(m[1]) ? "에게" : "에";
    return `${translateKillerEntityKo(m[1])}${particle} 목이 졸려 질식사${tailKo}`;
  }
  if ((m = s.match(/^dissolved in (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 녹아 사망${tailKo}`;
  }
  if (/^dissolving under the heat and pressure\.?$/i.test(s)) {
    return `용암의 열기와 압력에 녹아 사망${tailKo}`;
  }
  if (/^crushed\.?$/i.test(s)) {
    return `압사${tailKo}`;
  }
  if ((m = s.match(/^crushed(?: to death)? by (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 깔려 압사${tailKo}`;
  }
  if (/^turned into slime\.?$/i.test(s)) {
    return `슬라임으로 변해 사망${tailKo}`;
  }
  if (/^genocided\.?$/i.test(s)) {
    return `종족 멸종으로 소멸${tailKo}`;
  }
  if (/^panic\.?$/i.test(s)) {
    return `엔진 오류로 비정상 종료${tailKo}`;
  }
  if (/^trickery\.?$/i.test(s)) {
    return `속임수로 사망${tailKo}`;
  }
  if ((m = s.match(/^(?:shot|zapped) (?:him|her|your)self with (?:a |an |the )?(.+?)\.?$/i))) {
    return `스스로 ${translateKillerEntityKo(m[1])}에 맞아 사망${tailKo}`;
  }
  if ((m = s.match(/^caught (?:him|her|your)self in (?:his|her|your) own (.+?)\.?$/i))) {
    return `자신의 ${translateKillerEntityKo(m[1])}에 휘말려 사망${tailKo}`;
  }
  if ((m = s.match(/^fell (?:into|onto|down) (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 추락해 사망${tailKo}`;
  }
  if ((m = s.match(/^unwisely ate the (brain|body) of (?:a |an |the )?(.+?)\.?$/i))) {
    const part = m[1].toLowerCase() === "brain" ? "뇌" : "시체";
    return `${translateKillerEntityKo(m[2])}의 ${part}를 먹었다가 사망${tailKo}`;
  }
  if ((m = s.match(/^slipped while mounting (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}에 올라타다 미끄러져 사망${tailKo}`;
  }
  if ((m = s.match(/^poisoned by (?:a |an |the )?(.+?)\.?$/i))) {
    return `${translateKillerEntityKo(m[1])}의 독에 중독되어 사망${tailKo}`;
  }
  if ((m = s.match(/^killed by (?:a |an |the )?(.+?)(?:, while (.+))?\.?$/i))) {
    const killerKo = translateKillerEntityKo(m[1]);
    const suffix = isKillerMonster(m[1]) ? `${killerKo}에게 사망` : `${withJosa(killerKo, "으로/로")} 사망`;
    if (m[2]) {
      const cleanState = m[2].replace(/\.+$/, "").trim().toLowerCase();
      const stateMap: Record<string, string> = {
        paralyzed: "마비된 상태에서",
        helpless: "무방비 상태에서",
        sleeping: "잠든 상태에서",
        frozen: "얼어붙은 상태에서",
        fainted: "기절한 상태에서",
        blind: "실명 상태에서",
        confused: "혼란 상태에서",
        stunned: "기절 상태에서",
      };
      const st = stateMap[cleanState] || `${cleanState} 상태에서`;
      return `${st} ${suffix}${tailKo}`;
    }
    return `${suffix}${tailKo}`;
  }
  if ((m = s.match(/^petrified by tasting (?:a |an |the )?(.+?)\s+meat\.?$/i))) {
    return `${translateMonsterNameKo(m[1])} 고기를 맛보다 석화되어 사망${tailKo}`;
  }
  if ((m = s.match(/^petrified by (?:a |an |the )?(.+?)\.?$/i))) {
    const killerKo = translateKillerEntityKo(m[1]);
    return isKillerMonster(m[1])
      ? `${killerKo}에게 석화${tailKo}`
      : `${withJosa(killerKo, "으로/로")} 석화${tailKo}`;
  }
  if (/^you turn(?:ed)? to stone\.?$/i.test(s) || /turned to stone/i.test(s)) {
    return `돌로 굳어 석화${tailKo}`;
  }
  if (/starvation|starved/i.test(s)) {
    return `극심한 굶주림으로 사망${tailKo}`;
  }
  if (/poisoned/i.test(s)) {
    return `독에 중독되어 사망${tailKo}`;
  }
  if (/drowned/i.test(s)) {
    return `익사${tailKo}`;
  }
  if (/burned|lava/i.test(s)) {
    return `화염과 용암에 삼켜져 사망${tailKo}`;
  }
  if (/perished in the dungeons of doom/i.test(s)) {
    return `운명의 던전에서 쓰러짐${tailKo}`;
  }
  const msgFallback = translateEngineMessageKo(s);
  return `${msgFallback}${tailKo}`;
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
    "voluntary challenges:": "자발적 수행 기록:",
    "achievement:": "업적:",
    "achievements:": "업적:",
    "you have followed no conducts.": "유지 중인 자발적 수행 기록이 없습니다.",
    "character rerolling was not enabled.": "캐릭터 다시 굴리기 기능이 비활성화되어 있었습니다.",
    "your character was not rerolled.": "캐릭터를 다시 굴리지 않았습니다.",
    "you have used no wishes.": "소원을 한 번도 사용하지 않았습니다 (무소원).",
    "you have not made any wishes.": "소원을 한 번도 사용하지 않았습니다 (무소원).",
    "you have not genocided any monsters.": "몬스터를 멸종시킨 적이 없습니다 (무멸종).",
    "you reached the quest.": "직업 퀘스트에 도달했습니다.",
    "you completed your quest.": "직업 퀘스트를 완료했습니다.",
    "you reached the castle.": "성채에 도달했습니다.",
    "you performed the invocation ritual.": "소환 의식을 완료했습니다.",
    "you entered the elemental planes.": "원소의 차원에 진입했습니다.",
    "you entered the astral plane.": "아스트랄 차원에 진입했습니다.",
    "you ascended!": "반신의 경지에 승천했습니다!",
  };
  const low = s.toLowerCase();
  if (exact[low]) return exact[low];
  if (PACK_EXACT_KO[low]) return PACK_EXACT_KO[low];

  let m: RegExpMatchArray | null;
  // Rerolling
  if ((m = s.match(/^Your character was rerolled (once|twice|thrice|\d+ times?)\.$/i))) {
    return `캐릭터를 ${parseNTimesKo(m[1])} 다시 굴렸습니다.`;
  }

  // Voluntary conducts (present + past tense)
  if (/^Achievements?:?$/i.test(s)) return "업적";
  if (/^Voluntary (?:Conducts?|Challenges?):?$/i.test(s)) return "수행 기록";
  if (/^You (?:have been|were) blind from birth\.$/i.test(s)) return "태어날 때부터 실명 상태를 유지했습니다.";
  if (/^You (?:have been|were) deaf from birth\.$/i.test(s)) return "태어날 때부터 청각 상실 상태를 유지했습니다.";
  if ((m = s.match(/^You (are|started|started out) without possessions\.$/i))) {
    return m[1].toLowerCase() === "are"
      ? "소지품 없이 모험을 이어가고 있습니다."
      : "소지품 없이 모험을 시작했습니다.";
  }
  if (/^You (?:have been|were) faithfully nudist\.$/i.test(s)) return "갑옷이나 옷 없이 맨몸 수행을 지켰습니다.";
  if (/^You (?:have been|were) a nudist\.$/i.test(s)) return "갑옷이나 옷을 입지 않고 모험했습니다.";
  if (/^You (?:have gone|went) without food\.$/i.test(s)) return "음식을 전혀 먹지 않고 버텼습니다 (금식).";
  if (/^You (?:have )?followed a strict vegan diet\.$/i.test(s)) return "엄격한 비건 식단을 유지했습니다.";
  if (/^You (?:have been|were) (?:a )?vegetarian\.$/i.test(s)) return "채식주의를 유지했습니다.";
  if (/^You (?:have been|were) an atheist\.$/i.test(s)) return "신을 믿거나 기도하지 않았습니다 (무신론).";
  if (/^You (?:have )?never hit with a wielded weapon\.$/i.test(s)) return "장착한 무기로 한 번도 공격하지 않았습니다 (무기 미사용).";
  if ((m = s.match(/^You (?:have )?hit with a wielded weapon (\d+) times?\.$/i))) return `장착한 무기로 ${m[1]}회 공격했습니다.`;
  if (/^You (?:have been|were) a pacifist\.$/i.test(s)) return "몬스터를 직접 죽이지 않았습니다 (평화주의).";
  if (/^You (?:have been|were) illiterate\.$/i.test(s)) return "두루마리나 마법서를 읽지 않았습니다 (문맹).";
  if ((m = s.match(/^You (?:have )?read items or engraved (\d+) times?\.$/i))) return `아이템을 읽거나 글씨를 ${m[1]}회 새겼습니다.`;
  if (/^You (?:have )?never had a pet\.$/i.test(s)) return "동료를 한 번도 데리고 다니지 않았습니다 (무동료).";
  if (/^You (?:have )?never genocided any monsters\.$/i.test(s)) return "몬스터를 멸종시킨 적이 없습니다 (무멸종).";
  if ((m = s.match(/^You (?:have )?genocided (\d+) (?:species|type)s? of monsters?\.$/i))) return `몬스터 ${m[1]}종을 멸종시켰습니다.`;
  if (/^You (?:have )?never polymorphed an object\.$/i.test(s)) return "아이템을 변이시킨 적이 없습니다 (물체 변이 금지).";
  if ((m = s.match(/^You (?:have )?polymorphed (\d+) items?\.$/i))) return `아이템 ${m[1]}개를 변이시켰습니다.`;
  if (/^You (?:have )?never changed form\.$/i.test(s)) return "몸을 변신시킨 적이 없습니다 (자가 변이 금지).";
  if ((m = s.match(/^You (?:have )?(?:changed form|been polymorphed) (\d+) times?\.$/i))) return `${m[1]}회 변신했습니다.`;
  if (/^You (?:have )?attempted no wishes\.$/i.test(s)) return "소원을 한 번도 시도하지 않았습니다 (무소원).";
  if ((m = s.match(/^You (?:have )?attempted (\d+) wish(?:es)?(?:\s*\((all |both |\d+ )?for (?:an artifact|artifacts)\))?(?:,\s*(\d+) failed wish(?:es)?)?\.$/i))) {
    const parts: string[] = [];
    if (m[2] !== undefined || /\bfor (?:an artifact|artifacts)\)/i.test(s)) {
      const aSpec = (m[2] || "").trim().toLowerCase();
      parts.push(
        aSpec === "all" || aSpec === "both"
          ? "모두 유물 소원"
          : /^\d+$/.test(aSpec)
            ? `유물 ${aSpec}회`
            : "유물 소원"
      );
    }
    if (m[3]) parts.push(`실패 ${m[3]}회`);
    const extra = parts.length > 0 ? ` (${parts.join(", ")})` : "";
    return `소원을 ${m[1]}회 시도했습니다${extra}.`;
  }
  if ((m = s.match(/^You (?:have )?(?:used|made) (\d+) wish(?:es)?\.$/i))) return `소원을 ${m[1]}회 사용했습니다.`;
  if (/^You (?:have not wished|haven't wished|did not wish|didn't wish) for any artifacts\.$/i.test(s)) {
    return "유물을 소원으로 빌지 않았습니다 (유물 소원 금지).";
  }
  if (/^You (?:have not violated|haven't violated|did not violate|didn't violate) any of the special Sokoban rules\.$/i.test(s)) {
    return "소코반 특수 규칙을 한 번도 위반하지 않았습니다.";
  }
  if ((m = s.match(/^You (?:have )?violated the special Sokoban rules (once|twice|thrice|\d+ times?)\.$/i))) {
    return `소코반 특수 규칙을 ${parseNTimesKo(m[1])} 위반했습니다.`;
  }

  // All 24 Achievements (insight.c show_achievements, present + past tense)
  if ((m = s.match(/^You (are exploring|explored) without being able to see\.$/i))) {
    return m[1].toLowerCase() === "explored"
      ? "앞을 보지 못한 채 던전을 탐험했습니다."
      : "앞을 보지 못한 채 던전을 탐험하고 있습니다.";
  }
  if (/^You (?:have gone|went) without any armor\.$/i.test(s)) return "갑옷을 전혀 입지 않고 모험했습니다.";
  if (/^You (?:have )?entered the Gnomish Mines\.$/i.test(s)) return "노움 광산에 진입했습니다.";
  if (/^You (?:have )?entered Minetown\.$/i.test(s)) return "광산 마을에 진입했습니다.";
  if (/^You (?:have )?entered a shop\.$/i.test(s)) return "상점에 방문했습니다.";
  if (/^You (?:have )?entered a temple\.$/i.test(s)) return "신전에 진입했습니다.";
  if (/^You (?:have )?consulted the Oracle of Delphi\.$/i.test(s)) return "델파이의 신탁에게 조언을 구했습니다.";
  if (/^You (?:have )?read from a Discworld novel\.$/i.test(s)) return "디스크월드 소설을 읽었습니다.";
  if (/^You (?:have )?entered Sokoban\.$/i.test(s)) return "소코반에 진입했습니다.";
  if (/^You (?:have )?completed Sokoban\.$/i.test(s)) return "소코반을 완수했습니다.";
  if (/^You (?:have )?completed the Gnomish Mines\.$/i.test(s)) return "노움 광산을 정복했습니다.";
  if (/^You (?:have )?entered the Big Room\.$/i.test(s)) return "거대한 방에 진입했습니다.";
  if (/^You (?:have )?defeated Medusa\.$/i.test(s)) return "메두사를 쓰러뜨렸습니다.";
  if (/^You (?:have )?learned the tune to open and close the Castle's drawbridge\.$/i.test(s)) {
    return "성채의 도개교를 여닫는 선율을 익혔습니다.";
  }
  if (/^You (?:have )?entered Gehennom\.$/i.test(s)) return "게헤놈에 진입했습니다.";
  if (/^You (?:have )?gained access to Moloch's Sanctum\.$/i.test(s)) return "몰로크의 성소에 진입할 길을 열었습니다.";
  if (/^You (?:have )?reached the Elemental Planes\.$/i.test(s)) return "원소의 차원에 도달했습니다.";
  if (/^You (?:have )?reached the Astral Plane\.$/i.test(s)) return "아스트랄 차원에 도달했습니다.";
  if ((m = s.match(/^You (?:have )?attained the rank of (.+)\.$/i))) {
    const rankKo = RANK_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${rankKo} 칭호를 얻었습니다.`;
  }
  if ((m = s.match(/^You (have handled|handled|have|had|obtained) the (Bell of Opening|Candelabrum of Invocation|Book of the Dead)\.$/i))) {
    const itemMap: Record<string, string> = {
      "bell of opening": "개방의 종",
      "candelabrum of invocation": "소환의 촛대",
      "book of the dead": "사자의 서",
    };
    const itemKo = withJosa(itemMap[m[2].toLowerCase()] || m[2], "을/를");
    const v = m[1].toLowerCase();
    if (v === "have") return `${itemKo} 소지하고 있습니다.`;
    if (v === "had") return `${itemKo} 소지했습니다.`;
    if (v === "obtained") return `${itemKo} 획득했습니다.`;
    return `${itemKo} 손에 넣은 적이 있습니다.`;
  }
  if ((m = s.match(/^You (have obtained|had obtained|obtained|delivered|have|had) the Amulet of Yendor\.$/i))) {
    const v = m[1].toLowerCase();
    if (v === "delivered") return "옌도르의 아뮬렛을 신께 바쳤습니다.";
    if (v === "have") return "옌도르의 아뮬렛을 소지하고 있습니다.";
    if (v === "had") return "옌도르의 아뮬렛을 소지했습니다.";
    return "옌도르의 아뮬렛을 손에 넣었습니다.";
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
    "astral plane": "아스트랄 차원",
    "the astral plane": "아스트랄 차원",
    "dungeon": "던전",
  };
  return map[s.toLowerCase()] || translateLevelDescKo(s);
}

export function translateOverviewLevelKo(raw: string): string {
  const s = (raw || "").trim();
  const planeHereM = s.match(/^(.+?):\s*<-\s*You (are|were) here\.?$/i);
  if (planeHereM) {
    const tag = planeHereM[2].toLowerCase() === "are" ? "현재 위치" : "마지막 위치";
    return `${translateLevelDescKo(planeHereM[1].trim())} · ← ${tag}`;
  }
  const bare = s.endsWith(":") ? s.slice(0, -1).trim() : s;
  const m = bare.match(/^Level\s+(\d+)(.*)$/i);
  if (m) {
    const rest = m[2].trim();
    return rest ? `지하 ${m[1]}층 (${translateLevelDescKo(rest.replace(/^\(|\)$/g, ""))})` : `지하 ${m[1]}층`;
  }
  const lvKo = translateLevelDescKo(bare);
  if (lvKo !== bare) return lvKo;
  const noteKo = translateOverviewNoteKo(bare);
  return noteKo !== bare ? noteKo : lvKo;
}

function translateOverviewClauseKo(rawClause: string): string {
  const s = (rawClause || "").trim().replace(/\.+$/, "").trim();
  if (!s) return "";
  const low = s.toLowerCase();
  const exact: Record<string, string> = {
    "you are here": "현재 위치",
    "<- you are here": "← 현재 위치",
    "you were here": "마지막 위치",
    "<- you were here": "← 마지막 위치",
    "final resting place for": "마지막 안식처",
    "solved": "퍼즐 완료",
    "the castle": "성채",
    "valley of the dead": "망자의 계곡",
    "moloch's sanctum": "몰로크의 성소",
    "an altar": "제단",
    "a altar": "제단",
    "altar": "제단",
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
    "scroll shop": "두루마리 상점",
    "a potion shop": "물약 상점",
    "potion shop": "물약 상점",
    "a weapon shop": "무기 상점",
    "weapon shop": "무기 상점",
    "an armor shop": "방어구 상점",
    "armor shop": "방어구 상점",
    "a tool shop": "도구 상점",
    "tool shop": "도구 상점",
    "a food shop": "식료품점",
    "food shop": "식료품점",
    "a vegetarian food shop": "채식 식료품점",
    "vegetarian food shop": "채식 식료품점",
    "a health food store": "건강 식료품점",
    "health food store": "건강 식료품점",
    "a wand shop": "마법봉 상점",
    "wand shop": "마법봉 상점",
    "a ring shop": "반지 상점",
    "ring shop": "반지 상점",
    "a bookstore": "마법서점",
    "bookstore": "마법서점",
    "a book shop": "마법서점",
    "book shop": "마법서점",
    "a gem shop": "보석상",
    "gem shop": "보석상",
    "a candle shop": "양초 상점",
    "candle shop": "양초 상점",
    "a lighting shop": "조명 도구점",
    "lighting shop": "조명 도구점",
    "a hardware store": "철물점",
    "hardware store": "철물점",
    "a used armor dealership": "중고 방어구점",
    "used armor dealership": "중고 방어구점",
    "a second-hand bookstore": "고서점",
    "second-hand bookstore": "고서점",
    "a liquor emporium": "주류 상점",
    "liquor emporium": "주류 상점",
    "an antique weapons outlet": "무기 상점",
    "antique weapons outlet": "무기 상점",
    "a delicatessen": "식료품점",
    "delicatessen": "식료품점",
    "jewelers": "보석상",
    "quality apparel and accessories": "고급 의류·도구점",
    "rare books": "희귀 마법서점",
    "a lighting store": "조명 도구점",
    "lighting store": "조명 도구점",
    "a deserted shop": "버려진 상점",
    "an abandoned shop": "버려진 상점",
    "magic portal": "마법 포털",
    "vibrating square": "진동하는 바닥",
    "bones": "유골층",
  };
  if (exact[low]) return exact[low];
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^a temple and an altar to (.+)$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${deity}의 신전 및 제단`;
  }
  if ((m = s.match(/^an? altar to (.+)$/i))) {
    const deity = DEITY_KO[m[1].trim().toLowerCase()] || m[1].trim();
    return `${deity}의 제단`;
  }
  if ((m = s.match(/^altar\s*\((lawful|neutral|chaotic|unaligned)\)$/i))) {
    const aMap: Record<string, string> = { lawful: "질서", neutral: "중립", chaotic: "혼돈", unaligned: "무소속" };
    return `${aMap[m[1].toLowerCase()]}의 제단`;
  }
  if ((m = s.match(/^(one way )?stairs (up|down) to (.+)$/i))) {
    const oneWay = m[1] ? "일방통행 " : "";
    const dir = m[2].toLowerCase() === "up" ? "올라가는 계단" : "내려가는 계단";
    return `${translateOverviewBranchKo(m[3])} 방면 ${oneWay}${dir}`;
  }
  if ((m = s.match(/^connection to (.+)$/i))) {
    return `${translateOverviewBranchKo(m[1])} 연결 통로`;
  }
  if ((m = s.match(/^the castle \(play notes "([^"]+)" to open or close drawbridge\)$/i))) {
    return `성채 (도개교 선율: "${m[1]}")`;
  }
  if ((m = s.match(/^(?:magic )?portal to (.+)$/i))) {
    return `${translateOverviewBranchKo(m[1])} 방면 포털`;
  }
  if ((m = s.match(/^(summoned|given quest) by (?:the )?(.+)$/i))) {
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
    const ldr = leaderMap[m[2].trim().toLowerCase()] || m[2].trim();
    return m[1].toLowerCase() === "given quest" ? `${ldr}에게 퀘스트를 부여받음` : `${ldr}의 소환을 받음`;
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
    const unit = m[2].toLowerCase() === "trees" ? "그루" : "곳";
    return `${nMap[m[2].toLowerCase()]} ${m[1]}${unit}`;
  }
  return translateTerrainNameKo(s);
}

export function translateOverviewNoteKo(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  const restM = s.match(/^you,\s+(.+?)\.?$/i);
  if (restM) {
    return `당신 · ${translateDeathCauseKo(restM[1])}`;
  }
  // Don't split "Stairs up to Sokoban, level 7." on the comma inside branch+level!
  if (/^stairs (?:up|down) to /i.test(s) || /^(?:magic )?portal to /i.test(s)) {
    return translateOverviewClauseKo(s);
  }
  const parts = s.split(/,\s*/).map(translateOverviewClauseKo).filter(Boolean);
  return parts.join(", ");
}
