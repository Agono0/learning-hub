# 16.67 Cognitive load and clear flows

**Status:** reachable - `packages/core/src/cognitive/budget.ts` exists and the import graph reaches it; `packages/core/tests/budget.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover reducing steps, memory load and confusion in key flows. Core accessibility is 16.1.

### OBS-001 Steps per task budget

- **Parent / sub-features:** OBS-000 cognitive load. Children OBS-002 to OBS-008.
- **What it does:** Core tasks have a step budget: capture in 2 taps, file in 3 (proposal).
- **Rules and edge cases:**
  1. Budget table.
  2. Measured on builds.
  3. Regressions flagged.
  4. Exceptions listed.
  5. Review each release.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/budget.ts` (new), tests `packages/core/tests/budget.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Budget met on core tasks.
- **Test plan:** Manual count.
- **Sources:** our design
- **Baseline:** `[~]` the budget is now owned by `packages/core/src/cognitive/budget.ts` (verified by running, 5 cases in `packages/core/tests/budget.test.ts`): `STEP_BUDGETS` holds the proposed budget per core task (capture in 2, file in 3), `budgetFor` separates a task with no budget from a budget of zero, `checkSteps` measures a task and reports how many steps over it is, `stepRegressions` flags the tasks that gained a step between two measurements, and `BUDGET_EXCEPTIONS` lists the tasks allowed to exceed theirs with the reason beside each. Still open: nothing measures real screens, so no build has been checked against the table yet.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-002 Consistent placement

- **Parent / sub-features:** OBS-001.
- **What it does:** Primary actions sit in the same place on every screen.
- **Rules and edge cases:**
  1. Placement table.
  2. Back at same place.
  3. Save at same place.
  4. RTL mirrored.
  5. Review.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/placement.ts` (new), tests `packages/core/tests/placement.test.ts` (new)
- **Dependencies:** TBR-001
- **Acceptance:**
  - [ ] Table followed.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[~]` the placement table is now owned by `packages/core/src/cognitive/placement.ts` (verified by running, 5 cases in `packages/core/tests/placement.test.ts`): `ACTION_PLACEMENTS` puts back at the leading edge, save and cancel at the trailing edge and the primary action in the primary slot; `isPlacedCorrectly` checks a screen against it; `physicalSide` mirrors the slot for a right to left language rather than moving it by hand; and `sameSlot` catches two actions that would share a place. Still open: no screen reads the table, so nothing enforces it yet.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-003 Progress in multi step flows

- **Parent / sub-features:** OBS-001.
- **What it does:** Multi step flows show step n of m and allow going back without loss.
- **Rules and edge cases:**
  1. Step text.
  2. Back keeps data.
  3. Save draft.
  4. Exit confirm only if changes.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/steps.ts` (new), tests `packages/core/tests/steps.test.ts` (new)
- **Dependencies:** OBS-001
- **Acceptance:**
  - [ ] Back keeps data.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the flow state is now owned by `packages/core/src/cognitive/steps.ts` (verified by running, 4 cases in `packages/core/tests/steps.test.ts`): `stepText` is the step line in the reader's language, `goBack` and `goForward` stop at both ends and never touch the answers, which is what makes going back lossless, `exitNeedsConfirm` asks only when there is something to lose, and `shouldSaveDraft` keeps the draft under the same condition. The wording is catalog keys in `packages/core/src/i18n/catalogs/lanes/a16-cognitive.ts`, English and Arabic. Still open: no flow uses it, so no screen shows the step line or keeps answers on the way back.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-004 Defaults and recognition over recall

