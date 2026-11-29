# 18.50 Reading lists and sets

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover grouping documents into reading lists with order and progress. Core reading is 18.4.

### RLE-001 Create a reading list
- **Parent / sub-features:** RLE-000 reading lists. Children RLE-002 to RLE-008.
- **What it does:** A reading list holds documents in an order with a title and notes.
- **Rules and edge cases:**
  1. Many lists per user.
  2. Doc in many lists.
  3. Reorder by hand.
  4. Notes field.
  5. Local and synced.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/create.ts` (new), tests `packages/core/tests/create.test.ts` (new)
- **Dependencies:** RSM-002
- **Acceptance:**
  - [ ] Doc in two lists.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-002 List progress
- **Parent / sub-features:** RLE-001.
- **What it does:** Progress is the share of documents finished and pages read.
- **Rules and edge cases:**
  1. Computed locally.
  2. Text and bar.
  3. Hidden option.
  4. Excluded docs.
  5. Resets never automatic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Progress matches.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-003 Due dates for readings
- **Parent / sub-features:** RLE-001.
- **What it does:** A list or doc can have a due date feeding reminders.
- **Rules and edge cases:**
  1. Optional.
  2. Zone aware.
  3. Links to course timetable.
  4. Overdue text.
  5. Reminder via RPI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/due.ts` (new), tests `packages/core/tests/due.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Overdue shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-004 Next up queue
- **Parent / sub-features:** RLE-001.
- **What it does:** A queue shows what to read next from lists.
- **Rules and edge cases:**
  1. Order by due then list order.
  2. Skip.
  3. Pin.
  4. Limit 5 items.
  5. Explain why in text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/queue.ts` (new), tests `packages/core/tests/queue.test.ts` (new)
- **Dependencies:** RLE-003
- **Acceptance:**
  - [ ] Order rule applied.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-005 Course syllabus lists
- **Parent / sub-features:** RLE-001.
- **What it does:** A syllabus can be pasted as text and turned into a list with a preview.
- **Rules and edge cases:**
  1. Local parsing.
  2. Preview and edit.
  3. Unmatched lines kept as notes.
  4. No cloud.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/syllabus.ts` (new), tests `packages/core/tests/syllabus.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Preview editable.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-006 List export and share
- **Parent / sub-features:** RLE-001.
- **What it does:** Export a list as text or markdown.
- **Rules and edge cases:**
  1. Titles and notes.
  2. No private annotations.
  3. File names from title.
  4. Sharing needs confirm.
  5. Arabic titles.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Annotations excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-007 List views
- **Parent / sub-features:** RLE-001.
- **What it does:** Views by list, by course or by due date.
- **Rules and edge cases:**
  1. Saved filters.
  2. Sort options.
  3. Keyboard.
  4. Empty states.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Views save.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-008 Reading list tests
- **Parent / sub-features:** RLE-001.
- **What it does:** Tests for ordering, progress and due dates.
- **Rules and edge cases:**
  1. Order cases.
  2. Progress cases.
  3. Zone cases.
  4. Sync cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
