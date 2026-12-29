/*
 * winweb.c - High-throughput binary ring-buffer window port for NetHack 5.0.1 WASM.
 *
 * Linked under -DSHIM_GRAPHICS in place of upstream win/shim/winshim.c so
 * upstream src/windows.c needs zero patches.
 *
 * Design:
 * - All non-blocking output calls append compact 4-byte-aligned records into
 *   a 256 KB static buffer in WASM linear memory with zero JS boundary crossings.
 * - Buffer flushes once per turn (or on delay / buffer high-water mark) via a
 *   single EM_JS call passing (ptr, len).
 * - Only the 6 genuinely blocking input calls suspend the Worker thread via
 *   JS Atomics.wait() on a SharedArrayBuffer provided by the host.
 */

#include "hack.h"
#include "dlb.h"
#include "func_tab.h"
#include "winweb.h"
#include <stdint.h>
#include <string.h>

#ifdef TILES_IN_GLYPHMAP
extern glyph_map glyphmap[MAX_GLYPH];
#endif

#ifdef SHIM_GRAPHICS
#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#endif

/* 256 KB command buffer in WASM linear memory */
#define WEB_CMD_BUF_CAP   (256u * 1024u)
#define WEB_CMD_HIGHWATER (240u * 1024u)

static uint8_t web_cmd_buf[WEB_CMD_BUF_CAP];
static uint32_t web_cmd_len = 0;

/* Scratch buffer for synchronous input replies written by JS */
#define WEB_REPLY_BUF_CAP (64u * 1024u)
static uint8_t web_reply_buf[WEB_REPLY_BUF_CAP];

/* Window table (1-based winid) */
#define WEB_MAX_WINS 256
static int web_win_types[WEB_MAX_WINS];
static int web_next_winid = 1;

static uint32_t
align4(uint32_t n)
{
    return (n + 3u) & ~3u;
}

#ifdef __EMSCRIPTEN__
EM_JS(void, web_js_flush, (const uint8_t *ptr, uint32_t len), {
    if (globalThis.__nhWebBridge && globalThis.__nhWebBridge.onFlush) {
        globalThis.__nhWebBridge.onFlush(ptr, len);
    }
});

/*
 * Block the Worker synchronously using Atomics.wait() on the host's
 * SharedArrayBuffer until the main thread supplies input.
 *
 * JS writes the reply payload into reply_ptr (up to reply_cap bytes)
 * and returns the number of reply bytes written (or negative on abort).
 */
EM_JS(int, web_js_wait_input, (int req_type, int arg0, int arg1,
                               const char *str0, const char *str1,
                               uint8_t *reply_ptr, uint32_t reply_cap), {
    if (!globalThis.__nhWebBridge || !globalThis.__nhWebBridge.waitInput) {
        return -1;
    }
    const s0 = str0 ? UTF8ToString(str0) : "";
    const s1 = str1 ? UTF8ToString(str1) : "";
    return globalThis.__nhWebBridge.waitInput(
        req_type, arg0, arg1, s0, s1, reply_ptr, reply_cap
    );
});
#else
static void
web_js_flush(const uint8_t *ptr UNUSED, uint32_t len UNUSED)
{
}

static int
web_js_wait_input(int req_type UNUSED, int arg0 UNUSED, int arg1 UNUSED,
                  const char *str0 UNUSED, const char *str1 UNUSED,
                  uint8_t *reply_ptr UNUSED, uint32_t reply_cap UNUSED)
{
    return -1;
}
#endif

static void
web_flush(void)
{
    if (web_cmd_len > 0) {
        web_js_flush(web_cmd_buf, web_cmd_len);
        web_cmd_len = 0;
    }
}

static uint8_t *
web_emit_begin(uint8_t opcode, uint8_t rec_flags, uint16_t payload_len)
{
    uint32_t rec_len = 4u + align4((uint32_t) payload_len);
    uint8_t *dst;

    if (web_cmd_len + rec_len > WEB_CMD_BUF_CAP) {
        web_flush();
    }
    if (rec_len > WEB_CMD_BUF_CAP) {
        return NULL;
    }

    dst = web_cmd_buf + web_cmd_len;
    dst[0] = opcode;
    dst[1] = rec_flags;
    dst[2] = (uint8_t) (payload_len & 0xFFu);
    dst[3] = (uint8_t) ((payload_len >> 8) & 0xFFu);
    if (align4((uint32_t) payload_len) > payload_len) {
        memset(dst + 4u + payload_len, 0,
               align4((uint32_t) payload_len) - payload_len);
    }
    web_cmd_len += rec_len;
    return dst + 4u;
}

