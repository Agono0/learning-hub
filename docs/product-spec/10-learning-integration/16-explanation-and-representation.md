# 10.16 Explanation, elaborative interrogation and representation

Header: repo read at branch head `4a58da33` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file defines the ELB entries that `10-techniques-retrieval-and-spacing.md` cites: the surfaces that make a learner explain, question and re-represent material rather than only retrieve it. Retrieval and spacing are `10-techniques-retrieval-and-spacing.md` (TEC-001 to TEC-011); practice formats are `11-practice-exercises-and-grading.md`.

Read in the tree before writing:

- `packages/core/src/elaborative-interrogation/` exists as a barrel over `engine`, `calibration`, `scheduler`, `authoring` and `report`, with the note that shared definitions live in `./engine` so sibling modules never import the barrel.
- `packages/core/src/free-recall/index.ts` exports `gapsToEiFacts(report, limit, idPrefix)`, which turns the gaps in a free-recall report into `EiFact` values using `contentWords` and `eiFactSchema` from the elaborative-interrogation module. That function is the existing bridge from a recall gap to a follow-up question.
- `packages/core/src/explanation/`, `packages/core/src/analogy/`, `packages/core/src/dualcoding/` (with `dualCodingModalitySchema`, `calculateDualCodingRetention`, `recommendDualCodingPrompt`, `analyzeDualCoding`) and `packages/core/src/dualprocess/` exist.
- `../research/gap8-learning-mechanics-detail.md` is docs only; nothing in it was tested.

### ELB-001 A recall gap becomes one follow-up question, not a lecture

- **Parent / sub-features:** root of 10.16. Children ELB-002 (self-explanation), ELB-003 (worked examples).
- **What it does:** After a free-recall attempt, each gap becomes one elaborative-interrogation question tied to the text, through `gapsToEiFacts`, and the learner answers it in their own words before seeing anything else.
- **Rules and edge cases:**
  - 1. The gap list comes from the free-recall report, and the conversion is `gapsToEiFacts`, so the follow-up is anchored to a specific missed idea rather than to the whole passage.
  - 2. The number of questions is capped (`limit`, default 10) and the cap is stated, so a poor recall attempt does not produce an endless queue.
  - 3. A question is one sentence ending in a question mark, and the UI does not add a second question to it.
  - 4. The learner's answer is recorded before any explanation is shown, so the answer is a retrieval attempt rather than a copy.
  - 5. The answer is graded for coverage of the gap's content words, and a partial answer is shown as partial rather than wrong (PRX-003 rule 2 has the same partial-credit rule).
  - 6. An `EiFact` id is derived from the gap with the stated prefix, so the same gap does not generate a second question on a repeat attempt.
  - 7. A gap with no content words produces no question and is counted in the report, because a question built from nothing is noise.
  - 8. The explanation shown after answering is the passage's own text around the gap, quoted with its source, never a generated summary presented as the author's words.
  - 9. A test runs a fixed recall report through `gapsToEiFacts` and asserts the count, the cap, the ids and the anchor of each question.
  - 10. Nothing here is shown to a learner as a score; the questions feed the next session and the gap list, not a grade.
- **Data:** `EiFact` values from the existing schema; gaps stored with the recall report (`[~]`).
- **API and events:** the free-recall routes. Events `ei.question.answered`.
- **UI:** the follow-up question panel after a free-recall attempt.
- **Repo placement:** `packages/core/src/elaborative-interrogation/` (`[~]` exists), `packages/core/src/free-recall/index.ts` (`[~]`, `gapsToEiFacts`), tests (`new`).
- **Dependencies:** TEC-002, TEC-003, PRX-003.
- **Acceptance:**
  - [ ] Each question is anchored to one gap.
  - [ ] The cap is applied and stated.
  - [ ] The answer is recorded before the explanation appears.
  - [ ] A repeat attempt does not duplicate a question for the same gap.
  - [ ] A gap with no content words is counted, not questioned.
- **Test plan:** a fixed-report conversion test; a repeat-attempt test; a partial-answer test; a no-content-word test.
- **Sources:** our design; `gapsToEiFacts` and the `EiFact` schema are read in the tree.
- **Baseline:** `[~]` the module and the bridge exist; the panel and the cap wording do not.
- **Arabic and RTL:** Content-word matching for Arabic uses the module's own tokenizer; a test uses an Arabic passage so a stemmer that only handles English is caught.

### ELB-002 Self-explanation is asked for before the answer is revealed

