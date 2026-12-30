#!/usr/bin/env python3
"""Generate the Shader-Core 1,522-slot 24x24 GPU Atlas from upstream NetHack 5.0.1
win/share/{monsters,objects,other,decals}.txt, pairing bespoke native 24x24
dark-fantasy dungeon architecture (5 wall biomes, flagstones, oak doors, carved
stairs, marble fountains, alignment-distinct altars, lava, water, pits, portals)
with edge-shaded, ground-shadowed, emissive-enhanced monster & object sprites.

Outputs:
  web/public/assets/atlas-diffuse.png   (2048x2048 RGBA8 with 2px extruded padding)
  web/public/assets/atlas-emissive.png  (2048x2048 RGBA8 isolated glow mask)
  web/public/assets/atlas.json          (tile UV lookup + light emitter metadata)
  assets/qa/bootstrap-preview.png       (zoomed visual QA contact sheet)
"""

from __future__ import annotations

import json
import math
import pathlib
import re
from PIL import Image, ImageDraw

from bespoke_sprites import maybe_paint_bespoke_sprite

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
UPSTREAM = REPO_ROOT / "upstream" / "nethack" / "win" / "share"
MANIFEST_PATH = REPO_ROOT / "assets" / "manifest" / "nethack-5.0.1-catalog.json"
WEB_ASSETS = REPO_ROOT / "web" / "public" / "assets"
QA_DIR = REPO_ROOT / "assets" / "qa"

TILE_SIZE = 24
PAD = 2
STRIDE = TILE_SIZE + PAD * 2  # 28 px per cell -> 73 cols x 21 rows = 1,533 slots in 2048x2048!
ATLAS_SIZE = 2048
COLS = ATLAS_SIZE // STRIDE  # 73 cols -> 73 * 21 = 1533 >= 1522 + 7 native variant tiles!

NH_BG_COLORS = {(71, 108, 108), (72, 108, 108)}

# Rich 36-color dark fantasy Shader-Core master palette
MASTER_PALETTE = [
    (8, 10, 16),      # deep obsidian
    (17, 22, 34),     # dark shadow slate
    (32, 40, 58),     # shadow stone
    (54, 66, 90),     # cool dungeon stone
    (86, 99, 122),    # lit slate gray
    (134, 146, 164),  # mid steel
    (190, 202, 218),  # bright silver
    (244, 236, 218),  # bone / parchment highlight
    (56, 40, 30),     # dark wood / earth
    (98, 69, 46),     # warm leather / timber
    (144, 102, 66),   # light wood / fur
    (192, 144, 96),   # tan / skin / sand
    (232, 192, 144),  # warm parchment / pale skin
    (108, 22, 36),    # dark crimson
    (186, 38, 58),    # blood red
    (244, 66, 90),    # ruby glow
    (255, 124, 144),  # rose highlight
    (156, 70, 22),    # burnt ember
    (232, 122, 34),   # flame orange
    (255, 184, 58),   # amber torch gold
    (255, 232, 120),  # bright gold
    (24, 76, 44),     # deep moss
    (46, 136, 66),    # goblin green
    (92, 206, 98),    # vibrant leaf / venom
    (168, 244, 128),  # acid lime
    (18, 68, 98),     # deep water teal
    (28, 134, 168),   # dungeon water
    (44, 228, 246),   # arcane fountain cyan
    (160, 248, 255),  # frost highlight
    (42, 48, 124),    # midnight indigo
    (90, 80, 188),    # arcane violet
    (178, 96, 238),   # magic magenta
    (236, 152, 255),  # astral pink highlight
    (122, 112, 92),   # warm sandstone
    (74, 82, 96),     # gunmetal
    (216, 172, 68),   # brass / antique gold
]

OUTLINE_RGB = (10, 12, 19, 255)


def clamp_rgb(r: float, g: float, b: float) -> tuple[int, int, int]:
    return (
        max(0, min(255, int(round(r)))),
        max(0, min(255, int(round(g)))),
        max(0, min(255, int(round(b)))),
    )


def nearest_palette_rgb(r: int, g: int, b: int) -> tuple[int, int, int]:
    best = MASTER_PALETTE[0]
    best_d = 1e18
    for pr, pg, pb in MASTER_PALETTE:
        dr = r - pr
        dg = g - pg
        db = b - pb
        d = 2 * dr * dr + 4 * dg * dg + 3 * db * db
        if d < best_d:
            best_d = d
            best = (pr, pg, pb)
    return best


def parse_nh_tile_txt(path: pathlib.Path) -> list[tuple[int, str, list[list[tuple[int, int, int]]]]]:
    lines = path.read_text(errors="replace").splitlines()
    palette: dict[str, tuple[int, int, int]] = {}
    tiles = []
    i = 0
    while i < len(lines):
        line = lines[i]
        cm = re.match(r"^\s*(.)\s*=\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)", line)
        if cm and not line.lstrip().startswith("#"):
            palette[cm.group(1)] = (int(cm.group(2)), int(cm.group(3)), int(cm.group(4)))
            i += 1
            continue
        tm = re.match(r"^#\s*tile\s+(\d+)\s+\((.+)\)\s*$", line)
        if tm:
            idx = int(tm.group(1))
            name = tm.group(2).strip()
            i += 1
            while i < len(lines) and lines[i].strip() != "{":
                i += 1
            i += 1
            rows = []
            while i < len(lines) and lines[i].strip() != "}":
                row_s = lines[i].strip()
                if row_s:
                    rows.append([palette.get(ch, (0, 0, 0)) for ch in row_s])
                i += 1
            tiles.append((idx, name, rows))
        i += 1
    return tiles


# =========================================================================
# Native 24x24 Bespoke Dark-Fantasy Dungeon Architecture Painters
# =========================================================================

WALL_CONN_MAP = {
    "vertical":   (True, True, False, False),   # N, S, E, W
    "horizontal": (False, False, True, True),
    "tlcorn":     (False, True, True, False),
    "trcorn":     (False, True, False, True),
    "blcorn":     (True, False, True, False),
    "brcorn":     (True, False, False, True),
    "cross wall": (True, True, True, True),
    "tuwall":     (True, False, True, True),
    "tdwall":     (False, True, True, True),
    "tlwall":     (True, True, False, True),
    "trwall":     (True, True, True, False),
}

