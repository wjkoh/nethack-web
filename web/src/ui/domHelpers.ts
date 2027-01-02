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

export function createGlobeSvgIcon(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "lang-globe-icon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.4");
  svg.setAttribute("aria-hidden", "true");
  const circle = document.createElementNS(ns, "circle");
  circle.setAttribute("cx", "8");
  circle.setAttribute("cy", "8");
  circle.setAttribute("r", "6.2");
  const ellipse = document.createElementNS(ns, "ellipse");
  ellipse.setAttribute("cx", "8");
  ellipse.setAttribute("cy", "8");
  ellipse.setAttribute("rx", "2.8");
  ellipse.setAttribute("ry", "6.2");
  const line = document.createElementNS(ns, "line");
  line.setAttribute("x1", "1.8");
  line.setAttribute("y1", "8");
  line.setAttribute("x2", "14.2");
  line.setAttribute("y2", "8");
  svg.append(circle, ellipse, line);
  return svg;
}

export function createChevronSvgIcon(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "lang-chevron-icon");
  svg.setAttribute("viewBox", "0 0 12 12");
  svg.setAttribute("width", "11");
  svg.setAttribute("height", "11");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const poly = document.createElementNS(ns, "polyline");
  poly.setAttribute("points", "2.5 4.2 6 7.8 9.5 4.2");
  svg.appendChild(poly);
  return svg;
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
