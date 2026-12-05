# 10.35 Pausing a deck until a date

**Status:** reachable - `packages/core/src/decks/pause.ts` exists and the import graph reaches it; `packages/core/tests/deck-pause.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the time-boxed break: pausing a whole deck until a stated date, what reviews do while it is paused, and how the deck comes back. Suspending a card is CRD-007; deck settings are `06-decks-hierarchy-and-settings.md` (DKC-001); forecasts that must exclude the paused cards are SCH-010; the day boundary is `27-timezones-and-the-day-boundary.md` (TZP-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `suspended` and `buryUntil`; `decks` holds settings but no pause field, so the pause rows here are `[ ]` new with a migration placeholder.
- CRD-007 owns suspending one card indefinitely; a pause is a deck-level, date-bounded state, and this file states the difference where the two meet.
- SCH-010 owns excluding suspended and buried cards from forecasts with the count shown; a paused deck's cards join that exclusion, and the count says why.

### CFD-001 A pause is a deck state with a stated end date, not a mass suspension

- **Parent / sub-features:** root of 10.35. Children CFD-002 (what reviews do while paused), CFD-003 (coming back).
- **What it does:** The owner can pause a deck until a chosen date; the deck leaves the due queue for that span, and the pause is visible wherever the deck is.
- **Rules and edge cases:**
  - 1. The pause is set on the deck with an end date picked from the owner's calendar (TZP-001), and the deck row shows the paused state and the date everywhere the deck appears.
  - 2. A pause is not a mass edit: individual cards keep their own `suspended` and `buryUntil` values untouched, so unpausing restores exactly what was there, and the pause screen says so.
  - 3. The end date is required; an open-ended break is the per-card or per-deck suspend (CRD-007), and the pause screen says which to use for that in one line.
  - 4. The date is interpreted in the owner's timezone at the day boundary (TZP-001), and changing the date later is allowed with the new date stated.
  - 5. A paused deck's counts remain visible in the browser (CBR-001) with the paused badge, because out of the queue must not mean out of sight.
  - 6. A test pauses a deck and asserts no card row changed and the badge shows with the date.
  - 7. A test opens the pause screen and asserts the open-ended pointer to suspend.
  - 8. A test changes the end date and asserts the new date takes effect.
- **Data:** `decks.paused_until` (`new` column), migration number placeholder.
- **API and events:** `POST /api/decks/:id/pause` (`new`). Events `deck.paused`, `deck.pause.changed`.
- **UI:** the pause action, the badge and the date picker.
- **Repo placement:** core `packages/core/src/decks/pause.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-001, CRD-007, TZP-001, CBR-001.
- **Acceptance:**
  - [ ] The end date is required and shown wherever the deck is.
  - [ ] No card row is touched.
  - [ ] The open-ended case is pointed to suspend.
  - [ ] The date follows the owner's day boundary and can change.
  - [ ] The deck stays visible with its badge.
- **Test plan:** a no-touch test; a badge test; a pointer test; a date-change test.
- **Sources:** `packages/db/src/schema.ts` read for `cards.suspended` and `buryUntil`.
- **Baseline:** `[ ]` no pause state exists.
- **Arabic and RTL:** The badge and picker are translated; dates use the owner's calendar.

### CFD-002 While paused, the deck's reviews wait instead of piling up or vanishing

- **Parent / sub-features:** CFD-001. Children CFD-002.1 (the queue), CFD-002.2 (the forecasts).
- **What it does:** During a pause the deck's cards are excluded from the due queue and from every forecast, with the excluded count shown, and the cards' own clocks are stated plainly.
- **Rules and edge cases:**
  - 1. The due queue (SES-001) excludes the paused deck's cards, and the session start shows the exclusion with the count and the end date, per SCH-010's shown-count rule.
  - 2. Cards keep aging: `due` dates pass while paused, and nothing is rewritten during the pause, because the scheduler's inputs stay honest when the truth is simply "these were not reviewed".
  - 3. Forecasts (SCH-008) exclude the paused deck and state the exclusion, so a workload graph does not promise a wall of reviews on the end date without saying it.
  - 4. New cards cannot be studied from a paused deck, and the deck's new-card count waits; adding new material to a paused deck is allowed and the added cards wait with the rest.
  - 5. A pause never extends a card's `buryUntil` or changes its state; the pause is a filter, not a write, and a test asserts the filter shape.
  - 6. A test pauses a deck with due cards and asserts the queue excludes them with the count and date shown.
  - 7. A test asserts due dates pass unrewritten during the pause.
  - 8. A test runs the forecast and asserts the exclusion and its statement.
- **Data:** no new rows.
- **API and events:** part of the queue and forecast paths. No new events.
- **UI:** the exclusion line at session start and in the forecast.
- **Repo placement:** core `packages/core/src/decks/pause.ts` (`new`), tests (`new`).
- **Dependencies:** CFD-001, SES-001, SCH-008, SCH-010.
- **Acceptance:**
  - [ ] The queue excludes the deck with count and date shown.
  - [ ] Due dates pass without being rewritten.
  - [ ] Forecasts exclude the deck and say so.
  - [ ] New material waits; nothing is written.
- **Test plan:** a queue test; a clock test; a forecast test; a filter-shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no paused filtering exists.
- **Arabic and RTL:** The exclusion lines are translated; counts use the locale's numerals.

### CFD-003 The deck comes back with a stated re-entry, never a silent avalanche

- **Parent / sub-features:** CFD-001. Children CFD-003.1 (the return), CFD-003.2 (early unpausing).
- **What it does:** When the end date arrives the deck returns to the queue, and the session start states how many reviews are waiting and spreads nothing silently; the owner can also end the pause early.
- **Rules and edge cases:**
  - 1. On the end date the deck rejoins the queue automatically, and the first session start after shows the deck's return with the count of waiting reviews, so the backlog is a known number, not a surprise.
  - 2. The waiting reviews come back under the deck's normal daily limits (SCH-006), so the backlog drains at the deck's own pace; the return screen states the expected drain time at the current limit.
  - 3. The owner can un-pause early from the deck, and the same return statement applies, with the remaining pause discarded.
  - 4. The pause and the return are recorded on the deck's settings history with their dates, so a later look at the stats can explain the gap.
  - 5. A return after a long pause suggests, never forces, catching up with a custom study session, and states that the scheduler has already accounted for the elapsed time.
  - 6. A test reaches the end date and asserts the return statement with the waiting count and drain time.
  - 7. A test un-pauses early and asserts the same statement and the discarded remainder.
  - 8. A test asserts the history entries for pause and return.
- **Data:** the pause column and the settings history (CFD-001).
- **API and events:** part of the pause route. Events `deck.unpaused`.
- **UI:** the return statement and the early-unpause action.
- **Repo placement:** core `packages/core/src/decks/pause.ts` (`new`), tests (`new`).
- **Dependencies:** CFD-001, CFD-002, SCH-006, SES-001.
- **Acceptance:**
  - [ ] The return is automatic with the waiting count stated.
  - [ ] The backlog drains under normal limits with the drain time shown.
  - [ ] Early unpausing works with the same statement.
  - [ ] Pause and return are on the settings history.
- **Test plan:** an automatic-return test; a drain-time test; an early test; a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` no return flow exists.
- **Arabic and RTL:** The statement is translated; durations use the locale's units.
