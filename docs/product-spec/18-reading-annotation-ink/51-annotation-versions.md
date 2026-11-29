# 18.51 Annotation versions and history

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover history of annotations and restoring earlier states. Core reading is 18.4.

### VRS-001 Annotation change log
- **Parent / sub-features:** VRS-000 annotation history. Children VRS-002 to VRS-008.
- **What it does:** Each annotation keeps a short change log of edits with times.
- **Rules and edge cases:**
  1. Create, edit, delete events.
  2. Limit 50 per annotation.
  3. Local first.
  4. Sync merges.
  5. No content in logs beyond diff size.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Edit adds log row.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-002 Restore a deleted annotation
- **Parent / sub-features:** VRS-001.
- **What it does:** Deleted annotations stay in a trash for 30 days.
- **Rules and edge cases:**
  1. Restore keeps anchor.
  2. Anchor failure message.
  3. List with filters.
  4. Purge.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Restore works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-003 Version view for a document's notes
- **Parent / sub-features:** VRS-001.
- **What it does:** A view shows notes as they were on a chosen date.
- **Rules and edge cases:**
  1. Read only.
  2. Date picker.
  3. Compare to now.
  4. Copy from old.
  5. Large history paging.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/view.ts` (new), tests `packages/core/tests/view.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Old view read only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-004 Ink page history
- **Parent / sub-features:** VRS-001.
- **What it does:** Ink pages keep snapshots at session ends.
- **Rules and edge cases:**
  1. Snapshots at close.
  2. Limit by size.
  3. Restore snapshot.
  4. Compact old ones.
  5. Storage warning.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Restore works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-005 Conflict history
- **Parent / sub-features:** VRS-001.
- **What it does:** Resolved conflicts keep both sides for 14 days.
- **Rules and edge cases:**
  1. Listed.
  2. Restore either.
  3. Auto purge.
  4. Notice on conflict.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Both sides kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-006 Undo across sessions
- **Parent / sub-features:** VRS-001.
- **What it does:** Undo in a session ends at close; history covers the rest.
- **Rules and edge cases:**
  1. Clear in help.
  2. Undo depth 100 (proposal).
  3. Redo.
  4. History link.
  5. Announced.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/undo.ts` (new), tests `packages/core/tests/undo.test.ts` (new)
- **Dependencies:** UND-001
- **Acceptance:**
  - [ ] Undo depth enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-007 History storage limits
- **Parent / sub-features:** VRS-001.
- **What it does:** History is capped by size with oldest removal and a notice.
- **Rules and edge cases:**
  1. Cap setting.
  2. Notice before removal.
  3. Pin to keep.
  4. Export before purge.
  5. Stats screen.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Oldest removed first.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-008 History tests
- **Parent / sub-features:** VRS-001.
- **What it does:** Tests for logs, restore and caps.
- **Rules and edge cases:**
  1. Log cases.
  2. Restore cases.
  3. Cap cases.
  4. Sync cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
