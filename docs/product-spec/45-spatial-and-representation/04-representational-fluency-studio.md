# 45.04 Representational fluency studio: modalities, translation and scoring

**Status:** reachable - `apps/web/app/representations/page.tsx` exists and the import graph reaches it; `packages/core/tests/representational-fluency-engine.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`, code read at `main` 3f6964447995e8a7b70dfbe5e2dd07ff91421b29. Template: `../00-entry-template.md`. The route `/representations` renders one client studio. It has no API route and no table. Everything lives in the page's memory and is lost on reload or when another problem is selected. The idea that a card can carry a second representation is in 10-learning-integration/16-explanation-and-representation.md (ELB-004); this file covers the separate studio that teaches the skill of moving between representations. Numbers marked "by calculation" were worked out from the code, not run.

### SPR-401 Problem bank and the five representation modalities

- **Parent / sub-features:** none in this folder; children SPR-402, SPR-403 share the studio
- **What it does:** The user picks one of four worked problems and views it in five representations: formal symbols, code, geometric picture, a physical analogy and a verbal story. The first tab shows two representations side by side, with a key-element list and what each one makes easy and hard to see, so the user compares how the same idea looks in each.
- **Rules and edge cases:**
  1. The modalities are `symbolic_formal`, `computational_code`, `visual_geometric`, `concrete_physical`, `verbal_narrative`. `CANONICAL_MODALITY_CATALOG` gives each a label, an equivalent in the Lesh translation model, a primary strength and a typical misconception.
  2. The problems are `shannon_information_entropy` (information theory), `kalman_filter_state_estimation` (state estimation), `fourier_transform_duality` (signal processing) and `backpropagation_autodiff` (deep learning). Each holds one artifact per modality (title, content, key elements, affordance, limitation), a core invariance principle, three translation challenges and a closing synthesis text.
  3. The studio opens on Shannon with symbolic as the primary view and concrete physical as the secondary view. The "explored" counter starts at 2 of 5 and adds a modality the first time it is chosen in either slot.
  4. A toggle switches between "Side-by-Side Dual View" and "Single Modality View".
  5. Selecting another problem resets everything: the view, both modality slots, the explored list, answers, latencies and the copy state.
  6. An unknown problem id falls back to the first problem.
  7. The problem bank is code, not data. A user cannot add a problem, and no field in the bank is localized.
- **Data:** none stored. `RepresentationalProblem` and `ModalityArtifact` are zod schemas in the engine.
- **API and events:** none.
- **UI:** problem tabs, three view tabs (multimodal explorer, translation crucible, FSRS deck), the "n/5 Explored" badge, the two-column artifact panels and the synthesis block.
- **Repo placement:** `packages/core/src/representation/representational-fluency-engine.ts` (exported through `packages/core/src/representation/index.ts` and `packages/core/src/representation.ts`), `apps/web/src/components/RepresentationalFluencyStudio.tsx`, `apps/web/app/representations/page.tsx`, `apps/web/src/ui/RepresentationalFluencyHUD.tsx`, tests `packages/core/tests/representational-fluency-engine.test.ts` and `apps/web/tests/representational-fluency-integration.test.ts` (exist, contents not read).
- **Dependencies:** none beyond core.
- **Acceptance:**
  - [ ] Four problems exist and each has an artifact for all five modalities.
  - [ ] Opening the page shows 2 of 5 modalities explored.
  - [ ] Choosing a third modality moves the counter to 3, choosing it again keeps 3.
  - [ ] Switching problem resets the counter to 2 and clears answers.
- **Test plan:** a schema test over the whole bank; a component test for the counter and the reset; manual pass through the four problems.
- **Sources:** `packages/core/src/representation/representational-fluency-engine.ts`, `apps/web/src/components/RepresentationalFluencyStudio.tsx`, `apps/web/app/representations/page.tsx` (read, verified).
- **Baseline:** [x] engine and studio.
- **Arabic and RTL:** the bank is English text with formulas and code. Code and formulas stay left to right inside a right-to-left page, and panels take the page direction.

### SPR-402 Translation crucible and the fluency score

- **Parent / sub-features:** SPR-401
- **What it does:** On the second tab the user answers translation challenges: given an element in one representation, pick the matching element in another. A banner shows a fluency index from 0 to 1 and a named tier, updated after every answer.
- **Rules and edge cases:**
  1. Each problem has three challenges, one per function in the DeFT framework (`complementary`, `constraining`, `constructing`), and each names a source modality, a target modality, a concreteness-fading step (`grounded_concrete`, `intermediate_visual`, `idealized_formal`) and the correct target element.
  2. A challenge can be answered once. A second click is ignored, and the chosen option stays marked.
  3. The latency of an answer is `max(1200 ms, now - last start)`. The clock restarts after each answer, when the tab opens and on a problem change.
  4. The latency list is seeded with 4200 ms, so the average is never empty and the first answer is averaged with a seed value.
  5. Gap: `1 - (0.6 * accuracy + 0.4 * min(1, explored / 5))`, rounded to three decimals, and 1.0 when there are no challenges.
  6. Coherence: `0.7 * accuracy + 0.3 * latencyFactor`, where `latencyFactor = clamp(1 - (avgLatency - 3000) / 15000, 0, 1)`.
  7. Fluency index: `0.35 * accuracy + 0.25 * diversity + 0.25 * coherence + 0.15 * (1 - gap)`, rounded to three decimals.
  8. AS-BUILT: accuracy is `correct answers / all three challenges of the problem`, not the answered ones, so an unanswered challenge counts as wrong. By calculation the opening state (2 modalities explored, nothing answered) scores about 0.19.
  9. Tiers: below 0.45 `unimodal_novice`, 0.45 to under 0.70 `bimodal_translator`, 0.70 to under 0.85 `multimodal_integrator`, 0.85 and above `polymath_fluent`. The source comments describe tiers by number of modalities, but the code uses the index only.
  10. A correct answer plays a higher tone and a medium haptic pulse, a wrong one a low tone and a heavy pulse.
