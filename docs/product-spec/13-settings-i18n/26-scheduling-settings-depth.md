# 13.26 Review scheduling settings depth (detailed entries)

**Status:** reachable - `packages/core/src/fsrs-optimizer.ts` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SET-039, SET-040, SET-041, SET-042, SET-043, SET-044, SET-045. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SET-039 Desired retention setting

- **Parent / sub-features:** SET-030 (daily caps).
- **What it does:** the user sets target recall (default 0.9, matching the verified default factor) per deck or globally.
- **Rules and edge cases:**
  1. The control accepts 0.80 to 0.97 (`proposal` bounds); the screen shows the workload tradeoff in plain words.
  2. Changes reschedule future intervals only; existing due dates keep their values until the next review.
  3. The setting names the verified default (0.9) as the recommended value.
  4. Per-deck overrides show their global value for comparison.
- **Data:** Retention value global and per deck.
- **API and events:** Scheduler settings route.
- **UI:** Retention control with tradeoff text.
- **Repo placement:** `fsrs.ts` (existing); settings.
- **Dependencies:** SET-007, SET-030.
- **Acceptance:**
  - [ ] A retention change shifts computed intervals in the forecast (unit test via `forecastNext30Days`).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified defaults).
- **Baseline:** [x] scheduler exists; [ ] retention surface.
- **Arabic and RTL:** Percent display per FMT-001.

### SET-040 New cards per day limit

- **Parent / sub-features:** SET-030.
- **What it does:** the user caps new cards introduced per day, per deck and globally; zero pauses new cards without touching reviews.
- **Rules and edge cases:**
  1. The global cap and per-deck caps both apply; the lower wins and the UI says which.
  2. Zero shows a paused state on the deck with a resume action.
  3. The cap resets at midnight in the user's zone (CAL-024).
  4. Exam prep plans (ARE-134) respect the cap unless the learner overrides per plan.
- **Data:** Cap values global and per deck.
- **API and events:** Scheduler settings route.
- **UI:** Cap controls; paused state.
- **Repo placement:** Scheduler; settings.
- **Dependencies:** ARE-134, CAL-024, SET-030.
- **Acceptance:**
  - [ ] The lower cap wins and names itself (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (scheduler verified).
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Strings are catalog entries.

### SET-041 Leech handling

- **Parent / sub-features:** SET-040.
- **What it does:** cards that lapse repeatedly are flagged leeches at a user-set threshold, with the action choice: tag only (default), suspend, or ask each time.
- **Rules and edge cases:**
  1. Threshold accepts 4 to 16 lapses (`proposal` bounds, default 8).
  2. Suspend mode shows a monthly digest of suspended leeches with one-tap restore (ARE-144 decomposition links here).
  3. Ask-each-time interrupts the review end screen with the choice per card.
  4. Leech state shows on the card screen with its lapse count.
- **Data:** Leech flags on card rows; digest state.
- **API and events:** Scheduler settings route; card routes.
- **UI:** Leech settings; card markers.
- **Repo placement:** Scheduler; `weakness.ts` decompose (existing).
- **Dependencies:** ARE-144, SET-040.
- **Acceptance:**
  - [ ] A card crossing the threshold flags (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (weakness module verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digest strings use plural forms.

### SET-042 Sibling burying

- **Parent / sub-features:** SET-040.
- **What it does:** related cards (cloze siblings, reverse pairs) can bury until the next day so one does not answer the other, on by default.
- **Rules and edge cases:**
  1. On (default): siblings bury within a session; the session summary lists buried counts.
  2. Off shows siblings freely with a note about interference.
  3. Buried cards still count as due for statistics; they are deferred, not skipped.
  4. Exam simulations never bury (ARE-010 assembly owns its own ordering).
- **Data:** Setting value.
- **API and events:** Scheduler settings route.
- **UI:** Bury toggle; session summary line.
- **Repo placement:** Scheduler; review flow.
- **Dependencies:** ARE-010, SET-040.
- **Acceptance:**
  - [ ] A cloze pair never appears twice in one session with burying on (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (scheduler verified).
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Strings are catalog entries.

### SET-043 Interval display format

- **Parent / sub-features:** SET-039.
- **What it does:** grading buttons show their resulting interval in the user's chosen format: compact (2d, 3mo) or exact date.
- **Rules and edge cases:**
  1. Compact uses the verified `formatInterval` output; exact shows the due date per FMT-004.
  2. The choice is per device.
  3. Screen reader announcements follow ACC-028's detail setting for intervals.
  4. During exams no intervals show (ARE-121).
- **Data:** Display preference.
- **API and events:** None (rendering).
- **UI:** Format picker.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ACC-028, ARE-121, FMT-004.
- **Acceptance:**
  - [ ] Both formats render from the same due value (unit test, `formatInterval` verified).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified formatter).
- **Baseline:** [x] formatter exists; [ ] format choice.
- **Arabic and RTL:** Compact units translate with plural forms (I18N-005).

### SET-044 Reschedule on sync conflicts

- **Parent / sub-features:** SYN-003.
- **What it does:** when two devices reviewed the same card apart, the sync resolves scheduling state by the rule the user picks: latest review wins (default) or merge conservatively.
- **Rules and edge cases:**
  1. Merge-conservative keeps the lower stability state and both revlog entries; latest-wins keeps one state and both revlog entries.
  2. Either way, both reviews stay in history; nothing is lost.
  3. The choice is account-wide and shows in the privacy dashboard (PER-006).
  4. Conflicts surface in the SYN-003 log when ask-me is set there.
- **Data:** Setting value; revlog rows (existing).
- **API and events:** Sync conflict handling (existing).
- **UI:** Policy picker.
- **Repo placement:** Sync layer; settings.
- **Dependencies:** PER-006, SYN-003.
- **Acceptance:**
  - [ ] Both policies keep both revlog entries (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Policy strings are catalog entries.

### SET-045 FSRS optimizer usage

- **Parent / sub-features:** SET-039.
- **What it does:** the user can run the optimizer (verified module exists) to fit parameters from their history, review the fit, and apply or discard it.
- **Rules and edge cases:**
  1. The optimizer needs a minimum history; below it, the screen says how much more is needed instead of fitting.
  2. Applying a fit shows before and after parameters with the forecast change (verified `forecastNext30Days`).
  3. Fits never apply automatically; discard leaves everything unchanged.
  4. The decay default (verified 0.1542) shows as the starting point.
- **Data:** Fit results; applied parameter set.
- **API and events:** Optimizer route (existing module).
- **UI:** Fit review screen.
- **Repo placement:** `fsrs-optimizer.ts` (existing); settings.
- **Dependencies:** SET-039.
- **Acceptance:**
  - [ ] Applying a fit changes subsequent forecasts (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module and constant).
- **Baseline:** [x] optimizer exists; [ ] review surface.
- **Arabic and RTL:** Parameter names stay technical with translated descriptions.
