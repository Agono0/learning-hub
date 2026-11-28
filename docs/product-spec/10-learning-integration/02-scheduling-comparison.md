# 10.02 Scheduling comparison with Anki (ideas only)

Research: `../research/anki-inventory-02-scheduling.md` (Anki deck options, daily limits, learning steps, lapses, SM-2, FSRS), commit-pinned Manual pages, no app tests. Anki's code is AGPL, so only ideas are taken. Numeric defaults in that file are examples, not guarantees: fuzz, versions and settings change them, and CMRR is documented only at the source pin with current availability unknown.

The "Status" below comes from reading `packages/core/src` on `main` at the time of writing (`fsrs.ts`, `fsrs-optimizer.ts`, `review.ts`, `retention-planner/`). "Not found" means a search of `packages/core/src` found no such code, which is weaker than proving it is absent in the web or db packages; each such item must be confirmed before work starts.

## What exists (verified in code)

- FSRS-6 scheduling through the `ts-fsrs` types with default decay and default weights (`fsrs.ts`: `FsrsCard`, `FSRS6_DEFAULT_DECAY`, `calculateRetrievability`).
- Per-learner weight optimization with a minimum of 50 reviews and weight bounds (`fsrs-optimizer.ts`: `MIN_OPTIMIZER_REVIEWS`, `optimizeFsrsWeights`, `evaluateFsrsWeights`, `parseFsrsWeights`).
- A due-queue selector, a 30-day forecast, leech candidates by lapse count, Leitner box views (`fsrs.ts`: `dueQueueSelector`, `forecastNext30Days`, `leechCandidates`, `leitnerBox`).
- Burying until a time (`review.ts`: `buryUntil` honored when building the queue).
- A retention planner with model, simulation, recommendation and timing modules (`retention-planner/`).

### SCH-001 [x] FSRS-6 as the scheduler

Status: exists. Evidence: `packages/core/src/fsrs.ts`. Gap to Anki: none for the algorithm family; Anki's manual treats FSRS as an opt-in alternative to SM-2, ours is the only scheduler.
Acceptance (regression): the golden-vector test comparing our next intervals with the reference implementation for a fixed review script stays green on every dependency update.

### SCH-002 [x] Optimizer for personal weights

Status: exists with a 50-review floor. Gap: whether the UI explains the floor and shows before and after evaluation is unverified here.
Sub-features:

- [x] SCH-002.1 Optimization and evaluation functions.
- [ ] SCH-002.2 Show evaluation (log loss before and after) and require confirmation before applying new weights.
- [ ] SCH-002.3 One-click revert to the previous weights, with history.
- [ ] SCH-002.4 Re-optimization reminder after N new reviews (default 500).

### SCH-003 [ ] Desired retention setting per deck

Source: Anki (desired retention in deck options, documented), Learning HUB (retention planner exists)
Priority: P0 Effort: S Depends on: SCH-001
Status: not found as a per-deck setting in core by search; the retention planner models retention targets but a per-deck target wired into scheduling is unconfirmed.
Summary: A per-deck target retention (default 0.90, range 0.70 to 0.97) used by the scheduler to scale intervals, with a preview of the daily workload change before saving.
Acceptance:

- Changing the value shows the forecast delta (reviews per day for the next 30 days) computed with the existing forecast function before it applies.
- Values outside the range are rejected, and the extremes carry a warning about workload.
- The setting syncs and is part of deck export and import.
  Sub-features:
- [ ] SCH-003.1 Setting and validation.
- [ ] SCH-003.2 Workload preview using `forecastNext30Days`.
- [ ] SCH-003.3 Planner recommendation for a retention target from exam date and capacity (`retention-planner/recommend.ts`).

### SCH-004 [ ] Interval fuzz

Source: Anki (fuzz exists and changes numeric examples, per the research)
Priority: P2 Effort: S Depends on: SCH-001
Status: not found in core by search; the FSRS library applies fuzz only if enabled, and our setting is unverified.
Summary: Add small random jitter to intervals so cards learned together do not all return on the same day. It must be deterministic per card and review so a retried or synced review produces the same date.
Acceptance:

- The jitter seed derives from the card id and review count, so replaying a review log reproduces the same schedule on every device.
- Intervals under 3 days get no jitter.
- A toggle turns it off for tests and exports.
  Sub-features:
- [ ] SCH-004.1 Seeded jitter.
- [ ] SCH-004.2 Replay-determinism test across two devices.

### SCH-005 [ ] Learning steps for new cards

Source: Anki (learning steps in deck options)
Priority: P2 Effort: M Depends on: SCH-001
Status: not found as a configurable setting by search; FSRS-6 short-term scheduling exists in the library, but user-facing steps are unconfirmed.
Summary: Configurable same-day steps (for example 10m, 1h) before a new card graduates into long-term scheduling. Steps belong to the deck.
Acceptance:

