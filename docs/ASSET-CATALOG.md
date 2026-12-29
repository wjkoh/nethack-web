# NetHack 5.0.1 Web Visual and Audio Asset Catalog

Created: Monday, December 28, 2026 · 11:12 PM PST

Source Commit: `NetHack-5.0.1_Release` (`08eef34d844507c0da7366bb3d06edfd60bedc28`)

Art Direction: **Style 4A / 4B Top-Down Shader-Core Pixel Art** at native 24 by 24 pixels per tile, paired with real-time WebGL2 raycasted torchlight, colored point-light bloom, smooth motion tweening, floating combat callouts, and a one-click CRT shader toggle.

Machine-readable manifest: [nethack-5.0.1-catalog.json](../assets/manifest/nethack-5.0.1-catalog.json)

## 1. Executive Asset Summary

Every count below is extracted directly from `upstream/nethack/win/share/{monsters,objects,other,decals}.txt`, `include/{monsters,objects,artilist,botl,display}.h`, and `sound/wav/*.uu`. Deduplicating pixel-identical male/female monster pairs and shared unidentified item bitmaps cuts the bespoke pixel-art workload from 1,522 slots down to **1,047 unique tiles**.

| Asset Group | Upstream Slots | Deduplicated Unique Art | Priority P0 MVP | Light Emitters | Notes |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Monsters and Heroes** | 789 | 432 | 126 | 21 | 392 species across 58 classes, 36 distinct male/female pairs, plus invisible monster |
| **Objects and Loot** | 483 | 399 | 61 | 30 | 16 object classes; 34 named artifacts can receive optional aura overlays |
| **Terrain, Traps, and FX** | 243 | 209 | 42 | 48 | 5 dungeon wall biomes, 25 traps, 32 zap beams, 63 explosion tiles, 8 swallow frames, 6 warnings |
| **Tile Decals** | 7 | 7 | 7 | 0 | Pet heart, multi-item pile badge, and 4 highlight frames from `decals.txt` |
| **Total Core Tile Art** | **1522** | **1047** | **236** | **99** | 100% coverage guaranteed via palette-matched fallback until every P1 to P3 sprite is painted |

### Priority Rollout Tiers

| Tier | Scope | Unique Sprites | Ship Milestone |
| :--- | :--- | ---: | :--- |
| **P0 MVP** | All 13 hero classes, starter pets, Dlvl 1 to 5 monsters, main dungeon walls, doors, stairs, fountains, altars, starter gear, potions, scrolls, gold, decals | 236 | Phase 3 Playable Vertical Slice |
| **P1 Mid-Game** | Gnomish Mines and Sokoban wall biomes, level 4 to 9 monsters, all 25 traps, 32 zap beams, spell VFX, rings, amulets, wands, spellbooks, gems | 585 | Phase 4 Mid-Game Complete |
| **P2 Late-Game** | Gehennom and Fort Ludios biomes, level 10 to 18 monsters, 63 explosion frames, swallow frames, drawbridges, lava, elemental terrain | 182 | Phase 4 Full Dungeon Complete |
| **P3 Endgame and Rare** | Level 19+ bosses, Demon Lords, Riders, Quest Nemeses, rare unique monsters | 44 | Phase 5 100% Bespoke Polish |

## 2. Terrain, Walls, Traps, and Spell FX Breakdown

Parsed from `win/share/other.txt`.

| Category | Upstream Slots | Unique Bitmaps | WebGL2 Shader / Animation Enhancement |
| :--- | ---: | ---: | :--- |
| **explosions_3x3** | 63 | 63 | 7 elemental types by 3 by 3 grid: dark, noxious, muddy, wet, magical, fiery, frosty; pair with additive GPU particles |
| **zap_beams** | 32 | 28 | 8 beam types by 4 orientations: missile, fire, frost, sleep, death, lightning, poison gas, acid; add emissive glow trail |
| **traps** | 25 | 25 | 25 distinct traps from arrow trap and spiked pit to vibrating square and magic portal |
| **walls_main_dungeon** | 11 | 4 | 11 tile bitmask pieces; add procedural normal map for dynamic torch shading |
| **liquids_elemental_drawbridges** | 11 | 11 | Animated 3-frame shader ripples for pool, water, lava, cloud, and air |
| **walls_gnomish_mines** | 11 | 11 | 11 rough-hewn mine rock pieces with timber brace accents |
| **walls_gehennom** | 11 | 4 | 11 dark volcanic basalt pieces with subtle ember cracks |
| **walls_fort_ludios** | 11 | 4 | 11 dressed fortress masonry pieces with iron trim |
| **walls_sokoban** | 11 | 4 | 11 carved temple block pieces with high-contrast edge bevels |
| **dungeon_furniture** | 9 | 9 | 5 alignment altars, grave, throne, sink, animated bubbling cyan fountain |
| **spell_and_combat_vfx** | 9 | 9 | Dig beam, flash beam, boomerang left/right, 4 shield frames, poison cloud |
| **stairs_and_ladders** | 8 | 8 | 8 directional stair and branch ladder variants with subtle depth gradient |
| **swallow_frames** | 8 | 8 | 8-piece border frame when hero is engulfed by a monster |
| **doors_bars_trees** | 7 | 6 | Open/closed horizontal and vertical doors, iron bars, dungeon tree |
| **floors_corridors_engravings** | 6 | 6 | Lit and dark room floor, corridor, and subtle Elbereth/engraving gleam |
| **warning_glyphs** | 6 | 6 | 6 escalating danger radar icons for Warning intrinsic |
| **void_and_unexplored** | 2 | 1 | Pitch-black unexplored void and fog-of-war dim tint |
| **solid_stone** | 1 | 1 | Solid excavated rock base |
| **cursor_valid_position** | 1 | 1 | Animated corner-bracket tile selector |

