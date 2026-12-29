#!/usr/bin/env python3
"""Generate the Day-1 palette-remapped 1,522-slot Bootstrap GPU Atlas (24x24 tiles)
directly from upstream NetHack 5.0.1 win/share/{monsters,objects,other,decals}.txt.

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
import sys
from PIL import Image

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
UPSTREAM = REPO_ROOT / "upstream" / "nethack" / "win" / "share"
MANIFEST_PATH = REPO_ROOT / "assets" / "manifest" / "nethack-5.0.1-catalog.json"
WEB_ASSETS = REPO_ROOT / "web" / "public" / "assets"
QA_DIR = REPO_ROOT / "assets" / "qa"

TILE_SIZE = 24
PAD = 2
STRIDE = TILE_SIZE + PAD * 2  # 28 px per cell -> 73 cols fit in 2048
ATLAS_SIZE = 2048
COLS = ATLAS_SIZE // STRIDE  # 73 cols -> 73 * 21 = 1533 >= 1522 tiles!

# NetHack's default tile background color (steel teal) treated as transparent
# on foreground sheets (monsters, objects, decals)
NH_BG_COLORS = {(71, 108, 108), (72, 108, 108)}

# Curated 32-color dark fantasy master palette matching Style 4A / 4B concepts
MASTER_PALETTE = [
    (8, 10, 15),      # 00 deep obsidian
    (17, 21, 31),     # 01 dark shadow slate
    (31, 38, 54),     # 02 shadow stone
    (52, 64, 85),     # 03 cool dungeon stone
    (83, 94, 112),    # 04 lit slate gray
    (128, 138, 152),  # 05 mid steel
    (184, 194, 206),  # 06 bright silver
    (240, 232, 214),  # 07 bone / parchment highlight
    (54, 41, 32),     # 08 dark wood / earth
    (94, 67, 47),     # 09 warm leather / timber
    (138, 98, 66),    # 10 light wood / fur
    (186, 140, 96),   # 11 tan / skin / sand
    (224, 184, 138),  # 12 warm parchment / pale skin
    (102, 24, 34),    # 13 dark crimson
    (178, 38, 56),    # 14 blood red
    (236, 62, 84),    # 15 ruby glow
    (255, 118, 136),  # 16 rose highlight
    (148, 68, 22),    # 17 burnt ember
    (224, 118, 34),   # 18 flame orange
    (255, 178, 56),   # 19 amber torch gold
    (255, 226, 112),  # 20 bright gold
    (26, 74, 42),     # 21 deep moss
    (46, 128, 62),    # 22 goblin green
    (88, 196, 92),    # 23 vibrant leaf / venom
    (162, 238, 122),  # 24 acid lime
    (20, 66, 92),     # 25 deep water teal
    (28, 126, 156),   # 26 dungeon water
    (44, 218, 236),   # 27 arcane fountain cyan
    (148, 244, 255),  # 28 frost highlight
    (42, 48, 118),    # 29 midnight indigo
    (86, 76, 176),    # 30 arcane violet
    (168, 92, 224),   # 31 magic magenta
]

OUTLINE_RGB = (11, 13, 20, 255)


def nearest_palette_rgb(r: int, g: int, b: int) -> tuple[int, int, int]:
    best = MASTER_PALETTE[0]
    best_d = 1e18
    for pr, pg, pb in MASTER_PALETTE:
        # Weighted perceptual distance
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


def build_24x24_tile(
    rows: list[list[tuple[int, int, int]]],
    sheet: str,
    name: str,
    has_emitter: bool,
) -> tuple[Image.Image, Image.Image]:
    h = len(rows)
    w = len(rows[0]) if h else 16
    src_diff = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    src_emis = Image.new("RGBA", (w, h), (0, 0, 0, 0))

    low = name.lower()
    is_opaque_terrain = sheet == "other" and not any(
        k in low for k in ("zap", "beam", "boom", "shield", "cloud", "explosion", "warning", "valid position", "swallow")
    )
    is_void = sheet == "other" and low in ("unexplored", "nothing")

    for y in range(h):
        for x in range(w):
            r, g, b = rows[y][x]
            if is_void:
                src_diff.putpixel((x, y), (8, 10, 15, 255))
                continue

            if not is_opaque_terrain and (r, g, b) in NH_BG_COLORS:
                continue

            if is_opaque_terrain and (r, g, b) in NH_BG_COLORS:
                # Subtle dark dungeon flagstone tone instead of harsh teal
                if "dark part" in low or "corridor" in low:
                    pr, pg, pb = (22, 27, 38)
                elif "floor" in low:
                    pr, pg, pb = (38, 43, 54)
                elif "stone" in low:
                    pr, pg, pb = (15, 19, 28)
                else:
                    pr, pg, pb = (30, 36, 48)
            else:
                pr, pg, pb = nearest_palette_rgb(r, g, b)
                # Slightly tone down bright floor grays so foreground pops cleanly
                if sheet == "other" and ("floor" in low or "corridor" in low) and pr > 110:
                    pr, pg, pb = (58, 64, 78)

            src_diff.putpixel((x, y), (pr, pg, pb, 255))

            # Isolate bright magical/glowing pixels for the emissive bloom mask
            lum = 0.299 * pr + 0.587 * pg + 0.114 * pb
            sat = max(pr, pg, pb) - min(pr, pg, pb)
            if (has_emitter and sat >= 85 and lum >= 95) or (
                sheet == "other" and any(k in low for k in ("zap", "explosion", "lava", "fountain", "portal", "flash")) and sat >= 70 and lum >= 90
            ):
                src_emis.putpixel((x, y), (pr, pg, pb, 255))

    if is_opaque_terrain:
        # Full-bleed crisp nearest-neighbor scale 16 -> 24
        out_diff = src_diff.resize((TILE_SIZE, TILE_SIZE), Image.Resampling.NEAREST)
        out_emis = src_emis.resize((TILE_SIZE, TILE_SIZE), Image.Resampling.NEAREST)
        return out_diff, out_emis

    # Foreground sprite (monsters, objects, FX, decals): scale to 20x20 centered in 24x24
    # and add a crisp 1px dark obsidian outline for Style 4A/4B silhouette readability!
    inner = 20 if sheet != "decals" else 22
    scaled_d = src_diff.resize((inner, inner), Image.Resampling.NEAREST)
    scaled_e = src_emis.resize((inner, inner), Image.Resampling.NEAREST)

    out_diff = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    out_emis = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    ox = (TILE_SIZE - inner) // 2
    oy = (TILE_SIZE - inner) // 2
    out_diff.paste(scaled_d, (ox, oy), scaled_d)
    out_emis.paste(scaled_e, (ox, oy), scaled_e)

    if sheet in ("monsters", "objects"):
        px = out_diff.load()
        outline_pts = []
        for y in range(TILE_SIZE):
            for x in range(TILE_SIZE):
                if px[x, y][3] == 0:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < TILE_SIZE and 0 <= ny < TILE_SIZE and px[nx, ny][3] > 0:
                            outline_pts.append((x, y))
                            break
        for x, y in outline_pts:
            px[x, y] = OUTLINE_RGB

    return out_diff, out_emis


def paste_with_extruded_pad(atlas: Image.Image, tile: Image.Image, gx: int, gy: int) -> None:
    x0 = gx * STRIDE + PAD
    y0 = gy * STRIDE + PAD
    atlas.paste(tile, (x0, y0))
    # Extrude 2px border on all 4 edges to prevent WebGL bleed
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
    for sheet_name, txt_path in sheets:
        parsed = parse_nh_tile_txt(txt_path)
        for _local_idx, name, rows in parsed:
            gx = global_id % COLS
            gy = global_id // COLS
            emitter = emitters_by_id.get(global_id)
            t_diff, t_emis = build_24x24_tile(rows, sheet_name, name, emitter is not None)
            paste_with_extruded_pad(atlas_diff, t_diff, gx, gy)
            paste_with_extruded_pad(atlas_emis, t_emis, gx, gy)
            tile_entries.append(
                {
                    "id": global_id,
                    "x": gx * STRIDE + PAD,
                    "y": gy * STRIDE + PAD,
                    "sheet": sheet_name,
                    "name": names_by_id.get(global_id, name),
                    "light": emitter,
                }
            )
            global_id += 1

    WEB_ASSETS.mkdir(parents=True, exist_ok=True)
    QA_DIR.mkdir(parents=True, exist_ok=True)

    diff_path = WEB_ASSETS / "atlas-diffuse.png"
    emis_path = WEB_ASSETS / "atlas-emissive.png"
    meta_path = WEB_ASSETS / "atlas.json"

    atlas_diff.save(diff_path, optimize=True)
    atlas_emis.save(emis_path, optimize=True)

    atlas_meta = {
        "version": "5.0.1-bootstrap-v1",
        "atlasWidth": ATLAS_SIZE,
        "atlasHeight": ATLAS_SIZE,
        "tileSize": TILE_SIZE,
        "pad": PAD,
        "stride": STRIDE,
        "cols": COLS,
        "tileCount": global_id,
        "decalOffset": 789 + 483 + 243,
        "tiles": tile_entries,
    }
    meta_path.write_text(json.dumps(atlas_meta))

    # Build a crisp 3x zoomed QA contact sheet showing iconic Level 1 tiles
    sample_ids = [
        699, 68, 69, 44, 48, 22, 16, 0,       # Valkyrie, little dog, kobold, floating eye, gelatinous cube, giant ant
        789 + 440, 789 + 299, 789 + 325, 789 + 16, 789 + 152, 789 + 215, 789 + 267, 789 + 412,  # gold, ruby potion, scroll, dagger, shield, amulet, corpse, wand
        1272 + 1, 1272 + 2, 1272 + 13, 1272 + 15, 1272 + 19, 1272 + 25, 1272 + 26, 1272 + 41,   # walls, doors, floor, stairs, fountain
        1272 + 34, 1272 + 40, 1272 + 44, 1272 + 63, 1272 + 69, 1272 + 82, 1272 + 173, 1515 + 1, # altar, sink, lava, pit, portal, fire zap, explosion, pet heart
    ]
    qa_cols = 8
    qa_rows = math.ceil(len(sample_ids) / qa_cols)
    cell = TILE_SIZE * 3 + 8
    qa = Image.new("RGBA", (qa_cols * cell + 8, qa_rows * cell + 8), (16, 20, 30, 255))
    for i, tid in enumerate(sample_ids):
        t = tile_entries[tid]
        crop = atlas_diff.crop((t["x"], t["y"], t["x"] + TILE_SIZE, t["y"] + TILE_SIZE))
        big = crop.resize((TILE_SIZE * 3, TILE_SIZE * 3), Image.Resampling.NEAREST)
        cx = (i % qa_cols) * cell + 8
        cy = (i // qa_cols) * cell + 8
        qa.paste(big, (cx, cy), big)
    qa.save(QA_DIR / "bootstrap-preview.png")

    print(
        f"Built Bootstrap Atlas: {global_id} tiles -> "
        f"{diff_path.name} ({diff_path.stat().st_size // 1024} KB), "
        f"{emis_path.name} ({emis_path.stat().st_size // 1024} KB), "
        f"{meta_path.name} ({meta_path.stat().st_size // 1024} KB)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
