import {
  BL_COND_NAMES,
  BL_FIELD,
  MG_FLAGS,
  WEB_REQ,
  WEB_TILE_NONE,
  type InputRequest,
} from "./engine/protocol";
import {
  MAP_COLS,
  MAP_ROWS,
  NetHackBrowserSession,
} from "./engine/session";
import { DungeonAudio } from "./render/audio";
import { WebGL2DungeonRenderer, type RenderMode } from "./render/webgl2";

const glCanvas = document.getElementById("gl-canvas") as HTMLCanvasElement;
const hudCanvas = document.getElementById("hud-canvas") as HTMLCanvasElement;
const minimapCanvas = document.getElementById("minimap-canvas") as HTMLCanvasElement;
const minimapCtx = minimapCanvas.getContext("2d")!;

const msgLogEl = document.getElementById("msg-log")!;
const dlvlBadgeEl = document.getElementById("dlvl-badge")!;
const heroTitleEl = document.getElementById("hero-title")!;
const condPillsEl = document.getElementById("cond-pills")!;
const hpFillEl = document.getElementById("hp-fill") as HTMLDivElement;
const hpTextEl = document.getElementById("hp-text")!;
const pwFillEl = document.getElementById("pw-fill") as HTMLDivElement;
const pwTextEl = document.getElementById("pw-text")!;
const acValEl = document.getElementById("ac-val")!;
const goldValEl = document.getElementById("gold-val")!;
const timeValEl = document.getElementById("time-val")!;
const tooltipEl = document.getElementById("tile-tooltip")!;
const invDrawerEl = document.getElementById("inv-drawer")!;
const invListEl = document.getElementById("inv-list")!;
const modalBackdropEl = document.getElementById("modal-backdrop")!;
const modalCardEl = document.getElementById("modal-card")!;

const audio = new DungeonAudio();
const renderer = new WebGL2DungeonRenderer(glCanvas, hudCanvas);

const STARTER_ROLES = [
  { role: "Valkyrie", race: "dwarf", gender: "female", align: "lawful", tag: "Best starter" },
  { role: "Barbarian", race: "human", gender: "male", align: "neutral", tag: "High HP melee" },
  { role: "Samurai", race: "human", gender: "male", align: "lawful", tag: "Katana + bow" },
  { role: "Wizard", race: "elf", gender: "female", align: "chaotic", tag: "Spells + cloak" },
  { role: "Rogue", race: "human", gender: "male", align: "chaotic", tag: "Daggers + stealth" },
  { role: "Archeologist", race: "dwarf", gender: "male", align: "lawful", tag: "Pick-axe + whip" },
];

let pendingImportFiles: Record<string, Uint8Array> | undefined;
let activeHeroName = "Astrid";

const session = new NetHackBrowserSession({
  onUpdate() {
    renderHud();
    renderMinimap();
  },
  onPrompt(req) {
    renderPromptModal(req);
  },
  onCallout(c) {
    renderer.addCallout(c);
    if (c.text === "MISS!") {
      audio.playMiss();
    } else if (c.text === "HIT!" || c.text === "SLAIN!") {
      audio.playHit(c.text === "SLAIN!");
      renderer.spawnBurst(session.heroX, session.heroY, "#ff5a6e", 10);
    } else if (c.text === "LEVEL UP!") {
      audio.playChime();
      renderer.spawnBurst(session.heroX, session.heroY, "#2ce8f5", 16);
    }
  },
  onHeroStep(_fx, _fy, tx, ty) {
    audio.playStep();
    renderer.spawnBurst(tx, ty, "#ffbe55", 3);
  },
  onExit(code, savedFiles) {
    const keys = Object.keys(savedFiles);
    if (keys.length > 0) {
      showSaveExportModal(savedFiles);
    } else {
      showStartModal(`Game ended cleanly (exit ${code}). Start a new descent below.`);
    }
  },
  onError(msg) {
    showStartModal(`Engine error: ${msg}`);
  },
});

