> BOOKKEEPING: planning synthesis, zero credit, no new sources.

# Chunk 06 — Synthesis: what survives the comparison for a study planner

Research lane: learning-hub planning/scheduling. Peer-requested via main.
Retrieval dates: all product sources retrieved **2026-11-29**; this chunk adds no new sources and cites the five chunks it summarizes.
Status: synthesis of documentation already fetched. Nothing tested, nothing built.

**Candidate, unverified against the peer's earlier chunks.** This chunk restates material from chunks 01 to 05 (which I hold) and makes no claim about what the peer's files contain.

## 1. By-type coverage across the five chunks

Cell = whether that product yielded real documented material for the type in this lane.

| Type                   | Sunsama (01)                       | Motion (02)                                     | Notion Calendar (03)                                                       | Google Calendar (04)                                               | Google Calendar API (05)     |
| ---------------------- | ---------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------- |
| 1 admin/billing        | settings only                      | API keys, workspaces, team horizon              | account settings                                                           | plan gating for booking pages                                      | not read                     |
| 2 accessibility        | none found                         | none found                                      | none found                                                                 | **screen reader guide**                                            | n/a                          |
| 3 offline              | none found                         | companion app, no offline doc                   | desktop app, no offline doc                                                | **main calendar only, no tasks**                                   | sync tokens, cancellations   |
| 4 security/privacy     | none found                         | API key hygiene                                 | link rotation, event privacy                                               | visibility, verification                                           | private vs shared properties |
| 5 integrations         | many tools, read-only for planning | **strongest**: Siri, Zapier, email-to-task, API | conferencing, Notion, URL scheme                                           | conferencing, add-ons, Stripe                                      | the API itself               |
| 6 analytics            | workload counters                  | ETAs, task states                               | none                                                                       | not read                                                           | none                         |
| 7 gamification         | none                               | none                                            | none                                                                       | none                                                               | none                         |
| 8 social/collaboration | plan sharing                       | calendar groups, booking links                  | **strongest**: availability links, RSVP                                    | booking pages, rooms                                               | attendees                    |
| 9 content authoring    | tasks, notes                       | task fields, docs                               | database properties                                                        | event fields                                                       | event resource               |
| 10 moderation          | n/a                                | n/a                                             | n/a                                                                        | n/a                                                                | n/a                          |
| 11 support             | help center                        | help center                                     | help center                                                                | help center                                                        | docs                         |
| 12 onboarding          | setup wizard                       | how-to guides                                   | five-step setup                                                            | implicit                                                           | quickstarts                  |
| 13 i18n                | English only, no RTL               | English only, no RTL                            | **12 languages, no Arabic**; Notion app: **22 incl. Arabic, RTL mirrored** | language per account, alternate lunar calendars, no documented RTL | none                         |

Two honest observations: no product in this lane documents gamification or moderation at all, and only Google documents accessibility and offline behaviour.

## 2. The four scheduling models side by side

|                     | Sunsama                                         | Motion                                                     | Notion Calendar                         | Google Calendar                               |
| ------------------- | ----------------------------------------------- | ---------------------------------------------------------- | --------------------------------------- | --------------------------------------------- |
| Who places work     | an agent, from a brief, reviewed after the fact | an optimization engine, continuously                       | the user, by dragging                   | the user, by dragging                         |
| Unit of work        | task with planned time; working sessions        | task with duration, chunked                                | database item or event                  | event or task                                 |
| Splitting long work | sessions can be added across days               | min chunk, split across gaps                               | none                                    | none                                          |
| Capacity concept    | workload counter vs threshold, yellow/red       | implied by deadlines and ETA                               | none                                    | none                                          |
| Recurrence identity | series with per-instance edits                  | master vs child, child limited to status/duration/deadline | series, Outlook only                    | parent + instances keyed by originalStartTime |
| Protected time      | focus blocks opened up for tasks                | busy events always win                                     | event blocking between calendars        | focus time declines meetings                  |
| Time zones          | one zone across devices                         | manual, prompts on device change                           | first-class: primary, secondary, travel | working hours re-base to local zone           |
| Availability link   | no                                              | yes                                                        | yes, with conflict avoidance            | yes, with lead time and buffers               |

The axis that matters: Sunsama and Motion decide for the user and then show their work; Notion Calendar and Google Calendar never decide. For a study planner, the reviewable-decision model (Sunsama) plus the deterministic placement rules (Motion) is the combination that keeps a student's trust, because every automatic move can be explained.

## 3. Ten rules that survive the comparison