- **Parent / sub-features:** ELB-001. Children ELB-002.1 (prompt), ELB-002.2 (compare).
- **What it does:** On a card or a passage, the learner is asked to explain why in their own words before the back is shown, and their explanation is kept and compared with the canonical explanation afterwards.
- **Rules and edge cases:**
  - 1. The prompt is one question ("why is this true?" or "how does this follow?") and is per card, not generic filler.
  - 2. The explanation field is free text, recorded before the reveal, and the reveal cannot be skipped without recording that it was skipped.
  - 3. After the reveal, the learner sees their own words beside the canonical explanation and marks whether they missed something; that mark is stored as a self-assessment, not as a grade.
  - 4. The self-assessment never changes the FSRS grade by itself; a wrong answer is still a wrong answer (PRX-003 rule 1).
  - 5. A card with no canonical explanation does not offer the compare step, and says why.
  - 6. An explanation is searchable with the card, so a learner can find their own past reasoning.
  - 7. Explanations are excluded from a shared deck's export unless the owner includes them, because they are the learner's own writing (XAR-001).
  - 8. A skipped explanation is recorded so a later analysis can see how often the step is skipped, without nagging the learner in the moment.
  - 9. A test answers with a partial explanation and asserts the stored text, the compare view and the unchanged grade.
  - 10. Typing an explanation does not count toward the review duration average, which is capped and computed separately (STC-006).
- **Data:** `card_explanations(card_id, review_id, text, self_assessment, created_at)` (`new`).
- **API and events:** the review routes. Events `explanation.recorded`.
- **UI:** the explain step before the reveal and the compare view after.
- **Repo placement:** core `packages/core/src/explanation/self.ts` (`new`), review UI (`[~]`), tests (`new`).
- **Dependencies:** ELB-001, SES-001, PRX-003, XAR-001.
- **Acceptance:**
  - [ ] The prompt is per card, not generic.
  - [ ] The explanation is recorded before the reveal.
  - [ ] A skip is recorded, not silent.
  - [ ] The self-assessment does not change the grade.
  - [ ] Explanations are excluded from shared exports by default.
- **Test plan:** a record-before-reveal test; a grade-unchanged test; a skip test; an export-exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no self-explanation step exists.
- **Arabic and RTL:** The explanation field is right to left for Arabic and the compare view shows both texts in their own directions.

### ELB-003 Worked examples fade into problems

- **Parent / sub-features:** ELB-001. Children ELB-003.1 (fading), ELB-003.2 (completion).
- **What it does:** A new topic starts with a worked example, then a completion problem with the last step missing, then a full problem, and the step the learner must produce moves earlier as they succeed.
- **Rules and edge cases:**
  - 1. The three stages are worked example, completion, full problem, and the stage is stored per skill so a later session resumes at the right one.
  - 2. The fade is driven by success at the current stage, with a stated rule (for example two successes move to the next stage), not by a session count.
  - 3. A learner who fails twice at a stage moves back one stage, and the UI says so without calling it a failure.
  - 4. A completion problem marks exactly which steps are given and which are blank, so a learner cannot mistake a given step for their own.
  - 5. The worked example's steps are numbered and each step states its reason, because a worked example without reasons teaches copying.
  - 6. A `code` or `numeric` exercise uses the same three stages, with the completion step being the last expression or value (PRX-001).
  - 7. The stage is per skill and per learner, never per deck, because two learners on the same deck are at different points.
  - 8. A test drives a learner through two successes and two failures and asserts the stage transitions.
  - 9. The fading rule is a constant in one place and is `proposal` until measured.
  - 10. Nothing about the stage is shown on a shared or public surface.
- **Data:** `skill_scaffold_stage(learner_id, skill_id, stage, success_streak, updated_at)` (`new`).
- **API and events:** the practice routes. Events `scaffold.stage.changed`.
- **UI:** the worked example, completion and problem views.
- **Repo placement:** core `packages/core/src/practice/fading.ts` (`new`), tests (`new`).
- **Dependencies:** ELB-001, PRX-001, CRS-003, CLD-002.
- **Acceptance:**
  - [ ] The stage is stored per skill and per learner.
  - [ ] The fade rule is stated and uses success, not session count.
  - [ ] Two failures move the learner back a stage and the copy is neutral.
  - [ ] A completion problem marks its given steps.
  - [ ] The worked example states a reason per step.
- **Test plan:** a stage-transition test; a given-versus-blank test; a code-exercise test.
- **Sources:** our design; the isolated-elements continuum is named in the cognitive-load engine header (CLD-002).
- **Baseline:** `[ ]` no fading path exists.
- **Arabic and RTL:** Views mirror; a numeric or code step stays left to right inside a right-to-left page.

### ELB-004 Dual coding is a representation choice, not decoration

