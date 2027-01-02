import type { NetHackBrowserSession } from "../../engine/session";
import {
  enHintTitle,
  formatDisplayAppearance,
  formatDisplayItem,
  formatDisplayMessage,
  isLocalized,
  t,
  tf,
} from "../../i18n/index";
import type { AtlasMeta } from "../../render/webgl2";
import {
  isDiscoveriesWindow,
  isItemListWindowTitle,
  parseDiscoveriesLines,
  parseItemDescription,
  parseTextWindowContent,
  shouldHideTerminalHint,
  type ParsedItem,
} from "../textParser";
import { resolveItemTileId } from "../tileLookup";

export interface TextWindowBodyDeps {
  el: HTMLElement;
  h: HTMLElement;
  parsed: ReturnType<typeof parseTextWindowContent>;
  rawLines: ReadonlyArray<string>;
  nonEmptyBody: ReadonlyArray<string>;
  meta: AtlasMeta | null;
  session: NetHackBrowserSession;
  makeTileSpriteEl: (tileId: number, meta: AtlasMeta | null) => HTMLElement;
  renderParsedItemBlock: (item: ParsedItem, duplicateSlot?: string | null) => HTMLElement;
}

export function renderTextWindowBody(deps: TextWindowBodyDeps): void {
  const { el, h, parsed, rawLines, nonEmptyBody, meta, session, makeTileSpriteEl, renderParsedItemBlock } = deps;

  if (isDiscoveriesWindow(parsed.title, rawLines)) {
    const entries = parseDiscoveriesLines(rawLines);
    h.textContent = t("codex.title", "Discoveries Codex");
    const discovered = entries.filter((e) => !e.roleKnown);
    const sub = document.createElement("p");
    sub.className = "modal-subtitle";
    sub.textContent = tf("codex.subtitle", "{discovered} identified this run · {total} total known item types.", {
      discovered: discovered.length,
      total: entries.length,
    });
    el.appendChild(sub);

    let onlyRunDiscovered = discovered.length > 0;
    const tabs = document.createElement("div");
    tabs.className = "preset-chips";
    const btnRun = document.createElement("button");
    btnRun.type = "button";
    btnRun.textContent = tf("codex.this_run", "This Run ({count})", { count: discovered.length });
    const btnAll = document.createElement("button");
    btnAll.type = "button";
    btnAll.textContent = tf("codex.all_known", "All Known ({count})", { count: entries.length });
    tabs.append(btnRun, btnAll);
    el.appendChild(tabs);

    const list = document.createElement("div");
    list.className = "menu-list";
    el.appendChild(list);

    const renderCodex = () => {
      btnRun.classList.toggle("active", onlyRunDiscovered);
      btnAll.classList.toggle("active", !onlyRunDiscovered);
      list.replaceChildren();
      const shown = onlyRunDiscovered ? discovered : entries;
      let lastCat = "";
      for (const entry of shown) {
        if (entry.category !== lastCat) {
          lastCat = entry.category;
          const hdr = document.createElement("div");
          hdr.className = "menu-item-hdr";
          hdr.textContent = t(`inv.${entry.category}`, entry.category);
          list.appendChild(hdr);
        }
        const row = document.createElement("div");
        row.className = "morgue-inv-row";
        const tid = resolveItemTileId(meta, `${entry.name} ${entry.category}`);
        if (tid !== null) row.appendChild(makeTileSpriteEl(tid, meta));

        const body = document.createElement("div");
        body.className = "inv-item-text";
        const dispName = formatDisplayItem(entry.name);
        const titleRow = document.createElement("div");
        titleRow.className = "item-title-row";
        titleRow.textContent = dispName.text;
        if (dispName.hoverEn) titleRow.title = `English: ${dispName.hoverEn}`;
        body.appendChild(titleRow);

        const badges = document.createElement("div");
        badges.className = "item-badges";
        if (entry.appearance) {
          const ap = document.createElement("span");
          ap.className = "pill pill-enchant";
          const dispAp = formatDisplayAppearance(entry.appearance);
          ap.textContent = dispAp;
          if (isLocalized() && dispAp !== entry.appearance) ap.title = enHintTitle(entry.appearance);
          badges.appendChild(ap);
        }
        const src = document.createElement("span");
        src.className = entry.roleKnown ? "pill pill-uncursed" : "pill pill-blessed";
        src.textContent = entry.roleKnown
          ? t("codex.role_known", "Role Known")
          : t("codex.discovered", "Discovered");
        badges.appendChild(src);
        body.appendChild(badges);
        row.appendChild(body);
        list.appendChild(row);
      }
    };

    btnRun.onclick = () => {
      onlyRunDiscovered = true;
      renderCodex();
    };
    btnAll.onclick = () => {
      onlyRunDiscovered = false;
      renderCodex();
    };
    renderCodex();
  } else if (isItemListWindowTitle(parsed.title) && nonEmptyBody.length > 0) {
    const promptTitle = parsed.title;
    const isBoHPrompt = /\bbag of holding\b/i.test(promptTitle);
    const isCursedBoHPrompt = /\bcursed\b/i.test(promptTitle) && isBoHPrompt;
    const isPutInPrompt = /\bput\b.*\bin\b/i.test(promptTitle);
    const isTakeOutPrompt = /\btake\b.*\bout\b/i.test(promptTitle);
    if (
      isCursedBoHPrompt ||
      (isTakeOutPrompt && /\bcursed\b.*\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))
    ) {
      const banner = document.createElement("div");
      banner.className = "modal-safety-banner";
      banner.textContent = t(
        "safety.cursed_boh",
        "Cursed Bag of Holding warning: taking items out can permanently vanish them. Uncurse with Holy Water or Remove Curse first."
      );
      el.appendChild(banner);
    } else if (isPutInPrompt && (isBoHPrompt || /\bbag of holding\b/i.test(session.messages.slice(-4).join(" ")))) {
      const banner = document.createElement("div");
      banner.className = "modal-safety-banner warn";
      banner.textContent = t(
        "safety.boh_put",
        "Bag of Holding safety: never put a Wand of Cancellation, Bag of Tricks, or another Bag of Holding inside."
      );
      el.appendChild(banner);
    }

    const list = document.createElement("div");
    list.className = "menu-list";
    for (const line of nonEmptyBody) {
      if (shouldHideTerminalHint(line)) continue;
      const isSubHdr = line.endsWith(":");
      if (isSubHdr) {
        const hdr = document.createElement("div");
        hdr.className = "menu-item-hdr";
        const hdrKey = line.replace(/:$/, "").trim();
        hdr.textContent = t(`inv.${hdrKey}`, formatDisplayMessage(line));
        list.appendChild(hdr);
        continue;
      }
      const row = document.createElement("div");
      row.className = "morgue-inv-row";
      const tid = resolveItemTileId(meta, line);
      if (tid !== null) {
        row.appendChild(makeTileSpriteEl(tid, meta));
      }
      row.appendChild(renderParsedItemBlock(parseItemDescription(line)));
      list.appendChild(row);
    }
    el.appendChild(list);
  } else if (parsed.mode === "prose" && parsed.paragraphs.length > 0) {
    const prose = document.createElement("div");
    prose.className = "lore-prose";
    for (const para of parsed.paragraphs) {
      const p = document.createElement("p");
      p.textContent = formatDisplayMessage(para);
      prose.appendChild(p);
    }
    el.appendChild(prose);
  } else {
    const pre = document.createElement("pre");
    pre.className = "text-win-pre";
    const rawBlock = parsed.rawText || rawLines.join("\n");
    pre.textContent = isLocalized()
      ? rawBlock
          .split("\n")
          .map((ln: string) => (/[-+|]{4,}|\S[ ]{3,}\S/.test(ln) ? ln : formatDisplayMessage(ln)))
          .join("\n")
      : rawBlock;
    el.appendChild(pre);
  }
}