static void
web_maybe_flush(void)
{
    if (web_cmd_len >= WEB_CMD_HIGHWATER) {
        web_flush();
    }
}

static void
put_u16(uint8_t *p, uint16_t v)
{
    p[0] = (uint8_t) (v & 0xFFu);
    p[1] = (uint8_t) ((v >> 8) & 0xFFu);
}

static void
put_u32(uint8_t *p, uint32_t v)
{
    p[0] = (uint8_t) (v & 0xFFu);
    p[1] = (uint8_t) ((v >> 8) & 0xFFu);
    p[2] = (uint8_t) ((v >> 16) & 0xFFu);
    p[3] = (uint8_t) ((v >> 24) & 0xFFu);
}

static int32_t
get_i32(const uint8_t *p)
{
    uint32_t v = ((uint32_t) p[0])
                 | (((uint32_t) p[1]) << 8)
                 | (((uint32_t) p[2]) << 16)
                 | (((uint32_t) p[3]) << 24);
    return (int32_t) v;
}

static uint32_t
get_u32(const uint8_t *p)
{
    return ((uint32_t) p[0])
           | (((uint32_t) p[1]) << 8)
           | (((uint32_t) p[2]) << 16)
           | (((uint32_t) p[3]) << 24);
}

/* Keep symbol exported for libnhmain / backwards-compat scripts */
#ifdef __EMSCRIPTEN__
EMSCRIPTEN_KEEPALIVE
#endif
void
shim_graphics_set_callback(char *cbName UNUSED)
{
    /* No-op: winweb uses globalThis.__nhWebBridge directly */
}

/* =========================================================================
 * Window lifecycle & output routines (all non-blocking except blocking display)
 * ========================================================================= */

static void
web_init_nhwindows(int *argcp UNUSED, char **argv UNUSED)
{
    memset(web_win_types, 0, sizeof(web_win_types));
    web_next_winid = 1;
    iflags.window_inited = TRUE;
    /* Enable rich graphical flags by default for WebGL2 renderer & agent HUD */
    iflags.hilite_pet = TRUE;
    iflags.hilite_pile = TRUE;
    iflags.perm_invent = TRUE;
    iflags.force_invmenu = TRUE;
    flags.menu_style = MENU_PARTIAL;
    flags.tips = FALSE;
    flags.time = TRUE;
    (void) web_emit_begin(WEB_OP_INIT, 0, 0);
    web_flush();
}

static void
web_player_selection(void)
{
    flags.menu_style = MENU_PARTIAL;
    genl_player_setup(80);
}

static void
web_getlin_impl(const char *query, char *bufp)
{
    int n;

    web_flush();
    n = web_js_wait_input(WEB_REQ_GETLIN, 0, 0, query ? query : "", NULL,
                          web_reply_buf, WEB_REPLY_BUF_CAP - 1u);
    if (n < 0) {
        bufp[0] = '\033';
        bufp[1] = '\0';
        return;
    }
    if (n >= BUFSZ) {
        n = BUFSZ - 1;
    }
    memcpy(bufp, web_reply_buf, (size_t) n);
    bufp[n] = '\0';
}

static void
web_askname(void)
{
    char buf[BUFSZ];

    buf[0] = '\0';
    web_getlin_impl("Who are you?", buf);
    if (buf[0] == '\033' || buf[0] == '\0') {
        Strcpy(svp.plname, "player");
    } else {
        buf[PL_NSIZ - 1] = '\0';
        Strcpy(svp.plname, buf);
    }
}

static void
web_get_nh_event(void)
{
}

static void
web_exit_nhwindows(const char *str)
{
    uint16_t slen = str ? (uint16_t) strlen(str) : 0u;
    uint8_t *p = web_emit_begin(WEB_OP_EXIT, 0, slen);
    if (p && slen > 0) {
        memcpy(p, str, slen);
    }
    (void) web_emit_begin(WEB_OP_SYNC_FS, 1, 0);
    web_flush();
    iflags.window_inited = FALSE;
}

static void
web_suspend_nhwindows(const char *str UNUSED)
{
    (void) web_emit_begin(WEB_OP_SYNC_FS, 2, 0);
    web_flush();
}

static void
web_resume_nhwindows(void)
{
}

