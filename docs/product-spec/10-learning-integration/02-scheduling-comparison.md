# 10.02 Scheduling comparison with Anki (ideas only)

**Status:** reachable - `packages/core/src/deck-options/interval-fuzz.ts` exists and the import graph reaches it; `packages/core/tests/interval-fuzz.test.ts` imports it; not driven in a browser.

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

### SCH-003 [~] Desired retention setting per deck

Source: Anki (desired retention in deck options, documented), Learning HUB (retention planner exists)
Priority: P0 Effort: S Depends on: SCH-001
Status: not found as a per-deck setting in core by search; the retention planner models retention targets but a per-deck target wired into scheduling is unconfirmed.
Summary: A per-deck target retention (default 0.90, range 0.70 to 0.97) used by the scheduler to scale intervals, with a preview of the daily workload change before saving.
Acceptance:

- Changing the value shows the forecast delta (reviews per day for the next 30 days) computed with the existing forecast function before it applies.
- Values outside the range are rejected, and the extremes carry a warning about workload.
- The setting syncs and is part of deck export and import.
  Sub-features:
- [~] SCH-003.1 Setting and validation. Range, default, rounding and end-of-range warning are in `packages/core/src/deck-options/retention.ts` (tests: `packages/core/tests/deck-retention.test.ts`). Not yet done: the deck route and the settings form do not read or write it, and no English or Arabic screen text exists yet.
- [ ] SCH-003.2 Workload preview using `forecastNext30Days`.
- [ ] SCH-003.3 Planner recommendation for a retention target from exam date and capacity (`retention-planner/recommend.ts`).

### SCH-004 [~] Interval fuzz

Source: Anki (fuzz exists and changes numeric examples, per the research)
Priority: P2 Effort: S Depends on: SCH-001
Status: not found in core by search; the FSRS library applies fuzz only if enabled, and our setting is unverified.
Summary: Add small random jitter to intervals so cards learned together do not all return on the same day. It must be deterministic per card and review so a retried or synced review produces the same date.
Acceptance:

- The jitter seed derives from the card id and review count, so replaying a review log reproduces the same schedule on every device.
- Intervals under 3 days get no jitter.
- A toggle turns it off for tests and exports.
  Sub-features:
- [~] SCH-004.1 Seeded jitter. Pure, seeded by card id and review count, under 3 days no jitter, toggle off: `packages/core/src/deck-options/interval-fuzz.ts` (tests: `packages/core/tests/interval-fuzz.test.ts`). Not yet done: the scheduler does not call it, and the window bands are a choice still to be confirmed.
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

## Added entries (SCH-009 onward)

Written at branch head `1233fd7a` in the full template (`../00-entry-template.md`). The comparison above and SCH-001 to SCH-008 are left exactly as they are. Grounded in `packages/core/src` (`fsrs.ts`, `fsrs-optimizer.ts`, `review.ts`, `retention-planner/`) read at that commit.

### SCH-009 A scheduler or weight change never silently reschedules existing cards

- **Parent / sub-features:** SCH-001, SCH-002. Children SCH-009.1 (preview), SCH-009.2 (apply), SCH-009.3 (revert).
- **What it does:** Changing the FSRS weights, the library version or the decay constant shows the effect on the existing cards before it applies, and applying it is one action that can be reverted.
- **Rules and edge cases:**
  - 1. The preview recomputes the next due date for a sample of the learner's own cards under the new weights and shows how many move earlier and how many later.
  - 2. Cards already due today are shown separately, because moving them is what a learner notices first.
  - 3. The apply step records the previous weights with their evaluation, so a revert is exact (SCH-002.3).
  - 4. A library version change is treated as a weight change for this purpose, because it can change intervals without any setting moving.
  - 5. Nothing applies automatically on an app update; the learner is asked once, with the preview.
  - 6. Declining leaves the old weights in force and the question is not asked again until the next change.
  - 7. A revert restores the previous weights and does not touch `revlog`, so the history stays intact and the next review uses the restored weights.
  - 8. The preview states the sample size and that it is a sample, not every card.
  - 9. A test applies new weights, asserts the moved counts match a fixed fixture, then reverts and asserts every due date is back.
  - 10. The decay constant and any other scheduler constant are named in the record, so a later reader knows exactly what changed.