function renderHud(): void {
  // Messages
  const recent = session.messages.slice(-5);
  msgLogEl.innerHTML = "";
  recent.forEach((line, idx) => {
    const div = document.createElement("div");
    div.className = idx === recent.length - 1 ? "msg-line latest" : "msg-line";
    div.textContent = line;
    msgLogEl.appendChild(div);
  });

  // Status
  heroTitleEl.textContent = session.getStatusStr(BL_FIELD.TITLE, activeHeroName);
  dlvlBadgeEl.textContent = session.getStatusStr(BL_FIELD.LEVELDESC, "Dlvl:1");

  const [hp, hpMax] = session.getHP();
  hpTextEl.textContent = `${hp}/${hpMax}`;
  hpFillEl.style.width = `${Math.max(0, Math.min(100, (hp / Math.max(1, hpMax)) * 100))}%`;

  const [pw, pwMax] = session.getPw();
  pwTextEl.textContent = `${pw}/${pwMax}`;
  pwFillEl.style.width = `${Math.max(0, Math.min(100, (pw / Math.max(1, pwMax)) * 100))}%`;

  acValEl.textContent = session.getStatusStr(BL_FIELD.AC, "6");
  goldValEl.textContent = session.getStatusStr(BL_FIELD.GOLD, "0");
  timeValEl.textContent = session.getStatusStr(BL_FIELD.TIME, "1");

  // Conditions
  condPillsEl.innerHTML = "";
  for (const [bit, label] of BL_COND_NAMES) {
    if ((session.condMask & bit) !== 0) {
      const span = document.createElement("span");
      span.className = "cond-pill";
      span.textContent = label;
      condPillsEl.appendChild(span);
    }
  }

  // Persistent inventory drawer
  invListEl.innerHTML = "";
  for (const it of session.inventory) {
    const row = document.createElement("div");
    row.className = it.id === 0 ? "inv-row hdr" : "inv-row";
    const acc = it.accel ? `${String.fromCharCode(it.accel)} - ` : "";
    row.textContent = `${acc}${it.text}`;
    invListEl.appendChild(row);
  }
}

function renderMinimap(): void {
  const cw = minimapCanvas.width;
  const ch = minimapCanvas.height;
  minimapCtx.fillStyle = "#06080c";
  minimapCtx.fillRect(0, 0, cw, ch);

  const sx = cw / MAP_COLS;
  const sy = ch / MAP_ROWS;

  for (const cell of session.cells) {
    if (!cell.seen) continue;
    let color = "#2e3a52";
    if ((cell.mgFlags & MG_FLAGS.HERO) !== 0) {
      color = "#ffdf6b";
    } else if ((cell.mgFlags & MG_FLAGS.PET) !== 0) {
      color = "#4cd964";
    } else if (cell.fgTile < 789) {
      color = "#e83b52"; // monster
    } else if (cell.fgTile >= 789 && cell.fgTile < 1272) {
      color = "#ffbe55"; // item
    } else if (cell.ttyChar === 60 || cell.ttyChar === 62) {
      color = "#2ce8f5"; // stairs
    } else if (cell.ttyChar === 46 || cell.ttyChar === 35) {
      color = "#4b5875"; // floor/corridor
    }
    minimapCtx.fillStyle = color;
    minimapCtx.fillRect(Math.floor(cell.x * sx), Math.floor(cell.y * sy), Math.ceil(sx), Math.ceil(sy));
  }
}

function showModal(contentFn: (el: HTMLElement) => void): void {
  modalCardEl.innerHTML = "";
  contentFn(modalCardEl);
  modalBackdropEl.classList.remove("hidden");
}

function hideModal(): void {
  modalBackdropEl.classList.add("hidden");
  modalCardEl.innerHTML = "";
}