## 3. Object and Loot Breakdown

Parsed from `win/share/objects.txt` and `include/objects.h`.

| Object Class | Upstream Slots | Unique Bitmaps | Visual Strategy |
| :--- | ---: | ---: | :--- |
| **weapon_and_ammo** | 88 | 88 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **armor_and_gear** | 80 | 77 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **tool_and_container** | 51 | 39 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **spellbook** | 44 | 41 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **scroll** | 43 | 3 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **gem_and_stone** | 34 | 10 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **food_and_corpse** | 32 | 32 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **ring** | 29 | 29 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **wand** | 28 | 28 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **potion** | 26 | 26 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **amulet** | 17 | 16 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **rock_boulder_statue** | 4 | 3 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **strange_or_generic** | 2 | 2 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **ball_and_chain** | 2 | 2 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **venom** | 2 | 2 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |
| **coin** | 1 | 1 | Native 24 by 24 crisp silhouette; reused cleanly in inventory grid and hotbar |

NetHack 5.0.1 defines **34 named artifacts** in `include/artilist.h`, including Excalibur, Mjollnir, Grayswandir, Stormbringer, Magicbane, Frost Brand, and Fire Brand. Each artifact inherits its base weapon or tool sprite and can receive an optional emissive rune shader tint in WebGL2.

## 4. Monster and Hero Roster Breakdown

Parsed from `win/share/monsters.txt` and `include/monsters.h`: **789 tile slots** covering **392 species** across 58 monster classes, deduplicated to **432 unique sprites**. Only 36 species use distinct male and female bitmaps in upstream NetHack 5.0.1.

| Monster Class | Tile Slots | Unique Bitmaps |
| :--- | ---: | ---: |
| **S_HUMAN** | 154 | 87 |
| **S_DEMON** | 58 | 31 |
| **S_DRAGON** | 48 | 24 |
| **S_DOG** | 28 | 18 |
| **S_GIANT** | 22 | 13 |
| **S_GOLEM** | 22 | 11 |
| **S_ZOMBIE** | 20 | 11 |
| **S_ORC** | 18 | 9 |
| **S_FELINE** | 16 | 11 |
| **S_MUMMY** | 16 | 8 |
| **S_NAGA** | 16 | 8 |
| **S_LIZARD** | 16 | 8 |
| **S_HUMANOID** | 14 | 8 |
| **S_QUADRUPED** | 14 | 7 |
| **S_FUNGUS** | 14 | 7 |
| **S_ANT** | 12 | 9 |
| **S_EYE** | 12 | 6 |
| **S_IMP** | 12 | 6 |
| **S_UNICORN** | 12 | 6 |
| **S_VORTEX** | 12 | 6 |
| **S_SNAKE** | 12 | 6 |
| **S_YETI** | 12 | 6 |
| **S_EEL** | 12 | 6 |
| **S_RODENT** | 10 | 5 |
| **S_SPIDER** | 10 | 5 |
| **S_ANGEL** | 10 | 7 |
| **S_ELEMENTAL** | 10 | 5 |
| **S_TROLL** | 10 | 5 |
| **S_KOBOLD** | 8 | 4 |
| **S_WORM** | 8 | 4 |
| **S_BAT** | 8 | 4 |
| **S_GNOME** | 8 | 8 |
| **S_KOP** | 8 | 4 |
| **S_LICH** | 8 | 4 |
| **S_PUDDING** | 8 | 4 |
| **S_VAMPIRE** | 8 | 4 |
| **S_BLOB** | 6 | 3 |
| **S_COCKATRICE** | 6 | 3 |
| **S_GREMLIN** | 6 | 3 |
| **S_JELLY** | 6 | 3 |
| **S_MIMIC** | 6 | 3 |
| **S_NYMPH** | 6 | 3 |
| **S_PIERCER** | 6 | 3 |
| **S_CENTAUR** | 6 | 3 |
| **S_OGRE** | 6 | 4 |
| **S_WRAITH** | 6 | 4 |
| **S_SPECIAL** | 5 | 4 |
| **S_TRAPPER** | 4 | 2 |
| **S_XAN** | 4 | 2 |
| **S_LIGHT** | 4 | 2 |
| **S_JABBERWOCK** | 4 | 2 |
| **S_QUANTMECH** | 4 | 3 |
| **S_RUSTMONST** | 4 | 2 |
| **S_GHOST** | 4 | 2 |
| **S_LEPRECHAUN** | 2 | 2 |
| **S_ZRUTY** | 2 | 1 |
| **S_UMBER** | 2 | 1 |
| **S_XORN** | 2 | 1 |
| **S_WORM_TAIL** | 2 | 1 |