static winid
web_create_nhwindow(int type)
{
    int id = 0;
    int i;
    uint8_t *p;

    for (i = 1; i < WEB_MAX_WINS; i++) {
        int cand = ((web_next_winid - 1 + i - 1) % (WEB_MAX_WINS - 1)) + 1;
        if (web_win_types[cand] == 0) {
            id = cand;
            web_next_winid = (cand % (WEB_MAX_WINS - 1)) + 1;
            break;
        }
    }
    if (id == 0) {
        id = 1;
    }
    web_win_types[id] = type;

    p = web_emit_begin(WEB_OP_CREATE_WIN, 0, 4);
    if (p) {
        put_u16(p, (uint16_t) id);
        put_u16(p + 2, (uint16_t) type);
    }
    return (winid) id;
}

static void
web_clear_nhwindow(winid w)
{
    uint8_t *p = web_emit_begin(WEB_OP_CLEAR_WIN, 0, 2);
    if (p) {
        put_u16(p, (uint16_t) w);
    }
}

static void
web_display_nhwindow(winid w, boolean blocking)
{
    uint8_t *p = web_emit_begin(WEB_OP_DISPLAY_WIN, blocking ? 1u : 0u, 2);
    if (p) {
        put_u16(p, (uint16_t) w);
    }
    web_flush();
    if (blocking && w != WIN_MAP) {
        int wtype = (w > 0 && w < WEB_MAX_WINS) ? web_win_types[w] : 0;
        if (wtype == NHW_TEXT || wtype == NHW_MENU || wtype == NHW_MESSAGE) {
            (void) web_js_wait_input(WEB_REQ_WAIT_DISPLAY, (int) w, wtype,
                                     NULL, NULL, web_reply_buf, 16);
        }
    }
}

static void
web_destroy_nhwindow(winid w)
{
    uint8_t *p = web_emit_begin(WEB_OP_DESTROY_WIN, 0, 2);
    if (p) {
        put_u16(p, (uint16_t) w);
    }
    if (w > 0 && w < WEB_MAX_WINS) {
        web_win_types[w] = 0;
    }
}

static void
web_curs(winid w, int x, int y)
{
    uint8_t *p = web_emit_begin(WEB_OP_CURS, 0, 4);
    if (p) {
        put_u16(p, (uint16_t) w);
        p[2] = (uint8_t) x;
        p[3] = (uint8_t) y;
    }
}

static void
web_putstr(winid w, int attr, const char *str)
{
    size_t len = str ? strlen(str) : 0;
    uint16_t clamped = (len > 4096u) ? 4096u : (uint16_t) len;
    uint8_t *p = web_emit_begin(WEB_OP_PUTSTR, (uint8_t) (attr & 0xFF),
                                (uint16_t) (4u + clamped));
    if (p) {
        put_u16(p, (uint16_t) w);
        put_u16(p + 2, clamped);
        if (clamped > 0) {
            memcpy(p + 4, str, clamped);
        }
    }
    web_maybe_flush();
}

static void
web_display_file(const char *fname, boolean complain)
{
    dlb *f;
    winid win;
    char buf[BUFSZ];

    f = dlb_fopen(fname, "r");
    if (!f) {
        if (complain) {
            pline("Cannot open \"%s\".", fname);
        }
        return;
    }
    win = web_create_nhwindow(NHW_TEXT);
    while (dlb_fgets(buf, sizeof(buf), f) != NULL) {
        size_t l = strlen(buf);
        while (l > 0 && (buf[l - 1] == '\n' || buf[l - 1] == '\r')) {
            buf[--l] = '\0';
        }
        web_putstr(win, ATR_NONE, buf);
    }
    (void) dlb_fclose(f);
    web_display_nhwindow(win, TRUE);
    web_destroy_nhwindow(win);
}

static void
web_start_menu(winid w, unsigned long mbehavior)
{
    uint8_t *p = web_emit_begin(WEB_OP_MENU_START, 0, 8);
    if (p) {
        put_u16(p, (uint16_t) w);
        put_u16(p + 2, 0);
        put_u32(p + 4, (uint32_t) mbehavior);
    }
}