function renderPromptModal(req: InputRequest | null): void {
  if (!req || req.reqType === WEB_REQ.POSKEY || req.reqType === WEB_REQ.GETCH) {
    hideModal();
    return;
  }

  if (req.reqType === WEB_REQ.YN) {
    const defChar = req.arg0 ? String.fromCharCode(req.arg0) : "n";
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = req.str0 || "Confirm";
      el.appendChild(h);

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const choices = (req.str1 || "yn").split("").filter((c) => c >= " " && c !== "\x1b");
      for (const ch of choices) {
        const b = document.createElement("button");
        b.textContent = ch === "y" ? "Yes (y)" : ch === "n" ? "No (n)" : ch === "q" ? "Quit (q)" : ch;
        if (ch === defChar) b.classList.add("active");
        b.onclick = () => session.sendKey(ch);
        actions.appendChild(b);
      }
      el.appendChild(actions);
    });
    return;
  }

  if (req.reqType === WEB_REQ.GETLIN) {
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = req.str0 || "Enter value";
      el.appendChild(h);

      const inp = document.createElement("input");
      inp.className = "modal-input";
      inp.type = "text";
      el.appendChild(inp);

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const ok = document.createElement("button");
      ok.className = "active";
      ok.textContent = "Submit";
      ok.onclick = () => session.sendLine(inp.value);
      const cancel = document.createElement("button");
      cancel.textContent = "Cancel";
      cancel.onclick = () => session.sendLine("\x1b");
      actions.append(cancel, ok);
      el.appendChild(actions);

      inp.onkeydown = (e) => {
        if (e.key === "Enter") session.sendLine(inp.value);
        if (e.key === "Escape") session.sendLine("\x1b");
      };
      setTimeout(() => inp.focus(), 10);
    });
    return;
  }

  if (req.reqType === WEB_REQ.SELECT_MENU) {
    const menu = session.menus.get(req.arg0);
    const how = req.arg1; // 0 PICK_NONE, 1 PICK_ONE, 2 PICK_ANY
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = menu?.prompt || "Menu";
      el.appendChild(h);

      const list = document.createElement("div");
      list.className = "menu-list";
      for (const it of menu?.items || []) {
        if (it.id === 0 || how === 0) {
          const hdr = document.createElement("div");
          hdr.className = "menu-item-hdr";
          hdr.textContent = it.text;
          list.appendChild(hdr);
        } else {
          const btn = document.createElement("button");
          btn.className = "menu-item-btn";
          const acc = it.accel ? `${String.fromCharCode(it.accel)} - ` : "";
          btn.textContent = `${acc}${it.text}`;
          btn.onclick = () => session.sendMenuSelection([{ id: it.id, qty: -1 }]);
          list.appendChild(btn);
        }
      }
      el.appendChild(list);

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const closeBtn = document.createElement("button");
      closeBtn.textContent = how === 0 ? "Continue (Space)" : "Cancel (Esc)";
      closeBtn.onclick = () => (how === 0 ? session.sendMenuSelection([]) : session.sendMenuCancel());
      actions.appendChild(closeBtn);
      el.appendChild(actions);
    });
    return;
  }

  if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
    const tw = session.textWindows.get(req.arg0);
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = "NetHack";
      el.appendChild(h);

      const pre = document.createElement("pre");
      pre.className = "text-win-pre";
      pre.textContent = tw ? tw.lines.join("\n") : session.messages.slice(-8).join("\n");
      el.appendChild(pre);

      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const ok = document.createElement("button");
      ok.className = "active";
      ok.textContent = "Continue (Space)";
      ok.onclick = () => session.sendKey(" ");
      actions.appendChild(ok);
      el.appendChild(actions);
    });
  }
}

function showSaveExportModal(savedFiles: Record<string, Uint8Array>): void {
  showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = "Run Saved Safely";
    el.appendChild(h);

    const p = document.createElement("p");
    p.className = "modal-subtitle";
    p.textContent =
      "Your NetHack 5.0.1 run is persisted in browser IndexedDB. Download a portable .nhsav backup below to transfer devices or guard against browser storage cleanup.";
    el.appendChild(p);

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const dl = document.createElement("button");
    dl.className = "active";
    dl.textContent = "Download .nhsav Backup";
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
      URL.revokeObjectURL(url);
    };

    const resume = document.createElement("button");
    resume.textContent = "Resume Saved Run";
    resume.onclick = () => {
      hideModal();
      session.start(["-u", activeHeroName]);
    };

    const newRun = document.createElement("button");
    newRun.textContent = "New Game";
    newRun.onclick = () => showStartModal();

    actions.append(newRun, dl, resume);
    el.appendChild(actions);
  });
}

