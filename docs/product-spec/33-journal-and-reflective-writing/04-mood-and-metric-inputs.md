# 33.04 Mood and metric inputs

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix JRA. Grounded in `moodEmoji`, `moodLabel` and the private `moodIndex` in `packages/core/src/journal.ts`, the insights handler `apps/web/src/server/handlers/insights/route.ts` with `packages/core/src/insights.ts`, and the mood average code in the weekly, AI and coach paths. PLN-252 in `../19-study-planning/16-session-review-and-journal.md` describes a per-session mood and effort tap in a new table; this file covers only the daily journal mood that ships today.

### JRA-401 The five-point mood scale, its labels and the controls

- **Parent / sub-features:** area 33. Siblings JRA-402, JRA-403.
- **What it does:** Mood is an optional whole number from 1 to 5 on each day's entry. Core maps it to an emoji and a label: 1 distressed, 2 sad, 3 okay, 4 good, 5 great. The daily view shows five round buttons, one per emoji.
- **Rules and edge cases:**
  - 1. `moodIndex` rounds a fractional mood, clamps it to the range, and maps `NaN` to the neutral third value. The tests in `packages/core/tests/elo-xp-journal.test.ts` check 99 gives the top emoji, -3 the bottom one, 3.6 the fourth and `NaN` the third.
  - 2. The page does not call `moodEmoji`. It keeps its own `MOODS` array of the same five emoji, so a change to the core mapping would not reach the page.
  - 3. Each button has `aria-label="mood 1"` to `"mood 5"`, a number with no word. The label from `moodLabel` is never shown or announced, and the selected state is shown by a ring only.
  - 4. A selected mood cannot be cleared. Clicking the same button again keeps it, and the only way to end with no mood is to never pick one. After saving, a mood stays stored until a different number replaces it.
  - 5. The subtitle on the page says "Mood is data, not judgment." Nothing in the page shows the numeric value to the person apart from the emoji.
  - 6. The weekly grid shows a dot for a missing mood and never a zero, which keeps "not recorded" distinct from "distressed".
- **Data:** `journal_entries.mood`, nullable integer.
- **API and events:** `mood` in `POST /api/journal`; null allowed by the zod schema.
- **UI:** mood row in the daily view; ring on the selected button; touch target is `h-11 w-11`.
- **Repo placement:** `packages/core/src/journal.ts`, `apps/web/app/journal/page.tsx` (`MOODS`), `packages/core/tests/elo-xp-journal.test.ts`.
- **Dependencies:** JRA-101, PLN-252.
- **Acceptance:**
  - [ ] The page takes its emoji from `moodEmoji`, not a second array.
  - [ ] Each button announces its label word, for example "okay", and its selected state.
  - [ ] A second click on the selected mood clears it.
- **Test plan:** the existing core tests cover the mapping; add a UI test for clearing and an accessibility check on the button names.
- **Sources:** `packages/core/src/journal.ts` (verified), `apps/web/app/journal/page.tsx` (verified), `packages/core/tests/elo-xp-journal.test.ts` (verified).
- **Baseline:** `[~]` mapping and picker ship; labels are not exposed and mood cannot be cleared: `apps/web/app/journal/page.tsx`.
- **Arabic and RTL:** emoji carry no direction. The label words are English constants in core and need translated catalog entries; the five buttons should mirror their order in a right-to-left layout so the low value sits on the right, which the code does not do.

### JRA-402 Mood feeding the cross-metric insights

- **Parent / sub-features:** JRA-401, JRA-403.
- **What it does:** The insights handler joins the last 60 days of moods with sleep, exercise, focus and review outcomes and asks core for correlations. Mood against true retention is one of the pairs.
- **Rules and edge cases:**
  - 1. The handler reads `date` and `mood` from `journal_entries` where the date is on or after the window start and mood is not null, ordered by date.
  - 2. The window start comes from `dayKey(from)` with no offset, so it is a UTC date.
  - 3. `pearson` in `packages/core/src/insights.ts` returns no value when there are fewer than 3 date-aligned pairs or no variance on either side. The statement then says there are not enough days logged.
  - 4. With fewer than 10 pairs the caveat says to treat the result as a hint, and the wording always adds that correlation is not causation.
  - 5. A person who sets the same mood every day has no variance, so the pair reports no measurable relationship, which is correct but can read as a finding.
  - 6. Only the mood number is used. The text fields are never read by this handler.
  - 7. Mood is aligned by date with the retention series, so a late-night entry saved on the UTC date (MCP or CLI) sits on a different date from the same local evening's reviews whenever the review series uses local days; that boundary was not checked here.
