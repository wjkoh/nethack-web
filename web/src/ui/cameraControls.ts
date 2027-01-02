import type { NetHackBrowserSession } from "../engine/session";
import type { WebGL2DungeonRenderer } from "../render/webgl2";

export interface CameraControlsDeps {
  canvas: HTMLCanvasElement;
  zoomToastEl: HTMLElement | null;
  renderer: WebGL2DungeonRenderer;
  session: NetHackBrowserSession;
  onPanChanged: () => void;
  onLongPressContext: (clientX: number, clientY: number) => void;
  onClearHover: () => void;
  onHideTransientPopups: () => void;
  onSuppressClickUntil: (timestampMs: number) => void;
  canStartDesktopPan: () => boolean;
}

export interface CameraControlsHandle {
  showZoomToast: (zoom: number) => void;
  setSpacePanReady: (ready: boolean) => void;
  isSpacePanReady: () => boolean;
  consumeSpaceDragged: () => boolean;
}

const TOUCH_PAN_THRESHOLD_PX = 10;
const DESKTOP_PAN_THRESHOLD_PX = 4;

/**
 * Attach mobile touch gestures (1-finger drag-to-pan with momentum deceleration,
 * 2-finger midpoint-anchored pinch-to-zoom + simultaneous pan, 320 ms long-press)
 * and desktop camera navigation (middle-mouse drag, Space-drag pan, and
 * Ctrl/Meta+wheel cursor-anchored zoom) to the dungeon canvas.
 */