- **Data:** none stored. `RepresentationalSessionMetrics` holds the live values.
- **API and events:** none.
- **UI:** challenge cards with the DeFT badge, the fading step in words, option buttons, the structural explanation and the isomorphism rule revealed after answering, disabled options once answered, and the HUD banner with the tier.
- **Repo placement:** `calculateRepresentationalCoordinationGap`, `calculateCrossModalCoherenceScore`, `calculateRepresentationalFluencyIndex`, `evaluateRepresentationalFluencyTier` in the engine file, `apps/web/src/components/RepresentationalFluencyStudio.tsx`, `apps/web/src/ui/RepresentationalFluencyHUD.tsx`.
- **Dependencies:** SPR-401.
- **Acceptance:**
  - [ ] Three of three correct with five modalities explored and a 3000 ms average gives index 1.0 and `polymath_fluent`.
  - [ ] Zero challenges gives gap 1.0 and coherence 0.
  - [ ] A second click on an answered challenge changes nothing.
  - [ ] An index of 0.449 is `unimodal_novice` and 0.45 is `bimodal_translator`.
- **Test plan:** unit tests for each formula and tier edge; a component test that answers one challenge and checks the seeded average (4200 and the new latency).
- **Sources:** `packages/core/src/representation/representational-fluency-engine.ts`, `apps/web/src/components/RepresentationalFluencyStudio.tsx` (read, verified).
- **Baseline:** [x] formulas and UI; [~] the 4200 ms seed and the fixed denominator are choices to review.
- **Arabic and RTL:** option buttons hold English or formula text. Numbers in the banner are Latin digits in the code read.

### SPR-403 Translation deck: copy, no scheduling

- **Parent / sub-features:** SPR-401
- **What it does:** The third tab lists one flashcard per translation challenge for the open problem and offers a "copy" button that puts the whole deck on the clipboard as plain text. The user can paste it into a card editor by hand.
- **Rules and edge cases:**
  1. `generateFSRSTranslationDeck(problem)` returns one card per challenge with id `<problemId>_translation_card_<n>` (n from 1). That is three cards per problem.
  2. A card has a prompt (`[title] (source label, an arrow character, target label)` then the challenge), an answer (correct mapping and structural explanation), an isomorphism rule line (`Ainsworth DeFT (<function>): Connects <source Lesh term> to <target Lesh term>.`) and an affordance note.
  3. The copied text for each card is a line `Card n [source modality, an arrow character, target modality (function)]`, the prompt, the answer and the rule, and cards are joined by `---` lines.
  4. The copy needs `navigator.clipboard`. Without it, or when it rejects, nothing happens and no message is shown. On success the button shows a copied state for 2.5 seconds.
  5. AS-BUILT: the name says FSRS but the cards carry no stability, difficulty or due date, and nothing creates a card in the user's decks or calls the review engine.
- **Data:** none stored. `FSRSTranslationCard { id, problemTitle, sourceModality, targetModality, deftFunction, prompt, answer, isomorphismRule, cognitiveAffordanceNote }`.
- **API and events:** none. A future card-creation route is outside this entry.
- **UI:** the deck tab with the three cards and a copy button with a copied state.
- **Repo placement:** `generateFSRSTranslationDeck` in the engine file, `handleCopyDeck` in `apps/web/src/components/RepresentationalFluencyStudio.tsx`.
- **Dependencies:** SPR-401; card creation routes if the export is ever wired.
- **Acceptance:**
  - [ ] A problem with three challenges produces three cards with ids ending `_translation_card_1` to `_3`.
  - [ ] The copied text has two `---` separators for three cards.
  - [ ] With the clipboard missing, the button does not throw and no copied state shows.
  - [ ] Copying creates no card in any deck (AS-BUILT).
- **Test plan:** unit test on the generator; a component test with a stubbed clipboard that resolves and one that rejects.
- **Sources:** `packages/core/src/representation/representational-fluency-engine.ts`, `apps/web/src/components/RepresentationalFluencyStudio.tsx` (read, verified).
- **Baseline:** [~] generator and copy exist; no deck creation.
- **Arabic and RTL:** pasted text is plain text with an arrow character and Latin labels. It carries no direction marks, so a right-to-left editor decides how the lines are shown.