- **Data:** none new; reads `journal_entries` and `physio_log`.
- **API and events:** `GET /api/insights`.
- **UI:** the insights panel; not part of the journal page.
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts`, `packages/core/src/insights.ts` (`mood-retention` definition, `MIN_N`).
- **Dependencies:** JRA-401, JRA-202.
- **Acceptance:**
  - [ ] Fewer than 3 mood days returns the not-enough-data sentence.
  - [ ] A constant mood returns the no-relationship sentence.
  - [ ] The window uses the same day boundary as the journal dates.
- **Test plan:** unit tests of `computeLearningInsights` with 2, 9 and 12 aligned days and a constant series; a handler test with a fake clock near midnight.
- **Sources:** `apps/web/src/server/handlers/insights/route.ts` (verified), `packages/core/src/insights.ts` (verified).
- **Baseline:** `[x]` mood correlation ships: `packages/core/src/insights.ts`. `[~]` window boundary is UTC: `apps/web/src/server/handlers/insights/route.ts`.
- **Arabic and RTL:** statements are English strings built in core; they need catalog entries and number formatting for the user's numerals.

### JRA-403 One mood average computed in three places

- **Parent / sub-features:** JRA-401, JRA-301.
- **What it does:** The mean mood is computed separately in the weekly aggregate, in the manual and AI reflection, and in the coach metrics. The three use the same rounding and different windows.
- **Rules and edge cases:**
  - 1. `aggregateWeek` averages the non-null moods of the Monday to Sunday window and rounds to one decimal.
  - 2. `manualReflection` in `apps/web/src/server/handlers/journal/ai/route.ts` averages the moods of entries from seven days before the request to the end of time, with no upper bound, so up to eight dates and any future-dated entry count.
  - 3. The coach branch in `apps/web/src/server/handlers/ai/transport/route.ts` repeats the same seven-day window and the same formula, and also counts small wins, gratitude and worry dumps.
  - 4. Because the windows differ, the page's weekly "Mood avg" and the stored reflection line "average mood" can disagree for the same Tuesday.
  - 5. The coach metrics hold counts and an average only. The text of the entries is not placed in those metrics.
  - 6. Each copy skips null moods and returns null when none exist, which keeps an empty week from showing 0.
- **Data:** none.
- **API and events:** `/api/journal/weekly`, `/api/journal/ai`, the AI transport route's `coach` feature.
- **UI:** weekly totals row; the reflection text.
- **Repo placement:** `packages/core/src/journal.ts`, `apps/web/src/server/handlers/journal/ai/route.ts`, `apps/web/src/server/handlers/ai/transport/route.ts`.
- **Dependencies:** JRA-301, JRA-603.
- **Acceptance:**
  - [ ] One shared helper computes the average and the three callers use it.
  - [ ] A stored reflection states the window it averaged.
  - [ ] A future-dated entry is excluded from a seven-day figure.
- **Test plan:** unit test of the helper with null, one and many moods; a handler test that a future entry is not averaged.
- **Sources:** `packages/core/src/journal.ts` (verified), `apps/web/src/server/handlers/journal/ai/route.ts` (verified), `apps/web/src/server/handlers/ai/transport/route.ts` (verified).
- **Baseline:** `[~]` each caller works alone; there is no shared helper: `apps/web/src/server/handlers/journal/ai/route.ts`.
- **Arabic and RTL:** the average is shown with one decimal; the decimal mark and numerals follow the user's format setting, which the page does not apply today.