- Steps crossing midnight follow the workspace day boundary and the learner's next-day start-time setting (for Cairo night owls, a 4 AM default).
- Changing steps never reschedules cards already graduated.
  Sub-features:
- [ ] SCH-005.1 Step list editor with validation (increasing, max 10 steps, max 1 day).
- [ ] SCH-005.2 Day boundary and next-day start time.
- [ ] SCH-005.3 Relearning steps for lapses.

### SCH-006 [ ] Daily limits and queue ordering

Source: Anki (daily new and review limits, documented)
Priority: P1 Effort: M Depends on: existing queue
Existing code: `dueQueueSelector`, `buryUntil`
Status: queue selection exists; per-deck daily limits were not found in core by search.
Summary: Limits for new cards and reviews per day per deck, with the order rule (due first, then new, interleaved in chosen ratio), and an "extend today's limit" button.
Acceptance:

- Limits count by the learner's local study day, not UTC.
- Raising a limit mid-day takes effect immediately; lowering it never hides cards already started.
- The extend button adds a fixed batch (default 10) and is recorded so analytics are honest.
  Sub-features:
- [ ] SCH-006.1 Per-deck limits and global cap.
- [ ] SCH-006.2 Ordering rules and interleaving ratio.
- [ ] SCH-006.3 Extend-today action.
- [ ] SCH-006.4 Parent-deck limits that cap child decks.

### SCH-007 [~] Lapses and leeches

Source: Anki (lapses, leech threshold and action, documented)
Priority: P1 Effort: S Depends on: existing `leechCandidates`
Status: leech candidates by lapse count exist (`fsrs.ts`); the automatic action (tag, suspend, notify) is unverified.
Summary: A lapse threshold (default 8) marks a card as a leech, tags it and offers: suspend, edit the card, or break it into smaller cards.
Acceptance:

- A leech is never suspended without telling the learner in the review screen and in the notification center.
- Editing the card resets the leech flag only if the text actually changed.
  Sub-features:
- [x] SCH-007.1 Candidate detection.
- [ ] SCH-007.2 Threshold setting per deck.
- [ ] SCH-007.3 Actions menu (suspend, edit, split).
- [ ] SCH-007.4 Leech list filter in the card browser.

### SCH-008 [ ] Workload simulation before changing settings

Source: Anki (FSRS simulator described in the manual; CMRR documented at the source pin, current availability unknown)
Priority: P2 Effort: M Depends on: `retention-planner/simulate.ts`
Existing code: `packages/core/src/retention-planner/simulate.ts`
Summary: Show learners projected workload and expected knowledge for candidate settings (retention, new cards per day) before they commit, using the existing simulator.
Acceptance:

- Simulation inputs come from the learner's real review history when at least the optimizer minimum exists; otherwise defaults are used and labeled as such.
- Output includes the assumptions used, so numbers are never presented as a guarantee.
- "Minimize total review time" style optimization (CMRR in Anki) is a proposal here and is only built after we confirm what the planner already does.
  Sub-features:
- [ ] SCH-008.1 Simulation UI over existing code.
- [ ] SCH-008.2 Assumption disclosure panel.
- [ ] SCH-008.3 Optional automatic target suggestion.

## Related research

- `../research/anki-inventory-03-templates-addons-sync.md` (card types, templates, add-ons, sync). Media and one-way sync details must be confirmed before any data migration design. Nothing was executed.
- `../research/remnote-inventory-01-flashcards-srs.md` and `../research/remnote-inventory-02-rems-references-queues.md` (RemNote flashcards, references, queues, exams). The due-threshold reading is not a universal constant. Exam scheduling behavior (daily goal from total cards, off days that do not build backlog, an "Ensure Mastery" rule needing two correct answers in a row) is a stated feature, and backlog-free redistribution is a target, not a guarantee.
- `../research/logseq-inventory-04-flashcards-whiteboards.md` (Logseq flashcards and whiteboards, ideas only under AGPL). The mention of the SM5 algorithm is not proof of the current scheduler.

Import note: `../research/remnote-inventory-05-anki-import.md`. Any Anki import we build must treat queue enrollment and due-state preservation as separate acceptance items. Entering the study queue does not imply the original due dates and intervals survive.

Research input: `../research/quizlet-inventory-01-study-modes-srs.md` and `../research/quizlet-inventory-02-sets-sharing-classes-pricing.md`. Sources are official but can change. Quizlet's scheduling algorithm and exact prices are unknown, so do not compare retention behavior against it.

Research input: `../research/mochi-inventory-01-cards-templates-srs.md` (official mutable docs, nothing validated; use only the Mochi-specific deltas).

Research input: `../research/brainscape-inventory-01-confidence-srs.md`. The Brainscape formula is proprietary and unknown, confidence ratings are self-report, and the intervals quoted are approximate, so none of it is a basis for our parameters.
