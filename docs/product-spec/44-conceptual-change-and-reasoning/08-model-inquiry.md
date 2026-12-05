# 44.8 Model inquiry and Gedankenexperiment scoring (AS-BUILT)

**Status:** reachable - `apps/web/app/api/model-inquiry/route.ts` exists and the import graph reaches it; `packages/core/tests/model-inquiry-engine.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/model-inquiry/route.ts`, `apps/web/app/api/model-inquiry/route.ts` and `packages/core/src/model-inquiry/model-inquiry-engine.ts`. Numbers marked "measured" come from running the engine in a scratch vitest file that was not kept in the repo. Existing contract entries PLAT-1491, DISC-693, PLAT-1404 and PLAT-1367 cover structure only.

### RSN-171 Keyword scoring of free text can be gamed

- **Parent / sub-features:** RSN (model-inquiry). Children: RSN-172, RSN-173.
- **What it does:** three of the four component scores read learner prose. They check length and then look for fixed words.
- **Rules and edge cases:**
  1. Extreme case score: each selected case earns 0.5. A prediction longer than 10 characters adds 0.5 when it contains any of ten keywords (same, cancel, paradox, vacuum, erasure, zero, equal, heat, infinite, loop) as a substring, else 0.25. The total is divided by the number of cases in the scenario. Keywords are shared by all scenarios, whatever the topic.
  2. Substring matching means "same" matches "nonsame" and "heat" matches "wheat".
  3. Bridging score: no selection gives 0, an id not in the scenario gives 20, a valid id gives 50, plus 25 for an explanation of at least 20 characters and 25 more for one of nine anchor words (structure, anchor, symmetry, same, mass, filter, inversion, sieve, erasure).
  4. Model modification score: under 15 characters gives 0. Otherwise 40, plus 20 over 60 characters, plus 15 per canonical principle with any word of more than 4 characters found in the text, capped at +40.
  5. Measured on the Galileo scenario: selecting every extreme case with "the same thing happens here", the canonical step order, a valid bridge with "same structure of the mass anchor yes" and a hypothesis of padding plus the canonical principles scores 100 on all four parts, composite 100, tier `gedanken_theorist`.
  6. Nothing checks that the text matches the chosen case or analogy.
- **Data:** types `InquirySessionInput`, `InquiryEvaluation`; not stored.
- **API and events:** `POST /api/model-inquiry` with `action: 'evaluate'`.
- **UI:** the model-inquiry studio form.
- **Repo placement:** `calculateExtremeCaseScore`, `calculateBridgingAnalogyScore`, `calculateModelModificationScore`.
- **Dependencies:** PLAT-1491, DISC-693 (structure only).
- **Acceptance:**
  - [ ] Keywords match whole words and come from the scenario content.
  - [ ] A session of padding text does not reach the top tier.
  - [ ] A test pins the 10, 15, 20 and 60 character limits.
- **Test plan:** table tests per score; one adversarial session like the measured one.
- **Sources:** engine, `packages/core/tests/model-inquiry-engine.test.ts`, handler (read).
- **Baseline:** [~] shipped as a heuristic; labelled as scoring understanding.
- **Arabic and RTL:** keywords and anchor words are English only, so Arabic answers earn the length points but never the keyword points.

### RSN-172 Animation fidelity and unknown-id behavior

- **Parent / sub-features:** RSN-171. Children: none.
- **What it does:** scores the order of mental simulation steps and checks claimed contradictions, and shows how each entry point treats unknown ids.
- **Rules and edge cases:**
  1. Order score: each submitted step found in the scenario earns 1.0 at its canonical position, 0.6 when one place off and 0.2 otherwise. The sum is divided by the number of canonical steps and scaled to 60.
  2. Contradiction part: the number of strings in `identifiedContradictions` divided by the number of steps with a contradiction, capped at 1, scaled to 40. The strings are not compared to anything, so any five strings give the full 40. Measured: six repeats of the first step score 29.
  3. In `simulate`, the handler passes the contradictions that the chosen steps expose, so that path is computed, while `evaluate` takes the learner's claim.
  4. `perturb` and `simulate` return `valid: false` for an unknown scenario or case, in a 200 reply. `perturb` returns `contradictionRevealed: true` for every valid case.
  5. `evaluate` and `deck` use the first scenario (Galileo) when the id is unknown. Measured: `{ scenarioId: 'nope' }` returns an evaluation for `galileo_falling_bodies` with composite 0 and tier `folk_intuition`.
  6. GET with `?id=` returns 404 `Scenario not found`. The final "Unknown action" branch in POST is unreachable, because the Zod union rejects other actions first.
- **Data:** none stored; 5 scenarios in `content.ts`.
- **API and events:** `GET /api/model-inquiry`, `POST` actions perturb, simulate, evaluate, deck.
- **UI:** the studio calls each action in turn.
- **Repo placement:** `calculateAnimationFidelityScore`, `simulateMentalAnimation`, `perturbExtremeCase`, handler above.
- **Dependencies:** RSN-171.
- **Acceptance:**
  - [ ] Claimed contradictions are matched against the scenario's contradiction list.
  - [ ] An unknown scenario id returns 404 for every action.
  - [ ] Repeated step ids stop earning partial credit.
- **Test plan:** handler tests for each unknown id; engine tests for repeats and invented contradictions.
- **Sources:** handler, engine, `apps/web/tests/model-inquiry-studio-integration.test.ts` (listed; first two read).
- **Baseline:** [~] works; inconsistent unknown-id handling.
- **Arabic and RTL:** step text is English.

### RSN-173 Composite index, tiers and deck size

- **Parent / sub-features:** RSN-171. Children: none.
- **What it does:** blends the four scores, picks a tier, writes feedback and builds the review deck.
- **Rules and edge cases:**
  1. Composite = round(0.25 x extreme + 0.30 x animation + 0.25 x bridging + 0.20 x modification), clamped to 0 to 100.
  2. Tier edges: 85 `gedanken_theorist`, 65 `perturbation_analyst`, 40 `qualitative_mechanist`, else `folk_intuition`.
  3. Feedback pairs a strength at 70 or more with a blindspot and recommendation below 70. The model score has a recommendation but no blindspot.
  4. The deck has one card per scenario item, with stability 2.5 and the item's difficulty. The scenario sizes are 3, 2, 2, 2 and 2 items. When an evaluation is passed and its tier is not the top tier, a synthesis card with stability 2.0 and difficulty 5 is added. Measured: Galileo gives 3 cards for a top-tier session and 4 otherwise.
  5. The `deck` action passes no evaluation, so it never includes the synthesis card; `evaluate` always does the check.
  6. `fsrsCardCount` in the evaluation counts scenario items only, and is 3 for Galileo while the deck can hold 4.
- **Data:** type `GeneratedFSRSCard`; ids `fsrs_<scenarioId>_<n>`.
- **API and events:** `evaluation` and `deck` in the `evaluate` response.
- **UI:** the tier card and deck export.
- **Repo placement:** `calculateCompositeModelInquiryIndex`, `determineMaturityTier`, `generateModelInquiryFsrsDeck`.
- **Dependencies:** RSN-171, RSN-172.
- **Acceptance:**
  - [ ] `fsrsCardCount` equals the real deck length.
  - [ ] A test pins tier edges 40, 65 and 85.
  - [ ] The synthesis card is available from the `deck` action too, or the spec states it is not.
- **Test plan:** extend the existing scoring and deck tests with boundaries and the count mismatch.
- **Sources:** engine and engine test (read).
- **Baseline:** [x] formulas shipped and tested; the count field is [ ].
- **Arabic and RTL:** card text is English markdown.
