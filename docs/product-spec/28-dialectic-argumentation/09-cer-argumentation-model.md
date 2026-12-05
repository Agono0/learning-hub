# 28.09 CER argumentation model

**Status:** reachable - `apps/web/src/components/ArgumentationStudio.tsx` exists and the import graph reaches it; `packages/core/tests/cer-engine.test.ts` imports it; not driven in a browser.

Header: read at head of `docs/product-spec-1` (spec head 28182a68 for the overlap check). Template: `../00-entry-template.md`. This file covers the Claim-Evidence-Reasoning (CER) argumentation studio at `/argumentation`, which sits next to the dialectic studio of 28.01 to 28.08 and shares no entry with it. Overlap, read by content at head 11d37a8a: 25/194 PLAT-1382 (studio contract), 25/240 PLAT-1611 (engine barrel), 26/204 DISC-895 (HUD contract), 26/216 DISC-953 (route contract), 25/137 and 26/143 (test pins) and 20/01 (names cer-engine only as unknown-reuse rubric code). Those entries state that the pieces exist and name the exports. None states a formula, threshold, default, fallback or defect, so this file records only the as-built mechanics and cites them as dependencies. Note: DISC-953 and its baseline line give the path `argumentation/argumentation/route.ts`, which is not the path I fetched (`apps/web/src/server/handlers/argumentation/route.ts`); the owner of 26 may want to check.

### DIA-901 Five canonical scientific debates are content, not logic

- **Parent / sub-features:** area 28. Siblings DIA-902, DIA-903. Boundary: the dialectic library of DIA-401 to DIA-408 is a different studio.
- **What it does:** The CER studio runs on five stored debate cases in `packages/core/src/argumentation/content.ts`: AMOC tipping (climatology, advanced), quantum nonlocality (quantum physics, advanced), transgenerational epigenetics (evolutionary genetics, intermediate), depression etiology (neuropharmacology, intermediate) and linguistic relativity (cognitive science, intermediate).
- **Rules and edge cases:**
  - 1. Each case has a focal question, a phenomenon context, two or more competing claims, an evidence pool, scientific principles and counter-arguments. Across the five: 10 claims, 21 evidence items, 8 principles and 5 counter-arguments, one counter-argument per case, counted by reading the file.
  - 2. Five evidence items are flagged not genuine: two typed anecdotal and three typed pseudo_evidence, exactly one per case. These are the traps the learner must not pick.
  - 3. The corpus was moved out of the engine file on purpose (the file comment calls it TD-05) so engine changes stay about algorithms. The engine re-exports it, so import paths did not change.
  - 4. The cases are English only and fixed at build time. A user cannot add a debate.
  - 5. Case and evidence ids are strings such as `debate-amoc-tipping` and `ev-amoc-sst-autocorr`. Routes and the CLI default to `debate-amoc-tipping`, so that id is a public contract.
  - 6. Adding a case needs no schema change, because the schema accepts any case that matches ScientificDebateCaseSchema.
- **Data:** Static constant CANONICAL_SCIENTIFIC_DEBATES. Nothing is stored per learner.
- **API and events:** `GET /api/argumentation` returns all five (DIA-918).
- **UI:** A debate selector at the top of the studio.
- **Repo placement:** `packages/core/src/argumentation/content.ts`; `packages/core/src/argumentation/cer-engine.ts` (re-export).
- **Dependencies:** DIA-902. Also: PLAT-1611 (engine contract, states only that the module exists).
- **Acceptance:**
  - [ ] The corpus has five cases with ids as listed and each has two claims and exactly one non-genuine evidence item.
  - [ ] Removing a case from the constant removes it from the selector, the API list and the CLI list in one place.
  - [ ] No case text sits inside the evaluation functions.
- **Test plan:** Content test that every case parses under ScientificDebateCaseSchema and that each evidence item names a real claim id in its own case.
- **Sources:** read at head: `packages/core/src/argumentation/content.ts` (546 lines, ids, types and flags counted) and `packages/core/src/argumentation/cer-engine.ts`.
- **Baseline:** `[x]` implemented in the files above.
- **Arabic and RTL:** All case text is English. An Arabic build needs translated cases and a per-case language field. Neither exists.

### DIA-902 A submission has a claim, evidence picks, principle picks, free text and an optional rebuttal

