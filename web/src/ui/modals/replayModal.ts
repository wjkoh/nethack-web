import type { NetHackBrowserSession } from "../../engine/session";
import {
  formatDisplayLevel,
  formatDisplayReplayError,
  formatDisplayReplayProgress,
  t,
  tf,
} from "../../i18n/index";
import type { WebGL2DungeonRenderer } from "../../render/webgl2";
import { buildDirectorTimeline } from "../../replay/director";
import {
  drawReplayCinemaOverlay,
  exportReplayVideo,
  triggerBlobDownload,
} from "../../replay/exporter";
import {
  createReplaySessionView,
  decodeReplayBytes,
  encodeReplayBlob,
  reconstructSessionViewAt,
  type ReplayRecorder,
} from "../../replay/recorder";
import type { ReplayPacingMode } from "../../replay/types";

export interface ReplayModalDeps {
  replayRecorder: ReplayRecorder;
  renderer: WebGL2DungeonRenderer;
  glCanvas: HTMLCanvasElement;
  hudCanvas: HTMLCanvasElement;
  modalBackdropEl: HTMLElement;
  session: NetHackBrowserSession;
  getReplayPacingMode: () => ReplayPacingMode;
  setReplayPacingMode: (m: ReplayPacingMode) => void;
  setReplayPlaybackActive: (active: boolean) => void;
  hideContextBubble: () => void;
  closeActionsDeck: () => void;
  showModal: (contentFn: (el: HTMLElement) => void, frameless?: boolean) => void;
  hideModal: () => void;
  showStartModal: () => void;
}