Each rule is supported by a source in chunks 01 to 05; the chunk number is given so the evidence can be checked.

1. **A plan is a proposal with an audit trail.** Every created, moved or dropped item appears in a review list with per-item undo and undo-all (01 §1, Motion has no equivalent).
2. **Say why nothing happened.** "Could not fit" with a reason beats silence (02 §3, §17). Our version adds machine-readable reasons: `no_duration`, `no_room`, `no_slot_in_window`.
3. **Planned time is the currency.** Capacity, splitting, and the block length all derive from one number per task, and resizing a block rewrites it (01 §2, §5).
4. **Splitting needs a floor and a ceiling.** Minimum chunk size and a cap on blocks per task (02 §6, 01 §3: at most three blocks).
5. **A manual move is a lock.** Once the user places something, automation must not silently undo it (02 §4: locked, released only if not completed within 60 minutes).
6. **Recurrence identity is the original start, not the row.** Key instances on (series, original start, zone), keep cancellations for the series' lifetime, and never key on the moved time (05 §3, §4).
7. **Recurrence expands in a named zone, not in UTC.** Store local wall-clock plus IANA zone, and define UNTIL explicitly because Google leaves it undefined (05 §2, §8).
8. **Protected time is a property of the block, not of the calendar.** Event-level override beats calendar-level default (01 §4: "the event's own setting always wins"; 02 §10).
9. **Capacity is per day and visible before it is exceeded.** A counter that turns yellow then red, driven by a user-set threshold (01 §5).
10. **End the day, do not just stop.** A shutdown that reports planned vs actual and does not move unfinished work (01 §7).

## 4. Five anti-patterns observed, and what to do instead

1. **Silent defaulting under time pressure.** Sunsama picks an option after a couple of minutes of silence, and plans tomorrow without asking when it reads the brief that way (01 §1). Instead: leave the item unplaced and say so.
2. **Refusing to schedule incomplete input.** Motion will not schedule a task with no deadline or no priority (02 §3). For study, the FSRS due date is the deadline; refusing would hide real work.
3. **Contradictory documentation on missed recurrence.** Motion's cadences page says missed instances are rescheduled; its FAQ and states page say they are not (02 §8). Pick one behaviour, state it in the UI, and test it.
4. **Caps as silent ceilings.** Five calendars, twenty databases, 730 occurrences (03 §13, 04 §3). A local-first app should have no arbitrary cap, and where a cap exists it must be announced before it is hit.
5. **Two-way sync of objects that lack the fields the engine needs.** Motion makes tasks one-way out precisely because external calendars cannot carry duration, priority and deadline (02 §9). If we ever sync, sync one-way and say which side is authoritative.

## 5. The study-plan model this implies (design only)

- **A day** = capacity (minutes) + ordered blocks + a shutdown record.
- **A block** = start, end, zone, task reference, source (`user`, `auto`, `recurring`, `imported`), state, and whether it blocks time.
- **A task** = planned minutes, min chunk, due date (FSRS due by default), urgency (derived from the FSRS interval, not typed by hand), and a parallel flag for passive review.
- **A series** = local start + zone + RRULE + exceptions, with per-instance edits limited to status, times and title.
- **A plan run** = the action log that the review screen replays.
- **A capacity rule** = the only thing that turns "you have 6 hours of reviews due" into "that does not fit today, here is what moves".

## 6. What this lane did not establish

- No product documents gamification or moderation, so there is nothing to borrow for those types.
- Only Google documents accessibility and offline behaviour; Sunsama, Motion and Notion Calendar are silent, which is an absence of documentation, not proof of absence of features [U].
- Arabic UI with RTL exists in exactly one place: the Notion workspace app (22 languages, mirrored interface, per-block direction). No scheduling product in this lane ships Arabic with RTL. Notion Calendar ships 12 languages and Arabic is not among them (03 §14).
- Hijri calendars: unconfirmed in Google's alternate calendars page [U].
- Nothing here was tested. Every acceptance criterion in chunks 01 to 05 is unexecuted.

## 7. Acceptance criteria for this synthesis (unexecuted)

- [ ] The design review accepts or rejects rules 1 to 10 explicitly, with a written reason for each rejection.
- [ ] Each of the five anti-patterns has a named guard in our code (a test, a constraint, or a UI state) before the planning feature ships.
- [ ] The study-plan model in §5 maps onto concrete tables and endpoints in a follow-up design doc, with no field left undefined.
- [ ] The by-type matrix in §1 is re-checked against the peer's chunks so that no cell claims novelty the peer already holds.
