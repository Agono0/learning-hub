# 04.96 State and error detail for favorites, recent pages, pinned pages and sidebar sections

Per state and per error detail that deepens PGS-270, PGS-271, PGS-272 and PGS-273. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-01-core-model.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-270 to 273 give the main rules; limit, ordering, access loss, undo and reset states are not written out.

### PGS-1100 [ ] Favorite add and limit

- **Parent / sub-features:** deepens PGS-270. Children .1 rules, .2 states, .3 errors.
- **What it does:** A favorite is per person and per workspace and never visible to others, per PGS-270 rule 1.
- **Rules and edge cases:**
  1. A favorite is per person and per workspace and never visible to others, per PGS-270 rule 1.
  2. The list holds 50 and the 51st add is refused naming the limit with a link to manage, per rule 2.
  3. The add action is in the page menu, the sidebar row menu and the palette and all use one endpoint, per rule 7.
  4. Adding an existing favorite is a no op that says already a favorite.
  5. A failed add keeps the menu state and shows the reason.
  6. New favorites go to the end, per rule 3.
  7. The add is announced.
  8. The limit is a labeled proposal.
- **Data:** none new.
- **API and events:** favorites endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/favorites/add.ts` (new).
- **Dependencies:** PGS-270
- **Acceptance:**
  - [ ] Limit stated.
  - [ ] One endpoint.
  - [ ] No duplicate.
- **Test plan:** favorite add tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1101 [ ] Favorite order and access

- **Parent / sub-features:** deepens PGS-270. Children .1 rules, .2 states, .3 errors.
- **What it does:** Drag reorder stores a numeric position with gaps of 1024 so a reorder touches one row, per PGS-270 rule 3.
- **Rules and edge cases:**
  1. Drag reorder stores a numeric position with gaps of 1024 so a reorder touches one row, per PGS-270 rule 3.
  2. A renamed page updates the favorite without a write to the favorite row, per rule 4.
  3. A favorite of a trashed page is hidden and returns on restore in the window, per rule 5.
  4. A favorite of a page the person lost access to is removed on next load with a count shown once, per rule 6.
  5. Positions are renumbered when the gap is below 2 as a proposal.
  6. A reorder failure puts the item back with the reason.
  7. Collapsed state is per person, per rule 8.
  8. Keyboard reorder uses move up and move down.
- **Data:** none new.
- **API and events:** favorites endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/favorites/order.ts` (new).
- **Dependencies:** PGS-270
- **Acceptance:**
  - [ ] One row per reorder.
  - [ ] Hidden when trashed.
  - [ ] Removed count once.
- **Test plan:** favorite order tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1102 [ ] Recent counting

- **Parent / sub-features:** deepens PGS-271. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page counts as opened after 3 seconds in view, per PGS-271 rule 1.
- **Rules and edge cases:**
  1. A page counts as opened after 3 seconds in view, per PGS-271 rule 1.
  2. The list keeps 30 entries per person per workspace and a reopen moves to the top without a duplicate, per rule 2.
  3. Edits never add a page and only opens do, per rule 3.
  4. Opening from a shared link counts and shows a shared badge when the person has no workspace access, per rule 7.
  5. A page closed before 3 seconds is not recorded.
  6. A page opened in two tabs counts once.
  7. The 31st entry drops the oldest.
  8. A recent for a deleted page is dropped.
- **Data:** none new.
- **API and events:** recents endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/recents/record.ts` (new).
- **Dependencies:** PGS-271
- **Acceptance:**
  - [ ] 3 second rule.
  - [ ] No duplicate.
  - [ ] Edits do not add.
- **Test plan:** recent record tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1103 [ ] Recent access, clear and privacy

- **Parent / sub-features:** deepens PGS-271. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page the person cannot read is dropped on load, per PGS-271 rule 4.
- **Rules and edge cases:**
  1. A page the person cannot read is dropped on load, per PGS-271 rule 4.
  2. Remove one entry or clear all and clear is one action with a 10 second undo toast, per rule 5.
  3. Recents are stored on the server with a local copy for offline use, per rule 6.
  4. A private session turns recents off for that session and the header says so, per rule 8.
  5. An undo after the window is unavailable and the toast has gone.
  6. Offline opens sync when online and merge by time.
  7. The private session state is text.
  8. Clearing offline syncs on reconnect.
- **Data:** none new.
- **API and events:** recents endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/recents/clear.ts` (new).
- **Dependencies:** PGS-271
- **Acceptance:**
  - [ ] Undo 10 seconds.
  - [ ] Server stored.
  - [ ] Private session off.