BIOME_WALL_STYLES = {
    "main": {
        "void":   (12, 15, 24),
        "cap_hi": (122, 138, 166),
        "cap":    (86, 100, 126),
        "cap_lo": (58, 70, 92),
        "face_hi": (66, 78, 102),
        "face":   (48, 58, 78),
        "face_lo": (32, 40, 56),
        "mortar": (20, 25, 38),
        "emis":   None,
    },
    "mines": {
        "void":   (16, 12, 11),
        "cap_hi": (148, 108, 72),
        "cap":    (108, 76, 50),
        "cap_lo": (72, 50, 34),
        "face_hi": (88, 62, 42),
        "face":   (64, 44, 30),
        "face_lo": (42, 29, 20),
        "mortar": (24, 17, 13),
        "emis":   None,
    },
    "gehennom": {
        "void":   (14, 9, 13),
        "cap_hi": (96, 62, 74),
        "cap":    (64, 42, 52),
        "cap_lo": (42, 26, 36),
        "face_hi": (54, 34, 44),
        "face":   (38, 22, 30),
        "face_lo": (24, 14, 20),
        "mortar": (18, 10, 14),
        "emis":   (210, 68, 34),
    },
    "knox": {
        "void":   (10, 14, 20),
        "cap_hi": (146, 160, 182),
        "cap":    (96, 110, 132),
        "cap_lo": (62, 74, 92),
        "face_hi": (78, 90, 110),
        "face":   (56, 66, 84),
        "face_lo": (36, 44, 58),
        "mortar": (22, 28, 38),
        "emis":   None,
    },
    "sokoban": {
        "void":   (16, 14, 12),
        "cap_hi": (178, 152, 108),
        "cap":    (138, 114, 78),
        "cap_lo": (98, 78, 52),
        "face_hi": (118, 96, 64),
        "face":   (88, 70, 46),
        "face_lo": (60, 46, 30),
        "mortar": (36, 28, 18),
        "emis":   None,
    },
}


def paint_flagstone_floor(dark: bool = False, corridor: bool = False, engraved: bool = False) -> tuple[Image.Image, Image.Image]:
    img = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 255))
    emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    px = img.load()
    epx = emis.load()

    if corridor:
        tone_a = (29, 34, 46) if not dark else (21, 25, 35)
        tone_b = (25, 30, 41) if not dark else (18, 22, 31)
        hi = (38, 44, 59) if not dark else (28, 33, 45)
        seam = (15, 18, 26)
        chip = (45, 51, 68) if not dark else (33, 38, 50)
    else:
        tone_a = (35, 42, 58) if not dark else (22, 27, 39)
        tone_b = (31, 38, 52) if not dark else (19, 24, 35)
        hi = (44, 52, 71) if not dark else (29, 35, 50)
        seam = (18, 23, 34) if not dark else (12, 16, 24)
        chip = (50, 59, 80) if not dark else (34, 41, 57)

    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            # Smooth staggered 12x12 ashlar flagstones with alternating subtle stone shades
            row = y // 12
            col_idx = (x + (6 if row % 2 else 0)) // 12
            sx = (x + (6 if row % 2 else 0)) % 12
            sy = y % 12
            base = tone_a if ((row + col_idx) % 2 == 0) else tone_b
            if sx == 0 or sy == 0:
                c = seam
            elif sy == 1 and sx < 10:
                c = hi
            elif sx == 1 and sy < 10:
                c = hi
            elif sy == 11 or sx == 11:
                c = clamp_rgb(base[0] - 4, base[1] - 4, base[2] - 5)
            else:
                # Sparse organic mineral fleck (non-repeating avalanche hash)
                h = ((x * 73856093) ^ (y * 19349663) ^ (row * 83492791)) & 63
                if h == 0:
                    c = chip
                elif h == 1:
                    c = clamp_rgb(base[0] - 5, base[1] - 5, base[2] - 6)
                else:
                    c = base
            px[x, y] = (*c, 255)

    if corridor:
        for i in range(TILE_SIZE):
            px[i, 0] = (*seam, 255)
            px[0, i] = (*seam, 255)

    if engraved:
        rune_pts = [
            (6, 9), (7, 9), (8, 9), (6, 10), (6, 11), (7, 11), (6, 12), (6, 13), (7, 13), (8, 13),
            (11, 9), (11, 10), (11, 11), (11, 12), (12, 13), (13, 13),
            (16, 9), (17, 10), (16, 11), (17, 12), (16, 13),
        ]
        for rx, ry in rune_pts:
            px[rx, ry] = (232, 188, 96, 255)
            epx[rx, ry] = (170, 128, 48, 255)

    return img, emis


def paint_flagstone_variant(kind: str) -> tuple[Image.Image, Image.Image]:
    """Native 24x24 weathered floor variants (cracked, mossy, pebbly) matching paint_flagstone_floor."""
    img, emis = paint_flagstone_floor(dark=False, corridor=False, engraved=False)
    px = img.load()
    if kind == "cracked":
        crack = (14, 18, 28, 255)
        edge = (48, 56, 76, 255)
        for cx, cy in [
            (4, 3), (5, 4), (6, 4), (7, 5), (7, 6), (8, 7),
            (15, 14), (16, 15), (16, 16), (17, 17), (18, 17), (19, 18),
            (14, 15), (13, 16),
        ]:
            px[cx, cy] = crack
            if cy + 1 < TILE_SIZE and px[cx, cy + 1] != crack:
                px[cx, cy + 1] = edge
    elif kind == "mossy":
        moss_dark = (24, 62, 38, 255)
        moss_mid = (36, 92, 50, 255)
        moss_hi = (54, 124, 64, 255)
        for mx, my, col in [
            (1, 0, moss_dark), (2, 0, moss_mid), (2, 1, moss_hi), (3, 1, moss_dark),
            (12, 11, moss_dark), (13, 11, moss_mid), (13, 12, moss_hi), (14, 12, moss_dark),
            (11, 12, moss_mid), (12, 13, moss_dark),
            (18, 0, moss_dark), (19, 0, moss_mid), (19, 1, moss_dark),
            (6, 12, moss_dark), (7, 12, moss_mid), (7, 13, moss_hi),
        ]:
            px[mx, my] = col
    elif kind == "pebbly":
        peb_hi = (66, 74, 92, 255)
        peb_lo = (20, 25, 36, 255)
        for gx, gy in [(4, 6), (16, 4), (10, 17), (20, 15), (5, 19), (14, 9)]:
            px[gx, gy] = peb_hi
            if gy + 1 < TILE_SIZE:
                px[gx, gy + 1] = peb_lo
            if gx + 1 < TILE_SIZE:
                px[gx + 1, gy] = (52, 60, 78, 255)
    return img, emis


