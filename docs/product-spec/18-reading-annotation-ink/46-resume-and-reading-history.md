# 18.46 Resume and reading history

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover resuming documents and a local reading history list. Core reading is 18.4.

### RSM-001 Resume where you left off
- **Parent / sub-features:** RSM-000 resume. Children RSM-002 to RSM-008.
- **What it does:** Opening a document returns to the last position on any device.
- **Rules and edge cases:**
  1. Position stored as an anchor.
  2. Sync last write wins with timestamp.
  3. Ask if another device is much further (proposal 20 percent).
  4. Reflow safe.
  5. Offline position kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/basic.ts` (new), tests `packages/core/tests/basic.test.ts` (new)
- **Dependencies:** BMK-004
- **Acceptance:**
  - [ ] Opens at anchor.
  - [ ] Prompt on far jump.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-002 Recently read list
- **Parent / sub-features:** RSM-001.
- **What it does:** A list of recent documents with progress and last opened time.
- **Rules and edge cases:**
  1. 20 items.
  2. Progress bar with text.
  3. Remove item.
  4. Pin item.
  5. Local and synced.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/recent.ts` (new), tests `packages/core/tests/recent.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] 20 items cap.
  - [ ] Pin works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-003 Reading history log
- **Parent / sub-features:** RSM-001.
- **What it does:** A private log of opened documents by date.
- **Rules and edge cases:**
  1. Off option.
  2. Clear all.
  3. Search by title.
  4. Export.
  5. Never shared.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** RSM-002
- **Acceptance:**
  - [ ] Clear works.
  - [ ] Off option works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-004 Continue reading card on home
- **Parent / sub-features:** RSM-001.
- **What it does:** Home shows one continue card with the document and place.
- **Rules and edge cases:**
  1. Most recent first.
  2. Dismiss for today.
  3. Respect focus mode.
  4. Keyboard reachable.
  5. Text alternative for progress.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/home.ts` (new), tests `packages/core/tests/home.test.ts` (new)
- **Dependencies:** RSM-002
- **Acceptance:**
  - [ ] Card shows latest.
  - [ ] Dismiss works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-005 Mark as finished and reopen
- **Parent / sub-features:** RSM-001.
- **What it does:** Documents can be marked finished or unfinished manually.
- **Rules and edge cases:**
  1. Auto finish at 98 percent optional.
  2. Finished hides from continue.
  3. Reopen resets nothing else.
  4. Bulk action.
  5. Shown in text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/finish.ts` (new), tests `packages/core/tests/finish.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Finish hides card.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-006 Position conflicts across devices
- **Parent / sub-features:** RSM-001.
- **What it does:** Two devices reading the same document keep both positions and offer choice.
- **Rules and edge cases:**
  1. Per device positions stored.
  2. Newest default.
  3. Choice dialog only when far apart.
  4. Remember choice per document.
  5. Tested with two devices.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Choice dialog on far gap.
- **Test plan:** Two device test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-007 Resume for ink and notebooks
- **Parent / sub-features:** RSM-001.
- **What it does:** Notebooks resume on the last page and view zoom.
- **Rules and edge cases:**
  1. Page and zoom saved.
  2. Tool state kept.
  3. Selection not kept.
  4. Works offline.
  5. Restore after crash.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Page and zoom restored.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RSM-008 Resume tests
- **Parent / sub-features:** RSM-001.
- **What it does:** Tests for anchors after edits and reflow.
- **Rules and edge cases:**
  1. Reflow at three font sizes.
  2. Document edits move anchors safely.
  3. Sync order cases.
  4. Offline cases.
  5. CI run.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/resume/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Anchors stable at three sizes.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