static void
web_add_menu(winid w, const glyph_info *ginfo, const ANY_P *identifier,
             char ch, char gch, int attr, int clr,
             const char *str, unsigned int itemflags)
{
    size_t len = str ? strlen(str) : 0;
    uint16_t clamped = (len > 4096u) ? 4096u : (uint16_t) len;
    uint16_t tile_id = WEB_TILE_NONE;
    uint32_t id_val = 0;
    uint8_t *p;

    if (ginfo && ginfo->glyph != NO_GLYPH) {
        tile_id = (ginfo->gm.tileidx >= 0) ? (uint16_t) ginfo->gm.tileidx : WEB_TILE_NONE;
    }
    if (identifier) {
        id_val = (uint32_t) (uintptr_t) identifier->a_void;
    }

    p = web_emit_begin(WEB_OP_MENU_ITEM, 0, (uint16_t) (16u + clamped));
    if (p) {
        put_u16(p + 0, (uint16_t) w);
        put_u16(p + 2, tile_id);
        put_u32(p + 4, id_val);
        p[8] = (uint8_t) ch;
        p[9] = (uint8_t) gch;
        p[10] = (uint8_t) (attr & 0xFF);
        p[11] = (uint8_t) (clr & 0xFF);
        put_u16(p + 12, (uint16_t) (itemflags & 0xFFFFu));
        put_u16(p + 14, clamped);
        if (clamped > 0) {
            memcpy(p + 16, str, clamped);
        }
    }
    web_maybe_flush();
}

static void
web_end_menu(winid w, const char *prompt)
{
    size_t len = prompt ? strlen(prompt) : 0;
    uint16_t clamped = (len > 1024u) ? 1024u : (uint16_t) len;
    uint8_t *p = web_emit_begin(WEB_OP_MENU_END, 0, (uint16_t) (4u + clamped));
    if (p) {
        put_u16(p, (uint16_t) w);
        put_u16(p + 2, clamped);
        if (clamped > 0) {
            memcpy(p + 4, prompt, clamped);
        }
    }
}

/*
 * Reply wire format for WEB_REQ_SELECT_MENU:
 *   int32_t count; (-1 cancelled, 0 none, N >= 1 selected items)
 *   followed by N * 8 bytes: { uint32_t id; int32_t qty; }
 */
static int
web_select_menu(winid w, int how, MENU_ITEM_P **selected)
{
    int nbytes;
    int32_t count;
    int i;
    MENU_ITEM_P *items;

    *selected = NULL;
    /* Persistent inventory updates are non-blocking HUD refreshes */
    if (how == PICK_NONE && w == WIN_INVEN) {
        web_flush();
        return 0;
    }
    web_flush();
    nbytes = web_js_wait_input(WEB_REQ_SELECT_MENU, (int) w, how,
                               NULL, NULL, web_reply_buf, WEB_REPLY_BUF_CAP);
    if (nbytes < 4) {
        return -1;
    }
    count = get_i32(web_reply_buf);
    if (count <= 0) {
        return (int) count;
    }
    if (how == PICK_NONE) {
        return 0;
    }
    if ((uint32_t) (4 + count * 8) > (uint32_t) nbytes) {
        return -1;
    }

    items = (MENU_ITEM_P *) alloc((size_t) count * sizeof(MENU_ITEM_P));
    memset(items, 0, (size_t) count * sizeof(MENU_ITEM_P));
    for (i = 0; i < count; i++) {
        uint32_t id_val = get_u32(web_reply_buf + 4 + i * 8);
        int32_t qty = get_i32(web_reply_buf + 8 + i * 8);
        items[i].item.a_void = (void *) (uintptr_t) id_val;
        items[i].count = (long) qty;
    }
    *selected = items;
    return (int) count;
}

static void
web_mark_synch(void)
{
}

static void
web_wait_synch(void)
{
    web_flush();
}

#ifdef CLIPPING
static void
web_cliparound(int x, int y)
{
    uint8_t *p = web_emit_begin(WEB_OP_CLIPAROUND, 0, 4);
    if (p) {
        put_u16(p, (uint16_t) x);
        put_u16(p + 2, (uint16_t) y);
    }
}
#endif

#ifdef POSITIONBAR
static void
web_update_positionbar(char *posbar UNUSED)
{
}
#endif

