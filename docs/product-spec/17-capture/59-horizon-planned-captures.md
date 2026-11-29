# 17.59 Planned and scheduled captures

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover captures planned ahead like reading to do and study tasks created from captures. Core capture is 17.1 to 17.16.

### HRZ-001 Turn a capture into a task
- **Parent / sub-features:** HRZ-000 planned captures. Children HRZ-002 to HRZ-008.
- **What it does:** One action creates a task from a capture with due date.
- **Rules and edge cases:**
  1. Link kept.
  2. Due date optional.
  3. Course carries.
  4. Undo.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/task.ts` (new), tests `packages/core/tests/task.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Link kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-002 Capture to reading list
- **Parent / sub-features:** HRZ-001.
- **What it does:** One action adds a web or file capture to a reading list.
- **Rules and edge cases:**
  1. List picker.
  2. Order end.
  3. Link kept.
  4. Undo.
  5. Bulk.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/list.ts` (new), tests `packages/core/tests/list.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Added to list.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-003 Date detection in captured text
- **Parent / sub-features:** HRZ-001.
- **What it does:** Dates in text are suggested as due dates, never set automatically.
- **Rules and edge cases:**
  1. Local parse.
  2. Suggestion chips.
  3. Zone.
  4. Arabic dates.
  5. Dismiss.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/dates.ts` (new), tests `packages/core/tests/dates.test.ts` (new)
- **Dependencies:** DTP-002
- **Acceptance:**
  - [ ] Suggestion only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-004 Capture follow up reminders
- **Parent / sub-features:** HRZ-001.
- **What it does:** A capture can have a follow up reminder.
- **Rules and edge cases:**
  1. Time.
  2. Repeat none by default.
  3. Quiet hours.
  4. Snooze.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/followup.ts` (new), tests `packages/core/tests/followup.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Reminder fires.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-005 Planned view
- **Parent / sub-features:** HRZ-001.
- **What it does:** A view of captures with follow ups by date.
- **Rules and edge cases:**
  1. Today, week, later.
  2. Overdue.
  3. Keyboard.
  4. Counts.
  5. Empty state.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/view.ts` (new), tests `packages/core/tests/view.test.ts` (new)
- **Dependencies:** HRZ-004
- **Acceptance:**
  - [ ] Buckets correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-006 Planning in the composer
- **Parent / sub-features:** HRZ-001.
- **What it does:** Composer shortcuts for due and reminder.
- **Rules and edge cases:**
  1. Syntax proposal.
  2. Preview.
  3. Zone.
  4. Escape.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/composer.ts` (new), tests `packages/core/tests/composer.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] Preview shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-007 Recurring planned captures
- **Parent / sub-features:** HRZ-001.
- **What it does:** Weekly review items repeat.
- **Rules and edge cases:**
  1. Rule.
  2. Skip.
  3. End.
  4. Zone.
  5. Edit series.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/recurring.ts` (new), tests `packages/core/tests/recurring.test.ts` (new)
- **Dependencies:** DRF-007
- **Acceptance:**
  - [ ] Series edit works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-008 Planned capture tests
- **Parent / sub-features:** HRZ-001.
- **What it does:** Tests for date parse and reminders.
- **Rules and edge cases:**
  1. Parse cases.
  2. Zone cases.
  3. Quiet cases.
  4. Series cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HRZ-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
