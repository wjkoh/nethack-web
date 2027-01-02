import type { NetHackBrowserSession } from "../../engine/session";
import {
  getLocale,
  getSupportedLocales,
  setLocale,
  t,
  tCoopStatus,
  tf,
} from "../../i18n/index";
import type { DungeonAudio } from "../../render/audio";
import type { RenderMode, WebGL2DungeonRenderer } from "../../render/webgl2";
import type { ReplayRecorder } from "../../replay/recorder";
import type { CoopMode } from "../coopClient";
import { createGlobeSvgIcon } from "../domHelpers";

export interface CoopClientLike {
  readonly mode: CoopMode;
  readonly url: string;
  readonly connected: boolean;
  readonly lastStatusText: string;
  setMode: (mode: CoopMode) => void;
  setUrl: (url: string) => void;
}

export interface SettingsModalDeps {
  session: NetHackBrowserSession;
  renderer: WebGL2DungeonRenderer;
  audio: DungeonAudio;
  replayRecorder: ReplayRecorder;
  coopClient: CoopClientLike;
  modalBackdropEl: HTMLElement;
  getControlMode: () => "modern" | "classic";
  applyControlMode: (mode: "modern" | "classic") => void;
  setMode: (mode: RenderMode) => void;
  hideContextBubble: () => void;
  closeActionsDeck: () => void;
  showModal: (contentFn: (el: HTMLElement) => void, frameless?: boolean) => void;
  hideModal: () => void;
  showStartModal: () => void;
  showReplayModal: (returnTo?: () => void) => void;
}

