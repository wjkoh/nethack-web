/**
 * Safe DOM element builders used to eliminate raw `innerHTML` string interpolation.
 */

import {
  formatDisplayDeathCause,
  formatDisplayHeroTitle,
  formatDisplayLevel,
  t,
} from "../i18n/index";

import type { HallOfFameEntry } from "./textParser";

export type { HallOfFameEntry };

export function makeEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function buildHallOfFameTable(
  entries: ReadonlyArray<HallOfFameEntry>,
  maxCauseLen: number
): HTMLTableElement {
  const tbl = document.createElement("table");
  tbl.className = "hof-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of [
    t("hof.col.hero", "Hero"),
    t("hof.col.depth", "Depth"),
    t("hof.col.turns", "Turns"),
    t("hof.col.score", "Score"),
    t("hof.col.outcome", "Outcome"),
  ]) {
    headRow.appendChild(makeEl("th", undefined, label));
  }
  thead.appendChild(headRow);
  tbl.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const r of entries) {
    const isAsc =
      Boolean(r.ascended) || /ascend to the status|demigod|gift of immortality/i.test(r.cause);
    const pts =
      typeof r.score === "number" && r.score > 0
        ? r.score.toLocaleString("en-US")
        : `${r.gold.toLocaleString("en-US")} Au`;
    const heroDisp = formatDisplayHeroTitle(r.hero);
    const dlvlDisp = formatDisplayLevel(r.dlvl);
    const causeFull = formatDisplayDeathCause(r.cause);
    const cause =
      causeFull.length > maxCauseLen ? `${causeFull.slice(0, maxCauseLen - 1)}…` : causeFull;

    const tr = document.createElement("tr");
    if (isAsc) tr.className = "hof-row-ascended";
    tr.append(
      makeEl("td", undefined, heroDisp),
      makeEl("td", undefined, dlvlDisp),
      makeEl("td", undefined, r.turns.toLocaleString("en-US")),
      makeEl("td", undefined, pts),
      makeEl("td", undefined, cause)
    );
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
  return tbl;
}
