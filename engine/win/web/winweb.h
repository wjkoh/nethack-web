/*
 * winweb.h - Binary ring-buffer protocol between NetHack 5.0.1 WASM and JS.
 *
 * All multi-byte integers are little-endian (native WASM32).
 * Each record in the ring buffer begins with a 4-byte header:
 *   uint8_t  opcode;
 *   uint8_t  flags;
 *   uint16_t payload_len;   (exact byte count following this 4-byte header)
 * Records are padded to 4-byte alignment in the ring buffer.
 */

#ifndef WINWEB_H
#define WINWEB_H

#include <stdint.h>

/* Output command opcodes (WASM -> Main Thread) */
#define WEB_OP_INIT          0x01u
#define WEB_OP_CREATE_WIN    0x02u
#define WEB_OP_CLEAR_WIN     0x03u
#define WEB_OP_DISPLAY_WIN   0x04u
#define WEB_OP_DESTROY_WIN   0x05u
#define WEB_OP_CURS          0x06u
#define WEB_OP_PRINT_GLYPH   0x07u
#define WEB_OP_PUTSTR        0x08u
#define WEB_OP_STATUS_FIELD  0x09u
#define WEB_OP_STATUS_COND   0x0Au
#define WEB_OP_STATUS_FLUSH  0x0Bu
#define WEB_OP_MENU_START    0x0Cu
#define WEB_OP_MENU_ITEM     0x0Du
#define WEB_OP_MENU_END      0x0Eu
#define WEB_OP_BELL          0x0Fu
#define WEB_OP_DELAY         0x10u
#define WEB_OP_EXIT          0x11u
#define WEB_OP_CLIPAROUND    0x12u
#define WEB_OP_SYNC_FS       0x13u
#define WEB_OP_HERO_TELEM    0x14u
#define WEB_OP_MON_LIST      0x15u
#define WEB_OP_FLOOR_ITEMS   0x16u

/* Monster telemetry status bitmask */
#define WEB_MON_TAME         0x01u
#define WEB_MON_PEACEFUL     0x02u
#define WEB_MON_SLEEPING     0x04u
#define WEB_MON_CONFUSED     0x08u
#define WEB_MON_STUNNED      0x10u
#define WEB_MON_FLEEING      0x20u
#define WEB_MON_BLIND        0x40u

/* Floor item telemetry flags */
#define WEB_OBJ_BKNOWN       0x01u
#define WEB_OBJ_BLESSED      0x02u
#define WEB_OBJ_CURSED       0x04u
#define WEB_OBJ_KNOWN        0x08u

/* Blocking input request types (WASM Worker -> Main Thread via SAB) */
#define WEB_REQ_GETCH        1
#define WEB_REQ_POSKEY       2
#define WEB_REQ_YN           3
#define WEB_REQ_GETLIN       4
#define WEB_REQ_SELECT_MENU  5
#define WEB_REQ_WAIT_DISPLAY 6

/*
 * Exact 16-byte, 4-byte-aligned payload for WEB_OP_PRINT_GLYPH.
 */
typedef struct {
    uint8_t  x;
    uint8_t  y;
    uint8_t  color;
    uint8_t  winid;
    uint16_t fg_tile;
    uint16_t bg_tile;
    uint16_t tty_char;
    uint16_t pad;
    uint32_t mg_flags;
} WebGlyphPayload;

#define WEB_TILE_NONE 0xFFFFu

#endif /* WINWEB_H */