def paint_north_wall_variant(kind: str) -> tuple[Image.Image, Image.Image]:
    """Native 24x24 connected north-wall variants (cracked, iron grate, flickering amber torch)."""
    img, emis = paint_wall_tile("main", "horizontal")
    px = img.load()
    epx = emis.load()
    if kind == "cracked":
        crack = (16, 20, 30, 255)
        moss = (34, 86, 48, 255)
        for cx, cy in [(6, 15), (7, 16), (7, 17), (8, 18), (9, 19), (16, 14), (16, 15), (17, 16)]:
            px[cx, cy] = crack
        for mx, my in [(6, 20), (7, 20), (8, 21), (17, 19)]:
            px[mx, my] = moss
    elif kind == "grate":
        # Recessed dark iron barred wall grate on the 3/4 masonry face
        for y in range(14, 21):
            for x in range(7, 17):
                if y == 14 or y == 20 or x == 7 or x == 16:
                    px[x, y] = (34, 40, 52, 255)
                elif x in (9, 11, 13, 15):
                    px[x, y] = (82, 92, 110, 255) if y < 19 else (52, 60, 74, 255)
                else:
                    px[x, y] = (10, 12, 18, 255)
        # Subtle highlight on grate frame top
        for x in range(8, 16):
            px[x, 14] = (108, 118, 136, 255)
    elif kind == "torch":
        # Warm amber glow wash on nearby bricks around the sconce
        for y in range(8, 22):
            for x in range(5, 19):
                d = math.hypot(x - 11.5, y - 13.0)
                if d < 6.5:
                    r, g, b, a = px[x, y]
                    w = (1.0 - d / 6.5) * 0.58
                    px[x, y] = (
                        min(255, int(r + (235 - r) * w)),
                        min(255, int(g + (148 - g) * w)),
                        min(255, int(b + (52 - b) * w * 0.45)),
                        a,
                    )
        # Forged iron sconce bracket & handle
        iron_hi = (108, 116, 132, 255)
        iron_lo = (34, 38, 48, 255)
        for bx, by, col in [
            (10, 15, iron_hi), (11, 15, iron_hi), (12, 15, iron_hi), (13, 15, iron_hi),
            (10, 16, iron_lo), (11, 16, iron_hi), (12, 16, iron_hi), (13, 16, iron_lo),
            (11, 17, iron_hi), (12, 17, iron_lo),
            (11, 18, iron_lo), (12, 18, iron_lo),
            (11, 19, iron_hi), (12, 19, iron_lo),
            (11, 20, iron_lo), (12, 20, iron_lo),
        ]:
            px[bx, by] = col
        # 3-tone crisp pixel flame + strong emissive mask for WebGL2 bloom
        flame_pts = [
            (11, 10, (232, 116, 32), (210, 96, 20)),
            (12, 10, (255, 168, 48), (235, 140, 32)),
            (10, 11, (224, 102, 24), (200, 82, 18)),
            (11, 11, (255, 196, 68), (245, 172, 42)),
            (12, 11, (255, 220, 104), (255, 196, 64)),
            (13, 11, (224, 102, 24), (200, 82, 18)),
            (10, 12, (232, 122, 34), (215, 104, 24)),
            (11, 12, (255, 240, 168), (255, 226, 120)),
            (12, 12, (255, 246, 192), (255, 232, 140)),
            (13, 12, (232, 122, 34), (215, 104, 24)),
            (10, 13, (204, 86, 22), (185, 72, 16)),
            (11, 13, (255, 212, 92), (255, 192, 58)),
            (12, 13, (255, 212, 92), (255, 192, 58)),
            (13, 13, (204, 86, 22), (185, 72, 16)),
            (11, 14, (232, 134, 38), (215, 116, 24)),
            (12, 14, (232, 134, 38), (215, 116, 24)),
        ]
        for fx, fy, col, ecol in flame_pts:
            px[fx, fy] = (*col, 255)
            epx[fx, fy] = (*ecol, 240)
    return img, emis


def paint_wall_tile(biome: str, conn_name: str) -> tuple[Image.Image, Image.Image]:
    st = BIOME_WALL_STYLES[biome]
    n_c, s_c, e_c, w_c = WALL_CONN_MAP[conn_name]

    img = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (*st["void"], 255))
    emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    px = img.load()
    epx = emis.load()

    # Wall core footprint (8..15 centered) plus N/S/E/W arms, with 3/4 south-facing masonry face!
    # Top cap occupies y in [6..14] horizontally; south face drops down to y=21 for 3D depth.
    mask_cap = [[False] * TILE_SIZE for _ in range(TILE_SIZE)]
    mask_face = [[False] * TILE_SIZE for _ in range(TILE_SIZE)]

    def fill_rect(mat, x0, y0, x1, y1):
        for y in range(max(0, y0), min(TILE_SIZE, y1)):
            for x in range(max(0, x0), min(TILE_SIZE, x1)):
                mat[y][x] = True

    # Center pillar cap
    fill_rect(mask_cap, 5, 4, 19, 14)
    if n_c:
        fill_rect(mask_cap, 5, 0, 19, 14)
    if s_c:
        fill_rect(mask_cap, 5, 4, 19, 24)
    if w_c:
        fill_rect(mask_cap, 0, 4, 19, 14)
    if e_c:
        fill_rect(mask_cap, 5, 4, 24, 14)

    # South-facing 3/4 vertical masonry face directly underneath exposed southern cap edges
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            if mask_cap[y][x]:
                for dy in range(1, 9):
                    ny = y + dy
                    if ny < TILE_SIZE and not mask_cap[ny][x]:
                        mask_face[ny][x] = True

    # Paint south-facing masonry courses first
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            if not mask_face[y][x]:
                continue
            # Brick courses every 4px vertically, staggered horizontally
            course = y // 4
            bx = (x + (5 if course % 2 else 0)) % 10
            by = y % 4
            if by == 0 or bx == 0:
                c = st["mortar"]
                if st["emis"] and ((x + y) % 5 == 0):
                    epx[x, y] = (*st["emis"], 255)
            elif by == 1:
                c = st["face_hi"]
            elif y >= 19:
                c = st["face_lo"]
            else:
                c = st["face"]
            px[x, y] = (*c, 255)

    # Paint crisp beveled top stone cap
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            if not mask_cap[y][x]:
                continue
            top_edge = (y == 0) or (not mask_cap[y - 1][x])
            left_edge = (x == 0) or (not mask_cap[y][x - 1])
            bot_edge = (y == TILE_SIZE - 1) or (not mask_cap[y + 1][x])
            right_edge = (x == TILE_SIZE - 1) or (not mask_cap[y][x + 1])

            if bot_edge or right_edge:
                c = st["cap_lo"]
            elif top_edge or left_edge:
                c = st["cap_hi"]
            else:
                # Subtle cut-stone block seams on top cap
                if (x % 8 == 0 and y % 6 != 0) or (y % 8 == 0 and x % 4 != 0):
                    c = st["cap_lo"]
                elif ((x * 19 + y * 31) & 15) == 0:
                    c = st["cap_hi"]
                else:
                    c = st["cap"]
            px[x, y] = (*c, 255)

    # Subtle 1px dark drop rim at very bottom of south face
    for y in range(1, TILE_SIZE):
        for x in range(TILE_SIZE):
            if not mask_cap[y][x] and not mask_face[y][x] and (mask_face[y - 1][x] or mask_cap[y - 1][x]):
                px[x, y] = (7, 9, 14, 255)

    return img, emis


