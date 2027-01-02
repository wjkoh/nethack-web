/// <reference lib="webworker" />
import {
  SAB_STATE_IDX,
  SAB_LEN_IDX,
  SAB_PAYLOAD_BYTE_OFFSET,
  SAB_STATE,
} from "./protocol";

interface BootMsg {
  type: "boot";
  sab: SharedArrayBuffer;
  argv: string[];
  importedFiles?: Record<string, Uint8Array>;
}

interface EmscriptenModule {
  HEAPU8: Uint8Array;
  FS: {
    mkdir: (path: string) => void;
    mount: (fs: unknown, opts: Record<string, unknown>, mountpoint: string) => void;
    syncfs: (populate: boolean, cb: (err?: unknown) => void) => void;
    readdir: (path: string) => string[];
    stat: (path: string) => { mode: number; mtime?: Date | number };
    isFile: (mode: number) => boolean;
    readFile: (path: string) => Uint8Array;
    writeFile: (path: string, data: Uint8Array) => void;
    unlink: (path: string) => void;
  };
  IDBFS: unknown;
  callMain: (args: string[]) => number;
}

declare const self: DedicatedWorkerGlobalScope;

function syncFs(mod: EmscriptenModule, populate: boolean): Promise<void> {
  return new Promise((resolve) => {
    mod.FS.syncfs(populate, () => resolve());
  });
}

function extractHeroFromArgv(argv: string[]): string | null {
  for (let i = 0; i < argv.length - 1; i++) {
    if (argv[i] === "-u" && argv[i + 1]) return argv[i + 1];
  }
  return null;
}

function normalizeHeroSaveName(heroName: string): string {
  // Match NetHack's regularize() in sys/unix/unixunix.c (PL_NSIZ - 1 = 31 chars)
  return heroName.slice(0, 31).replace(/[. /]/g, "_").toLowerCase();
}

function isSafeSaveImportPath(filepath: string): boolean {
  if (!/^\/save\/[^/\\]+$/.test(filepath)) return false;
  const base = filepath.slice("/save/".length);
  return base !== "." && base !== "..";
}

function collectSaveFiles(
  mod: EmscriptenModule,
  heroName: string | null,
  preRunSnapshot: Map<string, string>
): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  const heroNorm = heroName ? normalizeHeroSaveName(heroName) : null;

  try {
    for (const name of mod.FS.readdir("/save")) {
      if (name === "." || name === "..") continue;
      const full = `/save/${name}`;
      const st = mod.FS.stat(full);
      if (!mod.FS.isFile(st.mode)) continue;
      const data = mod.FS.readFile(full).slice();
      const mtime = st.mtime instanceof Date ? st.mtime.getTime() : Number(st.mtime || 0);
      const sig = `${data.byteLength}:${mtime}`;
      const prevSig = preRunSnapshot.get(full);
      // Skip untouched pre-existing save files from previous sessions
      if (prevSig !== undefined && prevSig === sig) continue;
      // Match regularized hero name (ignoring leading uid digits / compression suffix),
      // or include brand-new files created during this run if heroName is absent.
      if (heroNorm) {
        const lower = name.toLowerCase();
        const stripped = lower.replace(/^\d+/, "").replace(/\.(gz|z|bz2|xz)$/i, "");
        if (stripped !== heroNorm && !lower.includes(heroNorm)) continue;
      }
      out[full] = data;
    }
  } catch {
    // /save not populated
  }
  return out;
}

