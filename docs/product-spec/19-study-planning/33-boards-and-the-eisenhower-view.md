# 19.33 Boards and the Eisenhower view

**Status:** reachable - `packages/core/src/boards.ts` exists and the import graph reaches it; `packages/core/tests/boards.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/boards.ts` (381 lines): a board view is ordered columns, each with a rule chip holding a filter and an apply patch, so a drop applies `applyChip` (header); built-ins Kanban (Backlog, Low, Medium, High, Done) and Eisenhower; `URGENT_WINDOW_DAYS` 7 at line 126; `addDays` at line 132; `isUrgent` at line 160 (overdue, or due or deadline within 7 days inclusive, data driven and never a manual flag); `isImportant` at line 171 (priority high or medium); `eisenhowerQuadrant` q1 to q4 for open tasks only (done and won't-do have none). Custom views persist in `task_views` per the header.

### PLN-374 A drop applies a rule

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** Moving a card to a column sets the fields the column says, in one place.
- **Rules and edge cases:**
  - 1. Each column owns a chip with a filter and an apply patch.
  - 2. A drop applies the patch through `applyChip`, so move and edit cannot drift apart.
  - 3. A drop on a Done column completes the task.
  - 4. A drop on a priority column sets the priority.
  - 5. A failed apply leaves the task where it was and tells the learner.
  - 6. A drop can be undone for 10 seconds, `proposal`.
  - 7. A keyboard move is available for every drop.
  - 8. A test drops a task on High and asserts priority high and the column contents.
- **Data:** the task and `task_views`.
- **API and events:** none new.
- **UI:** a board with draggable cards and a move menu.
- **Repo placement:** `packages/core/src/boards.ts`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] Move and edit use one function.
  - [ ] A keyboard path exists.
- **Test plan:** a drop test; a failed-apply test; a keyboard test.
- **Sources:** `packages/core/src/boards.ts:1` to `:25`.
- **Baseline:** `[x]` the engine exists, UI `[unverified]`.
- **Arabic and RTL:** Columns order right to left in Arabic and the move menu names columns.

### PLN-375 What urgent means

- **Parent / sub-features:** PLN-374.
- **What it does:** Urgent is a date rule, never a flag the learner sets.
- **Rules and edge cases:**
  - 1. A task is urgent when overdue.
  - 2. A task is urgent when its due date or deadline is from today to 7 days ahead, inclusive.
  - 3. A task with no dates is not urgent.
  - 4. The window is `URGENT_WINDOW_DAYS`, 7.
  - 5. Overdue means the earliest of due and deadline is before today.
  - 6. A timestamp due is read as its date part.
  - 7. Today is a day key passed in, so time zone is the caller's choice.
  - 8. A test uses day 0, day 7, day 8, yesterday and none, and asserts true, true, false, true, false.
- **Data:** none.
- **API and events:** none.
- **UI:** an urgent mark in words.
- **Repo placement:** `packages/core/src/boards.ts:160`.
- **Dependencies:** PLN-374.
- **Acceptance:**
  - [ ] The window is 7 days inclusive.
  - [ ] No manual flag exists.
- **Test plan:** a five-date test; a timestamp test; a no-dates test.
- **Sources:** `packages/core/src/boards.ts:126` and `:160`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The mark is text as well as colour.

### PLN-376 What important means

- **Parent / sub-features:** PLN-374.
- **What it does:** Important follows priority, high or medium.
- **Rules and edge cases:**
  - 1. `isImportant` is true for high and medium priority.
  - 2. Low and backlog are not important.
  - 3. A task with no priority is not important.
  - 4. The learner changes importance by changing priority.
  - 5. No second flag exists.
  - 6. The meaning is stated on the Eisenhower view.
  - 7. A done task is not shown as important.
  - 8. A test lists the four priorities and asserts the result.
