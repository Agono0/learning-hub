# 10.51 Setting a card's due date by hand

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the deliberate override: the learner tells one card when to come back. The scheduler is `02-scheduling-comparison.md` (SCH-001 to SCH-013); snoozing is `38-snoozing-a-card-until-a-date.md`; the day boundary is TZP-001; "why is this card due" is DBG-001's family. The difference from snoozing is stated in RSC-002 and never blurred: a snooze borrows days, a hand-set date replaces the schedule's answer.

Read in the tree before writing:

- `cards.due` is an ISO string the scheduler writes; a hand-set date writes the same field and marks the write, so DBG-001's explanation can say a human did it.
- SCH-013's decision-version stamp and SCH-009's no-silent-reschedule rule bind: a manual change is a loud, recorded reschedule, never a silent one.
- `revlog` is the record; a hand-set appends a marker row, not a review.

### RSC-001 Any card's due date can be set by hand, with the consequence on the confirm

- **Parent / sub-features:** root of 10.51. Children RSC-002 (versus snooze), RSC-003 (the record and the scheduler's next turn).
- **What it does:** From the card menu, the owner picks a date; the card comes due that day, and the confirm states that the scheduler's own answer is being replaced.
- **Rules and edge cases:**
  - 1. The picker offers a date, not a time: cards are due by day (TZP-001), and a hand-set follows the same day boundary.
  - 2. The confirm states what is happening in one line: the scheduler had this card due on its own date, and the owner's date replaces it; the next review reschedules from the review, not from the hand-set date.
  - 3. The card's memory state is untouched: stability, difficulty and history stay, because the owner is moving the appointment, not the memory.
  - 4. Setting a date on a suspended, buried, snoozed or retired card is refused with the state named and the action that would clear it, because stacking overrides is how cards get lost.
  - 5. A date in the past is accepted and means "due now", stated in the picker, because that is the honest reading.
  - 6. A test sets a date and asserts the card is due that day with its state intact.
  - 7. A test sets a date on each blocked state and asserts the refusal names the state.
  - 8. A test sets a past date and asserts due-now.
- **Data:** `cards.due` write plus `cards.due_set_manually` flag (`new`), migration number placeholder.
- **API and events:** `POST /api/cards/:id/set-due` (`new`). Events `card.due_set` with the old and new dates.
- **UI:** the date picker on the card menu with its confirm.
- **Repo placement:** core `packages/core/src/cards/set-due.ts` (`new`), tests (`new`).
- **Dependencies:** SCH-001, TZP-001, SES-004.
- **Acceptance:**
  - [ ] Day granularity, same boundary as the scheduler.
  - [ ] The confirm names the replaced date and the next-review rule.
  - [ ] Memory state untouched.
  - [ ] Blocked states refuse with the state named.
  - [ ] A past date means due now, stated.
- **Test plan:** a date test; a blocked-state test per state; a past-date test.
- **Sources:** our design; the schema's `due` field was read in the tree.
- **Baseline:** `[ ]` no manual due date exists.
- **Arabic and RTL:** The picker and confirm are translated; dates use the learner's calendar.

### RSC-002 A hand-set date is not a snooze, and the UI keeps them one menu apart

- **Parent / sub-features:** RSC-001. Children RSC-002.1 (the distinction), RSC-002.2 (the bulk case).
- **What it does:** The card menu shows snooze and set-date as neighbours with their glosses; the difference is that a snooze moves relative to today inside the schedule's logic, and a set-date names an absolute day and takes the scheduler's answer off the table until the next review.
- **Rules and edge cases:**
  - 1. The glosses: snooze says "push this a few days, schedule keeps its say"; set-date says "pick the exact day, schedule waits for the next review".
  - 2. A snoozed card cannot be hand-set until the snooze clears (38's file owns snooze clearing), and the menu says so, per RSC-001 rule 4.
  - 3. A hand-set card that is then snoozed loses its hand-set flag, because the snooze is the newer instruction, and the marker row records the replacement.
  - 4. Bulk set-date from the browser selection follows the count-naming confirm (CBR-001's rule) and sets one date for the whole selection, because per-card dates in bulk is a form, not a feature.
  - 5. A test asserts the glosses and the snooze interaction both ways.
  - 6. A test bulk-sets and asserts one date, one confirm, one count.
- **Data:** the flag and `due` write (RSC-001).
- **API and events:** `POST /api/cards/set-due` bulk variant (`new`). Events `cards.due_set` with count.
- **UI:** the menu pair and the bulk confirm.
- **Repo placement:** core `packages/core/src/cards/set-due.ts` (`new`), tests (`new`).
- **Dependencies:** RSC-001, CBR-001.
- **Acceptance:**
  - [ ] The two actions carry their glosses.
  - [ ] Snooze and set-date interact by stated rules.
  - [ ] Bulk sets one date with a named count.
- **Test plan:** an interaction test; a bulk test.
- **Sources:** our design.
- **Baseline:** `[ ]` no distinction exists because no set-date exists.
- **Arabic and RTL:** The glosses are translated with the same care as the retire trio.

### RSC-003 The hand-set is on the record, and the scheduler takes over again at the next review

- **Parent / sub-features:** RSC-001. Children RSC-003.1 (the marker), RSC-003.2 (the explanation).
- **What it does:** Every hand-set appends a `revlog` marker with the old and new dates; the card's explanation names the human edit, and the next grade reschedules normally.
- **Rules and edge cases:**
  - 1. The marker row carries the old due date, the new one, and the actor, so the log answers "who moved this" without a side table.
  - 2. DBG-001's explanation shows the hand-set as a step in the chain, "set by hand from its scheduled date to this one", so the version-stamped scheduler story (SCH-013) never appears to contradict itself.
  - 3. The next grade reschedules from the review as always (SCH-001's family); the hand-set influenced only when the card was seen, never how it was graded.
  - 4. The flag clears on that next review, and a card whose flag survives suspiciously long is listed nowhere and alarms nowhere: it is a preference, not a fault.
  - 5. Forecasts (DKC-006's family) count the hand-set card at its new date like any other due value.
  - 6. A test hand-sets, reviews, and asserts the marker, the cleared flag and the normal reschedule.
  - 7. A test reads the explanation and asserts the human step is named.
- **Data:** the marker rows (RSC-001).
- **API and events:** part of RSC-001's route. No new events.
- **UI:** the explanation step.
- **Repo placement:** core `packages/core/src/cards/set-due.ts` (`new`), explanation (exists, touched), tests (`new`).
- **Dependencies:** RSC-001, SCH-001, SCH-013, DBG-001.
- **Acceptance:**
  - [ ] A marker with old and new dates.
  - [ ] The explanation names the human edit.
  - [ ] The next review reschedules normally and clears the flag.
  - [ ] Forecasts honor the new date.
- **Test plan:** a full-cycle test; an explanation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hand-set record exists.
- **Arabic and RTL:** The explanation step is translated; dates use the learner's calendar.
