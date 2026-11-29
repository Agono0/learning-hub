# 18.61 Chunked reading and breaks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover splitting long readings into chunks with progress and rest. Core reading is 18.4.

### TKN-001 Split a long reading into parts
- **Parent / sub-features:** TKN-000 chunking. Children TKN-002 to TKN-008.
- **What it does:** Users split a document into named parts by page ranges or headings.
- **Rules and edge cases:**
  1. Parts list.
  2. Edit ranges.
  3. Progress per part.
  4. Anchors stay.
  5. Export parts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Parts have progress.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-002 Part goals and scheduling
- **Parent / sub-features:** TKN-001.
- **What it does:** Parts can have target dates spread across days.
- **Rules and edge cases:**
  1. Even spread option.
  2. Edit.
  3. Overdue text.
  4. Zone.
  5. Reminder links.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/schedule.ts` (new), tests `packages/core/tests/schedule.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Spread computed.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-003 Part completion
- **Parent / sub-features:** TKN-001.
- **What it does:** Marking a part done updates the list progress.
- **Rules and edge cases:**
  1. Manual and auto.
  2. Undo.
  3. Text state.
  4. Sync.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/done.ts` (new), tests `packages/core/tests/done.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Progress updates.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-004 Part notes summary
- **Parent / sub-features:** TKN-001.
- **What it does:** Each part has a short summary note with a prompt.
- **Rules and edge cases:**
  1. Optional.
  2. Template.
  3. Shows in list.
  4. Export.
  5. Search.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Summary shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-005 Reading in the order of parts
- **Parent / sub-features:** TKN-001.
- **What it does:** Next part opens at the next start.
- **Rules and edge cases:**
  1. Continue button.
  2. Skip.
  3. Order edit.
  4. Keyboard.
  5. Resume rules.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/next.ts` (new), tests `packages/core/tests/next.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Next opens.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-006 Part level highlights view
- **Parent / sub-features:** TKN-001.
- **What it does:** A view of highlights by part.
- **Rules and edge cases:**
  1. Group.
  2. Counts.
  3. Filter.
  4. Export.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/highlights.ts` (new), tests `packages/core/tests/highlights.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Grouped by part.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-007 Shared reading parts
- **Parent / sub-features:** TKN-001.
- **What it does:** Parts export as a plan text for others, no accounts shared.
- **Rules and edge cases:**
  1. Text.
  2. Dates.
  3. No private notes.
  4. Preview.
  5. Arabic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** TKN-002
- **Acceptance:**
  - [ ] Notes excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-008 Chunk tests
- **Parent / sub-features:** TKN-001.
- **What it does:** Tests for range edits and progress.
- **Rules and edge cases:**
  1. Overlap cases.
  2. Gap cases.
  3. Progress cases.
  4. Sync cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Overlap rejected.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
