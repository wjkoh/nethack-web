# Normal-Mode Dwarven Lawful Valkyrie Ascension Playthrough Log

Started: Tuesday, December 29, 2026 · 05:08 AM PST
Repository: `/Users/wjkoh/nethack-web` (starting commit `dda5af3`)
Character: Astrid, Dwarven Lawful Valkyrie (pure normal mode, zero wizard or debug flags)
Interface: Headless Chrome `1280x820` via real browser clicks, right-clicks, keyboard controls, HUD panels, and `.nhsav` save/import UI.

## Milestone Tracker

| Milestone | Status | Deepest Floor / Event | Verified `.nhsav` Checkpoint |
| --- | --- | --- | --- |
| 1. Early Dungeon (Dlvl 1 to 5) | Done | Dlvl 5 reached, XP Lv 3, AC 2, HP 34/34 | `dlvl05_entry.nhsav` |
| 2. Gnomish Mines and Minetown | In progress | Reached Gnomish Mines 2 (Dlvl 5), Turn 1582, HP 34/34 | `mines02_entry.nhsav` |
| 3. Oracle, Excalibur, and Sokoban | Pending | — | — |
| 4. Mid-Game, Valkyrie Quest, and Medusa | Pending | — | — |
| 5. Castle and Valley of the Dead | Pending | — | — |
| 6. Gehennom, Vlad, Wizard, and Ritual | Pending | — | — |
| 7. Ascension Run and Endgame Planes | Pending | — | — |

## Bugs and UX Issues Found and Fixed

1. **Single-step Auto-Explore, boulder auto-shove, and peaceful-monster stops** (Turn 2 on Dlvl 1, screenshot `dlvl01_explore1.png`, commit `cf982f9`):
   - **Symptom**: Pressing `F` for Auto-Explore walked only one tile into an unexplored corridor and stopped immediately. In addition, `isCellWalkable` treated boulders as walkable floor during auto-travel, `hasNearbyHostile` treated peaceful monsters like dwarves and shopkeepers as hostile, and queued `Rest` turns lacked a danger abort.
   - **Fix**: Added continuous frontier chaining in `web/src/main.ts` up to 60 steps per press with clean pauses on loot, features, doors, hostiles, damage, low HP, or hunger; added `isMonsterHostileAt`, `isExploreInterestingCell`, and boulder avoidance in `web/src/engine/pathfinding.ts`; added danger abort on queued rest turns; added regression tests in `web/test/ux.test.ts`.
2. **Chest Untrap required 3 steps and Locked Chest failed to show Force Lock** (Turns 95 to 96 on Dlvl 1, screenshots `dlvl01_chest_untrap_tabspace.png` and `dlvl01_chest_loot2.png`, commit `0914ce9`):
   - **Symptom**: Clicking `Untrap` on a floor chest opened the 9-direction compass instead of targeting the chest beneath the hero, and the follow-up trap-check prompt defaulted focus to `Done` instead of `Yes`. After NetHack reported `"Hmmm, the chest turns out to be locked."`, the floor bar chip updated to `Locked Chest` while the buttons stayed `Open / Loot | Untrap | Pick Up` instead of offering `Force Lock`.
   - **Fix**: Pre-aimed container `Untrap` with `dirKey: "."` and `ynAuto` for `"Check it for traps?"` in `web/src/main.ts` and `web/src/ui/contextBubble.ts`; preserved `pendingYnAuto` across extended-command and direction auto-selection; added `hasLockedRigidContainer` detection in `classifyFloorContainers` plus `"turns out to be locked"` matching so locked chests immediately expose `Unlock Box` or `Force Lock` even across save/reload boundaries; added regression tests in `web/test/ux.test.ts`.
3. **Minimap click wall-misses, missing Go to Stairs travel, and bear trap button priority** (Turns 109 to 189 on Dlvl 1, screenshots `dlvl01_room_food.png` and `dlvl01_exp5.png`, commit `0677b16`):
   - **Symptom**: When caught in a bear trap on a tile with floor items, `Pick Up` took primary focus over `Struggle Free`. After exploring a full floor, clicking a 3×3 pixel tile on the compact minimap silently failed if 1 pixel off onto a wall, and the Dead End bar offered no shortcut back to already-discovered Stairs Down.
   - **Fix**: Promoted `Struggle Free` via `prioritizeFeatureFirst = true` when trapped; added `findNearestSeenFeature` and `snapToNearestWalkable` in `web/src/engine/pathfinding.ts`; added `Go to Stairs Down` and `Go to Stairs Up` to `Actions Q` and `Go to Stairs Down` to the Dead End floor bar when stairs are discovered; snapped minimap clicks within 2 tiles to the nearest walkable floor; added regression tests in `web/test/ux.test.ts`.
