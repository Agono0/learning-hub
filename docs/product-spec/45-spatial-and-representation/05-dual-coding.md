# 45.05 Dual coding: analysis API, prompt heuristic, studio and card export

**Status:** reachable - `apps/web/app/api/cognitive/dual-coding/route.ts` exists and the import graph reaches it; `packages/core/tests/dual-coding-engine.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`, code read at `main` 3f6964447995e8a7b70dfbe5e2dd07ff91421b29. Template: `../00-entry-template.md`. Dual coding means holding a fact both as words and as an image. The idea of attaching a second representation to a card is in 10-learning-integration/16-explanation-and-representation.md (ELB-004). This file records what the shipped code does, and marks every difference as AS-BUILT. Numbers marked "by calculation" were worked out from the code, not run.

### SPR-501 Dual-coding analysis API and retention formula

- **Parent / sub-features:** SPR-502, SPR-503
- **What it does:** `/api/cognitive/dual-coding` takes a piece of card text, says whether it has a picture or diagram, and returns an estimate of how much a picture would help recall. The analyzer panel on the canvas page uses it to show verbal, visual and combined retention.
- **Rules and edge cases:**
  1. GET reads `cardId` and `text` from the query. Text defaults to `Concept definition`, and `hasImage` and `hasDiagram` are both false. The reply is `{ ok: true, analysis }`.
  2. POST takes JSON with `text` (at least 1 character), optional `cardId`, `hasImage`, `hasDiagram`, `verbalRetention` and `visualRetention` (each 0 to 1). Invalid bodies get a validation error. The handler sets no upper length on `text`; the analyzer component cuts GET text to 400 characters and POST text to 2000, and does not run on text shorter than 8 characters.
  3. `isDualCoded` is `hasImage || hasDiagram`.
  4. Verbal retention defaults to 0.7. Visual retention defaults to 0.8 when dual coded, else 0.
  5. Composite retention is `1 - max(0.001, (1 - verbal) * (1 - visual))`. Without an image the composite equals the verbal value (0.7) and the forgetting reduction factor is 1. By calculation, verbal 0.7 with visual 0.8 gives composite 0.94 and a factor of 5 (0.3 divided by 0.06).
  6. The floor 0.001 stops a divide by zero when both retentions are 1.
  7. The numbers are defaults and estimates, not measured from the user's reviews. Nothing in the user's cards or schedules changes.
  8. AS-BUILT: the analyzer component is mounted on `/canvas`, not on the `/dual-coding` page.
- **Data:** none stored. `DualCodingAnalysis` has `isDualCoded`, `verbalRetention`, `visualRetention`, `compositeRetention`, a reduction factor and a recommended prompt (SPR-502).
- **API and events:** `GET` and `POST /api/cognitive/dual-coding`. No events.
- **UI:** `DualCodingAnalyzer` shows "yes" or "verbal only", the verbal and visual percentages, the composite and the forgetting reduction.
- **Repo placement:** `packages/core/src/dualcoding/index.ts` (`analyzeDualCoding`), `apps/web/app/api/cognitive/dual-coding/route.ts` (a shim that re-exports the handler), `apps/web/src/server/handlers/cognitive/dual-coding/route.ts`, `apps/web/src/components/DualCodingAnalyzer.tsx`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] A GET with no query returns 200 with `ok: true` and a verbal-only analysis (composite 0.7, factor 1).
  - [ ] A POST with `hasImage: true` and defaults returns composite 0.94.
  - [ ] A POST with empty `text` is rejected.
  - [ ] A POST with `verbalRetention: 1` and `visualRetention: 1` does not divide by zero.
- **Test plan:** unit tests on the formula; route tests for GET defaults and POST validation; component test for the 8 character rule.
- **Sources:** `packages/core/src/dualcoding/index.ts`, `apps/web/src/server/handlers/cognitive/dual-coding/route.ts`, `apps/web/src/components/DualCodingAnalyzer.tsx` (read, verified).
- **Baseline:** [x] route, formula, analyzer panel.
- **Arabic and RTL:** the response holds numbers and enum words only. Card text is passed through unchanged, so Arabic text is accepted as is; the 400 and 2000 character cuts count UTF-16 units.

### SPR-502 Modality suggestion for a card

- **Parent / sub-features:** SPR-501
- **What it does:** The analysis also suggests what kind of picture to draw for the card text: a diagram, a map, a metaphor or a concrete example.
- **Rules and edge cases:**
  1. `recommendDualCodingPrompt` lowercases the text and checks substrings in a fixed order; the first group that matches wins.
  2. Order: `process`, `step`, `cycle`, `phase`, `then`, `flow` give `sketch_diagram`; then `versus`, `vs`, `category`, `types of`, `difference`, `consists of` give `spatial_map`; then `theorem`, `proof`, `abstract`, `axiom`, `rule`, `principle` give `sensory_metaphor`; otherwise `concrete_exemplar`.
  3. The match is a plain substring, not a word match. By calculation "then" fires inside "authentic" and "vs" inside "canvas", so those texts get a diagram prompt.
  4. A text with both a process word and a theorem word always gets `sketch_diagram`, because of the order.
  5. The prompt wording is a fixed English sentence per modality.
  6. The heuristic runs on any text, even when the card already has an image.
  7. AS-BUILT: ELB-004 lists a redundancy flag, alt text and a stock-photo rule, and a modality list of diagram, timeline, table and sketch. The shipped `analyzeDualCoding` has none of the three rules and uses the four modalities above.
