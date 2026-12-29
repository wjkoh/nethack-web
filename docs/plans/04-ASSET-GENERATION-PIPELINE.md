# 04. Asset Generation Plan: 1,047 Tiles, UI Icons, Normal Maps, and Audio

Created: Monday, December 28, 2026 · 11:19 PM PST

Source Manifest: [nethack-5.0.1-catalog.json](../../assets/manifest/nethack-5.0.1-catalog.json)

## 1. Core Asset Numbers and Zero-Gap Strategy

NetHack 5.0.1 defines 1,522 tile slots across `monsters.txt`, `objects.txt`, `other.txt`, and `decals.txt`. Deduplicating pixel-identical male/female monster pairs and shared item bitmaps yields **1,047 unique gameplay tiles**, split across four priority tiers:

| Tier | Scope | Unique Tiles | Target Release |
| :--- | :--- | ---: | :--- |
| **Bootstrap Fallback** | Palette-remapped and cleanly upscaled upstream 16 by 16 NetHack tiles | 1,047 | v0.1 Launch Core |
| **P0 MVP Bespoke** | 13 hero roles, starter pets, Dlvl 1 to 5 monsters, main dungeon walls, doors, stairs, fountains, altars, starter gear, potions, scrolls, gold, decals | 236 | v0.1 Launch Core |
| **P1 Mid-Game Bespoke** | Gnomish Mines and Sokoban biomes, level 4 to 9 monsters, all 25 traps, 32 zap beams, spell VFX, rings, amulets, wands, spellbooks, gems | 585 | v0.2 Post-Launch Art Pack |
| **P2 Late-Game Bespoke** | Gehennom and Fort Ludios biomes, level 10 to 18 monsters, 63 explosion tiles, swallow frames, drawbridges, lava, elemental terrain | 182 | v0.3 Post-Launch Art Pack |
| **P3 Endgame Bespoke** | Level 19+ bosses, Demon Lords, Riders, Quest Nemeses, rare uniques | 44 | v0.4 Post-Launch Art Pack |

**Scope Guardrail:** Never block v0.1 launch on P1 through P3 bespoke sprites. The palette-remapped Bootstrap Atlas plus all 236 bespoke P0 sprites deliver a cohesive, complete game from Dungeon Level 1 to the Astral Plane immediately while P1 through P3 roll out incrementally.

## 2. Locked 32-Color Master Palette and Style Bible

Consistency across 1,047 sprites requires strict visual rules enforced by code, never by eye alone:

* **Tile Canvas:** Strictly 24 by 24 pixels with 1-pixel dark obsidian outline `#0b0d14` on all characters, monsters, and foreground items so silhouettes pop cleanly over lit stone and dark fog.
* **Color Discipline:** Lock a curated 32-color dark fantasy palette anchored on midnight obsidian `#080a0f`, cool slate `#273142`, warm dungeon stone `#5f5a52`, amber torch gold `#ffae38`, arcane cyan `#2ce8f5`, ruby crimson `#e83b52`, emerald venom `#4cd964`, and bone highlight `#f0e6d2`.
* **Light Direction:** Uniform top-left key highlight for diffuse sprites; wall tiles carry paired procedural normal maps so real-time WebGL2 torches handle directional shading dynamically.
* **No Mix-Resolution Pixel Art:** Never mix 16 by 16, 24 by 24, and 64 by 64 texel densities on screen at once. Every sprite, tile, decal, and HUD icon snaps to the exact same texel grid.

## 3. Deterministic Asset Pipeline

```mermaid
flowchart LR
    Src["Sprite Sources\nBootstrap 16px + Bespoke 24px Sheets"] --> Clean["scripts/clean_sprites.py\nPalette Quantize + Alpha Trim + 1px Outline Check"]
    Clean --> Sheet["Contact Sheet QA\nVisual Review by Category"]
    Sheet --> Norm["scripts/gen_normals.py\nHeight-to-Normal Maps for 5 Wall Biomes"]
    Norm --> Pack["scripts/pack_atlas.py\n2048x2048 RGBA8 Atlas + UV JSON + Checksum"]
    Pack --> Web["web/public/assets/\natlas-diffuse.png + atlas-normal.png + atlas.json"]
```

