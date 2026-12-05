# 10.19 The exam-day screen

**Status:** reachable - `apps/web/app/exam-prep/page.tsx` exists and the import graph reaches it; `packages/core/tests/exam-day.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `6bc922d1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the screen a learner opens on the day of an exam: what it shows, what it refuses to let them start, and where a wrong time or a cancelled exam is fixed. The exam row is XPR-001; the prep sprint is XPR-002; the cram warning is XPR-004; the mock exam is XPR-005 and XPR-006; the retrospective is XPR-008. The countdown on the planner side is PLN-120.

Read in the tree before writing:

- `packages/db/src/schema.ts` line 490: `exam_dates(id, course_id, title, date text // ISO date, created_at)`. There is no time, no place and no timezone column, so a screen that shows a start time needs a field that does not exist yet.
- `packages/core/src/exam-prep/model.ts` has `PrepOptions`, `PREP_DEFAULTS` and `PREP_ASSUMPTIONS` and no exam-day concept.
- `apps/web/app/exam-prep/page.tsx` and `apps/web/app/exam-sim/page.tsx` are the two existing exam screens; there is no exam-day page.
- `../22-observability-testing-release/06-accessibility-and-localisation-testing.md` rule 1 already lists "the exam-day page" among the screens that must pass the accessibility and localisation pass, so the screen is expected and only its behaviour is unwritten.
- `packages/core/src/readiness/` gives the current readiness statement (`DEFAULT_TARGET_RECALL`, `buildReadinessReport`) that this screen shows without recomputing it differently.

### XPD-001 The exam-day screen states the time, the place and one short list

- **Parent / sub-features:** root of 10.19. Children XPD-002 (freeze), XPD-003 (fixing the row).
- **What it does:** On the day of an exam the screen shows when it starts in the learner's own clock, where it is, and one short list of cards worth a last look, and nothing else.
- **Rules and edge cases:**
  - 1. The screen appears only for an exam whose date is today by the local day key (XPR-001 rule 4), and it does not appear early or linger after midnight.
  - 2. The start time is shown only when the row has one. With a date and no time the screen says the time is not set rather than inventing a morning slot.
  - 3. When a start time and a timezone are both set, the countdown is computed from that pair and shown with the zone named, so a learner in another country reads the exam's clock, not their own.
  - 4. The place is shown when set and is a single free-text line; the screen never links out to a map, because a wrong map is worse than no map.
  - 5. The last-look list is the highest-value cards from the current readiness report, bounded by a stated count and by a stated minutes budget, and it is a review session (SES-001), not a new feature.
  - 6. The list excludes cards the learner suspended or buried (SCH-010) and excludes anything created in the last stated window, since a card seen once is not worth a last look.
  - 7. The screen states readiness in the words the readiness report uses, with its assumptions one tap away (XPR-003), and never prints a pass probability.
  - 8. The screen is readable at a glance: the time, the place and the list, in that order, and the list can be started with one action.
  - 9. A test freezes the clock to the exam day and asserts the screen appears, and to the day after and asserts it does not.
  - 10. A test asserts a row with no time says so and a row with a time and a zone counts down to the exam's clock.
  - 11. A test asserts the last-look list honours its count and minutes bounds and excludes suspended cards.
- **Data:** `exam_dates` (exists) plus `proposal` additions `startsAt`, `timeZone`, `location` from XPR-001 rule 1.
- **API and events:** `GET /api/exam-dates/:id/day` (`new`) returning the row, the readiness statement and the last-look list. Events `exam.day.viewed`, `exam.lastlook.started`.
- **UI:** a new `apps/web/app/exam-day/page.tsx`, and the exam list linking to it on the day only.
- **Repo placement:** core `packages/core/src/exam-prep/exam-day.ts` (`new`), the page (`new`), tests (`new`).
- **Dependencies:** XPR-001, XPR-003, SES-001, SCH-010, PLN-120.
- **Acceptance:**
  - [ ] The screen appears only on the exam's local day.
  - [ ] A row with no time says the time is not set.
  - [ ] A time with a zone counts down to the exam's clock and names the zone.
  - [ ] The last-look list is bounded and excludes suspended and buried cards.
  - [ ] Readiness is stated in the report's own words, with no pass probability.
- **Test plan:** a clock-frozen appearance test; a no-time test; a cross-zone countdown test; a list-bound test; an accessibility pass under the REL-703 list.
- **Sources:** our design; `../22-observability-testing-release/06-accessibility-and-localisation-testing.md` rule 1 names the screen.
- **Baseline:** `[ ]` no exam-day page and no time, zone or place on the row.
- **Arabic and RTL:** The countdown and the zone name are translated and use the locale's numerals; the place line keeps its own script and direction.

### XPD-002 New cards are frozen on the exam day, and the screen says why

