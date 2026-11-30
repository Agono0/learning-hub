# 09.34 Shared checklists inside a page

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`noteBullets` with `content`, `position` and an optional `cardId`; no checklist state or assignee), COL-020 (comments and threads), COL-036 (assignments and review requests), HIS-016 (undo when a remote change touched the same block). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A group that studies together keeps a list of what to do before an exam, and writes it as bullets nobody can tick. These entries add checked state, an optional assignee and a stated history, on the bullet the page already has.

### COL-370 A bullet can be a checklist item

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-370.1 to COL-370.3
- **What it does:** Turns a bullet into an item with a checked state and an optional assignee and due date, stored on the bullet.
- **Rules and edge cases:**
  1. A bullet has a checklist state: none, checked, unchecked; a bullet with state none renders as plain text.
  2. A checked item keeps its text and its position; checking never reorders the list.
  3. An item may carry one assignee from the workspace and an optional due date.
  4. Ticking an item records the member and the time.
  5. An item with an assignee shows the assignee's display name; an unassigned item shows nothing.
  6. Converting a checklist item back to plain text keeps the text and drops state, assignee and date, after one confirmation.
  7. A test asserts checking does not reorder and that clearing the state drops the assignee.
- **Data:** `note_bullets` gains `check_state`, `checked_by`, `checked_at`, `assignee_id`, `due_at`; migration: new migration, number assigned at implementation.
- **API and events:** `PATCH /api/bullets/:id`; events `checklist.checked`, `checklist.unchecked`.
- **UI:** a checkbox in the bullet gutter and an inline assignee chip.
- **Repo placement:** `packages/core/src/checklists/index.ts` (new); `packages/db/src/schema.ts`; components in `apps/web/src/components/`.
- **Dependencies:** COL-036, HIS-016, COL-020.
- **Acceptance:**
  - [ ] Checking never reorders items.
  - [ ] A checked item keeps its text.
  - [ ] Clearing the state drops assignee and date.
  - [ ] The tick records the member and time.
- **Test plan:** unit tests over the state change; a reorder test; a conversion test.
- **Sources:** none external.
- **Baseline:** [~] Bullets exist with text and position; there is no checked state and no assignee.
- **Arabic and RTL:** The checkbox sits at the start of the line in both directions; assignee names keep their own direction and dates follow the learner's calendar setting.

### COL-371 Who may tick and untick

- **Parent / sub-features:** parent COL-370, children COL-371.1 to COL-371.2
- **What it does:** States who can change an item's state, and what happens when two members tick the same item at once.
- **Rules and edge cases:**
  1. Any member with edit permission may tick any item, including one assigned to someone else.
  2. The tick records who did it, so a tick by another member is visible in the history.
  3. An assigned member who cannot edit the page may tick their own item, and only that item.
  4. Two members ticking the same item at once produce one checked state and two history entries, ordered by time.
  5. Unticking by a member who did not tick it is allowed and recorded, with no warning.
  6. A reader without edit permission sees the state and cannot change it; the checkbox is absent.
  7. A test asserts the assigned-member exception and one state from two ticks.
- **Data:** none beyond the columns.
- **API and events:** authorization in the bullet write path.
- **UI:** checkbox absent for a reader; the assigned member sees only their own item as interactive.
- **Repo placement:** `packages/core/src/checklists/permissions.ts` (new).
- **Dependencies:** COL-370, COL-031, COL-036.
- **Acceptance:**
  - [ ] Any editor may tick any item.
  - [ ] An assigned non-editor may tick only their own item.
  - [ ] Two simultaneous ticks give one state.
  - [ ] A reader's checkbox is absent.
- **Test plan:** role tests; a concurrency test; a component test.
- **Sources:** none external.
- **Baseline:** [ ] No permission rule exists for checklist state.
- **Arabic and RTL:** Nothing direction-specific beyond the checkbox placement rule in COL-370.

### COL-372 Checklist progress for the page

- **Parent / sub-features:** parent COL-370, children COL-372.1 to COL-372.2
- **What it does:** Shows how many items on a page are done, as a count and a short bar, without turning the page into a task tracker.
- **Rules and edge cases:**
  1. The page header shows checked of total for checklist items on that page only.
  2. A page with no checklist items shows nothing in the header.
  3. The count updates as items are ticked, without a reload.
  4. The count never includes items on child pages or in other pages.
  5. An item assigned to the reader is marked in the header count as a separate number when it exists.
  6. A test asserts the count scope and that a page without items shows nothing.
- **Data:** derived counts; no new table.
- **API and events:** page read includes the counts.
- **UI:** a small progress line in the page header.
- **Repo placement:** `packages/core/src/checklists/progress.ts` (new); page header component.
- **Dependencies:** COL-370, COL-023, COL-205.
- **Acceptance:**
  - [ ] The count covers only this page.
  - [ ] No items means no progress line.
  - [ ] The count updates live.
  - [ ] Assigned-to-me appears as a separate number.
