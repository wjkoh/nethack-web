/**
 * Binary ring-buffer protocol decoder shared by Node tests and the WebGL2 browser client.
 * Mirrors engine/win/web/winweb.h exactly.
 */

export const WEB_OP = {
  INIT: 0x01,
  CREATE_WIN: 0x02,
  CLEAR_WIN: 0x03,
  DISPLAY_WIN: 0x04,
  DESTROY_WIN: 0x05,
  CURS: 0x06,
  PRINT_GLYPH: 0x07,
  PUTSTR: 0x08,
  STATUS_FIELD: 0x09,
  STATUS_COND: 0x0a,
  STATUS_FLUSH: 0x0b,
  MENU_START: 0x0c,
  MENU_ITEM: 0x0d,
  MENU_END: 0x0e,
  BELL: 0x0f,
  DELAY: 0x10,
  EXIT: 0x11,
  CLIPAROUND: 0x12,
  SYNC_FS: 0x13,
  HERO_TELEM: 0x14,
  MON_LIST: 0x15,
  FLOOR_ITEMS: 0x16,
};

export const WEB_MON = {
  TAME: 0x01,
  PEACEFUL: 0x02,
  SLEEPING: 0x04,
  CONFUSED: 0x08,
  STUNNED: 0x10,
  FLEEING: 0x20,
  BLIND: 0x40,
};

export const WEB_OBJ = {
  BKNOWN: 0x01,
  BLESSED: 0x02,
  CURSED: 0x04,
  KNOWN: 0x08,
};

export const TERRAIN_TYP = {
  STAIRS: 26,
  LADDER: 27,
  FOUNTAIN: 28,
  THRONE: 29,
  SINK: 30,
  GRAVE: 31,
  ALTAR: 32,
};

export const LADDER_FLAG = {
  UP: 1,
  DOWN: 2,
};

export const WEB_REQ = {
  GETCH: 1,
  POSKEY: 2,
  YN: 3,
  GETLIN: 4,
  SELECT_MENU: 5,
  WAIT_DISPLAY: 6,
};

export const MG_FLAGS = {
  HERO: 0x00001,
  CORPSE: 0x00002,
  INVIS: 0x00004,
  DETECT: 0x00008,
  PET: 0x00010,
  RIDDEN: 0x00020,
  STATUE: 0x00040,
  OBJPILE: 0x00080,
  NOTHING: 0x00400,
  UNEXPL: 0x00800,
  MALE: 0x01000,
  FEMALE: 0x02000,
};

export const BL_FIELD = {
  TITLE: 0,
  STR: 1,
  DX: 2,
  CO: 3,
  IN: 4,
  WI: 5,
  CH: 6,
  ALIGN: 7,
  SCORE: 8,
  CAP: 9,
  GOLD: 10,
  ENE: 11,
  ENEMAX: 12,
  XP: 13,
  AC: 14,
  HD: 15,
  TIME: 16,
  HUNGER: 17,
  HP: 18,
  HPMAX: 19,
  LEVELDESC: 20,
  EXP: 21,
  CONDITION: 22,
};

export const WEB_TILE_NONE = 0xffff;

/**
 * SharedArrayBuffer control layout (Int32Array view):
 *   [0] state: 0 = idle, 1 = waiting_for_reply, 2 = reply_ready, 3 = abort
 *   [1] replyByteLen
 *   [16..end] reply byte payload (offset 64 bytes)
 */
export const SAB_STATE_IDX = 0;
export const SAB_LEN_IDX = 1;
export const SAB_PAYLOAD_BYTE_OFFSET = 64;

export const SAB_STATE = {
  IDLE: 0,
  WAITING: 1,
  READY: 2,
  ABORT: 3,
};

const utf8Decoder = new TextDecoder("utf-8");

