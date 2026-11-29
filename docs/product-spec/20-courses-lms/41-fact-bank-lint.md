# 20.41 Fact bank lint for explanation practice

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/authoring.ts` (80 lines, read in full): quality checks that run before a bank of facts is saved, since a fact with no stated relation has nothing to explain and near duplicates waste practice; issue codes too-short, too-long, no-relation, no-key-terms, duplicate and definition-only; `similarity` is the Jaccard overlap of content word sets from 0 to 1 and 0 when either set is empty; `lintFacts` flags a statement under 6 words, over 45 words, a general fact with no cause, category, quantity or contrast, a categorical fact under 9 words (a bare definition that is easy to copy), a fact with no key terms and fewer than 3 content words, and a near duplicate at similarity 0.7 or more naming the earlier fact (only the first match per fact); `dedupeFacts` keeps the first of each cluster at the same 0.7 bar. Word counts and content words use English tokenising from the engine, so Arabic facts are measured less well.

### LMS-331 Lint a bank before saving

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** A fact bank is checked and the author sees every issue before saving.
- **Rules and edge cases:**
  - 1. 1. `lintFacts` runs over the whole bank.
  - 2. 2. Each issue has a fact id, a code and a message.
  - 3. 3. Codes are too-short, too-long, no-relation, no-key-terms, duplicate and definition-only.
  - 4. 4. Issues are shown, and saving is allowed with issues, since they are advice.
  - 5. 5. A fact can have several issues.
  - 6. 6. Messages say what to do, in plain words.
  - 7. 7. The lint runs on the device.
  - 8. 8. A test lints a bank with 3 bad facts and asserts issues with the right ids and codes.
- **Data:** none stored.
- **API and events:** none.
- **UI:** an issue list beside the facts.
- **Repo placement:** `packages/core/src/elaborative-interrogation/authoring.ts:27`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Every issue is listed.
  - [ ] Saving is not blocked.
- **Test plan:** a three-fact test; a code test; a multi-issue test.
- **Sources:** `packages/core/src/elaborative-interrogation/authoring.ts:1` to `:12` and `:24` to `:75`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Messages are English in code, Arabic messages are a gap.

### LMS-332 Length bounds

- **Parent / sub-features:** LMS-331.
- **What it does:** Facts under 6 words or over 45 words get advice.
- **Rules and edge cases:**
  - 1. 1. Fewer than 6 words gives too-short with advice to add the relation or context.
  - 2. 2. More than 45 words gives too-long with advice to split in two.
  - 3. 3. Exactly 6 and exactly 45 words give no issue.
  - 4. 4. Words are counted by the engine's tokenizer.
  - 5. 5. The tokenizer is English oriented, so Arabic counts are an approximation, `[unverified]`.
  - 6. 6. Advice never blocks.
  - 7. 7. The bounds are inline numbers and a test pins them.
  - 8. 8. A test asserts 5, 6, 45 and 46 word facts.
- **Data:** none.
- **API and events:** none.
- **UI:** an issue chip.
- **Repo placement:** `packages/core/src/elaborative-interrogation/authoring.ts:31` to `:44`.
- **Dependencies:** LMS-331.
- **Acceptance:**
  - [ ] The bounds are exact.
  - [ ] Edges give no issue.
- **Test plan:** a four-length test; an Arabic test; a pin test.
- **Sources:** `packages/core/src/elaborative-interrogation/authoring.ts:31` to `:44`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Arabic counts need a check with a real sample.

### LMS-333 Facts that give why a handle

- **Parent / sub-features:** LMS-331.
- **What it does:** A fact must state a relation, or the why question has nothing to hold.
- **Rules and edge cases:**
  - 1. 1. A fact classed general has no cause, category, quantity or contrast.
  - 2. 2. It gets no-relation with advice to state how things relate.
  - 3. 3. A categorical fact under 9 words gets definition-only.
  - 4. 4. A bare definition is easy to copy, so the advice asks for why it matters or how it differs.
  - 5. 5. The class comes from the engine's classifier.
  - 6. 6. The classifier is a heuristic and can be wrong, so the author can dismiss an issue.
  - 7. 7. A dismissal is kept with the bank, `proposal`.
  - 8. 8. A test asserts a general fact gets no-relation and a 6 word definition gets definition-only.
- **Data:** dismissals `[unverified]`.
- **API and events:** none.
- **UI:** an issue chip with a dismiss button.
- **Repo placement:** `packages/core/src/elaborative-interrogation/authoring.ts:45` to `:58`.
- **Dependencies:** LMS-331.
- **Acceptance:**
  - [ ] A general fact is flagged.
  - [ ] A short definition is flagged.
- **Test plan:** a general test; a definition test; a dismiss test.
- **Sources:** `packages/core/src/elaborative-interrogation/authoring.ts:45` to `:58`.
- **Baseline:** `[x]` the rules exist, dismissal `[ ]`.
- **Arabic and RTL:** The classifier is English oriented, a gap for Arabic.

### LMS-334 Key terms for grading

- **Parent / sub-features:** LMS-331.
- **What it does:** A fact needs key terms or enough content words so coverage can be graded.
- **Rules and edge cases:**
  - 1. 1. A fact with no key terms and fewer than 3 content words gets no-key-terms.
  - 2. 2. A fact with key terms is not flagged.
  - 3. 3. A fact with 3 or more content words is not flagged even without key terms.
  - 4. 4. The advice says to add key terms so coverage can be graded.
  - 5. 5. Key terms are chosen by the author.
  - 6. 6. Content words come from the engine and drop common words.
  - 7. 7. The rule does not change grading.
  - 8. 8. A test asserts a 2 content word fact without terms is flagged and with one term is not.
- **Data:** none.
- **API and events:** none.
- **UI:** a key terms field.
- **Repo placement:** `packages/core/src/elaborative-interrogation/authoring.ts:59` to `:64`.
- **Dependencies:** LMS-331.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] Key terms clear the flag.
- **Test plan:** a flag test; a clear test; a three-word test.
- **Sources:** `packages/core/src/elaborative-interrogation/authoring.ts:59` to `:64`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Common word removal is English, a gap.

### LMS-335 Near duplicates

- **Parent / sub-features:** LMS-331.
- **What it does:** Facts that say nearly the same thing are flagged, and can be removed.
- **Rules and edge cases:**
  - 1. 1. Similarity is the Jaccard overlap of content word sets.
  - 2. 2. At 0.7 or more a fact is a duplicate and the issue names the earlier fact.
  - 3. 3. Only the first matching earlier fact is named.
  - 4. 4. An empty content set gives similarity 0.
  - 5. 5. `dedupeFacts` keeps the first of each cluster at the same bar.
  - 6. 6. Dedupe is a choice the author makes and shows what would be removed first.
  - 7. 7. Dedupe never changes the kept facts.
  - 8. 8. A test with two facts at similarity 0.75 asserts one duplicate issue and a deduped list of 1.
- **Data:** none.
- **API and events:** none.
- **UI:** a dedupe preview.
- **Repo placement:** `packages/core/src/elaborative-interrogation/authoring.ts:15` and `:69`.
- **Dependencies:** LMS-331.
- **Acceptance:**
  - [ ] The bar is 0.7.
  - [ ] Dedupe keeps the first.
- **Test plan:** a 0.75 test; an empty-set test; a keep-first test.
- **Sources:** `packages/core/src/elaborative-interrogation/authoring.ts:15` to `:22` and `:66` to `:75`.
- **Baseline:** `[x]` exists, the preview `[ ]`.
- **Arabic and RTL:** The preview mirrors.

### LMS-336 Lint advice is not a grade

- **Parent / sub-features:** LMS-331.
- **What it does:** The lint is advice for the author and does not rate the author or the course.
- **Rules and edge cases:**
  - 1. 1. No score or grade is computed from issues.
  - 2. 2. Issues are for the author only.
  - 3. 3. A learner never sees issue codes.
  - 4. 4. An issue can be dismissed.
  - 5. 5. A bank with issues can still be practised.
  - 6. 6. Lint never edits a fact.
  - 7. 7. Issue text is calm and specific.
  - 8. 8. A test asserts the lint does not change the input bank.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/authoring.ts:1`.
- **Dependencies:** LMS-331.
- **Acceptance:**
  - [ ] No grade exists.
  - [ ] The input is untouched.
- **Test plan:** a no-mutation test; a no-grade test; a learner-view test.
- **Sources:** `packages/core/src/elaborative-interrogation/authoring.ts:1` to `:5`.
- **Baseline:** `[x]` by design.
- **Arabic and RTL:** Not applicable.
