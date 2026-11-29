# 18.46 Resume and reading history

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover resuming documents and a local reading history list. Core reading is 18.4.

### RSM-001 Resume where you left off
- **Parent / sub-features:** RSM-000 resume. Children RSM-002 to RSM-008.
- **What it does:** Opening a document returns to the saved position, which today is a percentage, and the daily fragment logic already converts that percentage to a word range.
- **Rules and edge cases:**
  1. Position is stored as a percentage 0 to 100, clamped by `clampPct` inside `nextFragment` (verified): below 0 becomes 0, above 100 becomes 100.
  2. The start word is `floor(position / 100 * totalWords)`, limited to totalWords, so reopening at 50 percent of a 1000 word text starts at word 500.
  3. `nextFragment(source, wordsPerDay = 800)` returns at least 1 word and sets `done` when the end is reached; an empty text returns `done: true` at position 100.
  4. A percentage is unstable across edits, so v1 also stores a text anchor (quote, prefix, suffix) and falls back to the percentage only when the anchor cannot be found (see STB entries).
  5. Another device that is more than 20 percent further ahead (proposal) triggers a choice prompt instead of an automatic jump.
  6. Position saves after 2 seconds of no scroll and on leave, not on every scroll event.
  7. An offline position is queued and merged by newest timestamp.
- **Data:** `reading_positions(doc_id, device_id, percent real, anchor_json, updated_at)` in migration `081` (placeholder).
- **API and events:** `PUT /api/reading/position {doc_id, percent, anchor}`; client uses `nextFragment`. Event `reading.position_saved`.
- **UI:** Document opens at the position with a small 'Resumed at 50 percent' note and a 'Start over' action.
- **Repo placement:** `packages/core/src/resume/basic.ts` (new), tests `packages/core/tests/basic.test.ts` (new)
- **Dependencies:** BMK-004
- **Acceptance:**
  - [ ] Source of 1000 words at position 50 starts at word 500 (`fromWord` 500).
  - [ ] Position -10 acts as 0 and position 150 acts as 100.
  - [ ] An empty source returns `done: true`.
  - [ ] A second device 35 percent ahead shows the choice prompt.
  - [ ] Saving fires once after 2 seconds of idle.
- **Test plan:** Existing tests in `packages/core/tests/reading.test.ts`: 'returns an empty done fragment...', 'extracts wordsPerDay starting at position 0 and advances nextPosition', 'flags done=true when reading reaches or exceeds document length' (verified). New: `position_50_of_1000_starts_word_500`, `position_clamped_below_0_and_above_100`, `wordsPerDay_0_returns_one_word`, `anchor_lost_falls_back_to_percent`, `far_ahead_device_prompts`.
- **Sources:** our design
- **Baseline:** `[~]` `nextFragment` and clamping exist and are tested (`packages/core/src/reading.ts`, verified). Storage, anchor fallback and the cross device prompt are `[ ]`.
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
