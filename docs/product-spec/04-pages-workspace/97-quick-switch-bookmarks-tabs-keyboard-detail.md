# 04.97 State and error detail for the quick switch list, page bookmarks, the tab strip and tab keyboard

Per state and per error detail that deepens PGS-274, PGS-275, PGS-280 and PGS-281. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-01-core-model.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-274, 275, 280 and 281 give the main rules; ranking ties, lost bookmark, tab limit and reopen states are not written out.

### PGS-1110 [ ] Quick switch content and ranking

- **Parent / sub-features:** deepens PGS-274. Children .1 rules, .2 states, .3 errors.
- **What it does:** With an empty query the list shows up to 8 entries as open tabs, favorites then recents with duplicates removed in that order, per PGS-274 rule 1.
- **Rules and edge cases:**
  1. With an empty query the list shows up to 8 entries as open tabs, favorites then recents with duplicates removed in that order, per PGS-274 rule 1.
  2. A typed query ranks prefix over substring and boosts favorites and open tabs by a fixed amount, per rule 2.
  3. Ties break by most recent open then title in code point order, per rule 3.
  4. The path shows at most 2 parent titles with an ellipsis, per rule 4.
  5. A query with no match shows no match and the palette search action.
  6. The boost is a labeled proposal.
  7. Matching ignores Arabic diacritics.
  8. A page appears once even if it is a tab and a favorite.
- **Data:** none new.
- **API and events:** switch endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/quick-switch.ts` (new).
- **Dependencies:** PGS-274
- **Acceptance:**
  - [ ] Eight entries.
  - [ ] Deterministic ties.
  - [ ] Path two titles.
- **Test plan:** switch tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1111 [ ] Quick switch access, open and speed

- **Parent / sub-features:** deepens PGS-274. Children .1 rules, .2 states, .3 errors.
- **What it does:** The list never shows unreadable pages and a locked page still lists, per PGS-274 rule 5.
- **Rules and edge cases:**
  1. The list never shows unreadable pages and a locked page still lists, per PGS-274 rule 5.
  2. Enter opens in the current tab, modified Enter in a new tab and Escape closes with focus returned, per rule 6.
  3. The list renders from a local index within 100 ms and server results merge without reordering the first row, per rule 7.
  4. An opened page counts toward recents under the 3 second rule, per rule 8.
  5. A local index that is empty shows the server result only.
  6. A server failure keeps local results and says so.
  7. A page lost during the session is removed on merge.
  8. A merge never moves the selection.
- **Data:** none new.
- **API and events:** switch endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/quick-switch-merge.ts` (new).
- **Dependencies:** PGS-274
- **Acceptance:**
  - [ ] Local within 100 ms.
  - [ ] First row stable.
  - [ ] Locked still lists.
- **Test plan:** merge tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1112 [ ] Bookmark limits and labels

- **Parent / sub-features:** deepens PGS-275. Children .1 rules, .2 states, .3 errors.
- **What it does:** A bookmark is private and stores page id, block id and a short label copied from the block, per PGS-275 rule 1.
- **Rules and edge cases:**
  1. A bookmark is private and stores page id, block id and a short label copied from the block, per PGS-275 rule 1.
  2. A page holds at most 20 per person and the 21st is refused with the limit stated, per rule 2.
  3. A label can be edited with a limit of 80 characters, per rule 6.
  4. Exporting never includes private bookmarks and copying a block does not copy bookmarks, per rules 7 and 8.
  5. A label over 80 is refused with the count.
  6. A bookmark on an empty block uses the page title as label.
  7. Bookmarks are not visible to other members.
  8. A duplicate bookmark on one block is refused.
- **Data:** none new.
- **API and events:** bookmark endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/bookmarks/limits.ts` (new).
- **Dependencies:** PGS-275
- **Acceptance:**
  - [ ] Limit 20.
  - [ ] Label 80 characters.
  - [ ] Private not exported.
- **Test plan:** bookmark tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1113 [ ] Bookmark jump and lost states

- **Parent / sub-features:** deepens PGS-275. Children .1 rules, .2 states, .3 errors.
- **What it does:** A bookmark whose block is deleted shows as lost with the old label and a jump goes to the page top with a notice, per PGS-275 rule 3.
- **Rules and edge cases:**
  1. A bookmark whose block is deleted shows as lost with the old label and a jump goes to the page top with a notice, per PGS-275 rule 3.
  2. Jump scrolls the block into view and flashes 1.5 seconds and reduced motion skips the flash, per rule 4.
  3. Bookmarks list in the page menu in creation order and in the palette under the page title, per rule 5.
  4. A lost bookmark can be removed.
  5. A jump to a page the person lost access to says so.
  6. The flash is an outline when reduced motion is on.
  7. A bookmark on a moved block still jumps.
  8. The notice names the old label.
- **Data:** none new.
- **API and events:** bookmark endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/bookmarks/jump.ts` (new).
- **Dependencies:** PGS-275
- **Acceptance:**
  - [ ] Lost shown.
  - [ ] Reduced motion no flash.
  - [ ] Moved block jumps.
