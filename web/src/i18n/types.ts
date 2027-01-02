import type { GetlinAssistModel } from "../ui/getlinAssist";
import type { PriceIdHint } from "../ui/priceId";
import type { MisclickWarning } from "../ui/threatGuide";

export type Locale = "en" | "ko" | (string & {});

export interface LocaleMeta {
  code: Locale;
  shortLabel: string;
  nativeLabel: string;
  switchPrompt?: string;
  bcp47: string;
  aliases: readonly string[];
}

export const SUPPORTED_LOCALES: readonly LocaleMeta[] = [
  {
    code: "en",
    shortLabel: "EN",
    nativeLabel: "English",
    switchPrompt: "Prefer English? Click here to switch to English",
    bcp47: "en",
    aliases: ["en", "english"],
  },
  {
    code: "ko",
    shortLabel: "한국어",
    nativeLabel: "한국어",
    switchPrompt: "한국어로 플레이하시려면 여기를 눌러 전환하세요",
    bcp47: "ko",
    aliases: ["ko", "kr", "korean"],
  },
];

export interface LocalePack {
  code: Locale;
  ui: Readonly<Record<string, string>>;

  // Engine / NetHack text translators (optional — default to pass-through)
  translateItemName?(raw: string): string;
  translateMonsterName?(raw: string): string;
  translateTerrainName?(raw: string): string;
  translateLevelDesc?(raw: string): string;
  translateEnginePrompt?(raw: string): string;
  translateEngineMessage?(raw: string): string;
  translateDeathCause?(raw: string): string;
  translateHeroTitle?(raw: string): string;
  splitHeroTitle?(displayTitle: string): { hero: string; rank: string } | null;
  translatePrologue?(
    rawTitle: string,
    paragraphs: readonly string[]
  ): { kicker: string; title: string; paragraphs: string[] };
  translateAscensionLines?(rawLines: readonly string[]): string[];
  translateSpellName?(raw: string): string;
  translateAppearance?(raw: string): string;
  translateAttrSectionTitle?(raw: string): string;
  translateAttributeLine?(raw: string): string;
  translateConductLine?(raw: string): string;
  translateOverviewBranch?(raw: string): string;
  translateOverviewLevel?(raw: string): string;
  translateOverviewNote?(raw: string): string;
  translateThreatProfile?(headline: string, tip: string): { headline: string; tip: string };

  // Structured UI & gameplay domain formatters
  translateFloorLabel?(enLabel: string): string;
  translateContextActionLabel?(enLabel: string): string;
  translateGearSlot?(enSlot: string): string;
  translateIntrinsicLabel?(enLabel: string): string;
  translateIntrinsicSource?(rawSource: string): string;
  translateBranchName?(enBranch: string): string;
  translateAtlasFeature?(enFeat: string): string;
  translateStashSpot?(rawSpot: string): string;
  translateMenuOptionLabel?(enLabel: string, enSub?: string): { label: string; sublabel?: string };
  translateCustomLabel?(itemBaseName: string, customLabel: string): string;
  translateChargeBadge?(label: string, title: string): { label: string; title: string };
  translateItemStatusTag?(rawTag: string): string;
  translateCanvasCallout?(enText: string): string;
  translateCanvasHeroTag?(enTag: string): string;
  translateCanvasMonTag?(enTag: string): string;
  translateCanvasBounceWarning?(): string;
  translateCoopStatus?(raw: string): string;
  translateAlignmentLabel?(raw: string): string;
  translateStatAbbrev?(label: string): string;
  translateSpellSchool?(category: string): string;
  translateCrystalBallLabel?(label: string): string;
  translatePriceId?(hint: PriceIdHint): { summary: string; tooltip: string };
  translateMisclickWarning?(warn: MisclickWarning): MisclickWarning;
  localizeGetlinAssist?(assist: GetlinAssistModel): GetlinAssistModel;
  translateReplayProgress?(detail: string): string;
  translateReplayError?(rawMsg: string): string;
}
