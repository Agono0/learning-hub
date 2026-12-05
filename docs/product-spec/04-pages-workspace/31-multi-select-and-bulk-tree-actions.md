# 04.31 Multi select and bulk actions in the page tree

Selecting several pages in the tree and acting on them at once. PGS-207 owns bulk actions on search results and PGS-141 bulk property edits. This file owns selection in the tree and the actions available there.

Research: `../research/notion-inventory-02-blocks.md` (sidebar actions), `../research/obsidian-inventory-17-mobile.md` (file explorer selection), `../research/appflowy-inventory-11-settings.md` (sidebar behavior). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `AppShell.tsx` renders the tree with single click navigation. No selection state exists.

### PGS-420 [ ] Selection model in the tree

- **Parent / sub-features:** parent PGS-420. Children .1 click, .2 range, .3 clear.
- **What it does:** A selection mode lets a person pick several tree rows.
- **Rules and edge cases:**
  1. A modified click toggles a row, and a shift click selects the range of visible rows from the last toggled row.
  2. Selecting a parent row does not select its collapsed children unless the Include children option is on.
  3. A selection of up to 500 rows is allowed; the 501st is refused with the limit stated.
  4. Escape clears the selection, and so does navigating to another page.
  5. The count of selected pages shows in a bar with the selection actions.
  6. Selection is per window and not stored.
  7. Select all selects the visible rows only, and says so.
  8. Rows the person cannot act on are selectable but marked, and the action bar shows how many will be skipped.
- **Data:** none; client state.
- **API and events:** none.
- **UI:** a checkbox column in selection mode and an action bar.
- **Repo placement:** `apps/web/src/components/sidebar/TreeSelection.tsx` (new).
- **Dependencies:** PGS-002.
- **Acceptance:**
  - [ ] Range select uses visible rows.
  - [ ] Limit is 500.
  - [ ] Skipped rows are counted.
- **Test plan:** selection model test; limit test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our selection rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Checkboxes sit on the leading side; shift range follows the visual order.

### PGS-421 [ ] Bulk move and copy

- **Parent / sub-features:** parent PGS-420. Children .1 target, .2 order, .3 conflicts.
- **What it does:** Selected pages move or copy to one target in one step.
- **Rules and edge cases:**
  1. The target picker shows the tree and refuses a target inside the selection.
  2. Moved pages keep their relative order and their children.
  3. If the selection includes a parent and its child, only the parent moves and the child comes with it.
  4. Copy makes new pages with new ids, with titles unchanged, and PGS-005 rules on links and attachments.
  5. A page that would be placed under a locked parent is skipped and listed.
  6. The result shows moved, copied and skipped counts.
  7. A job over 200 pages runs with progress and can be cancelled.
  8. The whole action is undoable for 10 minutes.
- **Data:** none new.
- **API and events:** `POST /api/pages/bulk-move`; emits `pages.bulk.moved`.
- **UI:** a target picker and a result list.
- **Repo placement:** `packages/core/src/pages/bulk-move.ts` (new).
- **Dependencies:** PGS-420.
- **Acceptance:**
  - [ ] Targets inside the selection are refused.
  - [ ] Relative order is kept.
  - [ ] Undo lasts 10 minutes.
- **Test plan:** order test; nested selection test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our selection rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The picker mirrors.

### PGS-422 [ ] Bulk delete, archive and restore

- **Parent / sub-features:** parent PGS-420. Children .1 delete, .2 archive, .3 restore.
- **What it does:** Selected pages can be trashed, archived or restored together.
- **Rules and edge cases:**
  1. Bulk trash moves pages and children to trash with one toast and one undo.
  2. The confirm names the count and the number of pages with incoming links from outside the selection.
  3. Bulk archive follows PGS-411 and asks about children once.
  4. Bulk restore from trash restores each page to its parent if it exists, else to the space root, and reports the count of fallbacks.
  5. Pages under hold are skipped and listed.
  6. Pages the person can only comment on are skipped and listed.
  7. A bulk action is recorded as one audit entry with the count.
  8. Results are never partial without a report.
