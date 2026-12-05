# 16.94 Schema distillation studio

**Status:** reachable - `apps/web/app/graph/page.tsx` exists and the import graph reaches it; `packages/core/tests/schema-distillation-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the Ausubel schema studio on the graph page, read from `SchemaDistillationStudio.tsx` and `schema-distillation.ts`. Test files exist by name. By reading, not run: the phrase check uses substring matches, the dominant mode is wrong for empty roles, and the export is a file only. Research citations in the code are unverified.

### SDS-001 Linking phrase precision and its blind spots

- **Parent / sub-features:** SDS-000 schema distillation studio. Children SDS-002, SDS-003.
- **What it does:** How a linking phrase is judged, with the cases where the check is wrong, found by reading the word lists.
- **Rules and edge cases:**
  1. Verified in `evaluateLinkingPhrasePrecision`: the phrase is trimmed and lowercased; empty or under 3 characters gives vacuous with score 0.1; an exact match to a list of 13 vague phrases (is, has, related to, is related to, connected with, is connected with, goes with, and, involves, associated with, is associated with, links to, is part of) gives vacuous with 0.25.
  2. Verified: otherwise the score is 0.95 if the lower-cased phrase contains one of 14 marker words (subsumes, enforces, derives, constrains, transforms, synthesizes, proves, modulates, guarantees, minimizes, maximizes, causes, inhibits, stabilizes), else min(0.85, 0.4 + 0.03 x length) rounded to 2 decimals; so any 15 character phrase scores 0.85 and a 10 character phrase scores 0.70.
  3. Verified defect by reading, not run: the marker test is a substring test, so 'improves' and 'approves' (both contain 'proves') score 0.95 as precise, and a phrase such as 'is not part of' or 'is totally related to' passes because the vague list is exact match only.
  4. Verified defect by reading, not run: the length rule rewards long vague text: 'is in some way connected' (24 characters) scores 0.85 and is not flagged.
  5. Verified: the studio calls this check while typing (a live precision line), and the add button needs a source, a target and a non-empty phrase; the add itself is judged again by the session (SDS-002).
  6. Verified: the messages cite 'Novak 1984'; that is a repo claim and is unverified here.
  7. Rule: match whole words (word boundaries) for the 14 markers, so 'improves' and 'approves' no longer count; the exact vague list also rejects a phrase that starts with a vague phrase and adds fewer than 2 other words (proposal).
  8. Rule: a vague or short phrase is not blocked from being saved as a draft, but it is never exported to cards (SDS-003).
  9. Rule: the live line shows the score as words (vague, fair, precise) and not only a number, and says why in one sentence.
  10. Rule: the lists are English only; an Arabic phrase gets the length rule only and the line says 'Precision check works for English phrases only' (unverified for other languages).
- **Data:** `{isVacuous, precisionScore, rationale}`; proposed list constants kept in one core file.
- **API and events:** `evaluateLinkingPhrasePrecision(phrase)` (exists).
- **UI:** Live precision line under the phrase field.
- **Repo placement:** packages/core/src/knowledge-graph/schema-distillation.ts (exists)
- **Dependencies:** SDS-002
- **Acceptance:**
  - [ ] 'improves' no longer scores 0.95.
  - [ ] 'approves' no longer scores 0.95.
  - [ ] 'is part of' stays vacuous at 0.25.
  - [ ] A 15 character non-marker phrase scores 0.85.
  - [ ] An Arabic phrase gets a notice that the check is English only.
- **Test plan:** Tests (core; the existing file has one case for vague words and substantive phrases; new names): `empty_is_0_1`, `two_chars_is_0_1`, `is_part_of_0_25`, `subsumes_0_95`, `length_15_is_0_85`, `length_10_is_0_70`, `improves_not_marker` (fails today), `approves_not_marker` (fails today), `is_not_part_of_vague` (fails today), `is_in_some_way_connected_not_0_85` (fails today), `case_insensitive_Subsumes`, `arabic_phrase_notice`.
- **Sources:** `apps/web/src/components/SchemaDistillationStudio.tsx` (lines 1 to 260 and 838 to 870, plus greps over the file), `packages/core/src/knowledge-graph/schema-distillation.ts` (lines 40 to 260 and 365 to 500) and test names in `packages/core/tests/schema-distillation-engine.test.ts`; `apps/web/app/graph/page.tsx` (lines 300 to 313).
- **Baseline:** `[x]` the check and a basic test exist (verified by name; not run); whole-word markers, vague prefixes, labels and the language notice are `[ ]`; the research citation is unverified.
- **Arabic and RTL:** Precision words and the English-only notice need Arabic.

### SDS-002 Schema scoring, anomalies and the learning index

- **Parent / sub-features:** SDS-001.
- **What it does:** The numbers behind the schema health display, with two places where code and comment disagree.
- **Rules and edge cases:**
  1. Verified: `evaluateSchemaRigor` returns node and link counts, depth (the highest hierarchical level, at least 1), the validity score (mean per link: the precision score if the phrase is vague, else the link's own stored score or 0.8), the cross-link ratio and a learning index.
  2. Verified formula: index = pvs x 45 + crossLinkFactor x 30 + depthFactor x 25 - 8 x (number of anomalies), rounded and clamped to 5 to 100; depthFactor = min(1, depth / 3); crossLinkFactor = min(1, ratio x links / target), target = the schema's `targetCrossLinkCount` or 2 when missing or 0. The code comment says 40, 30, 20 and 10 percent; the code uses 45, 30 and 25 and a subtraction, so the comment is wrong (by reading).
  3. Verified: the schema is 'sound' when it has no high severity anomaly and pvs is at least 0.7; five anomaly types exist (circular tautology, inverted hierarchy, isolated island, vacuous linking phrase, domain conflation).
  4. Verified defect by reading, not run: the dominant assimilation mode starts as derivative, then `maxRole === correlativeCount` is tested first; with all four counts 0 (a schema whose nodes are only root anchors) the max is 0, which equals the correlative count, so the mode is reported as correlative with no nodes of that role; ties also favour the later checks, not the first.
  5. Worked example (proposal for tests): pvs 0.9, ratio 0.5 with 6 links and target 2 gives factor min(1, 3 / 2) = 1, depth 3 gives 1, no anomalies: 40.5 + 30 + 25 = 95.5, rounded 96; with 2 anomalies 96 - 16 = 80 (95.5 - 16 = 79.5 rounds to 80).
  6. Verified: the cross-link ratio counts a link when it is flagged cross branch, or typed cross link synthesis, or joins two nodes of the same level above 1; so a same-level link in a deep branch counts as a cross link even if it is not across branches.
  7. Verified: the session state machine adds and removes propositions and recomputes these metrics on every change; the studio re-creates a session on a schema change (handleSchemaChange) and discards the learner's links without asking.
  8. Rule: the dominant mode is 'none' when no node has a mode; the comment is fixed; and the HUD shows the formula in one tap ('how this number is made').
  9. Rule: switching schema or reset with at least one added link asks first 'Discard your 3 links?'.
  10. Rule: the learner's added links are saved on the device per schema (last session) so a reload does not erase them.
- **Data:** `SchemaRigorMetrics {totalNodes, totalPropositions, hierarchicalDepth, propositionalValidityScore, crossLinkSynthesisRatio, meaningfulLearningIndex, dominantAssimilationMode, detectedAnomalies, isSchemaSound}`; proposed local `schemaDraft:<schemaId>`.
- **API and events:** `evaluateSchemaRigor`, `detectSchemaAnomalies`, `SchemaDistillationSession` (exist).
- **UI:** `ConceptSchemaHUD`, anomaly list with repair, confirm dialog on discard.
- **Repo placement:** packages/core/src/knowledge-graph/schema-distillation.ts, apps/web/src/components/SchemaDistillationStudio.tsx (exist)
- **Dependencies:** SDS-001, SDS-003
- **Acceptance:**
  - [ ] The worked example gives 96 and 80 with 2 anomalies.
  - [ ] A schema with only root anchors reports mode none.
  - [ ] Switching schema with 3 added links asks first.
  - [ ] A reload keeps the added links.
  - [ ] The formula is available in one tap.
- **Test plan:** Tests (core; the existing file covers validity, cross-link ratio, three anomaly types, a healthy schema, cards, session synthesis and a transformer schema; new names): `index_example_96`, `index_two_anomalies_80`, `index_clamped_min_5`, `index_clamped_max_100`, `depth_factor_caps_at_1`, `target_zero_uses_2`, `sound_needs_pvs_0_7` (0.69 false), `mode_all_zero_is_none` (fails today), `mode_tie_order`, `same_level_link_counts_cross_documented`; web: `switch_schema_asks_when_dirty` (fails today), `draft_survives_reload`.
- **Sources:** `apps/web/src/components/SchemaDistillationStudio.tsx` (lines 1 to 260 and 838 to 870, plus greps over the file), `packages/core/src/knowledge-graph/schema-distillation.ts` (lines 40 to 260 and 365 to 500) and test names in `packages/core/tests/schema-distillation-engine.test.ts`; `apps/web/app/graph/page.tsx` (lines 300 to 313).
- **Baseline:** `[x]` the scoring, anomalies and session exist with tests (verified by name; not run); the mode defect, the comment, the discard prompt and the saved draft are `[ ]` or defects; research names in comments are unverified claims.
- **Arabic and RTL:** Mode names, the discard prompt and the formula text need Arabic.

### SDS-003 Card export: file only, and three card defects

- **Parent / sub-features:** SDS-001, SDS-002.
- **What it does:** What the export really does, and what is wrong with the cards it makes.
- **Rules and edge cases:**
  1. Verified: 'Download Schema Cards (JSON)' builds the cards with `exportSchemaToFSRSCards`, calls `onExportCards` only if given, then saves a file `fsrs-concept-schema-<schemaId>.json` through a temporary link; the graph page renders the studio with no `onExportCards` (line 313), so the cards never reach the review deck; the text 'FSRS v5 Relational Spaced Repetition Bridge' promises more than a file.
  2. Verified: each link makes a forward card (difficulty 4 and stability 4.5, or 7 and 3.0 for a cross-branch link); a cross-branch or cross-link-typed link also makes a cloze card (difficulty 8, stability 2.5); tags are concept-map, ausubel-novak, the domain and the type; cards whose node is missing are skipped.
  3. Verified defect by reading, not run: the card text uses `propositionType.replace('_', ' ')`, which replaces only the first underscore, so 'cross_link_synthesis' shows as 'cross link_synthesis' and 'hierarchical_subsumption' is fine.
  4. Verified defect by reading, not run: vague links are exported too; a card for 'Cell is part of Organ' (score 0.25) is made with the same weight as a precise one, and a link with no rationale gets the fixed line 'Internalizes meaningful subsumption in cognitive structure' as its scientific rationale, which is invented text.
  5. Verified: the cards grid calls `exportSchemaToFSRSCards(currentSchema)` inside render on every state change (no memo), and the download calls it again; for a schema of N links this is repeated work per render (cost not measured).
  6. Verified: the audio cue name 'hint' is cast with `as never` for link removal; the type check is bypassed there.
  7. Rule: the primary action is 'Add N cards to my review deck' through the card create route, deduplicated by (schema id, source, target, phrase), with the real count and failures shown; the file download stays as a second button.
  8. Rule: vague links (score under 0.5) are not exported and the screen lists them as 'Skipped: 2 vague links'.
  9. Rule: a missing rationale leaves the back of the card without a rationale line and does not invent one.
  10. Rule: the type label uses a global replace of underscores; cards are computed once with `useMemo` on the schema.
  11. Rule: no card text leaves the device in the file download; the file contains only the learner's own schema (no other users' data).
- **Data:** `FSRSPropositionCard {front, back, tags, suggestedDifficulty, suggestedStability, metadata{sourceConcept, targetConcept, linkingPhrase, propositionType, schemaId}}`; proposed dedupe key `schemaId|source|target|phrase`.
- **API and events:** `exportSchemaToFSRSCards` (exists); card create route (proposal, name per the cards route in `docs/product-spec` if present).
- **UI:** Export panel, cards grid, a skipped list, two buttons.
- **Repo placement:** apps/web/src/components/SchemaDistillationStudio.tsx, packages/core/src/knowledge-graph/schema-distillation.ts (exist)
- **Dependencies:** SDS-001, SDS-002
- **Acceptance:**
  - [ ] The primary button adds real cards and shows the count.
  - [ ] Running it twice adds 0 new cards (dedupe).
  - [ ] A cross link card shows 'cross link synthesis'.
  - [ ] Vague links are skipped and listed.
  - [ ] A link without rationale has no invented rationale line.
  - [ ] The cards are computed once per schema change.
- **Test plan:** Tests (core; existing case 'generates bidirectional relational cards and cross-link clozes'; new names): `forward_card_difficulty_4_stability_4_5`, `cross_branch_difficulty_7_stability_3`, `cloze_card_difficulty_8_stability_2_5`, `missing_node_skipped`, `type_label_all_underscores` (fails today), `vague_link_not_exported` (fails today), `no_invented_rationale` (fails today); web: `export_creates_cards_not_only_file` (fails today), `export_twice_no_duplicates`, `cards_memoized` (render count), `file_name_has_schema_id`, `removal_earcon_typed`.
- **Sources:** `apps/web/src/components/SchemaDistillationStudio.tsx` (lines 1 to 260 and 838 to 870, plus greps over the file), `packages/core/src/knowledge-graph/schema-distillation.ts` (lines 40 to 260 and 365 to 500) and test names in `packages/core/tests/schema-distillation-engine.test.ts`; `apps/web/app/graph/page.tsx` (lines 300 to 313).
- **Baseline:** `[~]` card generation and the file download exist (verified by reading, not run); real deck creation, dedupe, skipping vague links, the label fix and memo are `[ ]`.
- **Arabic and RTL:** Card text is English templates (verified); Arabic card templates and button texts are needed.