- **Parent / sub-features:** OBS-001.
- **What it does:** Forms prefill from past choices and show options instead of asking to type.
- **Rules and edge cases:**
  1. Recent values.
  2. Lists.
  3. Clear defaults.
  4. Reset.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/defaults.ts` (new), tests `packages/core/tests/defaults.test.ts` (new)
- **Dependencies:** OBS-001
- **Acceptance:**
  - [ ] Recent values prefilled.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the recent-value memory is now owned by `packages/core/src/cognitive/defaults.ts` (verified by running, 7 cases in `packages/core/tests/defaults.test.ts`): `recordRecentValue` keeps one entry per value, folded so `Cairo` and ` cairo` are the same entry, newest first and capped at `RECENT_VALUES_PER_FIELD` (5); `prefillField` and `prefillForm` fill a form from it and report `source: 'recent'`; `choiceOptions` lists past values ahead of the caller's suggestions so the field offers a list instead of a blank box; `clearFieldDefaults` forgets one field and `resetDefaults` forgets everything. Still open: no form in the app calls it yet, so no screen prefills today.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-005 Distraction control

- **Parent / sub-features:** OBS-001.
- **What it does:** Badges, toasts and banners follow a limit per screen.
- **Rules and edge cases:**
  1. Max 1 banner.
  2. Toast queue.
  3. Badges only for counts.
  4. Focus mode hides all.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/distraction.ts` (new), tests `packages/core/tests/distraction.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] One banner max.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the in-app budget is now owned by `packages/core/src/cognitive/distraction.ts` (verified by running, 6 cases in `packages/core/tests/distraction.test.ts`): `planSurfaces` allows one banner (`MAX_BANNERS_PER_SCREEN`), shows one toast (`MAX_TOASTS_VISIBLE`) and queues up to three (`MAX_TOASTS_QUEUED`) before dropping the rest, keeps a badge only when it carries a positive count and suppresses the rest with a reason, and while focus mode is on suppresses every surface as `focus-mode`. OS-level delivery is untouched and stays with `notification-center/`. Still open: no screen renders through `planSurfaces` yet.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-006 Undo and forgiving input

- **Parent / sub-features:** OBS-001.
- **What it does:** Input tolerates typos and offers undo broadly.
- **Rules and edge cases:**
  1. Trim spaces.
  2. Typo help for tags.
  3. Undo everywhere listed.
  4. No data loss on back.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/forgiving.ts` (new), tests `packages/core/tests/forgiving.test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] Trim works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` forgiving input is now owned by `packages/core/src/cognitive/forgiving.ts` (verified by running, 8 cases in `packages/core/tests/forgiving.test.ts`): `cleanInput` trims, collapses whitespace and removes the zero-width characters copied text carries; `cleanTagInput` folds a tag through `tags/normalize`, so it compares the way the registry compares; `suggestTagFix` ranks near misses by edit distance inside `maxTypoDistance` (one slip up to four letters, two above) and leaves an exact match out; `UNDO_ACTIONS` and `UNDO_WINDOW_SECONDS` declare a window per action (10 to 60 seconds) and `undoOffer` answers whether it is still open; `preserveDraft` and `restoreDraft` keep a draft whole. Still open: the delete paths still carry their own undo, and nothing reads `UNDO_WINDOW_SECONDS` yet.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-007 Help in context

- **Parent / sub-features:** OBS-001.
- **What it does:** Short help links beside complex settings.
- **Rules and edge cases:**
  1. One line explanation.
  2. Link to page.
  3. Search help.
  4. Both languages.
  5. No tooltips only.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/help.ts` (new), tests `packages/core/tests/help.test.ts` (new)
- **Dependencies:** TRM-001
- **Acceptance:**
  - [ ] Help beside settings.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[~]` contextual help is now owned by `packages/core/src/cognitive/help.ts` (verified by running, 6 cases in `packages/core/tests/help.test.ts`): `HELP_TOPICS` carries four topics, each a catalog line key plus an in-app page; `helpForSetting` returns both for a setting; `isTooltipOnly` rejects a tooltip with no page or a page with no sentence; `searchHelp` matches English and Arabic keywords and the line text; `missingHelpTranslations` returns nothing missing in English or Arabic. The words are catalog keys in `packages/core/src/i18n/catalogs/lanes/a16b-cognitive-forms.ts`. Still open: no settings row renders the line or the link yet.
- **Arabic and RTL:** no direction-specific behavior.

### OBS-008 Simple mode

- **Parent / sub-features:** OBS-001.
- **What it does:** A reduced interface with the core features only.
- **Rules and edge cases:**
  1. Setting.
  2. Hides advanced controls.
  3. Search still finds them.
  4. Stored.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/cognitive/simple.ts` (new), tests `packages/core/tests/simple.test.ts` (new)
- **Dependencies:** OBS-001
- **Acceptance:**
  - [ ] Advanced hidden.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` simple mode is now owned by `packages/core/src/cognitive/simple.ts` (verified by running, 3 cases in `packages/core/tests/simple.test.ts`): `SIMPLE_MODE_SETTING` is a device-scope boolean declared beside its policy and registered in `SETTINGS_REGISTRY`, so it is stored and loaded like every other setting; `visibleSettings` hides the advanced section while it is on and `hiddenSettings` reports how many it hid; `searchInSimpleMode` searches the full index and marks a hidden hit `hidden: true` rather than dropping it. Still open: the settings screen does not filter through `visibleSettings` yet, so the switch hides nothing on screen today.
- **Arabic and RTL:** no direction-specific behavior.
