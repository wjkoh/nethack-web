import type { NetHackBrowserSession } from "../engine/session";
import type { WebGL2DungeonRenderer } from "../render/webgl2";
import {
  formatDisplayHeroTitle,
  formatDisplayLevel,
  formatDisplayMessage,
  t,
  tf,
} from "../i18n/index";
import { buildDirectorTimeline } from "./director";
import { Mp4VideoMuxer } from "./mp4Muxer";
import {
  applyReplayFrameToView,
  createReplaySessionView,
  reconstructSessionViewAt,
} from "./recorder";
import type { DirectorPlan, ReplayFrame, ReplayPacingMode } from "./types";

export interface ReplayExportOptions {
  mode: ReplayPacingMode;
  fps?: number;
  width?: number;
  height?: number;
  onProgress?: (pct: number, detail: string) => void;
  signal?: AbortSignal;
}

export interface ReplayExportResult {
  blob: Blob;
  ext: "mp4" | "webm";
  mime: string;
  codec: string;
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  videoFrames: number;
  turnFrames: number;
}

/**
 * Clamp raw backing-canvas pixel dimensions (which can be 5K / 4988x2704 on
 * Retina displays!) to crisp, aspect-preserving, even-pixel HD dimensions
 * guaranteed to fit inside H.264 Level 3.1/4.0 hardware & software WebCodecs encoders.
 */
