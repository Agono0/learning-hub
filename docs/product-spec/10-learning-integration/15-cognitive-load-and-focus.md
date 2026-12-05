# 10.15 Cognitive load, focus sessions and circadian timing

**Status:** reachable - `packages/core/src/circadian/alertness.ts` exists and the import graph reaches it; `packages/core/tests/circadian-alertness.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `97d365d5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the load and attention surfaces around study: the intrinsic/extraneous/germane decomposition the engine already computes, the flow balancer, the global focus timer, and the circadian alertness curve. The review session is `04-review-session-and-card-state.md`; readiness is `12-readiness-forecast-and-stats.md`.

Read in the tree before writing:

- `packages/core/src/cognitive-load/intrinsic-load-engine.ts` states its grounding in its header: Sweller's tripartite decomposition (intrinsic, extraneous, germane), Cowan's working-memory chunk bound (4 plus or minus 1), Paas and Van Merrienboer's efficiency metric, the flow channel and Yerkes-Dodson inverted U, the isolated-elements to systemic-synthesis scaffolding continuum, real-time telemetry (keystroke jitter, response latency ratio, edit churn), and an FSRS-6 stability and difficulty bridge.
- `packages/core/src/focus-timer/index.ts` is a wall-clock pomodoro engine: remaining time is recomputed from a stored `endsAt`, never from accumulated ticks, so the timer survives reloads, backgrounding and OS sleep. Cycle structure is focus, short break, long break after `cyclesPerLongBreak`, with `autoBreak`.
- `packages/core/src/focus-lock.ts`, `focus-soundscape.ts`, `focus.ts` and `packages/core/src/circadian/alertness.ts` exist.
- `../research/gap8-learning-mechanics-detail.md` is docs only; nothing in it was tested.

### CLD-001 Three kinds of load, and only one of them is the learner's fault to fix

