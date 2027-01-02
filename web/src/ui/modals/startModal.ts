import type { NetHackBrowserSession } from "../../engine/session";
import {
  enHintTitle,
  getLocale,
  getSupportedLocales,
  isLocalized,
  setLocale,
  t,
  tRaceName,
  tRoleName,
  tRoleTag,
} from "../../i18n/index";
import type { AtlasMeta, WebGL2DungeonRenderer } from "../../render/webgl2";
import type { ReplayRecorder } from "../../replay/recorder";
import { makeEl, type HallOfFameEntry } from "../domHelpers";
import { findTileIdByName } from "../tileLookup";

const STARTER_ROLES: ReadonlyArray<{
  role: string;
  race: string;
  gender: string;
  align: string;
  tag: string;
  spriteLookup?: string;
}> = [
  { role: "Valkyrie", race: "dwarf", gender: "female", align: "lawful", tag: "Best starter" },
  { role: "Barbarian", race: "human", gender: "male", align: "neutral", tag: "High HP melee" },
  { role: "Samurai", race: "human", gender: "male", align: "lawful", tag: "Katana + bow" },
  { role: "Wizard", race: "elf", gender: "female", align: "chaotic", tag: "Spells + cloak" },
  { role: "Rogue", race: "human", gender: "male", align: "chaotic", tag: "Daggers + stealth" },
  { role: "Archeologist", race: "dwarf", gender: "male", align: "lawful", tag: "Pick-axe + whip" },
  { role: "Knight", race: "human", gender: "male", align: "lawful", tag: "Lance + jump" },
  { role: "Monk", race: "human", gender: "female", align: "lawful", tag: "Martial arts + spells" },
  { role: "Priest", race: "human", gender: "male", align: "neutral", tag: "BUC sense + mace" },
  { role: "Healer", race: "gnome", gender: "female", align: "neutral", tag: "Healing + stethoscope" },
  { role: "Ranger", race: "elf", gender: "female", align: "chaotic", tag: "Bow + cloak" },
  {
    role: "Caveman",
    race: "human",
    gender: "male",
    align: "lawful",
    tag: "Club + sling",
    spriteLookup: "cave dweller",
  },
  { role: "Tourist", race: "human", gender: "male", align: "neutral", tag: "Camera + gold" },
];

export interface StartModalDeps {
  session: NetHackBrowserSession;
  renderer: WebGL2DungeonRenderer;
  replayRecorder: ReplayRecorder;
  floorBarEl: HTMLElement;
  lowHpVignetteEl: HTMLElement;
  getActiveHeroName: () => string;
  setActiveHeroName: (name: string) => void;
  setActiveHeroRaceRole: (rr: string) => void;
  consumePendingImportFiles: () => Record<string, Uint8Array> | undefined;
  resetEndgameFlags: () => void;
  clearAllWorldBubbles: () => void;
  resetContextHints: () => void;
  loadHallOfFame: () => HallOfFameEntry[];
  makeTileSpriteEl: (tileId: number, meta: AtlasMeta | null) => HTMLElement;
  showModal: (contentFn: (el: HTMLElement) => void, frameless?: boolean) => void;
  hideModal: () => void;
  showReplayModal: (returnTo?: () => void) => void;
  showHallOfFameModal: (onBack: () => void) => void;
}

