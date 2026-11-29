# 10.38 Snoozing a card until a date

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the per-card "not now": pushing one card out of the queue until a chosen date, with the schedule's honesty kept intact. Suspending indefinitely is CRD-007; burying within a session is SES-005; pausing a whole deck is `35-pausing-a-deck-until-a-date.md` (CFD-001); the day boundary is `27-timezones-and-the-day-boundary.md` (TZP-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `suspended` and `buryUntil`; `buryUntil` is the session mechanism, and there is no per-card date-bounded snooze state distinct from it, so that row here is `[ ]` new with a migration placeholder.
- CRD-007 owns suspension, the open-ended state; a snooze has a stated end, and this file states where the two differ and why both exist.
- SCH-010 owns excluding not-due cards from forecasts with the count shown; a snoozed card joins that exclusion, and the forecast says why.

### SZN-001 A snooze pushes one card to a stated date, and the card's history keeps the truth

- **Parent / sub-features:** root of 10.38. Children SZN-002 (while snoozed), SZN-003 (waking up).
- **What it does:** From the review screen or the browser, the owner can snooze a card until a picked date; the card leaves the queue until then, and its `revlog` history stays exactly as it was.
- **Rules and edge cases:**
  - 1. The snooze sets a wake date picked from the owner's calendar (TZP-001), stored on the card, and the card shows its snoozed state with the date wherever it appears.
  - 2. The snooze writes nothing to `revlog` and changes no scheduling field besides the wake date: the last grade, the interval and the retrievability stay as recorded, because a snooze is "I will deal with this later", not "I knew this".
  - 3. The action is available in review, where it never counts as a grade, and in the browser (CBR-001) as a bulk action with the stated count and one date for the whole selection.
  - 4. Snoozing an already-suspended card (CRD-007) is refused with the reason named, because the open-ended state already covers it; the screen links the suspension instead.
  - 5. A snooze can be changed or cancelled before the date from the card, and cancelling returns the card to the queue under the normal rules with no catch-up grade.
  - 6. A test snoozes a card and asserts the `revlog` and the scheduling fields besides the wake date are byte-identical.
  - 7. A test snoozes from review and asserts no grade and no `revlog` row.
  - 8. A test bulk-snoozes a selection and asserts one date applies to all with the count stated.
  - 9. A test snoozes a suspended card and asserts the refusal and the link.
- **Data:** `cards.snoozed_until` (`new` column), migration number placeholder.
- **API and events:** `POST /api/cards/:id/snooze`, `DELETE /api/cards/:id/snooze` (`new`). Events `card.snoozed`, `card.unsnoozed`.
- **UI:** the snooze action with its date picker.
- **Repo placement:** core `packages/core/src/cards/snooze.ts` (`new`), tests (`new`).
- **Dependencies:** CRD-001, CRD-007, SES-001, CBR-001, TZP-001.
- **Acceptance:**
  - [ ] A stated wake date, visible wherever the card appears.
  - [ ] No `revlog` write and no scheduling change besides the date.
  - [ ] In review it is never a grade; bulk snooze shares one date.
  - [ ] Suspended cards are refused with the link.
  - [ ] Change and cancel work before the date.
- **Test plan:** a no-touch test; a no-grade test; a bulk test; a refusal test.
- **Sources:** `packages/db/src/schema.ts` read for `cards` fields.
- **Baseline:** `[ ]` no snooze state exists.
- **Arabic and RTL:** The action and picker are translated; dates use the owner's calendar.

### SZN-002 While snoozed, the card is out of the queue and in the forecast, both stated