- **Data:** the enum `DualCodingModality`: `sketch_diagram`, `spatial_map`, `sensory_metaphor`, `concrete_exemplar`.
- **API and events:** returned inside the SPR-501 reply.
- **UI:** shown in the analyzer panel and used by SPR-504 to tag a new card.
- **Repo placement:** `packages/core/src/dualcoding/index.ts`.
- **Dependencies:** SPR-501.
- **Acceptance:**
  - [ ] "The cycle of the cell" returns `sketch_diagram`.
  - [ ] "Types of memory" returns `spatial_map`.
  - [ ] "Axiom of choice" returns `sensory_metaphor`.
  - [ ] "Paris" returns `concrete_exemplar`.
  - [ ] A text that holds "step" and "proof" returns `sketch_diagram`.
- **Test plan:** table test of the keyword order and one test pinning the substring behavior until a word-boundary change is chosen.
- **Sources:** `packages/core/src/dualcoding/index.ts`; ELB-004 in `10-learning-integration/16-explanation-and-representation.md` (read for the comparison).
- **Baseline:** [x] corrected Dec 2: word-boundary keyword matching is implemented at `packages/core/src/dualcoding/index.ts:93` and Arabic keyword sets at `:103`, `:115` and `:120`.
- **Arabic and RTL:** all keywords are English, so Arabic text always falls to `concrete_exemplar`. Supporting Arabic keywords is a gap in this release.

### SPR-503 Dual-coding studio and the Mayer audit

- **Parent / sub-features:** none; children SPR-504
- **What it does:** `/dual-coding` is a workbench for one worked schema. The user sees verbal items (logogens) and visual items (imagens), draws links between them, and gets a balance score, a density score and a memory multiplier, plus an audit against Mayer's multimedia design rules.
- **Rules and edge cases:**
  1. Four tabs: `schematizer`, `mayer_audit`, `segmented_tour`, `fsrs_deck`.
  2. Logogen modalities: `verbal_proposition`, `mathematical_formula`, `syntactic_rule`, `mechanistic_thesis`. Imagen shapes: `geometric_node`, `directional_vector`, `spatial_boundary`, `state_box`, `feedback_loop`. Link types: `illustrates`, `spatializes`, `grounds`, `isomorphic_mapping`.
  3. Only two calibrated schemata ship, `bft_consensus_quorum` and `action_potential_depolarization`, although the domain enum has four values (distributed systems, neuroscience, machine learning, psychometrics).
  4. `calculateDualCodingMetrics`: balance is `1 - |L - I| / (L + I)`; density is `min(1, links / sqrt(L * I))`; multiplier is `clamp(1 + 0.65 * balance + 0.45 * density * avgCoupling, 1.15, 2.35)`, where avgCoupling defaults to 0.5 with no links.
  5. Status: `purely_verbal_vulnerable`, `purely_visual_unanchored`, `partially_dual_coded`, and `optimally_dual_coded`, which needs balance 0.65 or more and density 0.5 or more.
  6. `auditMayerCompliance` scores four principles. Spatial contiguity: a link is unintegrated when it is not integrated and its distance is above 30; a violation fires when the average distance is above 35 or any link is unintegrated; score `max(30, round(100 - avg * 1.5 - unintegrated * 10))`, and 40 when both kinds of item exist with no links. Coherence: each unlabeled `spatial_boundary` costs 20, floor 50. Signaling: `min(100, highlightedRatio * 150 + 40)`, 50 with no imagens, and a violation when 3 or more imagens exist and none is highlighted. Segmenting: 100 for 2 or more steps, 75 for 1, 55 for 0.
  7. Overall is `0.3 * contiguity + 0.25 * coherence + 0.2 * signaling + 0.25 * segmenting`.
  8. `DualCodingSession` keeps the open schema, the selected items and the active step. Selecting a logogen or imagen also selects its linked partner. Edits go to `customModifications` in memory only.
  9. A link added in the studio always uses coupling 0.9, separation 15 and an integrated caption. There is no duplicate check, so the same pair can be linked twice and raises density.
  10. Nothing is saved. A reload returns the studio to the calibrated schema.
