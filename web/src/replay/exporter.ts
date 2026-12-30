import type { NetHackBrowserSession } from "../engine/session";
import type { WebGL2DungeonRenderer } from "../render/webgl2";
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

  // 1. Top-left rolling chronicle card (only if messages exist)
  if (recentLog.length > 0) {
    const lines = recentLog.slice(-4);
    const padX = 12;
    const padY = 9;
    const lineH = 18;
    const boxW = Math.min(460, Math.max(240, Math.round(w * 0.44)));
    const boxH = padY * 2 + lines.length * lineH;
    drawRoundedRect(ctx, 14, 14, boxW, boxH, 7);
    ctx.fillStyle = "rgba(11, 15, 24, 0.80)";
    ctx.fill();
    ctx.strokeStyle = "rgba(120, 148, 194, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '12.5px "JetBrains Mono", "SF Mono", Menlo, monospace';
    ctx.textBaseline = "top";
    const maxChars = Math.max(24, Math.floor((boxW - padX * 2) / 7.8));
    for (let i = 0; i < lines.length; i++) {
      const isNewest = i === lines.length - 1;
      ctx.fillStyle = isNewest ? "#f3e6c8" : "#9db0cc";
      const txt = lines[i].length > maxChars ? lines[i].slice(0, maxChars - 1) + "…" : lines[i];
      ctx.fillText(txt, 14 + padX, 14 + padY + i * lineH);
    }
  }

  // 2. Top-right depth & turn badge
  const badgeText = `${frame.dlvl || "Dlvl:1"}  ·  Turn ${frame.turn}`;
  ctx.font = '600 13px "JetBrains Mono", "SF Mono", Menlo, monospace';
  const badgeW = Math.ceil(ctx.measureText(badgeText).width) + 24;
  drawRoundedRect(ctx, w - badgeW - 14, 14, badgeW, 30, 7);
  ctx.fillStyle = "rgba(11, 15, 24, 0.84)";
  ctx.fill();
  ctx.strokeStyle = "rgba(232, 184, 96, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#f2c66d";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, w - badgeW - 2, 29);

  // 3. Top-center cinematic beat banner (milestone / clutch / resting)
  if (caption) {
    ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const capText = caption.length > 74 ? caption.slice(0, 73) + "…" : caption;
    const capW = Math.min(w - 40, Math.ceil(ctx.measureText(capText).width) + 32);
    const capX = Math.round((w - capW) / 2);
    const capY = 56;
    drawRoundedRect(ctx, capX, capY, capW, 32, 8);
    const isClutch = frame.beat === "clutch";
    const isMilestone = frame.beat === "milestone";
    ctx.fillStyle = isClutch
      ? "rgba(74, 16, 26, 0.90)"
      : isMilestone
        ? "rgba(42, 30, 12, 0.90)"
        : "rgba(13, 18, 28, 0.84)";
    ctx.fill();
    ctx.strokeStyle = isClutch
      ? "rgba(255, 92, 114, 0.85)"
      : isMilestone
        ? "rgba(245, 198, 92, 0.85)"
        : "rgba(120, 180, 255, 0.55)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = isClutch ? "#ffd6dc" : isMilestone ? "#ffe6a6" : "#dce8fa";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(capText, Math.round(w / 2), capY + 16);
    ctx.textAlign = "left";
  }

  // 4. Bottom-left compact hero stats bar
  const cardW = 340;
  const cardH = 74;
  const cardX = 14;
  const cardY = h - cardH - 18;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 8);
  ctx.fillStyle = "rgba(11, 15, 24, 0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(120, 148, 194, 0.42)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '700 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = "#f2c66d";
  ctx.textBaseline = "top";
  const heroLine = frame.heroTitle || "Adventurer";
  ctx.fillText(heroLine.slice(0, 38), cardX + 12, cardY + 10);

  // HP bar
  const hpRatio = frame.hpMax > 0 ? Math.max(0, Math.min(1, frame.hp / frame.hpMax)) : 0;
  const barX = cardX + 12;
  const barY = cardY + 32;
  const barW = 144;
  const barH = 10;
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = hpRatio <= 0.3 ? "#ff4760" : hpRatio <= 0.6 ? "#ffb84d" : "#4cd964";
  ctx.fillRect(barX, barY, Math.round(barW * hpRatio), barH);

  ctx.font = '600 12px "JetBrains Mono", "SF Mono", Menlo, monospace';
  ctx.fillStyle = "#e6eefb";
  ctx.fillText(`HP ${frame.hp}/${frame.hpMax}`, barX + barW + 10, cardY + 30);

  // Secondary stat line
  const hungerTag = frame.hunger ? `  ·  ${frame.hunger}` : "";
  ctx.fillStyle = "#a8bad6";
  ctx.fillText(
    `AC ${frame.ac}  ·  Pw ${frame.pw}/${frame.pwMax}  ·  Au ${frame.gold}${hungerTag}`,
    cardX + 12,
    cardY + 50
  );

  // 5. Subtle 3px timeline progress bar along very bottom edge
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.fillRect(0, h - 3, w, 3);
  ctx.fillStyle = "#f2c66d";
  ctx.fillRect(0, h - 3, Math.round(w * Math.max(0, Math.min(1, progress01))), 3);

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
    "avc1.42e028", // Constrained Baseline 4.0
    "avc1.4d002a", // Main 4.2
    "avc1.64002a", // High 4.2
    "avc1.42001f", // Baseline 3.1
  ];
  const accelModes: HardwareAcceleration[] = ["no-preference", "prefer-software", "prefer-hardware"];
  for (const codec of codecs) {
    for (const hardwareAcceleration of accelModes) {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration,
        avc: { format: "avc" },
      };
      try {
        const sup = await VideoEncoder.isConfigSupported(cfg);
        if (sup.supported && sup.config) return sup.config;
      } catch {
        // Try next profile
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

  // Ensure even pixel dimensions (required by H.264 4:2:0)
  const srcW = glCanvas.width || 1280;
  const srcH = glCanvas.height || 720;
  const outW = (options.width ?? srcW) & ~1;
  const outH = (options.height ?? srcH) & ~1;

  const comp = document.createElement("canvas");
  comp.width = outW;
  comp.height = outH;
  const ctx = comp.getContext("2d", { alpha: false })!;

  const savedCamX = renderer.camX;
  const savedCamY = renderer.camY;
  const savedHover = renderer.hoverTile;
  const savedPath = renderer.activePath;
  const savedCallouts = renderer.callouts.slice();

  renderer.hoverTile = null;
  renderer.activePath = [];
  renderer.callouts.length = 0;

  const view = createReplaySessionView();
  const recentLog: string[] = [];
  const frameDurationUs = Math.round(1_000_000 / fps);
  const timescale = 90000;
  const frameTicks = Math.round(timescale / fps);
  const bitrate = Math.min(6_000_000, Math.max(2_200_000, Math.round(outW * outH * 4.5)));

  const h264Config = await findSupportedH264Config(outW, outH, fps, bitrate);

  const renderCompositeFrame = (
    turnFrame: ReplayFrame,
    simNowMs: number,
    caption: string | null,
    progress01: number
  ) => {
    renderer.render(view as unknown as NetHackBrowserSession, simNowMs);
    ctx.fillStyle = "#0a0d14";
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(glCanvas, 0, 0, glCanvas.width, glCanvas.height, 0, 0, outW, outH);
    ctx.drawImage(hudCanvas, 0, 0, hudCanvas.width, hudCanvas.height, 0, 0, outW, outH);
    drawReplayCinemaOverlay(ctx, outW, outH, turnFrame, recentLog, caption, progress01);
  };

  try {
    if (h264Config) {
      const muxer = new Mp4VideoMuxer(outW, outH, timescale);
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

        if (si === 0) {
          renderer.camX = f.heroX;
          renderer.camY = f.heroY;
        }
        if (f.messages?.length) {
          for (const m of f.messages) recentLog.push(m);
          if (recentLog.length > 24) recentLog.splice(0, recentLog.length - 24);
        }
        if (f.callouts?.length) {
          for (const c of f.callouts) {
            renderer.addCallout({
              id: emitted + 1,
              x: c.x,
              y: c.y,
              text: c.text,
              color: c.color,
              bornAt: simNowMs,
            });
          }
        }
        if (f.zaps?.length) {
          for (const z of f.zaps) {
            renderer.addZapEffect({ ...z, seq: emitted + 1 });
          }
        }
        if (f.beat === "clutch") {
          renderer.triggerShake(0.14, 150);
        }

        for (let sub = 0; sub < seg.videoFrames; sub++) {
          const progress01 = (emitted + 1) / plan.totalVideoFrames;
          renderCompositeFrame(f, simNowMs, seg.caption, progress01);

          const vf = new VideoFrame(comp, {
            timestamp: emitted * frameDurationUs,
            duration: frameDurationUs,
          });
          encoder.encode(vf, { keyFrame: emitted === 0 || emitted % (fps * 2) === 0 });
          vf.close();

          emitted++;
          simNowMs += Math.round(1000 / fps);

          // Keep encoder queue bounded and UI responsive
          if (encoder.encodeQueueSize > 8 || emitted % 12 === 0) {
            options.onProgress?.(
              Math.round(progress01 * 95),
              `Encoding MP4 (${emitted}/${plan.totalVideoFrames} frames)…`
            );
            await new Promise((r) => setTimeout(r, 0));
          }
        }
      }

      options.onProgress?.(97, "Finalizing MP4 container…");
      await encoder.flush();
      encoder.close();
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
    }

    // Fallback: MediaRecorder WebM when WebCodecs H.264 is unavailable
    if (typeof MediaRecorder === "undefined" || !comp.captureStream) {
      throw new Error("Neither WebCodecs VideoEncoder nor MediaRecorder is supported in this browser.");
    }
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const stream = comp.captureStream(fps);
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    });
    recorder.start();

    let emitted = 0;
    let lastAppliedIdx = -1;
    let simNowMs = 10_000;
    const frameWaitMs = Math.max(12, Math.round(1000 / fps));

    for (let si = 0; si < plan.segments.length; si++) {
      const seg = plan.segments[si];
      const f = frames[seg.frameIndex];
      if (lastAppliedIdx < 0 || seg.frameIndex !== lastAppliedIdx + 1) {
        reconstructSessionViewAt(frames, seg.frameIndex, view, simNowMs);
      } else {
        applyReplayFrameToView(f, view, simNowMs);
      }
      lastAppliedIdx = seg.frameIndex;
      if (f.messages?.length) {
        for (const m of f.messages) recentLog.push(m);
        if (recentLog.length > 24) recentLog.splice(0, recentLog.length - 24);
      }
      for (let sub = 0; sub < seg.videoFrames; sub++) {
        const progress01 = (emitted + 1) / plan.totalVideoFrames;
        renderCompositeFrame(f, simNowMs, seg.caption, progress01);
        emitted++;
        simNowMs += Math.round(1000 / fps);
        options.onProgress?.(Math.round(progress01 * 96), `Recording WebM (${emitted}/${plan.totalVideoFrames})…`);
        await new Promise((r) => setTimeout(r, frameWaitMs));
      }
    }
    recorder.stop();
    const blob = await donePromise;
    options.onProgress?.(100, "WebM ready!");
    return {
      blob,
      ext: "webm",
      mime,
      codec: mime,
      width: outW,
      height: outH,
      fps,
      durationSec: plan.durationSec,
      videoFrames: emitted,
      turnFrames: frames.length,
    };
  } finally {
    renderer.camX = savedCamX;
    renderer.camY = savedCamY;
    renderer.hoverTile = savedHover;
    renderer.activePath = savedPath;
    renderer.callouts.length = 0;
    for (const c of savedCallouts) renderer.callouts.push(c);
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
