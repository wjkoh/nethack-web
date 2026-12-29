/**
 * Frameless cinematic overlays for NetHack's mythic opening prologue ("Book of Tyr"...)
 * and bespoke carved granite SVG Tombstone Memorial replacing 1985 ASCII RIP art.
 */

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
  return /\bREST\b/i.test(joined) && /IN\s+PEACE/i.test(joined);
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
      cur = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

/**
 * Extract engraved lines from NetHack's ASCII RIP tombstone block, falling back
 * cleanly to live session telemetry if lines are abbreviated.
 */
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
    if (!t || /^[-_]+$/.test(t) || /^REST$/i.test(t) || /^IN\s+PEACE$/i.test(t)) continue;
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

/**
 * Build a crisp carved Gothic granite SVG Tombstone element with moonlight bevels,
 * chiseled inscription, weathered cracks, and pixel-garden base.
 */
export function buildCarvedTombstoneSvg(info: TombstoneInfo): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "tombstone-wrap";

  const causeSvg = info.causeLines
    .map(
      (line, i) =>
        `<text x="160" y="${198 + i * 19}" text-anchor="middle" fill="#c7d0df" font-family="Georgia, serif" font-size="13.5" font-style="italic">${escapeXml(line)}</text>`
    )
    .join("");

  const metaLine = info.dlvl ? `${info.dlvl} · ${info.gold} · ${info.year}` : `${info.gold} · ${info.year}`;

  wrap.innerHTML = `
  <svg class="tombstone-svg" viewBox="0 0 320 330" width="280" height="288" role="img" aria-label="Tombstone of ${escapeXml(info.name)}">
    <defs>
      <radialGradient id="moonGlow" cx="50%" cy="22%" r="65%">
        <stop offset="0%" stop-color="#9db8e6" stop-opacity="0.22" />
        <stop offset="65%" stop-color="#1b2438" stop-opacity="0.06" />
        <stop offset="100%" stop-color="#04060c" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="stoneFace" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#3c4659" />
        <stop offset="48%" stop-color="#272e3d" />
        <stop offset="100%" stop-color="#161b26" />
      </linearGradient>
      <linearGradient id="stoneSide" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#1f2533" />
        <stop offset="100%" stop-color="#0e121b" />
      </linearGradient>
    </defs>

    <!-- Atmospheric moonlight halo -->
    <ellipse cx="160" cy="145" rx="148" ry="132" fill="url(#moonGlow)" />

    <!-- Ground shadow -->
    <ellipse cx="160" cy="306" rx="122" ry="14" fill="#04060b" opacity="0.88" />

    <!-- 3D extruded stone thickness -->
    <path d="M 64 292 L 64 114 C 64 52 108 26 164 26 C 220 26 264 52 264 114 L 264 292 Z" fill="url(#stoneSide)" />

    <!-- Main carved granite arch -->
    <path d="M 56 292 L 56 112 C 56 50 100 24 156 24 C 212 24 256 50 256 112 L 256 292 Z"
          fill="url(#stoneFace)" stroke="#6d7c98" stroke-width="2" />

    <!-- Recessed inner arch trim -->
    <path d="M 70 282 L 70 116 C 70 64 108 40 156 40 C 204 40 242 64 242 116 L 242 282 Z"
          fill="none" stroke="#111622" stroke-width="2" />
    <path d="M 72 280 L 72 117 C 72 67 109 43 156 43 C 203 43 240 67 240 117 L 240 280 Z"
          fill="none" stroke="#8597b8" stroke-opacity="0.28" stroke-width="1" />

    <!-- Subtle weathered stone cracks -->
    <path d="M 222 72 L 210 88 L 214 96 L 204 106" fill="none" stroke="#0d111a" stroke-width="1.5" opacity="0.7" />
    <path d="M 74 228 L 88 236 L 94 246" fill="none" stroke="#0d111a" stroke-width="1.4" opacity="0.65" />

    <!-- Carved plinth base -->
    <rect x="40" y="286" width="240" height="18" rx="3" fill="#232a38" stroke="#5a6782" stroke-width="1.5" />
    <rect x="30" y="300" width="260" height="12" rx="3" fill="#171c26" stroke="#3c4659" stroke-width="1.2" />

    <!-- Ornamental cross / rune emblem -->
    <line x1="156" y1="62" x2="156" y2="84" stroke="#ffbe55" stroke-width="2" opacity="0.82" />
    <line x1="147" y1="71" x2="165" y2="71" stroke="#ffbe55" stroke-width="2" opacity="0.82" />

    <!-- Chiseled R.I.P. heading -->
    <text x="156" y="112" text-anchor="middle" fill="#ffbe55" font-family="Georgia, serif" font-size="16" font-weight="700" letter-spacing="5">R · I · P</text>
    <line x1="106" y1="124" x2="206" y2="124" stroke="#ffbe55" stroke-opacity="0.45" stroke-width="1" />

    <!-- Engraved Hero Name -->
    <text x="156" y="156" text-anchor="middle" fill="#f5efe2" font-family="Georgia, serif" font-size="21" font-weight="700">${escapeXml(info.name.slice(0, 20))}</text>

    <!-- Engraved Cause of Death -->
    ${causeSvg}

    <!-- Gold & Year footer -->
    <text x="156" y="268" text-anchor="middle" fill="#929db2" font-family="ui-monospace, Menlo, monospace" font-size="11" letter-spacing="0.8">${escapeXml(metaLine)}</text>

    <!-- Subtle moss & night wildflowers at base -->
    <g opacity="0.88">
      <rect x="48" y="294" width="6" height="6" fill="#2e6b44" />
      <rect x="54" y="290" width="4" height="10" fill="#3e8c59" />
      <rect x="60" y="296" width="5" height="4" fill="#2e6b44" />
      <rect x="244" y="292" width="5" height="8" fill="#3e8c59" />
      <rect x="250" y="296" width="6" height="4" fill="#2e6b44" />
      <rect x="257" y="290" width="4" height="10" fill="#4cd964" />
      <rect x="257" y="286" width="4" height="4" fill="#2ce8f5" />
      <rect x="54" y="286" width="4" height="4" fill="#ffbe55" />
    </g>
  </svg>`;

  return wrap;
}

