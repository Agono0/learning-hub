# 20.43 Extracting explanation facts from text

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/engine.ts` lines 649 to 668 (`extractFacts`): pasted text has whitespace collapsed and is split on sentence ends followed by a capital letter or digit; sentences of 8 to 40 words are kept, at most 30 by default; key terms come from capitalised words of 4 or more letters after skipping the first, at most 3, plus the longest words of 8 or more letters, at most 4, de-duplicated and capped at 6; ids are f1, f2 and so on and each fact is validated by the fact schema. Findings: the split and the capital word rule are English only, so Arabic text is not split on its sentence marks and gets no capital key terms; ids restart at f1 per paste, so two pastes collide.

### LMS-343 Sentence splitting

- **Parent / sub-features:** LMS-337.
- **What it does:** Pasted text is split into one candidate sentence each.
- **Rules and edge cases:**
  - 1. 1. Whitespace is collapsed to single spaces first.
  - 2. 2. A split happens after a period, question mark or exclamation mark followed by a space and a capital letter or digit.
  - 3. 3. A sentence keeps if it has 8 to 40 words.
  - 4. 4. The default cap is 30 sentences.
  - 5. 5. Order follows the text.
  - 6. 6. The learner reviews candidates and removes any, `proposal`.
  - 7. 7. No text leaves the device.
  - 8. 8. A test with a 7 word and a 41 word sentence asserts both are dropped.
- **Data:** none.
- **API and events:** none.
- **UI:** a candidate list with remove buttons.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:653` to `:668`.
- **Dependencies:** LMS-337.
- **Acceptance:**
  - [ ] The word bounds are exact.
  - [ ] The cap is 30.
- **Test plan:** a bounds test; a cap test; an order test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:649` to `:668`.
- **Baseline:** `[x]` the split exists, the review list `[ ]`.
- **Arabic and RTL:** Arabic stops are not matched, a finding.

### LMS-344 Key terms from the sentence

- **Parent / sub-features:** LMS-343.
- **What it does:** Each candidate gets up to 6 key terms.
- **Rules and edge cases:**
  - 1. 1. Capitalised words of 4 or more letters are found, the first is skipped and up to 3 are kept.
  - 2. 2. Words of 8 or more letters are added, up to 4 distinct.
  - 3. 3. Terms are de-duplicated and capped at 6.
  - 4. 4. The first capitalised word is skipped because it is usually the sentence start.
  - 5. 5. A proper noun at the start is therefore lost, a finding.
  - 6. 6. The author can edit terms before saving.
  - 7. 7. Terms feed the coverage score in LMS-337.
  - 8. 8. A test asserts a sentence with 5 long words gives 4 long terms.
- **Data:** key terms.
- **API and events:** none.
- **UI:** an editable term list.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:660` to `:667`.
- **Dependencies:** LMS-337.
- **Acceptance:**
  - [ ] The caps are exact.
  - [ ] Duplicates are removed.
- **Test plan:** a cap test; a first word test; a dedupe test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:660` to `:667`.
- **Baseline:** `[x]` the rule exists, editing `[ ]`.
- **Arabic and RTL:** No capital rule for Arabic, so terms come only from long words.

### LMS-345 Ids and validation

- **Parent / sub-features:** LMS-343.
- **What it does:** Extracted facts get simple ids and are validated.
- **Rules and edge cases:**
  - 1. 1. Ids are f1, f2 and so on in order.
  - 2. 2. Each fact is parsed by the fact schema, so a bad one throws.
  - 3. 3. Ids restart for each paste, a finding, so a second paste collides with the first.
  - 4. 4. Saving renames ids to stable unique ones, `proposal`.
  - 5. 5. A throw is shown as a short error and nothing is saved.
  - 6. 6. Prior knowledge defaults to 0.5.
  - 7. 7. The learner can rate each fact before saving.
  - 8. 8. A test pastes twice and asserts the collision on f1.
- **Data:** facts.
- **API and events:** none.
- **UI:** a save step.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:664` to `:667`.
- **Dependencies:** LMS-343.
- **Acceptance:**
  - [ ] The collision is documented.
  - [ ] A bad fact never saves.
- **Test plan:** a collision test; a throw test; a default test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:664` to `:667`.
- **Baseline:** `[x]` ids exist, the rename `[ ]`.
- **Arabic and RTL:** none.

### LMS-346 Extraction is only a first draft

- **Parent / sub-features:** LMS-343.
- **What it does:** Extraction is a heuristic, and the learner owns the final facts.
- **Rules and edge cases:**
  - 1. 1. A sentence that is not a clean claim can pass the filter.
  - 2. 2. A real claim split by a number can be cut.
  - 3. 3. The screen calls the list suggestions.
  - 4. 4. Nothing is saved without a tap.
  - 5. 5. Extraction needs no model and no network.
  - 6. 6. The learner can add a fact by hand.
  - 7. 7. A count of candidates found and kept is shown.
  - 8. 8. A test asserts nothing is saved before confirm.
- **Data:** none.
- **API and events:** none.
- **UI:** a suggestions header.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:649` to `:652`.
- **Dependencies:** LMS-343.
- **Acceptance:**
  - [ ] Nothing auto saves.
  - [ ] The heuristic is labelled.
- **Test plan:** a no-save test; a count test; a manual test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:649` to `:652`.
- **Baseline:** `[x]` the engine, the label `[ ]`.
- **Arabic and RTL:** The label mirrors.

### LMS-347 Facts from course text

- **Parent / sub-features:** LMS-343.
- **What it does:** A course author can turn lesson text into facts for the explanation drill.
- **Rules and edge cases:**
  - 1. 1. The source is the lesson body the author already wrote.
  - 2. 2. The same extraction runs on it.
  - 3. 3. Facts link back to the lesson by id.
  - 4. 4. A lesson edit marks linked facts as possibly stale.
  - 5. 5. The author decides whether to keep them.
  - 6. 6. Facts follow the course for its learners.
  - 7. 7. No outside text is used.
  - 8. 8. A test asserts a lesson edit flags its linked facts.
- **Data:** fact to lesson link, `proposal`.
- **API and events:** none.
- **UI:** a make facts action in the lesson editor.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:653`.
- **Dependencies:** LMS-343.
- **Acceptance:**
  - [ ] Links are by id.
  - [ ] Stale facts are flagged.
- **Test plan:** a link test; a stale test; a keep test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:649` to `:668`.
- **Baseline:** `[ ]` proposal.
- **Arabic and RTL:** The action mirrors.