- **Data:** `scheduler_settings(workspace_id, weights JSON, decay, library_version, applied_at, previous JSON)` (`new`).
- **API and events:** `POST /api/scheduler/preview`, `POST /api/scheduler/apply`, `POST /api/scheduler/revert` (`new`). Events `scheduler.weights.applied`, `scheduler.weights.reverted`.
- **UI:** the scheduler settings screen with the preview and the revert.
- **Repo placement:** `packages/core/src/fsrs.ts`, `fsrs-optimizer.ts` (`[~]` exist), core `packages/core/src/scheduler/apply.ts` (`new`), tests (`new`).
- **Dependencies:** SCH-001, SCH-002, SES-003.
- **Acceptance:**
  - [ ] The preview shows earlier and later counts on a stated sample.
  - [ ] Cards due today are shown separately.
  - [ ] Nothing applies on an update without a confirmation.
  - [ ] A revert restores every due date in the fixture.
  - [ ] The record names the constants that changed.
- **Test plan:** a fixed-fixture preview test; an apply-revert round trip; a decline test; a library-version test.
- **Sources:** our design; `FSRS6_DEFAULT_DECAY` and the optimizer functions are read in the tree.
- **Baseline:** `[~]` weights and an optimizer exist; there is no apply, preview or revert path.
- **Arabic and RTL:** The screen mirrors; the numbers use the reader's locale.

### SCH-010 Suspended and buried cards are excluded from every forecast, and the count is shown

- **Parent / sub-features:** SCH-006, SCH-007. Children SCH-010.1 (forecast), SCH-010.2 (readiness).
- **What it does:** A suspended card is out of the queue, the forecast and the readiness number, a buried card is out until its bury time, and both counts are visible so a learner is not surprised by a low forecast.
- **Rules and edge cases:**
  - 1. `cards.suspended` and `buryUntil` are the two states, and every queue path honours them (the selector already honours `buryUntil`).
  - 2. The forecast excludes suspended cards entirely and states how many it excluded.
  - 3. A buried card is included in the forecast for days after its bury time and excluded before it, which is the honest reading of a temporary removal.
  - 4. Readiness excludes suspended cards from the predicted share and counts them separately (RDY-001 rule 3), so suspending a hard card cannot inflate readiness.
  - 5. The deck screen shows suspended and buried counts with a link to the card browser filter.
  - 6. Unsuspending a card restores its due date rather than rescheduling it to today, unless the due date has passed, in which case it joins today's queue and the UI says so.
  - 7. A leech suspended by the leech action (SCH-007.3) is counted in the suspended total and is listed in the leech list too, without double counting in the queue.
  - 8. A test suspends, buries and unsuspends cards and asserts the queue, the forecast and the readiness numbers at each step.
  - 9. The exclusion counts are part of the exported stats (STC-008) so the numbers travel with their caveat.
  - 10. A card suspended by a bulk action records the action, so a support question about a mass suspension has an answer.
- **Data:** existing `cards.suspended` and `cards.buryUntil`.
- **API and events:** part of the deck and forecast routes. Events `card.suspended`, `card.buried`.
- **UI:** the deck header counts and the forecast's exclusion line.
- **Repo placement:** `packages/core/src/review.ts`, `packages/core/src/fsrs.ts` (`[~]` exist), core `packages/core/src/scheduler/exclusions.ts` (`new`), tests (`new`).
- **Dependencies:** SCH-006, SCH-007, RDY-001, STC-008.
- **Acceptance:**
  - [ ] Suspended cards are absent from the queue and the forecast.
  - [ ] Buried cards are excluded only before their bury time.
  - [ ] Readiness counts suspended cards separately.
  - [ ] Unsuspending restores the due date.
  - [ ] The exclusion counts appear in the exported stats.