- **Parent / sub-features:** area 28. Parent DIA-901. Sibling DIA-903.
- **What it does:** `CERArgumentSubmission` is the learner's answer to one case. It names the case, the chosen claim, three kinds of free text and the ids of the chosen evidence and principles.
- **Rules and edge cases:**
  - 1. Fields: debateId, selectedClaimId, claimStatement, selectedEvidenceIds, userEvidenceSynthesis, selectedPrincipleIds, userReasoningStatement, userRebuttalStatement (optional) and targetedCounterArgumentId (optional).
  - 2. The schema minimums are 5 characters for the claim statement, at least one evidence id, 10 characters of evidence synthesis, at least one principle id and 15 characters of reasoning. The rebuttal has no minimum.
  - 3. AS-BUILT: the evaluation reads the claim statement length (15 characters), the evidence ids, the principle ids, the reasoning text and the rebuttal text. It does not read userEvidenceSynthesis for any score (the word count is computed into a variable that starts with an underscore and is never used). It does not read targetedCounterArgumentId.
  - 4. So a learner can write nothing useful in the evidence synthesis box and lose no score. The field exists in the schema and the UI but has no effect on the number.
  - 5. The studio builds the submission with a memo that updates on every keystroke, so the evaluation is recomputed per change with no submit step.
  - 6. Switching debates in the studio resets the claim to the first claim of the new case, the evidence and principle picks to the first of each, and clears all three free texts.
- **Data:** A transient object in the studio. The API accepts it in the body. It is never stored.
- **API and events:** The nested `submission` field in `POST /api/argumentation` is checked against CERArgumentSubmissionSchema.
- **UI:** Four tabs collect it (DIA-920).
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`CERArgumentSubmissionSchema`); `apps/web/src/components/ArgumentationStudio.tsx`.
- **Dependencies:** DIA-901. Also: PLAT-1611.
- **Acceptance:**
  - [ ] A submission with a 3 character claim statement is rejected by the schema.
  - [ ] Two submissions that differ only in userEvidenceSynthesis give the same evaluation.
  - [ ] Changing the debate clears the three free texts.
- **Test plan:** Schema tests at each minimum and a property test that the synthesis text is ignored (or the entry is updated when it starts to count).
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` and `apps/web/src/components/ArgumentationStudio.tsx` lines 1 to 200.
- **Baseline:** `[~]` implemented. The unused synthesis and counter-argument fields are gaps in the product, not only the spec.
- **Arabic and RTL:** Free text fields must accept Arabic input with right to left direction. The studio sets no dir attribute that I read, so this is `[ ]`.

### DIA-903 Evidence has a type, a reliability score and a genuine flag the learner must discriminate

- **Parent / sub-features:** area 28. Parent DIA-901. Sibling DIA-911.
- **What it does:** Each evidence item carries a type (empirical observation, statistical data, experimental measurement, pseudo-evidence or anecdotal), a reliability from 0 to 100, the claim it supports, optionally the claim it opposes, a genuine flag and a methodological note.
- **Rules and edge cases:**
  - 1. Only the genuine flag drives scoring. The type is a label: an item typed statistical_data but flagged not genuine would still be penalised as pseudo-evidence. In the corpus, the not-genuine items are exactly the anecdotal and pseudo_evidence ones.
  - 2. The methodological note explains why an item is or is not sound. It is shown in the studio and is reused on the back of the evidence audit card (DIA-917).
  - 3. supportsClaimId links each item to one claim. Picking evidence for the other claim is allowed and scored the same, so the engine does not check that the evidence fits the chosen claim.
  - 4. AS-BUILT: that missing fit check means a learner can claim position A and cite only strong evidence for position B and still get the evidence score. The counter-arguer (DIA-916) is the only part that cares which side a claim is on.
  - 5. Reliability is a fixed number per item written by the content author. It is not a learner rating.
  - 6. The studio shows a count badge on the evidence tab and a green or amber state depending on whether any item is selected.
- **Data:** Fields on each evidence item inside the case constant.
- **API and events:** None beyond the list endpoint.
- **UI:** Evidence cards with a type label, the note and a select toggle.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`EvidenceItemSchema`, `EvidenceTypeEnum`); `packages/core/src/argumentation/content.ts`.
- **Dependencies:** DIA-901.
- **Acceptance:**
  - [ ] An item with isGenuine false is counted as pseudo-evidence whatever its type label says.
  - [ ] Selecting evidence that supports the other claim does not change the evidence score.
  - [ ] Each case has at least one genuine item for each of its claims.
- **Test plan:** Content test on genuine items per claim and a unit test showing the type label does not affect scoring.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` schema and evaluation; `packages/core/src/argumentation/content.ts` flags.
- **Baseline:** `[~]` implemented. The side-fit check is `[ ]` absent.
- **Arabic and RTL:** Evidence descriptions are English only. The reliability percent shows with locale digits if the page does.
