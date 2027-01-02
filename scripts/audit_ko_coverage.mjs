#!/usr/bin/env node
/**
 * Static C-corpus Korean translation coverage auditor for NetHack 5.0.1.
 *
 * Scans `upstream/nethack/src/*.c` for player-facing message calls
 * (pline, Norep, pline_The, There, You, Your, You_feel, You_hear, You_see,
 * You_cant, pline_dir, pline_xy, pline_mon) and prompt calls
 * (yn, ynq, y_n, yn_function, paranoid_query, getlin), simulates realistic
 * runtime arguments for printf format specifiers, and checks whether
 * `translateEngineMessageKo` / `translateEnginePromptKo` translate each line.
 *
 * Usage:
 *   node scripts/audit_ko_coverage.mjs
 *   node scripts/audit_ko_coverage.mjs --dump-dir /tmp/ko-corpus
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, "..");
const SRC_DIR = path.join(REPO, "upstream/nethack/src");

const dumpIdx = process.argv.indexOf("--dump-dir");
const DUMP_DIR = dumpIdx !== -1 ? process.argv[dumpIdx + 1] : null;

function findEsbuildBin() {
  const pnpmDir = path.join(REPO, "web/node_modules/.pnpm");
  for (const ent of fs.readdirSync(pnpmDir)) {
    if (!ent.startsWith("esbuild@")) continue;
    const candidate = path.join(pnpmDir, ent, "node_modules/esbuild/bin/esbuild");
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error("Could not locate esbuild binary under web/node_modules/.pnpm");
}

const esbuild = findEsbuildBin();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "audit-ko-cov-"));
const tmpEntry = path.join(tmpDir, "entry.ts");
const tmpBundle = path.join(tmpDir, "bundle.mjs");
let translateEngineMessageKo;
let translateEnginePromptKo;
try {
  fs.writeFileSync(
    tmpEntry,
    `export { translateEngineMessageKo, translateEnginePromptKo } from ${JSON.stringify(path.join(REPO, "web/src/i18n/locales/ko/engine.ts"))};\n`
  );
  execFileSync(esbuild, [tmpEntry, "--bundle", "--platform=node", "--format=esm", `--outfile=${tmpBundle}`], {
    cwd: REPO,
    stdio: "ignore",
  });
  ({ translateEngineMessageKo, translateEnginePromptKo } = await import(`${tmpBundle}?t=${Date.now()}`));
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// Topic buckets matching our 6 modular packs under web/src/i18n/locales/ko/messages/
const TOPIC_BUCKETS = {
  combat: new Set([
    "uhitm.c", "mhitu.c", "dothrow.c", "muse.c", "mthrowu.c", "mcastu.c",
    "mon.c", "monmove.c", "mondata.c", "dokick.c", "weapon.c", "thrown.c", "hpmon.c",
  ]),
  traps_dungeon: new Set([
    "trap.c", "hack.c", "dig.c", "lock.c", "fountain.c", "sit.c", "sounds.c",
    "teleport.c", "detect.c", "engrave.c", "door.c", "region.c", "display.c",
  ]),
  items_tools: new Set([
    "apply.c", "pickup.c", "do.c", "do_wear.c", "wield.c", "invent.c",
    "objnam.c", "steal.c", "mkobj.c", "o_init.c", "iactions.c",
  ]),
  magic_consumables: new Set([
    "read.c", "potion.c", "zap.c", "eat.c", "spell.c", "artifact.c",
    "polyself.c", "timeout.c", "attrib.c", "exper.c", "music.c",
  ]),
  shops_religion: new Set([
    "shk.c", "pray.c", "priest.c", "steed.c", "vault.c", "dog.c", "dogmove.c",
    "quest.c", "questpgr.c", "end.c", "pager.c", "topten.c", "ball.c", "minion.c",
  ]),
};

function bucketFor(file) {
  for (const [k, set] of Object.entries(TOPIC_BUCKETS)) {
    if (set.has(file)) return k;
  }
  return "prompts_misc";
}

const MSG_FN_PREFIX = {
  pline: "",
  Norep: "",
  pline_The: "The ",
  There: "There ",
  You: "You ",
  Your: "Your ",
  You_feel: "You feel ",
  You_hear: "You hear ",
  You_see: "You see ",
  You_cant: "You can't ",
  verbalize: '"',
};

// Skip non-gameplay debug/build/wizard-only files
const SKIP_FILES = new Set([
  "wizard.c", "debug.c", "mkmaze.c", "mklev.c", "sp_lev.c", "mkroom.c",
  "dgn_file.c", "dlb.c", "files.c", "save.c", "restore.c", "bones.c",
  "options.c", "nhlua.c", "windows.c", "glyphs.c", "symbols.c", "tile.c",
  "decl.c", "alloc.c", "hacklib.c", "rnd.c", "vision.c", "light.c", "track.c",
  "version.c", "botl.c", "cmd.c", "allmain.c", "getpos.c", "pager.c",
]);

const MSG_CALL_RE =
  /\b(pline|Norep|pline_The|There|You|Your|You_feel|You_hear|You_see|You_cant|verbalize)\s*\(\s*((?:"(?:\\.|[^"\\])*"\s*)+)/g;
const MSG_DIR_RE =
  /\b(?:pline_dir|pline_xy|pline_mon)\s*\([^,]+,\s*(?:[^,]+,\s*)?((?:"(?:\\.|[^"\\])*"\s*)+)/g;
const PROMPT_CALL_RE =
  /\b(yn|ynq|y_n|yn_function|paranoid_query|getlin)\s*\(\s*(?:[^,"()]+,\s*)?((?:"(?:\\.|[^"\\])*"\s*)+)/g;

function extractJoinedLiteral(rawLiteralBlock) {
  let out = "";
  for (const pm of rawLiteralBlock.matchAll(/"((?:\\.|[^"\\])*)"/g)) {
    out += pm[1];
  }
  return out
    .replace(/\\"/g, '"')
    .replace(/\\n/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function synthesizeSample(rawFmt, fn) {
  let s = (MSG_FN_PREFIX[fn] ?? "") + rawFmt + (fn === "verbalize" ? '"' : "");
  // Pick realistic placeholder arguments based on surrounding words
  s = s.replace(/%[+-]?\d*(?:\.\d+)?l?[dux]/g, "3");
  s = s.replace(/%c/g, "a");
  s = s.replace(/%%/g, "%");
  // Context-aware %s substitution
  let idx = 0;
  s = s.replace(/%s/g, (_m, offset) => {
    idx++;
    const before = s.slice(Math.max(0, offset - 28), offset).toLowerCase();
    const after = s.slice(offset + 2, offset + 28).toLowerCase();
    if (/\byour\s+$/.test(before) && /^(?:\.|!|,|\s+(?:is|are|feel|hurt|itch|burn|tingle|glow))/.test(after)) {
      return "hand";
    }
    if (/\b(?:to|toward|from) the\s+$/.test(before)) return "north";
    if (/\b(?:read|wield|wear|drop|throw|quaff|eat|drink|zap|dip|rub|put on|remove|take off|unlock|lock|open|close|break)\s+(?:the |a |an |your )?$/.test(before)) {
      return "long sword";
    }
    if (/\b(?:is|are)\s+$/.test(before) && /^[!.]/.test(after)) return "cursed";
    if (offset === 0 && /^\s+(?:hits|bites|misses|dies|flees|stares|glances|laughs|grins|shouts|says|picks|drops|eats|drinks|teleports|vanishes|is|are|was|looks|seems)/.test(after)) {
      return "The goblin";
    }
    return idx === 1 && offset === 0 ? "The goblin" : "dagger";
  });
  return s;
}

function isTranslated(sample, ko) {
  if (!ko || ko === sample) return false;
  if (!/[\uAC00-\uD7A3]/.test(ko)) return false;
  // Also reject partial translations that still leave >=2 English prose words untouched
  const cleaned = ko
    .replace(/\b(WASD|Space|Tab|Enter|ESC|Elbereth|NetHack|HP|AC|Pw|Au|Lv|Ctrl-[A-Z]|Alt-[A-Z]|goblin|dagger|long sword)\b/gi, "")
    .replace(/['"][^'"]{1,8}['"]/g, "");
  const engWords = cleaned.match(/\b[A-Za-z]{4,}\b/g) || [];
  return engWords.length <= 1;
}

const allFiles = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith(".c")).sort();
const perFile = [];
const missingByBucket = {
  combat: [],
  traps_dungeon: [],
  items_tools: [],
  magic_consumables: [],
  shops_religion: [],
  prompts_misc: [],
};
const missingPrompts = [];

let totalMsgs = 0;
let transMsgs = 0;
let coreTotal = 0;
let coreTrans = 0;
let totalPrompts = 0;
let transPrompts = 0;

for (const file of allFiles) {
  const src = fs.readFileSync(path.join(SRC_DIR, file), "utf8");
  const isCore = !SKIP_FILES.has(file);
  const bucket = bucketFor(file);
  const seenMsg = new Set();
  const seenPrompt = new Set();
  let fTotal = 0;
  let fTrans = 0;

  const inspectMsg = (fn, rawBlock) => {
    const fmt = extractJoinedLiteral(rawBlock);
    if (!fmt || fmt.length < 4) return;
    if (/^(?:%[sdcu]|\[|---|\s*$)/.test(fmt) && fmt.length < 8) return;
    if (/^[A-Z_0-9]+$/.test(fmt)) return;
    const key = `${fn}:${fmt}`;
    if (seenMsg.has(key)) return;
    seenMsg.add(key);

    const fullTemplate = (MSG_FN_PREFIX[fn] ?? "") + fmt + (fn === "verbalize" ? '"' : "");
    const sample = synthesizeSample(fmt, fn);
    const ko = translateEngineMessageKo(sample);
    const ok = isTranslated(sample, ko);

    fTotal++;
    totalMsgs++;
    if (isCore) coreTotal++;
    if (ok) {
      fTrans++;
      transMsgs++;
      if (isCore) coreTrans++;
    } else if (isCore) {
      missingByBucket[bucket].push({
        file,
        fn,
        template: fullTemplate,
        sample,
        hasPlaceholder: /%[+-]?\d*\.?\d*l?[sdcu]/.test(fmt),
      });
    }
  };

  for (const m of src.matchAll(MSG_CALL_RE)) inspectMsg(m[1], m[2]);
  for (const m of src.matchAll(MSG_DIR_RE)) inspectMsg("pline", m[1]);

  if (isCore) {
    for (const m of src.matchAll(PROMPT_CALL_RE)) {
      const fmt = extractJoinedLiteral(m[2]);
      if (!fmt || fmt.length < 4 || !/[A-Za-z]{3,}/.test(fmt)) continue;
      if (seenPrompt.has(fmt)) continue;
      seenPrompt.add(fmt);
      const sample = synthesizeSample(fmt, "pline");
      const ko = translateEnginePromptKo(sample);
      totalPrompts++;
      if (isTranslated(sample, ko)) {
        transPrompts++;
      } else {
        missingPrompts.push({
          file,
          fn: m[1],
          template: fmt,
          sample,
          hasPlaceholder: /%[+-]?\d*\.?\d*l?[sdcu]/.test(fmt),
        });
      }
    }
  }

  if (fTotal > 0 && isCore) {
    perFile.push({
      file,
      bucket,
      total: fTotal,
      trans: fTrans,
      missing: fTotal - fTrans,
      pct: Math.round((fTrans / fTotal) * 100),
    });
  }
}

perFile.sort((a, b) => b.missing - a.missing);

console.log(`=== NetHack 5.0.1 C-Corpus Korean Coverage Audit ===`);
console.log(`Core gameplay C files (${perFile.length} files): ${coreTrans}/${coreTotal} (${Math.round((coreTrans / Math.max(1, coreTotal)) * 100)}%) | missing=${coreTotal - coreTrans}`);
console.log(`Core prompts (${totalPrompts} total): ${transPrompts}/${totalPrompts} (${Math.round((transPrompts / Math.max(1, totalPrompts)) * 100)}%) | missing=${totalPrompts - transPrompts}`);
console.log(`All C files (${allFiles.length} files): ${transMsgs}/${totalMsgs} (${Math.round((transMsgs / Math.max(1, totalMsgs)) * 100)}%)`);
console.log(`\nMissing by topic bucket:`);
for (const [b, arr] of Object.entries(missingByBucket)) {
  const staticCnt = arr.filter((x) => !x.hasPlaceholder).length;
  console.log(`  ${b.padEnd(20)} total=${String(arr.length).padStart(4)} (static=${staticCnt}, templated=${arr.length - staticCnt})`);
}
console.log(`  ${"prompts".padEnd(20)} total=${String(missingPrompts.length).padStart(4)}`);
console.log(`\nTop 15 files by missing count:`);
for (const r of perFile.slice(0, 15)) {
  console.log(`  ${r.file.padEnd(16)} ${String(r.trans).padStart(4)}/${String(r.total).padEnd(4)} (${String(r.pct).padStart(3)}%)  missing=${r.missing}  [${r.bucket}]`);
}

if (DUMP_DIR) {
  fs.mkdirSync(DUMP_DIR, { recursive: true });
  for (const [b, arr] of Object.entries(missingByBucket)) {
    fs.writeFileSync(path.join(DUMP_DIR, `${b}.json`), JSON.stringify(arr, null, 2));
  }
  fs.writeFileSync(path.join(DUMP_DIR, `prompts.json`), JSON.stringify(missingPrompts, null, 2));
  console.log(`\nWrote missing template dumps to ${DUMP_DIR}`);
}

const minCoreArg = process.argv.find((a) => a.startsWith("--min-core="));
const minPromptsArg = process.argv.find((a) => a.startsWith("--min-prompts="));
const corePct = (coreTrans / Math.max(1, coreTotal)) * 100;
const promptPct = (transPrompts / Math.max(1, totalPrompts)) * 100;

let failedGate = false;
if (minCoreArg) {
  const minCore = Number(minCoreArg.split("=")[1]);
  if (corePct < minCore) {
    console.error(`FAIL: Core gameplay Korean coverage ${corePct.toFixed(2)}% is below --min-core=${minCore}%`);
    failedGate = true;
  }
}
if (minPromptsArg) {
  const minPrompts = Number(minPromptsArg.split("=")[1]);
  if (promptPct < minPrompts) {
    console.error(`FAIL: Core prompt Korean coverage ${promptPct.toFixed(2)}% is below --min-prompts=${minPrompts}%`);
    failedGate = true;
  }
}
if (failedGate) process.exit(1);
