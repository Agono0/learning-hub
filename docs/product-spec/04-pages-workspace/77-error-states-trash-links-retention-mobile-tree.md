# 04.77 Error and state detail for trash and links, trash retention, mobile tree drawer and mobile page actions

Per state and per error detail that deepens PGS-147, PGS-148, PGS-149 and PGS-150. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-147, 148, 149 and 150 give the main rules; restore, purge and gesture conflict states are not written out.

### PGS-910 [ ] Trash and link states

- **Parent / sub-features:** deepens PGS-147. Children .1 rules, .2 states, .3 errors.
- **What it does:** A link to a trashed page shows the title with a trashed marker and a preview with restore, per PGS-147 rule 1.
- **Rules and edge cases:**
  1. A link to a trashed page shows the title with a trashed marker and a preview with restore, per PGS-147 rule 1.
  2. A trashed page keeps its backlinks and a live page lists a trashed source as trashed with restore, per rule 6.
  3. A trashed page is excluded from search, tree, views, graph and backlink counts by default, per rule 5.
  4. A trash filter shows trashed pages on request.
  5. A link to a purged page shows unresolved with the last known title.
  6. The preview of a trashed page hides content for viewers without edit rights.
  7. The trashed marker is text and an icon.
  8. Trashed counts are shown separately in analytics.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/trash-links.ts` (new).
- **Dependencies:** PGS-147
- **Acceptance:**
  - [ ] Trashed link not unresolved.
  - [ ] Excluded from counts.
  - [ ] Preview needs rights.
- **Test plan:** link state tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-911 [ ] Trash parents and restore

- **Parent / sub-features:** deepens PGS-147. Children .1 rules, .2 states, .3 errors.
- **What it does:** Trashing a parent does not trash children, which move to the nearest live ancestor and the entry records the original parent id, per PGS-147 rule 2.
- **Rules and edge cases:**
  1. Trashing a parent does not trash children, which move to the nearest live ancestor and the entry records the original parent id, per PGS-147 rule 2.
  2. The confirmation states how many children will be re-parented, per rule 2.
  3. Restoring with a trashed parent places the page at the root with a notice and offers to restore the parent, per rule 3.
  4. Restoring with a deleted parent offers root placement and never recreates the parent, per rule 4.
  5. A trashed template source keeps the template from its last definition and marks it needing a new source, per rule 7.
  6. Restoring a parent does not move children back automatically.
  7. A restore failure keeps the page in trash with the reason.
  8. A restore is one undo entry.
- **Data:** none new.
- **API and events:** trash endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/trash-restore.ts` (new).
- **Dependencies:** PGS-147
- **Acceptance:**
  - [ ] Children re-parented with count.
  - [ ] Root restore with notice.
  - [ ] Template marked.
- **Test plan:** restore tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-912 [ ] Retention display

- **Parent / sub-features:** deepens PGS-148. Children .1 rules, .2 states, .3 errors.
- **What it does:** The window is 30 days and the trash page states the number and the exact expiry date per row, per PGS-148 rule 1.
- **Rules and edge cases:**
  1. The window is 30 days and the trash page states the number and the exact expiry date per row, per PGS-148 rule 1.
  2. A row in its last 3 days carries an expiring soon marker and sorts first in that group, per rule 2.
  3. Dates use the user calendar including Hijri when chosen.
  4. The expiry uses the server clock and not the device clock.
  5. A page trashed twice restarts the window on the second trash.
  6. Restoring and trashing again restarts the window.
  7. An empty trash shows an explanation and no table.
  8. Rows show who trashed and when.
- **Data:** none new.
- **API and events:** trash endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/TrashList.tsx` (new).
- **Dependencies:** PGS-148
- **Acceptance:**
  - [ ] 30 days stated.
  - [ ] Expiring soon sorts first.
  - [ ] Server clock used.
- **Test plan:** retention tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-913 [ ] Purge states

- **Parent / sub-features:** deepens PGS-148. Children .1 rules, .2 states, .3 errors.
- **What it does:** Purge one asks for confirmation naming the page and its attachment count, per PGS-148 rule 3.
- **Rules and edge cases:**
  1. Purge one asks for confirmation naming the page and its attachment count, per PGS-148 rule 3.
  2. Empty trash asks for typed confirmation of the count and reports pages and assets removed, per rule 4.
  3. A purge in progress shows progress and blocks a second submission, per rule 5.
  4. A page already purged elsewhere reports already gone and refreshes, per rule 6.
  5. A failed background purge keeps the page with an error marker and retry, per rule 7.
  6. The typed count must match exactly.
  7. Purge removes attachments referenced only by that page.
  8. Purge is not undoable and the dialog says so.
- **Data:** none new.
- **API and events:** trash endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/purge.ts` (new).
- **Dependencies:** PGS-148
- **Acceptance:**
  - [ ] Typed count required.
  - [ ] Already gone refreshes.
  - [ ] Failed purge stays listed.