static void
web_print_glyph(winid w, coordxy x, coordxy y,
                const glyph_info *ginfo, const glyph_info *bginfo)
{
    uint8_t *p = web_emit_begin(WEB_OP_PRINT_GLYPH, 0,
                                (uint16_t) sizeof(WebGlyphPayload));
    WebGlyphPayload rec;

    if (!p) {
        return;
    }
    rec.x = (uint8_t) x;
    rec.y = (uint8_t) y;
    rec.color = (uint8_t) (ginfo ? (ginfo->gm.sym.color & 0xFF) : NO_COLOR);
    rec.winid = (uint8_t) (w & 0xFF);
    rec.fg_tile = (ginfo && ginfo->glyph != NO_GLYPH && ginfo->gm.tileidx >= 0)
                      ? (uint16_t) ginfo->gm.tileidx
                      : WEB_TILE_NONE;
    rec.bg_tile = (bginfo && bginfo->glyph != NO_GLYPH && bginfo->gm.tileidx >= 0)
                      ? (uint16_t) bginfo->gm.tileidx
                      : WEB_TILE_NONE;
    rec.tty_char = (uint16_t) (ginfo ? (ginfo->ttychar & 0xFFFF) : ' ');
    rec.pad = 0;
    rec.mg_flags = (uint32_t) (ginfo ? ginfo->gm.glyphflags : 0u);

    memcpy(p, &rec, sizeof(rec));
    web_maybe_flush();
}

static void
web_raw_print(const char *str)
{
    web_putstr(0, ATR_NONE, str);
    web_flush();
}

static void
web_raw_print_bold(const char *str)
{
    web_putstr(0, ATR_BOLD, str);
    web_flush();
}

static int
web_nhgetch(void)
{
    int n;
    int ch;

    web_flush();
    n = web_js_wait_input(WEB_REQ_GETCH, 0, 0, NULL, NULL, web_reply_buf, 16);
    if (n < 4) {
        return '\033';
    }
    ch = (int) get_i32(web_reply_buf);
    return (ch == 0) ? '\033' : ch;
}

/*
 * Reply wire format for WEB_REQ_POSKEY:
 *   int32_t ch;   (non-zero = keyboard key; 0 = mouse/touch click)
 *   int32_t x;
 *   int32_t y;
 *   int32_t mod;  (CLICK_1 or CLICK_2)
 */
