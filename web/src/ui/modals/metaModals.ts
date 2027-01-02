import type { NetHackBrowserSession } from "../../engine/session";
import { t } from "../../i18n/index";
import type { ReplayRecorder } from "../../replay/recorder";
import { buildHallOfFameTable, makeEl, type HallOfFameEntry } from "../domHelpers";

export function openHallOfFameModal(
  hof: ReadonlyArray<HallOfFameEntry>,
  showModal: (contentFn: (el: HTMLElement) => void) => void,
  onBack: () => void
): void {
  showModal((el) => {
    el.appendChild(makeEl("h3", "modal-title", t("hof.title", "Local Hall of Fame")));
    if (hof.length === 0) {
      el.appendChild(
        makeEl("p", "modal-subtitle", t("hof.empty", "No completed descents recorded yet."))
      );
    } else {
      el.appendChild(buildHallOfFameTable(hof, 48));
    }
    const actions = makeEl("div", "modal-actions");
    const backBtn = makeEl("button", "active", t("modal.back", "Back"));
    backBtn.type = "button";
    backBtn.onclick = onBack;
    actions.appendChild(backBtn);
    el.appendChild(actions);
  });
}

export interface SaveExportModalDeps {
  savedFiles: Record<string, Uint8Array>;
  activeHeroName: string;
  session: NetHackBrowserSession;
  replayRecorder: ReplayRecorder;
  resetEndgameFlags: () => void;
  showModal: (contentFn: (el: HTMLElement) => void) => void;
  hideModal: () => void;
  showStartModal: () => void;
  showReplayModal: (returnTo?: () => void) => void;
}

export function openSaveExportModal(deps: SaveExportModalDeps): void {
  const {
    savedFiles,
    activeHeroName,
    session,
    replayRecorder,
    resetEndgameFlags,
    showModal,
    hideModal,
    showStartModal,
    showReplayModal,
  } = deps;

  showModal((el) => {
    el.appendChild(makeEl("h3", "modal-title", t("save.title", "Run Saved Safely")));
    el.appendChild(
      makeEl(
        "p",
        "modal-subtitle",
        t(
          "save.body",
          "Your NetHack 5.0.1 run is stored in browser IndexedDB. Download a portable .nhsav backup to transfer devices or guard against browser storage cleanup."
        )
      )
    );

    const actions = makeEl("div", "modal-actions");

    const dl = makeEl("button", "active", t("save.download", "Download .nhsav Backup"));
    dl.type = "button";
    dl.onclick = () => {
      const payload: Record<string, string> = {};
      for (const [k, u8] of Object.entries(savedFiles)) {
        let bin = "";
        for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
        payload[k] = btoa(bin);
      }
      const blob = new Blob(
        [JSON.stringify({ engine: "NetHack-5.0.1", hero: activeHeroName, files: payload })],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeHeroName}.nhsav`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    };

    const resume = makeEl("button", undefined, t("save.resume", "Resume Saved Run"));
    resume.type = "button";
    resume.onclick = () => {
      resetEndgameFlags();
      hideModal();
      void replayRecorder.restoreFromIndexedDb(activeHeroName);
      session.start(["-u", activeHeroName]);
    };

    const replayBtn = makeEl("button", undefined, t("morgue.replay_btn", "Replay & Export MP4"));
    replayBtn.type = "button";
    replayBtn.onclick = () => showReplayModal(() => openSaveExportModal(deps));

    const newRun = makeEl("button", undefined, t("save.new_game", "New Game"));
    newRun.type = "button";
    newRun.onclick = () => showStartModal();

    actions.append(newRun, replayBtn, dl, resume);
    el.appendChild(actions);
  });
}

export function openControlsGuideModal(
  session: NetHackBrowserSession,
  showModal: (contentFn: (el: HTMLElement) => void) => void,
  hideModal: () => void
): void {
  showModal((el) => {
    el.appendChild(makeEl("h3", "modal-title", t("guide.title", "Controls & Quick Guide")));

    const grid = makeEl("div", "controls-guide-grid");
    const addSection = (title: string, rows: ReadonlyArray<[string, string]>) => {
      const card = makeEl("div", "stat-sheet-card");
      card.appendChild(makeEl("div", "stat-sheet-hdr", title));
      for (const [k, desc] of rows) {
        const r = makeEl("div", "controls-guide-row");
        r.append(makeEl("span", "controls-guide-key", k), makeEl("span", undefined, desc));
        card.appendChild(r);
      }
      grid.appendChild(card);
    };

    addSection(t("guide.sec.modern", "Modern Controls"), [
      [t("guide.row.wasd.k", "WASD / Arrows"), t("guide.row.wasd.v", "Move & melee attack")],
      [t("guide.row.diag.k", "Home / PgUp / End / PgDn"), t("guide.row.diag.v", "Move diagonally")],
      [t("guide.row.space.k", "Space / Enter"), t("guide.row.space.v", "Run context action or wait")],
      [t("guide.row.tab.k", "Tab"), t("guide.row.tab.v", "Switch actions & buttons")],
      [t("guide.row.palette.k", "Q / /"), t("guide.row.palette.v", "Command palette")],
      [t("guide.row.bag.k", "E"), t("guide.row.bag.v", "Visual Bag")],
      [t("guide.row.explore.k", "F / R / ."), t("guide.row.explore.v", "Auto-Explore / Search / Wait")],
    ]);

    addSection(t("guide.sec.mouse", "Mouse & Touch"), [
      [t("guide.row.click.k", "Click / Tap tile"), t("guide.row.click.v", "Walk, attack, or open door")],
      [t("guide.row.rclick.k", "Right-click / Long-press"), t("guide.row.rclick.v", "Tile context actions")],
      [t("guide.row.hover.k", "Hover tile"), t("guide.row.hover.v", "Inspect monster HP & loot")],
      [t("guide.row.zoom.k", "- / + · Pinch"), t("guide.row.zoom.v", "Zoom map")],
      [t("guide.row.pad.k", "Pad button"), t("guide.row.pad.v", "Mobile 8-way thumb D-pad")],
      [t("guide.row.classic.k", "Keys: Classic"), t("guide.row.classic.v", "Classic vi-keys & a–z slots")],
    ]);

    el.appendChild(grid);

    const actions = makeEl("div", "modal-actions");
    const encBtn = makeEl("button", undefined, t("guide.enc_btn", "Symbol Encyclopedia"));
    encBtn.type = "button";
    encBtn.onclick = () => {
      hideModal();
      session.sendKey("/");
    };
    const closeBtn = makeEl("button", "active", t("modal.close", "Close"));
    closeBtn.type = "button";
    closeBtn.onclick = () => hideModal();
    actions.append(encBtn, closeBtn);
    el.appendChild(actions);
  });
}