### Step 1: Day-1 Bootstrap Atlas Generator
* Script: `scripts/build_bootstrap_atlas.py`
* Parses `upstream/nethack/win/share/{monsters,objects,other,decals}.txt` directly.
* Remaps upstream 16-color VGA palette into our cohesive 32-color dark fantasy palette, centers/scales onto 24 by 24 tiles with clean nearest-neighbor + pixel-aware outline enhancement, and populates every fallback slot.

### Step 2: Bespoke 24 by 24 Sprite Production Loop
* Batch sprites by cohesive family from `assets/manifest/nethack-5.0.1-catalog.json`, such as 13 hero classes together, 16 canine/feline pets together, 26 potions together, or 11 biome wall pieces together.
* Generate candidate pixel-art grids on a uniform 4 by 4 or 6 by 4 contact sheet against a flat magenta/chroma-key background using style-locked prompts referencing `docs/concepts/style-4b-modern-pixel.jpg`.
* Run `scripts/clean_sprites.py` to:
  1. Slice cells cleanly on exact grid boundaries and remove chroma-key background with zero fringe halo.
  2. Downsample/snap to exact 24 by 24 pixels using median/mode pixel quantization so anti-aliased fuzz disappears completely.
  3. Quantize strictly to the 32-color master palette using CIELAB nearest-color matching while preserving emissive accent hues.
  4. Enforce 1-pixel `#0b0d14` outline integrity on character and item sprites.
  5. Save verified sprites under `assets/sprites/bespoke/<sheet>/<tile_id>-<slug>.png`.

### Step 3: Contact-Sheet Visual QA Gate
* `scripts/build_contact_sheet.py` renders every new batch over both lit dungeon floor and dark fog-of-war backgrounds at `1x`, `2x`, and `3x` zoom.
* Visually inspect every contact sheet before marking `"status": "bespoke"` in `assets/manifest/nethack-5.0.1-catalog.json`. Reject muddy silhouettes, broken transparency, or off-palette colors.

### Step 4: Procedural Wall Normal Maps and Emissive Masks
* `scripts/gen_normals.py` converts height channels for all 5 wall biomes into tangent-space RGB normal maps (`atlas-normal.png`) so WebGL2 point lights shade brick bevels cleanly.
* `scripts/gen_emissive.py` generates an emissive mask texture (`atlas-emissive.png`) isolating glowing pixels for fountains, ruby potions, torches, lava, floating eyes, zap beams, and explosions so Pass 4 bloom lights only magical elements.

### Step 5: Automated GPU Atlas Packing
* `scripts/pack_atlas.py` packs all 1,522 tile IDs plus 99 UI/status/portrait icons into deterministic `2048x2048` PNG atlases with 2-pixel extruded edge padding to eliminate WebGL texture bleeding during fractional zoom.
* Emits `web/public/assets/atlas.json` mapping `tileId -> { atlas, x, y, w, h, hasNormal, hasEmissive, lightEmitter }`.
* Fails build if any tile `0..1521` is missing or if total compressed asset size exceeds 6 MB.

## 4. UI, Portrait, and Audio Asset Pipeline

* **UI Icons and Status Badges:** 30 status condition badges at 16 by 16 pixels for every `BL_MASK_*` flag, 8 core stat icons, 16 touch dock icons, 14 contextual radial verbs, and 6 9-slice UI panels packed into `atlas-ui.png`.
* **Hero Role Portraits:** 13 bespoke 48 by 48 portraits for character selection and optional HUD frame.
* **Modern Tactical SFX First for v0.1:** Synthesize 18 crisp procedural Web Audio SFX for footsteps, melee hit, miss, crit, door, gold, potion, scroll, zap, explosion, trap, stairs, pray, and pet cues with zero external audio download bloat.
* **Upstream Sound Decoding Deferred to v0.2:** `scripts/build_audio.py` uudecodes all 61 `.uu` WAV assets in `upstream/nethack/sound/wav/` to compact Opus/AAC clips once SoundLib `websound.c` lands after v0.1.
