# 16.55 Confirmations and destructive actions

**Status:** reachable - `packages/core/src/destructive/bulk.ts` exists and the import graph reaches it; `packages/core/tests/bulk.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` the table and the patterns are now owned by `packages/core/src/destructive/classes.ts` (verified by running, 6 cases in `packages/core/tests/classes.test.ts`): `ACTION_CLASSES` sorts the actions the app performs into reversible, recoverable and permanent; `classFor` treats an action nobody classified as permanent, which is the safe answer; `patternFor` gives each class its pattern (undo toast, trash, typed confirm); `needsConfirmation` is true whenever there is no undo; and `shortcutMaySkipPattern` is false for every action, so a keyboard shortcut asks the same question. Still open: no call site asks this module yet, so the dialogs and the undo toasts are still hand written per screen.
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
- **Baseline:** `[~]` the labels are now owned by `packages/core/src/destructive/wording.ts` (verified by running, 5 cases in `packages/core/tests/wording.test.ts`): `confirmWording` builds the button from the verb and the thing ("Delete note", "Delete 12 notes") with Cancel as the default focus, and `isWeakConfirmLabel` catches the labels that name nothing, so a copy check can fail a button that says OK or Yes. The wording is catalog keys in `packages/core/src/i18n/catalogs/lanes/a16-destructive.ts`, English and Arabic. Still open: no dialog calls it, and the copy check is not wired into lint.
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
- **Baseline:** `[~]` the safety checks are now owned by `packages/core/src/destructive/bulk.ts` (verified by running, 6 cases in `packages/core/tests/bulk.test.ts`): `bulkSummary` shows the count and the first `BULK_SAMPLE_SIZE` (5) names with how many are unnamed, `bulkAllowed` refuses an empty selection and anything past `BULK_LIMIT` (500) with a line that says how to do it in groups, `canUndo` keeps undo for `BULK_UNDO_MS` (30 s), and `bulkProgress` is a count. Still open: no bulk action on a screen uses it, so nothing yet shows the count or offers the undo.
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
- **What it does:** Table driven tests that fail when any delete or destructive action has no class pattern.
- **Rules and edge cases:**
  1. The action table lists each destructive action with `id`, `class` (reversible, recoverable, permanent) and `pattern` (undo toast, trash, confirm); a test loops the table.
  2. Case: an action registered without a class fails with `unmapped_destructive:<id>`; a scan of route handlers named `delete*` or `remove*` must each appear in the table.
  3. Reversible case: Delete shows an undo toast for 10 seconds (proposal) and Undo restores the item; the toast is announced politely and stays while focus is in it.
  4. Recoverable case: the item goes to trash and shows in trash for 30 days (the real `TRASH_TTL_DAYS` in `packages/core/src/tasks/trash.ts`); restore returns it to the same place.
  5. Permanent case: needs a typed confirmation or two steps; Enter on the first step does not confirm; the confirm button is disabled until the typed word matches exactly (case sensitive, 'DELETE').
  6. Shortcut case: the keyboard shortcut for delete follows the same pattern and never skips it.
  7. Screen reader case: the dialog has `role=alertdialog`, focus starts on Cancel, and the item name is read in the dialog text.
- **Data:** Action table fixture with 12 actions across the 3 classes and 1 unmapped fixture.
- **API and events:** Functions under test: `classifyAction(id)`, `runDestructive(id, ui)`.
- **UI:** Undo toast, trash list, typed confirmation dialog.
- **Repo placement:** `packages/core/src/destructive/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] The unmapped fixture fails with the named code.
  - [ ] Reversible undo restores the item.
  - [ ] Typed confirm stays disabled until 'DELETE' matches.
  - [ ] Shortcut path shows the same pattern.
  - [ ] Focus starts on Cancel in the dialog.
- **Test plan:** Vitest `packages/core/tests/destructive.test.ts`: `unmapped_action_fails`, `reversible_undo_restores`, `recoverable_goes_to_trash_30d`, `permanent_confirm_disabled_until_match`, `enter_on_first_step_not_confirm`, `shortcut_same_pattern`, `dialog_focus_on_cancel`. Render tests for dialog roles.
- **Sources:** our design
- **Baseline:** `[ ]` action table and tests do not exist; delete tombstone behavior for sync is in `packages/db/src/sync.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