def paint_door_tile(vertical: bool, is_open: bool, no_door: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis = paint_flagstone_floor(dark=False, corridor=False)
    d = ImageDraw.Draw(img)

    if no_door:
        # Stone arch lintel jambs on sides
        d.rectangle([0, 4, 3, 19], fill=(78, 90, 114, 255), outline=(20, 25, 38, 255))
        d.rectangle([20, 4, 23, 19], fill=(78, 90, 114, 255), outline=(20, 25, 38, 255))
        return img, emis

    wood_hi = (164, 112, 66, 255)
    wood = (122, 80, 44, 255)
    wood_lo = (78, 50, 28, 255)
    iron = (64, 74, 92, 255)
    brass = (242, 196, 86, 255)
    jamb = (84, 98, 122, 255)
    edge = (16, 20, 30, 255)

    if not is_open:
        if vertical:
            d.rectangle([7, 0, 16, 2], fill=jamb, outline=edge)
            d.rectangle([7, 21, 16, 23], fill=jamb, outline=edge)
            d.rectangle([8, 2, 15, 21], fill=wood, outline=edge)
            d.line([(9, 3), (9, 20)], fill=wood_hi)
            d.line([(12, 3), (12, 20)], fill=wood_lo)
            d.rectangle([8, 6, 15, 8], fill=iron)
            d.rectangle([8, 15, 15, 17], fill=iron)
            d.rectangle([13, 11, 14, 12], fill=brass)
        else:
            d.rectangle([0, 6, 2, 17], fill=jamb, outline=edge)
            d.rectangle([21, 6, 23, 17], fill=jamb, outline=edge)
            d.rectangle([2, 6, 21, 18], fill=wood, outline=edge)
            d.line([(3, 7), (20, 7)], fill=wood_hi)
            for bx in (7, 12, 17):
                d.line([(bx, 7), (bx, 17)], fill=wood_lo)
            d.rectangle([3, 10, 20, 11], fill=iron)
            d.rectangle([3, 15, 20, 16], fill=iron)
            d.rectangle([16, 12, 18, 13], fill=brass)
    else:
        # Open oak door leaf swung neatly to one side leaving clear dark threshold
        if vertical:
            d.rectangle([7, 0, 16, 2], fill=jamb, outline=edge)
            d.rectangle([7, 21, 16, 23], fill=jamb, outline=edge)
            d.rectangle([14, 2, 22, 6], fill=wood, outline=edge)
            d.line([(15, 3), (21, 3)], fill=wood_hi)
            d.rectangle([19, 4, 20, 5], fill=brass)
        else:
            d.rectangle([0, 6, 2, 17], fill=jamb, outline=edge)
            d.rectangle([21, 6, 23, 17], fill=jamb, outline=edge)
            d.rectangle([2, 14, 6, 23], fill=wood, outline=edge)
            d.line([(3, 15), (3, 22)], fill=wood_hi)
            d.rectangle([4, 19, 5, 20], fill=brass)

    return img, emis


def paint_stairs_tile(is_up: bool, is_branch: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis = paint_flagstone_floor(dark=False)
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(emis)

    # Carved stairwell surround
    d.rectangle([2, 2, 21, 21], fill=(16, 20, 30, 255), outline=(92, 106, 132, 255))

    if is_up:
        # Ascending steps rising toward warm torchlight/cyan portal glow at top
        step_cols = (
            [(182, 222, 240), (132, 178, 204), (92, 128, 156), (62, 86, 112)]
            if is_branch
            else [(236, 204, 136), (176, 146, 98), (120, 102, 76), (76, 68, 62)]
        )
        for i, col in enumerate(step_cols):
            y0 = 4 + i * 4
            d.rectangle([4, y0, 19, y0 + 3], fill=(*col, 255))
            d.line([(4, y0 + 3), (19, y0 + 3)], fill=(20, 24, 34, 255))
        # Subtle warm/cyan ascent highlight on top step
        glow = (90, 210, 240, 255) if is_branch else (210, 156, 64, 255)
        ed.rectangle([5, 4, 18, 6], fill=glow)
    else:
        # Descending steps dropping into dark shadowed depths
        step_cols = (
            [(116, 168, 198), (82, 122, 152), (52, 76, 104), (26, 38, 56)]
            if is_branch
            else [(138, 148, 168), (94, 104, 124), (58, 66, 84), (28, 34, 48)]
        )
        for i, col in enumerate(step_cols):
            y0 = 4 + i * 4
            inset = i
            d.rectangle([4 + inset, y0, 19 - inset, y0 + 3], fill=(*col, 255))
            d.line([(4 + inset, y0 + 3), (19 - inset, y0 + 3)], fill=(10, 12, 18, 255))
        if is_branch:
            ed.rectangle([8, 16, 15, 19], fill=(64, 188, 228, 255))

    return img, emis


def paint_fountain_tile() -> tuple[Image.Image, Image.Image]:
    img, emis = paint_flagstone_floor(dark=False)
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(emis)

    # Soft ground shadow
    d.ellipse([2, 14, 21, 22], fill=(10, 13, 20, 255))
    # Marble outer basin
    d.ellipse([2, 6, 21, 20], fill=(142, 158, 182, 255), outline=(22, 28, 42, 255))
    d.ellipse([4, 8, 19, 18], fill=(24, 118, 154, 255))
    # Shimmering cyan water pool
    d.ellipse([5, 9, 18, 16], fill=(44, 216, 238, 255))
    # Central marble spout & sparkling water plume
    d.rectangle([10, 8, 13, 13], fill=(186, 200, 218, 255))
    d.line([(11, 3), (11, 8)], fill=(170, 248, 255, 255))
    d.line([(12, 3), (12, 8)], fill=(232, 252, 255, 255))
    d.point([(9, 5), (14, 5), (8, 7), (15, 7), (10, 4), (13, 4)], fill=(192, 250, 255, 255))

    # Emissive arcane aqua glow
    ed.ellipse([6, 9, 17, 16], fill=(38, 190, 220, 255))
    ed.rectangle([10, 3, 13, 8], fill=(120, 235, 255, 255))
    return img, emis


def paint_altar_tile(low_name: str) -> tuple[Image.Image, Image.Image]:
    img, emis = paint_flagstone_floor(dark=False)
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(emis)

    if "lawful" in low_name:
        cloth = (212, 174, 76, 255)
        rune = (148, 244, 255, 255)
        glow = (120, 218, 245, 255)
    elif "chaotic" in low_name:
        cloth = (164, 34, 58, 255)
        rune = (255, 110, 128, 255)
        glow = (232, 68, 92, 255)
    elif "neutral" in low_name:
        cloth = (58, 134, 88, 255)
        rune = (168, 244, 152, 255)
        glow = (96, 216, 126, 255)
    elif "other" in low_name:
        cloth = (142, 74, 206, 255)
        rune = (255, 222, 136, 255)
        glow = (218, 138, 255, 255)
    else:
        cloth = (98, 108, 128, 255)
        rune = (206, 214, 228, 255)
        glow = (128, 148, 180, 255)

    # Shadow + stone plinth
    d.rectangle([3, 17, 20, 21], fill=(12, 15, 24, 255))
    d.rectangle([3, 8, 20, 19], fill=(84, 96, 118, 255), outline=(18, 22, 34, 255))
    d.rectangle([4, 6, 19, 11], fill=(144, 158, 182, 255), outline=(18, 22, 34, 255))
    # Draped altar cloth & glowing runic sigil
    d.rectangle([8, 8, 15, 18], fill=cloth)
    d.rectangle([10, 10, 13, 15], fill=rune)
    ed.rectangle([9, 9, 14, 15], fill=glow)
    # Corner candles on high / aligned altars
    d.rectangle([5, 4, 6, 7], fill=(244, 236, 218, 255))
    d.rectangle([17, 4, 18, 7], fill=(244, 236, 218, 255))
    d.point([(5, 3), (6, 3), (17, 3), (18, 3)], fill=(255, 216, 98, 255))
    ed.point([(5, 3), (6, 3), (17, 3), (18, 3)], fill=(255, 186, 62, 255))
    return img, emis


def paint_lava_tile() -> tuple[Image.Image, Image.Image]:
    img = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (68, 22, 16, 255))
    emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    px = img.load()
    epx = emis.load()
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            v = math.sin(x * 0.45 + y * 0.25) + math.cos(y * 0.52 - x * 0.22)
            if v > 1.05:
                px[x, y] = (255, 222, 92, 255)
                epx[x, y] = (255, 196, 64, 255)
            elif v > 0.35:
                px[x, y] = (236, 116, 30, 255)
                epx[x, y] = (220, 92, 24, 255)
            elif v > -0.3:
                px[x, y] = (168, 44, 22, 255)
                epx[x, y] = (110, 28, 12, 255)
            else:
                px[x, y] = (54, 20, 24, 255)
    return img, emis


def paint_water_tile(is_pool: bool = False) -> tuple[Image.Image, Image.Image]:
    """Seamless dark-fantasy water tile: periodic gentle ripples, zero tile-grid seams or neon zebra stripes."""
    base = (18, 60, 90) if is_pool else (14, 50, 78)
    img = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (*base, 255))
    emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    px = img.load()
    epx = emis.load()
    tau = math.pi * 2.0
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            u = (x / TILE_SIZE) * tau
            v = (y / TILE_SIZE) * tau
            # Periodic multi-octave swell so adjacent tiles blend seamlessly across edges
            swell = (
                0.55 * math.sin(u + 2.0 * v)
                + 0.30 * math.sin(2.0 * u - v + 1.1)
                + 0.15 * math.cos(3.0 * u + v - 0.6)
            )
            ripple = math.sin(u * 2.0 + math.sin(v) * 1.4) * math.cos(v * 2.0 - 0.4)
            if swell > 0.62 and ripple > 0.35:
                px[x, y] = (54, 128, 160, 255) if is_pool else (46, 114, 148, 255)
                epx[x, y] = (6, 18, 28, 255)
            elif swell > 0.32:
                px[x, y] = (30, 92, 126, 255) if is_pool else (25, 80, 112, 255)
            elif swell < -0.42:
                px[x, y] = (12, 42, 66, 255) if is_pool else (10, 34, 56, 255)
            else:
                px[x, y] = (*base, 255)
    return img, emis


