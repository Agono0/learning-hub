# 16.55 Confirmations and destructive actions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how destructive actions ask, warn and recover accessibly. Core accessibility is 16.1.

### CNF-001 Destructive action classes
- **Parent / sub-features:** CNF-000 destructive actions. Children CNF-002 to CNF-008.
- **What it does:** Actions are sorted into reversible, recoverable and permanent, each with a defined pattern.
- **Rules and edge cases:**
  1. Reversible: undo toast.
  2. Recoverable: trash.
  3. Permanent: typed or two step confirm.
  4. Table of actions in spec.
  5. Pattern never skipped by shortcuts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/classes.ts` (new), tests `packages/core/tests/classes.test.ts` (new)
- **Dependencies:** ORB-002
- **Acceptance:**
  - [ ] Every delete maps to a class.
- **Test plan:** Review of action table.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-002 Confirm dialog wording
- **Parent / sub-features:** CNF-001.
- **What it does:** Dialogs name the item and the effect with a verb on the button.
- **Rules and edge cases:**
  1. Button says Delete note, not OK.
  2. Count for bulk.
  3. Cancel is default focus.
  4. Plain text.
  5. Arabic wording reviewed.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/wording.ts` (new), tests `packages/core/tests/wording.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] Buttons carry verbs.
- **Test plan:** Copy lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-003 Bulk actions safety
- **Parent / sub-features:** CNF-001.
- **What it does:** Bulk delete or move shows a count and sample and has undo.
- **Rules and edge cases:**
  1. Count shown.
  2. First five names shown.
  3. Undo for 30 seconds.
  4. Limit per action 500 (proposal).
  5. Progress.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/bulk.ts` (new), tests `packages/core/tests/bulk.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] Undo present.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-004 Account and data deletion
- **Parent / sub-features:** CNF-001.
- **What it does:** Deleting the account or all data needs a typed phrase and a recent sign in.
- **Rules and edge cases:**
  1. Typed phrase.
  2. Export offered first.
  3. Waiting period 7 days (proposal).
  4. Cancel in the period.
  5. Confirmation email text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/account.ts` (new), tests `packages/core/tests/account.test.ts` (new)
- **Dependencies:** EXA-001
- **Acceptance:**
  - [ ] Export offered.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-005 Overwrite and replace
- **Parent / sub-features:** CNF-001.
- **What it does:** Replacing a file or note shows a comparison or at least sizes and dates.
- **Rules and edge cases:**
  1. Keep both option.
  2. Default is keep both.
  3. Names suffixed.
  4. Undo.
  5. Applies to import and sync.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/overwrite.ts` (new), tests `packages/core/tests/overwrite.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] Default keep both.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-006 Accidental touch protection
- **Parent / sub-features:** CNF-001.
- **What it does:** Swipe delete needs a clear gesture and shows the action before commit.
- **Rules and edge cases:**
  1. Reveal then tap.
  2. Threshold wide.
  3. Not on lists in focus mode.
  4. Setting to disable swipes.
  5. Alternate menu.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/touch.ts` (new), tests `packages/core/tests/touch.test.ts` (new)
- **Dependencies:** SWC-007
- **Acceptance:**
  - [ ] Disable setting works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-007 Recovery paths list
- **Parent / sub-features:** CNF-001.
- **What it does:** Help lists where to recover each kind of item.
- **Rules and edge cases:**
  1. Trash, history, backups.
  2. Time limits.
  3. Steps with screens.
  4. Both languages.
  5. Linked from dialogs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/recovery.ts` (new), tests `packages/core/tests/recovery.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] List covers all classes.
- **Test plan:** Content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CNF-008 Destructive action tests
- **Parent / sub-features:** CNF-001.
- **What it does:** Tests ensure each class pattern is used.
- **Rules and edge cases:**
  1. Table driven test.
  2. Fails on unmapped delete.
  3. Keyboard path tests.
  4. Screen reader checks.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/destructive/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] Unmapped delete fails test.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
