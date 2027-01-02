import { BL_FIELD } from "../../engine/protocol";
import type { NetHackBrowserSession } from "../../engine/session";
import {
  enHintTitle,
  formatDisplayAttrSectionTitle,
  formatDisplayAttributeLine,
  formatDisplayConductLine,
  formatDisplayDeathCause,
  formatDisplayHeroTitle,
  formatDisplayLevel,
  formatDisplayMessage,
  formatDisplayMonster,
  formatDisplayStashSpot,
  isLocalized,
  t,
  tAlignmentLabel,
  tStatAbbrev,
  tf,
} from "../../i18n/index";
import type { AtlasMeta, WebGL2DungeonRenderer } from "../../render/webgl2";
import { buildAscensionCrestSvg, buildCarvedTombstoneSvg } from "../cinematics";
import { isAscensionNarration, parseTombstoneData, resolveMorgueGold } from "../cinematicsDetect";
import { buildHallOfFameTable, makeEl, type HallOfFameEntry } from "../domHelpers";
import { findDuplicateItemSlots, parseInventoryItems } from "../inventory";
import {
  classifyLogCategory,
  extractDeathCause,
  extractFinalScore,
  formatLogLine,
  isEngineNoiseMessage,
  parseAttributesWindow,
  parseConductsWindow,
  parseGenocidedWindow,
  parseItemDescription,
  parseMorgueAttributes,
  parseVanquishedWindow,
  shouldShowVanquishedCountBadge,
  type ParsedItem,
} from "../textParser";

export interface MorgueModalDeps {
  session: NetHackBrowserSession;
  renderer: WebGL2DungeonRenderer;
  activeHeroName: string;
  recordHallOfFame: (entry: HallOfFameEntry) => HallOfFameEntry[];
  clearCaptureFlags: () => void;
  makeTileSpriteEl: (tileId: number, meta: AtlasMeta | null) => HTMLElement;
  renderParsedItemBlock: (item: ParsedItem, duplicateSlot?: string | null) => HTMLElement;
  showModal: (contentFn: (el: HTMLElement) => void, frameless?: boolean) => void;
  showReplayModal: (returnTo?: () => void) => void;
  showStartModal: () => void;
}