def paint_ice_tile() -> tuple[Image.Image, Image.Image]:
    """Crisp dark-fantasy glacial ice slab: cool slate-blue sheet with subtle sheen and hairline frost cracks."""
    img = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (42, 74, 102, 255))
    emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    px = img.load()
    epx = emis.load()
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            diag = (x + y) % 12
            grain = math.sin(x * 0.42 + y * 0.31)
            if x == 0 or y == 0:
                px[x, y] = (74, 122, 158, 255)
            elif x == TILE_SIZE - 1 or y == TILE_SIZE - 1:
                px[x, y] = (28, 50, 72, 255)
            elif diag == 2 and grain > 0.25:
                px[x, y] = (104, 158, 196, 255)
                epx[x, y] = (16, 34, 48, 255)
            elif diag == 3 and grain > 0.4:
                px[x, y] = (78, 128, 166, 255)
            elif grain < -0.45:
                px[x, y] = (34, 62, 88, 255)
            else:
                px[x, y] = (46, 80, 110, 255)
    d = ImageDraw.Draw(img)
    # Subtle crystalline hairline cracks and corner glint
    d.line([(4, 6), (9, 9), (12, 7)], fill=(122, 178, 214, 255))
    d.line([(15, 13), (19, 17)], fill=(108, 162, 198, 255))
    d.point([(5, 4), (6, 4), (17, 19)], fill=(154, 206, 236, 255))
    return img, emis