- **Parent / sub-features:** SZN-001. Children SZN-002.1 (the queue), SZN-002.2 (the forecast).
- **What it does:** A snoozed card is excluded from the due queue like any not-due card, and the forecast shows it returning on its date, so the snooze's cost is visible before it lands.
- **Rules and edge cases:**
  - 1. The due queue (SES-001) excludes the card until its date, exactly as it excludes any future-dated card; no special path, no special badge in the session.
  - 2. The forecast (SCH-008) shows the card's return on the wake date as part of that day's projected load, per SCH-010's rule that exclusions and their counts are shown; a bulk snooze's pile-up on one date is visible before it happens.
  - 3. The card's own clock keeps running: `due` passes while snoozed, and nothing rewrites it, so the scheduler's inputs stay true when the card returns (CFD-002 states the same rule for a paused deck).
  - 4. Readiness and mastery inputs (RDY-001, CRS-001) treat the card by its recorded state; a snooze never inflates or deflates a readiness number by itself.
  - 5. The card stays findable in the browser with its snoozed badge and date, filterable as a stated state, so "where did that card go" has a one-search answer.
  - 6. A test snoozes a card and asserts the queue exclusion and the forecast's wake-date load.
  - 7. A test asserts `due` passes unrewritten while snoozed.
  - 8. A test asserts the readiness inputs are unchanged.
  - 9. A test filters the browser by the snoozed state.
- **Data:** no new rows.
- **API and events:** part of the queue and forecast paths. No new events.
- **UI:** the badge, the filter and the forecast load.
- **Repo placement:** core `packages/core/src/cards/snooze.ts` (`new`), tests (`new`).
- **Dependencies:** SZN-001, SES-001, SCH-008, SCH-010, RDY-001, CRS-001, CFD-002.
- **Acceptance:**
  - [ ] The queue exclusion uses the ordinary path.
  - [ ] The forecast shows the wake-date load.
  - [ ] The clock runs; nothing is rewritten.
  - [ ] Readiness is untouched.
  - [ ] The card is findable with its badge and date.
- **Test plan:** a queue test; a forecast test; a clock test; a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` no snooze filtering exists.
- **Arabic and RTL:** The badge and filter are translated.

### SZN-003 On the wake date the card returns as an ordinary due card, with the gap stated

- **Parent / sub-features:** SZN-001. Children SZN-003.1 (the return), SZN-003.2 (the honesty line).
- **What it does:** When the wake date arrives the card rejoins the queue as an ordinary due card; its explanation (DBG-001) shows the snooze as part of the timeline, so the gap in the history reads as what it was.
- **Rules and edge cases:**
  - 1. The return is automatic at the day boundary (TZP-001) with no job per card: the card is simply due again, and a test asserts the filter shape rather than a cron.
  - 2. The next grade after a snooze is an ordinary grade on the real elapsed time, because the scheduler reads what actually happened; the snooze adds no penalty and no bonus.
  - 3. The card's explanation (DBG-001) includes the snooze in the timeline with its dates, so a surprising interval after a long snooze explains itself.
  - 4. A card whose deck is paused (CFD-001) or deleted while it is snoozed follows the deck's own rules, and the snooze date never outranks them.
  - 5. The review-history export (RVX-001) carries the snooze periods with the card, so the exported timeline matches the in-app one.
  - 6. A test crosses the wake date and asserts the card is due with no job having run.
  - 7. A test grades after a snooze and asserts the ordinary elapsed-time computation.
  - 8. A test opens the explanation and asserts the snooze is on the timeline.
  - 9. A test exports and asserts the snooze periods are present.
- **Data:** the snooze column (SZN-001).
- **API and events:** part of the queue path. Events `card.snooze.woke` if emitted, else none.
- **UI:** the timeline entry in the explanation.
- **Repo placement:** core `packages/core/src/cards/snooze.ts` (`new`), tests (`new`).
- **Dependencies:** SZN-001, SZN-002, DBG-001, CFD-001, RVX-001, TZP-001.
- **Acceptance:**
  - [ ] The return is a filter change, not a job.
  - [ ] The next grade uses real elapsed time, no penalty or bonus.
  - [ ] The explanation shows the snooze.
  - [ ] Deck rules outrank the snooze.
  - [ ] The export carries the periods.
- **Test plan:** a boundary test; a grade test; a timeline test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no return flow exists.
- **Arabic and RTL:** The timeline entry is translated.
