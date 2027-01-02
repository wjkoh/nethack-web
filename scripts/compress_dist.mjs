#!/usr/bin/env node
/**
 * Brotli-11 pre-compression pipeline for web/dist production bundles.
 * Verifies exact byte-for-byte SHA-256 round-trip decompression on every artifact.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "../web/dist");

const TARGET_EXTS = new Set([".wasm", ".js", ".css", ".html", ".json", ".svg"]);

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (TARGET_EXTS.has(path.extname(ent.name)) && !ent.name.endsWith(".map")) {
      out.push(full);
    }
  }
  return out;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error(`Missing ${DIST_DIR}. Run 'task web:build' first.`);
  process.exit(1);
}

// Move hidden production sourcemaps out of web/dist so .map files are never published publicly
const SOURCEMAP_ARCHIVE_DIR = path.resolve(__dirname, "../web/.sourcemaps");
let movedMaps = 0;
function stripSourceMaps(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) stripSourceMaps(full);
    else if (ent.name.endsWith(".map")) {
      fs.mkdirSync(SOURCEMAP_ARCHIVE_DIR, { recursive: true });
      fs.renameSync(full, path.join(SOURCEMAP_ARCHIVE_DIR, ent.name));
      movedMaps++;
    }
  }
}
stripSourceMaps(DIST_DIR);
if (movedMaps > 0) {
  console.log(`Moved ${movedMaps} hidden sourcemap(s) out of web/dist into web/.sourcemaps`);
}

const files = walk(DIST_DIR).sort();
let totalRaw = 0;
let totalBr = 0;

for (const file of files) {
  const raw = fs.readFileSync(file);
  const br = zlib.brotliCompressSync(raw, {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: zlib.constants.BROTLI_MAX_QUALITY,
      [zlib.constants.BROTLI_PARAM_MODE]:
        path.extname(file) === ".wasm"
          ? zlib.constants.BROTLI_MODE_GENERIC
          : zlib.constants.BROTLI_MODE_TEXT,
    },
  });

  // Verify exact round-trip integrity before writing .br sidecar
  const restored = zlib.brotliDecompressSync(br);
  if (sha256(restored) !== sha256(raw)) {
    throw new Error(`Brotli round-trip SHA-256 mismatch on ${file}`);
  }

  fs.writeFileSync(`${file}.br`, br);
  totalRaw += raw.length;
  totalBr += br.length;

  const rel = path.relative(DIST_DIR, file);
  const pct = ((1 - br.length / Math.max(1, raw.length)) * 100).toFixed(1);
  console.log(
    `  ${rel.padEnd(42)} ${(raw.length / 1024).toFixed(1).padStart(8)} KB -> ${(br.length / 1024).toFixed(1).padStart(7)} KB (-${pct}%)`
  );
}

const totalPct = ((1 - totalBr / Math.max(1, totalRaw)) * 100).toFixed(1);
console.log(
  `OK: Brotli-11 compressed & SHA-256 verified ${files.length} files: ` +
    `${(totalRaw / 1024).toFixed(1)} KB -> ${(totalBr / 1024).toFixed(1)} KB (-${totalPct}%)`
);