function showStartModal(notice?: string): void {
  if (!self.crossOriginIsolated) {
    showModal((el) => {
      const h = document.createElement("h3");
      h.className = "modal-title";
      h.textContent = "Cross-Origin Isolation Required";
      el.appendChild(h);
      const p = document.createElement("p");
      p.className = "modal-subtitle";
      p.textContent =
        "SharedArrayBuffer is unavailable because Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy headers are missing. Open this app directly via Vite dev or Cloudflare Pages.";
      el.appendChild(p);
    });
    return;
  }

  showModal((el) => {
    const h = document.createElement("h3");
    h.className = "modal-title";
    h.textContent = "NetHack 5.0.1 · WebGL2 Shader-Core Edition";
    el.appendChild(h);

    const p = document.createElement("p");
    p.className = "modal-subtitle";
    p.textContent =
      notice ||
      "Authentic C99 + Lua NetHack 5.0.1 in WebAssembly with dynamic torchlight, CRT/Clean/ASCII modes, full classic keyboard controls, and click-to-move mouse play.";
    el.appendChild(p);

    const nameInput = document.createElement("input");
    nameInput.className = "modal-input";
    nameInput.value = activeHeroName;
    nameInput.placeholder = "Hero name";
    el.appendChild(nameInput);

    const grid = document.createElement("div");
    grid.className = "role-grid";
    for (const r of STARTER_ROLES) {
      const btn = document.createElement("button");
      btn.className = "role-btn";
      btn.innerHTML = `<strong>${r.role}</strong><span>${r.race} ${r.gender} · ${r.tag}</span>`;
      btn.onclick = () => {
        activeHeroName = nameInput.value.trim() || "Astrid";
        hideModal();
        session.start(
          ["-u", activeHeroName, "-p", r.role, "-r", r.race, "-g", r.gender, "-a", r.align],
          pendingImportFiles
        );
        pendingImportFiles = undefined;
      };
      grid.appendChild(btn);
    }
    el.appendChild(grid);

    const actions = document.createElement("div");
    actions.className = "modal-actions";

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
      activeHeroName = parsed.hero || activeHeroName;
      hideModal();
      session.start(["-u", activeHeroName], files);
    };

    const importBtn = document.createElement("button");
    importBtn.textContent = "Import .nhsav";
    importBtn.onclick = () => importInput.click();

    const resumeBtn = document.createElement("button");
    resumeBtn.textContent = "Resume Browser Save";
    resumeBtn.onclick = () => {
      activeHeroName = nameInput.value.trim() || "Astrid";
      hideModal();
      session.start(["-u", activeHeroName]);
    };

    actions.append(importInput, importBtn, resumeBtn);
    el.appendChild(actions);
  });
}

// Mode switcher buttons
function setMode(m: RenderMode): void {
  renderer.mode = m;
  document.getElementById("btn-mode-crt")!.classList.toggle("active", m === "crt");
  document.getElementById("btn-mode-clean")!.classList.toggle("active", m === "clean");
  document.getElementById("btn-mode-ascii")!.classList.toggle("active", m === "ascii");
}

document.getElementById("btn-mode-crt")!.onclick = () => setMode("crt");
document.getElementById("btn-mode-clean")!.onclick = () => setMode("clean");
document.getElementById("btn-mode-ascii")!.onclick = () => setMode("ascii");
document.getElementById("btn-mute")!.onclick = (e) => {
  audio.muted = !audio.muted;
  (e.currentTarget as HTMLButtonElement).textContent = audio.muted ? "Muted" : "SFX";
};
document.getElementById("btn-inv")!.onclick = () => invDrawerEl.classList.toggle("hidden");
document.getElementById("btn-inv-close")!.onclick = () => invDrawerEl.classList.add("hidden");
document.getElementById("btn-search")!.onclick = () => session.sendKey("s");
document.getElementById("btn-wait")!.onclick = () => session.sendKey(".");
document.getElementById("btn-save")!.onclick = () => session.sendKey("S");
document.getElementById("btn-zoom-in")!.onclick = () => {
  renderer.zoom = Math.min(4, renderer.zoom + 1);
};
document.getElementById("btn-zoom-out")!.onclick = () => {
  renderer.zoom = Math.max(1, renderer.zoom - 1);
};