def paint_pit_tile(spiked: bool = False, hole: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis = paint_flagstone_floor(dark=False)
    d = ImageDraw.Draw(img)
    d.ellipse([3, 4, 20, 19], fill=(10, 12, 18, 255), outline=(66, 76, 96, 255))
    d.ellipse([5, 6, 18, 17], fill=(5, 6, 10, 255))
    if hole:
        d.ellipse([7, 8, 16, 15], fill=(2, 3, 6, 255))
    if spiked:
        for sx in (8, 12, 16):
            d.polygon([(sx - 2, 16), (sx, 9), (sx + 2, 16)], fill=(192, 204, 220, 255))
            d.line([(sx, 9), (sx, 15)], fill=(244, 236, 218, 255))
    return img, emis


def paint_portal_tile(is_tele: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis = paint_flagstone_floor(dark=False)
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(emis)
    outer = (178, 96, 238, 255) if not is_tele else (44, 228, 246, 255)
    inner = (242, 178, 255, 255) if not is_tele else (172, 248, 255, 255)
    d.ellipse([3, 3, 20, 20], outline=outer, width=2)
    d.ellipse([7, 7, 16, 16], fill=outer, outline=inner)
    d.ellipse([10, 10, 13, 13], fill=(255, 255, 255, 255))
    ed.ellipse([4, 4, 19, 19], outline=outer, width=2)
    ed.ellipse([7, 7, 16, 16], fill=inner)
    return img, emis


def maybe_paint_bespoke_terrain(name: str) -> tuple[Image.Image, Image.Image] | None:
    low = name.lower().strip()
    if low in ("unexplored", "nothing"):
        return Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (8, 10, 16, 255)), Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    if low == "stone":
        return Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (12, 15, 23, 255)), Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    if low == "floor of a room":
        return paint_flagstone_floor(dark=False, corridor=False)
    if low == "dark part of a room":
        return paint_flagstone_floor(dark=True, corridor=False)
    if low == "engraving in a room":
        return paint_flagstone_floor(dark=False, corridor=False, engraved=True)
    if low == "corridor":
        return paint_flagstone_floor(dark=True, corridor=True)
    if low == "lit corridor":
        return paint_flagstone_floor(dark=False, corridor=True)
    if low == "engraving in a corridor":
        return paint_flagstone_floor(dark=False, corridor=True, engraved=True)

    # All 5 biome wall sets (55 tiles!)
    for biome in BIOME_WALL_STYLES:
        prefix = f"{biome} walls "
        if low.startswith(prefix):
            conn = low[len(prefix):]
            if conn in WALL_CONN_MAP:
                return paint_wall_tile(biome, conn)

    if low == "no door":
        return paint_door_tile(vertical=False, is_open=True, no_door=True)
    if low == "vertical open door":
        return paint_door_tile(vertical=True, is_open=True)
    if low == "horizontal open door":
        return paint_door_tile(vertical=False, is_open=True)
    if low == "vertical closed door":
        return paint_door_tile(vertical=True, is_open=False)
    if low == "horizontal closed door":
        return paint_door_tile(vertical=False, is_open=False)

    if low == "staircase up":
        return paint_stairs_tile(is_up=True, is_branch=False)
    if low == "staircase down":
        return paint_stairs_tile(is_up=False, is_branch=False)
    if low == "branch staircase up":
        return paint_stairs_tile(is_up=True, is_branch=True)
    if low == "branch staircase down":
        return paint_stairs_tile(is_up=False, is_branch=True)

    if low == "fountain":
        return paint_fountain_tile()
    if low.endswith(" altar"):
        return paint_altar_tile(low)
    if low in ("molten lava", "wall of lava"):
        return paint_lava_tile()
    if low == "water":
        return paint_water_tile(is_pool=False)
    if low == "pool":
        return paint_water_tile(is_pool=True)
    if low == "ice":
        return paint_ice_tile()
    if low == "pit":
        return paint_pit_tile(spiked=False, hole=False)
    if low == "spiked pit":
        return paint_pit_tile(spiked=True, hole=False)
    if low == "hole":
        return paint_pit_tile(spiked=False, hole=True)
    if low == "magic portal":
        return paint_portal_tile(is_tele=False)
    if low in ("teleportation trap", "level teleporter"):
        return paint_portal_tile(is_tele=True)

    return None


# =========================================================================
# Edge-Shaded, Ground-Shadowed 24x24 Sprite Upscaler (Monsters & Objects)
# =========================================================================

GLOW_OBJECT_KEYWORDS = (
    "potion", "scroll", "wand", "ring", "amulet", "gem", "diamond", "ruby",
    "emerald", "sapphire", "opal", "lantern", "lamp", "candle", "orb",
    "crystal ball", "candelabrum", "spellbook", "gold", "crown", "dragon scale",
)

GLOW_MONSTER_KEYWORDS = (
    "dragon", "lich", "elemental", "vortex", "sphere", "floating eye",
    "demon", "balrog", "angel", "archon", "priest", "wraith", "ghost",
    "shade", "light", "flame", "fire", "electric", "djinn", "wizard",
)


def scale2x_epx(img: Image.Image) -> Image.Image:
    """Clean 2x EPX / Scale2x pixel-art upscaler that preserves sharp edges
    and eliminates stair-step mixels without blurring colors."""
    w, h = img.size
    src = img.load()
    out = Image.new("RGBA", (w * 2, h * 2), (0, 0, 0, 0))
    dst = out.load()
    for y in range(h):
        for x in range(w):
            p = src[x, y]
            a = src[x, y - 1] if y > 0 else (0, 0, 0, 0)
            b = src[x + 1, y] if x + 1 < w else (0, 0, 0, 0)
            c = src[x - 1, y] if x > 0 else (0, 0, 0, 0)
            d = src[x, y + 1] if y + 1 < h else (0, 0, 0, 0)
            p1 = a if (c == a and c != d and a != b) else p
            p2 = b if (a == b and a != c and b != d) else p
            p3 = c if (d == c and d != b and c != a) else p
            p4 = d if (b == d and b != a and d != c) else p
            dst[x * 2, y * 2] = p1
            dst[x * 2 + 1, y * 2] = p2
            dst[x * 2, y * 2 + 1] = p3
            dst[x * 2 + 1, y * 2 + 1] = p4
    return out


