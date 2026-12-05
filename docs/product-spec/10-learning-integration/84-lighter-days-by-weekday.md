# 10.84 Lighter days by weekday

**Status:** reachable - `packages/core/src/fsrs.ts` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a weekly rhythm: stated weekdays run lighter or rest entirely, every week. The daily caps are DKC-004's family; vacation mode is 48's family; the forecast is DKC-006's family.

Read in the tree before writing:

- DKC-004 caps per day, 48 pauses for a stretch. A recurring lighter weekday is a standing pattern, and it lives as a modifier on the caps, not as a second scheduler.

### LWD-001 The owner marks weekdays as normal, lighter or rest per deck, and the caps follow the day's mark

- **Parent / sub-features:** root of 10.84, beside DKC-004. Children LWD-002 (what rest and lighter mean), LWD-003 (the forecast and the honesty rules).
- **What it does:** A per-deck weekly pattern: each weekday is normal, lighter (a stated fraction of the caps) or rest (no new cards, reduced reviews target).
- **Rules and edge cases:**
  - 1. The pattern modifies the existing caps, per the one-scheduler discipline, because a second pacing system arguing with the caps is two sources of "how much today" and zero.
  - 2. The lighter fraction is one stated choice (half), not a slider, because seven weekdays times a percentage slider is forty settings nobody maintains.
  - 3. The pattern is per deck with a workspace default, per the caps family's override discipline, because the language deck can rest Fridays while the exam deck cannot, and the owner should set that once each.
  - 4. The day boundary follows the timezone family's rules (27's file), because "Friday" is a local concept and the deck does not know what a weekend is.
  - 5. A test sets a pattern and asserts the caps per weekday across a week.
- **Data:** `deck_settings.weekly_pattern` (`new` column, JSON of seven marks; migration placeholder 074).
- **API and events:** the settings write path. Event `deck.weekly_pattern_changed`.
- **UI:** the weekday row in deck settings.
- **Repo placement:** core `packages/core/src/scheduler.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-004, SCH-003.
- **Acceptance:**
  - [ ] Caps modifier, one fraction.
  - [ ] Per deck with a default.
  - [ ] Local weekdays.
- **Test plan:** a week test.
- **Sources:** our design.
- **Baseline:** `[ ]` no weekly pattern exists; caps are flat.
- **Arabic and RTL:** The weekday row mirrors with the locale's first day of week.

### LWD-002 A rest day never hides cards: reviews still answer, the target just shrinks, and overdue cards do not pile up as guilt

- **Parent / sub-features:** LWD-001. Children LWD-002.1 (the rest-day behavior), LWD-002.2 (the overdue treatment).
- **What it does:** On a rest day the session still offers due reviews to an owner who opens one; the day's target reads as met early and the counts show the mark.
- **Rules and edge cases:**
  - 1. Rest days never block studying: an owner who opens a session gets their due cards, because a rest day is permission, not a lock, and a tool that refuses to let you study is a tool with opinions about your Sunday.
  - 2. The day's goal counts as met without the red arithmetic, per the no-guilt discipline (TGO-002's family), because a rest day that ends with a red zero is not rest.
  - 3. Cards due on a rest day do not jump to the next day: they stay due and wait, per the no-re-dating rule, because re-dating due cards to protect a streak number corrupts the schedule to flatter the display.
  - 4. Streaks treat a rest day as kept, per the streak family's own rule, stated here for the pairing, because a streak that dies on the owner's chosen rest day is a streak punishing a plan.
  - 5. A test runs a rest day and asserts the open session, the met state, the untouched due dates and the kept streak.
- **Data:** no new storage.
- **API and events:** the session and stats read paths.
- **UI:** the rest-day mark on study home.
- **Repo placement:** core `packages/core/src/scheduler.ts` (`new`), tests (`new`).
- **Dependencies:** LWD-001, TGO-002, DKC-004.
- **Acceptance:**
  - [ ] Studying never blocked.
  - [ ] No guilt states.
  - [ ] Due dates untouched, streak kept.
- **Test plan:** a rest-day test.
- **Sources:** our design.
- **Baseline:** `[ ]` no rest-day behavior exists.
- **Arabic and RTL:** The mark is translated.

### LWD-003 The forecast shows the pattern's effect plainly, and changing the pattern states what moves before it saves

- **Parent / sub-features:** LWD-001. Children LWD-003.1 (the forecast), LWD-003.2 (the change preview).
- **What it does:** The forecast (DKC-006's family) reflects the pattern's lighter and rest days; the settings screen previews the change's effect on the coming two weeks before saving.
- **Rules and edge cases:**
  - 1. The forecast computes with the pattern, never a flat average, per the forecasting honesty rule, because a forecast that ignores Friday's rest is a forecast that lies every week.
  - 2. The change preview states the coming two weeks' daily targets under the new pattern, because "lighter Fridays" is a feeling until the owner sees Friday's number drop and Monday's stay.
  - 3. The preview never re-dates real cards: it shows targets, not moved cards, per LWD-002 rule 3, because the pattern changes pacing, not history.
  - 4. A test changes the pattern and asserts the preview numbers and the forecast's agreement after saving.
- **Data:** no new storage.
- **API and events:** the forecast read path.
- **UI:** the preview in the settings.
- **Repo placement:** core `packages/core/src/fsrs.ts` (`new`), tests (`new`).
- **Dependencies:** LWD-001, DKC-006.
- **Acceptance:**
  - [ ] Forecast uses the pattern.
  - [ ] Two-week preview before saving.
  - [ ] Targets shown, cards unmoved.
- **Test plan:** a preview-forecast test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pattern-aware forecast exists.
- **Arabic and RTL:** The preview mirrors with localized weekday names.
