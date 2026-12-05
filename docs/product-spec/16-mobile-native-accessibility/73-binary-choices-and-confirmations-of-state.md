# 16.73 Toggles, states and reversible settings

**Status:** reachable - `packages/core/src/state/announce.ts` exists and the import graph reaches it; `packages/core/tests/announce.test.ts` imports it; not driven in a browser.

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
- **What it does:** Named test cases for the state wording lint, revert timers, dependent toggles and sync of binary settings, runnable in core with no UI.
- **Rules and edge cases:**
  1. Lint cases: label 'Notifications' alone fails (no state word); 'Notifications: On' passes; 'Dark mode off' passes; a label whose state is shown only by color fails with code `state_color_only`.
  2. Revert timer cases with a fake clock: a setting changed with a 15 second revert window reverts at 15000 ms if not confirmed; confirm at 14999 ms keeps it; the timer is cancelled when the screen unmounts.
  3. Dependency cases: turning Quiet hours off while Do not disturb is on leaves Do not disturb on; turning the master switch off disables the child rows and reports each as 'off because master is off'.
  4. Sync cases: two devices set the same toggle to different values at 10:00:00 and 10:00:05; the later write wins and the loser device shows the winner after merge.
  5. Restore cases (BIN-007): restoring 3 changed settings of 40 reports `changed: 3`; a second restore reports `changed: 0` and does not write.
  6. Every case is a pure function call with inputs and expected outputs listed in the test file; the UI is covered only by two render tests (state word present, focus kept after toggle).
- **Data:** Test fixtures: `state_fixtures.json` with 12 labeled settings (6 passing, 6 failing lint) and 3 sync scenarios.
- **API and events:** Functions under test: `lintStateLabel(label, state)`, `createRevertTimer(clock, ms)`, `resolveDependents(settings)`, `mergeSetting(a, b)`, `restoreDefaults(settings, defaults)`.
- **UI:** Two render tests only: a toggle row shows its state word; focus stays on the toggle after change.
- **Repo placement:** `packages/core/src/state/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] All 12 lint fixtures give the expected pass or fail code.
  - [ ] Revert at 15000 ms reverts, at 14999 ms confirm keeps.
  - [ ] Dependent rows report their reason text.
  - [ ] The later of two sync writes wins in 3 of 3 scenarios.
  - [ ] Restore twice reports 3 then 0 changes.
- **Test plan:** Vitest in `packages/core/tests/state-tests.test.ts`: `lint_requires_state_word`, `lint_color_only_fails`, `revert_fires_at_15000ms`, `confirm_before_revert_keeps`, `unmount_cancels_timer`, `master_off_disables_children`, `dnd_independent_of_quiet_hours`, `later_write_wins`, `restore_counts_3_then_0`. Runs in CI with the other core tests.
- **Sources:** our design
- **Baseline:** `[ ]` none of these functions exist; the test style follows `packages/core/tests/notification-center.test.ts` (read), which already tests dependent switches in that order.
- **Arabic and RTL:** no direction-specific behavior.