def build_24x24_tile(
    global_id: int,
    rows: list[list[tuple[int, int, int]]],
    sheet: str,
    name: str,
    has_emitter: bool,
) -> tuple[Image.Image, Image.Image, bool]:
    low = name.lower()

    # 1. Use bespoke hand-crafted 24x24 pixel-art tiles for core dungeon architecture!
    if sheet == "other":
        bespoke = maybe_paint_bespoke_terrain(name)
        if bespoke is not None:
            return bespoke[0], bespoke[1], True

    # 2. Use bespoke native 24x24 Style 4A/4B sprites for all 13 hero roles, pets,
    #    high-frequency & boss monsters, and core dungeon items!
    if sheet in ("monsters", "objects"):
        bespoke_sp = maybe_paint_bespoke_sprite(global_id, sheet, name)
        if bespoke_sp is not None:
            return bespoke_sp[0], bespoke_sp[1], True

    h = len(rows)
    w = len(rows[0]) if h else 16
    src_diff = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    src_emis = Image.new("RGBA", (w, h), (0, 0, 0, 0))

    is_opaque_terrain = sheet == "other" and not any(
        k in low for k in ("zap", "beam", "boom", "shield", "cloud", "explosion", "warning", "valid position", "swallow")
    )
    should_glow = has_emitter or (
        (sheet == "objects" and any(k in low for k in GLOW_OBJECT_KEYWORDS))
        or (sheet == "monsters" and any(k in low for k in GLOW_MONSTER_KEYWORDS))
        or (sheet == "other" and any(k in low for k in ("zap", "explosion", "lava", "fountain", "portal", "flash")))
    )

    for y in range(h):
        for x in range(w):
            r, g, b = rows[y][x]
            if not is_opaque_terrain and (r, g, b) in NH_BG_COLORS:
                continue
            if is_opaque_terrain and (r, g, b) in NH_BG_COLORS:
                pr, pg, pb = (28, 34, 48)
            else:
                pr, pg, pb = nearest_palette_rgb(r, g, b)

            src_diff.putpixel((x, y), (pr, pg, pb, 255))

            lum = 0.299 * pr + 0.587 * pg + 0.114 * pb
            sat = max(pr, pg, pb) - min(pr, pg, pb)
            if should_glow and sat >= 75 and lum >= 100:
                src_emis.putpixel((x, y), (pr, pg, pb, 255))

    if is_opaque_terrain:
        out_diff = src_diff.resize((TILE_SIZE, TILE_SIZE), Image.Resampling.NEAREST)
        out_emis = src_emis.resize((TILE_SIZE, TILE_SIZE), Image.Resampling.NEAREST)
        return out_diff, out_emis, False

    # Apply subtle top-left directional highlight & bottom-right depth shade on 16x16 source
    if sheet in ("monsters", "objects"):
        spx = src_diff.load()
        shaded = src_diff.copy()
        dpx = shaded.load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = spx[x, y]
                if a == 0:
                    continue
                top_open = (y == 0) or (spx[x, y - 1][3] == 0)
                bot_open = (y == h - 1) or (spx[x, y + 1][3] == 0)
                if top_open:
                    nr, ng, nb = clamp_rgb(r * 1.14 + 10, g * 1.12 + 8, b * 1.08 + 6)
                    dpx[x, y] = (nr, ng, nb, 255)
                elif bot_open:
                    nr, ng, nb = clamp_rgb(r * 0.78, g * 0.80, b * 0.86)
                    dpx[x, y] = (nr, ng, nb, 255)
        src_diff = shaded

    # EPX 2x -> crisp box/nearest resize to 20x20 centered in 24x24 (clean diagonals, zero mud!)
    inner = 20 if sheet != "decals" else 22
    epx_d = scale2x_epx(src_diff)
    scaled_d = epx_d.resize((inner, inner), Image.Resampling.NEAREST)
    scaled_e = scale2x_epx(src_emis).resize((inner, inner), Image.Resampling.NEAREST)

    out_diff = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    out_emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))

    # Ground contact shadow ellipse underneath monsters & objects so sprites feel planted on flagstones!
    if sheet in ("monsters", "objects"):
        sd = ImageDraw.Draw(out_diff)
        if sheet == "monsters":
            sd.ellipse([4, 18, 19, 23], fill=(6, 8, 14, 132))
        else:
            sd.ellipse([6, 18, 17, 22], fill=(6, 8, 14, 110))

    ox = (TILE_SIZE - inner) // 2
    oy = max(1, (TILE_SIZE - inner) // 2 - (1 if sheet == "monsters" else 0))
    out_diff.paste(scaled_d, (ox, oy), scaled_d)
    out_emis.paste(scaled_e, (ox, oy), scaled_e)

    # Crisp 1px dark obsidian silhouette outline (around opaque sprite pixels only, preserving shadow alpha)
    if sheet in ("monsters", "objects"):
        px = out_diff.load()
        outline_pts = []
        for y in range(TILE_SIZE):
            for x in range(TILE_SIZE):
                if px[x, y][3] < 200:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < TILE_SIZE and 0 <= ny < TILE_SIZE and px[nx, ny][3] >= 220:
                            outline_pts.append((x, y))
                            break
        for x, y in outline_pts:
            px[x, y] = OUTLINE_RGB

    return out_diff, out_emis, False


def paste_with_extruded_pad(atlas: Image.Image, tile: Image.Image, gx: int, gy: int) -> None:
    x0 = gx * STRIDE + PAD
    y0 = gy * STRIDE + PAD
    atlas.paste(tile, (x0, y0))
    top = tile.crop((0, 0, TILE_SIZE, 1))
    bot = tile.crop((0, TILE_SIZE - 1, TILE_SIZE, TILE_SIZE))
    left = tile.crop((0, 0, 1, TILE_SIZE))
    right = tile.crop((TILE_SIZE - 1, 0, TILE_SIZE, TILE_SIZE))
    for p in range(1, PAD + 1):
        atlas.paste(top, (x0, y0 - p))
        atlas.paste(bot, (x0, y0 + TILE_SIZE - 1 + p))
        atlas.paste(left, (x0 - p, y0))
        atlas.paste(right, (x0 + TILE_SIZE - 1 + p, y0))


def main() -> int:
    manifest = json.loads(MANIFEST_PATH.read_text())
    emitters_by_id = {
        t["global_tile_id"]: t["light_emitter"]
        for t in manifest["tiles"]
        if t.get("light_emitter")
    }
    names_by_id = {t["global_tile_id"]: t["name"] for t in manifest["tiles"]}

    sheets = [
        ("monsters", UPSTREAM / "monsters.txt"),
        ("objects", UPSTREAM / "objects.txt"),
        ("other", UPSTREAM / "other.txt"),
        ("decals", UPSTREAM / "decals.txt"),
    ]

    atlas_diff = Image.new("RGBA", (ATLAS_SIZE, ATLAS_SIZE), (0, 0, 0, 0))
    atlas_emis = Image.new("RGBA", (ATLAS_SIZE, ATLAS_SIZE), (0, 0, 0, 0))

    tile_entries = []
    global_id = 0
    bespoke_counts = {"monsters": 0, "objects": 0, "other": 0, "decals": 0}
    for sheet_name, txt_path in sheets:
        parsed = parse_nh_tile_txt(txt_path)
        for _local_idx, name, rows in parsed:
            gx = global_id % COLS
            gy = global_id // COLS
            emitter = emitters_by_id.get(global_id)
            canonical_name = names_by_id.get(global_id, name)
            t_diff, t_emis, is_bespoke = build_24x24_tile(global_id, rows, sheet_name, name, emitter is not None)
            if is_bespoke:
                bespoke_counts[sheet_name] += 1
            paste_with_extruded_pad(atlas_diff, t_diff, gx, gy)
            paste_with_extruded_pad(atlas_emis, t_emis, gx, gy)
            tile_entries.append(
                {
                    "id": global_id,
                    "x": gx * STRIDE + PAD,
                    "y": gy * STRIDE + PAD,
                    "sheet": sheet_name,
                    "name": canonical_name,
                    "light": emitter,
                }
            )
            global_id += 1

    # Pack native 24x24 architectural variants (cracked/mossy/pebbly flagstones, cracked/grated/torch walls)
    # into slots global_id..global_id+6 inside the same 2048x2048 atlas without altering tileCount (1522).
    extra_slot = global_id

    def pack_extra(diff_img: Image.Image, emis_img: Image.Image) -> dict[str, int]:
        nonlocal extra_slot
        gx = extra_slot % COLS
        gy = extra_slot // COLS
        paste_with_extruded_pad(atlas_diff, diff_img, gx, gy)
        paste_with_extruded_pad(atlas_emis, emis_img, gx, gy)
        pos = {"x": gx * STRIDE + PAD, "y": gy * STRIDE + PAD}
        extra_slot += 1
        return pos

    floor_clean_entry = next((t for t in tile_entries if t["name"].lower() == "floor of a room"), None)
    wall_horiz_entry = next((t for t in tile_entries if t["name"].lower() == "main walls horizontal"), None)
    floor_clean_pos = (
        {"x": floor_clean_entry["x"], "y": floor_clean_entry["y"]}
        if floor_clean_entry
        else pack_extra(*paint_flagstone_floor())
    )
    wall_plain_pos = (
        {"x": wall_horiz_entry["x"], "y": wall_horiz_entry["y"]}
        if wall_horiz_entry
        else pack_extra(*paint_wall_tile("main", "horizontal"))
    )
    variants_meta = {
        "floors": [
            floor_clean_pos,
            pack_extra(*paint_flagstone_variant("cracked")),
            pack_extra(*paint_flagstone_variant("mossy")),
            pack_extra(*paint_flagstone_variant("pebbly")),
        ],
        "walls": [
            wall_plain_pos,
            pack_extra(*paint_north_wall_variant("cracked")),
            pack_extra(*paint_north_wall_variant("grate")),
        ],
        "wallTorch": pack_extra(*paint_north_wall_variant("torch")),
    }

    WEB_ASSETS.mkdir(parents=True, exist_ok=True)
    QA_DIR.mkdir(parents=True, exist_ok=True)

    diff_path = WEB_ASSETS / "atlas-diffuse.png"
    emis_path = WEB_ASSETS / "atlas-emissive.png"
    meta_path = WEB_ASSETS / "atlas.json"

    atlas_diff.save(diff_path, optimize=True)
    atlas_emis.save(emis_path, optimize=True)

    atlas_meta = {
        "version": "5.0.1-shadercore-v4-24px",
        "atlasWidth": ATLAS_SIZE,
        "atlasHeight": ATLAS_SIZE,
        "tileSize": TILE_SIZE,
        "pad": PAD,
        "stride": STRIDE,
        "cols": COLS,
        "tileCount": global_id,
        "decalOffset": 789 + 483 + 243,
        "bespokeCounts": bespoke_counts,
        "variants": variants_meta,
        "tiles": tile_entries,
    }
    meta_path.write_text(json.dumps(atlas_meta))

    # Build a crisp 3x zoomed QA contact sheet showing native 24x24 heroes, pets, monsters, items, and terrain
    sample_ids = [
        699, 700, 684, 692, 694, 678, 32, 68,
        122, 20, 58, 92, 130, 132, 1088, 1094,
        1114, 1158, 1201, 1221, 977, 1018, 843, 949,
        1272 + 13, 1272 + 16, 1272 + 25, 1272 + 26, 1272 + 34, 1272 + 41, 1272 + 19, 1272 + 22,
    ]
    qa_cols = 8
    qa_rows = math.ceil(len(sample_ids) / qa_cols)
    cell = TILE_SIZE * 3 + 8
    qa = Image.new("RGBA", (qa_cols * cell + 8, qa_rows * cell + 8), (18, 22, 32, 255))
    for i, tid in enumerate(sample_ids):
        t = tile_entries[tid]
        crop = atlas_diff.crop((t["x"], t["y"], t["x"] + TILE_SIZE, t["y"] + TILE_SIZE))
        big = crop.resize((TILE_SIZE * 3, TILE_SIZE * 3), Image.Resampling.NEAREST)
        cx = (i % qa_cols) * cell + 8
        cy = (i // qa_cols) * cell + 8
        qa.paste(big, (cx, cy), big)
    qa.save(QA_DIR / "bootstrap-preview.png")

    total_bespoke = sum(bespoke_counts.values())
    print(
        f"Built Native 24x24 Shader-Core Atlas v4: {global_id} tiles ({total_bespoke} bespoke 24x24 + 6 architectural variants: "
        f"monsters={bespoke_counts['monsters']}, objects={bespoke_counts['objects']}, other={bespoke_counts['other']}) -> "
        f"{diff_path.name} ({diff_path.stat().st_size // 1024} KB), "
        f"{emis_path.name} ({emis_path.stat().st_size // 1024} KB), "
        f"{meta_path.name} ({meta_path.stat().st_size // 1024} KB)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
