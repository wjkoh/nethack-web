/**
 * Frameless cinematic overlays for NetHack's mythic opening prologue ("Book of Tyr"...)
 * and bespoke carved granite SVG Tombstone Memorial replacing 1985 ASCII RIP art.
 */

import {
  formatDisplayAscensionLines,
  formatDisplayDeathCause,
  formatDisplayHeroTitle,
  formatDisplayLevel,
  formatDisplayPrologue,
  splitDisplayHeroTitle,
  t,
  tf,
} from "../i18n/index";

import {
  isAscensionNarration,
  isPrologueWindow,
  isTombstoneWindow,
  parseTombstoneData,
  resolveMorgueGold,
  type TombstoneInfo,
} from "./cinematicsDetect";

export {
  isAscensionNarration,
  isPrologueWindow,
  isTombstoneWindow,
  parseTombstoneData,
  resolveMorgueGold,
  type TombstoneInfo,
};

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Build a crisp Style 4A/4B pixel-art stone Tombstone Memorial using our
 * weathered pixel-art headstone asset with chiseled monospace inscription.
 */
export function buildCarvedTombstoneSvg(info: TombstoneInfo): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "tombstone-wrap";

  const art = document.createElement("img");
  art.className = "tombstone-pixel-art";
  art.src = "/assets/tombstone-pixel.png";
  const localizedName = formatDisplayHeroTitle(info.name);
  art.alt = tf("cinematics.tombstone_alt", "Tombstone of {name}", { name: localizedName });
  wrap.appendChild(art);

  const plaque = document.createElement("div");
  plaque.className = "tombstone-inscription";

  const rip = document.createElement("div");
  rip.className = "tombstone-rip";
  rip.textContent = "R · I · P";
  plaque.appendChild(rip);

  const nameEl = document.createElement("div");
  nameEl.className = "tombstone-name";
  nameEl.textContent = localizedName.slice(0, 20);
  plaque.appendChild(nameEl);

  const causeEl = document.createElement("div");
  causeEl.className = "tombstone-cause";
  causeEl.textContent = formatDisplayDeathCause(info.causeLines.join(" "));
  plaque.appendChild(causeEl);

  const metaEl = document.createElement("div");
  metaEl.className = "tombstone-meta";
  metaEl.textContent = info.dlvl
    ? `${formatDisplayLevel(info.dlvl)} · ${info.gold} · ${info.year}`
    : `${info.gold} · ${info.year}`;
  plaque.appendChild(metaEl);

  wrap.appendChild(plaque);
  return wrap;
}

/**
 * Build a radiant golden celestial Ascension Crest SVG celebrating a victorious
 * NetHack 5.0.1 Ascension to Demigodhood.
 */
export interface AscensionCrestLines {
  heroLine: string;
  heroFontSize: number;
  rankLine: string;
  metaLine: string;
  yearLine: string;
}

/**
 * Format hero name, rank subtitle, gold, and turns so they sit cleanly inside the SVG Ascension shield.
 */
export function formatAscensionCrestLines(info: {
  name: string;
  gold: number;
  turns: number;
  year: string;
}): AscensionCrestLines {
  const dispName = formatDisplayHeroTitle(info.name).trim();
  const split = splitDisplayHeroTitle(dispName);
  const heroShort = (split ? split.hero : dispName).trim();
  const rankSub = split ? split.rank.trim() : "";
  const heroLine = heroShort.length > 16 ? heroShort.slice(0, 15) + "…" : heroShort;
  const heroFontSize = heroLine.length > 12 ? 12.5 : 15;
  const rankLine = rankSub.length > 20 ? rankSub.slice(0, 19) + "…" : rankSub;
  const turnsLabel = Number.isFinite(info.turns) ? info.turns.toLocaleString("en-US") : String(info.turns);
  const goldLabel = Number.isFinite(info.gold) ? info.gold.toLocaleString("en-US") : String(info.gold);
  return {
    heroLine,
    heroFontSize,
    rankLine,
    metaLine: tf("cinematics.crest_meta", "{gold} Au · {turns} Turns", {
      gold: goldLabel,
      turns: turnsLabel,
    }),
    yearLine: info.year,
  };
}

