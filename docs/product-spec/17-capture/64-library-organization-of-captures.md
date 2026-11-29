# 17.64 Organizing captures after filing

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
- **What it does:** Tests for hierarchy and merge.
- **Rules and edge cases:**
  1. Hierarchy.
  2. Merge.
  3. Views.
  4. Sync.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/organize/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** LBR-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
