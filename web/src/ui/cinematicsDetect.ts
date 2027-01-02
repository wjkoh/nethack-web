export interface TombstoneInfo {
  name: string;
  gold: string;
  causeLines: string[];
  year: string;
  dlvl?: string;
}

export function isPrologueWindow(title: string): boolean {
  const low = title.trim().toLowerCase();
  return low.startsWith("it is written in the book of") || low.startsWith("the book of ");
}

export function isTombstoneWindow(lines: ReadonlyArray<string>): boolean {
  const joined = lines.join("\n");
  return /\bREST\b/i.test(joined) && /\bIN\b/i.test(joined) && /\bPEACE\b/i.test(joined) && /[|/\\]/.test(joined);
}

export function isAscensionNarration(lines: ReadonlyArray<string>): boolean {
  const joined = lines.join(" ");
  return /ascend to the status of|grant thee the gift of immortality|invisible choir sings/i.test(joined);
}

function wrapStoneLines(text: string, maxChars = 22, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      if (lines.length >= maxLines) {
        cur = "";
        break;
      }
      cur = w;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

export function parseTombstoneData(
  rawLines: ReadonlyArray<string>,
  fallbackName: string,
  fallbackGold: number,
  fallbackCause: string,
  dlvl?: string
): TombstoneInfo {
  const inner: string[] = [];
  for (const line of rawLines) {
    const m = line.match(/\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const t = m[1].trim();
    if (!t || /^[-_*.\s]+$/.test(t) || /^(?:REST|IN|PEACE|IN\s+PEACE)$/i.test(t)) continue;
    inner.push(t);
  }

  let name = fallbackName;
  let gold = `${fallbackGold} Au`;
  let year = String(new Date().getFullYear());
  const causeParts: string[] = [];

  for (const t of inner) {
    if (/^\d+\s*Au$/i.test(t)) {
      gold = t;
    } else if (/^\d{4}$/.test(t)) {
      year = t;
    } else if (inner.indexOf(t) === 0 && !/killed|died|starv|quit|drown/i.test(t)) {
      name = t;
    } else {
      causeParts.push(t);
    }
  }

  const rawCause = causeParts.length > 0 ? causeParts.join(" ") : fallbackCause;
  const causeLines = wrapStoneLines(rawCause, 23, 3);

  return { name, gold, causeLines, year, dlvl };
}

export function resolveMorgueGold(pocketGold: number, tombstoneGoldText?: string): number {
  const base = Number.isFinite(pocketGold) && pocketGold > 0 ? Math.floor(pocketGold) : 0;
  if (!tombstoneGoldText) return base;
  const m = tombstoneGoldText.match(/(\d+)/);
  if (!m) return base;
  const parsed = Number.parseInt(m[1], 10);
  return Number.isFinite(parsed) && parsed > base ? parsed : base;
}
