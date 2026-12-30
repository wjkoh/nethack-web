"""Bespoke native 24x24 Style 4A/4B dark-fantasy pixel-art sprite painters for
NetHack 5.0.1's highest-screen-time characters, pets, monsters, and items.

Imported by scripts/build_bootstrap_atlas.py. Every painter returns
(diffuse_24x24_rgba, emissive_24x24_rgba) with grounded contact shadows,
directional 3/4 shading, crisp 1px obsidian outlines, and tailored emissive masks.
"""

from __future__ import annotations

import re
from PIL import Image, ImageDraw

TILE = 24
OUTLINE = (10, 12, 19, 255)


def _has_word(low: str, *words: str) -> bool:
    return any(re.search(rf"\b{re.escape(w)}\b", low) is not None for w in words)


def _clamp(v: float) -> int:
    return max(0, min(255, int(round(v))))


def _tint(rgb: tuple[int, int, int], mul: float, add: int = 0) -> tuple[int, int, int, int]:
    return (_clamp(rgb[0] * mul + add), _clamp(rgb[1] * mul + add), _clamp(rgb[2] * mul + add), 255)


def _finalize(
    img: Image.Image,
    emis: Image.Image,
    shadow_box: tuple[int, int, int, int] = (5, 18, 18, 22),
    shadow_alpha: int = 128,
) -> tuple[Image.Image, Image.Image]:
    """Add crisp 1px obsidian outline and a soft contact shadow underneath."""
    px = img.load()
    outline_pts: list[tuple[int, int]] = []
    for y in range(TILE):
        for x in range(TILE):
            if px[x, y][3] < 200:
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < TILE and 0 <= ny < TILE and px[nx, ny][3] >= 220:
                        outline_pts.append((x, y))
                        break
    for x, y in outline_pts:
        px[x, y] = OUTLINE

    base = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    if shadow_alpha > 0:
        ImageDraw.Draw(base).ellipse(shadow_box, fill=(6, 8, 14, shadow_alpha))
    base.alpha_composite(img)
    return base, emis


def _new_pair() -> tuple[Image.Image, Image.Image, ImageDraw.ImageDraw, ImageDraw.ImageDraw]:
    img = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    emis = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    return img, emis, ImageDraw.Draw(img), ImageDraw.Draw(emis)


# =========================================================================
# 1. Playable Hero Roles (all 13 roles, male & female: IDs 676..701)
# =========================================================================

HERO_ROLE_SPECS: dict[str, dict] = {
    "valkyrie": {
        "hair": (244, 212, 92),
        "armor": (136, 152, 178),
        "trim": (228, 184, 72),
        "cloak": (176, 38, 56),
        "headgear": "winged_helm",
        "weapon": "spear",
        "shield": True,
    },
    "wizard": {
        "hair": (216, 218, 228),
        "armor": (58, 66, 156),
        "trim": (236, 192, 74),
        "cloak": (42, 46, 122),
        "headgear": "wizard_hat",
        "weapon": "staff",
        "glow": (68, 214, 248),
    },
    "knight": {
        "hair": (146, 102, 62),
        "armor": (174, 188, 206),
        "trim": (236, 196, 86),
        "cloak": (46, 98, 188),
        "headgear": "visored_helm",
        "weapon": "sword",
        "shield": True,
    },
    "rogue": {
        "hair": (54, 44, 42),
        "armor": (46, 52, 68),
        "trim": (152, 42, 62),
        "cloak": (32, 36, 48),
        "headgear": "hood",
        "weapon": "dagger",
    },
    "samurai": {
        "hair": (36, 34, 42),
        "armor": (172, 44, 54),
        "trim": (232, 188, 72),
        "cloak": (42, 48, 68),
        "headgear": "kabuto",
        "weapon": "katana",
    },
    "barbarian": {
        "hair": (166, 92, 44),
        "armor": (122, 82, 52),
        "trim": (196, 152, 92),
        "cloak": (92, 62, 40),
        "headgear": "horned_helm",
        "weapon": "axe",
    },
    "archeologist": {
        "hair": (118, 78, 46),
        "armor": (162, 134, 92),
        "trim": (106, 72, 44),
        "cloak": (126, 94, 58),
        "headgear": "fedora",
        "weapon": "whip",
    },
    "ranger": {
        "hair": (156, 112, 62),
        "armor": (46, 118, 62),
        "trim": (146, 104, 62),
        "cloak": (32, 84, 46),
        "headgear": "hood",
        "weapon": "bow",
    },
    "monk": {
        "hair": (92, 64, 42),
        "armor": (212, 132, 46),
        "trim": (244, 196, 84),
        "cloak": (168, 86, 32),
        "headgear": "bald",
        "weapon": "hands",
        "glow": (246, 196, 92),
    },
    "cleric": {
        "hair": (182, 168, 152),
        "armor": (216, 212, 204),
        "trim": (232, 188, 72),
        "cloak": (156, 158, 174),
        "headgear": "mitre",
        "weapon": "mace",
        "glow": (250, 224, 136),
    },
    "healer": {
        "hair": (176, 126, 74),
        "armor": (218, 226, 232),
        "trim": (58, 168, 112),
        "cloak": (164, 182, 194),
        "headgear": "band",
        "weapon": "staff",
        "glow": (96, 236, 166),
    },
    "cave dweller": {
        "hair": (76, 52, 34),
        "armor": (148, 104, 62),
        "trim": (204, 156, 96),
        "cloak": (108, 72, 44),
        "headgear": "wild",
        "weapon": "club",
    },
    "tourist": {
        "hair": (196, 152, 74),
        "armor": (232, 92, 114),
        "trim": (66, 204, 226),
        "cloak": (54, 136, 196),
        "headgear": "cap",
        "weapon": "camera",
    },
}


def paint_hero_role(role: str, female: bool) -> tuple[Image.Image, Image.Image]:
    spec = HERO_ROLE_SPECS[role]
    img, emis, d, ed = _new_pair()

    skin = (234, 194, 148)
    armor = spec["armor"]
    trim = spec["trim"]
    cloak = spec["cloak"]
    hair = spec["hair"]

    # Flowing cape / cloak behind shoulders
    d.polygon([(7, 9), (16, 9), (17, 19), (6, 19)], fill=_tint(cloak, 0.78))
    d.line([(7, 10), (6, 18)], fill=_tint(cloak, 1.05))

    # Boots & legs
    d.rectangle([8, 17, 10, 20], fill=(58, 42, 32, 255))
    d.rectangle([13, 17, 15, 20], fill=(48, 34, 26, 255))
    d.point([(8, 17), (13, 17)], fill=(96, 70, 50, 255))

    # Torso tunic / plate
    d.rectangle([8, 10, 15, 17], fill=_tint(armor, 1.0))
    d.rectangle([8, 10, 11, 16], fill=_tint(armor, 1.15, 6))  # top-left lit shoulder
    d.rectangle([13, 11, 15, 17], fill=_tint(armor, 0.76))    # right shadow
    # Belt & trim buckle
    d.line([(8, 15), (15, 15)], fill=(48, 34, 26, 255))
    d.rectangle([11, 14, 12, 16], fill=_tint(trim, 1.08))
    # Chest emblem / clasp
    d.line([(10, 11), (13, 11)], fill=_tint(trim, 1.0))

    # Head & face
    d.rectangle([9, 4, 14, 9], fill=_tint(skin, 1.0))
    d.rectangle([9, 4, 11, 8], fill=_tint(skin, 1.08, 6))
    # Eyes
    d.point([(10, 7), (13, 7)], fill=(20, 24, 36, 255))
    # Hair framing
    if female:
        d.rectangle([8, 4, 9, 10], fill=_tint(hair, 1.0))
        d.rectangle([14, 4, 15, 10], fill=_tint(hair, 0.82))
        d.line([(9, 4), (14, 4)], fill=_tint(hair, 1.12))
    else:
        d.line([(9, 4), (14, 4)], fill=_tint(hair, 1.05))
        d.point([(8, 5), (15, 5)], fill=_tint(hair, 0.88))

    # Distinct Role Headgear
    hg = spec["headgear"]
    if hg == "winged_helm":
        d.rectangle([8, 3, 15, 5], fill=(176, 190, 210, 255))
        d.line([(9, 3), (14, 3)], fill=(224, 232, 242, 255))
        # Iconic Valkyrie wings!
        d.line([(6, 2), (8, 4)], fill=(244, 238, 224, 255))
        d.point([(7, 3), (16, 3)], fill=(214, 220, 230, 255))
        d.line([(17, 2), (15, 4)], fill=(244, 238, 224, 255))
    elif hg == "wizard_hat":
        d.polygon([(7, 5), (16, 5), (12, 1)], fill=_tint(armor, 1.05))
        d.line([(6, 5), (17, 5)], fill=_tint(trim, 1.08))
        d.point([(11, 3), (12, 2)], fill=_tint(trim, 1.15))
    elif hg == "visored_helm":
        d.rectangle([8, 3, 15, 8], fill=(184, 198, 216, 255))
        d.line([(9, 3), (13, 3)], fill=(236, 242, 250, 255))
        d.line([(9, 6), (14, 6)], fill=(24, 30, 46, 255))
        d.line([(11, 1), (12, 2)], fill=_tint(cloak, 1.15))
    elif hg == "hood":
        d.polygon([(8, 4), (15, 4), (14, 2), (9, 2)], fill=_tint(cloak, 1.0))
        d.line([(8, 4), (8, 8)], fill=_tint(cloak, 0.9))
        d.line([(15, 4), (15, 8)], fill=_tint(cloak, 0.72))
    elif hg == "kabuto":
        d.rectangle([8, 3, 15, 5], fill=(64, 70, 88, 255))
        d.line([(9, 2), (11, 4)], fill=_tint(trim, 1.15))
        d.line([(14, 2), (12, 4)], fill=_tint(trim, 1.15))
    elif hg == "horned_helm":
        d.rectangle([8, 3, 15, 5], fill=(116, 124, 140, 255))
        d.line([(6, 2), (8, 4)], fill=(236, 224, 196, 255))
        d.line([(17, 2), (15, 4)], fill=(236, 224, 196, 255))
    elif hg == "fedora":
        d.rectangle([9, 2, 14, 4], fill=(124, 86, 52, 255))
        d.line([(7, 4), (16, 4)], fill=(96, 66, 40, 255))
    elif hg == "mitre":
        d.polygon([(9, 4), (14, 4), (12, 1), (11, 1)], fill=(236, 232, 222, 255))
        d.line([(11, 2), (12, 3)], fill=_tint(trim, 1.1))
    elif hg == "cap":
        d.rectangle([9, 3, 15, 4], fill=(54, 156, 218, 255))
        d.line([(13, 4), (16, 4)], fill=(38, 114, 174, 255))

    # Left-hand Shield
    if spec.get("shield"):
        d.rectangle([4, 11, 7, 16], fill=_tint(armor, 1.12))
        d.rectangle([5, 12, 6, 15], fill=_tint(trim, 1.05))

    # Right-hand Signature Weapon
    wpn = spec["weapon"]
    if wpn == "spear":
        d.line([(17, 5), (17, 19)], fill=(142, 100, 62, 255))
        d.polygon([(17, 2), (16, 5), (18, 5)], fill=(214, 226, 240, 255))
    elif wpn == "sword":
        d.line([(17, 4), (17, 13)], fill=(212, 224, 240, 255))
        d.line([(15, 13), (19, 13)], fill=_tint(trim, 1.1))
        d.line([(17, 14), (17, 16)], fill=(116, 76, 44, 255))
    elif wpn == "katana":
        d.line([(17, 3), (18, 12)], fill=(228, 236, 246, 255))
        d.line([(16, 12), (19, 12)], fill=_tint(trim, 1.1))
        d.line([(17, 13), (17, 15)], fill=(44, 48, 62, 255))
    elif wpn == "staff":
        d.line([(17, 5), (17, 19)], fill=(124, 84, 52, 255))
        g = spec.get("glow", (78, 218, 248))
        d.rectangle([16, 3, 18, 5], fill=_tint(g, 1.05))
        ed.rectangle([16, 3, 18, 5], fill=_tint(g, 1.0))
    elif wpn == "dagger":
        d.line([(17, 10), (19, 7)], fill=(212, 224, 240, 255))
        d.line([(16, 11), (18, 11)], fill=_tint(trim, 1.0))
    elif wpn == "axe":
        d.line([(17, 5), (17, 18)], fill=(124, 84, 52, 255))
        d.rectangle([17, 5, 20, 9], fill=(196, 208, 224, 255))
        d.line([(20, 5), (20, 9)], fill=(238, 244, 252, 255))
    elif wpn == "bow":
        d.arc([15, 6, 20, 17], start=270, end=90, fill=(154, 106, 64, 255))
        d.line([(17, 6), (17, 17)], fill=(208, 202, 188, 255))
    elif wpn == "mace":
        d.line([(17, 8), (17, 16)], fill=(124, 84, 52, 255))
        d.rectangle([16, 6, 18, 9], fill=(224, 192, 92, 255))
    elif wpn == "club":
        d.line([(17, 7), (17, 16)], fill=(138, 96, 58, 255))
        d.rectangle([16, 6, 18, 9], fill=(116, 78, 46, 255))
    elif wpn == "whip":
        d.arc([15, 11, 20, 17], start=0, end=230, fill=(116, 76, 44, 255))
    elif wpn == "camera":
        d.rectangle([15, 12, 19, 15], fill=(64, 72, 88, 255))
        d.point([(17, 13)], fill=(132, 226, 246, 255))
        ed.point([(17, 13)], fill=(96, 212, 242, 255))
    elif wpn == "hands" and "glow" in spec:
        g = spec["glow"]
        d.point([(6, 13), (17, 13)], fill=_tint(g, 1.05))
        ed.point([(6, 13), (17, 13)], fill=_tint(g, 0.9))

    return _finalize(img, emis, shadow_box=(5, 19, 18, 23), shadow_alpha=136)