export function openDeathSummaryModal(deps: MorgueModalDeps): void {
  const {
    session,
    renderer,
    activeHeroName,
    recordHallOfFame,
    clearCaptureFlags,
    makeTileSpriteEl,
    renderParsedItemBlock,
    showModal,
    showReplayModal,
    showStartModal,
  } = deps;

  const title = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
  const dlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
  const [hp, hpMax] = session.getHP();
  const [pw, pwMax] = session.getPw();
  const ac = session.getStatusStr(BL_FIELD.AC, "10");
  const xp = session.getStatusNum(BL_FIELD.XP, 1);
  const gold = session.getStatusNum(BL_FIELD.GOLD, 0);
  const turns = session.getStatusNum(BL_FIELD.TIME, 1);
  const align = session.getStatusStr(BL_FIELD.ALIGN, "");
  const attrs = [
    `St:${session.getStatusStr(BL_FIELD.STR, "-")}`,
    `Dx:${session.getStatusStr(BL_FIELD.DX, "-")}`,
    `Co:${session.getStatusStr(BL_FIELD.CO, "-")}`,
    `In:${session.getStatusStr(BL_FIELD.IN, "-")}`,
    `Wi:${session.getStatusStr(BL_FIELD.WI, "-")}`,
    `Ch:${session.getStatusStr(BL_FIELD.CH, "-")}`,
  ].join(" ");

  const ripBlock = session.capturedDisclosures.find(
    (d) => /\bREST\b/i.test(d) && (/\bPEACE\b/i.test(d) || d.includes("IN PEACE")),
  );
  const recentMsgs = session.messages.filter((m) => !isEngineNoiseMessage(m)).slice(-20);
  const finalScore = extractFinalScore(session.messages);
  const rawDeathMsg = extractDeathCause(recentMsgs, session.exitBanner);
  const ascended =
    isAscensionNarration(recentMsgs) ||
    /ascend to the status|demigod|gift of immortality|went to your reward/i.test(rawDeathMsg);
  const escaped =
    !ascended &&
    /escaped the dungeon|permits you to live|gains dominion/i.test(rawDeathMsg);

  const stoneInfo =
    !ascended && !escaped
      ? parseTombstoneData(ripBlock ? ripBlock.split("\n") : [], title, gold, rawDeathMsg, dlvl)
      : null;
  const stoneCause = ripBlock && stoneInfo ? stoneInfo.causeLines.join(" ").trim() : "";
  const deathMsg =
    stoneCause &&
    !/^(?:died|perished in the dungeons of doom)\.?$/i.test(stoneCause) &&
    (/^(?:you die\.{0,3}|you turn(?:ed)? to stone\.?|perished in the dungeons of doom\.?)$/i.test(rawDeathMsg) ||
      /^\d+\s+(?:\d+\s+)?\S+-[A-Za-z]{3}-/.test(rawDeathMsg) ||
      !/killed by|shot |petrified|choked|drowned|burned|starv|poison|crushed|slime|fell |zapped|strangled|dissolved/i.test(
        rawDeathMsg,
      ))
      ? stoneCause
      : rawDeathMsg;
  const totalGold = resolveMorgueGold(gold, stoneInfo?.gold);

  const hof = recordHallOfFame({
    hero: title,
    dlvl,
    turns,
    gold: totalGold,
    xp,
    score: finalScore ?? undefined,
    ascended,
    cause: deathMsg.slice(0, 80),
    date: new Date().toISOString().slice(0, 10),
  });

  clearCaptureFlags();

  const hasIdentified = session.finalIdentifiedItems.length > 0;
  const finalItems = parseInventoryItems(hasIdentified ? session.finalIdentifiedItems : session.inventory);
  const finalContainers = session.finalIdentifiedContainers;
  const vanquished = parseVanquishedWindow(session.finalVanquishedLines);
  const finalAttrSections = parseAttributesWindow(session.finalAttributesLines).sections;
  const finalConducts = parseConductsWindow(session.finalConductLines);
  const finalGenocided = parseGenocidedWindow(session.finalGenocidedLines);
  const meta = renderer.getAtlasMeta();

  const morgueText = [
    ascended
      ? "=== NetHack 5.0.1 Ascension Record ==="
      : escaped
      ? "=== NetHack 5.0.1 Dungeon Escape Record ==="
      : "=== NetHack 5.0.1 Run Morgue ===",
    `Hero:   ${title} (${align})`,
    `Outcome: ${deathMsg}`,
    `Depth:  ${dlvl} | Turns: ${turns} | XP: ${xp} | Gold: ${totalGold} Au | Vanquished: ${vanquished.total}`,
    `Vitals: HP ${hp}/${hpMax} | Pw ${pw}/${pwMax} | AC ${ac}`,
    `Attrs:  ${attrs}`,
    "",
    ripBlock ? ripBlock + "\n" : "",
    "Final Messages:",
    ...recentMsgs.map((m) => `  - ${m}`),
    "",
    hasIdentified ? "Identified Possessions:" : "Final Inventory:",
    ...(finalItems.length ? finalItems.map((it) => `  ${it.slot} - ${it.text}`) : ["  (empty)"]),
    ...finalContainers.flatMap((c) => ["", `${c.title}:`, ...c.items.map((line) => `  - ${line}`)]),
    ...(vanquished.entries.length
      ? ["", `Vanquished Creatures (${vanquished.total}):`, ...vanquished.entries.map((v) => `  - ${v.raw}`)]
      : []),
    ...(finalAttrSections.length
      ? [
          "",
          "Final Intrinsics & Attributes:",
          ...finalAttrSections.flatMap((s) => [`  [${s.title}]`, ...s.items.map((i) => `    - ${i}`)]),
        ]
      : []),
    ...(finalConducts.length ? ["", "Voluntary Conducts:", ...finalConducts.map((c) => `  - ${c}`)] : []),
    ...(finalGenocided.length ? ["", "Genocided Species:", ...finalGenocided.map((g) => `  - ${g}`)] : []),
  ].join("\n");

  let morgueTab: "gear" | "vanquished" | "intrinsics" = "gear";

  const renderMorgueModal = () =>
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = ascended
        ? t("morgue.ascended", "Victory! You Ascended!")
        : escaped
        ? t("morgue.escaped", "Escaped the Dungeon!")
        : t("morgue.died", "You Have Perished");
      el.appendChild(h);

      const banner = document.createElement("div");
      banner.className = ascended || escaped ? "morgue-banner ascended" : "morgue-banner";
      const modeTag = ascended
        ? t("morgue.mode.ascended", "Ascended to Demigodhood")
        : escaped
        ? t("morgue.mode.escaped", "Survived & Escaped")
        : t("morgue.mode.permadeath", "Pure Permadeath");
      const killTag =
        vanquished.total > 0
          ? tf("morgue.kill_tag", " · {count} Vanquished", { count: vanquished.total })
          : "";
      const bannerTop = document.createElement("div");
      bannerTop.append(
        makeEl("strong", undefined, formatDisplayHeroTitle(title)),
        document.createTextNode(` · ${formatDisplayLevel(dlvl)}${killTag} · ${modeTag}`)
      );
      banner.append(bannerTop, makeEl("div", "morgue-cause", formatDisplayDeathCause(deathMsg)));
      el.appendChild(banner);

      const statGrid = document.createElement("div");
      statGrid.className = "morgue-stats";
      const displayHp = !ascended && !escaped ? 0 : hp;
      const stats: Array<[string, string]> = [
        [t("morgue.stat.depth", "Depth"), formatDisplayLevel(dlvl)],
        [t("morgue.stat.turns", "Turns"), turns.toLocaleString("en-US")],
        [t("morgue.stat.hp", "HP / Max"), `${displayHp} / ${hpMax}`],
        [t("morgue.stat.pw", "Pw / Max"), `${pw} / ${pwMax}`],
        [t("morgue.stat.ac", "Armor Class"), ac],
        [t("morgue.stat.xp", "XP Level"), String(xp)],
        [t("morgue.stat.gold", "Gold"), `${totalGold.toLocaleString("en-US")} Au`],
        ...(finalScore !== null
          ? [[t("morgue.stat.score", "Score"), finalScore.toLocaleString("en-US")] as [string, string]]
          : []),
        [t("morgue.stat.align", "Alignment"), align ? tAlignmentLabel(align) : "-"],
      ];
      for (const [lbl, val] of stats) {
        const box = makeEl("div", "morgue-stat");
        box.append(makeEl("div", "morgue-stat-lbl", lbl), makeEl("div", "morgue-stat-val", val));
        statGrid.appendChild(box);
      }

      const parsedAttrs = parseMorgueAttributes(attrs);
      const attrStrip = document.createElement("div");
      if (parsedAttrs.length > 0) {
        attrStrip.className = "morgue-attr-pills";
        for (const a of parsedAttrs) {
          const pill = makeEl("span", "morgue-attr-pill");
          pill.append(makeEl("span", "morgue-attr-k", tStatAbbrev(a.label)), makeEl("span", "morgue-attr-v", a.value));
          attrStrip.appendChild(pill);
        }
      } else {
        attrStrip.className = "modal-subtitle";
        attrStrip.style.marginBottom = "10px";
        attrStrip.textContent = tf("morgue.attrs_line", "Attributes: {attrs}", { attrs });
      }
      const heroSplit = document.createElement("div");
      heroSplit.className = "morgue-memorial-row";
      if (ascended || escaped) {
        heroSplit.appendChild(
          buildAscensionCrestSvg({
            name: title,
            dlvl,
            gold: totalGold,
            turns,
            year: String(new Date().getFullYear()),
          })
        );
      } else if (stoneInfo) {
        heroSplit.appendChild(buildCarvedTombstoneSvg(stoneInfo));
      }
      const rightCol = document.createElement("div");
      rightCol.className = "morgue-memorial-stats";
      rightCol.appendChild(statGrid);
      rightCol.appendChild(attrStrip);
      heroSplit.appendChild(rightCol);
      el.appendChild(heroSplit);

      const hasIntrinsicsOrConducts =
        finalAttrSections.length > 0 || finalConducts.length > 0 || finalGenocided.length > 0;
      const tabsRow = document.createElement("div");
      tabsRow.className = "morgue-tabs";
      const mkTab = (id: "gear" | "vanquished" | "intrinsics", label: string) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        if (morgueTab === id) b.classList.add("active");
        b.onclick = () => {
          morgueTab = id;
          renderMorgueModal();
        };
        return b;
      };
      tabsRow.append(
        mkTab("gear", t("morgue.tab.gear", "Gear & Moments")),
        mkTab("vanquished", `${t("morgue.tab.vanquished", "Vanquished")} (${vanquished.total})`),
        mkTab("intrinsics", t("morgue.tab.intrinsics", "Intrinsics & Conducts"))
      );
      el.appendChild(tabsRow);

      if (morgueTab === "gear") {
        if (finalItems.length > 0) {
          const invHdr = document.createElement("div");
          invHdr.className = "morgue-section-hdr";
          invHdr.textContent = hasIdentified
            ? tf("morgue.identified_possessions", "Identified Possessions ({count})", {
                count: finalItems.length,
              })
            : tf("morgue.final_possessions", "Final Possessions ({count})", {
                count: finalItems.length,
              });
          el.appendChild(invHdr);
          const morgueDupSlots = findDuplicateItemSlots(
            finalItems.map((it) => ({ slot: it.slot, name: it.parsed.name, customLabel: it.parsed.customLabel }))
          );
          const invBox = document.createElement("div");
          invBox.className = "morgue-inv-grid";
          for (const it of finalItems) {
            const row = document.createElement("div");
            row.className = "morgue-inv-row";
            row.appendChild(makeTileSpriteEl(it.tileId, meta));
            row.appendChild(renderParsedItemBlock(it.parsed, morgueDupSlots.has(it.slot) ? it.slot : null));
            invBox.appendChild(row);
          }
          el.appendChild(invBox);
        }

        for (const c of finalContainers) {
          if (c.items.length === 0) continue;
          const cHdr = document.createElement("div");
          cHdr.className = "morgue-section-hdr";
          cHdr.textContent = `${formatDisplayStashSpot(c.title)} (${c.items.length})`;
          el.appendChild(cHdr);
          const cBox = document.createElement("div");
          cBox.className = "morgue-inv-grid";
          for (const rawLine of c.items) {
            const row = document.createElement("div");
            row.className = "morgue-inv-row";
            row.appendChild(renderParsedItemBlock(parseItemDescription(rawLine)));
            cBox.appendChild(row);
          }
          el.appendChild(cBox);
        }

        if (recentMsgs.length > 0) {
          const logHdr = document.createElement("div");
          logHdr.className = "morgue-section-hdr";
          logHdr.textContent = t("morgue.final_moments", "Final Moments");
          el.appendChild(logHdr);
          const feed = document.createElement("div");
          feed.className = "morgue-inv-grid";
          for (const msg of recentMsgs.slice(-6)) {
            const row = document.createElement("div");
            row.className = `msg-line cat-${classifyLogCategory(msg)}`;
            row.textContent = formatDisplayMessage(formatLogLine(msg));
            feed.appendChild(row);
          }
          el.appendChild(feed);
        }

        if (hof.length > 0) {
          const hofHdr = makeEl("div", "morgue-section-hdr", t("hof.title", "Local Hall of Fame"));
          el.appendChild(hofHdr);
          el.appendChild(buildHallOfFameTable(hof.slice(0, 5), 44));
        }
      } else if (morgueTab === "vanquished") {
        const vHdr = document.createElement("div");
        vHdr.className = "morgue-section-hdr";
        vHdr.textContent = tf("info.vanquished_count", "Vanquished Creatures ({count})", {
          count: vanquished.total,
        });
        el.appendChild(vHdr);
        if (vanquished.entries.length === 0) {
          const p = document.createElement("p");
          p.className = "modal-subtitle";
          p.textContent = t("info.vanquished_run_empty", "No creatures were vanquished during this run.");
          el.appendChild(p);
        } else {
          const vBox = document.createElement("div");
          vBox.className = "morgue-inv-grid";
          for (const v of vanquished.entries) {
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
      } else {
        if (!hasIntrinsicsOrConducts) {
          const p = document.createElement("p");
          p.className = "modal-subtitle";
          p.textContent = t(
            "morgue.no_intrinsics",
            "No final intrinsics or conducts were captured for this run."
          );
          el.appendChild(p);
        } else {
          const sheet = document.createElement("div");
          sheet.className = "stat-sheet morgue-stat-sheet";
          for (const sec of finalAttrSections) {
            const card = document.createElement("div");
            card.className = "stat-sheet-card";
            const st = document.createElement("div");
            st.className = "stat-sheet-hdr";
            st.textContent = formatDisplayAttrSectionTitle(sec.title);
            card.appendChild(st);
            const grid = document.createElement("div");
            grid.className = "stat-trait-list";
            for (const line of sec.items) {
              const pill = document.createElement("span");
              pill.className = "stat-trait-pill";
              pill.textContent = formatDisplayAttributeLine(line);
              if (isLocalized() && pill.textContent !== line) pill.title = enHintTitle(line);
              grid.appendChild(pill);
            }
            card.appendChild(grid);
            sheet.appendChild(card);
          }
          if (finalConducts.length > 0) {
            const card = document.createElement("div");
            card.className = "stat-sheet-card";
            const st = document.createElement("div");
            st.className = "stat-sheet-hdr";
            st.textContent = t("morgue.conducts_hdr", "Voluntary Conducts & Achievements");
            card.appendChild(st);
            const grid = document.createElement("div");
            grid.className = "stat-trait-list";
            for (const c of finalConducts) {
              if (/^[A-Za-z][A-Za-z\s]{2,32}:$/.test(c)) continue;
              const pill = document.createElement("span");
              pill.className = "stat-trait-pill";
              pill.textContent = formatDisplayConductLine(c);
              if (isLocalized() && pill.textContent !== c) pill.title = enHintTitle(c);
              grid.appendChild(pill);
            }
            card.appendChild(grid);
            sheet.appendChild(card);
          }
          if (finalGenocided.length > 0) {
            const card = document.createElement("div");
            card.className = "stat-sheet-card";
            const st = document.createElement("div");
            st.className = "stat-sheet-hdr";
            st.textContent = t("morgue.genocided_hdr", "Genocided Species");
            card.appendChild(st);
            const grid = document.createElement("div");
            grid.className = "stat-trait-list";
            for (const g of finalGenocided) {
              const pill = document.createElement("span");
              pill.className = "pill pill-cursed";
              const dispG = formatDisplayMonster(g);
              pill.textContent = dispG.text;
              if (dispG.hoverEn) pill.title = `English: ${dispG.hoverEn}`;
              grid.appendChild(pill);
            }
            card.appendChild(grid);
            sheet.appendChild(card);
          }
          el.appendChild(sheet);
        }
      }

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const replayBtn = document.createElement("button");
      replayBtn.id = "btn-morgue-replay";
      replayBtn.type = "button";
      replayBtn.textContent = t("morgue.replay_btn", "Replay & Export MP4");
      replayBtn.onclick = () => showReplayModal(renderMorgueModal);
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.textContent = ascended
        ? t("morgue.copy_ascension", "Copy Ascension Record")
        : t("morgue.copy", "Copy Morgue Report");
      copyBtn.onclick = () => {
        navigator.clipboard?.writeText(morgueText).catch(() => {});
        copyBtn.textContent = t("morgue.copied", "Copied!");
      };
      const againBtn = document.createElement("button");
      againBtn.type = "button";
      againBtn.className = "active";
      againBtn.textContent = t("morgue.new_game", "New Descent");
      againBtn.onclick = () => showStartModal();
      actions.append(replayBtn, copyBtn, againBtn);
      el.appendChild(actions);
    });
  renderMorgueModal();
}