- **Parent / sub-features:** XPD-001. Children XPD-002.1 (freeze), XPD-002.2 (override).
- **What it does:** On the exam day the session offers only reviews of existing cards: new-card intake is paused for that day, and the screen states the reason and how to lift it.
- **Rules and edge cases:**
  - 1. The freeze applies to new-card intake for the decks attached to the exam's course, or to all decks when the exam has no course, and the screen names which scope is frozen.
  - 2. The freeze lasts for the exam's local day only and lifts on its own at the day boundary; nothing has to be undone.
  - 3. Existing due reviews still run, because a card that is due today is the point of the last look.
  - 4. The screen states the freeze in one line with the reason, and offers a single override for the day.
  - 5. An override is recorded and shown on the next session summary, so a learner who studies new material anyway sees that they chose to.
  - 6. A freeze never changes a deck's own settings; it is a day rule layered on top, so lifting it restores exactly what the deck said (SCH-011).
  - 7. A learner with no exam that day sees nothing about a freeze.
  - 8. A test asserts new cards are withheld on the exam day and that due reviews are not.
  - 9. A test asserts the freeze lifts at the day boundary with no settings change.
  - 10. A test asserts an override is recorded and shown once.
- **Data:** no new table; the freeze is computed from the exam row and the day key.
- **API and events:** part of the session build (SES-001). Events `exam.freeze.applied`, `exam.freeze.overridden`.
- **UI:** a line on the exam-day screen and a badge on the session screen.
- **Repo placement:** core `packages/core/src/exam-prep/exam-day.ts` (`new`), the session builder (`[~]` exists).
- **Dependencies:** XPD-001, SES-001, SCH-011, DKC-004.
- **Acceptance:**
  - [ ] The frozen scope is named.
  - [ ] The freeze lifts at the day boundary by itself.
  - [ ] Due reviews still run.
  - [ ] An override is recorded and shown once.
  - [ ] No deck setting changes.
- **Test plan:** a withheld-new test; a due-reviews test; a boundary-lift test; an override-record test.
- **Sources:** our design.
- **Baseline:** `[ ]` no freeze exists; the session builder has no day rule.
- **Arabic and RTL:** The line is translated; the badge mirrors.

### XPD-003 A wrong time, a moved exam or a cancellation is fixed on the same screen

- **Parent / sub-features:** XPD-001. Children XPD-003.1 (edit), XPD-003.2 (cancel or move).
- **What it does:** If the time on the screen is wrong, or the exam moves or is cancelled, the learner fixes it from the screen itself and the prep plan, the countdown and the freeze follow without any other step.
- **Rules and edge cases:**
  - 1. The screen offers an edit for the time, the zone and the place, and saves them on the same row (XPR-001).
  - 2. Moving the date forward keeps the existing prep plan and re-plans from the new date, with the change shown as a diff in days rather than a silent rewrite (SCH-009).
  - 3. Moving the date to a past day is refused on this screen with a stated reason, because a cancelled exam is not a past exam; cancellation is its own action.
  - 4. Cancelling marks the exam cancelled, removes the freeze and stops the countdown, and leaves the prep plan and the readiness history intact.
  - 5. A cancelled exam appears in the past list marked cancelled, and an uncancel is possible for a stated window.
  - 6. A time change made after the screen was opened updates the countdown without a reload, and a stale screen cannot save an old time over a newer one without the change being shown first.
  - 7. Each of the three edits is recorded with who made it, which matters when an admin maintains exam dates for a class.
  - 8. A test moves a date and asserts the plan re-plans and the diff is shown.
  - 9. A test cancels and asserts the freeze lifts, the countdown stops and the plan survives.
  - 10. A test asserts a stale screen's save shows the newer value before overwriting it.
- **Data:** `exam_dates.status` (`scheduled`, `cancelled`) and `cancelled_at`, `cancelled_by` (`new` columns), migration number placeholder.
- **API and events:** `PATCH /api/exam-dates/:id` and `POST /api/exam-dates/:id/cancel` (`new`). Events `exam.date.changed`, `exam.cancelled`.
- **UI:** the edit sheet and the cancel action on the exam-day screen and the exam list.
- **Repo placement:** core `packages/core/src/exam-prep/exam-day.ts` (`new`), the exam-prep handler (`[~]` exists), tests (`new`).
- **Dependencies:** XPR-001, SCH-009, PLN-120, XPD-002.
- **Acceptance:**
  - [ ] Time, zone and place are editable on the screen.
  - [ ] A move re-plans and shows the day diff.
  - [ ] A past date is refused and cancellation is a separate action.
  - [ ] Cancelling lifts the freeze, stops the countdown and keeps the plan.
  - [ ] A stale save shows the newer value first.
- **Test plan:** a move test; a cancel test; a stale-save test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` the row has no status and the handler has no cancel path.
- **Arabic and RTL:** The edit sheet is translated and mirrors; a cancelled badge is translated, not an icon alone.