- **Test plan:** jump tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1114 [ ] Tab limits and links

- **Parent / sub-features:** deepens PGS-280. Children .1 rules, .2 states, .3 errors.
- **What it does:** A plain click replaces the current tab and a modified click opens next to it, per PGS-280 rule 1.
- **Rules and edge cases:**
  1. A plain click replaces the current tab and a modified click opens next to it, per PGS-280 rule 1.
  2. At most 20 tabs and the 21st closes the least recently used unpinned tab with a toast naming the page, per rule 2.
  3. Duplicate opens focus the existing tab unless opened with the duplicate action, per rule 7.
  4. If all 20 tabs are pinned the 21st open is refused with the reason.
  5. The toast offers reopen.
  6. A tab title is cut at 24 characters with a tooltip, per rule 3.
  7. A tab for a deleted page shows a removed title.
  8. The limit is a labeled proposal.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/tabs.ts` (new).
- **Dependencies:** PGS-280
- **Acceptance:**
  - [ ] Twenty tabs.
  - [ ] LRU unpinned closed.
  - [ ] Duplicate focuses existing.
- **Test plan:** tab tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1115 [ ] Tab close, pin and overflow

- **Parent / sub-features:** deepens PGS-280. Children .1 rules, .2 states, .3 errors.
- **What it does:** A dirty tab shows a dot and never closes silently and asks only when sync has failed, per PGS-280 rule 4.
- **Rules and edge cases:**
  1. A dirty tab shows a dot and never closes silently and asks only when sync has failed, per PGS-280 rule 4.
  2. Middle click and the close glyph close a tab and focus the leading neighbour, per rule 5.
  3. A pinned tab shows only the icon and survives close others, per rule 6.
  4. The strip scrolls with arrows on overflow and the active tab scrolls into view, per rule 8.
  5. A close of the last tab opens the home page.
  6. A pinned tab has a text name for assistive technology.
  7. Close others reports how many closed.
  8. A failed sync tab lists the failure on hover.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/tabs/strip.ts` (new).
- **Dependencies:** PGS-280
- **Acceptance:**
  - [ ] Dirty dot.
  - [ ] Pinned survives close others.
  - [ ] Active scrolls into view.
- **Test plan:** strip tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1116 [ ] Tab keyboard navigation

- **Parent / sub-features:** deepens PGS-281. Children .1 rules, .2 states, .3 errors.
- **What it does:** The strip is one tab stop with arrows, Home and End and Enter or Space to activate, per PGS-281 rule 1.
- **Rules and edge cases:**
  1. The strip is one tab stop with arrows, Home and End and Enter or Space to activate, per PGS-281 rule 1.
  2. A shortcut cycles by recent use and another by position, per rule 2.
  3. Shortcuts jump to tab 1 to 8 and tab 9 to the last, per rule 3.
  4. The strip is a tablist with tabs having aria-selected and a labelled content region, per rule 8.
  5. A jump to a tab number beyond the count does nothing.
  6. Focus stays on the strip after arrows.
  7. Activation moves focus to the content on Enter.
  8. Shortcuts do not fire inside text fields without a modifier.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/tabs/keyboard.ts` (new).
- **Dependencies:** PGS-281
- **Acceptance:**
  - [ ] One tab stop.
  - [ ] Cycle by recent use.
  - [ ] Tablist roles.
- **Test plan:** tab keyboard tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1117 [ ] Move, close and reopen

- **Parent / sub-features:** deepens PGS-281. Children .1 rules, .2 states, .3 errors.
- **What it does:** Alt plus arrows move the focused tab and announce the new position, per PGS-281 rule 4.
- **Rules and edge cases:**
  1. Alt plus arrows move the focused tab and announce the new position, per PGS-281 rule 4.
  2. Close announces the closed title and the newly active title, per rule 5.
  3. Reopen restores the last 10 closed tabs in order including scroll position, per rule 6.
  4. Shortcuts are in the shortcut map and rebindable, per rule 7.
  5. The reopen list drops a closed page that is now trashed and says so.
  6. An eleventh closed tab drops the oldest.
  7. A move past the ends does nothing and announces the end.
  8. A rebound shortcut conflict is shown in the map.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/tabs/reopen.ts` (new).
- **Dependencies:** PGS-281
- **Acceptance:**
  - [ ] Move announced.
  - [ ] Ten closed kept.
  - [ ] Scroll restored.
- **Test plan:** reopen tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