- **Parent / sub-features:** root of 10.15. Children CLD-002 (flow), CLD-003 (telemetry).
- **What it does:** The engine separates intrinsic load (the material's own difficulty), extraneous load (our presentation getting in the way) and germane load (the useful effort of building a schema), and the product acts on extraneous load before asking the learner to work harder.
- **Rules and edge cases:**
  - 1. The three values come from `intrinsic-load-engine.ts` and are labeled with those names, not with a single "difficulty" score.
  - 2. Extraneous load is a product defect signal: split attention, redundant text and a card that repeats its own prompt are our problem, and the UI suggests a fix rather than a longer session.
  - 3. Germane load is never minimized; a surface that makes learning effortless is wrong, and the copy does not promise ease.
  - 4. The working-memory bound (4 plus or minus 1 chunks) is stated where a card or exercise is judged too dense, so a warning has a reason a person can check.
  - 5. A warning is advisory and never blocks a learner from studying a card they chose.
  - 6. The decomposition is shown per card and aggregated per deck, and the deck view states the sample it rests on.
  - 7. A card whose load cannot be estimated (too few interactions) is shown as unmeasured, not as low.
  - 8. The values are computed from the learner's own interactions and the card's content, never from a cohort.
  - 9. A test pins the three values for a fixed card and a fixed interaction trace.
  - 10. The engine's academic grounding stays in the module header; the UI cites no paper as a promise and does not claim a validated effect size.
- **Data:** reads card content and interaction records; no new table.
- **API and events:** `GET /api/cards/:id/load` (`new`). Events none.
- **UI:** the load panel in the card info view and the deck aggregate.
- **Repo placement:** `packages/core/src/cognitive-load/intrinsic-load-engine.ts` (`[~]` exists), tests (`new` for a pinned trace).
- **Dependencies:** STC-002, PRX-001, CLD-003.
- **Acceptance:**
  - [ ] The three kinds are shown separately and named.
  - [ ] Extraneous load produces a suggested fix, not a longer session.
  - [ ] Germane load is never presented as waste.
  - [ ] An unmeasured card says so.
  - [ ] A fixed trace pins the three values.
- **Test plan:** a pinned-trace test; an unmeasured-card test; a copy review that checks no ease promise.
- **Sources:** our design; the three-part decomposition and the chunk bound are stated in the engine header, read in the tree.
- **Baseline:** `[~]` the engine exists; the card panel and the deck aggregate do not.
- **Arabic and RTL:** The panel mirrors; load labels are translated and the numbers use the reader's locale.

### CLD-002 The flow balancer suggests a change in difficulty, not a change in pace

- **Parent / sub-features:** CLD-001. Children CLD-002.1 (channel), CLD-002.2 (suggestion).
- **What it does:** When the challenge-to-skill ratio leaves the flow channel, the product suggests a difficulty change (easier cards, more scaffolding, or a harder set), never "study faster".
- **Rules and edge cases:**
  - 1. The ratio comes from the engine's challenge-to-mastery calculation, and the suggestion names which side of the channel the learner is on.
  - 2. A learner below the channel gets scaffolding from the isolated-elements end of the continuum; a learner above it gets coupled or systemic material.
  - 3. The suggestion is one action, offered after a session, not a modal during a card.
  - 4. The arousal inverted-U is used to explain why a hard session is not always a bad session, and the copy says so once rather than flattering the learner.
  - 5. A suggestion that would change the deck's mix is previewed with the count of cards affected (PRX-004).
  - 6. A learner who declines is not asked again for a stated period.
  - 7. The suggestion never changes scheduling directly; it changes what is offered next, and the scheduler stays the only thing that sets due dates.
  - 8. A test drives a fixed trace to each side of the channel and asserts the suggestion kind.
  - 9. The channel boundaries are constants in one place and are `proposal`, not derived from a claim about any product.
  - 10. A session where the learner was interrupted is excluded from the ratio, because an interrupted session is not a difficulty signal.
- **Data:** none new.
- **API and events:** `GET /api/study/flow-suggestion` (`new`). Events none.
- **UI:** the post-session suggestion card.
- **Repo placement:** the engine (`[~]` exists), core `packages/core/src/cognitive-load/flow.ts` (`new`), tests (`new`).
- **Dependencies:** CLD-001, PRX-004, SES-001.
- **Acceptance:**
  - [ ] The suggestion names the side of the channel.
  - [ ] Scaffolding follows the continuum direction.
  - [ ] One suggestion after a session, not during a card.
  - [ ] Declining suppresses it for the stated period.
  - [ ] Scheduling is not changed by the suggestion.
- **Test plan:** a two-side trace test; a decline test; an interrupted-session test.
- **Sources:** our design; the flow channel and scaffolding continuum are in the engine header.
- **Baseline:** `[ ]` no suggestion path exists.
- **Arabic and RTL:** The card mirrors; the suggestion text is translated.

### CLD-003 Telemetry is local, opt-in and never a grade

- **Parent / sub-features:** CLD-001. Children CLD-003.1 (signals), CLD-003.2 (privacy).
- **What it does:** The load engine reads keystroke jitter, response latency and edit churn to estimate load, on the device, and none of it leaves the device or affects a grade.
- **Rules and edge cases:**
  - 1. The signals are the three the engine names, and they are computed on the device from the learner's own input.
  - 2. No keystroke content is recorded, only timing aggregates, and the aggregates are not reversible into text.
  - 3. Telemetry is on by default for local computation only; sending it anywhere is a separate opt-in with the fields named (TTS-002 uses the same consent shape).
  - 4. The signals never feed a grade, XP or a league score, because a slow typist is not a worse learner.
  - 5. Turning telemetry off falls back to content-only estimates and the UI says which estimates are now unavailable.
  - 6. A learner can see the aggregate the app holds about them and delete it.
  - 7. The signals are excluded from exports unless the learner asks for them, and the export states the exclusion.
  - 8. A test asserts no keystroke content is stored, by inspecting the rows after a typed answer.
  - 9. A test asserts a grade is identical with telemetry on and off for the same answer.
  - 10. The three signals are the only ones read; adding a fourth is a stated change, not a quiet one.
- **Data:** a local aggregate row per session (`new`), excluded from the hosted export by default.
- **API and events:** none public. Events none.
- **UI:** the telemetry setting and the "what we hold" view.
- **Repo placement:** the engine (`[~]`), core `packages/core/src/cognitive-load/telemetry.ts` (`new`), tests (`new`).
- **Dependencies:** CLD-001, PRX-003, TTS-002, XAR-001.
- **Acceptance:**
  - [ ] Only timing aggregates are stored, never content.
  - [ ] Sending off-device is a separate opt-in.
  - [ ] Grades are identical with telemetry on and off.
  - [ ] Turning it off names which estimates are lost.
  - [ ] The learner can see and delete their aggregate.
- **Test plan:** a content-absence test; a grade-equality test; a delete-aggregate test; an export-exclusion test.
- **Sources:** our design; the three signals are named in the engine header.
- **Baseline:** `[ ]` no telemetry store exists.
- **Arabic and RTL:** Typing in Arabic is a named case: latency aggregates must not treat a right-to-left input method as slower typing, and a test covers an Arabic answer.

### CLD-004 One focus timer, one source of truth, everywhere in the app

- **Parent / sub-features:** root of 10.15 focus. Children CLD-004.1 (wall clock), CLD-004.2 (visibility).
- **What it does:** The focus timer runs from a stored end instant rather than a tick counter, so it stays correct across reloads, backgrounding and OS sleep, and the same remaining time is visible on every screen.
- **Rules and edge cases:**
  - 1. Remaining time is recomputed from the stored `endsAt` (`remainingSeconds(state, now)`), which is why a reload or a sleep does not drift the timer.
  - 2. The timer state is one record; the home page and the nav chip read the same record, so they cannot disagree.
  - 3. A device clock change backwards or forwards is detected and the timer reports the discrepancy instead of silently jumping.
  - 4. The cycle is focus, short break, then a long break after `cyclesPerLongBreak`, and `autoBreak` decides whether a break starts by itself.
  - 5. A completed focus block is recorded with its planned and actual minutes, so a study-time claim is measurable rather than asserted.
  - 6. Time spent in a focus session attaches to the page or deck it was started from (LRN-006), and the attribution is one field, not a second timer.
  - 7. A focus session that is abandoned records the elapsed time and says it was abandoned, rather than counting as complete.
  - 8. Soundscapes (`focus-soundscape.ts`) and focus lock (`focus-lock.ts`) are optional and off by default; a lock that blocks other apps is a platform permission and is stated before it is used.
  - 9. A test moves the clock forward past `endsAt` and asserts the timer reports completion exactly once.
  - 10. A test opens two surfaces and asserts both read the same remaining time.
- **Data:** the focus timer state row (`[~]` existing), plus per-block records (`new`).
- **API and events:** none public. Events `focus.block.completed`.
- **UI:** the timer on the home page, the nav chip and the page header.
- **Repo placement:** `packages/core/src/focus-timer/index.ts` (`[~]` exists), `focus-lock.ts`, `focus-soundscape.ts` (`[~]`), tests (`new`).
- **Dependencies:** LRN-006, STA-001.
- **Acceptance:**
  - [ ] Remaining time is recomputed from `endsAt`.
  - [ ] Two surfaces show the same time.
  - [ ] A clock change is reported, not absorbed.
  - [ ] A completed block records planned and actual minutes.
  - [ ] An abandoned session is labeled abandoned.
- **Test plan:** a clock-jump test; a two-surface test; an abandon test; a long-break cadence test.
- **Sources:** our design; the wall-clock design and the cycle structure are stated in the timer module header.
- **Baseline:** `[~]` the timer engine, lock and soundscape exist; the attribution and the block records do not.
- **Arabic and RTL:** Times use the reader's locale; the nav chip mirrors.

### CLD-005 Circadian alertness informs when to study, and never scolds

- **Parent / sub-features:** root of 10.15 timing. Children CLD-005.1 (curve), CLD-005.2 (wording).
- **What it does:** The app shows the learner's typical alertness curve for the day and suggests study windows, and it never marks a learner as failing for studying at a low-alertness hour.
- **Rules and edge cases:**
  - 1. The curve comes from `packages/core/src/circadian/alertness.ts`, and the screen states that it is a typical pattern, not a measurement of the learner that day.
  - 2. The suggestion is a window, offered once per day, and declining is remembered.
  - 3. A learner's own history of successful sessions overrides the generic curve where the two disagree, and the screen says which one it used.
  - 4. Nothing is scheduled or graded on alertness; a review at a bad hour counts exactly the same.
  - 5. The curve is computed in the learner's timezone and follows the day boundary rule (STA-002 rule 1).
  - 6. A learner with no history sees no curve, only the generic one labeled as generic.
  - 7. The wording never says a learner "should have" studied earlier, and a test reviews the copy for that phrasing.
  - 8. The suggestion links to a focus session (CLD-004) rather than starting one without a click.
  - 9. A test pins the curve for a fixed timezone and a fixed date, including a daylight-saving transition day.
  - 10. The curve is excluded from any shared or public surface, because it describes a person's habits.
- **Data:** reads session history; no new table.
- **API and events:** `GET /api/study/alertness` (`new`). Events none.
- **UI:** the alertness strip on the home page.
- **Repo placement:** `packages/core/src/circadian/alertness.ts` (`[~]`), tests (`new`).
- **Dependencies:** CLD-004, STA-002, STA-001.
- **Acceptance:**
  - [ ] The screen says the curve is typical, not measured.
  - [ ] Own history overrides the generic curve and the screen says so.
  - [ ] Nothing is graded on alertness.
  - [ ] No-history learners see a curve labeled generic.
  - [ ] A DST day is pinned by a test.
- **Test plan:** a fixed-date curve test including a DST transition; a no-history test; a copy review.
- **Sources:** our design; `alertness.ts` is read in the tree.
- **Baseline:** `[~]` the alertness module exists; no screen uses it.
- **Arabic and RTL:** The strip mirrors; hours use the reader's locale and the day boundary is named in the reader's language.
