# 02. Modernizing Plan: Dual-Native Desktop and Mobile UX

Created: Monday, December 28, 2026 · 11:19 PM PST

Goal: Keep 100% of classic NetHack 5.0.1 depth and keyboard speed while making the game immediately playable with a mouse on desktop and one thumb on mobile.

## 1. Dual-Native Input Philosophy

Every modern UI interaction translates cleanly into canonical NetHack commands sent to the WASM worker. The frontend never forks game rules or cheats simulation state.

* **Zero Friction for Veterans:** Every classic keybind works immediately on focus: `hjkl` and `yubn` movement, arrow keys, numpad, count prefixes, `g`/`G` run modifiers, single-letter actions like `q`, `r`, `z`, `w`, `W`, `e`, `t`, `d`, `s`, `,`, `<`, `>`, and `#` extended commands.
* **Zero Memorization for New Players:** Every common action is discoverable through direct tile clicks, hover tooltips, visual inventory drawers, and contextual action popovers showing valid verbs only.
* **Progressive Shortcut Learning:** Optional subtle keybind badges appear on buttons, such as `q` on Quaff or `s` on Search, teaching speed naturally over time.

## 2. Desktop Mouse Control Specification

| Gesture | Context | Translated NetHack Action |
| :--- | :--- | :--- |
| **Left-click empty floor or corridor** | Explored reachable tile | Client-side 8-way A* pathfinding streams step keys; halts immediately on hostile monster sight, HP drop, new message prompt, trap reveal, or item pickup prompt |
| **Left-click adjacent hostile monster** | Distance 1 | Single directional attack key toward monster tile |
| **Left-click ranged monster with weapon/wand selected** | Armed ranged slot | Fires or zaps along tile vector |
| **Left-click closed door** | Adjacent or reachable | Walks adjacent and sends `o` plus door direction |
| **Left-click stairs or ladder** | Standing on tile or reachable | Walks to tile and sends `<` or `>` |
| **Left-click item on hero tile** | Standing over loot | Sends `,` pickup or opens multi-item pickup drawer |
| **Right-click any tile** | Any explored tile | Opens contextual radial menu with valid verbs for that tile, such as Inspect `;`, Kick `^D`, Dip `#dip`, Pray `#pray`, Loot `#loot`, Search `s`, or Force Lock `#force` |
| **Hover any tile** | Always active | Floating compact tooltip showing monster name, pet/peaceful badge, item summary, or terrain hint |
| **Mouse wheel / drag** | Viewport | Smooth integer-snapped zoom `1x` to `4x` and camera pan with `Space` or `Center` snap back to hero |

## 3. Mobile Touch and Responsive Layout Specification

### Breakpoints
* **Desktop Wide ≥ 1024 px:** Full-bleed WebGL2 dungeon viewport, compact top-left message feed, top-right interactive minimap, bottom-left character status card, bottom-right 8-slot quick hotbar.
* **Tablet 768 to 1023 px:** Same layout with enlarged 44 px hit targets and slide-over inventory drawer.
* **Mobile Portrait < 768 px:** Top 2-line collapsible message bar, full-width pinch-zoomable dungeon canvas in center, compact status strip showing HP, Pw, AC, Dlvl, and active condition icons, plus thumb-reachable bottom action dock.

### Touch Gestures
* **Single Tap:** Same smart context behavior as desktop left-click.
* **Long Press 350 ms:** Opens the contextual verb radial menu for that tile.
* **Pinch Two Fingers:** Smooth viewport zoom with integer pixel snapping on release.
* **Two-Finger Drag or Empty-Edge Drag:** Pan camera across large 80 by 21 levels.
* **Bottom Thumb Dock:** Dedicated buttons for Wait `.`, Search `s`, Auto-Rest `20s`, Inventory `i`, Quick-Use Hotbar, Extended Command Palette `#`, and Keyboard toggle for players who want on-screen keys or Bluetooth keyboards.

## 4. Modern UI Systems Built Over NetHack Windows

### Visual Inventory Drawer
NetHack 5.0.1 passes `glyph_info` on every `add_menu` call. Our inventory drawer intercepts `WIN_INVEN` and `PICK_ONE` / `PICK_ANY` menus and renders:
* Category tabs: All, Weapons, Armor, Potions, Scrolls, Wands, Rings/Amulets, Tools, Food.
* Crisp 24 by 24 item sprite, BUC status color badge for Blessed, Uncursed, or Cursed, enchantment `+N`, stack count, and encumbrance bar.
* Direct action bar on item tap showing only valid NetHack verbs for that object class.
* Drag-or-pin button to assign any item to slots `1` through `8` on the bottom hotbar.

### Structured Status HUD and 30 Condition Badges
Instead of parsing 2 lines of ASCII text, `winweb.c` streams all 27 `BL_*` status fields and the 30-bit `BL_MASK_*` condition bitmask directly. The HUD displays:
* Segmented animated crimson HP bar and cyan Pw bar with low-HP pulse warning.
* Live AC, XP level, Dungeon Level branch badge, Gold, Hunger indicator, and Encumbrance indicator.
* Crisp 16 by 16 status pills with hover/tap explanations whenever Blind, Confused, Stunned, Hallucinating, Poisoned, Petrifying, Levitating, or Trapped is active.

### Interactive Minimap
* Renders the entire 80 by 21 floor at 3 by 3 pixels per tile with bright hero marker, emerald pet dot, red monster pips, gold loot pips, and cyan stair markers.
* Clicking or tapping anywhere on the minimap pans the camera or initiates safe pathfinding to that room.

### Onboarding, Accessibility, and Quality of Life
* **Instant Role Picker:** Visual 13-role selection screen with 48 by 48 portraits, race/alignment pills, difficulty rating for beginners, and one-click Quick Play as Valkyrie or Interactive Tutorial `tut-1` and `tut-2`.
* **Fuzzy Command Palette:** Pressing `/` or tapping `#` opens a fast searchable command modal for all NetHack extended commands with short plain-English descriptions.
* **Death Morgue, Save Integrity, and Run History:** Automatically stores finished runs in IndexedDB with cause of death, turn count, score, final inventory snapshot, and a **Pure Permadeath** or **Restored** integrity badge. Expose **Transfer Save** to export `.nhsav` and clear local storage for clean device handoff, plus **Emergency Backup** for disaster recovery against Safari IndexedDB eviction.
* **Accessibility:** Colorblind-safe indicator shapes, scalable UI font sizes, reduced-motion mode disabling screen shake and flicker, and full screen-reader announcements for the message log.
* **Offline PWA:** Service Worker precaches HTML, JS, WASM, `nhdat`, atlases, and audio so the entire game launches offline on flights or subways.
