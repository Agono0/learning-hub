# 16.73 Toggles, states and reversible settings

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover settings that change state, how they confirm it and how they revert. Core accessibility is 16.1.

### BIN-001 State wording for toggles
- **Parent / sub-features:** BIN-000 state settings. Children BIN-002 to BIN-008.
- **What it does:** Toggle labels say what is on, not an action that could mean either.
- **Rules and edge cases:**
  1. Label states the feature.
  2. State word beside it.
  3. No double negatives.
  4. Same pattern across the app.
  5. Lint.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/wording.ts` (new), tests `packages/core/tests/wording.test.ts` (new)
- **Dependencies:** DTP-006
- **Acceptance:**
  - [ ] No double negatives.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-002 Immediate vs saved settings
- **Parent / sub-features:** BIN-001.
- **What it does:** Each setting page says if changes apply at once or need Save.
- **Rules and edge cases:**
  1. Default immediate.
  2. Save pages marked.
  3. Unsaved warning.
  4. Reset.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/apply.ts` (new), tests `packages/core/tests/apply.test.ts` (new)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] Unsaved warning shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-003 Revert after risky change
- **Parent / sub-features:** BIN-001.
- **What it does:** Risky display changes revert in 15 seconds unless confirmed (proposal).
- **Rules and edge cases:**
  1. Countdown in text.
  2. Keyboard confirm.
  3. Revert default.
  4. Time extension.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/revert.ts` (new), tests `packages/core/tests/revert.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Reverts without confirm.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-004 Settings change announcements
- **Parent / sub-features:** BIN-001.
- **What it does:** Changes announce the new state once.
- **Rules and edge cases:**
  1. Polite.
  2. State word.
  3. No double.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/announce.ts` (new), tests `packages/core/tests/announce.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Once.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-005 Dependent settings
- **Parent / sub-features:** BIN-001.
- **What it does:** Settings that depend on others show why they are disabled.
- **Rules and edge cases:**
  1. Reason text.
  2. Link to parent.
  3. Not hidden.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/depend.ts` (new), tests `packages/core/tests/depend.test.ts` (new)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] Reason shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-006 Settings sync state
- **Parent / sub-features:** BIN-001.
- **What it does:** Settings that sync show a sync note and per device overrides.
- **Rules and edge cases:**
  1. Label.
  2. Override.
  3. Conflict.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] Override works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-007 Default restore
- **Parent / sub-features:** BIN-001.
- **What it does:** Restore defaults for a page or all with a count of changes.
- **Rules and edge cases:**
  1. Count.
  2. Confirm.
  3. Undo.
  4. Export before.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] Count shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BIN-008 State tests
- **Parent / sub-features:** BIN-001.
- **What it does:** Tests for wording lint and revert.
- **Rules and edge cases:**
  1. Lint.
  2. Revert timers.
  3. Dependencies.
  4. Sync.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/state/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