export function attachCameraControls(deps: CameraControlsDeps): CameraControlsHandle {
  const {
    canvas,
    zoomToastEl,
    renderer,
    session,
    onPanChanged,
    onLongPressContext,
    onClearHover,
    onHideTransientPopups,
    onSuppressClickUntil,
    canStartDesktopPan,
  } = deps;

  let zoomToastTimer: number | null = null;
  const showZoomToast = (zoom: number): void => {
    if (!zoomToastEl) return;
    zoomToastEl.textContent = `${zoom}×`;
    zoomToastEl.classList.remove("hidden");
    if (zoomToastTimer !== null) clearTimeout(zoomToastTimer);
    zoomToastTimer = window.setTimeout(() => {
      zoomToastEl.classList.add("hidden");
      zoomToastTimer = null;
    }, 900);
  };

  // --- Disable iOS Safari native page pinch-zoom & double-tap zoom (WebKit ignores user-scalable=no for gestures) ---
  const preventSafariGesture = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };
  document.addEventListener("gesturestart", preventSafariGesture, { passive: false });
  document.addEventListener("gesturechange", preventSafariGesture, { passive: false });
  document.addEventListener("gestureend", preventSafariGesture, { passive: false });
  document.addEventListener(
    "touchmove",
    (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );

  // --- Mobile Touch: Tap, 1-Finger Drag + Momentum, 320 ms Long-Press, 2-Finger Midpoint Pinch ---
  let longPressTimer: number | null = null;
  let longPressFired = false;
  let touchPanning = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchLastX = 0;
  let touchLastY = 0;
  let touchLastMoveAt = 0;
  let touchVelX = 0; // tiles/sec
  let touchVelY = 0;
  let pinchStartDist = 0;
  let pinchStartZoom = 2;
  let pinchLastMidX = 0;
  let pinchLastMidY = 0;
  let gestureHadPinch = false;

  canvas.addEventListener(
    "touchstart",
    (e) => {
      renderer.stopPanMomentum();
      if (e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
      }
      if (e.touches.length === 2) {
        if (longPressTimer !== null) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartZoom = renderer.zoom;
        pinchLastMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        pinchLastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        gestureHadPinch = true;
        touchVelX = 0;
        touchVelY = 0;
        onClearHover();
        return;
      }
      if (e.touches.length === 1) {
        longPressFired = false;
        touchPanning = false;
        gestureHadPinch = false;
        touchVelX = 0;
        touchVelY = 0;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchLastX = touch.clientX;
        touchLastY = touch.clientY;
        touchLastMoveAt = performance.now();
        longPressTimer = window.setTimeout(() => {
          longPressFired = true;
          onLongPressContext(touch.clientX, touch.clientY);
        }, 320);
      }
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        if (e.cancelable) e.preventDefault();
        if (longPressTimer !== null) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const ratio = Math.hypot(dx, dy) / pinchStartDist;
        const nextZoom = Math.max(1, Math.min(4, Math.round(pinchStartZoom * ratio)));
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        if (session.running) {
          if (nextZoom !== renderer.zoom) {
            if (renderer.setZoomAtPoint(nextZoom, midX, midY, session.cells, session.heroX, session.heroY)) {
              showZoomToast(renderer.zoom);
            }
          }
          renderer.panByPixels(midX - pinchLastMidX, midY - pinchLastMidY, session.cells, session.heroX, session.heroY);
          onPanChanged();
        }
        pinchLastMidX = midX;
        pinchLastMidY = midY;
        touchPanning = true;
        touchVelX = 0;
        touchVelY = 0;
        return;
      }
      if (e.touches.length === 1 && !longPressFired && session.running) {
        const touch = e.touches[0];
        const totalMove = Math.hypot(touch.clientX - touchStartX, touch.clientY - touchStartY);
        if (!touchPanning && totalMove >= TOUCH_PAN_THRESHOLD_PX) {
          if (longPressTimer !== null) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
          }
          onHideTransientPopups();
          onClearHover();
          touchPanning = true;
        }
        const now = performance.now();
        if (touchPanning) {
          if (e.cancelable) e.preventDefault();
          const dxPx = touch.clientX - touchLastX;
          const dyPx = touch.clientY - touchLastY;
          const dtSec = Math.max(0.008, (now - touchLastMoveAt) / 1000);
          const tilePx = (renderer.getAtlasMeta()?.tileSize || 24) * renderer.zoom;
          if (tilePx > 0 && dtSec < 0.15) {
            const instVx = -dxPx / tilePx / dtSec;
            const instVy = -dyPx / tilePx / dtSec;
            touchVelX = touchVelX * 0.45 + instVx * 0.55;
            touchVelY = touchVelY * 0.45 + instVy * 0.55;
          }
          renderer.panByPixels(dxPx, dyPx, session.cells, session.heroX, session.heroY);
          onPanChanged();
        }
        touchLastX = touch.clientX;
        touchLastY = touch.clientY;
        touchLastMoveAt = now;
      }
    },
    { passive: false },
  );

  const finishTouchGesture = (e: TouchEvent) => {
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
    if (e.touches.length === 1) {
      pinchStartDist = 0;
      touchLastX = e.touches[0].clientX;
      touchLastY = e.touches[0].clientY;
      touchLastMoveAt = performance.now();
      touchVelX = 0;
      touchVelY = 0;
      touchPanning = true;
      return;
    }
    const wasPinch = pinchStartDist > 0 || gestureHadPinch;
    pinchStartDist = 0;
    gestureHadPinch = false;
    if (longPressFired || touchPanning || wasPinch) {
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      onSuppressClickUntil(now + 350);
      if (touchPanning && !wasPinch && !longPressFired && session.running) {
        const recentRelease = now - touchLastMoveAt < 90;
        if (recentRelease && Math.hypot(touchVelX, touchVelY) > 0.9) {
          renderer.setPanVelocity(touchVelX, touchVelY, now);
        }
      }
      longPressFired = false;
      touchPanning = false;
      touchVelX = 0;
      touchVelY = 0;
    }
  };

  canvas.addEventListener("touchend", finishTouchGesture);
  canvas.addEventListener("touchcancel", finishTouchGesture);

  // --- Desktop Navigation: Middle-Mouse Drag, Space-Drag Pan, and Ctrl/Meta+Wheel Cursor Zoom ---
  let spacePanReady = false;
  let spaceDragged = false;
  let mousePanning = false;
  let mousePanMode: "middle" | "space" | null = null;
  let mouseStartX = 0;
  let mouseStartY = 0;
  let mouseLastX = 0;
  let mouseLastY = 0;
  let mouseMoved = false;

  const setSpacePanReady = (ready: boolean): void => {
    spacePanReady = ready;
    if (ready) {
      spaceDragged = false;
    }
    canvas.classList.toggle("pan-ready", ready && !mousePanning);
  };

  canvas.addEventListener("mousedown", (e) => {
    if (!session.running || !canStartDesktopPan()) return;
    const isMiddle = e.button === 1;
    const isSpaceLeft = e.button === 0 && spacePanReady;
    if (!isMiddle && !isSpaceLeft) return;
    e.preventDefault();
    renderer.stopPanMomentum();
    mousePanning = true;
    mousePanMode = isMiddle ? "middle" : "space";
    mouseStartX = e.clientX;
    mouseStartY = e.clientY;
    mouseLastX = e.clientX;
    mouseLastY = e.clientY;
    mouseMoved = false;
    canvas.classList.remove("pan-ready");
    canvas.classList.add("panning");
    onHideTransientPopups();
    onClearHover();
  });

  window.addEventListener("mousemove", (e) => {
    if (!mousePanning || !session.running) return;
    const dxPx = e.clientX - mouseLastX;
    const dyPx = e.clientY - mouseLastY;
    if (!mouseMoved && Math.hypot(e.clientX - mouseStartX, e.clientY - mouseStartY) >= DESKTOP_PAN_THRESHOLD_PX) {
      mouseMoved = true;
      if (mousePanMode === "space") spaceDragged = true;
    }
    if (mouseMoved) {
      renderer.panByPixels(dxPx, dyPx, session.cells, session.heroX, session.heroY);
      onPanChanged();
    }
    mouseLastX = e.clientX;
    mouseLastY = e.clientY;
  });

  const endMousePan = () => {
    if (!mousePanning) return;
    mousePanning = false;
    mousePanMode = null;
    canvas.classList.remove("panning");
    canvas.classList.toggle("pan-ready", spacePanReady);
    if (mouseMoved) {
      onSuppressClickUntil(performance.now() + 250);
    }
    mouseMoved = false;
  };

  window.addEventListener("mouseup", endMousePan);
  window.addEventListener("blur", () => {
    setSpacePanReady(false);
    endMousePan();
  });

  // Suppress middle-click auto-scroll icon on canvas
  canvas.addEventListener("auxclick", (e) => {
    if (e.button === 1) e.preventDefault();
  });

  // Intentional desktop cursor-anchored zoom (Ctrl+Wheel or macOS trackpad pinch; bare scroll-wheel stays ignored)
  let wheelZoomAccum = 0;
  let lastWheelZoomAt = 0;
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!session.running || !canStartDesktopPan()) return;
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelZoomAt > 240) wheelZoomAccum = 0;
      lastWheelZoomAt = now;
      wheelZoomAccum += e.deltaY;
      const threshold = e.deltaMode === 1 ? 1 : 28;
      if (Math.abs(wheelZoomAccum) < threshold) return;
      const delta = wheelZoomAccum < 0 ? 1 : -1;
      wheelZoomAccum = 0;
      const nextZoom = Math.max(1, Math.min(4, renderer.zoom + delta));
      if (renderer.setZoomAtPoint(nextZoom, e.clientX, e.clientY, session.cells, session.heroX, session.heroY)) {
        showZoomToast(renderer.zoom);
        onPanChanged();
      }
    },
    { passive: false },
  );

  return {
    showZoomToast,
    setSpacePanReady,
    isSpacePanReady: () => spacePanReady,
    consumeSpaceDragged: () => {
      const was = spaceDragged;
      spaceDragged = false;
      return was;
    },
  };
}
