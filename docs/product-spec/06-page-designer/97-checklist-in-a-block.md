# 06.97 Page designer: a checklist inside a block

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/habits.ts` and the designer routes. Lists inside a text block are DSG-8700. This covers boxes a user ticks, not a habit's daily marks.

### DSG-9700 A checklist block

- **Parent / sub-features:** child of DSG-8000, children DSG-9700.1 (items), DSG-9700.2 (ticking), DSG-9700.3 (limits)
- **What it does:** Gives a page a block of items a user can tick off, kept as part of the page.
- **Rules and edge cases:**
  - 1. A checklist block holds items in order, each with a line of words and a box, and a new item starts at the end of the block.
  - 2. Ticking an item marks it on the page and strikes its words, and the words stay readable rather than disappearing.
  - 3. A tick is saved as the user makes it, and the app never asks the user to save a checklist.
  - 4. An item's words can be edited after it is ticked, and the edit keeps the tick.
  - 5. A checklist holds at most one hundred items, and the app refuses a longer one in one line rather than slowing the page.
  - 6. Ticking is one undo step per item, and undo unticks one item rather than the whole list.
  - 7. The app never ticks an item on its own and never ticks the items of a copy, as DSG-9401 says.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering, block store.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Items in order.
  - [ ] Ticked words stay readable.
  - [ ] Saved as ticked.
  - [ ] Hundred item cap.
  - [ ] Undo per item.
- **Test plan:** unit (tick, edit, undo), check a page with a hundred items.
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist block kind exists. `packages/core/src/habits.ts` holds habit marks for a day, which is a different thing and stays separate.
- **Arabic and RTL:** Items read right to left and the boxes sit at the start of the line.

### DSG-9701 A checklist and the day's work

- **Parent / sub-features:** child of DSG-9700, children DSG-9701.1 (no habit link), DSG-9701.2 (no task link), DSG-9701.3 (limits)
- **What it does:** Keeps a page's checklist from being read as a habit or as a task, since the three count different things.
- **Rules and edge cases:**
  - 1. A checklist item never creates a habit and never counts toward a habit's day.
  - 2. A checklist item never becomes a task and never appears in the task views.
  - 3. The app never shows a checklist's ticks in the habit record, the journal or the day's total.
  - 4. A checklist's ticks carry no day of their own, so the app never reports how many were ticked today.
  - 5. The app never copies a habit into a checklist and never offers a habit as a starting list.
  - 6. Where a user writes an item that looks like a habit, it stays words on a page and nothing more.
  - 7. No copy calls a checklist a routine, a streak or a tracker.
- **Data:** blocks, habits.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-9700.
- **Acceptance:**
  - [ ] No habit created.
  - [ ] No task created.
  - [ ] Nothing in the record.
  - [ ] No day attached.
  - [ ] Wording avoids tracker terms.
- **Test plan:** unit (tick an item, read the habit store and the task views), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` is the only place a tick lives today, and it belongs to a habit and a day.
- **Arabic and RTL:** Direction independent.

### DSG-9702 A checklist shared with a reader

- **Parent / sub-features:** child of DSG-9700, children DSG-9702.1 (read only), DSG-9702.2 (boxes on a shared page), DSG-9702.3 (limits)
- **What it does:** Shows a checklist's ticks to a reader and stops a reader from ticking anything.
- **Rules and edge cases:**
  - 1. A reader sees each box as it stands, ticked or not, and the boxes do not respond to a press.
  - 2. The app never hides ticked items from a reader and never collapses a finished list.
  - 3. A reader's copy shows the ticks as they were when the page was opened, and it does not update while they read.
  - 4. Where a page is shared with editing, the reader ticks as the owner does, on the same rules.
  - 5. The app never shows a reader a count of ticked items, since the page's words are the whole message.
  - 6. A printed page, as DSG-9500 says, prints the boxes with their marks.
  - 7. The app never lets a reader add an item to a page they can only read.
- **Data:** blocks, shares.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-9700.
- **Acceptance:**
  - [ ] Boxes shown, not pressable.
  - [ ] No collapsing.
  - [ ] Snapshot on open.
  - [ ] Editing share ticks.
  - [ ] No counts.
- **Test plan:** unit (press a box as a reader), check the share view's snapshot.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route draws a block's boxes.
- **Arabic and RTL:** Boxes sit at the start of the line.

### DSG-9703 A long checklist on a phone

- **Parent / sub-features:** child of DSG-9700, children DSG-9703.1 (scrolling), DSG-9703.2 (keyboard), DSG-9703.3 (limits)
- **What it does:** Keeps a long list usable on a narrow screen where the keyboard covers half the page.
- **Rules and edge cases:**
  - 1. A checklist grows with its items and the page scrolls, and the app never puts a scrollbar inside a block.
  - 2. Where the keyboard opens on an item, the page scrolls that item above the keyboard rather than under it.
  - 3. Pressing return in an item's words makes the next item and puts the cursor in it.
  - 4. Pressing return in an empty item's words ends the list and leaves the block as it was.
  - 5. A tick box is at least the size of a fingertip and never sits so close to the words that a press lands on both.
  - 6. Dragging an item reorders the list, and the app keeps the drag inside the block.
  - 7. The app never splits a long checklist into pages or hides items behind a control.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid on a phone.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-9700.
- **Acceptance:**
  - [ ] No inner scrollbar.
  - [ ] Item kept above the keyboard.
  - [ ] Return makes the next item.
  - [ ] Return on empty ends the list.
  - [ ] Box size comfortable.
- **Test plan:** device check on a phone with the keyboard open, unit (return key paths).
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist block exists.
- **Arabic and RTL:** The box sits at the right on an Arabic page.

### DSG-9704 What a checklist does not do

- **Parent / sub-features:** child of DSG-9700, children DSG-9704.1 (no due dates), DSG-9704.2 (no owners), DSG-9704.3 (limits)
- **What it does:** Holds the checklist to items and boxes, and keeps the work features out of a page.
- **Rules and edge cases:**
  - 1. An item carries no due date, no owner, no priority and no reminder, and the app offers none.
  - 2. The app never sorts a checklist by tick state or moves ticked items to the bottom.
  - 3. A checklist offers no assignee, so a shared page never shows who was meant to do what.
  - 4. The app never sends a notice when an item is ticked, to the owner or to anyone else.
  - 5. No copy calls a checklist a project, a board or a task list.
  - 6. The app never imports a checklist from another service and never exports one as a file.
  - 7. The help states in one sentence that a checklist is words with boxes on a page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9700.
- **Acceptance:**
  - [ ] No dates, owners or priorities.
  - [ ] No re-sorting.
  - [ ] No notices.
  - [ ] Wording avoids work terms.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the item record holds words and a tick only.
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist block exists.
- **Arabic and RTL:** The sentence is translated.
