# 17.46 Tag suggestions and triage

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover quick triage of the inbox with local suggestions. Core capture is 17.1 to 17.16.

### TGS-001 Inbox triage view
- **Parent / sub-features:** TGS-000 triage. Children TGS-002 to TGS-008.
- **What it does:** A focused view shows one capture at a time with keys to file it.
- **Rules and edge cases:**
  1. Keys for course, tag, task, archive.
  2. Skip and undo.
  3. Progress count.
  4. Works with one hand on mobile.
  5. Reduced options for screen readers.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/view.ts` (new), tests `packages/core/tests/view.test.ts` (new)
- **Dependencies:** QRS-001
- **Acceptance:**
  - [ ] Each key files the item.
  - [ ] Undo works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-002 Local tag suggestions
- **Parent / sub-features:** TGS-001.
- **What it does:** Suggestions come from past tags and words in the capture, computed on device.
- **Rules and edge cases:**
  1. Top 5.
  2. Shown as chips.
  3. Accept with one tap.
  4. No cloud model.
  5. Learned counts stored locally.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/suggest.ts` (new), tests `packages/core/tests/suggest.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Top five shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-003 Course suggestion from schedule
- **Parent / sub-features:** TGS-001.
- **What it does:** The time of capture and the timetable suggest the course.
- **Rules and edge cases:**
  1. Uses calendar on device if allowed.
  2. Suggestion only.
  3. Wrong guess feedback.
  4. Off option.
  5. Zone aware.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/course.ts` (new), tests `packages/core/tests/course.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Suggestion matches class time.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-004 Batch triage
- **Parent / sub-features:** TGS-001.
- **What it does:** Select many and file together.
- **Rules and edge cases:**
  1. Select all in view.
  2. Apply tags and course.
  3. Count.
  4. Undo.
  5. Keyboard shift select.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/batch.ts` (new), tests `packages/core/tests/batch.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Batch applies.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-005 Snooze captures
- **Parent / sub-features:** TGS-001.
- **What it does:** Snoozed items hide until a chosen time.
- **Rules and edge cases:**
  1. Presets: tonight, tomorrow, weekend.
  2. Custom time.
  3. Return to inbox with a mark.
  4. Quiet hours.
  5. List of snoozed.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/snooze.ts` (new), tests `packages/core/tests/snooze.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Returns on time.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-006 Inbox zero state
- **Parent / sub-features:** TGS-001.
- **What it does:** An empty inbox shows a calm message and today's count.
- **Rules and edge cases:**
  1. No streak.
  2. Count of filed today.
  3. Link to recent.
  4. Arabic text.
  5. Short.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/empty.ts` (new), tests `packages/core/tests/empty.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Empty text shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-007 Triage reminders
- **Parent / sub-features:** TGS-001.
- **What it does:** An optional daily reminder when the inbox is above a number.
- **Rules and edge cases:**
  1. Off by default.
  2. Threshold setting.
  3. Quiet hours.
  4. One per day.
  5. Link opens triage.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/remind.ts` (new), tests `packages/core/tests/remind.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] One per day.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TGS-008 Triage tests
- **Parent / sub-features:** TGS-001.
- **What it does:** Tests for keys, suggestions and undo.
- **Rules and edge cases:**
  1. Key map tests.
  2. Suggestion ranking tests.
  3. Undo cases.
  4. A11y checks.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/triage/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Key map covered.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
