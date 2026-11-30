# 56.2 Collaborative scripts handler

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/collaborative/route.ts` (99 lines, read in full). The browser studio component is owned by `../25-platform-specific/193-web-studios-j.md`; this file covers only the API handler, which no existing entry describes.

### RTS-103 /api/collaborative: scenarios and the discriminated-union action contract

- **Parent / sub-features:** area 56 dialogic studio handlers. Children RTS-104.
- **What it does:** The handler serves the Collaborative Scripts and Transactive Discourse Studio (King's ASK to THINK guided reciprocal questioning, Weinberger and Fischer CSCL macro-scripts, Berkowitz and Gibbs transactive discourse analysis): GET returns the canonical scenarios, POST runs one of three actions.
- **Rules and edge cases:**
  1. POST validates against a Zod discriminated union on `action` with exactly three members: `evaluate` (requires a full `DiscourseSubmissionSchema` submission), `partner` (scenarioId, learnerTurnText, turnIndex defaulting to 0), and `deck` (scenarioId, ceiBaseline 0 to 100 defaulting to 85).
  2. Unlike RTS-101 there is no default action: a body without a recognized `action` literal fails schema validation with a 400.
  3. GET returns `{ ok: true, scenarios: CANONICAL_COLLABORATIVE_SCENARIOS }` (the `ok` envelope, not the `success` envelope the RTS handlers use).
  4. Every action resolves its scenario with `find(id) ?? scenarios[0]`: an unknown id falls back to the first scenario without an error.
  5. `evaluate` returns `{ ok, scenarioTitle, evaluation }` from `evaluateCollaborativeDiscourse`; `partner` returns `{ ok, peerTurn }` from `generateCollaborativePeerTurn(scenario, learnerTurnText, turnIndex)`.
  6. All computation lives in `@learning-hub/core`; the handler is runtime-neutral and thin.
- **Data:** `CANONICAL_COLLABORATIVE_SCENARIOS`, `DiscourseSubmission`.
- **API and events:** `GET` and `POST /api/collaborative`.
- **UI:** none directly; consumed by `CollaborativeScriptsStudio` (folder 25, file 193).
- **Repo placement:** `apps/web/src/server/handlers/collaborative/route.ts` (union schema lines 21 to 37, GET lines 39 to 44, POST lines 46 to 98).
- **Dependencies:** RTS-104; `@learning-hub/core`; folder 25 file 193 (component owner).
- **Acceptance:**
  - [ ] A POST with an unknown action literal is a schema 400.
  - [ ] An unknown scenarioId falls back to the first scenario in all three actions.
  - [ ] `partner` without turnIndex uses 0.
- **Test plan:** handler tests over the union branches and the scenario fallback.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/collaborative/route.ts` (read in full).
- **Baseline:** [x] implemented: the handler ships.
- **Arabic and RTL:** scenario text and learner turns keep their own script.

### RTS-104 The deck action's synthetic submission and baseline override

- **Parent / sub-features:** RTS-103. Children: none.
- **What it does:** The `deck` action cannot evaluate a real session (none is submitted), so it builds a fixed dummy submission, evaluates that, then overwrites the resulting Collaborative Edge Index with the caller's `ceiBaseline` before generating the FSRS-6 deck.
- **Rules and edge cases:**
  1. The dummy submission is hardcoded: one learner turn with role `synthesizer`, speech act `transactive_synthesis`, fixed position, synthesis and transfer strings. Its purpose is only to produce a structurally valid evaluation.
  2. After evaluation the handler sets `evaluation.cei = body.ceiBaseline`, so the deck's calibration reflects the caller-supplied baseline (default 85), not the dummy's computed CEI.
  3. The response is `{ ok: true, deck }`; the evaluation itself is not returned.
  4. This means `deck` output depends on the scenario, the ceiBaseline, and the current dummy constants; it is a calibrated-template generator, not a report of any real learner work, and callers must not present it as one.
  5. `evaluate` and `partner` never touch the dummy path.
- **Data:** the `DiscourseSubmission` dummy; the evaluation with the overridden CEI.
- **API and events:** `POST /api/collaborative` action `deck`.
- **UI:** none directly.
- **Repo placement:** `apps/web/src/server/handlers/collaborative/route.ts` (deck branch lines 72 to 98, dummy lines 76 to 91, override line 93).
- **Dependencies:** RTS-103.
- **Acceptance:**
  - [ ] The returned deck reflects the requested ceiBaseline, not the dummy's computed CEI.
  - [ ] The response carries no evaluation object.
- **Test plan:** handler test asserting the CEI override propagates into the deck.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/collaborative/route.ts` (read in full).
- **Baseline:** [x] implemented: the deck action ships.
- **Arabic and RTL:** deck prompts keep the scenario's script.
