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
- **What it does:** Named tests for stale inbox detection, time zones, archiving and undo with a fixed clock and exact day counts.
- **Rules and edge cases:**
  1. Fixed clock: now is 2026-11-29 20:00 in Africa/Cairo; threshold is 14 days (proposal).
  2. Threshold cases: a capture created 2026-11-15 20:00 is exactly 14 days old and is stale (age greater than or equal to 14 days); created 2026-11-15 20:01 is 13 days 23 h 59 min old and is not stale; threshold 7 makes the 2026-11-22 capture stale.
  3. Zone case: the age is measured in absolute time, so a device moved from Cairo to New York does not change which captures are stale; the label 'older than 14 days' is the same.
  4. Count case: an inbox with 10 items of which 4 are stale shows 'Old items: 4' and the first stale item is the oldest.
  5. Archive case: archiving all 4 sets `processed` true (QIB-004) and adds an `archivedAt`; nothing is deleted and no tombstone is written.
  6. Undo case: undo within 10 seconds restores all 4 to new in one step; undo after 11 seconds is not offered but the archive list can restore them one by one.
  7. Not deleted rule: no code path in the stale feature calls delete; a test scans the module for delete calls and expects none.
  8. Setting case: threshold 0 or 'off' marks nothing; the setting accepts 3 to 90 days (proposal) and refuses 2 and 91.
- **Data:** Fixtures: fixed clock, 10 captures with set ages, 3 thresholds.
- **API and events:** Functions under test: `isStale(capture, now, thresholdDays)`, `archiveStale`, `undoArchive`.
- **UI:** Render test: the count is text 'Old items: 4' with a button 'Archive old items' that names the count in its confirm.
- **Repo placement:** `packages/core/src/stale/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** RNW-001
- **Acceptance:**
  - [ ] Exactly 14 days is stale and 13 days 23 h 59 min is not.
  - [ ] Moving time zones changes no result.
  - [ ] 4 stale of 10 give the count and order.
  - [ ] Archive deletes nothing and writes no tombstone.
  - [ ] Undo within 10 seconds restores all 4.
  - [ ] Thresholds 2 and 91 are refused.
- **Test plan:** Vitest `packages/core/tests/stale-captures.test.ts`: `age_exactly_14_days_stale`, `age_14_days_minus_1_minute_not_stale`, `threshold_7_marks_22_nov`, `zone_change_same_result`, `count_4_of_10_oldest_first`, `archive_no_delete_no_tombstone`, `undo_within_10s_restores_4`, `undo_after_11s_not_offered`, `no_delete_calls_in_module`, `threshold_range_3_to_90`.
- **Sources:** our design
- **Baseline:** `[ ]` stale detection does not exist; the processed flag and list functions it builds on are in `packages/db/src/repos/power-tools.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
