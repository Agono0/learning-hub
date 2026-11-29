# 10.78 Reviewing ahead

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns studying cards before their due date: what it does to the schedule and when it is refused. The session builder is 04's `buildSession` family; FSRS answers are 05's family; the forecast is DKC-006's family.

Read in the tree before writing:

- `buildSession` selects due cards; `revlog` is append-only with `rating`; nothing studies a not-yet-due card in the main queue. Reviewing ahead is a deliberate extra mode, and the scheduler's honesty about what an early answer means is the whole design.

### RVA-001 The owner can study a deck's upcoming cards early, in a stated mode that is never confused with the real queue

- **Parent / sub-features:** root of 10.78. Children RVA-002 (what early answers do to the schedule), RVA-003 (limits and display).
- **What it does:** From the deck page the owner starts an "ahead" session over cards due in the next stated number of days; the mode is labeled everywhere as reviewing ahead.
- **Rules and edge cases:**
  - 1. The ahead session is a separate mode with its own banner, never mixed into the due queue, because mixing early reviews into the real session destroys the meaning of "due today" and the owner loses the number they actually manage by.
  - 2. The scope is days-ahead, stated and capped small (single digits), because "review everything early" is cramming wearing a productivity costume, and the cram family already owns that (the cram entry family in this folder).
  - 3. Cards in learning steps are excluded from ahead mode, per the step family's discipline, because pulling a card out of its learning steps mid-step breaks the step logic that relearning depends on.
  - 4. An ahead session over zero upcoming cards says so plainly instead of starting empty, because an empty session with no explanation reads as a broken deck.
  - 5. A test opens ahead mode for a deck with due-tomorrow and learning-step cards and asserts the selection and the exclusions.
- **Data:** no new storage; the session carries an `ahead` marker on its rows (`new` column, migration placeholder 063).
- **API and events:** `session_start` with the ahead flag. Event `session.started` carries the mode.
- **UI:** the ahead action on the deck page, the banner during the session.
- **Repo placement:** core `packages/core/src/scheduler.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-006, SES-002.
- **Acceptance:**
  - [ ] Separate labeled mode.
  - [ ] Days-ahead scope, capped.
  - [ ] Learning steps excluded.
- **Test plan:** a selection test; an empty test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ahead mode exists in `buildSession`.
- **Arabic and RTL:** The banner and action are translated.

### RVA-002 An early answer is a real review that moves the schedule less confidently, and the rule is stated where the owner can find it

- **Parent / sub-features:** RVA-001. Children RVA-002.1 (the scheduling effect), RVA-002.2 (the honesty rule).
- **What it does:** A rating in ahead mode writes a normal `revlog` row marked early and reschedules under the same FSRS rules, with the interval anchored from the original due date, not the early date.
- **Rules and edge cases:**
  - 1. The review is real: it writes `revlog` with an `early` marker and updates the card state, because a pretend review that logs nothing would corrupt the history with silence instead.
  - 2. The new interval anchors from the due date the card already had, not from the early review date, because anchoring from early lets a keen owner farm interval growth by reviewing everything daily, and the scheduler must not pay interest on enthusiasm.
  - 3. A "fail" early re-dates like an ordinary fail under 05's rules, because forgetting early is still forgetting and the card needs relearning, not a shrug.
  - 4. The session's summary line states the rule in one sentence ("early reviews count, and intervals grow from the original due date"), because a hidden rule about the schedule is a rule the owner will discover as a surprise.
  - 5. A test reviews a card three days early with a pass and asserts the due date grows from the original anchor, not from today.
- **Data:** `revlog.early` marker (`new` column, migration placeholder 063).
- **API and events:** the answer path with the early flag.
- **UI:** the summary line in the ahead session.
- **Repo placement:** core `packages/core/src/fsrs.ts` (`new`), tests (`new`).
- **Dependencies:** RVA-001, SCH-002.
- **Acceptance:**
  - [ ] Real logged review, marked early.
  - [ ] Interval anchored to the original due date.
  - [ ] The rule is stated in the session.
- **Test plan:** an anchor test.
- **Sources:** our design.
- **Baseline:** `[ ]` no early-review handling exists in the answer path.
- **Arabic and RTL:** The summary line is translated.

### RVA-003 Ahead mode is capped per day and shows its cost in the forecast, because tomorrow's queue already knows

- **Parent / sub-features:** RVA-001. Children RVA-003.1 (the daily cap), RVA-003.2 (the forecast display).
- **What it does:** A stated daily cap on ahead reviews per deck; the forecast shows the moved cards as removed from their original days.
- **Rules and edge cases:**
  - 1. The cap is small and per deck per day, because ahead mode without a cap eats the future in one sitting and returns a week of empty queues with no explanation.
  - 2. The forecast (DKC-006's family) reflects the moved due dates immediately, because the owner reviewing ahead to lighten Friday deserves to see Friday lighten.
  - 3. Reaching the cap ends the ahead session with the count done and the plain reason, never mid-card, because cutting off inside a card is an interruption; cutting off at a boundary is a rule.
  - 4. The ahead banner shows remaining allowance, because an invisible cap is an arbitrary wall.
  - 5. A test reviews to the cap and asserts the boundary stop and the forecast's moved cards.
- **Data:** the allowance derives from `revlog.early` counts per deck per day; no new storage.
- **API and events:** the session read path.
- **UI:** the banner allowance and the cap-reached line.
- **Repo placement:** core `packages/core/src/scheduler.ts` (`new`), tests (`new`).
- **Dependencies:** RVA-001, RVA-002, DKC-006.
- **Acceptance:**
  - [ ] Capped per deck per day.
  - [ ] Forecast reflects moves.
  - [ ] Stops at a boundary, with the count.
- **Test plan:** a cap test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ahead cap or forecast display exists.
- **Arabic and RTL:** The banner is translated.