- **Test plan:** a suspend-bury-unsuspend matrix test; a forecast exclusion test; a readiness exclusion test.
- **Sources:** our design; `buryUntil` and `suspended` are read in the tree.
- **Baseline:** `[~]` both states exist and the selector honours burying; the forecast and readiness do not report exclusions.
- **Arabic and RTL:** No direction-specific behavior beyond number formatting.

### SCH-011 An imported deck keeps its own settings and changes no other deck

- **Parent / sub-features:** SCH-003, SCH-005, SCH-006. Related IMP-003.
- **What it does:** A deck that arrives from an import or a shared channel brings its own retention target, learning steps and limits, and applying them touches only that deck.
- **Rules and edge cases:**
  - 1. The settings travel with the deck in the export and the channel manifest, and a missing setting falls back to the learner's default rather than to zero.
  - 2. Applying imported settings is a choice, shown with the values, and the default is to keep the learner's own defaults.
  - 3. A setting outside our accepted range is clamped and the clamp is reported, not rejected silently (SCH-003 range 0.70 to 0.97).
  - 4. A deck imported under a parent deck does not change the parent's limits (SCH-006.4), and the parent cap still applies to it.
  - 5. A shared channel update can carry a settings change, and it is applied only if the learner accepted settings from that channel.
  - 6. A deck that arrives with a retention target different from the learner's other decks shows that difference in the deck list, so a surprising workload has a visible cause.
  - 7. Applying settings never reschedules existing cards; the new values affect future scheduling decisions, and the screen says so.
  - 8. A test imports a deck with all three settings, accepts them, and asserts the other decks' values are unchanged.
  - 9. A test imports an out-of-range retention target and asserts the clamp and the report line.
  - 10. The deck's settings are exported back out unchanged (IMP-012).
- **Data:** deck settings rows (`new` for the three settings per deck).
- **API and events:** the import and channel paths. Events `deck.settings.imported`.
- **UI:** the import confirmation with the settings, and a marker in the deck list.
- **Repo placement:** core `packages/core/src/scheduler/deck-settings.ts` (`new`), `packages/core/src/share-channels/engine.ts` (`[~]` exists), tests (`new`).
- **Dependencies:** SCH-003, SCH-005, SCH-006, IMP-003, SCH-012.
- **Acceptance:**
  - [ ] Settings travel with the deck and fall back to defaults when absent.
  - [ ] Applying them is a choice and the default keeps the learner's own.
  - [ ] An out-of-range value is clamped and reported.
  - [ ] Other decks are unchanged.
  - [ ] Applying settings does not reschedule existing cards.
- **Test plan:** a three-setting import test; a clamp test; an other-decks-unchanged test; an export round trip.
- **Sources:** our design; the channel engine and its merge rules are read in `packages/core/src/share-channels/engine.ts`.
- **Baseline:** `[ ]` no per-deck settings exist.
- **Arabic and RTL:** Deck names keep their script; the settings screen mirrors.

### SCH-012 A retention recommendation states its inputs and refuses without them

- **Parent / sub-features:** SCH-003.3, SCH-008. Children SCH-012.1 (inputs), SCH-012.2 (refusal).
- **What it does:** The planner can recommend a retention target from the exam date and the learner's capacity, and it refuses to recommend when either input is missing rather than inventing one.
- **Rules and edge cases:**
  - 1. The inputs are the exam date (from `exam_dates`) and a daily capacity in minutes, and both are required (`retention-planner/recommend.ts` is the existing module).
  - 2. A recommendation is shown as a range with the workload it implies, not as a single number presented as optimal.
  - 3. The simulation behind it comes from `retention-planner/simulate.ts` and its assumptions are shown (SCH-008.2).
  - 4. Without an exam date the planner refuses and says what to add, because a recommendation without a deadline is a guess.
  - 5. Without a capacity it refuses too, and offers the learner's measured average daily time from `revlog` as a stated default the learner can accept.
  - 6. A recommendation that would require more reviews than the capacity allows is shown as unreachable with the shortfall (RDY-003 rule 3).
  - 7. The recommendation never changes a setting; it proposes, and applying is a separate action with its own preview (SCH-009).
  - 8. A test with a fixed exam date and capacity asserts the range and the shortfall case.
  - 9. The recommendation states the review count it simulated, so a reader can judge the sample.
  - 10. `retention-planner/validate.ts` is the validator for the inputs, and a test asserts an invalid date or a zero capacity is refused by it.
