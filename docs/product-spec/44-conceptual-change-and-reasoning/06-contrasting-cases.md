# 44.6 Contrasting cases and invented metrics (AS-BUILT)

**Status:** reachable - `apps/web/app/api/contrasting/route.ts` exists and the import graph reaches it; `apps/web/tests/contrasting-route.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/contrasting/route.ts`, `apps/web/app/api/contrasting/route.ts` and `packages/core/src/contrasting/contrasting-engine.ts`. Numbers marked "measured" come from running the engine in a scratch vitest file that was not kept in the repo. Existing contract entries PLAT-1469, DISC-611 and PLAT-1447 cover structure only.

### RSN-151 Handler defaults score an empty request

- **Parent / sub-features:** RSN (contrasting). Children: RSN-152, RSN-153.
- **What it does:** `POST /api/contrasting` evaluates an invented metric against a case set. Every submission field has a default, so a body with no fields still returns an evaluation.
- **Rules and edge cases:**
  1. `action` is `evaluate_invention` (default) or `generate_deck`; `setId` defaults to `set-density-buoyancy`.
  2. An unknown `setId` silently falls back to the first set. The response echoes the set that was used in `setId`, but a caller that mistyped an id gets no error.
  3. When `submission` is absent, the handler builds one: the deep dimensions of the set, the variants in their declared order, `impasseEncountered` true, a stock formula sentence and a stock reflection sentence about heavy and light objects.
  4. When `submission` is present, its own `setId` is ignored. It is scored against the set chosen by the body `setId`, so a mismatched pair gives meaningless dimension results without an error.
  5. Measured on the density set: the all-defaults request scores FDRS 100, IMI 22, PFRI 100, CDTS 73 and band `differentiating_theorist`. The declared variant order is not the canonical ranking, so ranking accuracy is 0 and the high result comes from the stock text. Provenance: measured in the original authoring run; not independently re-verified in the later audit.
  6. `generate_deck` returns the deck object directly, without the `success` and `action` wrapper that `evaluate_invention` uses.
- **Data:** none stored; sets live in `content.ts` (5 sets).
- **API and events:** `GET /api/contrasting` returns `{ success, sets }`; `POST` as above.
- **UI:** `apps/web/app/contrasting/page.tsx` and the contrasting studio.
- **Repo placement:** handler above; re-export `apps/web/app/api/contrasting/route.ts`.
- **Dependencies:** PLAT-1469, DISC-611 (structure only).
- **Acceptance:**
  - [ ] An unknown `setId` returns 404 with the id.
  - [ ] A `submission.setId` that differs from the body `setId` returns 400.
  - [ ] A request with no learner input is rejected or marked as a demo, not scored as a learner result.
- **Test plan:** handler tests for empty body, unknown set and mismatched ids. `apps/web/tests/contrasting-studio-integration.test.ts` is the existing web test.
- **Sources:** the handler, engine, `packages/core/tests/contrasting-engine.test.ts` and `apps/web/tests/contrasting-studio-integration.test.ts` (listed; the first two read).
- **Baseline:** [~] works; the defaults hide input errors.
- **Arabic and RTL:** stock text and set content are English.

### RSN-152 FDRS, IMI, PFRI and CDTS formulas

