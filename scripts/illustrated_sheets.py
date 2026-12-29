#!/usr/bin/env python3
"""Style 4A/4B illustrated 48x48 pixel-art sprite sheet extractor and slot mapper.

Slices the 4 curated 4x4 illustrated sprite sheets under assets/sheets/:
  - dungeon_tileset_4x4.jpg  (floors, walls, grates, corridor, doors, stairs, fountain, altar, wall torch, bars)
  - heroes_pets_4x4.jpg      (all 13 playable roles + little dog, kitten, pony)
  - monsters_4x4.jpg         (16 iconic dungeon monsters & bosses)
  - items_4x4.jpg            (16 iconic weapons, armor, potions, scrolls, spellbook, wand, ring, amulet, food, lantern, chest, gold, key)

Produces clean 48x48 RGBA diffuse + emissive pairs with border flood-fill alpha
extraction, zero white halo fringe, grounded contact shadows, and tailored
hue-shifted variants for potions, dragons, and dungeon wall biomes.
"""

from __future__ import annotations

from collections import deque
import colorsys
import pathlib
import re
from PIL import Image, ImageDraw, ImageEnhance

TILE_SIZE = 48
REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
SHEETS_DIR = REPO_ROOT / "assets" / "sheets"


def _find_non_gutter_spans(img: Image.Image, axis: int, expected: int = 4) -> list[tuple[int, int]]:
    """Detect the 4 non-gutter tile intervals along X (axis=0) or Y (axis=1)."""
    rgb = img.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    length = w if axis == 0 else h
    other = h if axis == 0 else w

    # Compute mean brightness for every column/row
    means: list[float] = []
    step = max(1, other // 64)
    for i in range(length):
        s = 0.0
        n = 0
        for j in range(0, other, step):
            r, g, b = px[i, j] if axis == 0 else px[j, i]
            s += (r + g + b) / 3.0
            n += 1
        means.append(s / max(1, n))

    # Gutter lines are noticeably darker than stone tiles (mean < 42)
    threshold = 44.0
    spans: list[tuple[int, int]] = []
    in_span = False
    start = 0
    for i, m in enumerate(means):
        if m >= threshold and not in_span:
            start = i
            in_span = True
        elif m < threshold and in_span:
            if i - start > length // 8:
                spans.append((start, i))
            in_span = False
    if in_span and length - start > length // 8:
        spans.append((start, length))

    if len(spans) == expected:
        # Trim 2px inside each detected edge to eliminate JPEG dark border bleed
        return [(a + 2, b - 2) for a, b in spans]

    # Fallback: evenly divide with 4% inner trim
    cell = length / expected
    margin = int(cell * 0.04)
    return [(int(k * cell) + margin, int((k + 1) * cell) - margin) for k in range(expected)]


def _extract_full_tile(sheet: Image.Image, x0: int, y0: int, x1: int, y1: int) -> Image.Image:
    crop = sheet.crop((x0, y0, x1, y1)).convert("RGBA")
    return crop.resize((TILE_SIZE, TILE_SIZE), Image.Resampling.LANCZOS)


def _extract_white_bg_sprite(
    sheet: Image.Image,
    col: int,
    row: int,
    *,
    max_span: int = 42,
    halo_cyan: bool = False,
    clear_interior_white: bool = False,
    add_shadow: bool = True,
    shadow_width_ratio: float = 0.62,
) -> Image.Image:
    """Extract an isolated pixel-art sprite from a 4x4 pure-white-background sheet."""
    w, h = sheet.size
    cw = w // 4
    ch = h // 4
    cell = sheet.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch)).convert("RGBA")
    sw, sh = cell.size
    px = cell.load()

    def is_bg(r: int, g: int, b: int) -> bool:
        mn = min(r, g, b)
        mx = max(r, g, b)
        if mn >= 224:
            return True
        if mn >= 198 and (mx - mn) <= 28:
            return True
        if halo_cyan and g >= 205 and b >= 210 and r >= 168:
            return True
        return False

    # Flood-fill strictly from outer cell edges so interior white (eyes, wings, parchment) stays intact!
    visited = bytearray(sw * sh)
    q: deque[tuple[int, int]] = deque()
    for x in range(sw):
        for y in (0, sh - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                visited[y * sw + x] = 1
                q.append((x, y))
    for y in range(1, sh - 1):
        for x in (0, sw - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                visited[y * sw + x] = 1
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (0, 0, 0, 0)
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < sw and 0 <= ny < sh:
                idx = ny * sw + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    if clear_interior_white:
        # Remove enclosed pure-white background holes (e.g. ring band interior, key bow loops)
        for y in range(sh):
            for x in range(sw):
                r, g, b, a = px[x, y]
                if a > 0 and min(r, g, b) >= 234 and (max(r, g, b) - min(r, g, b)) <= 16:
                    px[x, y] = (0, 0, 0, 0)

    # Edge despill pass: clean 1-2px JPEG anti-aliased bright fringe touching transparent background
    for _pass in range(2):
        to_clear: list[tuple[int, int]] = []
        to_darken: list[tuple[int, int, int, int, int]] = []
        for y in range(1, sh - 1):
            for x in range(1, sw - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                touches_bg = (
                    px[x - 1, y][3] == 0
                    or px[x + 1, y][3] == 0
                    or px[x, y - 1][3] == 0
                    or px[x, y + 1][3] == 0
                )
                if not touches_bg:
                    continue
                lum = (r + g + b) / 3.0
                sat = max(r, g, b) - min(r, g, b)
                if (lum > 188 and sat < 45) or (halo_cyan and g > 195 and b > 200 and r > 155):
                    to_clear.append((x, y))
                elif lum > 115 and sat < 35:
                    # Snap light-gray AA edge against dark outline to crisp dark charcoal
                    to_darken.append((x, y, max(18, r // 3), max(16, g // 3), max(24, b // 3)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, nr, ng, nb in to_darken:
            px[x, y] = (nr, ng, nb, 255)

    # Tightly crop to opaque sprite bbox
    bbox = cell.getbbox()
    if not bbox:
        return Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    cropped = cell.crop(bbox)
    bw, bh = cropped.size
    scale = min(max_span / max(1, bw), max_span / max(1, bh))
    nw = max(1, int(round(bw * scale)))
    nh = max(1, int(round(bh * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    # Harden semi-transparent alpha halo on downscaled edge
    rpx = resized.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = rpx[x, y]
            if a < 72:
                rpx[x, y] = (0, 0, 0, 0)
            elif a < 215:
                # Blend translucent edge slightly darker so no bright halo appears on stone
                rpx[x, y] = (int(r * 0.72), int(g * 0.72), int(b * 0.76), min(255, int(a * 1.15)))

    out = Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0))
    ox = (TILE_SIZE - nw) // 2
    oy = TILE_SIZE - nh - 2 if add_shadow else (TILE_SIZE - nh) // 2
    oy = max(1, min(TILE_SIZE - nh - 1, oy))

    if add_shadow:
        sh_draw = ImageDraw.Draw(out)
        sw_ell = max(14, int(nw * shadow_width_ratio))
        sh_ell = max(5, int(TILE_SIZE * 0.14))
        sx0 = (TILE_SIZE - sw_ell) // 2
        sy0 = min(TILE_SIZE - sh_ell - 1, oy + nh - sh_ell // 2 - 1)
        sh_draw.ellipse((sx0, sy0, sx0 + sw_ell, sy0 + sh_ell), fill=(8, 10, 14, 118))

    out.alpha_composite(resized, (ox, oy))
    return out


def _extract_emissive(img: Image.Image, mode: str) -> Image.Image:
    """Extract crisp emissive glow regions for WebGL2 bloom pass."""
    emis = Image.new("RGBA", img.size, (0, 0, 0, 0))
    if mode == "none":
        return emis
    px = img.load()
    epx = emis.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 120:
                continue
            if mode == "cyan":
                if b >= 145 and g >= 135 and (b - r) >= 35:
                    epx[x, y] = (int(r * 0.4), int(g * 0.95), b, 220)
            elif mode == "amber":
                if r >= 185 and g >= 115 and (r - b) >= 55:
                    epx[x, y] = (r, int(g * 0.92), int(b * 0.55), 230)
            elif mode == "ruby":
                if r >= 175 and (r - g) >= 50 and (r - b) >= 45:
                    epx[x, y] = (r, int(g * 0.55), int(b * 0.6), 215)
            elif mode == "gold":
                if r >= 205 and g >= 165 and b <= 135:
                    epx[x, y] = (r, int(g * 0.88), int(b * 0.45), 185)
            elif mode == "emerald":
                if g >= 145 and (g - r) >= 35 and (g - b) >= 25:
                    epx[x, y] = (int(r * 0.5), g, int(b * 0.6), 195)
            elif mode == "magic":
                mx = max(r, g, b)
                mn = min(r, g, b)
                if mx >= 165 and (mx - mn) >= 65:
                    epx[x, y] = (r, g, b, 210)
    return emis


def _tint_rgb_multiply(img: Image.Image, mult: tuple[float, float, float]) -> Image.Image:
    out = img.copy()
    px = out.load()
    w, h = out.size
    mr, mg, mb = mult
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            px[x, y] = (
                min(255, max(0, int(r * mr))),
                min(255, max(0, int(g * mg))),
                min(255, max(0, int(b * mb))),
                a,
            )
    return out


def _recolor_hue(img: Image.Image, target_hue: float, sat_mult: float = 1.0, val_mult: float = 1.0) -> Image.Image:
    """Shift saturated pixels (glass liquid, scales, gems) to target_hue [0..1] while keeping dark outlines & highlights."""
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 40:
                continue
            h_old, s_old, v_old = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            if s_old > 0.28 and v_old > 0.22:
                nr, ng, nb = colorsys.hsv_to_rgb(
                    target_hue,
                    min(1.0, s_old * sat_mult),
                    min(1.0, v_old * val_mult),
                )
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return out


def _make_wall_direction_variant(base_wall: Image.Image, name_low: str) -> Image.Image:
    """Add subtle directional stone bevels to base stone wall without hard black seams."""
    img = base_wall.copy()
    draw = ImageDraw.Draw(img, "RGBA")
    if "vertical" in name_low:
        draw.rectangle((0, 0, 2, TILE_SIZE - 1), fill=(12, 14, 20, 65))
        draw.rectangle((TILE_SIZE - 3, 0, TILE_SIZE - 1, TILE_SIZE - 1), fill=(10, 12, 18, 75))
    elif "horizontal" in name_low:
        draw.rectangle((0, 0, TILE_SIZE - 1, 1), fill=(195, 190, 176, 36))
    elif "tlcorn" in name_low:
        draw.rectangle((0, 0, 2, TILE_SIZE - 1), fill=(12, 14, 20, 58))
        draw.rectangle((0, 0, TILE_SIZE - 1, 1), fill=(195, 190, 176, 34))
    elif "trcorn" in name_low:
        draw.rectangle((TILE_SIZE - 3, 0, TILE_SIZE - 1, TILE_SIZE - 1), fill=(10, 12, 18, 68))
        draw.rectangle((0, 0, TILE_SIZE - 1, 1), fill=(195, 190, 176, 34))
    return img


class IllustratedSheetBank:
    """Loaded and sliced 48x48 illustrated sprite bank from assets/sheets/."""

    def __init__(self) -> None:
        self.available = (
            (SHEETS_DIR / "dungeon_tileset_4x4.jpg").exists()
            and (SHEETS_DIR / "heroes_pets_4x4.jpg").exists()
            and (SHEETS_DIR / "monsters_4x4.jpg").exists()
            and (SHEETS_DIR / "items_4x4.jpg").exists()
        )
        self.tiles: dict[str, tuple[Image.Image, Image.Image]] = {}
        self.heroes: dict[str, tuple[Image.Image, Image.Image]] = {}
        self.monsters: dict[str, tuple[Image.Image, Image.Image]] = {}
        self.items: dict[str, tuple[Image.Image, Image.Image]] = {}
        if self.available:
            self._load_all()

    def _load_all(self) -> None:
        # 1. Dungeon tileset (4x4 full-bleed tiles with thin dark gutters)
        d_img = Image.open(SHEETS_DIR / "dungeon_tileset_4x4.jpg")
        xs = _find_non_gutter_spans(d_img, axis=0, expected=4)
        ys = _find_non_gutter_spans(d_img, axis=1, expected=4)
        d_layout = [
            [("floor_clean", "none"), ("floor_cracked", "none"), ("floor_mossy", "none"), ("floor_pebbly", "none")],
            [("wall_plain", "none"), ("wall_cracked", "none"), ("wall_grate", "none"), ("corridor", "none")],
            [("door_closed", "none"), ("door_open", "none"), ("stairs_down", "none"), ("stairs_up", "amber")],
            [("fountain", "cyan"), ("altar", "amber"), ("wall_torch", "amber"), ("iron_bars", "none")],
        ]
        for r in range(4):
            for c in range(4):
                key, emode = d_layout[r][c]
                tile = _extract_full_tile(d_img, xs[c][0], ys[r][0], xs[c][1], ys[r][1])
                self.tiles[key] = (tile, _extract_emissive(tile, emode))

        # Slightly darker room floor variant for dark/unlit squares
        dark_floor = ImageEnhance.Brightness(self.tiles["floor_clean"][0]).enhance(0.76)
        self.tiles["floor_dark"] = (dark_floor, Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0)))

        # 2. Heroes & Pets (4x4 white background)
        h_img = Image.open(SHEETS_DIR / "heroes_pets_4x4.jpg")
        h_layout = [
            [("valkyrie", "none"), ("knight", "none"), ("wizard", "cyan"), ("rogue", "none")],
            [("barbarian", "none"), ("samurai", "none"), ("ranger", "none"), ("priest", "gold")],
            [("monk", "none"), ("archeologist", "none"), ("tourist", "none"), ("healer", "gold")],
            [("caveman", "none"), ("dog", "none"), ("kitten", "none"), ("pony", "none")],
        ]
        for r in range(4):
            for c in range(4):
                key, emode = h_layout[r][c]
                sp = _extract_white_bg_sprite(h_img, c, r, max_span=42, add_shadow=True)
                self.heroes[key] = (sp, _extract_emissive(sp, emode))

        # 3. Monsters (4x4 white background)
        m_img = Image.open(SHEETS_DIR / "monsters_4x4.jpg")
        m_layout = [
            [("kobold", "none", False, 40), ("newt", "none", False, 38), ("grid_bug", "cyan", False, 40), ("jackal", "none", False, 40)],
            [("rat", "none", False, 38), ("lichen", "emerald", False, 38), ("floating_eye", "cyan", True, 40), ("gnome", "none", False, 41)],
            [("dwarf", "none", False, 42), ("orc", "none", False, 43), ("shopkeeper", "none", False, 42), ("guard", "none", False, 43)],
            [("nymph", "emerald", False, 42), ("leprechaun", "gold", False, 41), ("mimic", "none", False, 41), ("red_dragon", "amber", False, 45)],
        ]
        for r in range(4):
            for c in range(4):
                key, emode, hcyan, span = m_layout[r][c]
                sp = _extract_white_bg_sprite(m_img, c, r, max_span=span, halo_cyan=hcyan, add_shadow=True)
                self.monsters[key] = (sp, _extract_emissive(sp, emode))

        # 4. Items (4x4 white background)
        i_img = Image.open(SHEETS_DIR / "items_4x4.jpg")
        i_layout = [
            [("long_sword", "none"), ("dagger", "none"), ("shield", "none"), ("helmet", "none")],
            [("potion_red", "ruby"), ("potion_blue", "cyan"), ("scroll", "none"), ("spellbook", "cyan")],
            [("wand", "cyan"), ("ring", "emerald"), ("amulet", "amber"), ("food", "none")],
            [("lantern", "amber"), ("chest", "none"), ("gold", "gold"), ("key", "gold")],
        ]
        for r in range(4):
            for c in range(4):
                key, emode = i_layout[r][c]
                sp = _extract_white_bg_sprite(
                    i_img,
                    c,
                    r,
                    max_span=39,
                    clear_interior_white=key in ("ring", "amulet", "key"),
                    add_shadow=True,
                    shadow_width_ratio=0.52,
                )
                self.items[key] = (sp, _extract_emissive(sp, emode))

    def lookup(self, sheet: str, name: str, global_id: int = -1) -> tuple[Image.Image, Image.Image] | None:
        if not self.available:
            return None
        low = name.lower().strip()

        if sheet == "other":
            return self._lookup_other(low)
        if sheet == "monsters":
            return self._lookup_monster(low)
        if sheet == "objects":
            return self._lookup_object(low, global_id)
        return None

    def _lookup_other(self, low: str) -> tuple[Image.Image, Image.Image] | None:
        if low in ("floor of a room", "engraving in a room"):
            return self.tiles["floor_clean"]
        if low == "dark part of a room":
            return self.tiles["floor_dark"]
        if low in ("corridor", "lit corridor", "engraving in a corridor"):
            return self.tiles["corridor"]
        if "closed door" in low:
            return self.tiles["door_closed"]
        if "open door" in low:
            return self.tiles["door_open"]
        if "staircase down" in low or "ladder down" in low:
            return self.tiles["stairs_down"]
        if "staircase up" in low or "ladder up" in low:
            return self.tiles["stairs_up"]
        if low == "fountain":
            return self.tiles["fountain"]
        if "altar" in low:
            base, emis = self.tiles["altar"]
            if "lawful" in low:
                return (_tint_rgb_multiply(base, (1.06, 1.06, 1.02)), emis)
            if "chaotic" in low:
                return (_tint_rgb_multiply(base, (1.08, 0.92, 0.95)), emis)
            return (base, emis)
        if low == "iron bars":
            return self.tiles["iron_bars"]
        if "walls " in low:
            base_wall = self.tiles["wall_plain"][0]
            if low.startswith("mines "):
                base_wall = _tint_rgb_multiply(base_wall, (1.08, 0.95, 0.80))
            elif low.startswith("gehennom "):
                base_wall = _tint_rgb_multiply(base_wall, (1.12, 0.78, 0.76))
            elif low.startswith("sokoban "):
                base_wall = _tint_rgb_multiply(base_wall, (0.88, 0.94, 1.06))
            elif low.startswith("knox "):
                base_wall = _tint_rgb_multiply(base_wall, (0.94, 0.96, 1.02))
            styled = _make_wall_direction_variant(base_wall, low)
            return (styled, Image.new("RGBA", (TILE_SIZE, TILE_SIZE), (0, 0, 0, 0)))
        return None

    def _lookup_monster(self, low: str) -> tuple[Image.Image, Image.Image] | None:
        base_name = low.split(",")[0].strip()

        # Hero Roles & Pets
        hero_map = [
            ("valkyrie", "valkyrie"),
            ("knight", "knight"),
            ("wizard", "wizard"),
            ("rogue", "rogue"),
            ("barbarian", "barbarian"),
            ("samurai", "samurai"),
            ("ranger", "ranger"),
            ("priest", "priest"),
            ("monk", "monk"),
            ("archeologist", "archeologist"),
            ("tourist", "tourist"),
            ("healer", "healer"),
            ("caveman", "caveman"),
            ("cavewoman", "caveman"),
        ]
        for token, key in hero_map:
            if base_name == token or base_name.endswith(f" {token}"):
                return self.heroes[key]

        if base_name in ("little dog", "dog", "large dog"):
            return self.heroes["dog"]
        if base_name in ("kitten", "housecat", "large cat"):
            return self.heroes["kitten"]
        if base_name in ("pony", "horse", "warhorse"):
            return self.heroes["pony"]

        # Iconic Dungeon Monsters
        if "kobold" in base_name:
            sp, em = self.monsters["kobold"]
            if "shaman" in base_name:
                return (_recolor_hue(sp, 0.76), _extract_emissive(_recolor_hue(sp, 0.76), "magic"))
            if "leader" in base_name or "lord" in base_name:
                return (_tint_rgb_multiply(sp, (1.06, 0.94, 0.88)), em)
            return (sp, em)
        if base_name == "newt":
            return self.monsters["newt"]
        if base_name == "grid bug":
            return self.monsters["grid_bug"]
        if "jackal" in base_name or base_name in ("fox", "coyote", "dingo"):
            return self.monsters["jackal"]
        if "rat" in base_name:
            return self.monsters["rat"]
        if base_name == "lichen":
            return self.monsters["lichen"]
        if base_name == "floating eye":
            return self.monsters["floating_eye"]
        if "gnome" in base_name:
            return self.monsters["gnome"]
        if "dwarf" in base_name:
            return self.monsters["dwarf"]
        if "orc" in base_name or "uruk-hai" in base_name or "goblin" in base_name or "hobgoblin" in base_name:
            sp, em = self.monsters["orc"]
            if "goblin" in base_name:
                return (_tint_rgb_multiply(sp, (0.94, 1.06, 0.92)), em)
            return (sp, em)
        if "shopkeeper" in base_name:
            return self.monsters["shopkeeper"]
        if base_name in ("watchman", "watch captain", "guard", "soldier", "sergeant", "lieutenant", "captain"):
            return self.monsters["guard"]
        if "nymph" in base_name:
            return self.monsters["nymph"]
        if "leprechaun" in base_name:
            return self.monsters["leprechaun"]
        if "mimic" in base_name:
            return self.monsters["mimic"]
        if "dragon" in base_name and "baby" not in base_name:
            base, em = self.monsters["red_dragon"]
            hue_map = {
                "red": None,
                "blue": 0.58,
                "green": 0.34,
                "yellow": 0.14,
                "orange": 0.08,
                "white": 0.55,
                "silver": 0.58,
                "gray": 0.62,
                "black": 0.72,
            }
            for cname, hue in hue_map.items():
                if cname in base_name:
                    if hue is None:
                        return (base, em)
                    if cname in ("white", "silver", "gray"):
                        tinted = _recolor_hue(base, hue, sat_mult=0.18, val_mult=1.12 if cname != "gray" else 0.92)
                        return (tinted, _extract_emissive(tinted, "cyan"))
                    if cname == "black":
                        tinted = _recolor_hue(base, hue, sat_mult=0.20, val_mult=0.58)
                        return (tinted, em)
                    tinted = _recolor_hue(base, hue)
                    return (tinted, _extract_emissive(tinted, "magic"))
            return (base, em)
        return None

    def _lookup_object(self, low: str, global_id: int = -1) -> tuple[Image.Image, Image.Image] | None:
        # Potions (global IDs 1088..1113 + generic 797, with vivid color-accurate hue shifting!)
        if global_id == 797 or (1088 <= global_id <= 1113) or "potion" in low or low.endswith(" water"):
            red_base, red_em = self.items["potion_red"]
            blue_base, blue_em = self.items["potion_blue"]
            if any(k in low for k in ("ruby", "red", "pink", "magenta", "purple-red")):
                return (red_base, red_em)
            if any(k in low for k in ("blue", "cyan", "clear", "water", "sky", "brilliant")):
                return (blue_base, blue_em)
            potion_hues = [
                (("emerald", "green"), 0.35, "emerald"),
                (("yellow", "golden", "amber"), 0.13, "gold"),
                (("orange", "brown"), 0.07, "amber"),
                (("violet", "puce", "swirly"), 0.78, "magic"),
                (("milky", "white", "cloudy", "smoky", "effervescent", "bubbly", "fizzy"), 0.56, "cyan"),
                (("black", "dark", "murky"), 0.72, "none"),
            ]
            for keys, hue, emode in potion_hues:
                if any(k in low for k in keys):
                    if emode == "cyan":
                        tinted = _recolor_hue(blue_base, hue, sat_mult=0.25, val_mult=1.08)
                    elif emode == "none":
                        tinted = _recolor_hue(blue_base, hue, sat_mult=0.25, val_mult=0.52)
                    else:
                        tinted = _recolor_hue(red_base, hue)
                    return (tinted, _extract_emissive(tinted, emode))
            return (red_base, red_em)

        # Scrolls (global IDs 1114..1157 + generic 798)
        if global_id == 798 or (1114 <= global_id <= 1157) or "scroll" in low:
            return self.items["scroll"]

        # Spellbooks (global IDs 1158..1200 + generic 799)
        if global_id == 799 or (1158 <= global_id <= 1200) or "spellbook" in low:
            sp, em = self.items["spellbook"]
            if any(k in low for k in ("red", "crimson", "scarlet", "pink", "magenta")):
                t = _recolor_hue(sp, 0.02)
                return (t, _extract_emissive(t, "ruby"))
            if any(k in low for k in ("green", "jade", "emerald", "turquoise")):
                t = _recolor_hue(sp, 0.36)
                return (t, _extract_emissive(t, "emerald"))
            if any(k in low for k in ("orange", "yellow", "ochre", "bronze", "copper", "gold")):
                t = _recolor_hue(sp, 0.11)
                return (t, _extract_emissive(t, "amber"))
            if any(k in low for k in ("violet", "purple", "indigo", "plum")):
                t = _recolor_hue(sp, 0.77)
                return (t, _extract_emissive(t, "magic"))
            return (sp, em)

        # Wands (global IDs 1201..1228 + generic 800)
        if global_id == 800 or (1201 <= global_id <= 1228) or "wand" in low:
            sp, em = self.items["wand"]
            if any(k in low for k in ("fire", "copper", "brass", "oak", "maple", "balsa", "gold")):
                t = _recolor_hue(sp, 0.08)
                return (t, _extract_emissive(t, "amber"))
            if any(k in low for k in ("death", "ebony", "obsidian", "onyx", "iron")):
                t = _recolor_hue(sp, 0.78)
                return (t, _extract_emissive(t, "magic"))
            return (sp, em)

        # Rings (global IDs 964..991 + generic 793)
        if global_id == 793 or (964 <= global_id <= 991) or ("ring" in low and "ring mail" not in low and "meat ring" not in low):
            sp, em = self.items["ring"]
            if any(k in low for k in ("ruby", "garnet", "coral", "agate", "red")):
                t = _recolor_hue(sp, 0.01)
                return (t, _extract_emissive(t, "ruby"))
            if any(k in low for k in ("sapphire", "moonstone", "opal", "silver", "steel", "pearl", "diamond")):
                t = _recolor_hue(sp, 0.56)
                return (t, _extract_emissive(t, "cyan"))
            return (sp, em)

        # Amulets (global IDs 992..1004 + generic 794)
        if global_id == 794 or (992 <= global_id <= 1004) or "amulet" in low:
            return self.items["amulet"]

        if global_id == 1229 or "gold piece" in low:
            return self.items["gold"]
        if global_id in (1012, 1013) or "skeleton key" in low or "master key" in low or "key" == low:
            return self.items["key"]
        if global_id in (1018, 1019, 1021) or "lantern" in low or "oil lamp" in low or "magic lamp" in low:
            return self.items["lantern"]
        if global_id in (1005, 1006, 1007) or "chest" in low or "large box" in low:
            return self.items["chest"]
        if any(k in low for k in ("food ration", "c-ration", "k-ration", "lembas", "cram ration", "gunyoki", "food")):
            return self.items["food"]
        if "dagger" in low or "athame" in low or "knife" in low:
            return self.items["dagger"]
        if "sword" in low or "katana" in low or "scimitar" in low or "tsurugi" in low or "blade" in low:
            return self.items["long_sword"]
        if "shield" in low:
            return self.items["shield"]
        if "helmet" in low or "helm" in low or "skull cap" in low:
            return self.items["helmet"]
        return None
