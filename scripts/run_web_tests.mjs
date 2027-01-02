#!/usr/bin/env node
/**
 * Bundle all web/test/*.test.ts suites in parallel with esbuild and run them
 * via Node's built-in `node:test` runner for isolated per-suite reporting.
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TEST_DIR = path.join(ROOT, "web/test");

function findEsbuildBin() {
  const pnpmDir = path.join(ROOT, "web/node_modules/.pnpm");
  for (const ent of fs.readdirSync(pnpmDir)) {
    if (!ent.startsWith("esbuild@")) continue;
    const candidate = path.join(pnpmDir, ent, "node_modules/esbuild/bin/esbuild");
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error("Could not locate esbuild binary under web/node_modules/.pnpm");
}

const esbuildBin = findEsbuildBin();
const testFiles = fs
  .readdirSync(TEST_DIR)
  .filter((f) => f.endsWith(".test.ts"))
  .sort()
  .map((f) => path.join(TEST_DIR, f));

if (testFiles.length === 0) {
  console.error("No web/test/*.test.ts files found.");
  process.exit(1);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nethack-web-tests-"));
let exitCode = 1;
try {
  const outFiles = [];
  for (const tf of testFiles) {
    const outPath = path.join(tmpDir, path.basename(tf, ".ts") + ".mjs");
    execFileSync(
      esbuildBin,
      [tf, "--bundle", "--platform=node", "--format=esm", `--outfile=${outPath}`],
      { cwd: ROOT, stdio: "inherit" }
    );
    outFiles.push(outPath);
  }

  const res = spawnSync(process.execPath, ["--test", ...outFiles], {
    cwd: ROOT,
    stdio: "inherit",
  });
  exitCode = res.status ?? 1;
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
process.exit(exitCode);
