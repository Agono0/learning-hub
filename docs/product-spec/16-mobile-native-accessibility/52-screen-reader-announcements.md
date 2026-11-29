# 16.52 Screen reader announcements

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover live regions, status messages and announcement rules. Core accessibility is 16.1.

### LNS-001 Live region policy
- **Parent / sub-features:** LNS-000 announcements. Children LNS-002 to LNS-008.
- **What it does:** One policy says which messages are polite and which are assertive.
- **Rules and edge cases:**
  1. Polite for saves and sync.
  2. Assertive only for errors that block work.
  3. One live region per screen root.
  4. No duplicate announcements.
  5. Messages under 120 characters (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/policy.ts` (new), tests `packages/core/tests/policy.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] Policy table exists.
  - [ ] No double announce in tests.
- **Test plan:** Screen reader script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-002 Save and sync status messages
- **Parent / sub-features:** LNS-001.
- **What it does:** Saves announce once with the item name.
- **Rules and edge cases:**
  1. Text: saved, item name.
  2. Batch saves announce a count.
  3. Failures name the reason.
  4. Sync done is silent unless it was long.
  5. Offline state announced once on change.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/save.ts` (new), tests `packages/core/tests/save.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] One message per save.
  - [ ] Failures include reason.
- **Test plan:** UI test with a live region spy.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-003 Focus management after actions
- **Parent / sub-features:** LNS-001.
- **What it does:** After delete, add or navigate, focus lands on a stated element.
- **Rules and edge cases:**
  1. Delete moves to next item.
  2. Add moves to the new item.
  3. Dialog close returns to the trigger.
  4. Route change moves to the heading.
  5. Table of rules in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Focus target matches table in 12 cases.
- **Test plan:** UI tests.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-004 Progress and loading announcements
- **Parent / sub-features:** LNS-001.
- **What it does:** Long tasks announce start, milestones and end.
- **Rules and edge cases:**
  1. Start and end always.
  2. Milestones every 25 percent.
  3. No per second updates.
  4. Cancel announced.
  5. Spinner has a text label.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] No more than 6 messages per task.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-005 Form error announcements
- **Parent / sub-features:** LNS-001.
- **What it does:** Errors announce on submit with a summary and link to the first field.
- **Rules and edge cases:**
  1. Summary at top gets focus.
  2. Each field has error text linked by id.
  3. Fixed errors clear.
  4. Count in summary.
  5. No error on first focus.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** DTP-008
- **Acceptance:**
  - [ ] Summary focus works.
  - [ ] Fields linked.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-006 Reader page and position announcements
- **Parent / sub-features:** LNS-001.
- **What it does:** Page turns announce the page label and position in a gentle way.
- **Rules and edge cases:**
  1. Announce on turn if setting on.
  2. Page label first.
  3. Not on auto scroll.
  4. Heading names on chapter change.
  5. Setting default on for screen readers.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/reader.ts` (new), tests `packages/core/tests/reader.test.ts` (new)
- **Dependencies:** PTN-001
- **Acceptance:**
  - [ ] Label announced on turn.
  - [ ] Auto scroll silent.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-007 Ink and canvas alternative announcements
- **Parent / sub-features:** LNS-001.
- **What it does:** Canvas actions have text equivalents like stroke added or page cleared.
- **Rules and edge cases:**
  1. Few, high level messages.
  2. No per stroke noise.
  3. Undo and redo announced.
  4. Tool change announced.
  5. Text description of the page on request.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Undo announced.
  - [ ] No per stroke messages.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-008 Announcement test kit
- **Parent / sub-features:** LNS-001.
- **What it does:** A helper records live region output so tests can assert messages.
- **Rules and edge cases:**
  1. Spy for live regions.
  2. Asserts message and priority.
  3. Used in all UI tests.
  4. Snapshot of messages per flow.
  5. Docs for writers.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/testkit.ts` (new), tests `packages/core/tests/testkit.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Kit used in 10 flows.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
