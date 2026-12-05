# 04.69 Error and state detail for sidebar sections, sidebar filter, badges and pinned navigation

Per state and per error detail that deepens PGS-086, PGS-087, PGS-088 and PGS-089. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-086, 087, 088 and 089 give the main rules; empty, failure and storage states are not written out.

### PGS-830 [ ] Section collapse rules

- **Parent / sub-features:** deepens PGS-086. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each section header is a button with aria-expanded and state is stored per device per section, per PGS-086 rule 1.
- **Rules and edge cases:**
  1. Each section header is a button with aria-expanded and state is stored per device per section, per PGS-086 rule 1.
  2. Collapsing never changes content and reopening keeps scroll position, per rule 2.
  3. A section with zero items renders its header and an empty line, per rule 5, except Favorites which hides when empty per PGS-089 rule 7.
  4. Section order is fixed and only Favorites moves to top or bottom, per rule 7.
  5. Corrupt stored state falls back to all expanded.
  6. Collapse state is not synced between devices.
  7. Collapsing during a drag cancels the drag.
  8. Headers are reachable in the tab order.
- **Data:** none new.
- **API and events:** none; local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/SidebarSection.tsx` (new).
- **Dependencies:** PGS-086
- **Acceptance:**
  - [ ] Corrupt state falls back.
  - [ ] Empty section shows header.
  - [ ] Favorites hides when empty.
- **Test plan:** section tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-831 [ ] Sidebar rail and width

- **Parent / sub-features:** deepens PGS-086. Children .1 rules, .2 states, .3 errors.
- **What it does:** The sidebar collapses to a 64 pixel rail with icons and tooltips and the shortcut works anywhere, per PGS-086 rule 3.
- **Rules and edge cases:**
  1. The sidebar collapses to a 64 pixel rail with icons and tooltips and the shortcut works anywhere, per PGS-086 rule 3.
  2. Below 1,024 pixels it starts collapsed and a manual choice overrides for the session, per rule 4.
  3. The sidebar scrolls independently of the page, per rule 6.
  4. Width is stored per device and clamped to 200 to 400 pixels.
  5. A drag past the clamp stops at the clamp.
  6. Resizing never changes page content width abruptly while typing.
  7. Rail tooltips appear after 400 ms and on focus.
  8. Double click on the resize handle resets the width.
- **Data:** none new.
- **API and events:** none; local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/SidebarShell.tsx` (new).
- **Dependencies:** PGS-086
- **Acceptance:**
  - [ ] Rail is 64 px.
  - [ ] Width clamped.
  - [ ] Override for session.
- **Test plan:** rail tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-832 [ ] Sidebar filter matching

- **Parent / sub-features:** deepens PGS-087. Children .1 rules, .2 states, .3 errors.
- **What it does:** Matching is case insensitive with the same Arabic folding as search, per PGS-087 rule 1.
- **Rules and edge cases:**
  1. Matching is case insensitive with the same Arabic folding as search, per PGS-087 rule 1.
  2. Ancestors of matches show dimmed as context, per rule 2.
  3. The filter never changes tree order, per rule 7.
  4. The filter is scoped to the sidebar and sends no full search request, per rule 5.
  5. Matches below the loaded depth load children lazily.
  6. A not loaded match shows a search deeper row.
  7. Matching ignores leading and trailing spaces.
  8. Matches highlight the matched text.
- **Data:** none new.
- **API and events:** none beyond lazy children.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/sidebar-filter.ts` (new).
- **Dependencies:** PGS-087
- **Acceptance:**
  - [ ] Folding matches diacritics.
  - [ ] Context dimmed.
  - [ ] No search request.
- **Test plan:** filter tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-833 [ ] Sidebar filter states

- **Parent / sub-features:** deepens PGS-087. Children .1 rules, .2 states, .3 errors.
- **What it does:** Clearing restores the previous expansion state exactly, per PGS-087 rule 3.
- **Rules and edge cases:**
  1. Clearing restores the previous expansion state exactly, per PGS-087 rule 3.
  2. No matches shows no pages match with a clear action while app entries stay, per rule 4.
  3. Escape clears and returns focus to the tree, per rule 6.
  4. A lazy load failure inside the filter shows a retry on that row.
  5. Typing while a lazy load runs cancels stale loads.
  6. The filter value is not stored across reloads.
  7. The field has a label for screen readers.
  8. The result count is announced politely after typing stops.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/SidebarFilter.tsx` (new).
