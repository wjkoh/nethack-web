/**
 * Language-agnostic internationalization router for NetHack Web.
 *
 * Language resolution priority:
 *   1. URL query parameter (?lang=<code>) — shareable links always win
 *   2. Persisted localStorage preference (nethack_web_lang_v1)
 *   3. Default "en"
 *
 * Non-English locale packs are lazy-loaded via dynamic import() so English
 * players never download other languages' dictionaries or engine rules.
 */

import type { GetlinAssistModel } from "../ui/getlinAssist";
import type { PriceIdHint } from "../ui/priceId";
import type { MisclickWarning } from "../ui/threatGuide";
import { SUPPORTED_LOCALES, type Locale, type LocaleMeta, type LocalePack } from "./types";

export { SUPPORTED_LOCALES, type Locale, type LocaleMeta, type LocalePack };

const LOCALE_STORAGE_KEY = "nethack_web_lang_v1";

const dynamicLocales: LocaleMeta[] = [...SUPPORTED_LOCALES];
const registeredPacks = new Map<string, LocalePack>();
const pendingLoads = new Map<string, Promise<LocalePack | null>>();

const LOCALE_LOADERS: Record<string, () => Promise<LocalePack>> = {
  ko: async () => (await import("./locales/ko/index")).koLocalePack,
};

export function getSupportedLocales(): readonly LocaleMeta[] {
  return dynamicLocales;
}

export function registerLocalePack(pack: LocalePack, meta?: LocaleMeta): void {
  registeredPacks.set(pack.code, pack);
  if (meta && !dynamicLocales.some((m) => m.code === meta.code)) {
    dynamicLocales.push(meta);
  }
}

export function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const low = raw.trim().toLowerCase();
  for (const meta of dynamicLocales) {
    const code = meta.code.toLowerCase();
    if (low === code || low.startsWith(`${code}-`) || meta.aliases.includes(low)) {
      return meta.code;
    }
  }
  if (registeredPacks.has(low)) return low;
  return null;
}

export function resolveInitialLocale(
  search?: string,
  stored?: string | null,
  browserLanguages?: readonly string[] | null
): Locale {
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const fromUrl = normalizeLocale(params.get("lang"));
      if (fromUrl) return fromUrl;
    } catch {
      // ignore invalid query strings
    }
  }
  const fromStorage = normalizeLocale(stored);
  if (fromStorage) return fromStorage;
  if (browserLanguages) {
    for (const candidate of browserLanguages) {
      const matched = normalizeLocale(candidate);
      if (matched) return matched;
    }
  }
  return "en";
}

function detectInitialLocale(): Locale {
  const search = typeof window !== "undefined" ? window.location.search : "";
  let stored: string | null = null;
  try {
    if (typeof localStorage !== "undefined") {
      stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    }
  } catch {
    stored = null;
  }
  const browserLangs =
    typeof navigator !== "undefined"
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : null
      : null;
  return resolveInitialLocale(search, stored, browserLangs);
}

let currentLocale: Locale = detectInitialLocale();
const listeners = new Set<(loc: Locale) => void>();

function getActivePack(): LocalePack | null {
  if (currentLocale === "en") return null;
  return registeredPacks.get(currentLocale) ?? null;
}

function applyDocumentLocaleClasses(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  const body = document.body;
  if (!body) return;
  for (const cls of Array.from(body.classList)) {
    if (cls.startsWith("lang-")) body.classList.remove(cls);
  }
  if (locale !== "en") {
    body.classList.add(`lang-${locale}`);
  }
}

async function ensureLocaleLoaded(locale: Locale): Promise<LocalePack | null> {
  if (locale === "en") return null;
  const cached = registeredPacks.get(locale);
  if (cached) return cached;
  const loader = LOCALE_LOADERS[locale];
  if (!loader) return null;
  let inflight = pendingLoads.get(locale);
  if (!inflight) {
    inflight = loader()
      .then((pack) => {
        registeredPacks.set(pack.code, pack);
        return pack;
      })
      .finally(() => {
        pendingLoads.delete(locale);
      });
    pendingLoads.set(locale, inflight);
  }
  return inflight;
}

function notifyLocaleListeners(locale: Locale): void {
  for (const cb of listeners) {
    try {
      cb(locale);
    } catch {
      // ignore listener errors
    }
  }
}

export function getLocale(): Locale {
  return currentLocale;
}

export function isLocalized(): boolean {
  return currentLocale !== "en" && registeredPacks.has(currentLocale);
}

/** @deprecated Prefer isLocalized(), t(), tf(), or LocalePack display formatters. */
export function isKorean(): boolean {
  return currentLocale === "ko";
}