- **Data:** reads `exam_dates`, `revlog`; no new table.
- **API and events:** `GET /api/scheduler/recommendation` (`new`). Events none.
- **UI:** the recommendation panel in the deck settings.
- **Repo placement:** `packages/core/src/retention-planner/` (`[~]` exists: `model.ts`, `simulate.ts`, `recommend.ts`, `timing.ts`, `validate.ts`), tests (`new`).
- **Dependencies:** SCH-003, SCH-008, RDY-003.
- **Acceptance:**
  - [ ] Both inputs are required and the refusal says what is missing.
  - [ ] The output is a range with its workload.
  - [ ] Assumptions are shown.
  - [ ] An unreachable recommendation shows the shortfall.
  - [ ] Applying is a separate action.
- **Test plan:** a fixed-input range test; a missing-input test; a shortfall test; a validator test.
- **Sources:** our design; the planner modules are read in the tree.
- **Baseline:** `[~]` the planner modules exist; the recommendation screen and its refusals do not.
- **Arabic and RTL:** The panel mirrors; dates use the reader's locale.

### SCH-013 Every scheduling decision carries the version that produced it

- **Parent / sub-features:** SCH-001. Children SCH-013.1 (stamp), SCH-013.2 (replay).
- **What it does:** Each scheduled decision records the scheduler version and weight set that produced it, so a replay on another device or after an upgrade can reproduce the same interval or explain why it cannot.
- **Rules and edge cases:**
  - 1. The version stamp is a short identifier of the scheduler code and the weights, stored with the review's resulting state.
  - 2. A replay with the same stamp and the same inputs produces the same next interval, which is the property the golden-vector test asserts (SCH-001 acceptance).
  - 3. A replay with a different stamp does not pretend to reproduce; it reports the stamp difference, so a support question gets a real answer.
  - 4. The stamp does not include a timestamp or a random value, so two devices on the same version produce the same stamp.
  - 5. A weight change produces a new stamp (SCH-009), which is why the change record and the stamp agree.
  - 6. The stamp is exported with the card and its history (STC-008), so an imported history carries its provenance.
  - 7. An imported Anki history has no stamp of ours and is recorded as such, not given a fabricated one (IMP-007).
  - 8. A test replays a fixed script under two stamps and asserts the same intervals for the same stamp and a reported difference across stamps.
  - 9. The stamp is short enough to read in a card's history row and long enough to be unique per weight set.
  - 10. A scheduler upgrade keeps the old stamp resolvable, so an old history row can still be explained.
- **Data:** a `scheduler_stamp` field on the review result (`new`).
- **API and events:** part of the review path. Events none.
- **UI:** the stamp in the card history detail.
- **Repo placement:** `packages/core/src/fsrs.ts` (`[~]`), core `packages/core/src/scheduler/stamp.ts` (`new`), tests (`new`).
- **Dependencies:** SCH-001, SCH-009, STC-001, IMP-007.
- **Acceptance:**
  - [ ] Every decision carries a stamp.
  - [ ] The same stamp and inputs replay to the same interval.
  - [ ] A different stamp reports the difference instead of reproducing.
  - [ ] The stamp has no time or random component.
  - [ ] An imported history is marked as unstamped, not fabricated.
- **Test plan:** a replay test under two stamps; a stamp-determinism test across two devices; an import test.
- **Sources:** our design; the golden-vector requirement is SCH-001's acceptance.
- **Baseline:** `[ ]` no stamp exists.
- **Arabic and RTL:** The stamp is ASCII and left to right; the history row around it mirrors.