- **Parent / sub-features:** ELB-001. Children ELB-004.1 (modality), ELB-004.2 (prompt).
- **What it does:** A card can pair text with one visual representation, the app suggests which representation fits the content, and it never adds an image that carries no information.
- **Rules and edge cases:**
  - 1. The modality is one of the values in `dualCodingModalitySchema`, and the card stores which one it uses.
  - 2. `recommendDualCodingPrompt` supplies the suggestion, and the suggestion is advisory: the learner or author can refuse it.
  - 3. `analyzeDualCoding` flags a card whose visual repeats the text verbatim, which is decoration rather than a second code.
  - 4. `calculateDualCodingRetention` informs the review surface, and the number is labeled as an estimate with its inputs (RDY-004 has the same confidence rule).
  - 5. A diagram, a timeline, a table and a labelled sketch are the supported representations; a stock photo is not one and the UI does not offer it.
  - 6. A card with a visual carries alt text, and a visual without alt text is flagged in authoring (FFM-007 has the same rule for forms).
  - 7. The visual counts as media for storage and export (USE-001, XAR-001).
  - 8. A learner can add their own sketch to a card, and it is their media, not the deck's.
  - 9. A test runs `analyzeDualCoding` on a redundant visual and on an informative one and asserts the flag differs.
  - 10. A test asserts a card with a visual and no alt text is flagged before it is published.
- **Data:** the card's modality field and its media reference (`new` field).
- **API and events:** the card authoring routes. Events none.
- **UI:** the representation picker in the card editor.
- **Repo placement:** `packages/core/src/dualcoding/index.ts` (`[~]` exists), tests (`new`).
- **Dependencies:** ELB-001, CRD-001, USE-001, XAR-001.
- **Acceptance:**
  - [ ] The modality is one of the schema's values.
  - [ ] A redundant visual is flagged.
  - [ ] A stock photo is not offered as a representation.
  - [ ] A visual without alt text is flagged.
  - [ ] The retention estimate is labeled with its inputs.
- **Test plan:** an analyze test with two visuals; an alt-text test; a modality-schema test.
- **Sources:** our design; the dual-coding functions and the modality enum are read in the tree.
- **Baseline:** `[~]` the module exists; no card field or editor uses it.
- **Arabic and RTL:** A labelled diagram with Arabic labels is a named case, and the alt text is read in the card's language.

### ELB-005 An analogy is mapped, and its limits are stated

- **Parent / sub-features:** ELB-001. Children ELB-005.1 (mapping), ELB-005.2 (limits).
- **What it does:** An analogy on a card names what maps to what and where the analogy stops being true, so it helps understanding without planting a false belief.
- **Rules and edge cases:**
  - 1. The mapping is explicit pairs (source element, target element), stored with the card, not free text alone.
  - 2. Every analogy carries a stated limit: the one place where the comparison breaks.
  - 3. `packages/core/src/analogy/` supplies the structure, and a mapping that leaves a target element unmapped is flagged in authoring.
  - 4. A learner can mark an analogy as misleading, and that mark goes to the author, not to a public rating.
  - 5. An analogy is shown after the learner has attempted the idea, because an analogy offered first replaces the retrieval attempt (TEC-001).
  - 6. A shared deck's analogy travels with the deck and its limit travels with it; an analogy without a limit is refused at export.
  - 7. A test builds a mapping with an unmapped element and asserts the flag, and one with a limit and asserts no flag.
  - 8. The limit text is one sentence and is shown in the same view as the mapping, never hidden behind a disclosure.
  - 9. A test asserts an analogy without a limit cannot be exported.
  - 10. Nothing about an analogy is presented as proof; the copy does not say an analogy shows the idea is true.
- **Data:** analogy mapping and limit fields on the card (`new`).
- **API and events:** the card authoring routes. Events `analogy.flagged`.
- **UI:** the analogy block in the card editor and the card view.
- **Repo placement:** `packages/core/src/analogy/` (`[~]` exists), tests (`new`).
- **Dependencies:** ELB-001, TEC-001, CRD-001, XAR-001.
- **Acceptance:**
  - [ ] The mapping is stored as pairs.
  - [ ] Every analogy has a one-sentence limit shown with it.
  - [ ] An unmapped element is flagged.
  - [ ] An analogy without a limit is refused at export.
  - [ ] A learner's misleading mark reaches the author only.
- **Test plan:** a mapping-flag test; an export-refusal test; an ordering test that the analogy follows the attempt.
- **Sources:** our design; the analogy module is read in the tree.
- **Baseline:** `[ ]` no analogy structure exists on a card.
- **Arabic and RTL:** The analogy block mirrors; mapped terms keep their own direction.
