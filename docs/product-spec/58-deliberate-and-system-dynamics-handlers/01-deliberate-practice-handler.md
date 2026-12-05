# 58.1 Deliberate practice handler

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/deliberate/route.ts` (about 200 lines, read in full). The browser studio component is owned by `../25-platform-specific/200-web-components-o.md`; this file covers only the API handler, which no existing entry describes.

### DLP-101 /api/deliberate: suite catalog and the zpd, taxonomy and effort actions

- **Parent / sub-features:** area 58 deliberate and system dynamics handlers. Children DLP-102..104.
- **What it does:** The handler mirrors the engine operations of the Deliberate Practice and Progressive Error Recovery Studio for headless hosts (MCP, CLI, server): GET returns the calibrated suite catalog, and POST runs one of four discriminated actions grounded in Ericsson's deliberate practice paradigm, the ZPD frontier, VanLehn's bug taxonomy and Keith and Frese's error management training.
- **Rules and edge cases:**
  1. POST validates against a Zod discriminated union on `action` (`zpd`, `taxonomy`, `effort`, `cards`); there is no default action, so an unrecognized literal is a schema 400.
  2. `zpd` computes the ZPD frontier from `recentResults` sliced to the LAST 5 attempts (the engine's rolling window; up to 100 accepted) plus `currentTier`, one of foundational, intermediate, advanced, frontier_stretch. The optimal deliberate zone holds recent success in 0.65 to 0.85.
  3. `taxonomy` breaks down up to 500 recorded error classes, each one of the four VanLehn bug classes: misconception, procedural_lapse, boundary_oversight, attentional_slip.
  4. `effort` computes the Deliberate Effort Index D = FocusedReps x (1 + 0.45 x DeficitTargetingRate) x (1 + 0.35 x ImpasseRepairRate) from totalReps, targetedDeficitReps and impasseRepairsCompleted (each 0 to 100,000) plus the mastery grade.
  5. GET returns `{ ok: true, suites: CALIBRATED_DELIBERATE_SUITES }`, the drills plus impasse checkpoints catalog.
  6. The handler is runtime-neutral (rule 2) and thin: every computation is in `@learning-hub/core/deliberate`.
- **Data:** `CALIBRATED_DELIBERATE_SUITES`, `ZPDFrontierState`, `ErrorTaxonomyBreakdown`, `DeliberateEffortMetrics`.
- **API and events:** `GET` and `POST /api/deliberate`.
- **UI:** none directly; mirrors `DeliberatePracticeStudio` (folder 25, file 200).
- **Repo placement:** `apps/web/src/server/handlers/deliberate/route.ts` (union schema lines 62 to 89, GET lines 122 to 127, POST dispatch lines 129 to 163).
- **Dependencies:** DLP-102; `@learning-hub/core/deliberate`; folder 25 file 200 (component owner).
- **Acceptance:**
  - [ ] `zpd` with more than 5 results uses only the last 5.
  - [ ] A POST without a recognized action literal is a schema 400.
  - [ ] An invalid bug class in `taxonomy` is rejected, not coerced.
- **Test plan:** handler tests over each union branch and the 5-attempt slice.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/deliberate/route.ts` (read in full).
- **Baseline:** [x] implemented: the handler ships.
- **Arabic and RTL:** drill prompts and feedback keep their own script.

### DLP-102 The cards action's byte-identical micro-repair deck contract

- **Parent / sub-features:** DLP-101. Children: none.
- **What it does:** The `cards` action returns the FSRS-6 micro-repair deck for a suite, built by the handler itself with the explicit contract that the result is byte-identical to what the studio's own builder renders, so API and in-browser manual mode can never diverge.
- **Rules and edge cases:**
  1. One card is generated per WRONG (bug-classed) drill option across every drill of the suite; correct options never produce cards.
  2. Card id is `fsrs_{suiteId}_{drillId}_{optionId}`; prompt is the drill prompt prefixed with `[{suite title} - Deliberate Impasse]`; the back pairs the identified bug with its diagnostic and the schema-repair instruction (falling back to the drill's expected key insight).
  3. Every card carries the fixed Keith and Frese EMT reframing mnemonic ("Errors are information! The error exposes the exact boundary of your schema.").
  4. `repairedImpasseCount > 0` flips the whole deck to the repaired-stability tier: recommended stability multiplier 1.35, otherwise 0.8. The flag is all-or-nothing for the deck.
  5. An unknown `suiteId` is the handler's only explicit error: `ApiError(404)`. The suite lookup is a direct record access (`CALIBRATED_DELIBERATE_SUITES[suiteId]`).
  6. The builder function `buildMicroRepairCards` lives in the handler file, not in core, and its comment states the byte-identical contract with the studio.
- **Data:** `FSRSMicroRepairCard`; the suite's drills, options and bug classes.
- **API and events:** `POST /api/deliberate` action `cards`.
- **UI:** none directly; the studio renders the same contract.
- **Repo placement:** `apps/web/src/server/handlers/deliberate/route.ts` (builder lines 91 to 120, cards branch lines 155 to 163, multiplier line 114).
- **Dependencies:** DLP-101.
- **Acceptance:**
  - [ ] Any repaired impasse flips every card to the 1.35 multiplier.
  - [ ] An unknown suiteId answers 404.
  - [ ] Correct drill options produce no cards.
- **Test plan:** handler test comparing the API deck against the studio builder output for one suite.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/deliberate/route.ts` (read in full).
- **Baseline:** [x] implemented: the cards action ships.
- **Arabic and RTL:** card prompts keep the drill's script.
