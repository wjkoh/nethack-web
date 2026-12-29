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
    stat: (path: string) => { mode: number };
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

function collectSaveFiles(mod: EmscriptenModule): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  try {
    for (const name of mod.FS.readdir("/save")) {
      if (name === "." || name === "..") continue;
      const full = `/save/${name}`;
      if (mod.FS.isFile(mod.FS.stat(full).mode)) {
        out[full] = mod.FS.readFile(full).slice();
      }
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
      Atomics.store(sabI32, SAB_STATE_IDX, SAB_STATE.WAITING);
      self.postMessage({ type: "input_req", reqType, arg0, arg1, str0, str1 });

      while (true) {
        const st = Atomics.load(sabI32, SAB_STATE_IDX);
        if (st === SAB_STATE.READY) break;
        if (st === SAB_STATE.ABORT) return -1;
        Atomics.wait(sabI32, SAB_STATE_IDX, SAB_STATE.WAITING, 100);
      }

      const nbytes = Atomics.load(sabI32, SAB_LEN_IDX);
      const clamped = Math.min(Math.max(nbytes, 0), replyCap);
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
        mod.FS.writeFile(filepath, data);
      }
      await syncFs(mod, false);
    }

    const rc = mod.callMain(argv);
    await syncFs(mod, false);
    const savedFiles = collectSaveFiles(mod);
    self.postMessage({ type: "exit", code: rc, savedFiles });
  } catch (err: unknown) {
    const savedFiles = mod ? collectSaveFiles(mod) : {};
    if (mod) {
      await syncFs(mod, false).catch(() => {});
    }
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