export function buildLocalizedUrl(currentHref: string, locale: Locale): string {
  try {
    const u = new URL(currentHref);
    if (locale !== "en") {
      u.searchParams.set("lang", locale);
    } else if (u.searchParams.has("lang")) {
      u.searchParams.set("lang", "en");
    }
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return currentHref;
  }
}

let localeSeq = 0;

export async function initLocale(): Promise<Locale> {
  const seq = ++localeSeq;
  const loc = currentLocale;
  try {
    await ensureLocaleLoaded(loc);
  } catch {
    if (seq === localeSeq && currentLocale === loc) {
      currentLocale = "en";
      applyDocumentLocaleClasses("en");
    }
    return currentLocale;
  }
  if (seq === localeSeq && currentLocale === loc) {
    applyDocumentLocaleClasses(loc);
  }
  return currentLocale;
}

export async function setLocale(locale: Locale, opts?: { syncUrl?: boolean }): Promise<Locale> {
  const seq = ++localeSeq;
  const prevLocale = currentLocale;
  const changed = prevLocale !== locale;

  if (locale !== "en" && !registeredPacks.has(locale)) {
    try {
      await ensureLocaleLoaded(locale);
    } catch {
      return currentLocale;
    }
    if (seq !== localeSeq) {
      return currentLocale;
    }
  }

  currentLocale = locale;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    // ignore storage errors
  }
  applyDocumentLocaleClasses(locale);
  if (opts?.syncUrl !== false && typeof window !== "undefined" && window.history?.replaceState) {
    const nextUrl = buildLocalizedUrl(window.location.href, locale);
    try {
      window.history.replaceState(null, "", nextUrl);
    } catch {
      // ignore history errors in sandboxed frames
    }
  }
  if (changed) notifyLocaleListeners(locale);
  return currentLocale;
}

