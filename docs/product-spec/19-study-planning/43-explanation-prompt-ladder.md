# 19.43 Explanation prompt ladder and starting level

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/engine.ts` (header, fact schema, `classifyFact` signature, `STYLE_LADDER`, `STYLE_LEVEL`, `buildPrompt` and `startingLevel` read): a fact has an id up to 80 characters, a statement of 8 to 600 characters, up to 12 key terms of up to 60 characters and a self rated prior knowledge from 0 to 1 (default 0.5); five fact kinds (causal, categorical, quantitative, contrast, general) pick the prompt templates; ten prompt styles run on a ladder from why-true, prerequisite, mechanism, why-not-otherwise, contrast-case, analogy, counterexample, predict-outcome and transfer to teach-back, with levels 1 for why-true, 2 for prerequisite and mechanism, 3 for why-not-otherwise, analogy and predict-outcome, and 4 for contrast-case, transfer, counterexample and teach-back; `buildPrompt` fills the template for the fact kind and style with the fact text, whitespace collapsed; `startingLevel` is 1 under 0.25 prior knowledge, 2 under 0.5, 3 under 0.8 and else 4, on the stated reason that the method helps little without a knowledge base (Woloshyn et al. 1992). The header cites Pressley et al. 1987, Woloshyn et al. 1992 and Dunlosky et al. 2013 (moderate utility).

### PLN-433 A fact with a clear shape

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A fact has an id, a statement, optional key terms and a prior knowledge rating.
- **Rules and edge cases:**
  - 1. 1. The id is 1 to 80 characters.
  - 2. 2. The statement is 8 to 600 characters after trimming.
  - 3. 3. Key terms number at most 12 and are each up to 60 characters.
  - 4. 4. Prior knowledge is a number from 0 to 1 and defaults to 0.5.
  - 5. 5. Every boundary validates the fact by its schema.
  - 6. 6. A bad fact is refused with the field named.
  - 7. 7. Facts are the learner's own text.
  - 8. 8. A test asserts a 7 character statement and 13 key terms are refused.
- **Data:** facts.
- **API and events:** none.
- **UI:** a fact form.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:27`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] The bounds are exact.
  - [ ] Bad facts are refused.
- **Test plan:** a statement test; a terms test; a default test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:26` to `:35`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The form mirrors.

### PLN-434 Ten prompt styles on a ladder

- **Parent / sub-features:** PLN-433.
- **What it does:** Prompts run from a plain why to teaching the idea back.
- **Rules and edge cases:**
  - 1. 1. The ladder is why-true, prerequisite, mechanism, why-not-otherwise, contrast-case, analogy, counterexample, predict-outcome, transfer and teach-back.
  - 2. 2. Each style has a level from 1 to 4.
  - 3. 3. Level 1 is why-true only.
  - 4. 4. Level 2 is prerequisite and mechanism.
  - 5. 5. Level 3 is why-not-otherwise, analogy and predict-outcome.
  - 6. 6. Level 4 is contrast-case, transfer, counterexample and teach-back.
  - 7. 7. The learner sees the style name and level on each prompt.
  - 8. 8. A test asserts all ten styles are on the ladder and have a level.
- **Data:** none.
- **API and events:** none.
- **UI:** a prompt with a style chip.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:292` and `:304`.
- **Dependencies:** PLN-433.
- **Acceptance:**
  - [ ] Ten styles exist.
  - [ ] Levels are exact.
- **Test plan:** a ladder test; a level test; a chip test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:292` to `:316`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Style names are bilingual.

### PLN-435 Prompts by fact kind

- **Parent / sub-features:** PLN-433.
- **What it does:** The prompt text fits the kind of relation a fact states.
- **Rules and edge cases:**
  - 1. 1. Fact kinds are causal, categorical, quantitative, contrast and general.
  - 2. 2. A template exists for each kind and each style.
  - 3. 3. The fact text is placed in the template with spaces collapsed.
  - 4. 4. The prompt holds the fact id, style, text and level.
  - 5. 5. The same fact and style always give the same prompt.
  - 6. 6. The kind is a heuristic and can be wrong.
  - 7. 7. A learner can skip a prompt that does not fit.
  - 8. 8. A test builds a prompt for each kind and asserts the fact text is inside and the level matches the style.
- **Data:** none.
- **API and events:** none.
- **UI:** a prompt card and a skip button.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:318`.
- **Dependencies:** PLN-433.
- **Acceptance:**
  - [ ] Every kind and style has a template.
  - [ ] Output is repeatable.