function createGlobeSvgIcon(): SVGSVGElement {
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

function createChevronSvgIcon(): SVGSVGElement {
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

export function openStartModal(deps: StartModalDeps, notice?: string): void {
  const {
    session,
    renderer,
    replayRecorder,
    floorBarEl,
    lowHpVignetteEl,
    getActiveHeroName,
    setActiveHeroName,
    setActiveHeroRaceRole,
    consumePendingImportFiles,
    resetEndgameFlags,
    clearAllWorldBubbles,
    resetContextHints,
    loadHallOfFame,
    makeTileSpriteEl,
    showModal,
    hideModal,
    showReplayModal,
    showHallOfFameModal,
  } = deps;

  clearAllWorldBubbles();
  resetContextHints();
  floorBarEl.classList.add("hidden");
  lowHpVignetteEl.classList.add("hidden");
  if (!self.crossOriginIsolated) {
    showModal((el) => {
      el.appendChild(makeEl("h3", "modal-title", t("error.coi_title", "Cross-Origin Isolation Required")));
      el.appendChild(
        makeEl(
          "p",
          "modal-subtitle",
          t(
            "error.coi_body",
            "SharedArrayBuffer is unavailable because Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy headers are missing."
          )
        )
      );
    });
    return;
  }

  showModal((el) => {
    const hdrRow = makeEl("div", "start-modal-hdr");
    hdrRow.appendChild(makeEl("h3", "modal-title", t("start.title", "NetHack 5.0.1 · WebGL2 Shader-Core Edition")));

    const locales = getSupportedLocales();
    const curCode = getLocale();
    const curMeta = locales.find((l) => l.code === curCode) || locales[0];

    const langBar = makeEl("div", "lang-dropdown");
    langBar.id = "start-lang-switcher";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "lang-dropdown-trigger";
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", t("start.lang_aria", "Language"));
    trigger.append(
      createGlobeSvgIcon(),
      makeEl("span", "lang-dropdown-label", curMeta.nativeLabel),
      createChevronSvgIcon(),
    );

    const menu = makeEl("div", "lang-dropdown-menu hidden");
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", t("start.lang_aria", "Language"));

    const setOpen = (open: boolean) => {
      menu.classList.toggle("hidden", !open);
      trigger.setAttribute("aria-expanded", String(open));
      langBar.classList.toggle("open", open);
    };

    const onDocClick = (ev: MouseEvent) => {
      if (!langBar.isConnected) {
        document.removeEventListener("click", onDocClick);
        return;
      }
      if (!langBar.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);

    trigger.onclick = (ev) => {
      ev.stopPropagation();
      setOpen(menu.classList.contains("hidden"));
    };

    for (const loc of locales) {
      const isCurrent = loc.code === curCode;
      const lb = document.createElement("button");
      lb.type = "button";
      lb.id = `btn-start-lang-${loc.code}`;
      lb.className = isCurrent ? "lang-dropdown-item active" : "lang-dropdown-item";
      lb.setAttribute("role", "menuitemradio");
      lb.setAttribute("aria-checked", String(isCurrent));
      lb.setAttribute("lang", loc.bcp47);
      lb.append(
        makeEl("span", undefined, loc.nativeLabel),
        makeEl("span", "lang-dropdown-check", isCurrent ? "✓" : ""),
      );
      lb.onclick = (ev) => {
        ev.stopPropagation();
        setOpen(false);
        document.removeEventListener("click", onDocClick);
        if (loc.code !== getLocale()) {
          void setLocale(loc.code).then(() => openStartModal(deps, notice));
        }
      };
      menu.appendChild(lb);
    }

    langBar.append(trigger, menu);
    hdrRow.appendChild(langBar);
    el.appendChild(hdrRow);

    el.appendChild(
      makeEl(
        "p",
        "modal-subtitle",
        notice ||
          t(
            "start.subtitle",
            "Tap or click anywhere to move, attack, or open doors. Right-click or long-press any tile for context action bubbles. Classic keyboard shortcuts also work anytime."
          )
      )
    );

    const nameInput = document.createElement("input");
    nameInput.className = "modal-input";
    nameInput.value = getActiveHeroName();
    nameInput.placeholder = t("start.hero_placeholder", "Hero name");
    el.appendChild(nameInput);

    const grid = makeEl("div", "role-grid");
    const atlas = renderer.getAtlasMeta();
    for (const r of STARTER_ROLES) {
      const btn = makeEl("button", "role-btn");
      btn.type = "button";
      if (isLocalized()) btn.title = enHintTitle(`${r.role} (${r.race} · ${r.tag})`);
      const roleTid = findTileIdByName(atlas, r.spriteLookup || r.role);
      if (roleTid !== null) {
        btn.appendChild(makeTileSpriteEl(roleTid, atlas));
      }
      const txt = makeEl("div", "role-btn-text");
      txt.append(
        makeEl("strong", undefined, tRoleName(r.role)),
        makeEl("span", undefined, `${tRaceName(r.race)} · ${tRoleTag(r.tag)}`)
      );
      btn.appendChild(txt);
      btn.onclick = () => {
        const isWizardQA = new URLSearchParams(window.location.search).get("wizard") === "1";
        const heroName = isWizardQA ? "root" : nameInput.value.trim() || "Astrid";
        setActiveHeroName(heroName);
        setActiveHeroRaceRole(`${r.race} ${r.role}`);
        resetEndgameFlags();
        hideModal();
        replayRecorder.reset(heroName);
        const argv = isWizardQA
          ? ["-D", "-u", "root", "-p", r.role, "-r", r.race, "-@"]
          : ["-u", heroName, "-p", r.role, "-r", r.race, "-@"];
        session.start(argv, consumePendingImportFiles());
      };
      grid.appendChild(btn);
    }
    el.appendChild(grid);

    const actions = makeEl("div", "modal-actions");

    const importInput = document.createElement("input");
    importInput.type = "file";
    importInput.accept = ".nhsav,application/json";
    importInput.className = "hidden";
    importInput.onchange = async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const parsed = JSON.parse(await file.text()) as {
        hero?: string;
        files: Record<string, string>;
      };
      const files: Record<string, Uint8Array> = {};
      for (const [k, b64] of Object.entries(parsed.files)) {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        files[k] = u8;
      }
      const heroName = parsed.hero || getActiveHeroName();
      setActiveHeroName(heroName);
      resetEndgameFlags();
      hideModal();
      replayRecorder.heroName = heroName;
      void replayRecorder.restoreFromIndexedDb(heroName);
      session.start(["-u", heroName], files);
    };

    const importBtn = makeEl("button", undefined, t("start.import", "Import .nhsav"));
    importBtn.type = "button";
    importBtn.onclick = () => importInput.click();

    const replayBtn = makeEl("button", undefined, t("start.replay", "Watch Replay"));
    replayBtn.type = "button";
    replayBtn.id = "btn-watch-replay";
    replayBtn.onclick = () => {
      void replayRecorder.restoreFromIndexedDb().then(() => showReplayModal(() => openStartModal(deps)));
    };

    const hofEntries = loadHallOfFame();
    let hofBtn: HTMLButtonElement | null = null;
    if (hofEntries.length > 0) {
      hofBtn = makeEl("button", undefined, t("start.hof", "Hall of Fame"));
      hofBtn.type = "button";
      hofBtn.id = "btn-hall-of-fame";
      hofBtn.onclick = () => showHallOfFameModal(() => openStartModal(deps));
    }

    const resumeBtn = makeEl("button", undefined, t("start.resume", "Resume Browser Save"));
    resumeBtn.type = "button";
    resumeBtn.onclick = () => {
      const heroName = nameInput.value.trim() || "Astrid";
      setActiveHeroName(heroName);
      resetEndgameFlags();
      hideModal();
      replayRecorder.heroName = heroName;
      void replayRecorder.restoreFromIndexedDb(heroName);
      session.start(["-u", heroName]);
    };

    if (hofBtn) {
      actions.append(importInput, importBtn, replayBtn, hofBtn, resumeBtn);
    } else {
      actions.append(importInput, importBtn, replayBtn, resumeBtn);
    }
    el.appendChild(actions);
  });
}