export function onLocaleChange(cb: (loc: Locale) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// =========================================================================
// Keyed UI Lookup & Parameterized Interpolation
// =========================================================================

export function t(key: string, fallback?: string): string {
  const pack = getActivePack();
  if (pack && Object.prototype.hasOwnProperty.call(pack.ui, key)) {
    return pack.ui[key];
  }
  return fallback ?? key;
}

export function tf(
  key: string,
  fallback: string,
  vars: Readonly<Record<string, string | number>>
): string {
  const template = t(key, fallback);
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

export function enHintTitle(enText: string): string {
  return isLocalized() ? `English: ${enText}` : "";
}

// =========================================================================
// Language-Agnostic Display Formatters (delegate to active LocalePack)
// =========================================================================

export function tFloorLabel(enLabel: string): string {
  const pack = getActivePack();
  return pack?.translateFloorLabel ? pack.translateFloorLabel(enLabel) : t(`floor.${enLabel}`, enLabel);
}

export function tActionLabel(enLabel: string): string {
  return t(`act.${enLabel}`, enLabel);
}

export function tVerbLabel(enVerb: string): string {
  return t(`verb.${enVerb}`, enVerb);
}

export function tDangerTag(enTag: string): string {
  const pack = getActivePack();
  if (!pack) return enTag;
  const fromUi = pack.ui[`danger.${enTag}`];
  if (fromUi) return fromUi;
  return pack.translateThreatProfile ? pack.translateThreatProfile(enTag, "").headline : enTag;
}

export function tRoleName(role: string): string {
  return t(`role.${role}`, role);
}

export function tRaceName(race: string): string {
  return t(`race.${race.toLowerCase()}`, race);
}

export function tRoleTag(tag: string): string {
  return t(`roleTag.${tag}`, tag);
}

export function formatDisplayItem(raw: string): { text: string; hoverEn?: string } {
  const pack = getActivePack();
  if (!pack?.translateItemName) return { text: raw };
  const localized = pack.translateItemName(raw);
  return localized !== raw ? { text: localized, hoverEn: raw } : { text: raw };
}

export function formatDisplayMonster(raw: string): { text: string; hoverEn?: string } {
  const pack = getActivePack();
  if (!pack?.translateMonsterName) return { text: raw };
  const localized = pack.translateMonsterName(raw);
  return localized !== raw ? { text: localized, hoverEn: raw } : { text: raw };
}

export function formatDisplayTerrain(raw: string): { text: string; hoverEn?: string } {
  const pack = getActivePack();
  if (!pack?.translateTerrainName) return { text: raw };
  const localized = pack.translateTerrainName(raw);
  return localized !== raw ? { text: localized, hoverEn: raw } : { text: raw };
}

export function formatDisplayEntity(
  raw: string,
  order: readonly ("monster" | "terrain" | "item")[] = ["monster", "terrain", "item"]
): { text: string; hoverEn?: string } {
  if (!isLocalized()) return { text: raw };
  for (const kind of order) {
    const res =
      kind === "monster"
        ? formatDisplayMonster(raw)
        : kind === "terrain"
        ? formatDisplayTerrain(raw)
        : formatDisplayItem(raw);
    if (res.hoverEn) return res;
  }
  return { text: raw };
}

export function formatDisplayLevel(raw: string): string {
  const pack = getActivePack();
  return pack?.translateLevelDesc ? pack.translateLevelDesc(raw) : raw;
}

export function formatDisplayPrompt(raw: string): string {
  const pack = getActivePack();
  return pack?.translateEnginePrompt ? pack.translateEnginePrompt(raw) : raw;
}

export function formatDisplayMessage(raw: string): string {
  const pack = getActivePack();
  return pack?.translateEngineMessage ? pack.translateEngineMessage(raw) : raw;
}

export function formatDisplayDeathCause(raw: string): string {
  const pack = getActivePack();
  return pack?.translateDeathCause ? pack.translateDeathCause(raw) : raw;
}

export function formatDisplayHeroTitle(raw: string): string {
  const pack = getActivePack();
  return pack?.translateHeroTitle ? pack.translateHeroTitle(raw) : raw;
}

export function splitDisplayHeroTitle(displayTitle: string): { hero: string; rank: string } | null {
  const pack = getActivePack();
  if (pack?.splitHeroTitle) {
    const split = pack.splitHeroTitle(displayTitle);
    if (split) return split;
  }
  const enM = displayTitle.match(/^(.+?)\s+(the\s+.+)$/i);
  return enM ? { hero: enM[1].trim(), rank: enM[2].trim() } : null;
}

export function formatDisplayPrologue(
  rawTitle: string,
  paragraphs: readonly string[]
): { kicker: string; title: string; paragraphs: readonly string[] } {
  const pack = getActivePack();
  if (pack?.translatePrologue) {
    return pack.translatePrologue(rawTitle, paragraphs);
  }
  const m = rawTitle.match(/^It is written in\s+(.+)$/i);
  return {
    kicker: m ? "It is written in" : "Chronicle of Descent",
    title: (m ? m[1] : rawTitle).replace(/:$/, ""),
    paragraphs,
  };
}

export function formatDisplayAscensionLines(rawLines: readonly string[]): readonly string[] {
  const pack = getActivePack();
  if (pack?.translateAscensionLines) {
    return pack.translateAscensionLines(rawLines);
  }
  return rawLines;
}

export function formatDisplaySpellName(raw: string): string {
  const pack = getActivePack();
  return pack?.translateSpellName ? pack.translateSpellName(raw) : raw;
}

export function formatDisplayAppearance(raw: string): string {
  const pack = getActivePack();
  return pack?.translateAppearance ? pack.translateAppearance(raw) : raw;
}

export function formatDisplayAttrSectionTitle(raw: string): string {
  const pack = getActivePack();
  return pack?.translateAttrSectionTitle ? pack.translateAttrSectionTitle(raw) : raw;
}

export function formatDisplayAttributeLine(raw: string): string {
  const pack = getActivePack();
  return pack?.translateAttributeLine ? pack.translateAttributeLine(raw) : raw;
}

export function formatDisplayConductLine(raw: string): string {
  const pack = getActivePack();
  return pack?.translateConductLine ? pack.translateConductLine(raw) : raw;
}

export function formatDisplayOverviewBranch(raw: string): string {
  const pack = getActivePack();
  return pack?.translateOverviewBranch ? pack.translateOverviewBranch(raw) : raw;
}

export function formatDisplayOverviewLevel(raw: string): string {
  const pack = getActivePack();
  return pack?.translateOverviewLevel ? pack.translateOverviewLevel(raw) : raw;
}

export function formatDisplayOverviewNote(raw: string): string {
  const pack = getActivePack();
  return pack?.translateOverviewNote ? pack.translateOverviewNote(raw) : raw;
}

export function formatDisplayThreatProfile(
  headline: string,
  tip: string
): { headline: string; tip: string } {
  const pack = getActivePack();
  return pack?.translateThreatProfile ? pack.translateThreatProfile(headline, tip) : { headline, tip };
}

export function tContextActionLabel(enLabel: string): string {
  const pack = getActivePack();
  return pack?.translateContextActionLabel ? pack.translateContextActionLabel(enLabel) : enLabel;
}

export function tGearSlot(enSlot: string): string {
  const pack = getActivePack();
  return pack?.translateGearSlot ? pack.translateGearSlot(enSlot) : enSlot;
}

export function tIntrinsicLabel(enLabel: string): string {
  const pack = getActivePack();
  return pack?.translateIntrinsicLabel ? pack.translateIntrinsicLabel(enLabel) : enLabel;
}

export function formatDisplayIntrinsicSource(rawSource: string): string {
  const pack = getActivePack();
  return pack?.translateIntrinsicSource ? pack.translateIntrinsicSource(rawSource) : rawSource;
}

export function tBranchName(enBranch: string): string {
  const pack = getActivePack();
  return pack?.translateBranchName ? pack.translateBranchName(enBranch) : enBranch;
}

export function tAtlasFeature(enFeat: string): string {
  const pack = getActivePack();
  return pack?.translateAtlasFeature ? pack.translateAtlasFeature(enFeat) : enFeat;
}

export function formatDisplayStashSpot(rawSpot: string): string {
  const pack = getActivePack();
  return pack?.translateStashSpot ? pack.translateStashSpot(rawSpot) : rawSpot;
}

export function tMenuOptionLabel(enLabel: string, enSub?: string): { label: string; sublabel?: string } {
  const pack = getActivePack();
  return pack?.translateMenuOptionLabel
    ? pack.translateMenuOptionLabel(enLabel, enSub)
    : { label: enLabel, sublabel: enSub };
}

export function formatDisplayCustomLabel(itemBaseName: string, customLabel: string): string {
  const pack = getActivePack();
  return pack?.translateCustomLabel ? pack.translateCustomLabel(itemBaseName, customLabel) : customLabel;
}

export function formatDisplayChargeBadge(label: string, title: string): { label: string; title: string } {
  const pack = getActivePack();
  return pack?.translateChargeBadge ? pack.translateChargeBadge(label, title) : { label, title };
}

export function tItemStatusTag(rawTag: string): string {
  const pack = getActivePack();
  return pack?.translateItemStatusTag ? pack.translateItemStatusTag(rawTag) : rawTag;
}

export function tCanvasCallout(enText: string): string {
  const pack = getActivePack();
  return pack?.translateCanvasCallout ? pack.translateCanvasCallout(enText) : enText;
}

export function tCanvasHeroTag(enTag: string): string {
  const pack = getActivePack();
  return pack?.translateCanvasHeroTag ? pack.translateCanvasHeroTag(enTag) : enTag;
}

export function tCanvasMonTag(enTag: string): string {
  const pack = getActivePack();
  return pack?.translateCanvasMonTag ? pack.translateCanvasMonTag(enTag) : enTag;
}

export function tCanvasBounceWarning(): string {
  const pack = getActivePack();
  return pack?.translateCanvasBounceWarning ? pack.translateCanvasBounceWarning() : "BOUNCE HIT!";
}

export function tCoopStatus(raw: string): string {
  const pack = getActivePack();
  return pack?.translateCoopStatus ? pack.translateCoopStatus(raw) : raw;
}

export function tAlignmentLabel(raw: string): string {
  const pack = getActivePack();
  return pack?.translateAlignmentLabel ? pack.translateAlignmentLabel(raw) : raw;
}

export function tStatAbbrev(label: string): string {
  const pack = getActivePack();
  return pack?.translateStatAbbrev ? pack.translateStatAbbrev(label) : label;
}

export function tSpellSchool(category: string): string {
  const pack = getActivePack();
  return pack?.translateSpellSchool ? pack.translateSpellSchool(category) : category;
}

export function tCrystalBallLabel(label: string): string {
  const pack = getActivePack();
  return pack?.translateCrystalBallLabel ? pack.translateCrystalBallLabel(label) : label;
}

export function formatDisplayPriceId(hint: PriceIdHint): { summary: string; tooltip: string } {
  const pack = getActivePack();
  return pack?.translatePriceId
    ? pack.translatePriceId(hint)
    : { summary: hint.summary, tooltip: hint.tooltip };
}

export function formatDisplayMisclickWarning(warn: MisclickWarning): MisclickWarning {
  const pack = getActivePack();
  return pack?.translateMisclickWarning ? pack.translateMisclickWarning(warn) : warn;
}

export function localizeGetlinAssist(assist: GetlinAssistModel): GetlinAssistModel {
  const pack = getActivePack();
  return pack?.localizeGetlinAssist ? pack.localizeGetlinAssist(assist) : assist;
}

export function formatDisplayReplayProgress(detail: string): string {
  const pack = getActivePack();
  return pack?.translateReplayProgress ? pack.translateReplayProgress(detail) : detail;
}

export function formatDisplayReplayError(rawMsg: string): string {
  const pack = getActivePack();
  return pack?.translateReplayError ? pack.translateReplayError(rawMsg) : rawMsg;
}