static void
web_emit_telemetry(void)
{
    /* Guard: only emit when map/dungeon is initialized and hero is on a valid cell */
    if (!iflags.window_inited || !u.ux || !u.uy
        || u.ux < 1 || u.ux >= COLNO || u.uy < 0 || u.uy >= ROWNO) {
        return;
    }

    /* 1. WEB_OP_HERO_TELEM (28 bytes) */
    {
        uint8_t *p = web_emit_begin(WEB_OP_HERO_TELEM, 0, 28u);
        if (p) {
            int hp = Upolyd ? u.mh : u.uhp;
            int hpmax = Upolyd ? u.mhmax : u.uhpmax;
            p[0] = (uint8_t) u.ux;
            p[1] = (uint8_t) u.uy;
            p[2] = (uint8_t) (u.uhs & 0xFFu);
            p[3] = (uint8_t) (near_capacity() & 0xFF);
            put_u16(p + 4, (uint16_t) (int16_t) hp);
            put_u16(p + 6, (uint16_t) (int16_t) hpmax);
            put_u16(p + 8, (uint16_t) (int16_t) u.uen);
            put_u16(p + 10, (uint16_t) (int16_t) u.uenmax);
            put_u16(p + 12, (uint16_t) (int16_t) u.uac);
            put_u16(p + 14, (uint16_t) u.ulevel);
            put_u16(p + 16, (uint16_t) (int16_t) u.uhunger);
            p[18] = (uint8_t) levl[u.ux][u.uy].typ;
            p[19] = (uint8_t) levl[u.ux][u.uy].flags;
            put_u32(p + 20, (uint32_t) money_cnt(gi.invent));
            put_u32(p + 24, (uint32_t) svm.moves);
        }
    }

    /* 2. WEB_OP_MON_LIST (visible/sensed monsters with exact HP & status) */
    {
        static uint8_t mon_scratch[4096];
        uint32_t off = 4u;
        uint16_t count = 0u;
        struct monst *mtmp;

        for (mtmp = fmon; mtmp != NULL && count < 32u; mtmp = mtmp->nmon) {
            const char *mname;
            uint16_t nlen;
            uint32_t rec_sz;
            uint8_t mflags = 0u;

            if (DEADMONSTER(mtmp) || !canspotmon(mtmp)) {
                continue;
            }
            mname = mon_pmname(mtmp);
            if (!mname) mname = "monster";
            nlen = (uint16_t) strlen(mname);
            if (nlen > 48u) nlen = 48u;
            rec_sz = 16u + align4((uint32_t) nlen);
            if (off + rec_sz > sizeof(mon_scratch)) break;

            if (mtmp->mtame) mflags |= WEB_MON_TAME;
            if (mtmp->mpeaceful) mflags |= WEB_MON_PEACEFUL;
            if (mtmp->msleeping) mflags |= WEB_MON_SLEEPING;
            if (mtmp->mconf) mflags |= WEB_MON_CONFUSED;
            if (mtmp->mstun) mflags |= WEB_MON_STUNNED;
            if (mtmp->mflee) mflags |= WEB_MON_FLEEING;
            if (mtmp->mblinded) mflags |= WEB_MON_BLIND;

            put_u32(mon_scratch + off + 0, (uint32_t) mtmp->m_id);
            mon_scratch[off + 4] = (uint8_t) mtmp->mx;
            mon_scratch[off + 5] = (uint8_t) mtmp->my;
            mon_scratch[off + 6] = (uint8_t) mtmp->m_lev;
            mon_scratch[off + 7] = mflags;
            put_u16(mon_scratch + off + 8, (uint16_t) (int16_t) mtmp->mhp);
            put_u16(mon_scratch + off + 10, (uint16_t) (int16_t) mtmp->mhpmax);
            put_u16(mon_scratch + off + 12, nlen);
            put_u16(mon_scratch + off + 14, 0u);
            memset(mon_scratch + off + 16, 0, align4((uint32_t) nlen));
            memcpy(mon_scratch + off + 16, mname, nlen);
            off += rec_sz;
            count++;
        }

        put_u16(mon_scratch + 0, count);
        put_u16(mon_scratch + 2, 0u);
        {
            uint8_t *p = web_emit_begin(WEB_OP_MON_LIST, 0, (uint16_t) off);
            if (p) memcpy(p, mon_scratch, off);
        }
    }

    /* 3. WEB_OP_FLOOR_ITEMS (items directly under hero's feet) */
    {
        static uint8_t floor_scratch[2048];
        uint32_t off = 4u;
        uint16_t count = 0u;
        struct obj *otmp;

        for (otmp = svl.level.objects[u.ux][u.uy]; otmp != NULL && count < 12u; otmp = otmp->nexthere) {
            if (otmp == uchain) continue;
            const char *oname = doname(otmp);
            uint16_t nlen;
            uint32_t rec_sz;
            uint8_t oflags = 0u;
            int g = obj_to_glyph(otmp, rn2_on_display_rng);
            uint16_t tid = WEB_TILE_NONE;

#ifdef TILES_IN_GLYPHMAP
            if (g >= 0 && g < MAX_GLYPH && glyphmap[g].tileidx >= 0) {
                tid = (uint16_t) glyphmap[g].tileidx;
            }
#endif
            if (!oname) oname = "item";
            nlen = (uint16_t) strlen(oname);
            if (nlen > 80u) nlen = 80u;
            rec_sz = 12u + align4((uint32_t) nlen);
            if (off + rec_sz > sizeof(floor_scratch)) break;

            if (otmp->bknown) oflags |= WEB_OBJ_BKNOWN;
            if (otmp->blessed) oflags |= WEB_OBJ_BLESSED;
            if (otmp->cursed) oflags |= WEB_OBJ_CURSED;
            if (otmp->known) oflags |= WEB_OBJ_KNOWN;

            put_u16(floor_scratch + off + 0, tid);
            floor_scratch[off + 2] = (uint8_t) otmp->oclass;
            floor_scratch[off + 3] = oflags;
            put_u32(floor_scratch + off + 4, (uint32_t) otmp->quan);
            put_u16(floor_scratch + off + 8, (uint16_t) (int16_t) otmp->spe);
            put_u16(floor_scratch + off + 10, nlen);
            memset(floor_scratch + off + 12, 0, align4((uint32_t) nlen));
            memcpy(floor_scratch + off + 12, oname, nlen);
            off += rec_sz;
            count++;
        }

        put_u16(floor_scratch + 0, count);
        put_u16(floor_scratch + 2, 0u);
        {
            uint8_t *p = web_emit_begin(WEB_OP_FLOOR_ITEMS, 0, (uint16_t) off);
            if (p) memcpy(p, floor_scratch, off);
        }
    }
}

