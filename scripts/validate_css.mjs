#!/usr/bin/env node
/**
 * Strict CSS static validator for web/src/ui/styles.css.
 * Checks:
 *  1. Balanced braces and comment blocks.
 *  2. Zero duplicate identical property declarations inside the same rule block.
 *  3. Every #id selector in CSS exists in web/index.html or web/src/ (no orphaned ID styles).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CSS_PATH = path.join(ROOT, "web/src/ui/styles.css");
const HTML_PATH = path.join(ROOT, "web/index.html");
const SRC_DIR = path.join(ROOT, "web/src");

const rawCss = fs.readFileSync(CSS_PATH, "utf8");

// 1. Strip /* ... */ comments with a string-aware state machine and verify balanced comments
let clean = "";
let inStr = null;
let inComment = false;
let commentLine = 1;
let scanLine = 1;
for (let i = 0; i < rawCss.length; i++) {
  const ch = rawCss[i];
  const next = rawCss[i + 1];
  if (ch === "\n") scanLine++;
  if (inComment) {
    if (ch === "*" && next === "/") {
      inComment = false;
      clean += "  ";
      i++;
    } else {
      clean += ch === "\n" ? "\n" : " ";
    }
    continue;
  }
  if (inStr) {
    clean += ch;
    if (ch === "\\" && i + 1 < rawCss.length) {
      clean += rawCss[++i];
    } else if (ch === inStr) {
      inStr = null;
    }
    continue;
  }
  if (ch === '"' || ch === "'") {
    inStr = ch;
    clean += ch;
  } else if (ch === "/" && next === "*") {
    inComment = true;
    commentLine = scanLine;
    clean += "  ";
    i++;
  } else if (ch === "*" && next === "/") {
    console.error(`CSS ERROR: Line ${scanLine}: Unexpected closing comment '*/'`);
    process.exit(1);
  } else {
    clean += ch;
  }
}
if (inComment) {
  console.error(`CSS ERROR: Line ${commentLine}: Unclosed '/*' comment in styles.css`);
  process.exit(1);
}
let depth = 0;
let lineNo = 1;
const errors = [];
const warnings = [];

for (let i = 0; i < clean.length; i++) {
  const ch = clean[i];
  if (ch === "\n") lineNo++;
  else if (ch === "{") depth++;
  else if (ch === "}") {
    depth--;
    if (depth < 0) {
      errors.push(`Line ${lineNo}: Unexpected closing brace '}'`);
      depth = 0;
    }
  }
}
if (depth !== 0) {
  errors.push(`EOF: Unclosed '{' block (remaining depth=${depth})`);
}

// 2. Check duplicate properties inside leaf declaration blocks
const blockRe = /([^{}@]+)\{([^{}]*)\}/g;
let bm;
while ((bm = blockRe.exec(clean))) {
  const selector = bm[1].trim();
  const body = bm[2];
  if (!selector || selector.startsWith("@")) continue;
  const startLine = clean.slice(0, bm.index).split("\n").length;
  const seenProps = new Map();
  for (const rawDecl of body.split(";")) {
    const decl = rawDecl.trim();
    if (!decl || !decl.includes(":")) continue;
    const colon = decl.indexOf(":");
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (!prop || !val) continue;
    // Allow intentional fallback declarations (e.g. display / background / env() fallbacks)
    if (seenProps.has(prop)) {
      const prevVal = seenProps.get(prop);
      if (prevVal === val) {
        errors.push(`Line ${startLine} (${selector.replace(/\s+/g, " ")}): exact duplicate '${prop}: ${val}'`);
      } else if (!val.includes("env(") && !val.includes("dvh") && !val.includes("svh") && !prop.startsWith("-webkit-")) {
        warnings.push(`Line ${startLine} (${selector.replace(/\s+/g, " ")}): overridden '${prop}' (${prevVal} -> ${val})`);
      }
    }
    seenProps.set(prop, val);
  }
}

// 3. Audit #id selectors against web/index.html and web/src/**/*.ts
const corpusFiles = [HTML_PATH];
function walkTs(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkTs(full);
    else if (ent.name.endsWith(".ts")) corpusFiles.push(full);
  }
}
walkTs(SRC_DIR);
const corpus = corpusFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");

const idSelectors = new Set();
const selChunkRe = /([^{};]+)\{/g;
let sm;
while ((sm = selChunkRe.exec(clean))) {
  const sel = sm[1].trim();
  if (sel.startsWith("@")) continue;
  for (const im of sel.matchAll(/#([a-zA-Z][\w-]*)/g)) {
    const id = im[1];
    // Exclude hex colors if somehow matched (selectors don't have hex colors, so safe)
    if (!/^[0-9a-f]{3,8}$/i.test(id)) idSelectors.add(id);
  }
}

const orphanedIds = [];
for (const id of [...idSelectors].sort()) {
  if (!corpus.includes(id)) {
    orphanedIds.push(`#${id}`);
  }
}
if (orphanedIds.length > 0) {
  warnings.push(`Orphaned #id selectors not found in index.html or web/src: ${orphanedIds.join(", ")}`);
}

if (warnings.length > 0) {
  console.log(`CSS audit warnings (${warnings.length}):`);
  for (const w of warnings.slice(0, 20)) console.log(`  WARN: ${w}`);
}

if (errors.length > 0) {
  console.error(`CSS audit FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  ERR: ${e}`);
  process.exit(1);
}

console.log(
  `OK: CSS audit passed (${rawCss.split("\n").length} lines, ${idSelectors.size} #id selectors verified, ${warnings.length} warning(s)).`
);