4. **Silent Auto-Explore stall in open doorways and silent safety stops** (Turn 303 on Dlvl 2, screenshot `dlvl02_exp7.png`, commit `af09934`):
   - **Symptom**: Standing in an open doorway and pressing `F` silently did nothing because `findAutoExploreTarget` allowed diagonal transitions across doorways while `findPathAStar` prohibited them, producing an unreachable frontier target. Safety stops (hostile nearby, low HP, hungry) also gave no bubble explanation on `F`.
   - **Fix**: Enforced the NetHack diagonal doorway rule inside `findAutoExploreTarget` in `web/src/engine/pathfinding.ts` to match `findPathAStar`, added explicit hero bubble explanations when `F` is paused by low HP, hunger, or a nearby hostile in `web/src/main.ts`, and added a doorway regression test in `web/test/ux.test.ts`.
5. **Floor items on placeholder stone bgTile blocked Auto-Explore corridors and shop floor price tags missing** (Turns 681, 749, and 784 on Dlvl 3 and Dlvl 4, screenshots `dlvl03_shop_potion_floor.png`, `dlvl04_exp5.png`, `dlvl04_exp10.png`, commit `334c26c`):
   - **Symptom**: Whenever an item such as a spellbook or shuriken sat in a doorway or 1-tile corridor with a placeholder `stone` or `unexplored` `bgTile`, `isCellWalkable` treated the tile as solid stone and falsely reported `"No unexplored floor visible"`. Also, stepping onto a for-sale shop item showed `"Pick Up"` without its zorkmid price badge until picked up.
   - **Fix**: Updated `isCellWalkable` in `web/src/engine/pathfinding.ts` to ignore placeholder `stone`/`unexplored`/`nothing` `bgTile` beneath foreground objects (matching `webgl2.ts`); cached `(for sale, N zorkmids)` floor prices in `web/src/main.ts` so `#floor-bar` renders `N Au` tags immediately on shop items; added regression test in `web/test/ux.test.ts`.
6. **Item-covered doorways broke diagonal A* protection and ranged missile throwing took 4 clicks per throw** (Turns 999 to 1048 on Dlvl 4 and Dlvl 5, screenshots `dlvl05_eye_throw1.png` and `dlvl04_up_settled.png`, commit `54dd2ae`):
   - **Symptom**: When a floor item lay inside an open doorway with a placeholder `stone` `bgTile`, `isDoor` failed to recognize it as a doorway, causing A* auto-travel to attempt an illegal diagonal move into the doorway and stall. Additionally, throwing shuriken or daggers at a Floating Eye required opening Bag and clicking `Throw` for every single projectile.
   - **Fix**: Added `isDoorCell` in `web/src/engine/pathfinding.ts` inferring doorways under items from flanking wall geometry; added quivered/throwable missile `Fire`/`Throw` slots to `renderQuickBelt` in `web/src/main.ts` so ranged attacks take one hotkey press (`3` + direction); added regression test in `web/test/ux.test.ts`.
7. **Out-of-LOS remembered peaceful monsters in Gnomish Mines falsely froze Auto-Explore** (Turn 1188 on Gnomish Mines 1, screenshots `mines1_exp2.png` and `mines1_dwarf_hover.png`, commit `4fc6c5e`):
   - **Symptom**: After a peaceful Mines dwarf stepped behind a wall out of line of sight (`!canspotmon`), NetHack left the remembered dwarf glyph on the map cell while removing it from `WEB_OP_MON_LIST`. Because `hasNearbyHostile` scanned `session.cells` and defaulted any monster tile absent from `session.monsters` to hostile, pressing `F` froze with `"Hostile monster nearby — Auto-Explore paused."` even with zero live hostiles nearby.
   - **Fix**: Added `hasNearbyLiveHostile` in `web/src/engine/pathfinding.ts` using authoritative `WEB_OP_MON_LIST` telemetry when active (falling back to `cells` only if telemetry is absent or saturated at 32+ monsters), wired `hasNearbyHostile` in `web/src/main.ts` to use it, and added regression tests in `web/test/ux.test.ts`.