- **Test plan:** unit tests over the count; a scope test; a live-update test.
- **Sources:** none external.
- **Baseline:** [ ] No checklist progress exists.
- **Arabic and RTL:** The progress line reads as a number then a word with Arabic plural forms; the bar mirrors in RTL.

### COL-373 Checklist state in history

- **Parent / sub-features:** parent COL-370, children COL-373.1 to COL-373.2
- **What it does:** Records ticks and unticks in the page timeline and in versions, so a reader can see who marked what done.
- **Rules and edge cases:**
  1. A tick writes one timeline row with the item text at that moment and the actor (HIS-300).
  2. A version snapshot records each item's state, so restoring a version restores the ticks of that moment.
  3. Restoring a version never untick an item that was ticked after it without showing the change in the timeline.
  4. An undo of a tick restores the previous state and writes no second timeline row (HIS-014).
  5. A tick on an item that a remote change deleted is dropped and the member is told once (HIS-016).
  6. A test asserts the version restores ticks and that an undo writes no extra row.
- **Data:** checklist state inside version snapshots; no new table.
- **API and events:** timeline and version writes; no new event.
- **UI:** timeline rows for ticks with the item text.
- **Repo placement:** `packages/core/src/checklists/history.ts` (new).
- **Dependencies:** COL-370, HIS-300, HIS-020, HIS-014.
- **Acceptance:**
  - [ ] A tick writes one timeline row.
  - [ ] A version restores ticks.
  - [ ] An undo writes no extra row.
  - [ ] A tick on a deleted item is dropped with one message.
- **Test plan:** unit tests over history writes; a restore test; an undo test.
- **Sources:** none external.
- **Baseline:** [ ] Checklist state is absent from history because it does not exist.
- **Arabic and RTL:** Timeline rows are Arabic-ready; item text keeps its own direction.

### COL-374 Checklists in a handout or an export

- **Parent / sub-features:** parent COL-370, children COL-374.1 to COL-374.2
- **What it does:** Prints checklist items with their state and assignee, so a paper copy is usable for the group.
- **Rules and edge cases:**
  1. A handout prints a checked item with a filled box and an unchecked item with an empty box.
  2. An assigned item prints the assignee's display name after the text.
  3. A due date prints next to the assignee, in the page's language.
  4. An export in Markdown and JSON carries state, assignee and due date as fields.
  5. A handout never prints the history of ticks, only the current state.
  6. A test asserts the printed state and that both export forms carry the fields.
- **Data:** none.
- **API and events:** handout and export read the new fields.
- **UI:** checkbox glyphs in print, not interactive controls.
- **Repo placement:** `packages/core/src/checklists/export.ts` (new); handout content module.
- **Dependencies:** COL-370, COL-340, COL-051.
- **Acceptance:**
  - [ ] Checked and unchecked print differently.
  - [ ] Assignee and due date print when set.
  - [ ] Both export forms carry the fields.
  - [ ] No tick history prints.
- **Test plan:** a rendered handout check; a Markdown test; a JSON test.
- **Sources:** none external.
- **Baseline:** [ ] Checklists cannot print because they do not exist.
- **Arabic and RTL:** The box sits at the start of the line in RTL print; assignee names keep their own direction.

### COL-375 Checklists do not become a task system

- **Parent / sub-features:** parent COL-370, children COL-375.1 to COL-375.2
- **What it does:** Fixes the limits: no per-item comment thread, no recurring items, no status beyond checked, no notification when someone ticks.
- **Rules and edge cases:**
  1. An item has no comment thread of its own; discussion happens on the page (COL-020).
  2. There is no recurrence, no priority and no state beyond checked or unchecked.
  3. Ticking an item sends no notification, to the assignee or anyone else.
  4. An item cannot be moved to another page as an item; it moves with its page or by copy.
  5. An overdue item is shown as overdue in the page only, with no notification.
  6. A test asserts no notification on a tick and that no extra state field exists.
- **Data:** none.
- **API and events:** the tick path writes no notification.
- **UI:** no thread control, no recurrence control, no priority control.
- **Repo placement:** `packages/core/src/checklists/index.ts`.
- **Dependencies:** COL-370, COL-020, COL-090.
- **Acceptance:**
  - [ ] No item thread exists.
  - [ ] No state beyond checked exists.
  - [ ] A tick sends no notification.
  - [ ] Overdue shows in the page only.
- **Test plan:** negative tests per rule; a notification-absence test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because checklists do not exist.
- **Arabic and RTL:** The overdue label is one Arabic-ready word.