- **Data:** none.
- **API and events:** none.
- **UI:** a legend.
- **Repo placement:** `packages/core/src/boards.ts:171`.
- **Dependencies:** PLN-374.
- **Acceptance:**
  - [ ] Only two priorities are important.
  - [ ] The legend is shown.
- **Test plan:** a four-priority test; a no-priority test; a done test.
- **Sources:** `packages/core/src/boards.ts:171`.
- **Baseline:** `[x]` exists, legend `[unverified]`.
- **Arabic and RTL:** The legend is bilingual.

### PLN-377 The four quadrants

- **Parent / sub-features:** PLN-374.
- **What it does:** An open task sits in one of four quadrants.
- **Rules and edge cases:**
  - 1. q1 is urgent and important, do now.
  - 2. q2 is important only, schedule.
  - 3. q3 is urgent only, quick or hand over.
  - 4. q4 is neither, drop or someday.
  - 5. Done and won't-do tasks have no quadrant.
  - 6. Dropping into a quadrant aligns both axes through its chip patch.
  - 7. Aligning urgency changes a date, so the learner confirms with the new date shown.
  - 8. A test drops a q4 task into q1 and asserts a confirm with the proposed date.
- **Data:** none new.
- **API and events:** none.
- **UI:** a four-cell grid.
- **Repo placement:** `packages/core/src/boards.ts:176`.
- **Dependencies:** PLN-374.
- **Acceptance:**
  - [ ] Done tasks have none.
  - [ ] A date change needs a confirm.
- **Test plan:** a quadrant table test; a done test; a confirm test.
- **Sources:** `packages/core/src/boards.ts:176` to `:195`.
- **Baseline:** `[x]` exists, the confirm is `[ ]` because it changes a date, a rule proposal.
- **Arabic and RTL:** The grid mirrors and labels stay in order q1 to q4.

### PLN-378 Day keys and the time zone

- **Parent / sub-features:** PLN-374.
- **What it does:** Board logic takes a day key and does no clock reads.
- **Rules and edge cases:**
  - 1. `addDays` works on a normalised day key with UTC arithmetic.
  - 2. An invalid key is refused by the schema.
  - 3. The caller supplies today in the learner's zone.
  - 4. A DST change cannot shift a day, since the math is on dates.
  - 5. A leap day is handled.
  - 6. Month and year ends are handled.
  - 7. The function has no hidden time source.
  - 8. A test adds 7 days across Feb 28, Dec 31 and a DST date and asserts the keys.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/boards.ts:132`.
- **Dependencies:** PLN-374.
- **Acceptance:**
  - [ ] No clock read.
  - [ ] Edges pass.
- **Test plan:** a Feb test; a year test; an invalid-key test.
- **Sources:** `packages/core/src/boards.ts:132`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-379 Custom views

- **Parent / sub-features:** PLN-374.
- **What it does:** A learner can make a view with their own column rules.
- **Rules and edge cases:**
  - 1. A custom view is a list of columns with chips.
  - 2. The chip filter and apply patch are validated by their schemas.
  - 3. An invalid chip is refused with the field named.
  - 4. A view is saved in `task_views`.
  - 5. A view cannot apply a patch that sets a forbidden field, `[unverified]` the list.
  - 6. The built-in views cannot be edited, only copied.
  - 7. A view is local.
  - 8. A test saves a chip with a bad field and asserts a named refusal.
- **Data:** `task_views`, existing per the header.
- **API and events:** the views handlers in S3-17 per the header.
- **UI:** a view editor.
- **Repo placement:** `packages/core/src/boards.ts:46`.
- **Dependencies:** PLN-374.
- **Acceptance:**
  - [ ] Invalid chips are refused.
  - [ ] Built-ins are read only.
- **Test plan:** a bad-chip test; a copy test; a forbidden-field test.
- **Sources:** `packages/core/src/boards.ts:46`, `:75`, `:98`.
- **Baseline:** `[~]` the schemas exist, the editor is `[unverified]`.
- **Arabic and RTL:** The editor mirrors.