- **Parent / sub-features:** RSN-151. Children: none.
- **What it does:** turns a learner's chosen dimensions, ranking, formula text and reflection into four scores and a four-band label.
- **Rules and edge cases:**
  1. FDRS = deep dimensions chosen divided by deep dimensions in the set, times 100, minus 25 for each superficial dimension chosen, rounded and clamped to 0 to 100. Selected ids are counted as sent, so duplicates inflate recall. Measured: the two deep ids sent twice give four matches on a 2-deep set and FDRS 100 after the clamp.
  2. Unknown dimension ids are neither deep nor superficial, so they cost nothing.
  3. Canonical order is the variants sorted by ascending `outcomeValue`. Ranking accuracy counts positions that match, divided by the number of variants in the set. An empty ranking gives 0.
  4. IMI = ranking accuracy x 0.7 plus a rigor bonus of up to 30. The bonus is 30 at 15 or more words in the formula description, and proportional below that, so word count is the only rigor test. An empty formula and ranking give 0.
  5. A productive impasse needs `impasseEncountered` and at least 30 characters of trimmed reflection. PFRI starts at 50, adds 35 for a productive impasse and 15 for FDRS of 60 or more, and caps at 100. Measured: no reflection and FDRS 100 gives 65.
  6. CDTS = round(0.35 x FDRS + 0.35 x IMI + 0.3 x PFRI), capped at 100. Bands: 85 or more `canonical_synthesizer`, 70 `differentiating_theorist`, 50 `proto_inventor`, else `superficial_observer`. Measured: the all-duplicate case with empty text scores CDTS 55, `proto_inventor`.
- **Data:** type `ContrastingEvaluation`.
- **API and events:** `evaluation` in the POST response.
- **UI:** the contrasting HUD shows the four scores and the band.
- **Repo placement:** `evaluateContrastingAttempt` in the engine.
- **Dependencies:** RSN-151.
- **Acceptance:**
  - [ ] Selected dimension ids are de-duplicated before scoring.
  - [ ] A test pins band edges 50, 70 and 85.
  - [ ] Formula rigor is not decided by word count alone, or the spec states that it is.
- **Test plan:** the four existing engine tests plus duplicates, empty text and boundary tests.
- **Sources:** engine file, `contrasting-engine.test.ts` (read).
- **Baseline:** [x] formulas shipped and tested at expert and weak cases; edge cases are [ ].
- **Arabic and RTL:** the 15-word count splits on whitespace, so Arabic text counts the same way; reflection length counts UTF-16 characters.

### RSN-153 Deck generation scales with CDTS

- **Parent / sub-features:** RSN-151. Children: none.
- **What it does:** turns an evaluation into four review cards with FSRS stability and difficulty set from the CDTS.
- **Rules and edge cases:**
  1. Base stability is 3.5 + 4.0 x CDTS/100 days, and base difficulty is 6.5 minus 2.5 x CDTS/100, each rounded to 1 decimal.
  2. The cards are `perceptual_differentiation`, `invariant_ratio`, `canonical_telling` and `transfer_application`, with ids `contrasting-card-<setId>-1` to `-4`.
  3. Stability multipliers are 1, 1.15, 1 and 1.3; difficulty offsets are 0, 0, minus 0.5 (floor 2.5) and minus 1.0 (floor 2.0).
  4. Measured: CDTS 0 gives stability/difficulty 3.5/6.5, 4/6.5, 3.5/6, 4.5/5.5; CDTS 100 gives 7.5/4, 8.6/4, 7.5/3.5, 9.8/3.
  5. The deck always has 4 cards, whatever the learner missed. Missed dimensions appear in the evaluation but do not shape the cards.
  6. The deck's `cdtsBaseline` is the evaluation's CDTS, which the handler computed from the same request, so a caller cannot supply a baseline there. `contrastingDeckInputSchema` allows an optional `cdtsBaseline`, but the handler does not use that schema.
- **Data:** type `CalibratedContrastingDeck`; not stored.
- **API and events:** `POST /api/contrasting` with `action: 'generate_deck'`.
- **UI:** the studio shows a deck export after an evaluation.
- **Repo placement:** `generateContrastingFSRSDeck` in the engine.
- **Dependencies:** RSN-152.
- **Acceptance:**
  - [ ] A deck request without a submission uses a supplied `cdtsBaseline`, or the unused schema is removed.
  - [ ] The test asserts the CDTS 0 and CDTS 100 parameter pairs above.
  - [ ] Cards for missed deep dimensions are added, or the spec states the fixed four.
- **Test plan:** extend the deck test with both corner values and a handler test for the unwrapped shape.
- **Sources:** engine file, `contrasting-engine.test.ts` (read).
- **Baseline:** [~] works; the baseline input is not wired.
- **Arabic and RTL:** card text is English.
