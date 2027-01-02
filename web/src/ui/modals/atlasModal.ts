import { BL_FIELD } from "../../engine/protocol";
import type { NetHackBrowserSession } from "../../engine/session";
import {
  formatDisplayItem,
  formatDisplayLevel,
  formatDisplayStashSpot,
  isLocalized,
  t,
  tAtlasFeature,
  tBranchName,
  tf,
} from "../../i18n/index";
import type { ContextAction } from "../contextBubble";
import {
  searchStashLedger,
  type AtlasBranchName,
  type DungeonAtlasState,
} from "../dungeonAtlas";

export interface AtlasModalDeps {
  session: NetHackBrowserSession;
  dungeonAtlas: DungeonAtlasState;
  heroSheetEl: HTMLElement;
  btnHeroSheetEl: HTMLElement;
  modalBackdropEl: HTMLElement;
  getActiveTab: () => "branches" | "stash";
  setActiveTab: (tab: "branches" | "stash") => void;
  syncDungeonAtlasState: (dlvl: string) => void;
  hideContextBubble: () => void;
  closeActionsDeck: () => void;
  showModal: (contentFn: (el: HTMLElement) => void, frameless?: boolean) => void;
  hideModal: () => void;
  executeContextAction: (act: ContextAction) => void;
}

export function openDungeonAtlasModal(deps: AtlasModalDeps): void {
  const {
    session,
    dungeonAtlas,
    heroSheetEl,
    btnHeroSheetEl,
    modalBackdropEl,
    getActiveTab,
    setActiveTab,
    syncDungeonAtlasState,
    hideContextBubble,
    closeActionsDeck,
    showModal,
    hideModal,
    executeContextAction,
  } = deps;

  hideContextBubble();
  closeActionsDeck();
  heroSheetEl.classList.add("hidden");
  btnHeroSheetEl.classList.remove("active");

  const curDlvl = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");
  syncDungeonAtlasState(curDlvl);

  const renderBody = (el: HTMLElement) => {
    el.replaceChildren();
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("atlas.title", "Dungeon Atlas & Stash Ledger");
    el.appendChild(h);

    const tabs = document.createElement("div");
    tabs.className = "atlas-tabs";
    const mkTab = (id: "branches" | "stash", label: string) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (getActiveTab() === id) b.classList.add("active");
      b.onclick = () => {
        setActiveTab(id);
        renderBody(el);
      };
      return b;
    };
    const totalStashItems = searchStashLedger(dungeonAtlas, "", curDlvl).length;
    tabs.append(
      mkTab("branches", `${t("atlas.branches", "Branches")} (${Object.keys(dungeonAtlas.levels).length})`),
      mkTab("stash", `${t("atlas.stash", "Stash Search")} (${totalStashItems})`)
    );
    el.appendChild(tabs);

    if (getActiveTab() === "branches") {
      const branchOrder: AtlasBranchName[] = [
        "Main Dungeon",
        "Gnomish Mines",
        "Sokoban",
        "Quest",
        "Castle & Fort",
        "Gehennom",
        "Endgame Planes",
      ];
      const byBranch = new Map<AtlasBranchName, (typeof dungeonAtlas.levels)[string][]>();
      for (const rec of Object.values(dungeonAtlas.levels)) {
        const list = byBranch.get(rec.branch) || [];
        list.push(rec);
        byBranch.set(rec.branch, list);
      }
      const scrollBox = document.createElement("div");
      scrollBox.className = "menu-list";
      for (const br of branchOrder) {
        const list = byBranch.get(br);
        if (!list || list.length === 0) continue;
        list.sort((a, b) => a.depthOrder - b.depthOrder || a.dlvl.localeCompare(b.dlvl));
        const card = document.createElement("div");
        card.className = "atlas-branch-card";
        const bh = document.createElement("div");
        bh.className = "atlas-branch-hdr";
        bh.textContent = tBranchName(br);
        card.appendChild(bh);

        for (const lv of list) {
          const isCur = lv.dlvl === curDlvl;
          const row = document.createElement("div");
          row.className = isCur ? "atlas-level-row current" : "atlas-level-row";
          const dTag = document.createElement("span");
          dTag.className = "atlas-dlvl-tag";
          const lvLabel = formatDisplayLevel(lv.dlvl);
          dTag.textContent = isCur ? `${lvLabel} ●` : lvLabel;
          row.appendChild(dTag);

          for (const feat of lv.features) {
            const p = document.createElement("span");
            p.className =
              feat === "Altar"
                ? "pill pill-blessed"
                : feat === "Shop"
                ? "pill pill-shop"
                : "pill pill-uncursed";
            p.textContent = tAtlasFeature(feat);
            row.appendChild(p);
          }

          const stashCount = Object.values(lv.stashes).reduce((acc, s) => acc + s.items.length, 0);
          if (stashCount > 0) {
            const sp = document.createElement("span");
            sp.className = "pill pill-named";
            sp.textContent = tf("atlas.stashed_count", "{count} stashed", { count: stashCount });
            sp.style.cursor = "pointer";
            sp.onclick = () => {
              setActiveTab("stash");
              renderBody(el);
            };
            row.appendChild(sp);
          }

          if (isCur) {
            const quickGo = (label: string, featureKind: "stairs_down" | "stairs_up" | "magic_portal") => {
              const gb = document.createElement("button");
              gb.type = "button";
              gb.className = "mini-hud-btn";
              gb.style.marginLeft = "4px";
              gb.textContent = label;
              gb.onclick = () => {
                hideModal();
                executeContextAction({
                  id: `atlas_${featureKind}`,
                  label,
                  icon: featureKind === "stairs_down" ? ">" : featureKind === "stairs_up" ? "<" : "^",
                  kind: "goto_feature",
                  featureKind,
                });
              };
              row.appendChild(gb);
            };
            if (lv.features.includes("Stairs Down")) quickGo(t("atlas.go_down", "Go Down"), "stairs_down");
            if (lv.features.includes("Stairs Up")) quickGo(t("atlas.go_up", "Go Up"), "stairs_up");
            if (lv.features.includes("Magic Portal")) quickGo(t("atlas.go_portal", "Go to Portal"), "magic_portal");
          }

          card.appendChild(row);
        }
        scrollBox.appendChild(card);
      }
      if (scrollBox.childElementCount === 0) {
        const empty = document.createElement("p");
        empty.className = "modal-subtitle";
        empty.textContent = t("atlas.empty", "Explore dungeon rooms to populate your branch atlas automatically.");
        scrollBox.appendChild(empty);
      }
      el.appendChild(scrollBox);
    } else {
      const searchInp = document.createElement("input");
      searchInp.className = "modal-input";
      searchInp.type = "text";
      searchInp.placeholder = t(
        "atlas.search_placeholder",
        "Search floor piles & opened containers (e.g. wand, candle, ring)..."
      );
      el.appendChild(searchInp);

      const listEl = document.createElement("div");
      listEl.className = "menu-list";
      el.appendChild(listEl);

      const renderHits = (q: string) => {
        listEl.replaceChildren();
        const hits = searchStashLedger(
          dungeonAtlas,
          q,
          curDlvl,
          isLocalized()
            ? (item, spotTitle, dlvl) =>
                `${formatDisplayItem(item).text} ${formatDisplayStashSpot(spotTitle)} ${formatDisplayLevel(dlvl)}`
            : undefined
        ).slice(0, 60);
        if (hits.length === 0) {
          const empty = document.createElement("p");
          empty.className = "modal-subtitle";
          empty.textContent = q
            ? tf("atlas.stash_no_match", 'No stashed items matching "{query}".', { query: q })
            : t(
                "atlas.stash_empty",
                "Step onto floor loot or open chests/bags to build your cross-floor Stash Ledger."
              );
          listEl.appendChild(empty);
          return;
        }
        for (const hit of hits) {
          const row = document.createElement("div");
          row.className = "atlas-stash-row";
          const main = document.createElement("div");
          main.className = "atlas-stash-main";
          const itEl = document.createElement("div");
          itEl.className = "atlas-stash-item";
          const dispHit = formatDisplayItem(hit.item);
          itEl.textContent = dispHit.text;
          if (dispHit.hoverEn) itEl.title = `English: ${dispHit.hoverEn}`;
          const metaEl = document.createElement("div");
          metaEl.className = "atlas-stash-meta";
          metaEl.textContent = `${formatDisplayLevel(hit.dlvl)} (${tBranchName(hit.branch)}) · ${formatDisplayStashSpot(hit.spotTitle)}`;
          main.append(itEl, metaEl);
          row.appendChild(main);

          if (hit.isCurrentLevel && typeof hit.x === "number" && typeof hit.y === "number") {
            const walkBtn = document.createElement("button");
            walkBtn.type = "button";
            walkBtn.className = "mini-hud-btn";
            walkBtn.textContent = t("atlas.walk_there", "Walk There");
            walkBtn.onclick = () => {
              hideModal();
              executeContextAction({
                id: "atlas_walk_stash",
                label: "Walk to Stash",
                icon: ">",
                kind: "walk",
                targetX: hit.x,
                targetY: hit.y,
              });
            };
            row.appendChild(walkBtn);
          }
          listEl.appendChild(row);
        }
      };

      searchInp.oninput = () => renderHits(searchInp.value);
      renderHits("");
      window.setTimeout(() => searchInp.focus(), 10);
    }

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const nhOverBtn = document.createElement("button");
    nhOverBtn.type = "button";
    nhOverBtn.textContent = t("atlas.nh_overview", "NetHack Overview (Ctrl+O)");
    nhOverBtn.onclick = () => {
      hideModal();
      session.sendKey("\x0f");
    };
    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "active";
    doneBtn.textContent = t("modal.close", "Close");
    doneBtn.onclick = () => hideModal();
    actions.append(nhOverBtn, doneBtn);
    el.appendChild(actions);

    modalBackdropEl.onclick = (ev) => {
      if (ev.target === modalBackdropEl) hideModal();
    };
  };

  showModal(renderBody);
}
