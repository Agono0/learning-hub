# 14.116 An automation that watches a date answer

Header: repo read at branch head `793c1863` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the trigger that fires from data: a rule that runs when a date inside a response comes due, such as mailing the respondent three days before the appointment they booked. Wall-clock time triggers are `05-automation-engine.md` (AUE-002.2); date fields and their zones are FFM-002.4's family; what a mail action may send is AUA-001's family.

Read in the tree before writing:

- `05-automation-engine.md` (AUE-002) for the trigger model and the run-as rule
- `02-form-builder-and-fields.md` (FFM-002.4) for the stored zone of a date answer

### ADT-001 A rule can fire a stated offset before or after a date answer, once per row, in the form's stated zone

- **Parent / sub-features:** AUE-002. Children ADT-001.1 (the trigger), ADT-001.2 (the bookkeeping).
- **What it does:** The trigger picker gains "when a date answer approaches": the rule names the form, the date field, and an offset in days before or after; each response whose date crosses the offset fires the rule once, with that response as the run's subject.
- **Rules and edge cases:**
  - 1. The zone is the one the form declared for the field (FFM-002.4's rule), and the rule states it at setup, because "3 days before" means a midnight and the midnight lives somewhere.
  - 2. Each row fires the rule at most once per offset, recorded, because a re-run of the scheduler must never re-mail a respondent about the same date (the same no-double-fire discipline as the scheduled opening in 50's family).
  - 3. A response whose date answer is later edited (RSP-002's family) re-arms if the new date still lies ahead; a fired-then-edited row does not re-fire for the old date, and the rule's setup states both halves, because a reminder about the old date after a correction is a small betrayal.
  - 4. A deleted response (any path: FRS-001's deletion, RTN-001's retention) cancels its pending fire, because the dead do not get mail.
  - 5. A date already past when the rule is created fires nothing retroactively; the rule states it watches the future only, because backfiring a hundred stale reminders is the dry run's nightmare made real.
  - 6. The offset is whole days from zero to a stated bound (`proposal`: 365), before or after; zero means the day itself, at a stated hour of the form's zone.
  - 7. The run-as and permission rules of the engine apply unchanged (AUE-001 rule 4): the rule reads only responses its owner may read, and a rule whose owner loses response access pauses like any failing rule (AFN-001's family).
  - 8. The respondent-facing mail action remains opt-in per rule with the ordinary content rules (AUA-001's family); this trigger never sends anything by itself.
  - 9. A test creates a rule with a 3-day offset, submits responses with dates inside and outside the window, and asserts exactly the inside rows fired once.
- **Data:** the trigger JSON gains `{type: "date_field", form, field, offset_days, direction}`; the fired rows record (`new` table `automation_date_fires(rule_id, response_id, fired_at)`, migration 104).
- **API and events:** the scheduler tick evaluates due dates; a `automation.date_trigger.fired` event per run (`new`).
- **UI:** the trigger's setup row naming form, field, offset and zone.
- **Repo placement:** the evaluator beside the scheduler tick (`packages/core` automation lane, `new` pass); the setup in `apps/web` (`new` picker branch).
- **Dependencies:** AUE-001, AUE-002; FFM-002.4's family; RSP-002's family; RTN-001; AFN-001's family; AUA-001's family.
- **Acceptance:**
  - [ ] Once per row per offset, in the form's zone, future-only, canceled by deletion.
  - [ ] Edits re-arm forward and never re-fire backward.
- **Test plan:** the window test; an edit-re-arm test; a deletion-cancel test.
- **Sources:** our design; date-answer reminders are ordinary automation practice.
- **Baseline:** [ ] verify the scheduler tick's cadence can honor day-granularity fires.
- **Arabic and RTL:** the setup sentence localizes with the zone named; offsets render in locale digits.

### ADT-002 The rule's history shows upcoming fires, so a quiet rule is checkable before it matters

- **Parent / sub-features:** ADT-001.
- **What it does:** The rule's page lists the next stated number of pending fires (`proposal`: 10) with their dates, because a rule that mails nobody until June looks broken for months without it.
- **Rules and edge cases:**
  - 1. The pending list derives from current answers and updates as responses arrive or change, because a frozen preview lies from the first edit.
  - 2. The list names rows by the response's own reference (24's family), never by answer content, because the rule page is visible to whoever sees the automation, which may be narrower than who sees the responses.
- **Data:** none; the pending list is a query over answers and the fires table.
- **API and events:** none.
- **UI:** the pending list on the rule page.
- **Repo placement:** the query with ADT-001's evaluator.
- **Dependencies:** ADT-001; 24's family.
- **Acceptance:**
  - [ ] The pending list is live and content-free.
- **Test plan:** a live-update test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** dates render in the rule page's locale with the zone named.
