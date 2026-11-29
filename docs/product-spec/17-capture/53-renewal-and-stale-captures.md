# 17.53 Stale and unfiled captures

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover captures that sit unfiled and gentle ways to clear them. Core capture is 17.1 to 17.16.

### RNW-001 Stale inbox detection
- **Parent / sub-features:** RNW-000 stale captures. Children RNW-002 to RNW-008.
- **What it does:** Items older than 14 days in the inbox are marked as stale (proposal).
- **Rules and edge cases:**
  1. Threshold setting.
  2. Marked in text.
  3. Count.
  4. Not deleted.
  5. Sort option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/detect.ts` (new), tests `packages/core/tests/detect.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Mark after threshold.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-002 Weekly inbox review prompt
- **Parent / sub-features:** RNW-001.
- **What it does:** An optional weekly prompt opens triage with the stale items first.
- **Rules and edge cases:**
  1. Off default.
  2. Time of week.
  3. Quiet hours.
  4. Skip.
  5. Link.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/weekly.ts` (new), tests `packages/core/tests/weekly.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Opens triage.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-003 Archive and bulk clear
- **Parent / sub-features:** RNW-001.
- **What it does:** Bulk archive of stale items with a recovery list.
- **Rules and edge cases:**
  1. Select by age.
  2. Count shown.
  3. Undo.
  4. Archive search.
  5. Never delete by default.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/archive.ts` (new), tests `packages/core/tests/archive.test.ts` (new)
- **Dependencies:** ORB-003
- **Acceptance:**
  - [ ] Archive recoverable.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-004 Merge related captures
- **Parent / sub-features:** RNW-001.
- **What it does:** Related captures can be merged by the user into one note.
- **Rules and edge cases:**
  1. Suggest by tag and time.
  2. Manual merge.
  3. Keep sources.
  4. Undo.
  5. Order.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/merge.ts` (new), tests `packages/core/tests/merge.test.ts` (new)
- **Dependencies:** RNW-001
- **Acceptance:**
  - [ ] Sources kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-005 Duplicate captures detection
- **Parent / sub-features:** RNW-001.
- **What it does:** Likely duplicates are listed for review.
- **Rules and edge cases:**
  1. Hash for files.
  2. Text similarity local.
  3. Review list.
  4. Merge or keep.
  5. No auto delete.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/dupes.ts` (new), tests `packages/core/tests/dupes.test.ts` (new)
- **Dependencies:** RNW-001
- **Acceptance:**
  - [ ] No auto delete.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-006 Link rot check for saved pages
- **Parent / sub-features:** RNW-001.
- **What it does:** Saved links can be checked for dead pages on request.
- **Rules and edge cases:**
  1. User started.
  2. Rate limited.
  3. Reader copy exists note.
  4. No background crawl.
  5. Results list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/linkrot.ts` (new), tests `packages/core/tests/linkrot.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] Only on request.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-007 Capture age views
- **Parent / sub-features:** RNW-001.
- **What it does:** Views of captures by age bucket.
- **Rules and edge cases:**
  1. Buckets.
  2. Counts.
  3. Filter.
  4. Keyboard.
  5. Empty states.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** RNW-001
- **Acceptance:**
  - [ ] Buckets correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RNW-008 Stale capture tests
- **Parent / sub-features:** RNW-001.
- **What it does:** Tests for thresholds and archive.
- **Rules and edge cases:**
  1. Threshold cases.
  2. Zone cases.
  3. Archive cases.
  4. Undo cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/stale/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** RNW-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