export function openReplayStudioModal(deps: ReplayModalDeps, returnTo?: () => void): void {
  const {
    replayRecorder,
    renderer,
    glCanvas,
    hudCanvas,
    modalBackdropEl,
    session,
    getReplayPacingMode,
    setReplayPacingMode,
    setReplayPlaybackActive,
    hideContextBubble,
    closeActionsDeck,
    showModal,
    hideModal,
    showStartModal,
  } = deps;

  hideContextBubble();
  closeActionsDeck();
  let playing = false;
  let speedMult = 1;
  let curIdx = Math.max(0, replayRecorder.frames.length - 1);
  let playTimer: number | null = null;
  let exporting = false;
  let abortCtrl: AbortController | null = null;
  const view = createReplaySessionView();

  const stopPreview = () => {
    playing = false;
    if (playTimer !== null) {
      window.clearTimeout(playTimer);
      playTimer = null;
    }
    setReplayPlaybackActive(false);
  };

  const renderBody = (el: HTMLElement) => {
    stopPreview();
    el.replaceChildren();
    const frames = replayRecorder.frames;
    const pacingMode = getReplayPacingMode();
    const plan = buildDirectorTimeline(frames, pacingMode, 30);

    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = t("replay.title", "Replay Studio & Video Export");
    el.appendChild(h);

    const summary = document.createElement("p");
    summary.className = "modal-subtitle";
    summary.textContent =
      frames.length > 0
        ? tf(
            "replay.summary_has",
            "{turns} continuous turns recorded for {hero} · Estimated {sec}s video ({frames} frames @ 30 fps).",
            {
              hero: replayRecorder.heroName,
              turns: frames.length,
              sec: plan.durationSec,
              frames: plan.totalVideoFrames,
            }
          )
        : t(
            "replay.summary_empty",
            "No turns recorded yet in this session. Play a few turns or load a .nhrep file to watch or export an MP4 video."
          );
    el.appendChild(summary);

    const previewWrap = document.createElement("div");
    previewWrap.className = "replay-preview-wrap";
    const previewCanvas = document.createElement("canvas");
    previewCanvas.className = "replay-preview-canvas";
    previewCanvas.width = 640;
    previewCanvas.height = 410;
    previewWrap.appendChild(previewCanvas);
    el.appendChild(previewWrap);

    const pCtx = previewCanvas.getContext("2d", { alpha: false })!;
    const drawPreviewAt = (idx: number) => {
      if (frames.length === 0) {
        pCtx.fillStyle = "#0a0d14";
        pCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
        pCtx.fillStyle = "#8a9bb8";
        pCtx.font = "14px sans-serif";
        pCtx.textAlign = "center";
        pCtx.fillText(
          t("replay.preview_empty", "Load a .nhrep file or play turns to preview continuous WebGL2 replay"),
          320,
          205
        );
        pCtx.textAlign = "left";
        return;
      }
      const clamped = Math.max(0, Math.min(frames.length - 1, idx));
      curIdx = clamped;
      const savedCamX = renderer.camX;
      const savedCamY = renderer.camY;
      const savedPanX = renderer.panX;
      const savedPanY = renderer.panY;
      const savedHover = renderer.hoverTile;
      const savedPath = renderer.activePath;
      setReplayPlaybackActive(true);
      try {
        reconstructSessionViewAt(frames, clamped, view, performance.now());
        const f = frames[clamped];
        renderer.camX = f.heroX;
        renderer.camY = f.heroY;
        renderer.panX = 0;
        renderer.panY = 0;
        renderer.hoverTile = null;
        renderer.activePath = [];
        renderer.render(view as unknown as NetHackBrowserSession, performance.now(), true);
        pCtx.fillStyle = "#0a0d14";
        pCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
        pCtx.drawImage(
          glCanvas,
          0,
          0,
          glCanvas.width,
          glCanvas.height,
          0,
          0,
          previewCanvas.width,
          previewCanvas.height
        );
        pCtx.drawImage(
          hudCanvas,
          0,
          0,
          hudCanvas.width,
          hudCanvas.height,
          0,
          0,
          previewCanvas.width,
          previewCanvas.height
        );
        const logSlice: string[] = [];
        for (let k = Math.max(0, clamped - 6); k <= clamped; k++) {
          if (frames[k].messages) logSlice.push(...frames[k].messages!);
        }
        drawReplayCinemaOverlay(
          pCtx,
          previewCanvas.width,
          previewCanvas.height,
          f,
          logSlice.slice(-4),
          f.caption ?? null,
          frames.length > 1 ? clamped / (frames.length - 1) : 1
        );
      } finally {
        renderer.camX = savedCamX;
        renderer.camY = savedCamY;
        renderer.panX = savedPanX;
        renderer.panY = savedPanY;
        renderer.hoverTile = savedHover;
        renderer.activePath = savedPath;
        if (!playing && !exporting) setReplayPlaybackActive(false);
      }
    };

    const scrubRow = document.createElement("div");
    scrubRow.className = "replay-controls-row";

    const playBtn = document.createElement("button");
    playBtn.id = "btn-replay-play";
    playBtn.type = "button";
    const lblPlay = () => t("replay.play", "Play");
    const lblPause = () => t("replay.pause", "Pause");
    playBtn.textContent = lblPlay();
    playBtn.disabled = frames.length === 0;

    const speedBtn = document.createElement("button");
    speedBtn.type = "button";
    speedBtn.textContent = `${speedMult}×`;
    speedBtn.onclick = () => {
      speedMult = speedMult === 1 ? 2 : speedMult === 2 ? 4 : 1;
      speedBtn.textContent = `${speedMult}×`;
    };

    const slider = document.createElement("input");
    slider.type = "range";
    slider.className = "replay-slider";
    slider.min = "0";
    slider.max = String(Math.max(0, frames.length - 1));
    slider.value = String(curIdx);
    slider.disabled = frames.length === 0;

    const frameBadge = document.createElement("span");
    frameBadge.className = "replay-frame-badge";
    const updateBadge = () => {
      const f = frames[curIdx];
      frameBadge.textContent = f
        ? tf("replay.frame_badge", "T{turn} · {dlvl} ({cur}/{total})", {
            turn: f.turn,
            dlvl: formatDisplayLevel(f.dlvl),
            cur: curIdx + 1,
            total: frames.length,
          })
        : "0/0";
      slider.value = String(curIdx);
    };

    slider.oninput = () => {
      if (exporting) return;
      stopPreview();
      playBtn.textContent = lblPlay();
      drawPreviewAt(Number(slider.value));
      updateBadge();
    };

    const stepPlayback = () => {
      if (!playing || frames.length === 0 || !previewCanvas.isConnected) {
        if (!previewCanvas.isConnected) stopPreview();
        return;
      }
      drawPreviewAt(curIdx);
      updateBadge();
      if (curIdx >= frames.length - 1) {
        stopPreview();
        playBtn.textContent = lblPlay();
        return;
      }
      const curBeat = frames[curIdx].beat;
      const baseMs =
        curBeat === "milestone"
          ? 750
          : curBeat === "clutch"
          ? 500
          : curBeat === "combat"
          ? 170
          : curBeat === "rest"
          ? 45
          : 105;
      curIdx++;
      playTimer = window.setTimeout(stepPlayback, Math.max(25, Math.round(baseMs / speedMult)));
    };

    playBtn.onclick = () => {
      if (exporting) return;
      if (playing) {
        stopPreview();
        playBtn.textContent = lblPlay();
        return;
      }
      if (curIdx >= frames.length - 1) curIdx = 0;
      playing = true;
      playBtn.textContent = lblPause();
      stepPlayback();
    };

    scrubRow.append(playBtn, speedBtn, slider, frameBadge);
    el.appendChild(scrubRow);

    const pacingRow = document.createElement("div");
    pacingRow.className = "settings-row replay-pacing-row";
    const pMeta = document.createElement("div");
    pMeta.className = "settings-meta";
    const pLabel = document.createElement("div");
    pLabel.className = "settings-label";
    pLabel.textContent = t("replay.pacing_title", "Video Pacing");
    const pDesc = document.createElement("div");
    pDesc.className = "settings-desc";
    pDesc.textContent = t(
      "replay.pacing_desc",
      "Smart Pacing collapses rest spam and holds on bosses, artifacts, and low-HP moments."
    );
    pMeta.append(pLabel, pDesc);

    const pSeg = document.createElement("div");
    pSeg.className = "settings-seg";
    const pacingBtns: HTMLButtonElement[] = [];
    const modes: Array<{ id: ReplayPacingMode; label: string }> = [
      { id: "smart", label: t("replay.pacing.smart", "Smart Pacing") },
      { id: "realtime", label: t("replay.pacing.realtime", "Real-Time") },
      { id: "timelapse", label: t("replay.pacing.timelapse", "Fast Timelapse") },
    ];
    for (const m of modes) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = m.label;
      if (pacingMode === m.id) b.classList.add("active");
      b.onclick = () => {
        if (exporting) return;
        setReplayPacingMode(m.id);
        renderBody(el);
      };
      pacingBtns.push(b);
      pSeg.appendChild(b);
    }
    pacingRow.append(pMeta, pSeg);
    el.appendChild(pacingRow);

    const statusBox = document.createElement("div");
    statusBox.className = "replay-export-status hidden";
    const statusText = document.createElement("div");
    statusText.className = "replay-export-text";
    const progTrack = document.createElement("div");
    progTrack.className = "replay-prog-track";
    const progFill = document.createElement("div");
    progFill.className = "replay-prog-fill";
    progTrack.appendChild(progFill);
    statusBox.append(statusText, progTrack);
    el.appendChild(statusBox);

    const loadInput = document.createElement("input");
    loadInput.type = "file";
    loadInput.accept = ".nhrep,.gz,.json,application/gzip,application/json";
    loadInput.className = "hidden";
    loadInput.onchange = async () => {
      const f = loadInput.files?.[0];
      if (!f) return;
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const parsed = await decodeReplayBytes(bytes);
        replayRecorder.loadReplayFile(parsed);
        curIdx = 0;
        renderBody(el);
      } catch (err) {
        statusBox.classList.remove("hidden");
        const errMsg = formatDisplayReplayError(err instanceof Error ? err.message : String(err));
        statusText.textContent = tf("replay.load_err", "Could not load replay: {err}", { err: errMsg });
      }
    };

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const sanitizeSlug = (raw: string, fallback: string) =>
      raw
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "") || fallback;

    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.textContent = t("replay.load_btn", "Load .nhrep");
    loadBtn.onclick = () => {
      if (!exporting) loadInput.click();
    };

    const saveLogBtn = document.createElement("button");
    saveLogBtn.id = "btn-save-nhrep";
    saveLogBtn.type = "button";
    saveLogBtn.textContent = t("replay.save_btn", "Save .nhrep");
    saveLogBtn.disabled = frames.length === 0;
    saveLogBtn.onclick = async () => {
      const { blob, ext } = await encodeReplayBlob(replayRecorder.toReplayFile());
      const slug = sanitizeSlug(replayRecorder.heroName || "nethack", "nethack");
      triggerBlobDownload(blob, `${slug}-replay.${ext}`);
    };

    const setExportControlsDisabled = (disabled: boolean) => {
      exportBtn.disabled = disabled || frames.length === 0;
      playBtn.disabled = disabled || frames.length === 0;
      speedBtn.disabled = disabled || frames.length === 0;
      slider.disabled = disabled || frames.length === 0;
      loadBtn.disabled = disabled;
      for (const b of pacingBtns) b.disabled = disabled;
    };

    const exportBtn = document.createElement("button");
    exportBtn.id = "btn-export-mp4";
    exportBtn.type = "button";
    exportBtn.className = "active";
    exportBtn.textContent = t("replay.export_btn", "Download MP4 Video");
    exportBtn.disabled = frames.length === 0;
    exportBtn.onclick = async () => {
      if (exporting) return;
      stopPreview();
      exporting = true;
      setReplayPlaybackActive(true);
      abortCtrl = new AbortController();
      setExportControlsDisabled(true);
      statusBox.classList.remove("hidden");
      statusText.textContent = t("replay.init_encoder", "Initializing client-side H.264 encoder…");
      progFill.style.width = "2%";
      try {
        const res = await exportReplayVideo(frames, renderer, glCanvas, hudCanvas, {
          mode: getReplayPacingMode(),
          fps: 30,
          signal: abortCtrl.signal,
          onProgress: (pct, detail) => {
            progFill.style.width = `${pct}%`;
            statusText.textContent = formatDisplayReplayProgress(detail);
          },
        });
        const slug = sanitizeSlug(replayRecorder.heroName || "nethack", "nethack");
        const lastDlvl = sanitizeSlug(frames[frames.length - 1]?.dlvl || "run", "run");
        const fname = `${slug}-${lastDlvl}-replay.${res.ext}`;
        triggerBlobDownload(res.blob, fname);
        const mb = (res.blob.size / (1024 * 1024)).toFixed(2);
        statusText.textContent = tf(
          "replay.downloaded",
          "Downloaded {fname} ({w}×{h}, {sec}s, {mb} MB, {codec})",
          { fname, w: res.width, h: res.height, sec: res.durationSec, mb, codec: res.codec }
        );
      } catch (err) {
        const errMsg = formatDisplayReplayError(err instanceof Error ? err.message : String(err));
        statusText.textContent = tf("replay.export_err", "Video export failed: {err}", { err: errMsg });
      } finally {
        exporting = false;
        setReplayPlaybackActive(false);
        setExportControlsDisabled(false);
        if (previewCanvas.isConnected) {
          drawPreviewAt(curIdx);
        }
      }
    };

    const closeReplay = () => {
      abortCtrl?.abort();
      stopPreview();
      if (returnTo) returnTo();
      else if (!session.running) showStartModal();
      else hideModal();
    };

    const doneBtn = document.createElement("button");
    doneBtn.id = "btn-replay-done";
    doneBtn.type = "button";
    doneBtn.textContent = t("settings.done", "Done");
    doneBtn.onclick = closeReplay;

    actions.append(loadInput, loadBtn, saveLogBtn, exportBtn, doneBtn);
    el.appendChild(actions);

    drawPreviewAt(curIdx);
    updateBadge();
    modalBackdropEl.onclick = (ev) => {
      if (ev.target === modalBackdropEl) closeReplay();
    };
  };

  showModal(renderBody);
}
