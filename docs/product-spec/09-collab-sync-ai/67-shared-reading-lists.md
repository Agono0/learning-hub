# 09.67 Shared reading lists

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes, decks). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A workspace keeps an ordered list of pages and decks to work through. This is a list of links; it never copies content.

### COL-700 A reading list

- **Parent / sub-features:** parent COL-140, children COL-700.1 to COL-700.2
- **What it does:** An ordered list of pages and decks.
- **Rules and edge cases:**
  1. A list has a name of at most 80 characters and up to 100 items (proposal).
  2. Items are links to pages or decks the workspace can read.
  3. Owners and editors can create and order lists.
  4. A workspace holds at most 50 lists (proposal).
  5. An item the member cannot read shows as locked, without its title.
  6. A test asserts the locked display.
- **Data:** list rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/:id/lists`; event `list.created`.
- **UI:** a lists tab.
- **Repo placement:** `packages/core/src/lists/model.ts` (new).
- **Dependencies:** COL-140
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Locked items hide titles.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reading list exists.
- **Arabic and RTL:** Order runs from the start side.

### COL-701 Marking items done

- **Parent / sub-features:** parent COL-700, children COL-701.1 to COL-701.2
- **What it does:** Each member tracks their own progress.
- **Rules and edge cases:**
  1. Done marks are per member and private.
  2. Marking is by hand; there is no automatic completion.
  3. The group sees only how many members finished the list, with the 3-member rule (COL-601).
  4. Marks sync across devices.
  5. Removing an item removes its marks.
  6. A test asserts privacy and the small-group rule.
- **Data:** mark rows.
- **API and events:** none.
- **UI:** a check on each item.
- **Repo placement:** `packages/core/src/lists/marks.ts` (new).
- **Dependencies:** COL-700, COL-601
- **Acceptance:**
  - [ ] Marks are private.
  - [ ] Group sees a count.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No marks exist.
- **Arabic and RTL:** None.

### COL-702 Changing a list

- **Parent / sub-features:** parent COL-700, children COL-702.1 to COL-702.2
- **What it does:** States edits and notices.
- **Rules and edge cases:**
  1. Adding an item does not notify; reordering does not notify.
  2. Removing an item notifies members who marked it done only if they have the notice on (proposal).
  3. Concurrent edits to the order merge by item id and position, last write wins per item.
  4. Duplicates of one link are refused.
  5. Edits are recorded with actor and time.
  6. A test asserts the duplicate refusal.
- **Data:** none.
- **API and events:** event `list.updated`.
- **UI:** drag handles.
- **Repo placement:** `packages/core/src/lists/edit.ts` (new).
- **Dependencies:** COL-700, HIS-034
- **Acceptance:**
  - [ ] Duplicates refused.
  - [ ] Merge is per item.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list edit rules exist.
- **Arabic and RTL:** Drag handles mirror in RTL.

### COL-703 Lists across workspaces

- **Parent / sub-features:** parent COL-700, children COL-703.1 to COL-703.2
- **What it does:** States sharing and copy.
- **Rules and edge cases:**
  1. A list copy into another workspace keeps names and drops links the target cannot read.
  2. A list share by link shows only titles the viewer can read.
  3. An export carries the list as a plain list of titles and links.
  4. A bundle carries lists (COL-441).
  5. An import creates a list only after a confirm.
  6. A test asserts the drop of unreadable links.
- **Data:** none.
- **API and events:** none.
- **UI:** a copy action.
- **Repo placement:** `packages/core/src/lists/portability.ts` (new).
- **Dependencies:** COL-700, COL-441
- **Acceptance:**
  - [ ] Unreadable links drop.
  - [ ] Imports confirm.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list portability exists.
- **Arabic and RTL:** The exported list keeps order.

### COL-704 Deadlines on a list

- **Parent / sub-features:** parent COL-700, children COL-704.1 to COL-704.2
- **What it does:** An optional date for the whole list.
- **Rules and edge cases:**
  1. A list can carry one end date within 1 year (proposal).
  2. The date shows a count of days left.
  3. One reminder goes 2 days before to members with unfinished items (proposal).
  4. Mute and focus apply (COL-099, COL-621).
  5. The date never locks the list.
  6. A test asserts the single reminder.
- **Data:** an `ends_on` field.
- **API and events:** none.
- **UI:** a date field.
- **Repo placement:** `packages/core/src/lists/deadline.ts` (new).
- **Dependencies:** COL-700, COL-099
- **Acceptance:**
  - [ ] One reminder.
  - [ ] List is not locked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list date exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-705 Deleting a list

- **Parent / sub-features:** parent COL-700, children COL-705.1 to COL-705.2
- **What it does:** States removal.
- **Rules and edge cases:**
  1. Deleting a list does not delete its items.
  2. A list sits in trash for 30 days (proposal).
  3. Restore keeps marks.
  4. Marks are removed after the purge.
  5. Deleting needs a confirm stating the member count with marks.
  6. A test asserts items survive.
- **Data:** none.
- **API and events:** none.
- **UI:** a delete confirm.
- **Repo placement:** `packages/core/src/lists/delete.ts` (new).
- **Dependencies:** COL-700, HIS-194
- **Acceptance:**
  - [ ] Items survive.
  - [ ] Restore keeps marks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No list delete exists.
- **Arabic and RTL:** The confirm is Arabic-ready.