/**
 * Render the opening mythic prologue ("It is written in the Book of Tyr") directly
 * over the dimmed dungeon canvas with zero box/card borders.
 */
export function renderCinematicPrologue(
  container: HTMLElement,
  rawTitle: string,
  paragraphs: ReadonlyArray<string>,
  heroSpriteEl: HTMLElement | null,
  onContinue: () => void
): void {
  const wrap = document.createElement("div");
  wrap.className = "prologue-stage";

  const m = rawTitle.match(/^It is written in\s+(.+)$/i);
  const kickerText = m ? "It is written in" : "Chronicle of Descent";
  const mainTitle = (m ? m[1] : rawTitle).replace(/:$/, "");

  const emblemRow = document.createElement("div");
  emblemRow.className = "prologue-emblem-row";
  emblemRow.innerHTML = `<span class="prologue-rule"></span>`;
  if (heroSpriteEl) {
    heroSpriteEl.classList.add("prologue-hero-sprite");
    emblemRow.appendChild(heroSpriteEl);
  }
  const r2 = document.createElement("span");
  r2.className = "prologue-rule";
  emblemRow.appendChild(r2);
  wrap.appendChild(emblemRow);

  const kicker = document.createElement("div");
  kicker.className = "prologue-kicker";
  kicker.textContent = kickerText;
  wrap.appendChild(kicker);

  const h = document.createElement("h1");
  h.className = "prologue-title";
  h.textContent = mainTitle;
  wrap.appendChild(h);

  const body = document.createElement("div");
  body.className = "prologue-body";
  paragraphs.forEach((para, idx) => {
    const p = document.createElement("p");
    p.style.animationDelay = `${120 + idx * 140}ms`;
    if (idx === 0) p.classList.add("prologue-lead");
    p.textContent = para;
    body.appendChild(p);
  });
  wrap.appendChild(body);

  const btn = document.createElement("button");
  btn.className = "prologue-cta";
  btn.textContent = "Enter the Dungeon";
  btn.onclick = (e) => {
    e.stopPropagation();
    onContinue();
  };
  wrap.appendChild(btn);

  const hint = document.createElement("div");
  hint.className = "prologue-hint";
  hint.textContent = "Click anywhere or press Space to begin";
  wrap.appendChild(hint);

  container.appendChild(wrap);
}