## 5. Shader-Driven Variants That Save Hundreds of Sprites

NetHack 5.0.1 passes rich `glyphflags` on every `print_glyph` call. Our WebGL2 sprite shader uses these flags to render state variants dynamically without duplicating art files:

| Engine Flag | Hex Mask | Real-Time WebGL2 Visual Treatment |
| :--- | :--- | :--- |
| **MG_HERO** | `0x00001` | Dynamic warm lantern light attached to player tile, subtle breathing bob, directional facing flip |
| **MG_PET** | `0x00010` | Renders `decal_pet` crimson heart badge and soft friendly emerald ground ring |
| **MG_STATUE** | `0x00040` | Grayscale stone-chisel shader applied to any monster sprite; avoids drawing 392 separate statue sprites |
| **MG_CORPSE** | `0x00002` | Fallen flattened orientation or desaturated tint over base corpse/species sprite |
| **MG_INVIS** | `0x00004` | Translucent wavy refraction silhouette when player has See Invisible |
| **MG_DETECT** | `0x00008` | Telepathy/monster-detection cyan-violet outline visible through unexplored void |
| **MG_RIDDEN** | `0x00020` | Steed mount badge overlay |
| **MG_OBJPILE** | `0x00080` | Renders `decal_pile` multi-item corner badge so loot stacks stand out immediately |

## 6. Modern UI, HUD, and Touch Assets

Beyond the 1,047 dungeon tiles, the dual-native desktop and mobile interface requires a compact, unified UI icon set:

| UI Asset Set | Count | Purpose |
| :--- | ---: | :--- |
| **Status Condition Badges** | 30 | One crisp 16 by 16 pixel icon for every `BL_MASK_*` condition in `include/botl.h`: Blind, Confused, Stunned, Hallucinating, Poisoned, Petrifying, Slimed, Levitating, Flying, Deaf, Strangled, Trapped, Sleeping, Paralyzed, and more |
| **Hero Role Portraits** | 13 | 48 by 48 pixel portraits for character selection and optional HUD frame across all 13 NetHack roles |
| **HUD Core Stat Icons** | 8 | HP heart, Pw mana bolt, AC shield, Dungeon Level stairs, Gold coin, Hunger apple, XP star, Encumbrance pack |
| **Touch and Action Dock Icons** | 16 | Wait, Search, Kick, Open/Close, Loot, Inventory, Spells, Extended Commands, Rest, Auto-Explore, Map Zoom, Settings, CRT Toggle, Sound Mute, Help, Save |
| **Contextual Radial Verbs** | 14 | Quaff, Read, Eat, Wield, Wear, Zap, Throw, Dip, Pray, Engrave, Untrap, Apply, Drop, Inspect |
| **9-Slice Pixel UI Chrome** | 6 | Translucent dark slate frame, gold-trimmed active frame, segmented HP/Pw bar caps, minimap frame, tooltip box, modal dialog frame |
| **Pixel Bitmap / Web Font** | 2 | Crisp pixel display font for HUD and combat popups plus readable monospace font for Help and Guidebook text windows |

## 7. WebGL2 Shader and Particle Assets

* **Torchlight and Wall Normal Maps:** Procedural brick normal map for each of the 5 wall biomes so dynamic torchlight catches stone edges.
* **2D Raycast Shadow Visibility Mask:** Real-time soft-edge visibility and warm torch falloff blended against deep midnight-blue explored fog-of-war.
* **Particle Sprites:** 6 tiny procedural pixel particles for torch embers, fountain water droplets, blood/hit sparks, magic arcane sparkles, poison bubbles, and dust motes.
* **Post-Processing Shaders:** Toggleable CRT scanline, phosphor bloom, subtle curvature, and hit-flash / screen-shake / chromatic-aberration feedback.

## 8. Audio Assets and NetHack 5.0.1 SoundLib

Upstream NetHack 5.0.1 ships **61 `.uu` WAV audio files** in `sound/wav/` covering musical instruments, level-up/down chimes, and squeaks, plus a 5-channel `sound_procs` interface documented in `doc/sound.txt`.

* **Decoded Upstream Assets:** Decode all 61 `.uu` files during build to lightweight OGG/Opus or WebM clips for instruments like bugles, flutes, harps, horns, drums, bells, and XP fanfare.
* **Modern Tactical SFX Additions:** Add 18 short retro-synthesized Web Audio SFX for footsteps, melee hit, melee miss, critical hit, door creak, gold clink, potion gulp, scroll crackle, zap beam, explosion boom, trap snap, stairs, altar pray, and pet bark/meow.
* **Optional Dungeon Ambience:** Subtle procedural low-pass cavern drone and distant water drip tied to `SOUND_TRIGGER_AMBIENCE`, muted by default until first click.