- **Dependencies:** PGS-087
- **Acceptance:**
  - [ ] Expansion restored.
  - [ ] Escape returns focus.
  - [ ] Count announced.
- **Test plan:** state tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-834 [ ] Badge count rules

- **Parent / sub-features:** deepens PGS-088. Children .1 rules, .2 states, .3 errors.
- **What it does:** A count over 99 shows 99+ and the accessible name carries the exact number, per PGS-088 rule 1.
- **Rules and edge cases:**
  1. A count over 99 shows 99+ and the accessible name carries the exact number, per PGS-088 rule 1.
  2. A count of zero shows nothing, per rule 2.
  3. A dot is used where a count is noise and says new items, per rule 5.
  4. Counts are per workspace, per rule 6.
  5. The phone tab bar shows one badge per entry and More shows all, per rule 7.
  6. Negative counts are treated as zero.
  7. Counts are integers.
  8. A badge never shows a spinner.
- **Data:** none new.
- **API and events:** owning feature queries.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/NavBadge.tsx` (new).
- **Dependencies:** PGS-088
- **Acceptance:**
  - [ ] 99+ with exact name.
  - [ ] Zero shows nothing.
  - [ ] Per workspace only.
- **Test plan:** badge tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-835 [ ] Badge refresh and failure

- **Parent / sub-features:** deepens PGS-088. Children .1 rules, .2 states, .3 errors.
- **What it does:** Counts refresh on change events and a slow 60 second poll, per PGS-088 rule 3.
- **Rules and edge cases:**
  1. Counts refresh on change events and a slow 60 second poll, per PGS-088 rule 3.
  2. A failed source shows nothing and logs once, and never shows stale as fresh, per rule 4.
  3. The poll pauses while the tab is hidden.
  4. The poll resumes with an immediate refresh when the tab shows.
  5. A burst of events is merged into one refresh per second.
  6. Offline keeps the last count marked stale in the accessible name.
  7. One failing badge does not stop the others.
  8. Counts are cached per shell session.
- **Data:** none new.
- **API and events:** owning feature queries.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/badge-refresh.ts` (new).
- **Dependencies:** PGS-088
- **Acceptance:**
  - [ ] Failure shows nothing.
  - [ ] Poll pauses hidden.
  - [ ] Burst merged.
- **Test plan:** refresh tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-836 [ ] Pin rules

- **Parent / sub-features:** deepens PGS-089. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pin stores kind and id and the label resolves at render, per PGS-089 rule 1.
- **Rules and edge cases:**
  1. A pin stores kind and id and the label resolves at render, per PGS-089 rule 1.
  2. A pin to a deleted target renders struck with a remove action and does not navigate, per rule 2.
  3. Pinning the same target twice is refused and focuses the existing pin, per rule 6.
  4. A pin can be renamed apart from its target and a matching name shows no custom marker, per rule 5.
  5. Pins can target a page, saved search, database view or graph view.
  6. A label override is 1 to 80 characters.
  7. A pin to a target the viewer lost access to shows locked.
  8. Up to 100 pins per user per workspace.
- **Data:** none new.
- **API and events:** pins endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/nav/pins.ts` (new).
- **Dependencies:** PGS-089
- **Acceptance:**
  - [ ] Duplicate refused.
  - [ ] Deleted struck.
  - [ ] 101st refused.
- **Test plan:** pin tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-837 [ ] Pin order and sync

- **Parent / sub-features:** deepens PGS-089. Children .1 rules, .2 states, .3 errors.
- **What it does:** Favorites are per workspace and sync across devices, per PGS-089 rule 3.
- **Rules and edge cases:**
  1. Favorites are per workspace and sync across devices, per PGS-089 rule 3.
  2. Drag ordering uses fractional positions and a reorder is one write, per rule 4.
  3. A failed reorder restores the old order.
  4. Favorites hide when empty, per rule 7.
  5. Two devices reordering at once keep both pins and merge by position.
  6. A removed pin from another device disappears without reload.
  7. Table is a new migration, number assigned at implementation if not yet created.
  8. Keyboard reorder uses Alt arrows.
- **Data:** none new.
- **API and events:** pins endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/nav-pins.ts` (new).
- **Dependencies:** PGS-089
- **Acceptance:**
  - [ ] Reorder one write.
  - [ ] Both pins kept on merge.
  - [ ] Keyboard reorder works.
- **Test plan:** order tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
