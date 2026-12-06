# 18.60 Gentle prompts in the reader

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/notification-center/index.ts` exists and the import graph reaches it; `packages/core/tests/prompts-a11y.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover optional prompts that help reading without pressure. Core reading is 18.4.

### NDG-001 Prompt policy

- **Parent / sub-features:** NDG-000 gentle prompts. Children NDG-002 to NDG-008.
- **What it does:** A policy limits prompts: opt in, rare, dismissible and never during focus mode.
- **Rules and edge cases:**
  1. Max 2 per day (proposal).
  2. Never in exam mode.
  3. Dismiss forever per type.
  4. Quiet hours.
  5. Table of prompts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/policy.ts` (new), tests `packages/core/tests/policy.test.ts` (new)
- **Dependencies:** FCL-004
- **Acceptance:**
  - [ ] Cap enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/policy.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-002 Resume suggestion

- **Parent / sub-features:** NDG-001.
- **What it does:** After days away a card suggests resuming with the place.
- **Rules and edge cases:**
  1. Once per absence.
  2. Dismiss.
  3. No guilt wording.
  4. Both languages.
  5. Off option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/resume.ts` (new), tests `packages/core/tests/resume.test.ts` (new)
- **Dependencies:** RSM-004
- **Acceptance:**
  - [ ] Once per absence.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/resume.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-003 Review due suggestion

- **Parent / sub-features:** NDG-001.
- **What it does:** When reviews are due a quiet card shows the count.
- **Rules and edge cases:**
  1. Count only.
  2. No streak.
  3. Dismiss.
  4. Opens session.
  5. Off option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/review.ts` (new), tests `packages/core/tests/review.test.ts` (new)
- **Dependencies:** RCV-003
- **Acceptance:**
  - [ ] Count shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/review.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-004 Annotation tidy suggestion

- **Parent / sub-features:** NDG-001.
- **What it does:** Suggests merging very short adjacent highlights.
- **Rules and edge cases:**
  1. Suggestion only.
  2. Preview.
  3. Undo.
  4. Off option.
  5. Rule threshold.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/tidy.ts` (new), tests `packages/core/tests/tidy.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Preview shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/tidy.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-005 Accessibility suggestion

- **Parent / sub-features:** NDG-001.
- **What it does:** If text is tiny or contrast low for the user's system setting, suggest a setting once.
- **Rules and edge cases:**
  1. Once.
  2. Dismiss.
  3. Applies on accept.
  4. Off option.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** WLC-005
- **Acceptance:**
  - [ ] Once only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/a11y.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-006 Prompt wording rules

- **Parent / sub-features:** NDG-001.
- **What it does:** Wording is neutral, short and offers a choice.
- **Rules and edge cases:**
  1. No pressure words.
  2. Two buttons max.
  3. Plain.
  4. Arabic reviewed.
  5. Lint.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/wording.ts` (new), tests `packages/core/tests/wording.test.ts` (new)
- **Dependencies:** TRM-004
- **Acceptance:**
  - [ ] Lint passes.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/wording.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-007 Prompt history and reset

- **Parent / sub-features:** NDG-001.
- **What it does:** Users see which prompts were dismissed and can reset them.
- **Rules and edge cases:**
  1. List.
  2. Reset all.
  3. Per type.
  4. Local.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/prompts/reset.ts` (new), tests `packages/core/tests/reset.test.ts` (new)
- **Dependencies:** NDG-001
- **Acceptance:**
  - [ ] Reset works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/reset.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NDG-008 Prompt tests

- **Parent / sub-features:** NDG-001.
- **What it does:** Named tests for reading prompt caps, quiet rules, focus mode and dismissal, with a fake clock and fixed prompts.
- **Rules and edge cases:**
  1. Fake clock starts Sunday 2026-11-29 10:00 local; the prompt table has 4 types: `resume`, `highlight_review`, `goal_reached`, `break_suggest`.
  2. Cap case: with a cap of 2 per day (proposal), prompts at 10:00 and 11:00 are shown and the one at 12:00 is suppressed with reason `daily_cap`; at 00:00 the next day the counter is 0.
  3. Focus case: any prompt while focus mode (RCH-001) is on is suppressed with reason `focus_mode` and is not queued for later the same day.
  4. Exam case: any prompt while exam mode is on is suppressed with reason `exam_mode`.
  5. Quiet case: with quiet hours 22:00 to 08:00 (the notification center default, read), a prompt due 22:30 is suppressed and not queued; a prompt due 08:00 is allowed.
  6. Dismiss case: dismissing `break_suggest` forever sets the flag, and that type is never shown again while the others still are; the settings page lists the dismissed type with a Turn on again action.
  7. Order case: the checks run in the order master off, focus or exam mode, dismissed type, quiet hours, daily cap, as the delivery order in `evaluateDelivery` does for notifications (master, DND, channel, quiet hours, cap); each case asserts the reason string.
  8. Opt in case: with the prompt feature off (default), 0 prompts are shown for any input.
- **Data:** Fixtures: fake clock, 4 prompt types, quiet hours config, 6 scenarios.
- **API and events:** Function under test: `shouldPrompt(type, state, now)` returning `{show, reason?}`; reasons `off`, `focus_mode`, `exam_mode`, `dismissed`, `quiet_hours`, `daily_cap`.
- **UI:** Render test: a shown prompt has a Dismiss and a Never show this button and does not take focus.
- **Repo placement:** `packages/core/src/prompts/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** NDG-001
- **Acceptance:**
  - [ ] The third prompt of a day is suppressed with `daily_cap`.
  - [ ] Prompts in focus mode and exam mode are suppressed and not queued.
  - [ ] A prompt at 22:30 is suppressed and at 08:00 allowed.
  - [ ] A forever dismissed type is never shown and listed in settings.
  - [ ] With the feature off the result is `off` for all inputs.
- **Test plan:** Vitest `packages/core/tests/reading-prompts.test.ts`: `cap_2_third_suppressed`, `cap_resets_midnight`, `focus_mode_suppressed_not_queued`, `exam_mode_suppressed`, `quiet_2230_suppressed`, `quiet_0800_allowed`, `dismiss_forever_one_type_only`, `check_order_reasons`, `feature_off_always_off`.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/prompts/policy.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: prompt policy does not exist; the delivery order and quiet hours default it mirrors are in `packages/core/src/notification-center/index.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
