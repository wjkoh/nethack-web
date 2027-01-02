import {
  enHintTitle,
  formatDisplayAttrSectionTitle,
  formatDisplayAttributeLine,
  formatDisplayConductLine,
  formatDisplayMonster,
  formatDisplayOverviewBranch,
  formatDisplayOverviewLevel,
  formatDisplayOverviewNote,
  isLocalized,
  t,
  tf,
} from "../../i18n/index";
import {
  isAttributesWindow,
  isConductsWindow,
  isDungeonOverviewWindow,
  parseAttributesWindow,
  parseConductsWindow,
  parseDungeonOverviewWindow,
  parseVanquishedWindow,
  shouldShowVanquishedCountBadge,
} from "../textParser";

export function renderNativeInfoSheetView(
  el: HTMLElement,
  h: HTMLElement,
  rawLines: ReadonlyArray<string>
): boolean {
  if (isAttributesWindow(rawLines)) {
    const attrData = parseAttributesWindow(rawLines);
    h.textContent = t("info.attributes", "Hero Attributes");
    const sheet = document.createElement("div");
    sheet.className = "stat-sheet";
    for (const sec of attrData.sections) {
      const card = document.createElement("div");
      card.className = "stat-sheet-card";
      const st = document.createElement("div");
      st.className = "stat-sheet-hdr";
      st.textContent = formatDisplayAttrSectionTitle(sec.title);
      card.appendChild(st);
      const grid = document.createElement("div");
      grid.className = "stat-trait-list";
      for (const item of sec.items) {
        const row = document.createElement("div");
        row.className = "stat-trait-row";
        row.textContent = formatDisplayAttributeLine(item);
        if (isLocalized()) row.title = enHintTitle(item);
        grid.appendChild(row);
      }
      card.appendChild(grid);
      sheet.appendChild(card);
    }
    el.appendChild(sheet);
    return true;
  }
  if (isConductsWindow(rawLines)) {
    const conducts = parseConductsWindow(rawLines);
    h.textContent = t("info.conducts", "Voluntary Conducts");
    const list = document.createElement("div");
    list.className = "stat-trait-list";
    for (const c of conducts) {
      if (/^[A-Za-z][A-Za-z\s]{2,32}:$/.test(c)) {
        const subHdr = document.createElement("div");
        subHdr.className = "morgue-section-hdr";
        const rawHdr = c.replace(/:$/, "");
        subHdr.textContent = formatDisplayConductLine(rawHdr);
        list.appendChild(subHdr);
        continue;
      }
      const row = document.createElement("div");
      row.className = "conduct-row";
      const badge = document.createElement("span");
      const isActiveConduct = /\b(never|not|kept|strict|illiterate|vegetarian|vegan|foodless|atheist|pacifist)\b/i.test(
        c
      );
      badge.className = isActiveConduct ? "pill pill-blessed" : "pill pill-uncursed";
      badge.textContent = isActiveConduct ? t("info.conduct_active", "Active") : t("info.conduct_note", "Note");
      const txt = document.createElement("span");
      txt.textContent = formatDisplayConductLine(c);
      if (isLocalized() && txt.textContent !== c) txt.title = enHintTitle(c);
      row.append(badge, txt);
      list.appendChild(row);
    }
    el.appendChild(list);
    return true;
  }
  if (isDungeonOverviewWindow(rawLines)) {
    const branches = parseDungeonOverviewWindow(rawLines);
    h.textContent = t("info.overview", "Dungeon Overview");
    const tree = document.createElement("div");
    tree.className = "stat-sheet";
    for (const br of branches) {
      const card = document.createElement("div");
      card.className = "stat-sheet-card";
      const st = document.createElement("div");
      st.className = "stat-sheet-hdr";
      st.textContent = formatDisplayOverviewBranch(br.branch);
      card.appendChild(st);
      for (const lv of br.levels) {
        const row = document.createElement("div");
        row.className = "overview-level-row";
        const lvTag = document.createElement("strong");
        lvTag.textContent = formatDisplayOverviewLevel(lv.label);
        row.appendChild(lvTag);
        if (lv.notes.length > 0) {
          const notes = document.createElement("div");
          notes.className = "overview-notes";
          for (const n of lv.notes) {
            const chip = document.createElement("span");
            chip.className = /altar|temple/i.test(n)
              ? "pill pill-blessed"
              : /shop|store|emporium/i.test(n)
              ? "pill pill-shop"
              : /fountain|sink|throne/i.test(n)
              ? "pill pill-enchant"
              : "pill pill-uncursed";
            chip.textContent = formatDisplayOverviewNote(n);
            if (isLocalized() && chip.textContent !== n) chip.title = enHintTitle(n);
            notes.appendChild(chip);
          }
          row.appendChild(notes);
        }
        card.appendChild(row);
      }
      tree.appendChild(card);
    }
    el.appendChild(tree);
    return true;
  }
  if (rawLines.some((l) => /^\s*(?:Vanquished creatures:|\d+\s+creatures?\s+vanquished\.?)\s*$/i.test(l))) {
    const vanq = parseVanquishedWindow(rawLines);
    h.textContent = tf("info.vanquished_count", "Vanquished Creatures ({count})", { count: vanq.total });
    if (vanq.entries.length === 0) {
      const p = document.createElement("p");
      p.className = "modal-subtitle";
      p.textContent = t("info.vanquished_empty", "No creatures have been vanquished.");
      el.appendChild(p);
    } else {
      const vBox = document.createElement("div");
      vBox.className = "morgue-inv-grid";
      for (const v of vanq.entries) {
        const row = document.createElement("div");
        row.className = "morgue-vanq-row";
        const nm = document.createElement("span");
        const dispV = formatDisplayMonster(v.name);
        nm.textContent = dispV.text;
        if (dispV.hoverEn) nm.title = `English: ${dispV.hoverEn}`;
        if (shouldShowVanquishedCountBadge(v)) {
          const cnt = document.createElement("span");
          cnt.className = "pill pill-enchant";
          cnt.textContent = `×${v.count}`;
          row.append(nm, cnt);
        } else {
          row.appendChild(nm);
        }
        vBox.appendChild(row);
      }
      el.appendChild(vBox);
    }
    return true;
  }
  return false;
}