- **Test plan:** recent clear tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1104 [ ] Pin limit and manage rights

- **Parent / sub-features:** deepens PGS-272. Children .1 rules, .2 states, .3 errors.
- **What it does:** A space holds at most 10 pins and the 11th is refused with the limit stated, per PGS-272 rule 1.
- **Rules and edge cases:**
  1. A space holds at most 10 pins and the 11th is refused with the limit stated, per PGS-272 rule 1.
  2. Only people with manage rights pin or unpin and others see pins read only, per rule 2.
  3. A pinned page shows a pin glyph and keeps its tree place, per rule 3.
  4. Pins are ordered by explicit position set by drag among pins, per rule 4.
  5. A refused pin by a non manager names the right needed.
  6. The pin glyph has a text label.
  7. A pin on a trashed page is hidden.
  8. A pin appears in the sidebar and the space home, per rule 7.
- **Data:** none new.
- **API and events:** pins endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pins/rules.ts` (new).
- **Dependencies:** PGS-272
- **Acceptance:**
  - [ ] Limit 10.
  - [ ] Manage right needed.
  - [ ] Tree place kept.
- **Test plan:** pin rule tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1105 [ ] Pin moves, privacy and log

- **Parent / sub-features:** deepens PGS-272. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pinned page moved to another space is unpinned from the first with a note in the activity, per PGS-272 rule 5.
- **Rules and edge cases:**
  1. A pinned page moved to another space is unpinned from the first with a note in the activity, per PGS-272 rule 5.
  2. A page that becomes private to its author is hidden from others' pins and kept for the author, per rule 6.
  3. An unpin is logged with actor and time, per rule 8.
  4. A move into a space with 10 pins arrives unpinned.
  5. The note names the page and the space.
  6. Making the page shared again restores the pin for others.
  7. The log entry is visible to managers.
  8. A pin position is kept when a pin is hidden.
- **Data:** none new.
- **API and events:** pins endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pins/moves.ts` (new).
- **Dependencies:** PGS-272
- **Acceptance:**
  - [ ] Moved page unpinned.
  - [ ] Private hidden from others.
  - [ ] Unpin logged.
- **Test plan:** pin move tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1106 [ ] Order and visibility

- **Parent / sub-features:** deepens PGS-273. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default order is favorites, recents, pinned, spaces, templates, trash and trash cannot be hidden, per PGS-273 rule 1.
- **Rules and edge cases:**
  1. The default order is favorites, recents, pinned, spaces, templates, trash and trash cannot be hidden, per PGS-273 rule 1.
  2. Hiding stores a flag and never deletes data, per rule 2.
  3. Reorder is by drag with move up and move down in the section menu, per rule 3.
  4. A reset restores default order and visibility and confirms in one sentence, per rule 4.
  5. A hide request on trash is refused with the reason.
  6. A hidden section with new content shows no indicator.
  7. Reorder is announced.
  8. A reset is one undo step.
- **Data:** none new.
- **API and events:** sidebar settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/sidebar/sections.ts` (new).
- **Dependencies:** PGS-273
- **Acceptance:**
  - [ ] Trash not hideable.
  - [ ] Keyboard reorder.
  - [ ] Reset confirms.
- **Test plan:** section tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1107 [ ] Empty sections, device class and new sections

- **Parent / sub-features:** deepens PGS-273. Children .1 rules, .2 states, .3 errors.
- **What it does:** An empty section shows a one line hint the first week and then hides unless pinned open, per PGS-273 rule 5.
- **Rules and edge cases:**
  1. An empty section shows a one line hint the first week and then hides unless pinned open, per PGS-273 rule 5.
  2. Settings are per person per device class desktop or mobile, per rule 6.
  3. A new section appears at its default place and is announced once, per rule 7.
  4. Section state syncs across devices of the same class, per rule 8.
  5. A conflict between two devices of one class keeps the later change.
  6. The week is counted from first display.
  7. A section pinned open shows its hint forever.
  8. The announcement is dismissible.
- **Data:** none new.
- **API and events:** sidebar settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/sidebar/section-state.ts` (new).
- **Dependencies:** PGS-273
- **Acceptance:**
  - [ ] Hint then hidden.
  - [ ] Per device class.
  - [ ] New section announced once.
- **Test plan:** section state tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
