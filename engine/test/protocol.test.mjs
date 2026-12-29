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

// 4. OP_HERO_TELEM + OP_MON_LIST + OP_FLOOR_ITEMS
const heroPayload = new Uint8Array(28);
const hdv = new DataView(heroPayload.buffer);
hdv.setUint8(0, 31); // ux
hdv.setUint8(1, 12); // uy
hdv.setUint8(2, 1); // uhs (Not Hungry)
hdv.setUint8(3, 0); // cap
hdv.setInt16(4, 16, true); // hp
hdv.setInt16(6, 18, true); // hpmax
hdv.setInt16(8, 4, true); // pw
hdv.setInt16(10, 4, true); // pwmax
hdv.setInt16(12, 6, true); // ac
hdv.setUint16(14, 1, true); // ulevel
hdv.setInt16(16, 890, true); // uhunger
hdv.setUint8(18, 26); // STAIRS
hdv.setUint8(19, 1); // LA_UP
hdv.setUint32(20, 42, true); // gold
hdv.setUint32(24, 15, true); // moves

const monName = new TextEncoder().encode("little dog");
const monNamePad = (monName.length + 3) & ~3;
const monPayload = new Uint8Array(4 + 16 + monNamePad);
const mdv = new DataView(monPayload.buffer);
mdv.setUint16(0, 1, true); // count
mdv.setUint32(4, 99, true); // m_id
mdv.setUint8(8, 32); // x
mdv.setUint8(9, 12); // y
mdv.setUint8(10, 2); // level
mdv.setUint8(11, 0x01); // WEB_MON_TAME
mdv.setInt16(12, 9, true); // hp
mdv.setInt16(14, 10, true); // hpmax
mdv.setUint16(16, monName.length, true);
monPayload.set(monName, 20);

const itemName = new TextEncoder().encode("a food ration");
const itemNamePad = (itemName.length + 3) & ~3;
const floorPayload = new Uint8Array(4 + 12 + itemNamePad);
const fdv = new DataView(floorPayload.buffer);
fdv.setUint16(0, 1, true);
fdv.setUint16(4, 950, true); // tileId
fdv.setUint8(6, 7); // oclass
fdv.setUint8(7, 0x03); // BKNOWN | BLESSED
fdv.setUint32(8, 2, true); // quan
fdv.setInt16(12, 0, true); // spe
fdv.setUint16(14, itemName.length, true);
floorPayload.set(itemName, 16);

const telemEvents = decodeCommandBatch(
  concatBytes(
    makeRecord(WEB_OP.HERO_TELEM, 0, heroPayload),
    makeRecord(WEB_OP.MON_LIST, 0, monPayload),
    makeRecord(WEB_OP.FLOOR_ITEMS, 0, floorPayload)
  )
);
assert.equal(telemEvents.length, 3);
assert.equal(telemEvents[0].uhunger, 890);
assert.equal(telemEvents[0].terrainTyp, 26);
assert.equal(telemEvents[0].terrainFlags, 1);
assert.equal(telemEvents[1].monsters[0].name, "little dog");
assert.equal(telemEvents[1].monsters[0].hp, 9);
assert.equal(telemEvents[2].items[0].name, "a food ration");
assert.equal(telemEvents[2].items[0].quan, 2);

// 5. Truncated record must throw cleanly
assert.throws(() => decodeCommandBatch(batch.subarray(0, 10)), /Truncated record/);

console.log("OK: protocol unit tests passed (7 assertions).");