static int
web_nh_poskey(coordxy *x, coordxy *y, int *mod)
{
    int n;
    int32_t ch;
    int in_getpos = (gg.getposx > 0) ? 1 : 0;

    web_emit_telemetry();
    web_flush();
    n = web_js_wait_input(WEB_REQ_POSKEY, in_getpos, 0, NULL, NULL, web_reply_buf, 32);
    if (n < 4) {
        return '\033';
    }
    ch = get_i32(web_reply_buf);
    if (ch != 0) {
        return (int) ch;
    }
    if (n >= 16) {
        *x = (coordxy) get_i32(web_reply_buf + 4);
        *y = (coordxy) get_i32(web_reply_buf + 8);
        *mod = (int) get_i32(web_reply_buf + 12);
    }
    return 0;
}

static void
web_nhbell(void)
{
    (void) web_emit_begin(WEB_OP_BELL, 0, 0);
}

static int
web_doprev_message(void)
{
    return 0;
}

/*
 * Reply wire format for WEB_REQ_YN:
 *   int32_t ch;
 *   int32_t yn_num; (optional, used when ch == '#')
 */
static char
web_yn_function(const char *query, const char *resp, char def)
{
    int n;
    int32_t ch;
    boolean preserve_case = FALSE;

    if (resp && *resp) {
        const char *rp;
        for (rp = resp; *rp; rp++) {
            if (*rp >= 'A' && *rp <= 'Z') {
                preserve_case = TRUE;
                break;
            }
        }
    }

    for (;;) {
        char q;
        web_flush();
        n = web_js_wait_input(WEB_REQ_YN, (int) (unsigned char) def, 0,
                              query ? query : "", resp ? resp : "",
                              web_reply_buf, 16);
        if (n < 4) {
            return def ? def : 'q';
        }
        ch = get_i32(web_reply_buf);
        if (ch == '#' && n >= 8) {
            yn_number = (long) get_i32(web_reply_buf + 4);
        }
        q = (char) ch;

        /* When resp is NULL/empty, any single character is accepted as-is */
        if (!resp || !*resp) {
            return q;
        }

        if (!preserve_case && q >= 'A' && q <= 'Z') {
            q = (char) (q - 'A' + 'a');
        }
        if (q == '\033') {
            if (strchr(resp, 'q')) return 'q';
            if (strchr(resp, 'n')) return 'n';
            return def ? def : 'q';
        }
        if (q == ' ' || q == '\r' || q == '\n') {
            if (def) return def;
        }
        if (strchr(resp, q) != NULL || (q >= '0' && q <= '9' && strchr(resp, '#') != NULL)) {
            return q;
        }
        /* Reject invalid keypresses cleanly instead of crashing NetHack with impossible() */
        web_nhbell();
    }
}

static int
web_get_ext_cmd(void)
{
    winid win = web_create_nhwindow(NHW_MENU);
    menu_item *selected = NULL;
    anything any;
    int i;
    int ret = -1;

    web_start_menu(win, MENU_BEHAVE_STANDARD);
    for (i = 0; extcmdlist[i].ef_txt != NULL; i++) {
        if ((extcmdlist[i].flags & (CMD_NOT_AVAILABLE | INTERNALCMD))
            || (!wizard && (extcmdlist[i].flags & WIZMODECMD))) {
            continue;
        }
        any = cg.zeroany;
        any.a_int = i + 1;
        web_add_menu(win, NULL, &any, 0, 0, ATR_NONE, NO_COLOR,
                     extcmdlist[i].ef_txt, 0u);
    }
    web_end_menu(win, "Extended command");
    if (web_select_menu(win, PICK_ONE, &selected) > 0 && selected) {
        ret = selected[0].item.a_int - 1;
        free((genericptr_t) selected);
    }
    web_destroy_nhwindow(win);
    return ret;
}

static void
web_number_pad(int state UNUSED)
{
}

static void
web_delay_output(void)
{
    uint8_t *p = web_emit_begin(WEB_OP_DELAY, 0, 2);
    if (p) {
        put_u16(p, 50u);
    }
    web_flush();
}

#ifdef CHANGE_COLOR
static void
web_change_color(int color UNUSED, long rgb UNUSED, int reverse UNUSED)
{
}

static char *
web_get_color_string(void)
{
    return (char *) "";
}
#endif

static void
web_preference_update(const char *pref UNUSED)
{
}

static char *
web_getmsghistory(boolean init UNUSED)
{
    return (char *) 0;
}

static void
web_putmsghistory(const char *msg UNUSED, boolean restoring_msghist UNUSED)
{
}

static void
web_status_init(void)
{
}