self.onmessage = async (ev: MessageEvent<BootMsg>) => {
  if (ev.data.type !== "boot") return;
  const { sab, argv, importedFiles } = ev.data;
  const sabI32 = new Int32Array(sab);
  const sabU8 = new Uint8Array(sab);

  let mod: EmscriptenModule | null = null;

  (globalThis as Record<string, unknown>).__nhWebBridge = {
    onFlush(ptr: number, len: number) {
      if (!mod) return;
      const copy = new Uint8Array(len);
      copy.set(mod.HEAPU8.subarray(ptr, ptr + len));
      self.postMessage({ type: "flush", bytes: copy }, [copy.buffer]);
    },

    waitInput(
      reqType: number,
      arg0: number,
      arg1: number,
      str0: string,
      str1: string,
      replyPtr: number,
      replyCap: number
    ): number {
      const prevState = Atomics.compareExchange(sabI32, SAB_STATE_IDX, SAB_STATE.IDLE, SAB_STATE.WAITING);
      if (prevState === SAB_STATE.ABORT) return -1;
      if (prevState !== SAB_STATE.IDLE && prevState !== SAB_STATE.WAITING) {
        Atomics.store(sabI32, SAB_STATE_IDX, SAB_STATE.WAITING);
      }
      self.postMessage({ type: "input_req", reqType, arg0, arg1, str0, str1 });

      while (true) {
        const st = Atomics.load(sabI32, SAB_STATE_IDX);
        if (st === SAB_STATE.READY) break;
        if (st === SAB_STATE.ABORT) return -1;
        Atomics.wait(sabI32, SAB_STATE_IDX, SAB_STATE.WAITING, 100);
      }

      const nbytes = Atomics.load(sabI32, SAB_LEN_IDX);
      const maxSabPayload = Math.max(0, sabU8.byteLength - SAB_PAYLOAD_BYTE_OFFSET);
      const clamped = Math.min(Math.max(nbytes, 0), replyCap, maxSabPayload);
      if (clamped > 0 && mod) {
        mod.HEAPU8.set(
          sabU8.subarray(SAB_PAYLOAD_BYTE_OFFSET, SAB_PAYLOAD_BYTE_OFFSET + clamped),
          replyPtr
        );
      }
      Atomics.store(sabI32, SAB_STATE_IDX, SAB_STATE.IDLE);
      return clamped;
    },
  };

  const heroName = extractHeroFromArgv(argv);
  const preRunSnapshot = new Map<string, string>();
  try {
    // Dynamic runtime import from /wasm/nethack.js in public/
    const factoryUrl = new URL("/wasm/nethack.js", self.location.origin).href;
    const imported = await import(/* @vite-ignore */ factoryUrl);
    const createNetHack = imported.default as (cfg: Record<string, unknown>) => Promise<EmscriptenModule>;

    mod = await createNetHack({
      noInitialRun: true,
      locateFile: (file: string) => `/wasm/${file}`,
      print: (s: string) => self.postMessage({ type: "stdout", text: s }),
      printErr: (s: string) => self.postMessage({ type: "stderr", text: s }),
    });

    try {
      mod.FS.mkdir("/save");
    } catch {
      // already exists
    }
    try {
      mod.FS.mount(mod.IDBFS, {}, "/save");
      await syncFs(mod, true);
    } catch {
      // fallback to MEMFS if IndexedDB unavailable
    }

    if (importedFiles) {
      for (const [filepath, data] of Object.entries(importedFiles)) {
        if (!isSafeSaveImportPath(filepath)) continue;
        mod.FS.writeFile(filepath, data);
      }
      await syncFs(mod, false);
    }

    try {
      for (const name of mod.FS.readdir("/save")) {
        if (name === "." || name === "..") continue;
        const full = `/save/${name}`;
        const st = mod.FS.stat(full);
        if (mod.FS.isFile(st.mode)) {
          const data = mod.FS.readFile(full);
          const mtime = st.mtime instanceof Date ? st.mtime.getTime() : Number(st.mtime || 0);
          preRunSnapshot.set(full, `${data.byteLength}:${mtime}`);
        }
      }
    } catch {
      // /save empty
    }

    const rc = mod.callMain(argv);
    await syncFs(mod, false);
    const savedFiles = collectSaveFiles(mod, heroName, preRunSnapshot);
    self.postMessage({ type: "exit", code: rc, savedFiles });
  } catch (err: unknown) {
    if (mod) {
      await syncFs(mod, false).catch(() => {});
    }
    const savedFiles = mod ? collectSaveFiles(mod, heroName, preRunSnapshot) : {};
    const e = err as { name?: string; status?: number; message?: string; stack?: string };
    if (e && e.name === "ExitStatus") {
      self.postMessage({ type: "exit", code: e.status ?? 0, savedFiles });
    } else {
      self.postMessage({
        type: "error",
        message: String(e?.stack || e?.message || err),
        savedFiles,
      });
    }
  }
};