8. **Orange gems and tin tools offered Eat in floor bar, Force Lock needed 2 clicks, and Go to Stairs paused silently on hostiles** (Turns 1207 to 1385 on Gnomish Mines 1, screenshots `mines1_box_force.png` and `mines1_e1.png`):
   - **Symptom**: Stepping on `an orange gem` rendered `Orange Gem | Pick Up | Eat` because the floor edible regex matched `/\b(orange|tin)\b/i` without excluding non-edible nouns (gems, potions, whistles, kits). Clicking `Force Lock` on a locked box opened a secondary confirmation modal focused on `Done` instead of `Yes`, and `Go to Stairs Down` cancelled silently when a hostile was within 7 tiles.
   - **Fix**: Added `isEdibleItemName` in `web/src/ui/inventory.ts` and shared it with `web/src/main.ts`; pre-armed `ynAuto` (`force its lock?` -> `y`) on `#floor-bar` `Force Lock`; added a clear `"Hostile monster nearby — travel paused."` bubble in `goto_feature`; added regression tests in `web/test/ux.test.ts`.

## Playthrough Chronicle

- **05:08 AM PST**: Initialized normal-mode playthrough log and browser harness.
- **05:10 AM PST**: Started normal-mode Dwarven Lawful Valkyrie Astrid on Dlvl 1 and saved `dlvl01_start.nhsav` via the web UI Save and Download flow.
- **05:12 AM PST**: Found Bug 1 on Turn 2 when Auto-Explore halted after one corridor step; implemented continuous Auto-Explore, peaceful-monster awareness, and boulder safety (commit `cf982f9`).
- **05:44 AM PST**: Explored Dlvl 1 eastern and southern rooms, slew a grid bug on Turn 66 (18/18 HP), discovered a locked chest on Turn 96, saved `dlvl01_locked_chest.nhsav`, and fixed Bug 2 (one-click container Untrap and locked chest Force Lock promotion, commit `0914ce9`).
- **05:52 AM PST**: Forced chest lock, looted and wore uncursed Leather Armor (AC 6 → 4) plus Yellow Potion, escaped a bear trap while our pet slew two grid bugs, finished exploring Dlvl 1 (Turn 189, 18/18 HP), saved `dlvl01_explored.nhsav`, and fixed Bug 3 (Stairs auto-travel, minimap click snap, and bear trap Struggle Free priority, commit `0677b16`).
- **05:59 AM PST**: Descended to Dlvl 2 (Turn 211, saved `dlvl02_entry.nhsav`), spotted a fountain, sink, and Kiltamagh's bookstore, slew a jackal and goblin, wore a +1 Orcish Helm (AC 4 → 2), caught and fixed Bug 4 (commit `af09934`), and reached Dlvl 3 (Turn 494, saved `dlvl03_entry.nhsav`).
- **06:06 AM PST**: Explored Dlvl 3, identified an Acid Blob via hover tooltip, slew it plus two jackals and two sewer rats, located Gliwice's Liquor Emporium (verified `Pay Bill (133 Au)` and `Unpaid` inventory badges) and the Gnomish Mines staircase, descended to Main Dungeon Dlvl 4 (Turn 721, saved `dlvl04_entry.nhsav`), kicked open a locked door, ate Food Ration via Quick-Belt `1`, reached **XP Level 2** (HP 25/25, Pw 2/2), collected 7 shuriken, saved `dlvl04_secret_door.nhsav` at Turn 802, and fixed Bug 5 (commit `334c26c`).
- **06:24 AM PST**: Verified Budereyri's general store (`Velvet Spellbook | 133 Au`), reached **XP Level 3** (HP 34/34, Stealth unlocked), descended to **Dlvl 5** (`dlvl05_entry.nhsav` — **Milestone 1 complete**), slew a Floating Eye at range using shuriken and dagger, climbed back to Dlvl 3, grabbed a Food Ration, descended into **Gnomish Mines Level 1** (`mines01_entry.nhsav`, Turn 1104), and fixed Bug 6 (item-covered doorway detection and Quick-Belt 1-key ranged throw/fire).
