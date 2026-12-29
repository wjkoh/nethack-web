# Normal-Mode Dwarven Lawful Valkyrie Ascension Playthrough Log

Started: Tuesday, December 29, 2026 · 05:08 AM PST
Repository: `/Users/wjkoh/nethack-web` (starting commit `dda5af3`)
Character: Astrid, Dwarven Lawful Valkyrie (pure normal mode, zero wizard or debug flags)
Interface: Headless Chrome `1280x820` via real browser clicks, right-clicks, keyboard controls, HUD panels, and `.nhsav` save/import UI.

## Milestone Tracker

| Milestone | Status | Deepest Floor / Event | Verified `.nhsav` Checkpoint |
| --- | --- | --- | --- |
| 1. Early Dungeon (Dlvl 1 to 5) | In progress | Starting run | Pending |
| 2. Gnomish Mines and Minetown | Pending | — | — |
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
4. **Silent Auto-Explore stall in open doorways and silent safety stops** (Turn 303 on Dlvl 2, screenshot `dlvl02_exp7.png`):
   - **Symptom**: Standing in an open doorway and pressing `F` silently did nothing because `findAutoExploreTarget` allowed diagonal transitions across doorways while `findPathAStar` prohibited them, producing an unreachable frontier target. Safety stops (hostile nearby, low HP, hungry) also gave no bubble explanation on `F`.
   - **Fix**: Enforced the NetHack diagonal doorway rule inside `findAutoExploreTarget` in `web/src/engine/pathfinding.ts` to match `findPathAStar`, added explicit hero bubble explanations when `F` is paused by low HP, hunger, or a nearby hostile in `web/src/main.ts`, and added a doorway regression test in `web/test/ux.test.ts`.

## Playthrough Chronicle

- **05:08 AM PST**: Initialized normal-mode playthrough log and browser harness.
- **05:10 AM PST**: Started normal-mode Dwarven Lawful Valkyrie Astrid on Dlvl 1 and saved `dlvl01_start.nhsav` via the web UI Save and Download flow.
- **05:12 AM PST**: Found Bug 1 on Turn 2 when Auto-Explore halted after one corridor step; implemented continuous Auto-Explore, peaceful-monster awareness, and boulder safety (commit `cf982f9`).
- **05:44 AM PST**: Explored Dlvl 1 eastern and southern rooms, slew a grid bug on Turn 66 (18/18 HP), discovered a locked chest on Turn 96, saved `dlvl01_locked_chest.nhsav`, and fixed Bug 2 (one-click container Untrap and locked chest Force Lock promotion, commit `0914ce9`).
- **05:52 AM PST**: Forced chest lock, looted and wore uncursed Leather Armor (AC 6 → 4) plus Yellow Potion, escaped a bear trap while our pet slew two grid bugs, finished exploring Dlvl 1 (Turn 189, 18/18 HP), saved `dlvl01_explored.nhsav`, and fixed Bug 3 (Stairs auto-travel, minimap click snap, and bear trap Struggle Free priority, commit `0677b16`).
- **05:59 AM PST**: Descended to Dlvl 2 (Turn 211, saved `dlvl02_entry.nhsav`), spotted two fountains (future Excalibur!), slew a jackal and a goblin, looted and wore a +1 Orcish Helm (AC 4 → 2) plus Orcish Dagger and Slime Mold, caught and fixed Bug 4 (Auto-Explore doorway diagonal mismatch and silent safety stops), and saved `dlvl02_teleport.nhsav` at Turn 385.
