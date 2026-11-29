# 04.46 Quick capture and inbox

Fast capture of text into an inbox that is sorted later. Distinct from page creation (PGS-010 range) and from tasks.

Research: `../research/notion-inventory-02-blocks.md`, `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No inbox exists.

### PGS-560 [ ] Capture entry points

- **Parent / sub-features:** parent PGS-560. Children .1 rules, .2 states, .3 errors.
- **What it does:** Capture opens from a global shortcut, a button and the share target.
- **Rules and edge cases:**
  1. Capture opens from a global shortcut, a button and the share target.
  2. A capture is plain text up to 5000 characters.
  3. Capture saves with one keypress and never needs a title.
  4. An empty capture is not saved.
  5. Capture works offline and queues.
  6. Saving shows a confirmation for 2 seconds.
  7. A capture records time and source.
  8. A failed save keeps the text and offers retry.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/capture/CaptureDialog.tsx` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Capture opens from a global shortcut, a button and the share target is tested.
  - [ ] A capture is plain text up to 5000 characters is tested.
  - [ ] Limits are constants.
- **Test plan:** capture tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-561 [ ] Inbox list

- **Parent / sub-features:** parent PGS-560. Children .1 rules, .2 states, .3 errors.
- **What it does:** The inbox lists captures newest first.
- **Rules and edge cases:**
  1. The inbox lists captures newest first.
  2. Each item shows a first line and age.
  3. The inbox holds up to 500 items, then warns.
  4. Items load 50 at a time.
  5. Search filters the inbox by text.
  6. Items are private to the person.
  7. An empty inbox shows an empty state.
  8. The count shows on the sidebar item.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/capture/Inbox.tsx` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] The inbox lists captures newest first is tested.
  - [ ] Each item shows a first line and age is tested.
  - [ ] Limits are constants.
- **Test plan:** inbox tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-562 [ ] Sorting an item

- **Parent / sub-features:** parent PGS-560. Children .1 rules, .2 states, .3 errors.
- **What it does:** An item can be moved into a page as a new block at the end.
- **Rules and edge cases:**
  1. An item can be moved into a page as a new block at the end.
  2. An item can become a new page titled from its first line, capped at 100 characters.
  3. An item can become a task.
  4. Moving removes it from the inbox and keeps an undo for 10 seconds.
  5. Bulk sort acts on up to 50 items.
  6. A failed move keeps the item.
  7. Sorting is logged in history of the target page.
  8. Dropped targets show a picker with recents.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/capture/sort.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] An item can be moved into a page as a new block at the end is tested.
  - [ ] An item can become a new page titled from its first line, capped at 100 characters is tested.
  - [ ] Limits are constants.
- **Test plan:** sort tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-563 [ ] Retention of captures

- **Parent / sub-features:** parent PGS-560. Children .1 rules, .2 states, .3 errors.
- **What it does:** Unsorted items stay until sorted or deleted.
- **Rules and edge cases:**
  1. Unsorted items stay until sorted or deleted.
  2. Deleted items go to trash for 30 days.
  3. A banner appears at 450 items.
  4. Export is plain text with dates.
  5. Items are included in account export.
  6. Account deletion removes them.
  7. No item is shared.
  8. Purge is manual only.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/capture/retention.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Unsorted items stay until sorted or deleted is tested.
  - [ ] Deleted items go to trash for 30 days is tested.
  - [ ] Limits are constants.
- **Test plan:** retention tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-564 [ ] Capture from outside

- **Parent / sub-features:** parent PGS-560. Children .1 rules, .2 states, .3 errors.
- **What it does:** Share from the system sheet creates a capture with the shared text or link.
- **Rules and edge cases:**
  1. Share from the system sheet creates a capture with the shared text or link.
  2. A shared link keeps only the URL and title.
  3. Shared images become an attachment capture up to 10 MB.
  4. Unsupported types show an error.
  5. Duplicates within 10 seconds are merged.
  6. Shared content is never fetched without consent.
  7. The source app name is stored when given.
  8. The capture is private.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/share-target.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] Share from the system sheet creates a capture with the shared text or link is tested.
  - [ ] A shared link keeps only the URL and title is tested.
  - [ ] Limits are constants.
- **Test plan:** share tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.
