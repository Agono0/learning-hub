# 29.08 Scheduling and review integration

**Status:** reachable - `packages/core/src/categorization/categorization-fsrs.ts` exists and the import graph reaches it; `packages/core/tests/categorization-fsrs.test.ts` imports it; not driven in a browser.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/prototype-exemplar/study-plan.ts`, the engine's deck synthesis and `packages/core/src/categorization/categorization-fsrs.ts`.

### CAT-801 Mastery needs two sessions and a recent score of eighty

- **Parent / sub-features:** area 29. Children CAT-802 (frontier), CAT-803 (ladder).
- **What it does:** A set counts as mastered when the learner has completed at least two sessions on it and the latest session's accuracy is at least eighty percent.
- **Rules and edge cases:**
  - 1. Both conditions must hold. One excellent session is not mastery, and two poor sessions are not either.
  - 2. The check uses the latest session's accuracy, not the best, so a decline can unmaster a set.
  - 3. Ties on the completion timestamp break to the lower-accuracy session, which is the conservative choice and keeps the result deterministic.
  - 4. Both thresholds are planner options with defaults of two sessions and eighty percent.
  - 5. The mastery flag is reported per set in the plan's summaries, so a learner can see why a set is or is not mastered.
  - 6. Nothing else in the product reads the flag: it drives the planner and no other surface.
- **Data:** the plan's per-set summaries.
- **API and events:** the plan action.
- **UI:** the schedule panel.
- **Repo placement:** the planner's history summary.
- **Dependencies:** CAT-808.
- **Acceptance:**
  - [ ] One session at ninety-five percent is not mastered.
  - [ ] Two sessions with the latest at eighty percent is mastered.
  - [ ] Two sessions with the latest at seventy-nine percent is not mastered.
- **Test plan:** planner tests at each boundary.
- **Sources:** repo verified at e248f30: the summary function and its defaults.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-802 The frontier is the first set that is not mastered

- **Parent / sub-features:** CAT-801.
- **What it does:** The planner picks the first unmastered set in canonical order as the learner's frontier, and schedules one frontier block on every day of the horizon.
- **Rules and edge cases:**
  - 1. Canonical order is the served set order, so the frontier advances through the corpus in teaching sequence.
  - 2. Only one set is the frontier at a time, so the learner works one new set and refreshes the rest.
  - 3. When every set is mastered, the plan carries no frontier and says so in a note, and the schedule becomes refreshes only.
  - 4. The frontier block's trials are the most model-diagnostic ones for that set, capped by the frontier trial option, default six.
  - 5. The frontier keeps its slot every day even when the daily budget is full, which is what makes progress on new material non-negotiable.
  - 6. A session on a set the planner does not know is skipped and reported in a note rather than silently counted.
- **Data:** the plan's frontier id.
- **API and events:** the plan action.
- **UI:** the schedule panel.
- **Repo placement:** the planner.
- **Dependencies:** CAT-102.
- **Acceptance:**
  - [ ] The frontier is the first unmastered set in canonical order.
  - [ ] Every horizon day carries one frontier block while a frontier exists.
  - [ ] An unknown set id produces a note and is not counted.
- **Test plan:** planner tests on an empty history and on a history with an unknown set.
- **Sources:** repo verified at e248f30: the frontier selection.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-803 Refreshes follow an expanding ladder from the last session

- **Parent / sub-features:** CAT-801, CAT-804.
- **What it does:** Each mastered set gets refresh blocks one, three, seven and fourteen days after its last completed session, and each refresh is a retrieval block rather than a re-reading block.
- **Rules and edge cases:**
  - 1. The ladder is an option with the default of one, three, seven and fourteen days.
  - 2. The anchor is the set's last completed session, not the plan's start, so the ladder moves as the learner practises.
  - 3. A ladder step that already elapsed before the plan's first day is skipped rather than scheduled in the past.
  - 4. Ladder steps beyond the horizon are dropped, and the cutoff is only sound because the ladder is sorted ascending.
  - 5. Duplicate intervals are removed before use, so a caller cannot double-schedule a day.
  - 6. Each refresh block carries its ordinal and its interval, which is what the rationale text quotes.
- **Data:** the plan's days and blocks.
- **API and events:** the plan action.
- **UI:** the schedule panel.
- **Repo placement:** the planner's due-refresh computation.
- **Dependencies:** CAT-804.
- **Acceptance:**
  - [ ] A set last practised on day zero gets refreshes on days one, three, seven and fourteen.
  - [ ] An elapsed ladder step is not scheduled in the past.
  - [ ] A duplicated interval produces one block.
- **Test plan:** planner tests on a fixed history and a fixed planning instant.
- **Sources:** repo verified at e248f30: the ladder computation.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-804 Four blocks a day, and overflow defers instead of vanishing

- **Parent / sub-features:** CAT-803, CAT-805.
- **What it does:** A day holds at most four blocks by default. The frontier keeps its slot, and a refresh that does not fit moves to the next day, or is reported in a note when it would fall past the horizon.
- **Rules and edge cases:**
  - 1. The budget is an option between one and eight, defaulting to four.
  - 2. Overflow is deferred to the following day's queue rather than dropped, so a busy day shifts work rather than losing it.
  - 3. A deferral past the last day produces a note naming the set, which is the honest report that the work resurfaced later.
  - 4. The frontier block is added before refreshes, so the budget can never squeeze out new material.
  - 5. Deferred refreshes are appended to the next day's queue and re-sorted, so ordering stays deterministic.
  - 6. The budget applies per day and not per week, so a horizon of ten days can hold up to forty blocks.
- **Data:** the plan's notes.
- **API and events:** the plan action.
- **UI:** the schedule panel.
- **Repo placement:** the planner's day materialization.
- **Dependencies:** CAT-807.
- **Acceptance:**
  - [ ] A day never holds more blocks than the budget.
  - [ ] A deferred refresh appears on the next day.
  - [ ] A refresh pushed past the horizon appears in the notes.
- **Test plan:** planner tests with a full budget and many due refreshes.
- **Sources:** repo verified at e248f30: the budget loop.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the notes are translated strings.

### CAT-805 No two consecutive blocks come from the same set

- **Parent / sub-features:** CAT-804.
- **What it does:** Within a day, blocks are ordered so that consecutive blocks come from different category sets, which is the interleaving rule the planner is built on.
- **Rules and edge cases:**
  - 1. The ordering is a stable greedy pass over the set-id-sorted pool: it always picks the smallest candidate whose set differs from the previous pick.
  - 2. When only one set remains, adjacency is unavoidable and the block is placed rather than dropped.
  - 3. The rule is applied per day, so interleaving is a within-day property.
  - 4. Because the pool is sorted by set id and kind, the same input produces the same order.
  - 5. The frontier and a refresh of the same set can appear on one day, and the greedy pass separates them with a block from another set when one exists.
  - 6. Interleaving changes the order of blocks and never their number.
- **Data:** the block order per day.
- **API and events:** the plan action.
- **UI:** the schedule panel.
- **Repo placement:** the interleaving helper.
- **Dependencies:** CAT-803.
- **Acceptance:**
  - [ ] Two blocks from different sets are not adjacent when a third set is available.
  - [ ] The number of blocks is unchanged by interleaving.
  - [ ] The order is identical across two runs on the same input.
- **Test plan:** planner tests on a day with three sets.
- **Sources:** repo verified at e248f30: the interleaving helper.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-806 A day with no blocks is a rest day, not a gap to fill

- **Parent / sub-features:** CAT-805.
- **What it does:** Days without blocks are reported as rest days in the plan's notes when there is no frontier, and the planner never backfills them with extra work.
- **Rules and edge cases:**
  - 1. The rest-day note appears only when no frontier exists, because a frontier fills every day.
  - 2. The note states that spacing needs gaps and that the days should not be filled.
  - 3. Rest days are real output, not an omission: the day still appears in the plan with an empty block list.
  - 4. The count of rest days is computed inside the horizon, not from the learner's history.
  - 5. Nothing in the interface prevents a learner from practising on a rest day; the plan simply does not ask for it.
  - 6. The note's wording is fixed and translated, so no generated text reaches the learner.
- **Data:** the plan's notes and empty days.
- **API and events:** the plan action.
- **UI:** the schedule panel.
- **Repo placement:** the planner's day loop.
- **Dependencies:** CAT-804.
- **Acceptance:**
  - [ ] A day with no blocks appears in the plan with an empty list.
  - [ ] The rest-day note appears when every set is mastered.
  - [ ] No rest day is backfilled.
- **Test plan:** planner tests with a mastered corpus.
- **Sources:** repo verified at e248f30: the rest-day accounting.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the note is a translated string.

### CAT-807 The horizon is ten days, and the panel says seven

- **Parent / sub-features:** CAT-804.
- **What it does:** The planner's default horizon is ten days, while the studio's schedule panel is titled as the next seven days. The two figures do not match.
- **Rules and edge cases:**
  - 1. The planner option defaults to ten days, with a permitted range of one to thirty.
  - 2. The panel title in the studio names seven days, which suggests the interface expects a seven-day schedule.
  - 3. The handler passes the schedule options through, so a client that sends nothing gets ten days rendered under a seven-day title.
  - 4. The mismatch is a presentation inconsistency, not a calculation error: the plan is correct for whatever horizon it was given.
  - 5. A client can send a horizon of seven to match the title, and nothing in the handler forbids it.
  - 6. This is recorded so that a reader does not assume the title is authoritative about the plan's length.
- **Data:** the horizon option.
- **API and events:** the plan action.
- **UI:** the schedule panel title.
- **Repo placement:** the planner's options and the studio's panel.
- **Dependencies:** CAT-808.
- **Acceptance:**
  - [ ] The default horizon is ten days.
  - [ ] The panel title names seven days.
  - [ ] A requested horizon of seven is honoured.
- **Test plan:** planner test on the default and a handler test with an explicit horizon.
- **Sources:** repo verified at e248f30: the options default and the panel title.
- **Baseline:** `[x]` resolved: the schedule panel title and the planner request both read one constant, `SCHEDULE_HORIZON_DAYS` (7), and the title is a translated plural string.
- **Arabic and RTL:** the title is a translated string.

### CAT-808 The deck is four cards with stability scaled by the index

- **Parent / sub-features:** CAT-807, CAT-809.
- **What it does:** The engine synthesises a four-card review deck from a session: one card each for the typicality gradient, prototype abstraction, exemplar exceptions and attention strategy, with stability and difficulty scaled by the session's composite index.
- **Rules and edge cases:**
  - 1. Stability runs from four days at an index of zero to eight days at an index of one hundred.
  - 2. Difficulty runs inversely, from 6.5 at a zero index down to 4.0 at one hundred.
  - 3. The prototype abstraction card gets fifteen percent more stability and ten percent less difficulty than the base, because prototypes are the easiest thing to retain.
  - 4. The card fronts name the set and the most and least typical members by normative typicality, falling back to generic wording when a set has no norms.
  - 5. The deck action builds a neutral evaluation and overrides only the index, so a deck can be produced without a session.
  - 6. The four card texts are fixed templates, so no generated text reaches the learner.
- **Data:** the deck, not stored.
- **API and events:** the deck action.
- **UI:** the FSRS review deck panel.
- **Repo placement:** the engine's deck synthesis.
- **Dependencies:** CAT-809.
- **Acceptance:**
  - [ ] A deck has four cards with the four stated types.
  - [ ] A zero index gives four days stability and 6.5 difficulty.
  - [ ] The abstraction card's stability is fifteen percent above the base.
- **Test plan:** unit tests on the deck at index zero and one hundred.
- **Sources:** repo verified at e248f30: the deck synthesis function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** card text is English content.

### CAT-809 The module tree's deck adds two card types and a calibrated scale

- **Parent / sub-features:** CAT-808.
- **What it does:** The categorization FSRS module offers a richer deck: six card types including boundary fuzziness and dual-system arbitration, a stability and difficulty calibration with a retrievability target, and a deck summary.
- **Rules and edge cases:**
  - 1. The six card types are prototype abstraction, exemplar exception, typicality gradient, attention strategy, boundary fuzziness and dual-system arbitration.
  - 2. Difficulty is on the one-to-ten scale the flashcard schema enforces, and the retrievability target defaults to 0.9 with a permitted range of 0.7 to 0.99.
  - 3. Calibration takes card type, typicality, fuzziness, the session index and an exception flag, and the documented ranges are nine to fourteen days stability with difficulty 2.0 to 3.5 for typical crisp items, and 2.0 to 4.5 days with difficulty 6.5 to 9.0 for borderline or exception items.
  - 4. The deck record carries a deck id, a generation instant, a card count and a summary with mean stability, mean difficulty and the hardest card.
  - 5. The module is exported from the categorization barrel and is not called by the studio's handler, so the studio shows the engine's simpler four-card deck.
  - 6. The two decks can therefore disagree about a card's parameters, and a consumer must not mix them.
- **Data:** the enhanced deck record.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** `packages/core/src/categorization/categorization-fsrs.ts`.
- **Dependencies:** CAT-808.
- **Acceptance:**
  - [ ] Six card types are declared.
  - [ ] Difficulty stays within one to ten.
  - [ ] The studio's deck has four cards, not six.
- **Test plan:** unit tests on the calibration bounds and the deck summary.
- **Sources:** repo verified at e248f30: the module's schemas and calibration function.
- **Baseline:** `[x]` implemented: `deck` with `enhanced: true` returns the six-card calibrated deck next to the four-card one; the two are not mixed.
- **Arabic and RTL:** card text is English content.
