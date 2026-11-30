# 04.98 State and error detail for split view, peek preview, tab restore and the mobile page switcher

Per state and per error detail that deepens PGS-282, PGS-283, PGS-284 and PGS-285. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-11-editing-syntax.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-282 to 285 give the main rules; pane limits, peek timing, restore failure and card states are not written out.

### PGS-1120 [ ] Pane layout rules

- **Parent / sub-features:** deepens PGS-282. Children .1 rules, .2 states, .3 errors.
- **What it does:** Open beside puts the page in a second pane with at most 2 panes on desktop, per PGS-282 rule 1.
- **Rules and edge cases:**
  1. Open beside puts the page in a second pane with at most 2 panes on desktop, per PGS-282 rule 1.
  2. The divider moves by 1 percent with keys and freely with the pointer with a minimum pane width of 320 px, per rule 2.
  3. Under 900 px split is disabled and open beside opens a new tab with a one line reason, per rule 6.
  4. A third pane request is refused with the limit.
  5. A drag to the edge creates a pane with a drop hint before release, per rule 7.
  6. The ratio is stored per window and restored after reload, per rule 8.
  7. A window narrowed below 640 px collapses to one pane and keeps the other as a tab.
  8. The divider has a role separator with its value.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/split/layout.ts` (new).
- **Dependencies:** PGS-282
- **Acceptance:**
  - [ ] Two panes max.
  - [ ] Min width 320.
  - [ ] Disabled under 900.
- **Test plan:** split layout tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1121 [ ] Active pane, same page and close

- **Parent / sub-features:** deepens PGS-282. Children .1 rules, .2 states, .3 errors.
- **What it does:** The active pane has a visible focus ring and shortcuts act on it only, per PGS-282 rule 3.
- **Rules and edge cases:**
  1. The active pane has a visible focus ring and shortcuts act on it only, per PGS-282 rule 3.
  2. Both panes can show the same page with live edits and the other caret is not mirrored, per rule 4.
  3. Close pane keeps the remaining pane full width and the closed page stays in the tab strip, per rule 5.
  4. Closing the active pane makes the other active.
  5. An edit conflict between two panes of one page does not occur because they share state.
  6. A pane showing a deleted page shows the gone state.
  7. Focus moves to the remaining pane after close.
  8. The active pane is announced on change.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/split/active.ts` (new).
- **Dependencies:** PGS-282
- **Acceptance:**
  - [ ] Shortcuts on active pane.
  - [ ] Shared edits live.
  - [ ] Tab kept on close.
- **Test plan:** active pane tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1122 [ ] Peek open and close timing

- **Parent / sub-features:** deepens PGS-283. Children .1 rules, .2 states, .3 errors.
- **What it does:** Hover for 500 ms opens the peek and leaving link and peek for 200 ms closes it, per PGS-283 rule 1.
- **Rules and edge cases:**
  1. Hover for 500 ms opens the peek and leaving link and peek for 200 ms closes it, per PGS-283 rule 1.
  2. Focus on a link opens the peek only through a dedicated shortcut, per rule 3.
  3. On touch a long press opens and a tap outside closes, per rule 4.
  4. Only one peek is open at a time, per rule 7.
  5. Escape closes the peek and returns focus to the link.
  6. A peek opened by the shortcut is announced.
  7. A peek never opens while dragging.
  8. A scroll closes the peek.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/peek/timing.ts` (new).
- **Dependencies:** PGS-283
- **Acceptance:**
  - [ ] 500 ms open.
  - [ ] Shortcut for focus.
  - [ ] One at a time.
- **Test plan:** peek timing tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1123 [ ] Peek content, access and settings

- **Parent / sub-features:** deepens PGS-283. Children .1 rules, .2 states, .3 errors.
- **What it does:** The peek shows title, icon and the first 12 blocks read only with a fade and an open action, per PGS-283 rule 2.
- **Rules and edge cases:**
  1. The peek shows title, icon and the first 12 blocks read only with a fade and an open action, per PGS-283 rule 2.
  2. A page the person cannot read shows a no access line with no title leak, per rule 5.
  3. The peek can be turned off and is off with reduced motion or data saver, per rule 6.
  4. A locked page shows the lock badge, per rule 8.
  5. A peek load failure shows preview unavailable with the open action.
  6. A peek for a trashed page shows the trashed state.
  7. Blocks in the peek never run scripts.
  8. The peek content is a labelled region.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/peek/content.ts` (new).