// Classic 100% keyboard pass-through + modal shortcuts
window.addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement)?.tagName === "INPUT") return;
  const req = session.currentReq;
  if (!req) return;

  if (req.reqType === WEB_REQ.WAIT_DISPLAY) {
    if (e.key === " " || e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      session.sendKey(" ");
    }
    return;
  }

  if (req.reqType === WEB_REQ.SELECT_MENU) {
    if (e.key === "Escape") {
      e.preventDefault();
      session.sendMenuCancel();
      return;
    }
    if (req.arg1 === 0 && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      session.sendMenuSelection([]);
      return;
    }
    const menu = session.menus.get(req.arg0);
    if (menu && e.key.length === 1) {
      const match = menu.items.find((it) => it.id !== 0 && it.accel === e.key.charCodeAt(0));
      if (match) {
        e.preventDefault();
        session.sendMenuSelection([{ id: match.id, qty: -1 }]);
      }
    }
    return;
  }

  if (req.reqType === WEB_REQ.YN) {
    if (e.key === "Escape") {
      e.preventDefault();
      session.sendKey("\x1b");
    } else if (e.key.length === 1) {
      e.preventDefault();
      session.sendKey(e.key);
    }
    return;
  }

  // Standard POSKEY / GETCH gameplay
  const arrowMap: Record<string, string> = {
    ArrowLeft: "h",
    ArrowDown: "j",
    ArrowUp: "k",
    ArrowRight: "l",
    Home: "y",
    PageUp: "u",
    End: "b",
    PageDown: "n",
  };
  if (arrowMap[e.key]) {
    e.preventDefault();
    session.sendKey(arrowMap[e.key]);
    return;
  }
  if (e.key === "Escape") {
    e.preventDefault();
    session.sendKey("\x1b");
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault();
    session.sendKey("\r");
    return;
  }
  if (e.ctrlKey && e.key.length === 1) {
    const code = e.key.toLowerCase().charCodeAt(0) - 96;
    if (code >= 1 && code <= 26) {
      e.preventDefault();
      session.sendKey(code);
    }
    return;
  }
  if (!e.metaKey && !e.altKey && e.key.length === 1) {
    e.preventDefault();
    session.sendKey(e.key);
  }
});

// Mouse hover tooltip & click-to-move/interact
glCanvas.addEventListener("mousemove", (e) => {
  const t = renderer.screenToTile(e.clientX, e.clientY);
  const cell = session.getCell(t.x, t.y);
  if (!cell || !cell.seen) {
    renderer.hoverTile = null;
    tooltipEl.classList.add("hidden");
    return;
  }
  renderer.hoverTile = t;
  const meta = renderer.getAtlasMeta();
  const tileMeta = cell.fgTile !== WEB_TILE_NONE ? meta?.tiles[cell.fgTile] : null;
  if (tileMeta) {
    const petTag = (cell.mgFlags & MG_FLAGS.PET) !== 0 ? " · Pet" : "";
    const statueTag = (cell.mgFlags & MG_FLAGS.STATUE) !== 0 ? " · Statue" : "";
    tooltipEl.textContent = `${tileMeta.name}${petTag}${statueTag} (${t.x},${t.y})`;
    tooltipEl.style.left = `${e.clientX + 14}px`;
    tooltipEl.style.top = `${e.clientY + 14}px`;
    tooltipEl.classList.remove("hidden");
  } else {
    tooltipEl.classList.add("hidden");
  }
});

glCanvas.addEventListener("mouseleave", () => {
  renderer.hoverTile = null;
  tooltipEl.classList.add("hidden");
});

glCanvas.addEventListener("click", (e) => {
  if (!session.currentReq || session.currentReq.reqType !== WEB_REQ.POSKEY) return;
  const t = renderer.screenToTile(e.clientX, e.clientY);
  const dx = t.x - session.heroX;
  const dy = t.y - session.heroY;
  // Adjacent click sends direct step/attack key; distant click uses native NetHack poskey travel
  if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) {
    const dirTable: Record<string, string> = {
      "-1,0": "h",
      "1,0": "l",
      "0,-1": "k",
      "0,1": "j",
      "-1,-1": "y",
      "1,-1": "u",
      "-1,1": "b",
      "1,1": "n",
    };
    const key = dirTable[`${dx},${dy}`];
    if (key) {
      session.sendKey(key);
      return;
    }
  }
  session.sendPosClick(t.x, t.y, 1);
});

glCanvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (e.deltaY < 0) renderer.zoom = Math.min(4, renderer.zoom + 1);
    else renderer.zoom = Math.max(1, renderer.zoom - 1);
  },
  { passive: false }
);

// Boot asset load + 60 FPS loop
async function boot(): Promise<void> {
  await renderer.loadAssets();
  showStartModal();
  const loop = (now: number) => {
    renderer.render(session, now);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot().catch((err) => {
  showStartModal(`Failed to initialize WebGL2 client: ${String(err)}`);
});