export function computeExportVideoSize(
  srcW: number,
  srcH: number,
  maxW = 1280,
  maxH = 720
): { width: number; height: number } {
  const safeW = Math.max(320, Math.round(srcW || 1280));
  const safeH = Math.max(240, Math.round(srcH || 720));
  const scale = Math.min(1, maxW / safeW, maxH / safeH);
  const width = Math.max(320, Math.floor((safeW * scale) / 2) * 2);
  const height = Math.max(240, Math.floor((safeH * scale) / 2) * 2);
  return { width, height };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draw crisp cinema-grade replay HUD overlay onto the composite canvas:
 * - Bottom-left: Hero title, HP & Pw bars, AC, Gold, Dlvl, Turn, Hunger
 * - Top-left: Rolling 4-line Event Chronicle
 * - Top-center: Dramatic milestone / clutch / resting banner when active
 */
export function drawReplayCinemaOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: ReplayFrame,
  recentLog: readonly string[],
  caption: string | null,
  progress01: number
): void {
  ctx.save();
  // Scale typography and cards generously with output height so 720p/1080p MP4s
  // have crisp, effortlessly readable HUD panels even on mobile screens.
  const s = Math.max(0.84, Math.min(2.4, h / 460));
  const margin = Math.round(14 * s);

  // 1. Top-left rolling chronicle card (only if messages exist)
  if (recentLog.length > 0) {
    const lines = recentLog.slice(-4);
    const padX = Math.round(14 * s);
    const padY = Math.round(10 * s);
    const fontPx = Math.round(13.5 * s);
    const lineH = Math.round(19.5 * s);
    const boxW = Math.min(Math.round(w * 0.40), Math.round(440 * s));
    const boxH = padY * 2 + lines.length * lineH;
    drawRoundedRect(ctx, margin, margin, boxW, boxH, Math.round(8 * s));
    ctx.fillStyle = "rgba(10, 14, 22, 0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(130, 160, 208, 0.45)";
    ctx.lineWidth = Math.max(1, Math.round(1.2 * s));
    ctx.stroke();

    ctx.font = `500 ${fontPx}px "JetBrains Mono", "SF Mono", Menlo, monospace`;
    ctx.textBaseline = "top";
    const charW = fontPx * 0.61;
    const maxChars = Math.max(24, Math.floor((boxW - padX * 2) / charW));
    for (let i = 0; i < lines.length; i++) {
      const isNewest = i === lines.length - 1;
      ctx.fillStyle = isNewest ? "#f7ebd0" : "#b0c3df";
      const localized = formatDisplayMessage(lines[i]);
      const txt = localized.length > maxChars ? localized.slice(0, maxChars - 1) + "…" : localized;
      ctx.fillText(txt, margin + padX, margin + padY + i * lineH);
    }
  }

  // 2. Top-right depth & turn badge
  const badgeFontPx = Math.round(14 * s);
  const dlvlDisplay = formatDisplayLevel(frame.dlvl || "Dlvl:1");
  const badgeText = tf("replay.hud_badge", "{dlvl}  ·  Turn {turn}", {
    dlvl: dlvlDisplay,
    turn: frame.turn,
  });
  ctx.font = `700 ${badgeFontPx}px "JetBrains Mono", "SF Mono", Menlo, monospace`;
  const badgeH = Math.round(32 * s);
  const badgePadX = Math.round(14 * s);
  const badgeW = Math.ceil(ctx.measureText(badgeText).width) + badgePadX * 2;
  drawRoundedRect(ctx, w - badgeW - margin, margin, badgeW, badgeH, Math.round(8 * s));
  ctx.fillStyle = "rgba(10, 14, 22, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 198, 109, 0.55)";
  ctx.lineWidth = Math.max(1, Math.round(1.2 * s));
  ctx.stroke();
  ctx.fillStyle = "#f5cc74";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, w - badgeW - margin + badgePadX, margin + Math.round(badgeH / 2));

  // 3. Top-center cinematic beat banner (milestone / clutch / resting)
  if (caption) {
    const capFontPx = Math.round(15 * s);
    ctx.font = `700 ${capFontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    const localizedCap = formatDisplayMessage(caption);
    const capText = localizedCap.length > 72 ? localizedCap.slice(0, 71) + "…" : localizedCap;
    const capH = Math.round(34 * s);
    const capW = Math.min(w - margin * 2, Math.ceil(ctx.measureText(capText).width) + Math.round(34 * s));
    const capX = Math.round((w - capW) / 2);
    const capY = margin + badgeH + Math.round(12 * s);
    drawRoundedRect(ctx, capX, capY, capW, capH, Math.round(9 * s));
    const isClutch = frame.beat === "clutch";
    const isMilestone = frame.beat === "milestone";
    ctx.fillStyle = isClutch
      ? "rgba(82, 16, 28, 0.92)"
      : isMilestone
        ? "rgba(48, 34, 12, 0.92)"
        : "rgba(13, 18, 28, 0.88)";
    ctx.fill();
    ctx.strokeStyle = isClutch
      ? "rgba(255, 92, 114, 0.90)"
      : isMilestone
        ? "rgba(245, 198, 92, 0.90)"
        : "rgba(120, 180, 255, 0.60)";
    ctx.lineWidth = Math.max(1.25, Math.round(1.5 * s));
    ctx.stroke();
    ctx.fillStyle = isClutch ? "#ffd6dc" : isMilestone ? "#ffebb5" : "#e3eefc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(capText, Math.round(w / 2), capY + Math.round(capH / 2));
    ctx.textAlign = "left";
  }

  // 4. Bottom-left compact hero stats bar (generous readable size)
  const cardW = Math.min(Math.round(w * 0.48), Math.round(390 * s));
  const cardH = Math.round(84 * s);
  const cardX = margin;
  const cardY = h - cardH - margin - Math.round(4 * s);
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(9 * s));
  ctx.fillStyle = "rgba(10, 14, 22, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(130, 160, 208, 0.48)";
  ctx.lineWidth = Math.max(1, Math.round(1.2 * s));
  ctx.stroke();

  const innerX = cardX + Math.round(14 * s);
  ctx.font = `700 ${Math.round(14.5 * s)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = "#f5cc74";
  ctx.textBaseline = "top";
  const heroLine = frame.heroTitle
    ? formatDisplayHeroTitle(frame.heroTitle)
    : t("replay.adventurer", "Adventurer");
  ctx.fillText(heroLine.slice(0, 38), innerX, cardY + Math.round(10 * s));

  // HP bar
  const hpRatio = frame.hpMax > 0 ? Math.max(0, Math.min(1, frame.hp / frame.hpMax)) : 0;
  const barY = cardY + Math.round(35 * s);
  const barW = Math.round(156 * s);
  const barH = Math.round(12 * s);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(innerX, barY, barW, barH);
  ctx.fillStyle = hpRatio <= 0.3 ? "#ff4760" : hpRatio <= 0.6 ? "#ffb84d" : "#4cd964";
  ctx.fillRect(innerX, barY, Math.round(barW * hpRatio), barH);

  ctx.font = `700 ${Math.round(13.5 * s)}px "JetBrains Mono", "SF Mono", Menlo, monospace`;
  ctx.fillStyle = "#eef4ff";
  ctx.fillText(`HP ${frame.hp}/${frame.hpMax}`, innerX + barW + Math.round(12 * s), barY - Math.round(2 * s));

  // Secondary stat line
  const hungerTag = frame.hunger ? `  ·  ${t(`hunger.${frame.hunger}`, frame.hunger)}` : "";
  ctx.font = `600 ${Math.round(12.5 * s)}px "JetBrains Mono", "SF Mono", Menlo, monospace`;
  ctx.fillStyle = "#bdd0eb";
  ctx.fillText(
    `AC ${frame.ac}  ·  Pw ${frame.pw}/${frame.pwMax}  ·  Au ${frame.gold}${hungerTag}`,
    innerX,
    cardY + Math.round(57 * s)
  );

  // 5. Subtle timeline progress bar along very bottom edge
  const progH = Math.max(3, Math.round(3 * s));
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(0, h - progH, w, progH);
  ctx.fillStyle = "#f2c66d";
  ctx.fillRect(0, h - progH, Math.round(w * Math.max(0, Math.min(1, progress01))), progH);

  ctx.restore();
}

async function findSupportedH264Config(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
  const codecs = [
    "avc1.42002a", // Baseline 4.2
    "avc1.42e01f", // Constrained Baseline 3.1
    "avc1.42001f", // Baseline 3.1
    "avc1.4d4028", // Main 4.0
    "avc1.640028", // High 4.0
    "avc1.64002a", // High 4.2
  ];
  const formats: Array<"avc" | "annexb"> = ["avc", "annexb"];
  const accelModes: HardwareAcceleration[] = ["no-preference", "prefer-hardware", "prefer-software"];
  for (const format of formats) {
    for (const codec of codecs) {
      for (const hardwareAcceleration of accelModes) {
        const cfg: VideoEncoderConfig = {
          codec,
          width,
          height,
          bitrate,
          framerate: fps,
          latencyMode: "realtime",
          hardwareAcceleration,
          avc: { format },
        };
        try {
          const sup = await VideoEncoder.isConfigSupported(cfg);
          if (sup.supported && sup.config) return sup.config;
        } catch {
          // Try next profile
        }
      }
    }
  }
  return null;
}

/**
 * Render recorded continuous turns directly through the real WebGL2DungeonRenderer
 * into a downloadable client-side H.264 `.mp4` (via WebCodecs + Mp4VideoMuxer)
 * with automatic `MediaRecorder` `.webm` fallback.
 */
export async function exportReplayVideo(
  frames: readonly ReplayFrame[],
  renderer: WebGL2DungeonRenderer,
  glCanvas: HTMLCanvasElement,
  hudCanvas: HTMLCanvasElement,
  options: ReplayExportOptions
): Promise<ReplayExportResult> {
  if (frames.length === 0) {
    throw new Error("No gameplay turns recorded yet to export.");
  }

  const fps = options.fps ?? 30;
  const plan: DirectorPlan = buildDirectorTimeline(frames, options.mode, fps);
  if (plan.totalVideoFrames === 0) {
    throw new Error("Replay timeline is empty.");
  }

  // Cap 4K/5K Retina backing canvases to crisp HD (<= 1280x720 even pixels) so
  // WebCodecs hardware H.264 triggers reliably on every Retina Mac and encodes ~30x faster!
  const srcW = glCanvas.width || 1280;
  const srcH = glCanvas.height || 720;
  const { width: outW, height: outH } =
    options.width && options.height
      ? {
          width: Math.max(2, Math.floor(options.width / 2) * 2),
          height: Math.max(2, Math.floor(options.height / 2) * 2),
        }
      : computeExportVideoSize(srcW, srcH, 1280, 720);

  const comp = document.createElement("canvas");
  comp.width = outW;
  comp.height = outH;
  const ctx = comp.getContext("2d", { alpha: false });
  if (!ctx) {
    throw new Error("Could not acquire 2D canvas context for replay export.");
  }

  const restoreRenderer = renderer.saveAndClearForExport();

  const view = createReplaySessionView();
  const recentLog: string[] = [];
  const frameDurationUs = Math.round(1_000_000 / fps);
  const timescale = 90000;
  const frameTicks = Math.round(timescale / fps);
  const bitrate = Math.min(6_000_000, Math.max(2_200_000, Math.round(outW * outH * 4.5)));

  const h264Config = await findSupportedH264Config(outW, outH, fps, bitrate);

  const applyTurnEffects = (f: ReplayFrame, si: number, simNowMs: number, calloutSeed: number) => {
    if (si === 0) {
      renderer.camX = f.heroX;
      renderer.camY = f.heroY;
    }
    if (f.messages?.length) {
      for (const m of f.messages) recentLog.push(m);
      if (recentLog.length > 24) recentLog.splice(0, recentLog.length - 24);
    }
    if (f.callouts?.length) {
      for (let ci = 0; ci < f.callouts.length; ci++) {
        const c = f.callouts[ci];
        renderer.addCallout({
          id: calloutSeed + ci + 1,
          x: c.x,
          y: c.y,
          text: c.text,
          color: c.color,
          bornAt: simNowMs,
        });
      }
    }
    if (f.zaps?.length) {
      for (let zi = 0; zi < f.zaps.length; zi++) {
        renderer.addZapEffect({ ...f.zaps[zi], seq: zi }, simNowMs);
      }
    }
    if (f.beat === "clutch") {
      renderer.triggerShake(0.14, 150, simNowMs);
    }
  };

  const renderCompositeFrame = (
    turnFrame: ReplayFrame,
    simNowMs: number,
    caption: string | null,
    progress01: number
  ) => {
    renderer.render(view as unknown as NetHackBrowserSession, simNowMs, true);
    ctx.fillStyle = "#0a0d14";
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(glCanvas, 0, 0, glCanvas.width, glCanvas.height, 0, 0, outW, outH);
    ctx.drawImage(hudCanvas, 0, 0, hudCanvas.width, hudCanvas.height, 0, 0, outW, outH);
    drawReplayCinemaOverlay(ctx, outW, outH, turnFrame, recentLog, caption, progress01);
  };

  try {
    if (h264Config) {
      const muxer = new Mp4VideoMuxer(outW, outH, timescale, h264Config.avc?.format === "avc");
      let encoderError: Error | null = null;

      const encoder = new VideoEncoder({
        output: (chunk, meta) => {
          if (meta?.decoderConfig?.description) {
            const d = meta.decoderConfig.description;
            const u8 =
              d instanceof Uint8Array
                ? d
                : ArrayBuffer.isView(d)
                  ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength)
                  : new Uint8Array(d);
            muxer.setAvcDecoderConfig(u8);
          }
          const buf = new Uint8Array(chunk.byteLength);
          chunk.copyTo(buf);
          muxer.addSample(buf, frameTicks, chunk.type === "key");
        },
        error: (err) => {
          encoderError = err instanceof Error ? err : new Error(String(err));
        },
      });
      try {
        encoder.configure(h264Config);

        let emitted = 0;
        let lastAppliedIdx = -1;
        let simNowMs = 10_000;

        for (let si = 0; si < plan.segments.length; si++) {
          if (options.signal?.aborted) throw new Error("Export cancelled");
          if (encoderError) throw encoderError;

          const seg = plan.segments[si];
          const f = frames[seg.frameIndex];

          if (lastAppliedIdx < 0 || seg.frameIndex !== lastAppliedIdx + 1) {
            reconstructSessionViewAt(frames, seg.frameIndex, view, simNowMs);
          } else {
            applyReplayFrameToView(f, view, simNowMs);
          }
          lastAppliedIdx = seg.frameIndex;
          applyTurnEffects(f, si, simNowMs, emitted * 16);

          for (let sub = 0; sub < seg.videoFrames; sub++) {
            if (options.signal?.aborted) throw new Error("Export cancelled");
            if (encoderError) throw encoderError;

            const progress01 = (emitted + 1) / plan.totalVideoFrames;
            renderCompositeFrame(f, simNowMs, seg.caption, progress01);

            const vf = new VideoFrame(comp, {
              timestamp: emitted * frameDurationUs,
              duration: frameDurationUs,
            });
            try {
              encoder.encode(vf, { keyFrame: emitted === 0 || emitted % (fps * 2) === 0 });
            } finally {
              vf.close();
            }

            emitted++;
            simNowMs += Math.round(1000 / fps);

            if (emitted % 12 === 0) {
              options.onProgress?.(
                Math.round(progress01 * 95),
                `Encoding MP4 (${emitted}/${plan.totalVideoFrames} frames)…`
              );
              await new Promise((r) => setTimeout(r, 0));
            }
            while (encoder.encodeQueueSize > 8 && !encoderError && !options.signal?.aborted) {
              await new Promise((r) => setTimeout(r, 10));
            }
          }
        }

        if (options.signal?.aborted) throw new Error("Export cancelled");
        options.onProgress?.(97, "Finalizing MP4 container…");
        await encoder.flush();
        if (encoderError) throw encoderError;

        const mp4Bytes = muxer.finalize();
        options.onProgress?.(100, "MP4 ready!");
        return {
          blob: new Blob([mp4Bytes.buffer as ArrayBuffer], { type: "video/mp4" }),
          ext: "mp4",
          mime: "video/mp4",
          codec: h264Config.codec,
          width: outW,
          height: outH,
          fps,
          durationSec: plan.durationSec,
          videoFrames: emitted,
          turnFrames: frames.length,
        };
      } finally {
        if (encoder.state !== "closed") {
          try {
            encoder.close();
          } catch {
            /* ignore close failure */
          }
        }
      }
    }

    // Fallback: MediaRecorder WebM/MP4 when WebCodecs H.264 is unavailable
    if (typeof MediaRecorder === "undefined" || !comp.captureStream) {
      throw new Error("Neither WebCodecs VideoEncoder nor MediaRecorder is supported in this browser.");
    }
    const candidates = [
      "video/webm;codecs=vp8",
      "video/webm;codecs=vp9",
      "video/webm",
      "video/mp4",
    ];
    const pickedMime = candidates.find((m) => MediaRecorder.isTypeSupported(m));
    const stream = comp.captureStream(fps);
    const recorderOpts: MediaRecorderOptions = pickedMime
      ? { mimeType: pickedMime, videoBitsPerSecond: bitrate }
      : { videoBitsPerSecond: bitrate };
    const recorder = new MediaRecorder(stream, recorderOpts);
    const finalMime = recorder.mimeType || pickedMime || "video/webm";
    const ext: "mp4" | "webm" = finalMime.includes("mp4") ? "mp4" : "webm";
    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    const donePromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: finalMime }));
      recorder.onerror = (ev) => {
        const err = (ev as { error?: Error }).error;
        reject(err ?? new Error("MediaRecorder failed during replay export."));
      };
    });

    try {
      recorder.start();

      let emitted = 0;
      let lastAppliedIdx = -1;
      let simNowMs = 10_000;
      const frameWaitMs = Math.max(12, Math.round(1000 / fps));

      for (let si = 0; si < plan.segments.length; si++) {
        if (options.signal?.aborted) throw new Error("Export cancelled");
        const seg = plan.segments[si];
        const f = frames[seg.frameIndex];
        if (lastAppliedIdx < 0 || seg.frameIndex !== lastAppliedIdx + 1) {
          reconstructSessionViewAt(frames, seg.frameIndex, view, simNowMs);
        } else {
          applyReplayFrameToView(f, view, simNowMs);
        }
        lastAppliedIdx = seg.frameIndex;
        applyTurnEffects(f, si, simNowMs, emitted * 16);

        for (let sub = 0; sub < seg.videoFrames; sub++) {
          if (options.signal?.aborted) throw new Error("Export cancelled");
          const progress01 = (emitted + 1) / plan.totalVideoFrames;
          renderCompositeFrame(f, simNowMs, seg.caption, progress01);
          emitted++;
          simNowMs += Math.round(1000 / fps);
          options.onProgress?.(
            Math.round(progress01 * 96),
            `Recording ${ext.toUpperCase()} (${emitted}/${plan.totalVideoFrames})…`
          );
          await new Promise((r) => setTimeout(r, frameWaitMs));
        }
      }
      if (recorder.state !== "inactive") recorder.stop();
      const blob = await donePromise;
      options.onProgress?.(100, `${ext.toUpperCase()} ready!`);
      return {
        blob,
        ext,
        mime: finalMime,
        codec: finalMime,
        width: outW,
        height: outH,
        fps,
        durationSec: plan.durationSec,
        videoFrames: emitted,
        turnFrames: frames.length,
      };
    } finally {
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          /* ignore stop failure */
        }
      }
      for (const track of stream.getTracks()) {
        track.stop();
      }
    }
  } finally {
    restoreRenderer();
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
