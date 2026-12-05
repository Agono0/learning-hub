# 20.53 Reciprocal teaching content corpora

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/reciprocal-teaching/content.ts` lines 1 to 509, with passage bodies read in part (all five passages through their theses, mechanisms and misconceptions; stems and prompts read for the first three). The engine file and tests were not run. A small script counted the real words in each passage. Findings: every stated word count is larger than the real count (178 against 385, 274 against 412, 311 against 395, 261 against 370, 331 against 425); the lists are English only; several facts are unsourced and are marked [unverified].

### LMS-408 Causal connector and dialogue marker lists

- **Parent / sub-features:** LMS-074
- **What it does:** Two fixed lists drive the keyword scores of the reciprocal engine.
- **Rules and edge cases:**
  - 1. The connector list holds twenty entries, from because to analogous to.
  - 2. The marker list holds ten entries, all lower case phrases such as building on what you said.
  - 3. Both lists are plain strings that the engine searches for in lower case turn text.
  - 4. Several connectors are single common words such as thus and because, so a substring match can fire inside longer words, a finding to confirm in the engine.
  - 5. The list mixes science words like catalyzes and inhibits with logic words, so it favours biology and logic answers, a finding.
  - 6. The lists are English only, so an Arabic answer scores zero on both, a finding.
  - 7. The engine re exports both lists so old import paths keep working.
  - 8. A test asserts the counts, lower case and no duplicates.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/content.ts`:`:16` to `:47`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/reciprocal-teaching/content.ts`:`:16` to `:47`
- **Baseline:** `[x]` exists, Arabic lists `[ ]`.
- **Arabic and RTL:** Passages are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### LMS-409 Passage: endosymbiosis

- **Parent / sub-features:** LMS-074
- **What it does:** The endosymbiosis passage is one of five fixed reading passages for reciprocal teaching.
- **Rules and edge cases:**
  - 1. The passage id is passage-endosymbiosis, the discipline is evolutionary biology and the difficulty is intermediate.
  - 2. The stated word count is 385; a whitespace split of the text gives 178, so the stated number is wrong, a finding.
  - 3. The passage has a core thesis, five key mechanisms, two misconceptions with clarification and evidence, four stems and one predictive prompt.
  - 4. The four stems cover a questioner, clarifier, summarizer and predictor role, one each.
  - 5. Misconception one says the host membrane pinched inward and misconception two says the engulfed cell was tamed at once.
  - 6. The evidence line states that over ninety five percent of the mitochondrial proteome is nuclear encoded, an unsourced figure marked [unverified].
  - 7. The text is authored content; this lane did not check its facts against a source and marks them [unverified].
  - 8. A test asserts the shape, the four roles and that the stated count is within ten percent of the real count.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/content.ts`:`:54` to `:141`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/reciprocal-teaching/content.ts`:`:54` to `:141`
- **Baseline:** `[x]` exists, count `[ ]`.
- **Arabic and RTL:** Passages are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### LMS-410 Passage: halting problem

- **Parent / sub-features:** LMS-074
- **What it does:** The halting problem passage is one of five fixed reading passages for reciprocal teaching.
- **Rules and edge cases:**
  - 1. The passage id is passage-halting-problem, the discipline is computer science and the difficulty is advanced.
  - 2. The stated word count is 412; a whitespace split of the text gives 274, so the stated number is wrong, a finding.
  - 3. The passage has a core thesis, five key mechanisms, two misconceptions with clarification and evidence, four stems and one predictive prompt.
  - 4. The four stems cover a questioner, clarifier, summarizer and predictor role, one each.
  - 5. The text calls the decision problem Hilbert's third question, which is [unverified] and may be a wrong label.
  - 6. The text ends with the claim that undecidability is a limit of deterministic axiomatic systems, which is a wide statement [unverified].
  - 7. The text is authored content; this lane did not check its facts against a source and marks them [unverified].
  - 8. A test asserts the shape, the four roles and that the stated count is within ten percent of the real count.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/content.ts`:`:142` to `:231`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/reciprocal-teaching/content.ts`:`:142` to `:231`
- **Baseline:** `[x]` exists, count `[ ]`, label `[ ]`.
- **Arabic and RTL:** Passages are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### LMS-411 Passage: gravitational time dilation

- **Parent / sub-features:** LMS-074
- **What it does:** The gravitational time dilation passage is one of five fixed reading passages for reciprocal teaching.
- **Rules and edge cases:**
  - 1. The passage id is passage-gravitational-time-dilation, the discipline is astrophysics and the difficulty is intermediate.
  - 2. The stated word count is 395; a whitespace split of the text gives 311, so the stated number is wrong, a finding.
  - 3. The passage has a core thesis, five key mechanisms, two misconceptions with clarification and evidence, four stems and one predictive prompt.
  - 4. The four stems cover a questioner, clarifier, summarizer and predictor role, one each.
  - 5. The text states a net GPS offset of 38 microseconds a day and a drift over eleven kilometres a day, both [unverified] here.
  - 6. The predictive prompt asks about half the radius at equal mass and its stated answer is that the potential well doubles in depth.
  - 7. The text is authored content; this lane did not check its facts against a source and marks them [unverified].
  - 8. A test asserts the shape, the four roles and that the stated count is within ten percent of the real count.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/content.ts`:`:232` to `:322`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/reciprocal-teaching/content.ts`:`:232` to `:322`
- **Baseline:** `[x]` exists, count `[ ]`.
- **Arabic and RTL:** Passages are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### LMS-412 Passage: liquidity trap

- **Parent / sub-features:** LMS-074
- **What it does:** The liquidity trap passage is one of five fixed reading passages for reciprocal teaching.
- **Rules and edge cases:**
  - 1. The passage id is passage-liquidity-trap, the discipline is macroeconomics and the difficulty is intermediate.
  - 2. The stated word count is 370; a whitespace split of the text gives 261, so the stated number is wrong, a finding.
  - 3. The passage has a core thesis, five key mechanisms, two misconceptions with clarification and evidence, four stems and one predictive prompt.
  - 4. The four stems cover a questioner, clarifier, summarizer and predictor role, one each.
  - 5. The text uses the phrase pushing on a string and names the Great Depression and Japan as cases; the later quantitative easing evidence says inflation stayed below two percent for a decade, [unverified].
  - 6. The passage is about money policy as theory only and holds no advice about any person's money.
  - 7. The text is authored content; this lane did not check its facts against a source and marks them [unverified].
  - 8. A test asserts the shape, the four roles and that the stated count is within ten percent of the real count.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/content.ts`:`:323` to `:415`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/reciprocal-teaching/content.ts`:`:323` to `:415`
- **Baseline:** `[x]` exists, count `[ ]`.
- **Arabic and RTL:** Passages are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### LMS-413 Passage: Hebbian LTP

- **Parent / sub-features:** LMS-074
- **What it does:** The Hebbian LTP passage is one of five fixed reading passages for reciprocal teaching.
- **Rules and edge cases:**
  - 1. The passage id is passage-hebbian-ltp, the discipline is neurobiology and the difficulty is advanced.
  - 2. The stated word count is 425; a whitespace split of the text gives 331, so the stated number is wrong, a finding.
  - 3. The passage has a core thesis, five key mechanisms, two misconceptions with clarification and evidence, four stems and one predictive prompt.
  - 4. The four stems cover a questioner, clarifier, summarizer and predictor role, one each.
  - 5. The text gives minus thirty millivolts for unblocking the NMDA pore, which is [unverified] here.
  - 6. The core thesis names the NMDA receptor as a coincidence detector and the misconceptions are about glutamate alone and about presynaptic release.
  - 7. The text is authored content; this lane did not check its facts against a source and marks them [unverified].
  - 8. A test asserts the shape, the four roles and that the stated count is within ten percent of the real count.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/content.ts`:`:416` to `:509`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/reciprocal-teaching/content.ts`:`:416` to `:509`
- **Baseline:** `[x]` exists, count `[ ]`.
- **Arabic and RTL:** Passages are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.
