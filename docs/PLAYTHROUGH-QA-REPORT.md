# End-to-End Web UI Playthrough QA Report

Date: Tuesday, December 29, 2026 · 04:10 AM PST

## Scope of Live Browser Verification

Executed live headless Chrome playthroughs at 1280×820 across the real WebGL2 browser client using web-native inputs:

1. **Interactive Tutorial 1 (`tut-1.lua`):** Movement, diagonal steps, closed doors, locked door context-bar kick, secret door search, web trap untrap, cursed leather armor wear and remove-curse scroll, large box looting and wand extraction, dark-room spellbook reading and visual spell cards, potion drinking, and stairs descent.
2. **Interactive Tutorial 2 (`tut-2.lua`):** Stairs arrival, Modern floor engraving translation, and magic portal completion into Dungeon Level 1.
3. **Normal Dungeon Run:** Non-wizard descent from Start Modal through Book of Tyr prologue, auto-explore, visual inventory inspection, native Hero Attributes sheet, and browser save flow.
4. **All 13 NetHack 5.0.1 Classes to Ascension:** Full start-to-Ascension verification across Archeologist, Barbarian, Caveman, Healer, Knight, Monk, Priest, Ranger, Rogue, Samurai, Tourist, Valkyrie, and Wizard covering prologues, starting inventories, spellcasting cards, wishing for the Amulet of Yendor, Astral Plane High Altar offering, endgame disclosures, Ascension Victory modal, and Local Hall of Fame persistence.

## Findings and Fixes Applied

| ID | Severity | Area | Finding | Fix Applied |
| --- | --- | --- | --- | --- |
| QA-01 | Critical | Start Modal | Only 6 of 13 playable NetHack 5.0.1 classes were exposed in `STARTER_ROLES`. Caveman, Healer, Knight, Monk, Priest, Ranger, and Tourist were unreachable through the UI. | Added all 13 official NetHack 5.0.1 classes to `STARTER_ROLES` in `web/src/main.ts` with each role's live 24×24 pixel sprite in a compact grid. |
| QA-02 | Critical | Endgame Modals | Opening tall summary modals such as Ascension Victory and Death Morgue called `scrollIntoView` on the bottom footer button, scrolling past the top title and slicing off the Ascension crest and tombstone. | Added `autoScroll` control to `setContainerFocusedButton`, disabled auto-scroll during initial `initDialogKeyboardFocus`, and reset `modalCardEl.scrollTop = 0` on open while keeping auto-scroll during Tab and arrow navigation. |
| QA-03 | Critical | Outcome Parsing | `extractDeathCause` captured wizard-mode score-list boilerplate and carved it onto the tombstone and Hall of Fame. Cross-aligned Astral sacrifice survival and dungeon escapes were misclassified as `"You Have Perished"`. | Filtered score-list and wizard-mode boilerplate from `extractDeathCause` in `web/src/ui/textParser.ts`, recognized demigod and survival phrases, and added a dedicated `"Escaped the Dungeon!"` outcome tier in `web/src/main.ts`. |
| QA-04 | High | Tutorial 1 Untrap | Standing next to the spider web trap in Tutorial 1 produced no context-aware Untrap action because `DISARMABLE_TRAP_RE` omitted webs. | Added `spider web` and `web` to `DISARMABLE_TRAP_RE` in `web/src/ui/contextBubble.ts` so adjacent webs surface a pre-aimed Untrap button. |
| QA-05 | High | Inventory Verbs | Spellbooks displayed `"Study"` while Tutorial 1 instructs `"Read the spellbook"`, and weapons lacked a `"Quiver"` verb for missiles and throwable ammo. | Updated spellbook verb label to `"Read Spellbook"` and added a `"Quiver"` verb for arrows, bolts, darts, daggers, knives, spears, shuriken, boomerangs, and rocks in `web/src/ui/inventory.ts`. |
| QA-06 | High | Container Menu | Expanded `"Do what with the large box?"` options leaked raw lowercase NetHack text (`"both reversed; put in, then take out"` and `"stash one item into the large box"`). | Normalized both strings in `classifyDoWhatOption` in `web/src/ui/textParser.ts` to `"Put In, Then Take Out"` and `"Stash One Item"`. |
| QA-07 | Medium | World Bubbles | Targeting prompts such as `"Where do you want to be teleported?"` coalesced onto `"Picked up ..."` loot bubbles when arriving within 250 ms. | Restricted bubble coalescing in `web/src/main.ts` so questions and mismatched tones replace cleanly rather than stacking onto unrelated loot bubbles. |
| QA-08 | Medium | Bag Drawer | Closing the inventory drawer retained `expandedInvSlot`, causing the next click on that item after reopening Bag to collapse its verbs. | Reset `expandedInvSlot = null` whenever closing the Bag drawer in `web/src/main.ts`. |
| QA-09 | High | Start Modal | Caveman class card rendered with no 24×24 pixel sprite because `atlas.json` names the tile `cave dweller`. | Added `spriteLookup: "cave dweller"` on the Caveman role entry in `web/src/main.ts`. |
| QA-10 | High | Character Start | Clicking non-Valkyrie roles triggered redundant gender and `"Is this ok? [ynq]"` prompts because `-g` is not a valid NetHack 5.0.1 CLI flag. | Replaced invalid `-g` and `-a` flags with `-p <role> -r <race> -@` so all 13 classes jump straight into the Prologue without extra popups. |
| QA-11 | Medium | Modal Titles | `SELECT_MENU` prompts such as `"Is this ok? [ynq]"` displayed raw bracketed terminal key suffixes in modal headers. | Stripped trailing bracketed key prompts from `SELECT_MENU` headers in `web/src/main.ts`. |
| QA-12 | Medium | Quick-Belt HUD | Desktop `.quick-belt` used `flex-wrap: nowrap` inside `#status-panel`, clipping the second Quick-Belt button on the right edge. | Enabled `flex-wrap: wrap` on desktop `.quick-belt` in `web/src/ui/styles.css` while preserving horizontal scrolling on narrow mobile screens. |
| QA-13 | Medium | Secret Doors | `Dead End [Search Walls (5×)]` remained visible on screen even after `"You find a hidden door."` revealed the secret door. | Cleared `deadEndSearchPos` immediately inside `onMessage` whenever a hidden door or secret passage is found. |
| QA-14 | Medium | Stuck Doors | When opening a closed door failed with `"The door resists!"`, no one-press retry action appeared in the hero bar. | Added `stuckDoor` tracking in `web/src/main.ts` to surface a pre-aimed `Open Door` button in `#floor-bar` until the door opens or the hero steps away. |
