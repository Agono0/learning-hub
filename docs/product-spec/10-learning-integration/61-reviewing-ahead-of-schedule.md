# 10.61 Reviewing ahead of schedule

**Status:** reachable - `packages/core/src/review/ahead.ts` exists and the import graph reaches it; `packages/core/tests/review-ahead.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d24e5a05` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns answering tomorrow's due cards today: early review of cards whose dates have not arrived. The review session is `04-review-session-and-card-state.md` (SES-001's family); why a card is due is `36-why-this-card-is-due.md`; the forecast is `12-readiness-forecast-and-stats.md` (STC-002's family); pausing is 35's file, the opposite gesture.

Read in the tree before writing:

- `packages/core/src/db.ts` `cards.due` is the date the scheduler set; this file's sessions read cards whose `due` lies ahead, and grading them early is a real grade with a stated interval effect.
- SES-003's `previewGrades` computes the same numbers the real grade writes; the early-review screen uses it to show what an early grade does, because an early rep shortens the evidence the interval was built on.
- STC-002's forecast assumes cards are reviewed on their dates; this file states how early reviews change tomorrow's queue, so the forecast never promises a day this file already spent.

### SAH-001 The learner can open a session over cards due in the coming days, graded for real

- **Parent / sub-features:** root of 10.61. Children SAH-002 (what an early grade does), SAH-003 (the honesty rules).
- **What it does:** When the day's queue is done, the learner can pull cards due in the next stated number of days into a session; these are real reviews that write the real log, with the early-review effect stated before the first grade.
- **Rules and edge cases:**
  - 1. The ahead session is offered only when today's due queue is empty, because early review that competes with due cards is a way to avoid the cards that matter (the scheduler's order, SES-001's family, is not a suggestion).
  - 2. The window is a stated number of days, shown before the session starts, and bounded, because pulling next month's cards is not studying ahead, it is breaking the schedule with extra steps.
  - 3. Cards in learning steps (intraday, `learningStep`) never join the ahead session, because a step card is mid-conversation with today and pulling it forward breaks the step's meaning (SCH-001's family owns steps).
  - 4. The session screen states, once and plainly, what early review does: the card is graded now, its next interval counts from today, and the evidence is one day shorter per day pulled, because the learner trading tomorrow's ease for today's should read the price tag.
  - 5. The ahead session is a counting session: every grade writes the log like any review, per SES-001's family, because a pretend early grade would teach the scheduler a lie about the card's state.
  - 6. A test finishes the due queue and asserts the ahead offer appears, with the window stated.
  - 7. A test asserts learning-step cards are excluded.
  - 8. A test grades an ahead card and asserts an ordinary log row.
- **Data:** no new tables; the ahead session reads `cards.due` with the window.
- **API and events:** the session-start path with an `ahead` source label (`new` label value on `review.session.started`).
- **UI:** the ahead-session offer on the empty-queue screen with its window and price note.
- **Repo placement:** core `packages/core/src/review/ahead.ts` (`new`), tests (`new`).
- **Dependencies:** SES-001, SES-003, SCH-001, STC-002.
- **Acceptance:**
  - [ ] Offered only on an empty due queue.
  - [ ] A stated, bounded window.
  - [ ] Learning-step cards are excluded.
  - [ ] Grades are real and logged.
- **Test plan:** an offer test; an exclusion test; a log test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ahead session exists; the due queue is the only queue.
- **Arabic and RTL:** The offer and the note are translated.

### SAH-002 An early grade counts the interval from today, and the preview says so before the button is pressed

- **Parent / sub-features:** SAH-001. Children SAH-002.1 (the interval rule), SAH-002.2 (the preview).
- **What it does:** An early grade is computed by the same scheduler, with the interval counted from the actual review moment; the rating buttons show their would-be intervals via `previewGrades`, exactly as SES-003 requires, so the shorter intervals are visible before the choice.
- **Rules and edge cases:**
  - 1. The scheduler is never special-cased for ahead reviews: the same function, the same inputs, the review moment simply earlier than the card's date, because a second scheduling path is a second source of truth (SCH-001's family owns the one).
  - 2. The shown intervals come from `previewGrades` per SES-003's rule that a shown interval is a real interval, so the learner sees the honest, shorter numbers before grading, not after.
  - 3. A card pulled ahead and failed re-enters learning steps today, not on its original date, because the grade is real and the lapse rules (SES-001's family) do not know the card was borrowed from tomorrow.
  - 4. A card pulled ahead and passed takes its new date from today; its original date is gone, because the schedule holds one date per card and the new grade is the truth now.
  - 5. A test grades ahead and asserts the interval counts from today and matches the preview.
  - 6. A test fails an ahead card and asserts learning steps start today.
  - 7. A test passes an ahead card and asserts the original date is replaced.
- **Data:** none; the ordinary scheduler writes the ordinary fields.
- **API and events:** the ordinary review-log write path. No new events.
- **UI:** the rating buttons with their previews, unchanged in shape.
- **Repo placement:** core `packages/core/src/review/ahead.ts` (`new`), tests (`new`).
- **Dependencies:** SAH-001, SES-001, SES-003.
- **Acceptance:**
  - [ ] One scheduler, no special case.
  - [ ] Previews are real and visible first.
  - [ ] Lapses enter steps today.
  - [ ] New dates replace, never stack.
- **Test plan:** an interval test; a lapse test; a replacement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no early-grade behavior exists.
- **Arabic and RTL:** No new strings beyond SAH-001.

### SAH-003 Tomorrow's queue and the forecast reflect what was spent, and the summary names it

- **Parent / sub-features:** SAH-001. Children SAH-003.1 (the tomorrow effect), SAH-003.2 (the summary line).
- **What it does:** Cards reviewed ahead leave the days they were due on; the forecast (STC-002's family) shows the reduced future load, and the session summary states how many cards were pulled from which days.
- **Rules and edge cases:**
  - 1. A card graded ahead never appears again on its original date, because its date moved; the forecast reads the same `due` field everything else reads, so the future days shrink exactly by the spent cards.
  - 2. The session summary (SUM-001's family) adds an ahead line: how many cards were pulled from tomorrow and beyond, with the days named, because a learner who borrowed from Wednesday should see Wednesday in the receipt.
  - 3. The ahead line never congratulates: it states the count and the days, per SUM-001's discipline that the summary is a record, not a coach, because the trade's worth is the learner's call.
  - 4. Pulling ahead never counts double toward daily targets (19's file): a card graded today counts today, whether it was due today or pulled, because the log row's date is the only date a target can read.
  - 5. A test pulls from two future days and asserts the forecast and the summary name both days.
  - 6. A test asserts the daily target counts the card once, today.
- **Data:** none.
- **API and events:** none.
- **UI:** the summary's ahead line and the forecast's ordinary rendering.
- **Repo placement:** `apps/flutter` summary and forecast screens (`existing`), tests (`new`).
- **Dependencies:** SAH-001, STC-002, SUM-001.
- **Acceptance:**
  - [ ] Original dates are vacated by the move.
  - [ ] The summary names the borrowed days.
  - [ ] No congratulation, no coaching.
  - [ ] Targets count the card once, today.
- **Test plan:** a forecast test; a target test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ahead accounting exists.
- **Arabic and RTL:** The summary line is translated.