export function openSettingsModal(deps: SettingsModalDeps): void {
  const {
    session,
    renderer,
    audio,
    replayRecorder,
    coopClient,
    modalBackdropEl,
    getControlMode,
    applyControlMode,
    setMode,
    hideContextBubble,
    closeActionsDeck,
    showModal,
    hideModal,
    showStartModal,
    showReplayModal,
  } = deps;

  hideContextBubble();
  closeActionsDeck();
  const touchDpadEl = document.getElementById("touch-dpad");

  const renderBody = (el: HTMLElement) => {
    el.replaceChildren();
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("settings.title", "Settings");
    el.appendChild(h);

    const list = document.createElement("div");
    list.className = "settings-list";

    const makeRow = (
      label: string,
      desc: string,
      buttons: Array<{ text: string; active: boolean; id?: string; navigates?: boolean; onClick: () => void }>,
      icon?: SVGSVGElement
    ) => {
      const row = document.createElement("div");
      row.className = "settings-row";
      const meta = document.createElement("div");
      meta.className = "settings-meta";
      const l = document.createElement("div");
      l.className = icon ? "settings-label settings-label-with-icon" : "settings-label";
      if (icon) l.appendChild(icon);
      l.appendChild(document.createTextNode(label));
      const d = document.createElement("div");
      d.className = "settings-desc";
      d.textContent = desc;
      meta.append(l, d);

      const seg = document.createElement("div");
      seg.className = "settings-seg";
      for (const spec of buttons) {
        const b = document.createElement("button");
        b.type = "button";
        if (spec.id) b.id = spec.id;
        b.textContent = spec.text;
        if (spec.active) b.classList.add("active");
        b.onclick = () => {
          spec.onClick();
          if (!spec.navigates) renderBody(el);
        };
        seg.appendChild(b);
      }
      row.append(meta, seg);
      list.appendChild(row);
    };

    makeRow(
      t("settings.language", "Language"),
      t("settings.language_desc", "Switch UI, prompts, and combat log language (?lang=ko)."),
      getSupportedLocales().map((loc) => ({
        text: loc.nativeLabel,
        id: `btn-lang-${loc.code}`,
        active: getLocale() === loc.code,
        navigates: true,
        onClick: () => {
          void setLocale(loc.code).then(() => {
            if (list.isConnected && !modalBackdropEl.classList.contains("hidden")) {
              renderBody(el);
            }
          });
        },
      })),
      createGlobeSvgIcon()
    );

    const controlMode = getControlMode();
    makeRow(
      t("settings.controls", "Keyboard Controls"),
      t("settings.controls_desc", "Modern uses WASD + Space/Tab; Classic uses full NetHack hjkl keybinds."),
      [
        {
          text: t("settings.modern", "Modern"),
          id: "btn-keys-modern",
          active: controlMode === "modern",
          onClick: () => applyControlMode("modern"),
        },
        {
          text: t("settings.classic", "Classic"),
          id: "btn-keys-classic",
          active: controlMode === "classic",
          onClick: () => applyControlMode("classic"),
        },
      ]
    );

    makeRow(
      t("settings.visual", "Visual Style"),
      t("settings.visual_desc", "Switch between Shader-Core CRT, crisp pixel art, or Neo-ASCII."),
      [
        { text: "CRT", id: "btn-mode-crt", active: renderer.mode === "crt", onClick: () => setMode("crt") },
        { text: t("settings.clean", "Clean"), id: "btn-mode-clean", active: renderer.mode === "clean", onClick: () => setMode("clean") },
        { text: "ASCII", id: "btn-mode-ascii", active: renderer.mode === "ascii", onClick: () => setMode("ascii") },
      ]
    );

    makeRow(
      t("settings.sound", "Sound Effects"),
      t("settings.sound_desc", "Procedural dungeon sound effects for steps, combat, doors, and items."),
      [
        { text: t("settings.on", "On"), id: "btn-sfx-on", active: !audio.muted, onClick: () => audio.setMuted(false) },
        { text: t("settings.muted", "Muted"), id: "btn-sfx-muted", active: audio.muted, onClick: () => audio.setMuted(true) },
      ]
    );

    const dpadVisible = Boolean(touchDpadEl && !touchDpadEl.classList.contains("hidden"));
    makeRow(
      t("settings.dpad", "8-Way Touch D-Pad"),
      t("settings.dpad_desc", "On-screen directional pad for one-handed mobile or tablet play."),
      [
        {
          text: t("settings.hidden", "Hidden"),
          id: "btn-dpad-off",
          active: !dpadVisible,
          onClick: () => {
            touchDpadEl?.classList.add("hidden");
            document.getElementById("app")?.classList.remove("dpad-open");
            try {
              localStorage.setItem("nethack_web_touch_dpad_v1", "hidden");
            } catch {
              /* ignore */
            }
          },
        },
        {
          text: t("settings.visible", "Visible"),
          id: "btn-dpad-on",
          active: dpadVisible,
          onClick: () => {
            touchDpadEl?.classList.remove("hidden");
            document.getElementById("app")?.classList.add("dpad-open");
            try {
              localStorage.setItem("nethack_web_touch_dpad_v1", "visible");
            } catch {
              /* ignore */
            }
          },
        },
      ]
    );

    makeRow(
      t("settings.replay", "Replay & Video Export"),
      tf(
        "settings.replay_desc",
        "{count} turns in rolling buffer (up to {max}) · Watch or download client-side MP4.",
        {
          count: replayRecorder.frames.length.toLocaleString("en-US"),
          max: replayRecorder.maxFrames.toLocaleString("en-US"),
        }
      ),
      [
        {
          text: t("settings.replay_btn", "Replay Studio"),
          id: "btn-open-replay-studio",
          active: false,
          navigates: true,
          onClick: () => showReplayModal(() => openSettingsModal(deps)),
        },
      ]
    );

    makeRow(
      t("settings.coop", "AI Co-op Bridge"),
      tf(
        "settings.coop_desc",
        "Share this live tab with an MCP agent (task mcp:coop). Status: {status}.",
        { status: tCoopStatus(coopClient.lastStatusText) }
      ),
      [
        { text: t("settings.coop_off", "Off"), id: "btn-coop-mode-off", active: coopClient.mode === "off", onClick: () => coopClient.setMode("off") },
        { text: t("settings.coop_observe", "Observe"), id: "btn-coop-mode-observe", active: coopClient.mode === "observe", onClick: () => coopClient.setMode("observe") },
        { text: t("settings.coop_suggest", "Suggest"), id: "btn-coop-mode-suggest", active: coopClient.mode === "suggest", onClick: () => coopClient.setMode("suggest") },
        { text: t("settings.coop_coplay", "Co-Play"), id: "btn-coop-mode-coplay", active: coopClient.mode === "coplay", onClick: () => coopClient.setMode("coplay") },
      ]
    );
    const coopUrlInput = document.createElement("input");
    coopUrlInput.id = "coop-ws-url-input";
    coopUrlInput.className = "settings-coop-url";
    coopUrlInput.type = "text";
    coopUrlInput.value = coopClient.url;
    coopUrlInput.placeholder = "ws://127.0.0.1:4176/coop";
    coopUrlInput.title = t(
      "settings.coop_url_tip",
      "Localhost WebSocket URL served by agent/coop-mcp-server.mjs"
    );
    coopUrlInput.onchange = () => coopClient.setUrl(coopUrlInput.value);
    list.lastElementChild?.querySelector(".settings-meta")?.appendChild(coopUrlInput);

    el.appendChild(list);

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const closeSettings = () => {
      if (!session.running) showStartModal();
      else hideModal();
    };
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "active";
    closeBtn.textContent = t("settings.done", "Done");
    closeBtn.onclick = closeSettings;
    actions.appendChild(closeBtn);
    el.appendChild(actions);
    modalBackdropEl.onclick = (ev) => {
      if (ev.target === modalBackdropEl) closeSettings();
    };
  };

  showModal(renderBody);
}