- **Data:** none.
- **API and events:** `POST /api/pages/bulk-state`; emits `pages.bulk.state`.
- **UI:** a confirm dialog and report.
- **Repo placement:** `packages/core/src/pages/bulk-state.ts` (new).
- **Dependencies:** PGS-420, PGS-410.
- **Acceptance:**
  - [ ] Held pages are skipped.
  - [ ] Restore reports fallbacks.
  - [ ] One audit entry per action.
- **Test plan:** skip test; fallback test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our selection rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting.

### PGS-423 [ ] Bulk share and permission change

- **Parent / sub-features:** parent PGS-420. Children .1 level, .2 add person, .3 report.
- **What it does:** Selected pages get one permission change.
- **Rules and edge cases:**
  1. A bulk change adds one person or group at one level to all selected pages.
  2. Pages where the person already has a higher level are skipped, not lowered.
  3. A bulk remove takes a person off all selected pages, except where access is inherited, which is listed.
  4. Only pages where the actor has full access are changed.
  5. The preview lists the counts per outcome before applying.
  6. Bulk change never turns on anyone with the link access.
  7. Result is one audit entry.
  8. A change of more than 100 pages needs a typed confirm.
- **Data:** none.
- **API and events:** `POST /api/pages/bulk-share`; emits `pages.bulk.shared`.
- **UI:** a share preview.
- **Repo placement:** `packages/core/src/pages/bulk-share.ts` (new).
- **Dependencies:** PGS-420, PGS-320.
- **Acceptance:**
  - [ ] Higher levels are never lowered.
  - [ ] Anyone with link is never set.
  - [ ] Large changes need typed confirm.
- **Test plan:** level tests; link test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our selection rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Typed confirm uses normalized text.

### PGS-424 [ ] Bulk tag and property edit from the tree

- **Parent / sub-features:** parent PGS-420. Children .1 tags, .2 property, .3 undo.
- **What it does:** Tags and properties can be set on many pages from the tree.
- **Rules and edge cases:**
  1. Add tag and remove tag are offered and use the tag manager rules.
  2. Property edits are limited to properties that exist on all selected pages or are marked workspace wide.
  3. Setting a property that fails validation on one page skips that page and lists the reason.
  4. A mixed value is shown as Mixed and is not changed unless the person types a new value.
  5. Changes are one job with one undo for 10 minutes.
  6. The preview shows the count of pages that will change.
  7. Locked pages are skipped when the lock covers properties.
  8. The job logs counts, not values.
- **Data:** none.
- **API and events:** `POST /api/pages/bulk-properties`.
- **UI:** a bulk edit panel.
- **Repo placement:** `packages/core/src/pages/bulk-properties.ts` (new).
- **Dependencies:** PGS-420, PGS-141.
- **Acceptance:**
  - [ ] Mixed values are unchanged by default.
  - [ ] Validation failures are listed.
  - [ ] Logs omit values.
- **Test plan:** mixed value test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our selection rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Mixed label is translated.

### PGS-425 [ ] Selection keyboard and screen reader use

- **Parent / sub-features:** parent PGS-420. Children .1 keys, .2 announce, .3 touch.
- **What it does:** Selection works without a pointer.
- **Rules and edge cases:**
  1. Space toggles the focused row and Shift with arrow keys extends the range.
  2. Ctrl or Command with A selects all visible rows.
  3. The action bar is reachable by a landmark shortcut and announces the count when it changes, at most once per second.
  4. On touch a long press enters selection mode and a tap toggles rows.
  5. Selection mode shows a Done button that exits.
  6. A selected row has aria-selected true and a visible mark that is not color only.
  7. Bulk results are announced as a summary sentence.
  8. Focus returns to the tree row after the action ends.
- **Data:** none.
- **API and events:** none.
- **UI:** selection UI.
- **Repo placement:** `apps/web/src/components/sidebar/useTreeSelectKeys.ts` (new).
- **Dependencies:** PGS-420.
- **Acceptance:**
  - [ ] Announcements are throttled.
  - [ ] Done exits mode.
  - [ ] Focus returns.
- **Test plan:** keyboard test; aria test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (behavior only); our selection rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Shift plus left and right arrows swap in RTL for horizontal extension; up and down are unchanged.