# =========================================================================
# 2. Pets & Iconic Dungeon Monsters
# =========================================================================

def paint_dog(fur: tuple[int, int, int], scale: str = "med", glow_eyes: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    y_off = 2 if scale == "small" else (0 if scale == "med" else -1)
    # Body
    d.rectangle([6, 11 + y_off, 16, 16 + y_off], fill=_tint(fur, 1.0))
    d.line([(7, 11 + y_off), (15, 11 + y_off)], fill=_tint(fur, 1.18, 8))
    d.line([(7, 16 + y_off), (15, 16 + y_off)], fill=_tint(fur, 0.72))
    # Legs
    for lx in (7, 9, 13, 15):
        d.line([(lx, 17 + y_off), (lx, 20)], fill=_tint(fur, 0.78))
    # Tail wagging up
    d.line([(5, 11 + y_off), (4, 8 + y_off)], fill=_tint(fur, 1.1))
    # Head & muzzle
    d.rectangle([13, 7 + y_off, 18, 12 + y_off], fill=_tint(fur, 1.06))
    d.rectangle([18, 9 + y_off, 20, 11 + y_off], fill=_tint(fur, 0.92))
    d.point([(20, 9 + y_off)], fill=(24, 24, 30, 255))  # nose
    # Ears
    d.rectangle([14, 5 + y_off, 15, 7 + y_off], fill=_tint(fur, 0.75))
    # Eye + red collar for pets
    ec = (120, 232, 255, 255) if glow_eyes else (20, 22, 30, 255)
    d.point([(17, 8 + y_off)], fill=ec)
    if glow_eyes:
        ed.point([(17, 8 + y_off)], fill=(120, 232, 255, 255))
    if scale != "wolf":
        d.line([(13, 12 + y_off), (16, 12 + y_off)], fill=(214, 56, 72, 255))
    return _finalize(img, emis, shadow_box=(5, 19, 19, 23), shadow_alpha=125)


def paint_cat(fur: tuple[int, int, int], small: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    yo = 2 if small else 0
    # Curled tail
    d.line([(5, 14 + yo), (4, 10 + yo)], fill=_tint(fur, 0.9))
    d.point([(5, 9 + yo)], fill=_tint(fur, 1.15))
    # Sleek body
    d.rectangle([6, 12 + yo, 15, 17 + yo], fill=_tint(fur, 1.0))
    d.line([(7, 12 + yo), (14, 12 + yo)], fill=_tint(fur, 1.2, 8))
    d.rectangle([9, 14 + yo, 13, 17 + yo], fill=(242, 236, 224, 255))  # white belly patch
    # Paws
    for lx in (7, 10, 14):
        d.line([(lx, 18 + yo), (lx, 20)], fill=(238, 232, 220, 255))
    # Head & pointed ears
    d.rectangle([13, 8 + yo, 18, 13 + yo], fill=_tint(fur, 1.05))
    d.point([(13, 7 + yo), (18, 7 + yo)], fill=_tint(fur, 0.82))
    d.point([(15, 10 + yo), (17, 10 + yo)], fill=(96, 226, 124, 255))  # bright green cat eyes
    d.point([(16, 11 + yo)], fill=(236, 142, 154, 255))  # pink nose
    return _finalize(img, emis, shadow_box=(5, 19, 18, 23), shadow_alpha=120)


def paint_horse(coat: tuple[int, int, int], armored: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    d.rectangle([5, 10, 16, 15], fill=_tint(coat, 1.0))
    d.line([(6, 10), (15, 10)], fill=_tint(coat, 1.18, 6))
    for lx in (6, 8, 14, 16):
        d.line([(lx, 16), (lx, 20)], fill=_tint(coat, 0.72))
    d.line([(4, 11), (4, 16)], fill=(48, 34, 24, 255))  # tail
    d.polygon([(14, 10), (16, 5), (19, 6), (17, 11)], fill=_tint(coat, 1.06))
    d.line([(18, 7), (20, 9)], fill=_tint(coat, 0.92))
    d.line([(14, 6), (15, 10)], fill=(48, 34, 24, 255))  # mane
    d.point([(17, 7)], fill=(20, 22, 30, 255))
    if armored:
        d.rectangle([7, 10, 14, 14], fill=(168, 182, 204, 255))
        d.line([(8, 11), (13, 11)], fill=(232, 188, 72, 255))
    return _finalize(img, emis, shadow_box=(4, 19, 19, 23), shadow_alpha=135)


def paint_grid_bug() -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Electric purple-cyan geometric arachnid
    d.ellipse([7, 8, 16, 16], fill=(122, 72, 214, 255))
    d.ellipse([9, 9, 14, 13], fill=(184, 114, 246, 255))
    # Glowing cyan electric core + eyes
    d.rectangle([10, 11, 13, 13], fill=(108, 244, 255, 255))
    ed.rectangle([9, 10, 14, 14], fill=(76, 214, 255, 255))
    # Orthogonal electric legs
    for ly in (9, 12, 15):
        d.line([(4, ly), (7, ly)], fill=(142, 92, 232, 255))
        d.line([(16, ly), (19, ly)], fill=(142, 92, 232, 255))
        d.point([(4, ly + 1), (19, ly + 1)], fill=(96, 238, 255, 255))
        ed.point([(4, ly + 1), (19, ly + 1)], fill=(76, 214, 255, 255))
    return _finalize(img, emis, shadow_box=(5, 18, 18, 22), shadow_alpha=115)


def paint_floating_eye() -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Iconic levitating blue-rimmed hypnotic eyeball!
    d.ellipse([4, 4, 19, 17], fill=(224, 232, 244, 255))
    d.arc([4, 4, 19, 17], start=15, end=165, fill=(146, 162, 188, 255))
    d.ellipse([7, 6, 16, 15], fill=(44, 136, 236, 255))
    d.ellipse([9, 8, 14, 13], fill=(38, 226, 248, 255))
    d.rectangle([11, 9, 12, 12], fill=(14, 18, 30, 255))
    d.point([(9, 8)], fill=(255, 255, 255, 255))
    # Hypnotic cyan emissive iris
    ed.ellipse([8, 7, 15, 14], fill=(48, 212, 248, 255))
    ed.rectangle([11, 9, 12, 12], fill=(0, 0, 0, 0))
    return _finalize(img, emis, shadow_box=(7, 19, 16, 22), shadow_alpha=95)


def paint_newt_or_lizard(body: tuple[int, int, int], spot: tuple[int, int, int]) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    # Curled tail + slender amphibian body
    d.line([(4, 16), (6, 13), (10, 13), (15, 11), (18, 11)], fill=_tint(body, 1.0), width=3)
    d.line([(7, 12), (16, 10)], fill=_tint(body, 1.18, 8))
    d.point([(9, 13), (12, 12), (15, 11)], fill=_tint(spot, 1.1))
    # Tiny splayed feet
    for fx, fy in ((8, 16), (10, 16), (14, 15), (16, 15)):
        d.line([(fx, fy - 1), (fx, fy + 1)], fill=_tint(body, 0.78))
    d.point([(18, 10)], fill=(255, 226, 92, 255))
    return _finalize(img, emis, shadow_box=(5, 17, 19, 21), shadow_alpha=110)


def paint_rat_or_jackal(fur: tuple[int, int, int], is_rat: bool) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    if is_rat:
        d.line([(4, 16), (6, 15)], fill=(196, 132, 138, 255))
        d.ellipse([6, 11, 16, 18], fill=_tint(fur, 1.0))
        d.arc([6, 11, 16, 16], start=190, end=350, fill=_tint(fur, 1.2, 8))
        d.polygon([(14, 12), (20, 15), (15, 17)], fill=_tint(fur, 1.05))
        d.rectangle([13, 10, 15, 12], fill=(196, 132, 138, 255))
        d.point([(17, 14)], fill=(236, 54, 72, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 19, 22), shadow_alpha=110)
    return paint_dog(fur, scale="wolf")


def paint_lichen() -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Vibrant mossy dungeon lichen with bioluminescent spores
    d.ellipse([4, 11, 19, 20], fill=(32, 104, 54, 255))
    d.ellipse([6, 9, 17, 18], fill=(56, 164, 78, 255))
    d.ellipse([8, 10, 14, 15], fill=(104, 218, 102, 255))
    for sx, sy in ((7, 14), (11, 11), (15, 14), (12, 16)):
        d.point([(sx, sy)], fill=(176, 248, 124, 255))
        ed.point([(sx, sy)], fill=(116, 218, 78, 255))
    return _finalize(img, emis, shadow_box=(4, 18, 19, 22), shadow_alpha=115)


def paint_humanoid_monster(
    skin: tuple[int, int, int],
    tunic: tuple[int, int, int],
    accent: tuple[int, int, int],
    ears: str = "normal",
    weapon: str = "dagger",
    beard: tuple[int, int, int] | None = None,
    glow_eyes: tuple[int, int, int] | None = None,
    crown: bool = False,
) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Boots
    d.rectangle([8, 17, 10, 20], fill=(54, 38, 28, 255))
    d.rectangle([13, 17, 15, 20], fill=(44, 30, 22, 255))
    # Tunic / armor
    d.rectangle([7, 10, 16, 17], fill=_tint(tunic, 1.0))
    d.rectangle([7, 10, 11, 16], fill=_tint(tunic, 1.16, 6))
    d.rectangle([14, 11, 16, 17], fill=_tint(tunic, 0.74))
    d.line([(7, 15), (16, 15)], fill=_tint(accent, 1.0))
    # Head
    d.rectangle([9, 4, 14, 9], fill=_tint(skin, 1.0))
    d.rectangle([9, 4, 11, 8], fill=_tint(skin, 1.12, 6))
    if ears == "pointy":
        d.line([(7, 5), (8, 6)], fill=_tint(skin, 0.95))
        d.line([(16, 5), (15, 6)], fill=_tint(skin, 0.85))
    elif ears == "horns":
        d.line([(8, 2), (9, 4)], fill=(224, 212, 186, 255))
        d.line([(15, 2), (14, 4)], fill=(224, 212, 186, 255))
    if beard:
        d.polygon([(9, 8), (14, 8), (13, 12), (10, 12)], fill=_tint(beard, 1.0))
    if crown:
        d.rectangle([8, 2, 15, 4], fill=_tint(accent, 1.1))
        d.point([(9, 1), (12, 1), (14, 1)], fill=(255, 232, 122, 255))
    # Eyes
    ec = _tint(glow_eyes, 1.0) if glow_eyes else (18, 20, 28, 255)
    d.point([(10, 6), (13, 6)], fill=ec)
    if glow_eyes:
        ed.point([(10, 6), (13, 6)], fill=_tint(glow_eyes, 1.0))
    # Weapon
    if weapon == "sword":
        d.line([(17, 5), (17, 14)], fill=(208, 220, 236, 255))
        d.line([(15, 14), (19, 14)], fill=_tint(accent, 1.05))
    elif weapon == "axe":
        d.line([(17, 6), (17, 18)], fill=(124, 84, 52, 255))
        d.rectangle([17, 6, 20, 9], fill=(192, 204, 220, 255))
    elif weapon == "staff":
        d.line([(17, 4), (17, 19)], fill=(112, 74, 48, 255))
        g = glow_eyes or accent
        d.rectangle([16, 2, 18, 4], fill=_tint(g, 1.1))
        ed.rectangle([16, 2, 18, 4], fill=_tint(g, 1.0))
    elif weapon == "scythe":
        d.line([(17, 3), (17, 20)], fill=(104, 92, 84, 255))
        d.arc([10, 2, 19, 8], start=180, end=350, fill=(224, 234, 246, 255))
    elif weapon == "dagger":
        d.line([(17, 11), (19, 8)], fill=(204, 216, 232, 255))
    return _finalize(img, emis, shadow_box=(5, 19, 18, 23), shadow_alpha=132)


def paint_dragon(scale: tuple[int, int, int], belly: tuple[int, int, int], eye: tuple[int, int, int]) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Majestic coiled 24x24 dragon with spread wings & glowing breath/eyes!
    # Wings
    d.polygon([(3, 6), (9, 9), (8, 15), (4, 12)], fill=_tint(scale, 0.82))
    d.polygon([(20, 6), (14, 9), (15, 15), (19, 12)], fill=_tint(scale, 0.72))
    d.line([(3, 6), (9, 9)], fill=_tint(scale, 1.2, 8))
    d.line([(20, 6), (14, 9)], fill=_tint(scale, 1.05))
    # Tail + hind body
    d.ellipse([6, 10, 17, 19], fill=_tint(scale, 1.0))
    d.ellipse([9, 12, 14, 18], fill=_tint(belly, 1.05))
    d.line([(5, 18), (9, 17)], fill=_tint(scale, 0.85), width=2)
    # Claws
    d.rectangle([7, 19, 9, 20], fill=(228, 220, 196, 255))
    d.rectangle([14, 19, 16, 20], fill=(228, 220, 196, 255))
    # Neck & horned head
    d.rectangle([9, 4, 15, 10], fill=_tint(scale, 1.08))
    d.line([(8, 2), (10, 4)], fill=(232, 222, 196, 255))
    d.line([(16, 2), (14, 4)], fill=(232, 222, 196, 255))
    # Glowing dragon eyes
    d.point([(10, 6), (14, 6)], fill=_tint(eye, 1.15))
    ed.point([(10, 6), (14, 6)], fill=_tint(eye, 1.0))
    ed.line([(11, 8), (13, 8)], fill=_tint(eye, 0.75))
    return _finalize(img, emis, shadow_box=(4, 19, 19, 23), shadow_alpha=145)


def paint_blob_or_cube(color: tuple[int, int, int], cube: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    if cube:
        d.rectangle([4, 5, 19, 19], fill=_tint(color, 0.92))
        d.rectangle([5, 6, 17, 17], fill=_tint(color, 1.12, 10))
        d.line([(5, 6), (17, 6)], fill=(224, 248, 255, 255))
        d.line([(5, 6), (5, 17)], fill=(224, 248, 255, 255))
        # Suspended bones inside gelatinous cube
        d.line([(9, 11), (14, 14)], fill=(236, 228, 208, 255))
        ed.rectangle([6, 7, 16, 16], fill=_tint(color, 0.45))
        return _finalize(img, emis, shadow_box=(4, 19, 19, 23), shadow_alpha=125)
    d.ellipse([5, 9, 18, 19], fill=_tint(color, 1.0))
    d.ellipse([7, 10, 14, 15], fill=_tint(color, 1.25, 14))
    ed.ellipse([7, 11, 15, 16], fill=_tint(color, 0.65))
    return _finalize(img, emis, shadow_box=(5, 18, 18, 22), shadow_alpha=120)


def paint_bat(color: tuple[int, int, int]) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    d.polygon([(3, 8), (9, 11), (8, 15), (4, 13)], fill=_tint(color, 1.0))
    d.polygon([(20, 8), (14, 11), (15, 15), (19, 13)], fill=_tint(color, 0.85))
    d.ellipse([9, 8, 14, 15], fill=_tint(color, 1.12))
    d.point([(10, 7), (13, 7)], fill=_tint(color, 1.0))
    d.point([(10, 10), (13, 10)], fill=(244, 64, 86, 255))
    ed.point([(10, 10), (13, 10)], fill=(236, 52, 74, 255))
    return _finalize(img, emis, shadow_box=(7, 19, 16, 22), shadow_alpha=88)


def paint_cockatrice() -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Feathered golden-ochre body + serpent tail + glowing petrifying eyes
    d.ellipse([7, 10, 16, 17], fill=(196, 156, 78, 255))
    d.line([(8, 11), (14, 11)], fill=(236, 204, 112, 255))
    d.line([(4, 14), (7, 15)], fill=(78, 148, 72, 255), width=2)  # serpent tail
    d.line([(10, 18), (10, 20)], fill=(224, 162, 54, 255))
    d.line([(13, 18), (13, 20)], fill=(224, 162, 54, 255))
    d.rectangle([13, 6, 17, 11], fill=(214, 176, 92, 255))
    d.line([(14, 4), (16, 5)], fill=(228, 48, 66, 255))  # red crest
    d.line([(17, 8), (19, 9)], fill=(238, 198, 74, 255))  # beak
    d.point([(16, 7)], fill=(255, 76, 96, 255))
    ed.point([(16, 7)], fill=(255, 62, 82, 255))
    return _finalize(img, emis, shadow_box=(6, 19, 17, 23), shadow_alpha=120)


def paint_insect(
    shell: tuple[int, int, int],
    stripe: tuple[int, int, int] | None = None,
    winged: bool = False,
    glow: tuple[int, int, int] | None = None,
) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    if winged:
        d.ellipse([6, 4, 12, 10], fill=(214, 236, 248, 255))
        d.ellipse([12, 4, 18, 10], fill=(186, 214, 234, 255))
    # Segmented abdomen, thorax, head
    d.ellipse([4, 11, 11, 17], fill=_tint(shell, 0.92))
    d.ellipse([10, 10, 15, 16], fill=_tint(shell, 1.08))
    d.ellipse([14, 9, 19, 14], fill=_tint(shell, 1.16))
    if stripe:
        d.line([(6, 12), (6, 16)], fill=_tint(stripe, 1.05))
        d.line([(9, 12), (9, 16)], fill=_tint(stripe, 1.05))
    # 6 crisp insect legs
    for lx in (7, 11, 15):
        d.line([(lx, 16), (lx - 1, 19)], fill=_tint(shell, 0.65))
        d.line([(lx + 1, 16), (lx + 2, 19)], fill=_tint(shell, 0.65))
    # Antennae & glowing core/eyes
    d.line([(18, 9), (20, 7)], fill=_tint(shell, 0.9))
    d.point([(17, 11)], fill=_tint(glow, 1.1) if glow else (244, 62, 78, 255))
    if glow:
        ed.ellipse([6, 12, 13, 16], fill=_tint(glow, 0.85))
    return _finalize(img, emis, shadow_box=(5, 18, 19, 22), shadow_alpha=115)


def paint_sphere(core: tuple[int, int, int], ring: tuple[int, int, int], eyes: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    d.ellipse([5, 5, 18, 18], fill=_tint(ring, 1.0))
    d.ellipse([7, 7, 16, 16], fill=_tint(core, 1.12))
    d.ellipse([8, 8, 12, 12], fill=(248, 252, 255, 255))
    ed.ellipse([6, 6, 17, 17], fill=_tint(core, 0.9))
    if eyes:
        d.rectangle([10, 10, 13, 13], fill=(22, 26, 40, 255))
        for ex, ey in ((6, 3), (12, 2), (17, 4)):
            d.line([(12, 6), (ex, ey)], fill=_tint(ring, 0.95))
            d.point([(ex, ey)], fill=(255, 86, 104, 255))
            ed.point([(ex, ey)], fill=(255, 62, 82, 255))
    return _finalize(img, emis, shadow_box=(7, 19, 16, 22), shadow_alpha=90)


def paint_serpent(body: tuple[int, int, int], accent: tuple[int, int, int], hood: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Unmistakable S-curved serpentine body with dorsal scale bands & fanged head
    # Lower tail coil sweeping left-to-right
    d.line([(4, 18), (9, 19), (16, 17), (19, 15)], fill=_tint(body, 0.80), width=3)
    # Mid S-bend curving back left
    d.line([(18, 15), (14, 13), (8, 13), (6, 11)], fill=_tint(body, 1.0), width=3)
    # Upper neck rising diagonally to strike right
    d.line([(6, 11), (9, 8), (13, 6)], fill=_tint(body, 1.12), width=3)
    # Dorsal scale accents along the S-curve
    for sx, sy in ((8, 18), (13, 17), (15, 13), (10, 12), (8, 9)):
        d.point([(sx, sy)], fill=_tint(accent, 1.05))
    # Flared cobra/naga hood behind head
    if hood:
        d.polygon([(8, 5), (14, 3), (17, 7), (13, 10), (8, 9)], fill=_tint(accent, 0.95))
        d.polygon([(10, 6), (14, 5), (15, 8), (11, 9)], fill=_tint(body, 1.14))
    # Angular diamond serpent head
    d.polygon([(11, 4), (16, 4), (18, 6), (16, 8), (11, 7)], fill=_tint(body, 1.22, 8))
    d.point([(15, 5)], fill=(255, 226, 86, 255))  # slit eye
    ed.point([(15, 5)], fill=(246, 202, 64, 255))
    d.point([(17, 7)], fill=(248, 248, 252, 255))  # white fang
    # Delicate forked tongue
    d.line([(18, 6), (20, 6)], fill=(236, 52, 72, 255))
    d.point([(21, 5), (21, 7)], fill=(236, 52, 72, 255))
    return _finalize(img, emis, shadow_box=(4, 18, 20, 22), shadow_alpha=115)


def paint_elemental_or_vortex(color: tuple[int, int, int], vortex: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    if vortex:
        d.polygon([(5, 6), (18, 6), (15, 13), (12, 19), (9, 13)], fill=_tint(color, 1.0))
        d.line([(6, 8), (17, 8)], fill=_tint(color, 1.3, 18))
        d.line([(8, 12), (15, 12)], fill=_tint(color, 1.25, 14))
        d.line([(10, 16), (13, 16)], fill=_tint(color, 1.2, 10))
        ed.polygon([(7, 7), (16, 7), (12, 17)], fill=_tint(color, 0.85))
        return _finalize(img, emis, shadow_box=(7, 19, 16, 22), shadow_alpha=95)
    # Towering elemental torso & swirling energy fists
    d.polygon([(6, 8), (17, 8), (14, 19), (9, 19)], fill=_tint(color, 0.96))
    d.ellipse([7, 4, 16, 12], fill=_tint(color, 1.14))
    d.ellipse([4, 9, 8, 14], fill=_tint(color, 1.08))
    d.ellipse([15, 9, 19, 14], fill=_tint(color, 0.88))
    d.point([(10, 7), (13, 7)], fill=(255, 250, 220, 255))
    ed.ellipse([8, 6, 15, 13], fill=_tint(color, 0.85))
    return _finalize(img, emis, shadow_box=(6, 19, 17, 23), shadow_alpha=125)


def paint_xorn() -> tuple[Image.Image, Image.Image]:
    """Three-armed, three-eyed rocky earth monster with glowing amber eyes."""
    img, emis, d, ed = _new_pair()
    rock = (142, 108, 76)
    rock_hi = _tint(rock, 1.24, 10)
    rock_sh = _tint(rock, 0.72)
    # Central barrel-shaped rocky boulder body
    d.ellipse([6, 6, 17, 17], fill=_tint(rock, 1.0))
    d.ellipse([7, 7, 14, 14], fill=rock_hi)
    d.arc([6, 6, 17, 17], start=15, end=155, fill=rock_sh)
    # Three stubby stone legs radiating underneath
    d.polygon([(7, 16), (9, 16), (8, 21), (5, 21)], fill=rock_sh)
    d.polygon([(11, 16), (13, 16), (13, 21), (10, 21)], fill=_tint(rock, 0.88))
    d.polygon([(15, 16), (17, 16), (19, 21), (16, 21)], fill=rock_sh)
    # Three clawed stone arms (left, right, top-center)
    d.polygon([(2, 9), (6, 9), (7, 12), (3, 13)], fill=rock_hi)
    d.polygon([(17, 9), (21, 9), (20, 13), (16, 12)], fill=rock_sh)
    d.polygon([(10, 2), (14, 2), (13, 6), (11, 6)], fill=rock_hi)
    # Dark jagged maw across center
    d.rectangle([8, 12, 15, 14], fill=(38, 26, 22, 255))
    d.point([(9, 12), (12, 12), (14, 12), (11, 14), (13, 14)], fill=(224, 212, 188, 255))
    # Three glowing amber eyes arrayed radially
    eye_col = (255, 206, 68, 255)
    for ex, ey in ((8, 9), (12, 8), (15, 9)):
        d.rectangle([ex, ey, ex + 1, ey + 1], fill=eye_col)
        ed.rectangle([ex, ey, ex + 1, ey + 1], fill=(255, 188, 48, 255))
    # Rocky cracks / facets
    d.point([(7, 14), (16, 14), (11, 11)], fill=rock_sh)
    return _finalize(img, emis, shadow_box=(5, 20, 19, 23), shadow_alpha=130)


def paint_demon_or_angel(
    body: tuple[int, int, int],
    wing: tuple[int, int, int],
    eye: tuple[int, int, int],
    angelic: bool = False,
) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Dramatic spread wings
    d.polygon([(2, 5), (9, 9), (8, 16), (3, 13)], fill=_tint(wing, 1.05))
    d.polygon([(21, 5), (14, 9), (15, 16), (20, 13)], fill=_tint(wing, 0.86))
    # Armored / muscular torso
    d.rectangle([8, 9, 15, 18], fill=_tint(body, 1.0))
    d.rectangle([8, 9, 11, 17], fill=_tint(body, 1.18, 8))
    d.rectangle([8, 18, 10, 20], fill=_tint(body, 0.72))
    d.rectangle([13, 18, 15, 20], fill=_tint(body, 0.72))
    # Head + Halo or Horns
    d.rectangle([9, 4, 14, 9], fill=_tint(body, 1.1))
    if angelic:
        d.ellipse([8, 1, 15, 3], outline=(255, 226, 98, 255))
        ed.ellipse([8, 1, 15, 3], outline=(255, 212, 72, 255))
    else:
        d.line([(8, 2), (9, 4)], fill=(236, 220, 184, 255))
        d.line([(15, 2), (14, 4)], fill=(236, 220, 184, 255))
    d.point([(10, 6), (13, 6)], fill=_tint(eye, 1.1))
    ed.point([(10, 6), (13, 6)], fill=_tint(eye, 1.0))
    return _finalize(img, emis, shadow_box=(5, 19, 18, 23), shadow_alpha=140)


def paint_ghost_or_wraith(color: tuple[int, int, int]) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    d.chord([6, 4, 17, 15], start=180, end=360, fill=_tint(color, 1.1))
    d.polygon([(6, 10), (17, 10), (16, 19), (13, 17), (11, 19), (8, 17), (6, 19)], fill=_tint(color, 0.94))
    d.point([(9, 8), (14, 8)], fill=(120, 244, 255, 255))
    ed.chord([7, 5, 16, 14], start=180, end=360, fill=_tint(color, 0.55))
    ed.point([(9, 8), (14, 8)], fill=(96, 236, 255, 255))
    return _finalize(img, emis, shadow_box=(7, 19, 16, 22), shadow_alpha=75)


def paint_mind_flayer() -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Robed illithid with bulbous violet head & writhing facial tentacles
    d.polygon([(7, 10), (16, 10), (18, 20), (5, 20)], fill=(48, 36, 86, 255))
    d.line([(8, 11), (7, 19)], fill=(92, 68, 154, 255))
    d.ellipse([8, 3, 15, 10], fill=(168, 108, 214, 255))
    d.ellipse([9, 4, 13, 7], fill=(208, 148, 244, 255))
    for tx in (9, 11, 12, 14):
        d.line([(tx, 9), (tx + (1 if tx > 11 else -1), 13)], fill=(148, 86, 196, 255))
    d.point([(10, 6), (13, 6)], fill=(255, 242, 128, 255))
    ed.point([(10, 6), (13, 6)], fill=(255, 224, 96, 255))
    return _finalize(img, emis, shadow_box=(5, 19, 18, 23), shadow_alpha=132)


def paint_gem_or_rock(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    low = name.lower()
    is_rock = any(k in low for k in ("flint", "rock", "gray", "loadstone", "luckstone", "touchstone", "ore"))
    col = _pick_color(name, (148, 158, 174) if is_rock else (96, 218, 246))
    if is_rock:
        d.polygon([(6, 13), (9, 9), (15, 9), (18, 14), (15, 18), (8, 18)], fill=_tint(col, 1.0))
        d.polygon([(8, 10), (14, 10), (12, 13), (7, 13)], fill=_tint(col, 1.2, 8))
        return _finalize(img, emis, shadow_box=(6, 17, 17, 21), shadow_alpha=110)
    # Faceted sparkling jewel!
    is_black_gem = any(k in low for k in ("black", "jet", "obsidian"))
    if is_black_gem:
        d.polygon([(12, 6), (18, 11), (12, 18), (6, 11)], fill=(38, 42, 56, 255))
        d.polygon([(12, 6), (16, 11), (12, 13), (8, 11)], fill=(78, 88, 116, 255))
        d.line([(7, 11), (12, 17), (17, 11)], fill=(24, 28, 38, 255))
        d.point([(11, 8), (12, 8)], fill=(214, 228, 252, 255))
        ed.point([(11, 8)], fill=(120, 148, 210, 255))
        return _finalize(img, emis, shadow_box=(7, 17, 16, 21), shadow_alpha=100)
    d.polygon([(12, 6), (18, 11), (12, 18), (6, 11)], fill=_tint(col, 1.0))
    d.polygon([(12, 6), (15, 11), (12, 13), (9, 11)], fill=_tint(col, 1.32, 24))
    d.point([(11, 8)], fill=(255, 255, 255, 255))
    ed.polygon([(12, 7), (16, 11), (12, 16), (8, 11)], fill=_tint(col, 0.7))
    return _finalize(img, emis, shadow_box=(7, 17, 16, 21), shadow_alpha=100)


def paint_boulder_or_statue(is_statue: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    if is_statue:
        d.rectangle([6, 17, 17, 20], fill=(122, 132, 148, 255))
        d.rectangle([8, 9, 15, 17], fill=(154, 164, 182, 255))
        d.rectangle([9, 4, 14, 9], fill=(176, 186, 204, 255))
        d.line([(9, 4), (13, 4)], fill=(214, 224, 238, 255))
        return _finalize(img, emis, shadow_box=(5, 19, 18, 23), shadow_alpha=135)
    # Massive chiseled dungeon boulder
    d.ellipse([3, 4, 20, 20], fill=(96, 108, 126, 255))
    d.ellipse([5, 5, 17, 16], fill=(124, 136, 156, 255))
    d.arc([5, 5, 18, 17], start=195, end=330, fill=(168, 180, 198, 255))
    d.line([(8, 12), (13, 14), (15, 17)], fill=(58, 68, 84, 255))
    return _finalize(img, emis, shadow_box=(3, 18, 20, 23), shadow_alpha=145)


def paint_corpse_or_egg(is_egg: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    if is_egg:
        d.ellipse([8, 8, 15, 18], fill=(236, 230, 214, 255))
        d.ellipse([9, 9, 12, 13], fill=(252, 248, 238, 255))
        return _finalize(img, emis, shadow_box=(8, 17, 15, 21), shadow_alpha=100)
    # Classic meaty dungeon haunch / bone
    d.ellipse([5, 10, 16, 18], fill=(176, 56, 68, 255))
    d.ellipse([7, 11, 13, 15], fill=(214, 96, 106, 255))
    d.line([(15, 13), (19, 11)], fill=(238, 232, 214, 255), width=2)
    d.point([(19, 10), (20, 12)], fill=(246, 242, 228, 255))
    return _finalize(img, emis, shadow_box=(5, 17, 18, 21), shadow_alpha=110)


def paint_tool(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    low = name.lower()
    if "pick-axe" in low or "mattock" in low:
        d.line([(6, 18), (15, 9)], fill=(144, 98, 58, 255), width=2)
        d.arc([9, 4, 20, 15], start=250, end=25, fill=(184, 198, 218, 255), width=2)
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=105)
    if "unicorn horn" in low:
        d.polygon([(6, 18), (18, 5), (19, 6), (9, 19)], fill=(236, 242, 252, 255))
        ed.line([(9, 15), (18, 6)], fill=(168, 232, 255, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=100)
    if "candelabrum" in low:
        d.rectangle([6, 17, 17, 19], fill=(236, 192, 72, 255))
        d.line([(11, 10), (11, 17)], fill=(236, 192, 72, 255), width=2)
        d.line([(6, 11), (17, 11)], fill=(236, 192, 72, 255), width=2)
        for cx in (6, 11, 17):
            d.rectangle([cx - 1, 7, cx, 11], fill=(244, 238, 224, 255))
            d.point([(cx, 5), (cx, 6)], fill=(255, 206, 76, 255))
            ed.rectangle([cx - 1, 5, cx, 7], fill=(255, 178, 52, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=115)
    if "bell" in low:
        d.chord([6, 6, 17, 17], start=180, end=360, fill=(214, 224, 238, 255))
        d.rectangle([6, 11, 17, 17], fill=(196, 208, 226, 255))
        d.point([(11, 18), (12, 18)], fill=(238, 196, 72, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=110)
    if "mirror" in low or "looking glass" in low or "crystal ball" in low:
        d.ellipse([6, 6, 17, 17], fill=(154, 226, 248, 255), outline=(228, 188, 76, 255), width=2)
        d.line([(9, 9), (13, 13)], fill=(248, 252, 255, 255))
        ed.ellipse([8, 8, 15, 15], fill=(92, 212, 246, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=110)
    # Musical instrument / whistle / horn / stethoscope
    d.ellipse([6, 11, 15, 18], fill=(212, 168, 66, 255))
    d.line([(12, 12), (18, 6)], fill=(238, 196, 84, 255), width=2)
    return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=105)


# =========================================================================
# 3. Core Dungeon Items (Potions, Scrolls, Spellbooks, Wands, Rings, Amulets,
#    Chests, Lamps, Gold, Keys, Food, Weapons, Armor)
# =========================================================================

COLOR_WORD_MAP: list[tuple[str, tuple[int, int, int]]] = [
    ("ruby", (232, 46, 74)),
    ("crimson", (204, 34, 58)),
    ("blood", (182, 24, 44)),
    ("red", (226, 52, 68)),
    ("pink", (244, 134, 172)),
    ("orange", (242, 132, 38)),
    ("amber", (238, 168, 46)),
    ("yellow", (246, 222, 74)),
    ("gold", (242, 198, 68)),
    ("brass", (212, 170, 68)),
    ("copper", (204, 116, 62)),
    ("bronze", (176, 126, 66)),
    ("emerald", (46, 206, 108)),
    ("jade", (54, 186, 124)),
    ("light green", (124, 234, 114)),
    ("dark green", (32, 124, 62)),
    ("green", (64, 192, 88)),
    ("turquoise", (54, 214, 198)),
    ("cyan", (52, 224, 244)),
    ("sky blue", (102, 196, 248)),
    ("light blue", (112, 184, 246)),
    ("brilliant blue", (58, 136, 248)),
    ("dark blue", (42, 72, 168)),
    ("sapphire", (52, 116, 236)),
    ("blue", (64, 134, 238)),
    ("indigo", (84, 72, 196)),
    ("violet", (156, 88, 232)),
    ("purple", (142, 74, 214)),
    ("magenta", (224, 82, 214)),
    ("puce", (156, 84, 112)),
    ("milky", (228, 232, 238)),
    ("white", (236, 240, 246)),
    ("clear", (162, 228, 246)),
    ("glass", (156, 226, 246)),
    ("crystal", (172, 238, 252)),
    ("silver", (204, 216, 232)),
    ("platinum", (218, 228, 242)),
    ("steel", (154, 168, 190)),
    ("iron", (112, 122, 140)),
    ("tin", (168, 178, 192)),
    ("aluminum", (188, 198, 214)),
    ("zinc", (148, 164, 184)),
    ("iridium", (168, 136, 232)),
    ("uranium", (134, 238, 86)),
    ("marble", (216, 212, 204)),
    ("ivory", (234, 226, 204)),
    ("pearl", (236, 234, 244)),
    ("opal", (168, 224, 232)),
    ("moonstone", (174, 204, 246)),
    ("diamond", (214, 242, 255)),
    ("topaz", (242, 188, 66)),
    ("tiger eye", (214, 144, 52)),
    ("agate", (196, 126, 84)),
    ("coral", (242, 118, 98)),
    ("ebony", (56, 52, 64)),
    ("black", (54, 58, 72)),
    ("smoky", (116, 122, 138)),
    ("dark brown", (92, 62, 42)),
    ("light brown", (162, 118, 78)),
    ("brown", (136, 92, 56)),
    ("redwood", (168, 72, 46)),
    ("oak", (148, 104, 62)),
    ("maple", (186, 134, 78)),
    ("pine", (198, 158, 96)),
    ("balsa", (212, 178, 122)),
    ("tan", (196, 162, 112)),
    ("gray", (134, 144, 162)),
    ("swirly", (178, 106, 236)),
    ("bubbly", (86, 226, 188)),
    ("fizzy", (242, 212, 92)),
    ("effervescent", (136, 232, 246)),
    ("murky", (96, 118, 86)),
    ("cloudy", (176, 192, 208)),
]


def _pick_color(name: str, fallback: tuple[int, int, int]) -> tuple[int, int, int]:
    low = name.lower()
    for kw, rgb in COLOR_WORD_MAP:
        if kw in low:
            return rgb
    # Deterministic jewel color from name hash so every unknown appearance looks distinct
    h = sum((i + 1) * ord(ch) for i, ch in enumerate(low))
    fallbacks = [
        (224, 78, 96), (78, 186, 236), (112, 214, 96), (236, 178, 66),
        (178, 104, 236), (238, 128, 62), (96, 224, 196),
    ]
    return fallback if fallback != (0, 0, 0) else fallbacks[h % len(fallbacks)]


def paint_potion(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    liq = _pick_color(name, (0, 0, 0))
    # Cork stopper
    d.rectangle([10, 4, 13, 6], fill=(166, 118, 72, 255))
    d.line([(10, 4), (13, 4)], fill=(204, 158, 104, 255))
    # Glass neck & lip
    d.rectangle([9, 6, 14, 7], fill=(184, 216, 236, 255))
    d.rectangle([10, 7, 13, 10], fill=(142, 174, 202, 255))
    # Round alchemical flask body
    d.ellipse([6, 10, 17, 20], fill=_tint(liq, 0.96))
    d.chord([6, 10, 17, 20], start=195, end=345, fill=(154, 188, 214, 255))  # air gap at top
    # Meniscus highlight & bottom depth
    d.line([(8, 13), (15, 13)], fill=_tint(liq, 1.32, 24))
    d.arc([7, 11, 16, 19], start=25, end=155, fill=_tint(liq, 0.68))
    # Crisp glass specular gleam
    d.line([(8, 12), (8, 15)], fill=(244, 250, 255, 255))
    d.point([(9, 11)], fill=(255, 255, 255, 255))
    # Subtle glowing liquid emissive
    if "water" not in name.lower():
        ed.ellipse([8, 13, 15, 18], fill=_tint(liq, 0.72))
    return _finalize(img, emis, shadow_box=(7, 19, 16, 22), shadow_alpha=110)


def paint_scroll(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    is_blank = "blank" in name.lower()
    # Parchment body
    d.rectangle([7, 6, 16, 17], fill=(234, 214, 172, 255))
    d.rectangle([7, 6, 10, 17], fill=(246, 232, 196, 255))
    d.rectangle([14, 6, 16, 17], fill=(196, 172, 126, 255))
    # Top & bottom rolled ends
    d.rectangle([5, 5, 18, 7], fill=(214, 188, 142, 255))
    d.line([(6, 5), (17, 5)], fill=(248, 236, 206, 255))
    d.rectangle([5, 16, 18, 18], fill=(186, 158, 112, 255))
    d.line([(6, 18), (17, 18)], fill=(142, 114, 74, 255))
    # Crimson wax seal + arcane glyph ink
    if not is_blank:
        d.line([(9, 9), (14, 9)], fill=(92, 62, 124, 255))
        d.line([(9, 11), (13, 11)], fill=(92, 62, 124, 255))
        d.line([(9, 14), (14, 14)], fill=(92, 62, 124, 255))
        d.rectangle([11, 10, 13, 12], fill=(204, 42, 62, 255))
        d.point([(11, 10)], fill=(248, 116, 134, 255))
        ed.point([(10, 9), (12, 14)], fill=(142, 92, 216, 255))
    return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=105)


def paint_spellbook(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    cover = _pick_color(name, (92, 68, 164))
    is_blank = "blank" in name.lower()
    # Spine + hardcover tome
    d.rectangle([5, 5, 18, 18], fill=_tint(cover, 1.0))
    d.rectangle([5, 5, 8, 18], fill=_tint(cover, 0.68))  # leather spine
    d.line([(6, 6), (6, 17)], fill=_tint(cover, 1.15, 8))
    # Cream pages along bottom & right edge
    d.line([(8, 18), (18, 18)], fill=(234, 222, 192, 255))
    d.line([(18, 6), (18, 17)], fill=(224, 210, 178, 255))
    # Gold corner clasps & arcane cover sigil
    for cx, cy in ((8, 5), (17, 5), (8, 17), (17, 17)):
        d.point([(cx, cy)], fill=(242, 198, 76, 255))
    if not is_blank:
        d.rectangle([11, 9, 15, 13], fill=_tint(cover, 0.72))
        d.point([(13, 9), (13, 13), (11, 11), (15, 11), (13, 11)], fill=(246, 208, 92, 255))
        ed.point([(13, 11)], fill=(248, 206, 84, 255))
    return _finalize(img, emis, shadow_box=(5, 18, 18, 22), shadow_alpha=115)


def paint_wand(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    shaft = _pick_color(name, (164, 124, 78))
    low = name.lower()
    tip_glow = (96, 232, 252)
    if "fire" in low or "redwood" in low:
        tip_glow = (255, 138, 52)
    elif "death" in low or "ebony" in low:
        tip_glow = (244, 62, 92)
    elif "wish" in low or "crystal" in low or "jeweled" in low:
        tip_glow = (255, 226, 112)
    elif "uranium" in low:
        tip_glow = (146, 246, 92)
    # Diagonal wand shaft from bottom-left (6,18) to top-right (17,6)
    for i in range(12):
        x = 6 + i
        y = 18 - i
        d.rectangle([x, y, x + 1, y + 1], fill=_tint(shaft, 1.0))
        d.point([(x, y)], fill=_tint(shaft, 1.24, 12))
    # Gold ferrule bands
    d.rectangle([8, 15, 10, 17], fill=(238, 192, 72, 255))
    d.rectangle([14, 9, 16, 11], fill=(238, 192, 72, 255))
    # Glowing crystal tip
    d.rectangle([16, 5, 19, 8], fill=_tint(tip_glow, 1.08))
    d.point([(17, 6)], fill=(255, 255, 255, 255))
    ed.rectangle([16, 5, 19, 8], fill=_tint(tip_glow, 1.0))
    return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=100)


def paint_ring(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    gem = _pick_color(name, (238, 196, 76))
    band = (224, 182, 72) if any(k in name.lower() for k in ("gold", "brass", "ruby", "topaz", "emerald", "sapphire", "diamond")) else (188, 200, 218)
    d.ellipse([6, 9, 17, 19], outline=_tint(band, 1.0), width=2)
    d.arc([6, 9, 17, 19], start=200, end=340, fill=_tint(band, 1.24, 14))
    # Faceted crown gemstone
    d.rectangle([10, 6, 13, 10], fill=_tint(gem, 1.08))
    d.point([(11, 7)], fill=(255, 255, 255, 255))
    ed.rectangle([10, 7, 13, 9], fill=_tint(gem, 0.85))
    return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=100)


def paint_amulet(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    is_yendor = "yendor" in name.lower()
    chain = (244, 204, 84) if is_yendor else (212, 174, 76)
    gem = (255, 84, 112) if is_yendor else _pick_color(name, (66, 222, 246))
    # Golden chain arc
    d.arc([7, 4, 16, 14], start=180, end=360, fill=_tint(chain, 1.0))
    d.line([(7, 9), (10, 13)], fill=_tint(chain, 0.92))
    d.line([(16, 9), (13, 13)], fill=_tint(chain, 0.82))
    # Medallion pendant
    d.ellipse([8, 11, 15, 19], fill=_tint(chain, 1.08))
    d.ellipse([10, 13, 13, 17], fill=_tint(gem, 1.08))
    d.point([(11, 14)], fill=(255, 255, 255, 255))
    ed.ellipse([9, 12, 14, 18], fill=_tint(gem if is_yendor else (246, 206, 92), 0.95))
    return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=105)


def paint_container(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    low = name.lower()
    if "bag" in low or "sack" in low or "pack" in low:
        cloth = (96, 126, 168) if "holding" in low else (152, 114, 72)
        d.ellipse([6, 9, 17, 19], fill=_tint(cloth, 1.0))
        d.ellipse([7, 10, 13, 16], fill=_tint(cloth, 1.18, 8))
        d.rectangle([9, 6, 14, 9], fill=_tint(cloth, 0.92))
        d.line([(8, 9), (15, 9)], fill=(228, 182, 72, 255))  # golden drawstring
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=115)
    # Chest / Large Box / Ice Box
    wood = (164, 212, 232) if "ice" in low else ((136, 86, 48) if "chest" in low else (124, 88, 56))
    d.rectangle([4, 8, 19, 19], fill=_tint(wood, 1.0))
    d.rectangle([4, 7, 19, 11], fill=_tint(wood, 1.18, 8))  # lid highlight
    d.line([(4, 11), (19, 11)], fill=(38, 28, 22, 255))
    # Iron corner straps
    for bx in (6, 17):
        d.line([(bx, 7), (bx, 19)], fill=(122, 134, 154, 255))
    # Brass lock plate
    d.rectangle([10, 10, 13, 14], fill=(238, 194, 72, 255))
    d.point([(11, 12), (12, 12)], fill=(32, 24, 18, 255))
    return _finalize(img, emis, shadow_box=(4, 18, 19, 23), shadow_alpha=130)


def paint_lamp(magic: bool = False) -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    metal = (244, 202, 78) if magic else (208, 162, 66)
    flame = (96, 236, 255) if magic else (255, 196, 72)
    # Handle & cap
    d.arc([8, 4, 15, 9], start=180, end=360, fill=_tint(metal, 0.95))
    d.rectangle([7, 8, 16, 10], fill=_tint(metal, 1.12))
    # Glowing glass housing
    d.rectangle([8, 10, 15, 16], fill=_tint(flame, 1.05))
    d.rectangle([10, 11, 13, 14], fill=(255, 248, 214, 255))
    ed.rectangle([8, 10, 15, 16], fill=_tint(flame, 1.0))
    # Base
    d.rectangle([6, 16, 17, 19], fill=_tint(metal, 0.95))
    d.line([(7, 16), (16, 16)], fill=_tint(metal, 1.24, 12))
    return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=115)


def paint_gold() -> tuple[Image.Image, Image.Image]:
    img, emis, d, ed = _new_pair()
    # Glinting heap of golden sovereign coins
    for cx, cy in ((8, 15), (14, 15), (11, 13), (9, 17), (14, 17), (11, 16)):
        d.ellipse([cx - 3, cy - 2, cx + 3, cy + 2], fill=(238, 192, 62, 255))
        d.line([(cx - 2, cy - 1), (cx + 1, cy - 1)], fill=(255, 236, 134, 255))
        d.line([(cx - 2, cy + 1), (cx + 2, cy + 1)], fill=(176, 126, 34, 255))
    d.point([(10, 12), (15, 14)], fill=(255, 255, 230, 255))
    ed.point([(10, 12), (15, 14), (11, 15)], fill=(246, 204, 72, 255))
    return _finalize(img, emis, shadow_box=(5, 18, 18, 22), shadow_alpha=115)


def paint_key() -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    d.ellipse([5, 8, 11, 14], outline=(232, 192, 78, 255), width=2)
    d.line([(11, 11), (18, 11)], fill=(232, 192, 78, 255), width=2)
    d.line([(15, 12), (15, 15)], fill=(214, 172, 64, 255))
    d.line([(18, 12), (18, 14)], fill=(214, 172, 64, 255))
    return _finalize(img, emis, shadow_box=(6, 16, 18, 20), shadow_alpha=95)


def paint_food(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    low = name.lower()
    if "apple" in low:
        d.ellipse([7, 8, 17, 18], fill=(214, 46, 62, 255))
        d.ellipse([8, 9, 13, 14], fill=(244, 96, 108, 255))
        d.line([(12, 6), (12, 8)], fill=(116, 76, 44, 255))
        d.point([(13, 6), (14, 7)], fill=(76, 186, 84, 255))
        return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=105)
    if "orange" in low:
        d.ellipse([7, 8, 17, 18], fill=(242, 132, 34, 255))
        d.ellipse([8, 9, 13, 14], fill=(255, 184, 78, 255))
        d.point([(12, 7), (13, 7)], fill=(76, 186, 84, 255))
        return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=105)
    if "tin" in low:
        d.rectangle([7, 8, 16, 18], fill=(162, 174, 192, 255))
        d.rectangle([7, 8, 11, 18], fill=(208, 220, 236, 255))
        d.rectangle([8, 11, 15, 15], fill=(186, 62, 74, 255))
        return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=105)
    # Food ration / cram / lembas / tripe: hearty trail pack & bread loaf
    d.rectangle([5, 9, 18, 18], fill=(184, 128, 74, 255))
    d.rectangle([6, 9, 17, 12], fill=(224, 172, 108, 255))
    d.line([(5, 14), (18, 14)], fill=(126, 82, 46, 255))
    d.line([(10, 9), (10, 18)], fill=(142, 92, 52, 255))
    d.line([(14, 9), (14, 18)], fill=(142, 92, 52, 255))
    return _finalize(img, emis, shadow_box=(5, 18, 18, 22), shadow_alpha=110)


def paint_weapon(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    low = name.lower()
    blade = (212, 226, 242)
    if "silver" in low:
        blade = (234, 242, 252)
    elif "elven" in low or "runed" in low:
        blade = (164, 224, 244)
    elif "orc" in low:
        blade = (128, 136, 152)
    elif "dwarv" in low:
        blade = (188, 202, 222)
    if "bow" in low:
        d.arc([6, 4, 17, 20], start=270, end=90, fill=(166, 114, 66, 255), width=2)
        d.line([(11, 5), (11, 19)], fill=(216, 212, 198, 255))
        return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=95)
    if "arrow" in low or "bolt" in low or "dart" in low:
        d.line([(6, 18), (17, 7)], fill=(154, 108, 66, 255), width=2)
        d.polygon([(18, 6), (15, 7), (17, 9)], fill=_tint(blade, 1.05))
        d.line([(5, 17), (7, 19)], fill=(224, 72, 86, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 16, 22), shadow_alpha=90)
    if "spear" in low or "pole" in low or "lance" in low or "halberd" in low:
        d.line([(5, 19), (15, 9)], fill=(144, 98, 58, 255), width=2)
        d.polygon([(19, 5), (14, 8), (16, 10)], fill=_tint(blade, 1.08))
        return _finalize(img, emis, shadow_box=(5, 18, 17, 22), shadow_alpha=95)
    if "axe" in low:
        d.line([(6, 18), (16, 8)], fill=(138, 92, 54, 255), width=2)
        d.polygon([(13, 6), (19, 6), (19, 12), (14, 10)], fill=_tint(blade, 1.0))
        d.line([(19, 6), (19, 12)], fill=(244, 248, 255, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=105)
    if "dagger" in low or "knife" in low:
        d.line([(9, 16), (16, 9)], fill=_tint(blade, 1.05), width=2)
        d.line([(8, 13), (12, 17)], fill=(224, 178, 68, 255))
        d.line([(7, 18), (9, 16)], fill=(112, 74, 44, 255))
        return _finalize(img, emis, shadow_box=(7, 18, 16, 22), shadow_alpha=95)
    # Iconic diagonal sword / katana / saber
    d.line([(9, 15), (18, 6)], fill=_tint(blade, 1.0), width=3)
    d.line([(9, 14), (17, 6)], fill=(244, 248, 255, 255))
    d.line([(7, 13), (12, 18)], fill=(238, 192, 72, 255), width=2)
    d.line([(5, 19), (8, 16)], fill=(116, 76, 44, 255), width=2)
    return _finalize(img, emis, shadow_box=(5, 18, 17, 22), shadow_alpha=105)


def paint_armor(name: str) -> tuple[Image.Image, Image.Image]:
    img, emis, d, _ = _new_pair()
    low = name.lower()
    mat = (176, 190, 210)
    if "leather" in low or "wooden" in low or "hide" in low:
        mat = (146, 102, 62)
    elif "elven" in low:
        mat = (62, 142, 86)
    elif "silver" in low or "reflection" in low:
        mat = (224, 236, 248)
    elif "dragon" in low:
        mat = _pick_color(name, (196, 52, 68))
    elif "cloak" in low or "robe" in low:
        mat = _pick_color(name, (72, 84, 156))

    if "shield" in low:
        d.polygon([(6, 6), (17, 6), (17, 13), (12, 19), (6, 13)], fill=_tint(mat, 1.0))
        d.polygon([(7, 7), (12, 7), (12, 17), (7, 12)], fill=_tint(mat, 1.16, 8))
        d.line([(12, 7), (12, 18)], fill=(232, 188, 72, 255))
        d.line([(7, 11), (16, 11)], fill=(232, 188, 72, 255))
        return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=115)
    if "helm" in low or "hat" in low or "cap" in low or "hood" in low:
        d.chord([6, 6, 17, 17], start=180, end=360, fill=_tint(mat, 1.05))
        d.rectangle([6, 11, 17, 16], fill=_tint(mat, 0.92))
        d.line([(8, 13), (15, 13)], fill=(24, 30, 44, 255))
        d.line([(9, 7), (14, 7)], fill=_tint(mat, 1.24, 12))
        return _finalize(img, emis, shadow_box=(6, 17, 17, 21), shadow_alpha=110)
    if "boot" in low or "shoe" in low:
        d.rectangle([6, 8, 10, 17], fill=_tint(mat, 1.05))
        d.rectangle([6, 15, 12, 18], fill=_tint(mat, 0.95))
        d.rectangle([13, 9, 17, 18], fill=_tint(mat, 0.92))
        d.rectangle([13, 16, 19, 19], fill=_tint(mat, 0.84))
        return _finalize(img, emis, shadow_box=(5, 18, 19, 22), shadow_alpha=110)
    if "cloak" in low or "robe" in low or "wrapping" in low:
        d.polygon([(8, 6), (15, 6), (18, 19), (5, 19)], fill=_tint(mat, 1.0))
        d.polygon([(8, 6), (11, 6), (10, 19), (6, 19)], fill=_tint(mat, 1.16, 8))
        d.rectangle([10, 6, 13, 8], fill=(238, 194, 72, 255))
        return _finalize(img, emis, shadow_box=(5, 18, 18, 22), shadow_alpha=115)
    # Cuirass / mail
    d.rectangle([7, 7, 16, 18], fill=_tint(mat, 1.0))
    d.rectangle([5, 7, 8, 12], fill=_tint(mat, 1.12))
    d.rectangle([15, 7, 18, 12], fill=_tint(mat, 0.84))
    d.line([(8, 8), (15, 8)], fill=_tint(mat, 1.24, 10))
    d.line([(7, 14), (16, 14)], fill=(224, 180, 68, 255))
    return _finalize(img, emis, shadow_box=(6, 18, 17, 22), shadow_alpha=115)


# =========================================================================
# Master Dispatch: Returns (diffuse, emissive) or None (fallback to EPX)
# =========================================================================

def maybe_paint_bespoke_sprite(
    global_id: int,
    sheet: str,
    name: str,
) -> tuple[Image.Image, Image.Image] | None:
    low = name.lower()

    if sheet == "monsters":
        # 1. All 13 Playable Hero Roles (26 tiles: 676..701)
        if 676 <= global_id <= 701:
            base_role = low.split(",")[0].strip()
            female = low.endswith(",female")
            if base_role in HERO_ROLE_SPECS:
                return paint_hero_role(base_role, female)

        # 2. Pets (Dogs, Cats, Horses, Wolves)
        if "little dog" in low:
            return paint_dog((188, 138, 86), scale="small")
        if "large dog" in low:
            return paint_dog((156, 106, 62), scale="large")
        if low.startswith("dog,"):
            return paint_dog((174, 124, 74), scale="med")
        if "winter wolf" in low:
            return paint_dog((196, 222, 242), scale="wolf", glow_eyes=True)
        if "wolf" in low or "warg" in low:
            return paint_dog((112, 120, 136), scale="wolf")
        if "kitten" in low:
            return paint_cat((226, 148, 72), small=True)
        if "housecat" in low or "large cat" in low:
            return paint_cat((196, 132, 74), small=False)
        if "warhorse" in low:
            return paint_horse((134, 96, 62), armored=True)
        if "pony" in low or "horse" in low:
            return paint_horse((164, 114, 68), armored=False)

        # 3. Iconic Dungeon Monsters & Bosses
        if "grid bug" in low:
            return paint_grid_bug()
        if "floating eye" in low:
            return paint_floating_eye()
        if "newt" in low:
            return paint_newt_or_lizard((224, 164, 48), (226, 68, 52))
        if "gecko" in low or "iguana" in low or "chameleon" in low or "lizard" in low:
            return paint_newt_or_lizard((76, 186, 86), (168, 242, 114))
        if "lichen" in low:
            return paint_lichen()
        if "sewer rat" in low or "giant rat" in low:
            return paint_rat_or_jackal((126, 112, 102), is_rat=True)
        if "rock mole" in low or "woodchuck" in low:
            return paint_rat_or_jackal((174, 150, 124), is_rat=True)
        if "jackal" in low or "fox" in low or "coyote" in low:
            return paint_rat_or_jackal((186, 122, 62), is_rat=False)
        if "bat" in low:
            return paint_bat((142, 54, 72) if "vampire" in low else (96, 84, 108))
        if "cockatrice" in low or "chickatrice" in low:
            return paint_cockatrice()
        if "gelatinous cube" in low:
            return paint_blob_or_cube((84, 214, 232), cube=True)
        if "black pudding" in low:
            return paint_blob_or_cube((72, 64, 96), cube=False)
        if "black light" in low:
            return paint_sphere((92, 68, 136), (176, 128, 255), eyes=False)
        if "dark one" in low:
            return paint_humanoid_monster((128, 118, 152), (56, 48, 86), (184, 156, 232), weapon="staff", glow_eyes=(216, 128, 255), crown=True)
        if "acid blob" in low or "quivering blob" in low:
            return paint_blob_or_cube((132, 232, 76), cube=False)
        if _has_word(low, "ant", "beetle"):
            is_fire = _has_word(low, "fire")
            return paint_insect((216, 72, 42) if is_fire else (96, 72, 54), glow=(255, 116, 46) if is_fire else None)
        if _has_word(low, "bee", "wasp", "hornet"):
            return paint_insect((242, 196, 54), stripe=(36, 32, 42), winged=True)
        if _has_word(low, "spider", "scorpion", "centipede"):
            return paint_insect((88, 62, 108) if "spider" in low else (164, 92, 52))
        if _has_word(low, "snake", "viper", "cobra", "python", "naga", "worm", "eel"):
            if "red naga" in low:
                col, accent = (198, 48, 48), (238, 188, 68)
            elif "black naga" in low:
                col, accent = (74, 68, 96), (168, 154, 206)
            elif "golden naga" in low:
                col, accent = (218, 174, 52), (248, 224, 118)
            elif "guardian naga" in low:
                col, accent = (46, 168, 86), (226, 186, 74)
            elif "purple" in low:
                col, accent = (156, 78, 192), (226, 186, 74)
            elif _has_word(low, "snake", "naga"):
                col, accent = (58, 168, 82), (226, 186, 74)
            else:
                col, accent = (164, 118, 66), (226, 186, 74)
            return paint_serpent(col, accent, hood=_has_word(low, "cobra", "naga"))
        if _has_word(low, "kobold"):
            tunic = (146, 56, 62) if "lord" in low or "shaman" in low else (112, 78, 52)
            return paint_humanoid_monster((134, 112, 74), tunic, (214, 172, 68), ears="horns", weapon="dagger")
        if _has_word(low, "goblin", "hobgoblin"):
            return paint_humanoid_monster((74, 156, 78), (96, 72, 48), (186, 146, 72), ears="pointy", weapon="dagger")
        if "gnome" in low or "gnomish" in low:
            tunic = (84, 68, 168) if "wizard" in low else (54, 124, 156)
            return paint_humanoid_monster((226, 184, 144), tunic, (232, 188, 72), beard=(216, 216, 226), weapon="staff" if "wizard" in low else "dagger", crown="king" in low)
        if "dwarf" in low or "dwarv" in low:
            return paint_humanoid_monster((228, 184, 142), (146, 68, 56), (232, 188, 72), beard=(168, 96, 46), weapon="axe", crown="king" in low)
        if _has_word(low, "orc", "orcish", "uruk", "olog"):
            return paint_humanoid_monster((76, 122, 72), (68, 74, 92), (188, 54, 64), ears="pointy", weapon="sword")
        if "shopkeeper" in low:
            return paint_humanoid_monster((232, 192, 148), (46, 118, 86), (244, 202, 78), beard=(172, 156, 134), weapon="staff")
        if _has_word(low, "watchman", "guard", "soldier", "sergeant", "lieutenant", "captain") or "watch captain" in low:
            return paint_humanoid_monster((228, 188, 144), (156, 172, 196), (232, 188, 72), weapon="sword")
        if "nymph" in low:
            return paint_humanoid_monster((238, 206, 172), (62, 188, 142), (246, 216, 112), ears="pointy", weapon="none")
        if "leprechaun" in low:
            return paint_humanoid_monster((232, 190, 148), (42, 162, 68), (246, 208, 76), beard=(214, 108, 42), weapon="none")
        if "lich" in low:
            return paint_humanoid_monster((204, 212, 224), (74, 34, 112), (224, 184, 72), weapon="staff", glow_eyes=(164, 255, 112), crown=True)
        if "wizard of yendor" in low:
            return paint_humanoid_monster((214, 186, 168), (138, 28, 54), (246, 202, 76), beard=(224, 224, 236), weapon="staff", glow_eyes=(255, 86, 116), crown=True)
        if low.startswith(("death,", "pestilence,", "famine,")):
            robe = (36, 38, 52) if low.startswith("death") else ((62, 112, 54) if low.startswith("pestilence") else (136, 86, 44))
            eye = (255, 62, 86) if low.startswith("death") else ((156, 246, 84) if low.startswith("pestilence") else (255, 196, 64))
            return paint_humanoid_monster((216, 218, 226), robe, (224, 186, 82), weapon="scythe", glow_eyes=eye)
        if "zombie" in low or "skeleton" in low or "ghoul" in low:
            return paint_humanoid_monster((184, 198, 176), (72, 78, 92), (124, 132, 146), weapon="none", glow_eyes=(168, 242, 116))
        if "vampire" in low or "vlad" in low:
            return paint_humanoid_monster((218, 220, 232), (124, 24, 44), (226, 184, 76), weapon="none", glow_eyes=(255, 58, 78))
        if "troll" in low or "ogre" in low:
            return paint_humanoid_monster((92, 138, 86), (112, 76, 48), (176, 134, 76), ears="horns", weapon="axe")
        if "dragon" in low and "baby" not in low:
            sc = _pick_color(name, (186, 44, 58))
            belly = (232, 198, 124)
            eye = (255, 224, 86) if "red" not in low else (255, 168, 52)
            return paint_dragon(sc, belly, eye)
        if "mimic" in low:
            return paint_container("chest")
        if "gas spore" in low:
            return paint_sphere((146, 212, 134), (92, 148, 86))
        if "freezing sphere" in low:
            return paint_sphere((148, 242, 255), (62, 176, 236))
        if "flaming sphere" in low:
            return paint_sphere((255, 186, 68), (232, 74, 38))
        if "shocking sphere" in low:
            return paint_sphere((188, 224, 255), (104, 152, 248))
        if "beholder" in low:
            return paint_sphere((182, 76, 196), (112, 44, 132), eyes=True)
        if "hell hound" in low or "cerberus" in low:
            return paint_dog((196, 52, 44), scale="wolf", glow_eyes=True)
        if "dingo" in low:
            return paint_dog((198, 148, 82), scale="med")
        if any(k in low for k in ("jaguar", "lynx", "panther", "tiger", "displacer")):
            coat = (48, 52, 68) if ("panther" in low or "displacer" in low) else (226, 146, 58)
            return paint_cat(coat, small=False)
        if "vortex" in low:
            col = (244, 108, 42) if "fire" in low else ((134, 232, 255) if "ice" in low else ((184, 112, 246) if "energy" in low else (176, 188, 206)))
            return paint_elemental_or_vortex(col, vortex=True)
        if "elemental" in low:
            col = (246, 114, 42) if "fire" in low else ((64, 192, 242) if "water" in low else ((146, 116, 82) if "earth" in low else (206, 236, 252)))
            return paint_elemental_or_vortex(col, vortex=False)
        if "xorn" in low:
            return paint_xorn()
        if "mind flayer" in low:
            return paint_mind_flayer()
        if "angel" in low or "archon" in low or "couatl" in low or "ki-rin" in low:
            return paint_demon_or_angel((236, 238, 246), (248, 242, 214), (96, 232, 255), angelic=True)
        if _has_word(low, "balrog", "demon", "devil", "marilith", "vrock", "hezrou", "nalfeshnee", "succubus", "incubus", "imp", "manes", "horned", "asmodeus", "baalzebub", "orcus", "demogorgon", "gargoyle") or "pit fiend" in low:
            body = (126, 134, 152) if "gargoyle" in low else (186, 42, 54)
            return paint_demon_or_angel(body, (92, 34, 46) if "gargoyle" not in low else (92, 102, 118), (255, 198, 68), angelic=False)
        if any(k in low for k in ("ghost", "wraith", "shade", "barrow wight", "nazgul")):
            return paint_ghost_or_wraith((158, 224, 242) if "ghost" in low else (126, 92, 186))
        if "mummy" in low:
            return paint_humanoid_monster((214, 202, 172), (192, 178, 146), (138, 122, 92), weapon="none", glow_eyes=(246, 204, 72))
        if "golem" in low:
            col = _pick_color(name, (146, 156, 174))
            return paint_humanoid_monster(col, col, (224, 184, 72), weapon="none", glow_eyes=(255, 214, 86))
        if any(k in low for k in ("giant", "titan", "ettin", "cyclops", "minotaur")):
            return paint_humanoid_monster((186, 132, 94), (104, 72, 52), (214, 172, 72), ears="horns" if "minotaur" in low else "normal", weapon="axe")
        if "priest" in low or "oracle" in low:
            return paint_humanoid_monster((232, 192, 148), (222, 220, 214), (242, 198, 76), weapon="staff", glow_eyes=(255, 232, 134))
        if "elf" in low or "elven" in low or "hobbit" in low or "medusa" in low or "bugbear" in low or "gremlin" in low:
            col = (54, 146, 78) if ("elf" in low or "elven" in low or "medusa" in low) else (138, 96, 58)
            return paint_humanoid_monster((228, 192, 154) if "gremlin" not in low else (96, 154, 92), col, (228, 188, 76), ears="pointy", weapon="sword" if "elf" in low else "dagger")
        if "unicorn" in low or "pegasus" in low or "centaur" in low:
            coat = (238, 240, 248) if ("white" in low or "pegasus" in low) else ((64, 68, 84) if "black" in low else (178, 184, 196))
            return paint_horse(coat, armored=False)
        return None

    if sheet == "objects":
        # Exact contiguous NetHack 5.0.1 object ranges
        if 1088 <= global_id <= 1113:
            return paint_potion(name)
        if 1114 <= global_id <= 1156:
            return paint_scroll(name)
        if 1157 <= global_id <= 1200:
            return paint_spellbook(name)
        if 1201 <= global_id <= 1228:
            return paint_wand(name)
        if 964 <= global_id <= 991:
            return paint_ring(name)
        if 992 <= global_id <= 1004:
            return paint_amulet(name)
        if 1005 <= global_id <= 1011:
            return paint_container(name)
        if global_id in (1012, 1013):
            return paint_key()
        if global_id in (1017, 1018, 1019):
            return paint_lamp(magic=(global_id == 1019))
        if global_id == 1229:
            return paint_gold()
        if 1230 <= global_id <= 1265:
            return paint_gem_or_rock(name)
        if global_id == 1266:
            return paint_boulder_or_statue(is_statue=False)
        if global_id == 1267:
            return paint_boulder_or_statue(is_statue=True)
        if global_id in (1056, 1057):
            return paint_corpse_or_egg(is_egg=(global_id == 1057))
        if 1055 <= global_id <= 1087:
            return paint_food(name)
        if 1014 <= global_id <= 1054:
            return paint_tool(name)
        if 807 <= global_id <= 877:
            return paint_weapon(name)
        if 878 <= global_id <= 963:
            return paint_armor(name)
        return None

    return None