static void
web_status_update(int fldidx, genericptr_t ptr, int chg, int percent,
                  int color, unsigned long *colormasks UNUSED)
{
    if (fldidx == BL_FLUSH) {
        (void) web_emit_begin(WEB_OP_STATUS_FLUSH, 0, 0);
        return;
    }
    if (fldidx == BL_RESET) {
        (void) web_emit_begin(WEB_OP_STATUS_FLUSH, 1, 0);
        return;
    }
    if (fldidx == BL_CONDITION) {
        uint32_t mask = ptr ? (uint32_t) (*(unsigned long *) ptr) : 0u;
        uint8_t *p = web_emit_begin(WEB_OP_STATUS_COND, 0, 4);
        if (p) {
            put_u32(p, mask);
        }
        return;
    }

    {
        const char *val = ptr ? (const char *) ptr : "";
        size_t len;
        uint16_t clamped;
        uint8_t *p;

        /* NetHack 5.0 prefixes BL_GOLD with \GXXXXNNNN:<amount> */
        if (fldidx == BL_GOLD) {
            const char *colon = strchr(val, ':');
            if (colon) {
                val = colon + 1;
            }
        }
        len = strlen(val);
        clamped = (len > 512u) ? 512u : (uint16_t) len;
        p = web_emit_begin(WEB_OP_STATUS_FIELD, (uint8_t) (color & 0xFF),
                           (uint16_t) (8u + clamped));
        if (p) {
            put_u16(p + 0, (uint16_t) fldidx);
            put_u16(p + 2, (uint16_t) (int16_t) chg);
            put_u16(p + 4, (uint16_t) (int16_t) percent);
            put_u16(p + 6, clamped);
            if (clamped > 0) {
                memcpy(p + 8, val, clamped);
            }
        }
    }
}

static void
web_update_inventory(int a1 UNUSED)
{
    if (iflags.perm_invent) {
        repopulate_perminvent();
    }
}

static win_request_info *
web_ctrl_nhwindow(winid w UNUSED, int req UNUSED, win_request_info *wri UNUSED)
{
    return (win_request_info *) 0;
}

/* Exposed as shim_procs so upstream src/windows.c needs zero edits */
struct window_procs shim_procs = {
    WPID(shim),
    (0
     | WC_TILED_MAP
     | WC_ASCII_MAP
     | WC_MOUSE_SUPPORT
     | WC_COLOR
     | WC_HILITE_PET
     | WC_INVERSE
     | WC_EIGHT_BIT_IN
     | WC_PERM_INVENT),
    (0
#if defined(SELECTSAVED)
     | WC2_SELECTSAVED
#endif
#if defined(STATUS_HILITES)
     | WC2_HILITE_STATUS | WC2_HITPOINTBAR | WC2_FLUSH_STATUS
     | WC2_RESET_STATUS
#endif
     | WC2_DARKGRAY | WC2_SUPPRESS_HIST | WC2_STATUSLINES),
    {1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1},
    web_init_nhwindows,
    web_player_selection,
    web_askname,
    web_get_nh_event,
    web_exit_nhwindows,
    web_suspend_nhwindows,
    web_resume_nhwindows,
    web_create_nhwindow,
    web_clear_nhwindow,
    web_display_nhwindow,
    web_destroy_nhwindow,
    web_curs,
    web_putstr,
    genl_putmixed,
    web_display_file,
    web_start_menu,
    web_add_menu,
    web_end_menu,
    web_select_menu,
    genl_message_menu,
    web_mark_synch,
    web_wait_synch,
#ifdef CLIPPING
    web_cliparound,
#endif
#ifdef POSITIONBAR
    web_update_positionbar,
#endif
    web_print_glyph,
    web_raw_print,
    web_raw_print_bold,
    web_nhgetch,
    web_nh_poskey,
    web_nhbell,
    web_doprev_message,
    web_yn_function,
    web_getlin_impl,
    web_get_ext_cmd,
    web_number_pad,
    web_delay_output,
#ifdef CHANGE_COLOR
    web_change_color,
#ifdef MAC68K
    NULL, NULL,
#endif
    web_get_color_string,
#endif
    genl_outrip,
    web_preference_update,
    web_getmsghistory,
    web_putmsghistory,
    web_status_init,
    genl_status_finish,
    genl_status_enablefield,
#ifdef STATUS_HILITES
    web_status_update,
#else
    genl_status_update,
#endif
    genl_can_suspend_yes,
    web_update_inventory,
    web_ctrl_nhwindow,
};

#endif /* SHIM_GRAPHICS */