- **Test plan:** a per-kind test; a repeat test; a skip test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:14` to `:24` and `:318` to `:330`.
- **Baseline:** `[x]` exists, the skip `[unverified]`.
- **Arabic and RTL:** Templates are English in code, Arabic templates are a gap.

### PLN-436 Start low when prior knowledge is low

- **Parent / sub-features:** PLN-433.
- **What it does:** The starting level follows the learner's own prior knowledge rating.
- **Rules and edge cases:**
  - 1. 1. Under 0.25 the level is 1.
  - 2. 2. From 0.25 to under 0.5 it is 2.
  - 3. 3. From 0.5 to under 0.8 it is 3.
  - 4. 4. From 0.8 up it is 4.
  - 5. 5. The reason is that the method helps little without a knowledge base.
  - 6. 6. The rating is the learner's own and can be changed.
  - 7. 7. A new fact starts at its level and adapts from results.
  - 8. 8. A test asserts levels for 0.1, 0.25, 0.5, 0.8 and 1.
- **Data:** the prior knowledge rating.
- **API and events:** none.
- **UI:** a prior knowledge slider.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:332`.
- **Dependencies:** PLN-433.
- **Acceptance:**
  - [ ] The edges are exact.
  - [ ] The rating is the learner's.
- **Test plan:** a five-value test; an edge test; a change test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:328` to `:338`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The slider uses the user's numerals.

### PLN-437 What the method can and cannot promise

- **Parent / sub-features:** PLN-433.
- **What it does:** The help text states the evidence honestly.
- **Rules and edge cases:**
  - 1. 1. The header cites Pressley 1987, Woloshyn 1992 and Dunlosky 2013.
  - 2. 2. The method is rated moderate utility by Dunlosky et al.
  - 3. 3. Gains shrink for learners with little prior knowledge.
  - 4. 4. The product does not claim a number such as doubled recall as its own result.
  - 5. 5. The help links the method to the reasons in the header.
  - 6. 6. No claim of proven results is made for this learner.
  - 7. 7. The help is plain text.
  - 8. 8. A test scans the help text for the words proven and guaranteed and asserts none.
- **Data:** none.
- **API and events:** none.
- **UI:** a help popover.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:1` to `:12`.
- **Dependencies:** PLN-433.
- **Acceptance:**
  - [ ] Claims are bounded.
  - [ ] No guarantee is made.
- **Test plan:** a word-scan test; a source-list test; a plain-text test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:1` to `:12`.
- **Baseline:** `[x]` the header is honest, the help text `[ ]`.
- **Arabic and RTL:** The help mirrors.

### PLN-438 Everything is deterministic

- **Parent / sub-features:** PLN-433.
- **What it does:** The same input always gives the same output, so a session can be replayed.
- **Rules and edge cases:**
  - 1. 1. No function reads a clock, a network or a random source.
  - 2. 2. The same fact and answer give the same grade.
  - 3. 3. The same fact and style give the same prompt.
  - 4. 4. The code needs no database and sends nothing.
  - 5. 5. Every boundary validates input with a schema.
  - 6. 6. A session replays from stored attempts.
  - 7. 7. The same code runs on every surface.
  - 8. 8. A test grades one answer twice and asserts equal results.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:1` to `:12`.
- **Dependencies:** PLN-433.
- **Acceptance:**
  - [ ] No hidden input exists.
  - [ ] Results are equal.
- **Test plan:** a repeat test; a no-import-scan test; a replay test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:1` to `:12`.
- **Baseline:** `[x]` by the header.
- **Arabic and RTL:** Not applicable.