export function buildAscensionCrestSvg(info: {
  name: string;
  dlvl: string;
  gold: number;
  turns: number;
  year: string;
}): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "tombstone-wrap";
  const lines = formatAscensionCrestLines(info);
  const ariaLabel = tf("cinematics.crest_aria", "Ascension Crest of {name}", {
    name: formatDisplayHeroTitle(info.name),
  });
  const crestTitle = t("cinematics.crest_title", "ASCENDED");
  const crestSub = t("cinematics.crest_sub", "Granted Immortality");

  wrap.innerHTML = `
  <svg class="tombstone-svg" viewBox="0 0 320 330" width="260" height="268" role="img" aria-label="${escapeXml(ariaLabel)}">
    <defs>
      <radialGradient id="ascendHalo" cx="50%" cy="42%" r="54%">
        <stop offset="0%" stop-color="#ffdf7a" stop-opacity="0.45" />
        <stop offset="55%" stop-color="#ffbe55" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#04060c" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="crestGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff0b5" />
        <stop offset="45%" stop-color="#ffbe55" />
        <stop offset="100%" stop-color="#a86814" />
      </linearGradient>
      <linearGradient id="shieldFace" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#222a42" />
        <stop offset="100%" stop-color="#0f1422" />
      </linearGradient>
    </defs>

    <!-- Celestial radiance halo -->
    <circle cx="160" cy="148" r="142" fill="url(#ascendHalo)" />

    <!-- Starburst rays -->
    <g stroke="#ffdf7a" stroke-opacity="0.32" stroke-width="1.5">
      <line x1="160" y1="14" x2="160" y2="48" />
      <line x1="160" y1="262" x2="160" y2="296" />
      <line x1="36" y1="148" x2="68" y2="148" />
      <line x1="252" y1="148" x2="284" y2="148" />
      <line x1="72" y1="60" x2="96" y2="84" />
      <line x1="248" y1="60" x2="224" y2="84" />
      <line x1="72" y1="236" x2="96" y2="212" />
      <line x1="248" y1="236" x2="224" y2="212" />
    </g>

    <!-- Royal heraldic shield -->
    <path d="M 68 58 L 252 58 L 252 174 C 252 232 204 274 160 294 C 116 274 68 232 68 174 Z"
          fill="url(#shieldFace)" stroke="url(#crestGold)" stroke-width="3" />
    <path d="M 78 68 L 242 68 L 242 172 C 242 224 199 262 160 280 C 121 262 78 224 78 172 Z"
          fill="none" stroke="#ffdf7a" stroke-opacity="0.45" stroke-width="1.2" />

    <!-- Crown atop the shield -->
    <path d="M 118 54 L 126 28 L 146 42 L 160 20 L 174 42 L 194 28 L 202 54 Z"
          fill="url(#crestGold)" stroke="#fff3c4" stroke-width="1.2" />

    <!-- Amulet of Yendor emblem -->
    <circle cx="160" cy="116" r="24" fill="none" stroke="url(#crestGold)" stroke-width="2.5" />
    <polygon points="160,98 174,116 160,134 146,116" fill="#2ce8f5" stroke="#ffffff" stroke-width="1.4" />
    <circle cx="160" cy="116" r="5" fill="#ffffff" opacity="0.92" />

    <!-- Chiseled Ascension inscriptions -->
    <text x="160" y="162" text-anchor="middle" fill="#ffdf7a" font-family="Georgia, serif" font-size="13" font-weight="700" letter-spacing="3">${escapeXml(crestTitle)}</text>
    <line x1="106" y1="171" x2="214" y2="171" stroke="#ffbe55" stroke-opacity="0.55" stroke-width="1" />

    ${
      lines.rankLine
        ? `<text x="160" y="191" text-anchor="middle" fill="#fff7e6" font-family="Georgia, serif" font-size="${lines.heroFontSize}" font-weight="700">${escapeXml(lines.heroLine)}</text>
    <text x="160" y="206" text-anchor="middle" fill="#e8cfa0" font-family="Georgia, serif" font-size="11">${escapeXml(lines.rankLine)}</text>
    <text x="160" y="224" text-anchor="middle" fill="#9cf5fc" font-family="Georgia, serif" font-size="11.5" font-style="italic">${escapeXml(crestSub)}</text>
    <text x="160" y="243" text-anchor="middle" fill="#c7d0df" font-family="ui-monospace, Menlo, monospace" font-size="9">${escapeXml(lines.metaLine)}</text>
    <text x="160" y="258" text-anchor="middle" fill="#ffbe55" font-family="ui-monospace, Menlo, monospace" font-size="9.5">${escapeXml(lines.yearLine)}</text>`
        : `<text x="160" y="196" text-anchor="middle" fill="#fff7e6" font-family="Georgia, serif" font-size="${lines.heroFontSize}" font-weight="700">${escapeXml(lines.heroLine)}</text>
    <text x="160" y="218" text-anchor="middle" fill="#9cf5fc" font-family="Georgia, serif" font-size="12" font-style="italic">${escapeXml(crestSub)}</text>
    <text x="160" y="238" text-anchor="middle" fill="#c7d0df" font-family="ui-monospace, Menlo, monospace" font-size="9">${escapeXml(lines.metaLine)}</text>
    <text x="160" y="254" text-anchor="middle" fill="#ffbe55" font-family="ui-monospace, Menlo, monospace" font-size="9.5">${escapeXml(lines.yearLine)}</text>`
    }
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

  const { kicker: kickerText, title: mainTitle, paragraphs: bodyParas } = formatDisplayPrologue(
    rawTitle,
    paragraphs
  );

  const emblemRow = document.createElement("div");
  emblemRow.className = "prologue-emblem-row";
  const ruleEl = document.createElement("span");
  ruleEl.className = "prologue-rule";
  emblemRow.appendChild(ruleEl);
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
  bodyParas.forEach((para, idx) => {
    const p = document.createElement("p");
    p.style.animationDelay = `${120 + idx * 140}ms`;
    if (idx === 0) p.classList.add("prologue-lead");
    p.textContent = para;
    body.appendChild(p);
  });
  wrap.appendChild(body);

  const btn = document.createElement("button");
  btn.className = "prologue-cta";
  btn.textContent = t("prologue.enter", "Enter the Dungeon");
  btn.onclick = (e) => {
    e.stopPropagation();
    onContinue();
  };
  wrap.appendChild(btn);

  const hint = document.createElement("div");
  hint.className = "prologue-hint";
  hint.textContent = t("prologue.hint", "Click anywhere or press Enter to begin");
  wrap.appendChild(hint);

  container.appendChild(wrap);
}

/**
 * Render the climactic Ascension narration directly over the dimmed Astral Plane
 * with the golden Ascension Crest and zero box/card borders.
 */
export function renderCinematicAscension(
  container: HTMLElement,
  info: { name: string; dlvl: string; gold: number; turns: number; year: string },
  rawLines: ReadonlyArray<string>,
  onContinue: () => void
): void {
  const wrap = document.createElement("div");
  wrap.className = "prologue-stage";

  wrap.appendChild(buildAscensionCrestSvg({ ...info, name: formatDisplayHeroTitle(info.name) }));

  const kicker = document.createElement("div");
  kicker.className = "prologue-kicker";
  kicker.textContent = t("cinematics.ascension_kicker", "The Astral Plane · High Altar");
  wrap.appendChild(kicker);

  const h = document.createElement("h1");
  h.className = "prologue-title";
  h.textContent = t("cinematics.ascension_title", "Ascended to Immortality");
  wrap.appendChild(h);

  const sacredLines = rawLines.filter((l) =>
    /offer the amulet|invisible choir|voice of|mortal|immortality|ascend|demigod|reward/i.test(l)
  );
  const shown = formatDisplayAscensionLines(sacredLines.length > 0 ? sacredLines : rawLines.slice(-4));

  const body = document.createElement("div");
  body.className = "prologue-body";
  shown.forEach((line, idx) => {
    const p = document.createElement("p");
    p.style.animationDelay = `${100 + idx * 120}ms`;
    if (idx === shown.length - 1) p.classList.add("prologue-lead");
    p.textContent = line.trim();
    body.appendChild(p);
  });
  wrap.appendChild(body);

  const btn = document.createElement("button");
  btn.className = "prologue-cta";
  btn.textContent = t("modal.view_ascension", "View Ascension Record");
  btn.onclick = (e) => {
    e.stopPropagation();
    onContinue();
  };
  wrap.appendChild(btn);

  container.appendChild(wrap);
}
