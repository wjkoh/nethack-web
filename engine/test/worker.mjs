/**
 * Node worker_threads harness running the compiled NetHack 5.0.1 WASM binary
 * with zero-overhead SharedArrayBuffer + Atomics.wait input synchronization.
 */

import { parentPort, workerData } from "node:worker_threads";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  SAB_STATE_IDX,
  SAB_LEN_IDX,
  SAB_PAYLOAD_BYTE_OFFSET,
  SAB_STATE,
} from "../js/protocol.mjs";

const { wasmJsPath, sab, argv, persistedFiles } = workerData;
const sabI32 = new Int32Array(sab);
const sabU8 = new Uint8Array(sab);

let mod = null;

function exportSaveFiles(FS) {
  const out = {};
  try {
    const entries = FS.readdir("/save");
    for (const name of entries) {
      if (name === "." || name === "..") continue;
      const full = `/save/${name}`;
      const stat = FS.stat(full);
      if (FS.isFile(stat.mode)) {
        out[full] = Array.from(FS.readFile(full));
      }
    }
  } catch {
    // /save may not exist yet
  }
  return out;
}

globalThis.__nhWebBridge = {
  onFlush(ptr, len) {
    // Copy slice out of WASM linear memory and transfer to parent
    const copy = new Uint8Array(len);
    copy.set(mod.HEAPU8.subarray(ptr, ptr + len));
    parentPort.postMessage({ type: "flush", bytes: copy }, [copy.buffer]);
  },

  waitInput(reqType, arg0, arg1, str0, str1, replyPtr, replyCap) {
    Atomics.store(sabI32, SAB_STATE_IDX, SAB_STATE.WAITING);
    parentPort.postMessage({
      type: "input_req",
      reqType,
      arg0,
      arg1,
      str0,
      str1,
    });

    while (true) {
      const st = Atomics.load(sabI32, SAB_STATE_IDX);
      if (st === SAB_STATE.READY) break;
      if (st === SAB_STATE.ABORT) return -1;
      Atomics.wait(sabI32, SAB_STATE_IDX, SAB_STATE.WAITING, 100);
    }

    const nbytes = Atomics.load(sabI32, SAB_LEN_IDX);
    const clamped = Math.min(Math.max(nbytes, 0), replyCap);
    if (clamped > 0) {
      mod.HEAPU8.set(
        sabU8.subarray(SAB_PAYLOAD_BYTE_OFFSET, SAB_PAYLOAD_BYTE_OFFSET + clamped),
        replyPtr
      );
    }
    Atomics.store(sabI32, SAB_STATE_IDX, SAB_STATE.IDLE);
    return clamped;
  },
};

const factoryMod = await import(pathToFileURL(path.resolve(wasmJsPath)).href);
const createNetHack = factoryMod.default;

try {
  mod = await createNetHack({
    noInitialRun: true,
    print: (s) => parentPort.postMessage({ type: "stdout", text: s }),
    printErr: (s) => parentPort.postMessage({ type: "stderr", text: s }),
    locateFile: (file) => path.join(path.dirname(wasmJsPath), file),
  });

  // Ensure /save exists and restore any persisted save files from prior session
  try {
    mod.FS.mkdir("/save");
  } catch {
    // already exists
  }
  if (persistedFiles) {
    for (const [filepath, arr] of Object.entries(persistedFiles)) {
      mod.FS.writeFile(filepath, new Uint8Array(arr));
    }
  }

  // Invoke real NetHack 5.0.1 main(argc, argv)
  const rc = mod.callMain(argv || ["-u", "Valkyrie"]);
  const saved = exportSaveFiles(mod.FS);
  parentPort.postMessage({ type: "exit", code: rc, savedFiles: saved });
} catch (err) {
  const saved = mod && mod.FS ? exportSaveFiles(mod.FS) : {};
  if (err && err.name === "ExitStatus") {
    parentPort.postMessage({ type: "exit", code: err.status, savedFiles: saved });
  } else {
    parentPort.postMessage({
      type: "error",
      message: err ? String(err.stack || err) : "unknown error",
      savedFiles: saved,
    });
  }
}
