# 18.65 Fragments library

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover a personal library of excerpts, formulas and diagrams reused across notes. Core reading is 18.4.

### FRG-001 Save a fragment
- **Parent / sub-features:** FRG-000 fragments. Children FRG-002 to FRG-008.
- **What it does:** Save a selection or ink region as a reusable fragment with source.
- **Rules and edge cases:**
  1. Text, image, ink.
  2. Source anchor.
  3. Title.
  4. Tags.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/save.ts` (new), tests `packages/core/tests/save.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Source kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-002 Fragment library view
- **Parent / sub-features:** FRG-001.
- **What it does:** A searchable library with filters and previews.
- **Rules and edge cases:**
  1. Search.
  2. Filters.
  3. Preview.
  4. Keyboard.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/library.ts` (new), tests `packages/core/tests/library.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Filters work.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-003 Insert a fragment into notes
- **Parent / sub-features:** FRG-001.
- **What it does:** Insert with source link and attribution line.
- **Rules and edge cases:**
  1. Link to source.
  2. Attribution option.
  3. Updates optional.
  4. Keyboard.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/insert.ts` (new), tests `packages/core/tests/insert.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Source link inserted.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-004 Formula fragments
- **Parent / sub-features:** FRG-001.
- **What it does:** Formulas saved as text with a readable description.
- **Rules and edge cases:**
  1. Text form.
  2. Description.
  3. Copy.
  4. Render if supported.
  5. Arabic note.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/formula.ts` (new), tests `packages/core/tests/formula.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Description stored.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-005 Diagram fragments
- **Parent / sub-features:** FRG-001.
- **What it does:** Ink diagrams saved with alt text and zoom.
- **Rules and edge cases:**
  1. Alt text.
  2. Zoom.
  3. Export.
  4. Edit copy.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/diagram.ts` (new), tests `packages/core/tests/diagram.test.ts` (new)
- **Dependencies:** ALT-004
- **Acceptance:**
  - [ ] Alt text present.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-006 Fragment sync and export
- **Parent / sub-features:** FRG-001.
- **What it does:** Fragments sync and export as files.
- **Rules and edge cases:**
  1. Format.
  2. Media.
  3. Round trip.
  4. Conflicts.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Round trip.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-007 Fragment usage tracking
- **Parent / sub-features:** FRG-001.
- **What it does:** Show where a fragment is used, locally.
- **Rules and edge cases:**
  1. List.
  2. Jump.
  3. Delete warning.
  4. Count.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/usage.ts` (new), tests `packages/core/tests/usage.test.ts` (new)
- **Dependencies:** FRG-003
- **Acceptance:**
  - [ ] Warning on delete.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FRG-008 Fragment tests
- **Parent / sub-features:** FRG-001.
- **What it does:** Tests for save, insert and delete warnings.
- **Rules and edge cases:**
  1. Save.
  2. Insert.
  3. Delete.
  4. Sync.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/fragments/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** FRG-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
