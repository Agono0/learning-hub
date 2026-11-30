# 56.1 Reciprocal teaching handler

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/reciprocal-teaching/route.ts` (85 lines, read in full). The browser studio component is owned by `../25-platform-specific/207-web-studios-q.md`; this file covers only the API handler, which no existing entry describes.

### RTS-101 /api/reciprocal-teaching: canonical passages and the action dispatch contract

- **Parent / sub-features:** area 56 dialogic studio handlers. Children RTS-102..103.
- **What it does:** The handler serves the Reciprocal Teaching and Dialogic Questioning Studio: GET returns the canonical multidisciplinary text passages and stems, and POST dispatches one of four session actions over those passages.
- **Rules and edge cases:**
  1. Runtime-neutral per AGENTS.md rule 2 (zero node:* imports) with Zod validation at the boundary (rule 5); every computation lives in `@learning-hub/core/reciprocal-teaching`.
  2. GET returns `{ success: true, passages: CANONICAL_TEXT_PASSAGES }`; no query parameters are read.
  3. POST validates against `ReciprocalActionSchema`: `action` is an enum of `evaluate_session`, `generate_peer_turn`, `classify_turn`, `generate_deck` and defaults to `evaluate_session` when omitted.
  4. `passageId` defaults to `passage-endosymbiosis`; an unknown id silently falls back to the first canonical passage rather than a 404.
  5. `turns` is an array of `DialogueTurnSchema` and defaults to empty, so an evaluation of zero turns is a valid request; `isResponsive` defaults to false.
  6. The response envelope is `{ success, action, passageId, ... }` for session actions; `generate_deck` is the exception and returns the deck object directly with no envelope.
- **Data:** `CANONICAL_TEXT_PASSAGES`, `DialogueTurnSchema`, `ReciprocalRoleEnum`.
- **API and events:** `GET` and `POST /api/reciprocal-teaching`.
- **UI:** none directly; consumed by `ReciprocalTeachingStudio` (folder 25, file 207).
- **Repo placement:** `apps/web/src/server/handlers/reciprocal-teaching/route.ts` (schema lines 27 to 37, GET lines 39 to 44, POST lines 46 to 84).
- **Dependencies:** RTS-102; `@learning-hub/core/reciprocal-teaching`; folder 25 file 207 (component owner).
- **Acceptance:**
  - [ ] A POST with no action field evaluates the session for the default passage.
  - [ ] An unknown passageId falls back to the first passage without an error.
  - [ ] GET needs no parameters and always returns the full passage list.
- **Test plan:** handler tests over the schema defaults and the passage fallback.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/reciprocal-teaching/route.ts` (read in full).
- **Baseline:** [x] implemented: the handler ships.
- **Arabic and RTL:** passage text and stems keep their own script; the contract is script-neutral.

### RTS-102 Session actions: evaluate, peer turn, classify and deck

- **Parent / sub-features:** RTS-101. Children: none.
- **What it does:** The four POST actions: score a dialogue session, generate the next Socratic peer turn, classify one turn's engagement, and export a calibrated FSRS-6 review deck.
- **Rules and edge cases:**
  1. `generate_peer_turn` calls `generatePeerDialogicTurn(passage, turns, preferredRole)`; `preferredRole` is optional and narrows the peer's reciprocal role when given.
  2. `classify_turn` calls `classifyICAPEngagement(turnText, isResponsive, previousTurn)`; a missing `turnText` becomes the empty string and still classifies.
  3. `generate_deck` runs `evaluateReciprocalSession` internally and feeds the evaluation to `generateReciprocalFSRSDeck`; the caller cannot supply a pre-computed evaluation.
  4. Default `evaluate_session` runs the same `evaluateReciprocalSession(turns, passage)` and returns the evaluation in the envelope.
  5. Action dispatch is an if-chain in fixed order (peer turn, classify, deck, default); the schema's enum makes any other value a 400 from Zod, so no explicit unknown-action branch exists.
  6. All four actions resolve the passage through the RTS-101 fallback before dispatch.
- **Data:** the session evaluation, peer turn, ICAP classification and FSRS-6 deck shapes from core.
- **API and events:** `POST /api/reciprocal-teaching`.
- **UI:** none directly.
- **Repo placement:** `apps/web/src/server/handlers/reciprocal-teaching/route.ts` (dispatch lines 51 to 81).
- **Dependencies:** RTS-101.
- **Acceptance:**
  - [ ] `classify_turn` without `turnText` returns a classification of the empty string.
  - [ ] `generate_deck` returns the bare deck object, not the envelope.
  - [ ] An invalid action value is rejected by the schema, never dispatched.
- **Test plan:** handler tests for each action with a canned passage and turn list.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/reciprocal-teaching/route.ts` (read in full).
- **Baseline:** [x] implemented: all four actions ship.
- **Arabic and RTL:** turn text keeps its own script.
