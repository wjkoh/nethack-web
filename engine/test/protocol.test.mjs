/**
 * Unit tests for the winweb binary ring-buffer protocol decoder.
 */

import assert from "node:assert/strict";
import { WEB_OP, MG_FLAGS, decodeCommandBatch } from "../js/protocol.mjs";

function makeRecord(opcode, flags, payloadBytes) {
  const padded = (payloadBytes.length + 3) & ~3;
  const buf = new Uint8Array(4 + padded);
  const dv = new DataView(buf.buffer);
  dv.setUint8(0, opcode);
  dv.setUint8(1, flags);
  dv.setUint16(2, payloadBytes.length, true);
  buf.set(payloadBytes, 4);
  return buf;
}

function concatBytes(...chunks) {
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

// 1. Packed 16-byte OP_PRINT_GLYPH
const glyphPayload = new Uint8Array(16);
const gdv = new DataView(glyphPayload.buffer);
gdv.setUint8(0, 31); // x
gdv.setUint8(1, 12); // y
gdv.setUint8(2, 15); // color
gdv.setUint8(3, 2); // winid
gdv.setUint16(4, 699, true); // fgTile
gdv.setUint16(6, 1291, true); // bgTile
gdv.setUint16(8, 64, true); // '@'
gdv.setUint16(10, 0, true); // pad
gdv.setUint32(12, MG_FLAGS.HERO | MG_FLAGS.FEMALE, true);

// 2. Unaligned UTF-8 OP_PUTSTR (tests 4-byte padding boundary)
const msg = new TextEncoder().encode("The kobold misses!");
const putPayload = new Uint8Array(4 + msg.length);
const pdv = new DataView(putPayload.buffer);
pdv.setUint16(0, 1, true);
pdv.setUint16(2, msg.length, true);
putPayload.set(msg, 4);

// 3. OP_STATUS_COND bitmask
const condPayload = new Uint8Array(4);
new DataView(condPayload.buffer).setUint32(0, 0x0000040a, true);

const batch = concatBytes(
  makeRecord(WEB_OP.PRINT_GLYPH, 0, glyphPayload),
  makeRecord(WEB_OP.PUTSTR, 1, putPayload),
  makeRecord(WEB_OP.STATUS_COND, 0, condPayload)
);

const events = decodeCommandBatch(batch);
assert.equal(events.length, 3);
assert.deepEqual(events[0], {
  op: WEB_OP.PRINT_GLYPH,
  x: 31,
  y: 12,
  color: 15,
  winid: 2,
  fgTile: 699,
  bgTile: 1291,
  ttyChar: 64,
  mgFlags: MG_FLAGS.HERO | MG_FLAGS.FEMALE,
});
assert.deepEqual(events[1], {
  op: WEB_OP.PUTSTR,
  winid: 1,
  attr: 1,
  text: "The kobold misses!",
});
assert.deepEqual(events[2], {
  op: WEB_OP.STATUS_COND,
  mask: 0x0000040a,
});

// 4. Truncated record must throw cleanly
assert.throws(() => decodeCommandBatch(batch.subarray(0, 10)), /Truncated record/);

console.log("OK: protocol unit tests passed (4 assertions).");
