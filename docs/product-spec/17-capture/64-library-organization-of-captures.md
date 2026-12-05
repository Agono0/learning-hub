# 17.64 Organizing captures after filing

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover folders, tags and views used to keep filed captures tidy. Core capture is 17.1 to 17.16.

### LBR-001 Tags with hierarchy

- **Parent / sub-features:** LBR-000 organization. Children LBR-002 to LBR-008.
- **What it does:** Tags can nest with a path like course/topic.
- **Rules and edge cases:**
  1. Slash paths.
  2. Rename moves children.
  3. Merge tags.
  4. Counts.
  5. Keyboard tree.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/tags.ts` (new), tests `packages/core/tests/tags.test.ts` (new)
- **Dependencies:** TGS-002
- **Acceptance:**
  - [ ] Rename moves children.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-002 Collections

- **Parent / sub-features:** LBR-001.
- **What it does:** Manual collections hold captures independent of tags.
- **Rules and edge cases:**
  1. Many to many.
  2. Order.
  3. Export.
  4. Share none.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/collections.ts` (new), tests `packages/core/tests/collections.test.ts` (new)
- **Dependencies:** LBR-001
- **Acceptance:**
  - [ ] Order kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-003 Smart views

- **Parent / sub-features:** LBR-001.
- **What it does:** Saved filters appear as views in the sidebar.
- **Rules and edge cases:**
  1. Conditions.
  2. Names.
  3. Counts.
  4. Edit.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] Counts update.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-004 Pinning and favorites

- **Parent / sub-features:** LBR-001.
- **What it does:** Pin captures to the top of a view.
- **Rules and edge cases:**
  1. Limit 20.
  2. Order.
  3. Visible mark with text.
  4. Unpin.
  5. Sync.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/pins.ts` (new), tests `packages/core/tests/pins.test.ts` (new)
- **Dependencies:** LBR-001
- **Acceptance:**
  - [ ] Limit enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-005 Archive and restore

- **Parent / sub-features:** LBR-001.
- **What it does:** Archive hides captures from default views.
- **Rules and edge cases:**
  1. Search includes option.
  2. Restore.
  3. Bulk.
  4. Count.
  5. Sync.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/archive.ts` (new), tests `packages/core/tests/archive.test.ts` (new)
- **Dependencies:** ORB-003
- **Acceptance:**
  - [ ] Search option works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-006 Rename and merge tags safely

- **Parent / sub-features:** LBR-001.
- **What it does:** Preview before merging with counts.
- **Rules and edge cases:**
  1. Preview.
  2. Undo.
  3. Conflicts.
  4. Log.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/merge.ts` (new), tests `packages/core/tests/merge.test.ts` (new)
- **Dependencies:** LBR-001
- **Acceptance:**
  - [ ] Preview matches.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-007 Library statistics

- **Parent / sub-features:** LBR-001.
- **What it does:** Plain counts by course, tag, type.
- **Rules and edge cases:**
  1. Local.
  2. Export.
  3. No scores.
  4. Filter.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/stats.ts` (new), tests `packages/core/tests/stats.test.ts` (new)
- **Dependencies:** LBR-001
- **Acceptance:**
  - [ ] Counts correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LBR-008 Organization tests

- **Parent / sub-features:** LBR-001.
- **What it does:** Named test cases for the capture library hierarchy, merge, views and sync, with real inputs and expected results.
- **Rules and edge cases:**
  1. Hierarchy cases: a tag path 'course/physics/optics' creates 3 levels; moving 'physics' under 'science' moves its 2 children; moving a node under its own child fails with `cycle_rejected`.
  2. Merge cases: merging tag 'optic' into 'optics' retags 4 captures and keeps one tag; merging a tag into itself is a no op; merging is undone by one undo that restores all 4.
  3. View cases: the by course view counts 12 captures in 3 courses as 5, 4, 3 and an 'No course' group holds captures with none; the sum of group counts equals the total.
  4. Statistics cases (LBR-007): counts match the view counts and no score or ranking field exists.
  5. Sync cases: two devices rename the same tag differently; the later rename wins and both devices end with 1 tag.
  6. Dedupe note: quick captures are in the exact dedupe table list in `packages/db/src/sync.ts` (verified), so merge cases use distinct ids and bodies.
- **Data:** Fixtures `library_fixtures.json`: 12 captures, 3 courses, 8 tags, 2 sync scenarios.
- **API and events:** Functions under test: `buildTagTree(paths)`, `moveTag(tree, id, parent)`, `mergeTags(from, to)`, `groupByCourse(captures)`, `countsByType(captures)`.
- **UI:** One render test: the tree view announces level and position ('level 2, 1 of 2') for each node.
- **Repo placement:** `packages/core/src/organize/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** LBR-001
- **Acceptance:**
  - [ ] A three level path produces 3 nodes.
  - [ ] A cycle move is rejected with the named error.
  - [ ] Merge retags 4 captures and one undo restores them.
  - [ ] Group counts 5, 4, 3 sum to the total 12.
  - [ ] Later rename wins on both devices.
- **Test plan:** Vitest `packages/core/tests/library-organize.test.ts`: `tag_path_three_levels`, `move_subtree_with_children`, `move_under_own_child_rejected`, `merge_retags_4_and_undo_restores`, `merge_into_self_noop`, `group_counts_5_4_3_sum_12`, `no_course_group_present`, `later_rename_wins`, `tree_announces_level_position`.
- **Sources:** our design
- **Baseline:** `[ ]` none of these functions exist; the merge and sync model they rely on is in `packages/db/src/sync.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