- **Test plan:** purge tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-914 [ ] Drawer gestures

- **Parent / sub-features:** deepens PGS-149. Children .1 rules, .2 states, .3 errors.
- **What it does:** The drawer opens from the inline start edge and the right edge in RTL after 24 pixels of horizontal travel, per PGS-149 rule 1.
- **Rules and edge cases:**
  1. The drawer opens from the inline start edge and the right edge in RTL after 24 pixels of horizontal travel, per PGS-149 rule 1.
  2. Selecting a page closes the drawer, keeps scroll, and back returns to the tree with the same expansion, per rule 2.
  3. The drawer traps focus, closes on Escape and returns focus to the opener, per rule 7.
  4. A gesture that starts with more vertical than horizontal travel scrolls instead.
  5. A system back gesture closes the drawer first.
  6. The drawer width is 85 percent of the screen up to 360 pixels.
  7. A fast fling closes the drawer past 30 percent travel.
  8. Opening the drawer never changes the page scroll.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mobile/TreeDrawer.tsx` (new).
- **Dependencies:** PGS-149
- **Acceptance:**
  - [ ] 24 px travel needed.
  - [ ] Focus trapped.
  - [ ] Back closes drawer.
- **Test plan:** drawer tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-915 [ ] Mobile tree rows and swipes

- **Parent / sub-features:** deepens PGS-149. Children .1 rules, .2 states, .3 errors.
- **What it does:** A tap on a row with children expands it and a tap on the label opens the page with 44 by 44 pixel targets announced separately, per PGS-149 rule 4.
- **Rules and edge cases:**
  1. A tap on a row with children expands it and a tap on the label opens the page with 44 by 44 pixel targets announced separately, per PGS-149 rule 4.
  2. A deep link expands ancestors before the drawer first shows, per rule 3.
  3. Swipe reveals pin, move and trash and mirrors in RTL, per rule 5.
  4. A swipe past 50 percent performs pin only and never trash, per rule 6.
  5. Expansion is remembered per device, per rule 3.
  6. A second swipe on another row closes the first.
  7. A swipe on a locked page shows move and trash disabled with the reason.
  8. Swipe actions are also in the long press menu.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mobile/TreeRow.tsx` (new).
- **Dependencies:** PGS-149
- **Acceptance:**
  - [ ] Trash never by swipe past half.
  - [ ] Hit targets 44 px.
  - [ ] Deep link expands.
- **Test plan:** row tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-916 [ ] Long press and menu

- **Parent / sub-features:** deepens PGS-150. Children .1 rules, .2 states, .3 errors.
- **What it does:** A long press is 500 ms with no movement beyond 8 pixels and earlier movement cancels it, per PGS-150 rule 1.
- **Rules and edge cases:**
  1. A long press is 500 ms with no movement beyond 8 pixels and earlier movement cancels it, per PGS-150 rule 1.
  2. The menu opens at the touch point without covering the label.
  3. The menu offers open, rename, move, duplicate, pin, share, lock and trash with the desktop disabled reasons, per rule 2.
  4. Haptics fire once on long press and are absent without support, per rule 7.
  5. The menu closes on outside tap and Escape.
  6. A long press on a page the user cannot edit hides edit actions with a reason line.
  7. Menu items are at least 44 pixels high.
  8. A second long press while open closes the menu.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mobile/RowMenu.tsx` (new).
- **Dependencies:** PGS-150
- **Acceptance:**
  - [ ] 500 ms threshold.
  - [ ] Disabled reasons match desktop.
  - [ ] No haptics no error.
- **Test plan:** menu tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-917 [ ] Reorder and create on mobile

- **Parent / sub-features:** deepens PGS-150. Children .1 rules, .2 states, .3 errors.
- **What it does:** Reorder is limited to siblings and a different parent shows no drop without re-parenting, per PGS-150 rule 3.
- **Rules and edge cases:**
  1. Reorder is limited to siblings and a different parent shows no drop without re-parenting, per PGS-150 rule 3.
  2. A reorder ending outside the drawer cancels and restores order, per rule 4.
  3. Creating a child opens the page with title focused and a failed save keeps the draft with retry, per rule 5.
  4. A structurally locked page shows reorder and rename disabled with the lock reason, per rule 6.
  5. A haptic fires once on a successful drop.
  6. Auto scroll starts within 48 pixels of the list edge.
  7. A drop failing on the server restores the order with a toast.
  8. Create offline queues the page with a pending badge.
- **Data:** none new.
- **API and events:** move and create endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mobile/TreeReorder.tsx` (new).
- **Dependencies:** PGS-150
- **Acceptance:**
  - [ ] No silent re-parent.
  - [ ] Outside drop cancels.
  - [ ] Draft kept on failure.
- **Test plan:** reorder tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
