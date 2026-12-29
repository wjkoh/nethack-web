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

1. **Single-step Auto-Explore, boulder auto-shove, and peaceful-monster stops** (Turn 2 on Dlvl 1, screenshot `dlvl01_explore1.png`):
   - **Symptom**: Pressing `F` for Auto-Explore walked only one tile into an unexplored corridor and stopped immediately. In addition, `isCellWalkable` treated boulders as walkable floor during auto-travel, `hasNearbyHostile` treated peaceful monsters like dwarves and shopkeepers as hostile, and queued `Rest` turns lacked a danger abort.
   - **Fix**: Added continuous frontier chaining in `web/src/main.ts` up to 60 steps per press with clean pauses on loot, features, doors, hostiles, damage, low HP, or hunger; added `isMonsterHostileAt`, `isExploreInterestingCell`, and boulder avoidance in `web/src/engine/pathfinding.ts`; added danger abort on queued rest turns; added regression tests in `web/test/ux.test.ts`.

## Playthrough Chronicle

- **05:08 AM PST**: Initialized normal-mode playthrough log and browser harness.
- **05:10 AM PST**: Started normal-mode Dwarven Lawful Valkyrie Astrid on Dlvl 1 and saved `dlvl01_start.nhsav` via the web UI Save and Download flow.
- **05:12 AM PST**: Found Bug 1 on Turn 2 when Auto-Explore halted after one corridor step; implemented continuous Auto-Explore, peaceful-monster awareness, and boulder safety.
