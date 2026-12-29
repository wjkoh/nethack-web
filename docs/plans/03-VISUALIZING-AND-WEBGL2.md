# 03. Visualizing Plan: WebGL2 Shader-Core Pixel Art Pipeline

Created: Monday, December 28, 2026 · 11:19 PM PST

Reference Art: [style-4a-shadercore-crt.jpg](../concepts/style-4a-shadercore-crt.jpg) and [style-4b-modern-pixel.jpg](../concepts/style-4b-modern-pixel.jpg)

## 1. Visual Architecture Goals

* **Native Pixel Fidelity:** Render every dungeon tile at native 24 by 24 pixels with nearest-neighbor sampling and clean integer scaling so sprites stay razor sharp at any monitor DPI or phone screen size.
* **Locked 60 FPS Budget:** Keep full dungeon render time under 2.5 ms per frame on integrated laptop GPUs and mobile Safari WebGL2 using instanced draw calls.
* **Three Instant Visual Modes:**
  1. **Shader-Core CRT Mode:** Crisp 24 by 24 pixel sprites, dynamic torchlight, colored item bloom, subtle CRT scanlines, phosphor glow, and soft screen vignette matching Style 4A.
  2. **Clean Modern Pixel Mode:** Same dynamic lighting, colored glow, and animations with CRT scanlines and curvature switched off matching Style 4B.
  3. **Neo-ASCII Mode:** Caves-of-Qud style crisp terminal glyphs over pitch-black background using the exact `ttychar` and `color` values already streamed by `winweb.c`.

## 2. Four-Pass WebGL2 Rendering Pipeline

```mermaid
flowchart LR
    P1["Pass 1: Base Scene FBO\nBackground Tiles + Animated Liquids + Foreground Sprites + MG Shaders + Decals"] --> P2["Pass 2: Lighting & Shadow FBO\n2D Raycast Sight Mask + Normal-Mapped Torchlight + 99 Point-Light Emitters + Blue Fog"]
    P2 --> P3["Pass 3: Juice & Particle Pass\nSmooth Tween + Hit Flash + Floating Combat Text + Additive GPU Particles"]
    P3 --> P4["Pass 4: Post-Process Screen Pass\nOptional CRT Scanlines + Phosphor Bloom + Vignette + Screen Shake"]
```

### Pass 1: Instanced Dungeon and Entity Pass
Renders the 80 by 21 dungeon grid in 4 sorted layers using a single instanced quad VBO and packed 2048 by 2048 `RGBA8` texture atlases:
1. **Terrain Layer:** Draws `bgTile` from `bkglyphinfo` first so monsters, pets, and loot always sit cleanly on flagstones, corridors, ice, water, or lava. Animated shader UVs scroll and ripple pools, fountains, and molten lava.
2. **Biome Wall Layer:** Renders the 5 upstream wall sets with crisp ambient-occlusion tile edges. Optional tangent-space normal maps remain a Phase 4 toggle tested against chunky pixel clarity before enabling by default.
3. **Entity Layer:** Renders monsters, heroes, and objects using per-instance attributes for position, atlas UV, tint, animation frame, facing flip, and `mgFlags` bitmask.
4. **Decal and Selection Layer:** Draws `decal_pet`, `decal_pile`, highlight frames, and animated corner targeting brackets.

### Shader-Driven `MG_*` Treatments in Pass 1
The fragment shader inspects `mgFlags` directly per instance:
* `MG_STATUE` converts sprite luminance into warm sculpted limestone with specular edge contrast.
* `MG_INVIS` renders a translucent 35% alpha shimmering outline with subtle sine distortion.
* `MG_DETECT` renders a luminous cyan-violet holographic silhouette even over unexplored void.
* `MG_CORPSE` applies a low-saturation shadow grounding pass and subtle flat tilt.
* `MG_PET` adds a soft emerald ground halo beneath the companion plus the crimson `decal_pet` heart badge.

### Pass 2: Dynamic 2D Lighting and Fog of War
* **Hero Lantern and Wall Torches:** Computes a smooth 2D visibility polygon from the hero's lit line of sight plus flickering warm amber torches mounted along room walls.
* **Capped Active Point Lights:** Up to 99 tile types in `assets/manifest/nethack-5.0.1-catalog.json` carry emitter metadata, while the fragment shader evaluates strictly the **`MAX_LIGHTS = 24`** nearest visible emitters packed into a uniform array each frame. That guarantees 60 FPS on mobile Safari WebGL2 even in crowded late-game vaults.
* **Quantized Pixel Lighting:** Uses clean 3-band or soft-stepped light falloff so dynamic warm amber torches, cyan fountain bounce light, crimson ruby potion glow, and molten lava illuminate chunky 24 by 24 sprites without making pixel art look plastic or muddy.
* **Explored Fog of War:** Unseen explored tiles dim into a cool midnight-blue color grade matching Style 4A and 4B, while unexplored tiles stay pure obsidian black.

### Pass 3: Animation, Juice, and GPU Particles
Turn-based roguelikes feel alive through micro-animations that never delay fast keyboard input:
* **Input-Interruptible Tweening:** Smooth 85 ms ease-out slide when hero or monsters step between tiles; immediately snaps to final state if a fast keyboard player presses the next key early.
* **Combat Feedback:** 70 ms directional melee lunge, 2-frame pure-white hit flash on target sprite, subtle 3 px directional micro-shake on heavy hits, and crisp pixel-font floating callouts such as `MISS!`, `-6`, `CRIT!`, `LEVEL UP!`, or `ZAP!` derived from turn message deltas.
* **GPU Particle System:** Instanced 2 by 2 and 4 by 4 pixel particles for rising torch embers, fountain water mist, melee hit sparks, arcane spell trails, poison gas wisps, and explosion bursts.

### Pass 4: Post-Processing and CRT Shader
* **Bloom Extract and Kawase Blur:** Extracts bright emissive pixels from potions, torches, fountains, zaps, and explosions into a half-res additive glow buffer.
* **Toggleable CRT Pass:** Applies subtle horizontal scanlines, sub-pixel phosphor warmth, 1.5% edge vignette, and optional gentle screen curvature. Defaults to subtle balanced settings so text and tiles remain effortlessly readable.
* **WebGL2 Context Loss Recovery:** Listens for `webglcontextlost` and `webglcontextrestored`, cleanly rebuilding shaders, FBOs, and atlas textures from cached `ImageBitmap` assets without losing the active WASM game session.