export function decodeCommandBatch(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const events = [];
  let off = 0;

  while (off + 4 <= bytes.byteLength) {
    const opcode = view.getUint8(off);
    const flags = view.getUint8(off + 1);
    const payloadLen = view.getUint16(off + 2, true);
    const bodyOff = off + 4;
    if (bodyOff + payloadLen > bytes.byteLength) {
      throw new Error(`Truncated record opcode=0x${opcode.toString(16)} len=${payloadLen}`);
    }

    switch (opcode) {
      case WEB_OP.INIT:
        events.push({ op: opcode });
        break;
      case WEB_OP.CREATE_WIN:
        events.push({
          op: opcode,
          winid: view.getUint16(bodyOff, true),
          type: view.getUint16(bodyOff + 2, true),
        });
        break;
      case WEB_OP.CLEAR_WIN:
      case WEB_OP.DESTROY_WIN:
        events.push({ op: opcode, winid: view.getUint16(bodyOff, true) });
        break;
      case WEB_OP.DISPLAY_WIN:
        events.push({
          op: opcode,
          winid: view.getUint16(bodyOff, true),
          blocking: flags !== 0,
        });
        break;
      case WEB_OP.CURS:
        events.push({
          op: opcode,
          winid: view.getUint16(bodyOff, true),
          x: view.getUint8(bodyOff + 2),
          y: view.getUint8(bodyOff + 3),
        });
        break;
      case WEB_OP.PRINT_GLYPH:
        events.push({
          op: opcode,
          x: view.getUint8(bodyOff + 0),
          y: view.getUint8(bodyOff + 1),
          color: view.getUint8(bodyOff + 2),
          winid: view.getUint8(bodyOff + 3),
          fgTile: view.getUint16(bodyOff + 4, true),
          bgTile: view.getUint16(bodyOff + 6, true),
          ttyChar: view.getUint16(bodyOff + 8, true),
          mgFlags: view.getUint32(bodyOff + 12, true),
        });
        break;
      case WEB_OP.PUTSTR: {
        const winid = view.getUint16(bodyOff, true);
        const len = view.getUint16(bodyOff + 2, true);
        const text = utf8Decoder.decode(bytes.subarray(bodyOff + 4, bodyOff + 4 + len));
        events.push({ op: opcode, winid, attr: flags, text });
        break;
      }
      case WEB_OP.STATUS_FIELD: {
        const fldIdx = view.getUint16(bodyOff, true);
        const chg = view.getInt16(bodyOff + 2, true);
        const pct = view.getInt16(bodyOff + 4, true);
        const len = view.getUint16(bodyOff + 6, true);
        const value = utf8Decoder.decode(bytes.subarray(bodyOff + 8, bodyOff + 8 + len));
        events.push({ op: opcode, fldIdx, chg, pct, color: flags, value });
        break;
      }
      case WEB_OP.STATUS_COND:
        events.push({ op: opcode, mask: view.getUint32(bodyOff, true) });
        break;
      case WEB_OP.STATUS_FLUSH:
        events.push({ op: opcode, reset: flags !== 0 });
        break;
      case WEB_OP.MENU_START:
        events.push({
          op: opcode,
          winid: view.getUint16(bodyOff, true),
          behavior: view.getUint32(bodyOff + 4, true),
        });
        break;
      case WEB_OP.MENU_ITEM: {
        const winid = view.getUint16(bodyOff, true);
        const tileId = view.getUint16(bodyOff + 2, true);
        const id = view.getUint32(bodyOff + 4, true);
        const accel = view.getUint8(bodyOff + 8);
        const groupAcc = view.getUint8(bodyOff + 9);
        const attr = view.getUint8(bodyOff + 10);
        const color = view.getUint8(bodyOff + 11);
        const itemFlags = view.getUint16(bodyOff + 12, true);
        const len = view.getUint16(bodyOff + 14, true);
        const text = utf8Decoder.decode(bytes.subarray(bodyOff + 16, bodyOff + 16 + len));
        events.push({
          op: opcode,
          winid,
          tileId,
          id,
          accel,
          groupAcc,
          attr,
          color,
          itemFlags,
          text,
        });
        break;
      }
      case WEB_OP.MENU_END: {
        const winid = view.getUint16(bodyOff, true);
        const len = view.getUint16(bodyOff + 2, true);
        const prompt = utf8Decoder.decode(bytes.subarray(bodyOff + 4, bodyOff + 4 + len));
        events.push({ op: opcode, winid, prompt });
        break;
      }
      case WEB_OP.BELL:
        events.push({ op: opcode });
        break;
      case WEB_OP.DELAY:
        events.push({ op: opcode, ms: view.getUint16(bodyOff, true) });
        break;
      case WEB_OP.EXIT: {
        const text = utf8Decoder.decode(bytes.subarray(bodyOff, bodyOff + payloadLen));
        events.push({ op: opcode, text });
        break;
      }
      case WEB_OP.CLIPAROUND:
        events.push({
          op: opcode,
          x: view.getUint16(bodyOff, true),
          y: view.getUint16(bodyOff + 2, true),
        });
        break;
      case WEB_OP.SYNC_FS:
        events.push({ op: opcode, reason: flags });
        break;
      case WEB_OP.HERO_TELEM:
        events.push({
          op: opcode,
          ux: view.getUint8(bodyOff + 0),
          uy: view.getUint8(bodyOff + 1),
          uhs: view.getUint8(bodyOff + 2),
          cap: view.getUint8(bodyOff + 3),
          hp: view.getInt16(bodyOff + 4, true),
          hpmax: view.getInt16(bodyOff + 6, true),
          pw: view.getInt16(bodyOff + 8, true),
          pwmax: view.getInt16(bodyOff + 10, true),
          ac: view.getInt16(bodyOff + 12, true),
          ulevel: view.getUint16(bodyOff + 14, true),
          uhunger: view.getInt16(bodyOff + 16, true),
          terrainTyp: view.getUint8(bodyOff + 18),
          terrainFlags: view.getUint8(bodyOff + 19),
          gold: view.getUint32(bodyOff + 20, true),
          moves: view.getUint32(bodyOff + 24, true),
        });
        break;
      case WEB_OP.MON_LIST: {
        const count = view.getUint16(bodyOff, true);
        const monsters = [];
        let moff = bodyOff + 4;
        for (let i = 0; i < count && moff + 16 <= bodyOff + payloadLen; i++) {
          const m_id = view.getUint32(moff + 0, true);
          const x = view.getUint8(moff + 4);
          const y = view.getUint8(moff + 5);
          const level = view.getUint8(moff + 6);
          const mflags = view.getUint8(moff + 7);
          const hp = view.getInt16(moff + 8, true);
          const hpmax = view.getInt16(moff + 10, true);
          const nameLen = view.getUint16(moff + 12, true);
          const name = utf8Decoder.decode(bytes.subarray(moff + 16, moff + 16 + nameLen));
          monsters.push({ m_id, x, y, level, flags: mflags, hp, hpmax, name });
          moff += 16 + ((nameLen + 3) & ~3);
        }
        events.push({ op: opcode, monsters });
        break;
      }
      case WEB_OP.FLOOR_ITEMS: {
        const count = view.getUint16(bodyOff, true);
        const items = [];
        let ioff = bodyOff + 4;
        for (let i = 0; i < count && ioff + 12 <= bodyOff + payloadLen; i++) {
          const tileId = view.getUint16(ioff + 0, true);
          const oclass = view.getUint8(ioff + 2);
          const oflags = view.getUint8(ioff + 3);
          const quan = view.getUint32(ioff + 4, true);
          const spe = view.getInt16(ioff + 8, true);
          const nameLen = view.getUint16(ioff + 10, true);
          const name = utf8Decoder.decode(bytes.subarray(ioff + 12, ioff + 12 + nameLen));
          items.push({ tileId, oclass, flags: oflags, quan, spe, name });
          ioff += 12 + ((nameLen + 3) & ~3);
        }
        events.push({ op: opcode, items });
        break;
      }
      default:
        throw new Error(`Unknown opcode 0x${opcode.toString(16)}`);
    }

    off = bodyOff + ((payloadLen + 3) & ~3);
  }

  return events;
}