- **Data:** none stored. Types `Logogen`, `Imagen`, `ReferentialLink`, `DualCodingSchema` are zod schemas.
- **API and events:** none. The studio does not call `/api/cognitive/dual-coding`.
- **UI:** the four tabs, item lists with selection highlight, a link form, metric tiles and audit rows with violation text.
- **Repo placement:** `packages/core/src/multimodal/dual-coding-engine.ts`, `apps/web/src/components/DualCodingStudio.tsx`, `apps/web/app/dual-coding/page.tsx`, tests under `packages/core/tests` and `apps/web/tests` (exist, contents not read).
- **Dependencies:** none beyond core.
- **Acceptance:**
  - [ ] With 3 logogens and 3 imagens and 3 links, balance is 1 and density is 1.
  - [ ] A link with distance 40 and no integration marks the contiguity principle as violated.
  - [ ] 3 imagens with none highlighted raise a signaling violation.
  - [ ] The multiplier never falls below 1.15 or rises above 2.35.
  - [ ] Adding the same link twice creates two links.
- **Test plan:** unit tests for each formula and clamp; component test that adds a link and watches density change.
- **Sources:** `packages/core/src/multimodal/dual-coding-engine.ts`, `apps/web/src/components/DualCodingStudio.tsx`, `apps/web/app/dual-coding/page.tsx` (read, verified).
- **Baseline:** [x] engine and studio; [~] only two schemata, no persistence.
- **Arabic and RTL:** the shipped schemata are English. Diagram positions are numbers, so a mirrored layout would need a separate coordinate rule.

### SPR-504 Card export and the visual anchor sketch

- **Parent / sub-features:** SPR-503
- **What it does:** Two paths turn dual-coding work into cards. The studio exports a synthesis card and one grounding card per link as JSON. The weakness page lets the user sketch a picture for a leech card and saves a new card for it.
- **Rules and edge cases:**
  1. `exportDualCodedCards` returns a synthesis card `card_dct_synth_<schemaId>` with stability `3.0 * multiplier` and difficulty 5.0, plus a grounding card `card_dct_ground_<schemaId>_<linkId>` per link with stability `2.8 * multiplier` and difficulty 5.2. A link whose logogen or imagen cannot be found is skipped.
  2. The studio has two buttons. One copies the JSON to the clipboard and shows a status for 3 seconds. The other, "Export to Review Engine", calls the optional `onExportCards` prop.
  3. AS-BUILT: the `/dual-coding` page passes no `onExportCards`, so the second button does nothing today.
  4. `DualCodingCanvasStudio` opens from the leech list on `/weakness` ("Create visual anchor sketch") with the concept, the card's explanation and the card id.
  5. It offers the tools pen, rect, circle, arrow and text. The save button is disabled while saving, when the concept is blank, or when nothing is drawn.
  6. It runs `analyzeDualCoding` with `hasDiagram` true when anything is drawn, verbal 0.7 and visual 0.78, and shows the result.
  7. Save POSTs `/api/cards` with a basic card. Front is the concept. Back is the verbal text plus an HTML comment `<!-- dual-code-anchor: <modality> -->`. Tags are `dual-coded`, the modality with the first `_` replaced by `-`, and a slug of the concept.
  8. AS-BUILT: the drawing itself is not stored, only the text, tags and comment. The leech card is not edited. The `cardId` only feeds the analysis.
  9. The deck is the selected deck, else the deck passed in, else the first deck, else 1.
  10. Errors in the save are swallowed by an empty catch, so the user sees no failure message.
- **Data:** a new row in the cards table through the existing cards API. No new table.
- **API and events:** `POST /api/cards` (existing). No new routes.
- **UI:** a modal over the weakness page with a canvas, tool buttons, concept and verbal text fields, the analysis line and a save button.
- **Repo placement:** `exportDualCodedCards` in the engine file, `apps/web/src/components/DualCodingStudio.tsx`, `apps/web/src/components/DualCodingCanvasStudio.tsx`, `apps/web/app/weakness/page.tsx`.
- **Dependencies:** SPR-501, SPR-502, SPR-503, the cards API.
- **Acceptance:**
  - [ ] A schema with 4 links exports 5 cards.
  - [ ] A link with a missing imagen is left out and the rest still export.
  - [ ] Saving a sketch for "Hebb's Postulate" creates a card tagged `dual-coded`.
  - [ ] The save button stays disabled with an empty canvas.
  - [ ] "Export to Review Engine" on `/dual-coding` creates no card (AS-BUILT).
- **Test plan:** unit test on the export ids and stability; component test with a mocked fetch for success and for failure; manual check on the weakness page.
- **Sources:** `packages/core/src/multimodal/dual-coding-engine.ts`, `apps/web/src/components/DualCodingStudio.tsx`, `apps/web/src/components/DualCodingCanvasStudio.tsx`, `apps/web/app/weakness/page.tsx` (read, verified).
- **Baseline:** [x] JSON copy and sketch card save; [ ] wired export, stored drawing, failure message.
- **Arabic and RTL:** the card back is stored as typed, so Arabic text is kept. The slug of an Arabic concept depends on the slug function and was not checked.
