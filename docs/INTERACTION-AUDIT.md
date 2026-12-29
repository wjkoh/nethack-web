# NetHack 5.0.1 Complete User Interaction Audit

Last Updated: Tuesday, December 29, 2026 · 12:43 AM PST

## Scope & Methodology

Every player interaction in NetHack 5.0.1 flows through the six blocking window-port callbacks in `engine/win/web/winweb.c`. Automated static analysis across all C99 source files in `upstream/nethack/src/*.c` identified:

- **72** `yn_function` / `yn` / `ynq` / `ynaq` call sites
- **43** `getlin` free-text input call sites
- **35** `getpos` map-coordinate targeting call sites
- **1** direct `nhgetch` call site in `src/cmd.c`
- **All player-facing commands** in `src/cmd.c` `extcmdlist[]`

## Complete Interaction Mapping Matrix

| Engine Callback | Upstream Pattern | Native Web Component | Status |
| :--- | :--- | :--- | :--- |
| `WEB_REQ_POSKEY` (`arg0=0`) | Normal dungeon turn commands | Smart click A* walk, bump attack, auto-open door, tile context bubble, 4-tab Actions Deck, Quick-Belt, Floor Context Bar | Implemented |
| `WEB_REQ_POSKEY` (`arg0=1`) | `getpos()` targeting: Teleport Control, Jump, Polearm, Bullwhip, Name Monster, Pay, Far-Look `;`, Travel `_` | Crosshair Map-Targeting Banner + direct `sendPosClick(tx, ty, 1)` on tile tap; `flags.tips = FALSE` suppresses terminal key tips | Implemented |
| `WEB_REQ_SELECT_MENU` (`PICK_ONE`) | Forced item pickers (`iflags.force_invmenu=TRUE`), roles, spells, extended commands | Categorized visual item cards with 24×24 sprites, BUC/enchant/charges pills, zero key prefixes | Implemented |
| `WEB_REQ_SELECT_MENU` (`PICK_ANY`) | Multi-item pickup, multi-drop, container looting | Interactive checkbox cards with `Select All` and `Confirm (N)` | Implemented |
| `WEB_REQ_YN` (empty `resp`) | Direction queries (`In what direction?`, `Loot in what direction?`) | Auto-consumes queued action direction or opens on-map 8-direction compass ring | Implemented |
| `WEB_REQ_YN` (empty `resp`) | Item fallback, count queries (`Split off how many?`), crystal ball (`What do you look for?`) | Clickable visual inventory card picker or numeric quantity chips | Implemented |
| `WEB_REQ_YN` (custom `resp` + `\033` hidden tail) | Container loot `:oibrs nq`, Ring finger `rl`, Hide/Web `hs`, Shopkeeper `ynq m`, Object Classes, Post-death disclosures | Slice strictly before `\033`, strip `or` tokens, render human labels such as `Take Out`, `Put In`, `Right Hand`, `Left Hand`, `Weapons`, `Armor`, and `Open Full Morgue` | Implemented |
| `WEB_REQ_GETLIN` | Blessed Class Genocide, Species Genocide, Wishing, Polymorph Control, Magic Marker Writing, Castle Musical Tune, Level Teleport, Vault Guard, Encyclopedia `/`, Engraving, Naming | Context-aware visual assist pickers: 24×24 monster and item sprite cards, live 392-monster and 427-item search, dwarf self-genocide warning, 7-key musical note keyboard, dungeon level presets | Implemented |
| `WEB_REQ_WAIT_DISPLAY` | Book of Tyr intro, Help, Conducts, Attributes, Overview, Tombstone | Reflowed serif RPG lore prose for narrative text; preformatted preserve for tombstones and tables | Implemented |