- **Dependencies:** PGS-283
- **Acceptance:**
  - [ ] 12 blocks.
  - [ ] No title leak.
  - [ ] Off with data saver.
- **Test plan:** peek content tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1124 [ ] Save and restore

- **Parent / sub-features:** deepens PGS-284. Children .1 rules, .2 states, .3 errors.
- **What it does:** Tab list and layout save on each change debounced by 1 second, per PGS-284 rule 1.
- **Rules and edge cases:**
  1. Tab list and layout save on each change debounced by 1 second, per PGS-284 rule 1.
  2. On load the app restores tabs and loads only the active tab content, per rule 2.
  3. Restore is same device only, per rule 4.
  4. More than 20 saved tabs keep the first 20, per rule 6.
  5. A setting turns restore off and opens the last page only, per rule 8.
  6. A save failure keeps the last saved state.
  7. A corrupted saved layout opens one tab with the last page.
  8. A restore does not run twice.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/tab-restore.ts` (new).
- **Dependencies:** PGS-284
- **Acceptance:**
  - [ ] Debounce 1 second.
  - [ ] Active tab loads first.
  - [ ] Setting off opens last page.
- **Test plan:** restore tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1125 [ ] Gone pages, crash and deep links

- **Parent / sub-features:** deepens PGS-284. Children .1 rules, .2 states, .3 errors.
- **What it does:** A tab whose page was deleted shows a gone state and closes in one click with its title kept, per PGS-284 rule 3.
- **Rules and edge cases:**
  1. A tab whose page was deleted shows a gone state and closes in one click with its title kept, per PGS-284 rule 3.
  2. A crash during an edit restores the draft through the local store then the tab, per rule 5.
  3. Restore never changes the typed URL and a deep link opens as a new active tab, per rule 7.
  4. A deep link to an unreadable page shows no access in a new tab.
  5. A draft restored is marked recovered.
  6. A recovered draft can be discarded.
  7. A deep link already open focuses the existing tab.
  8. The gone state has text.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/tab-recover.ts` (new).
- **Dependencies:** PGS-284
- **Acceptance:**
  - [ ] Gone closes in one click.
  - [ ] Draft before tab.
  - [ ] Deep link new active tab.
- **Test plan:** recover tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1126 [ ] Mobile switcher cards

- **Parent / sub-features:** deepens PGS-285. Children .1 rules, .2 states, .3 errors.
- **What it does:** Under 768 px the strip is a button with a count badge capped at 99, per PGS-285 rule 1.
- **Rules and edge cases:**
  1. Under 768 px the strip is a button with a count badge capped at 99, per PGS-285 rule 1.
  2. Cards show the title and a snapshot of the first lines from cached text and not an image, per rule 2.
  3. A card with an unsynced change shows a dot, per rule 7.
  4. At most 10 mobile tabs with the desktop eviction rule, per rule 6.
  5. A card for a page not cached shows the title only.
  6. The dot has a text label.
  7. The count updates without reload.
  8. Eviction names the page in a toast.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mobile/switcher-cards.ts` (new).
- **Dependencies:** PGS-285
- **Acceptance:**
  - [ ] Count capped at 99.
  - [ ] Text snapshot.
  - [ ] Ten tabs.
- **Test plan:** card tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1127 [ ] Switcher dialog and gestures

- **Parent / sub-features:** deepens PGS-285. Children .1 rules, .2 states, .3 errors.
- **What it does:** The switcher opens with the active card focused as a modal dialog with focus trap, per PGS-285 rule 4.
- **Rules and edge cases:**
  1. The switcher opens with the active card focused as a modal dialog with focus trap, per PGS-285 rule 4.
  2. Swiping a card closes it with a 5 second undo toast, per rule 3.
  3. Close all returns to home and says so in one line, per rule 5.
  4. Reduced motion replaces the card transition with a fade, per rule 8.
  5. A close by button is available for every card.
  6. An undo restores the card in place.
  7. The dialog closes on back gesture.
  8. A swipe is not the only way to close.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mobile/switcher-dialog.ts` (new).
- **Dependencies:** PGS-285
- **Acceptance:**
  - [ ] Focus trap.
  - [ ] Undo 5 seconds.
  - [ ] Button close exists.
- **Test plan:** dialog tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
