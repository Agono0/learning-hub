# 19.59 Deliberate practice suites content

**Status:** reachable - `packages/core/src/deliberate/deliberate-practice-engine.ts` exists and the import graph reaches it; `packages/core/tests/deliberate-practice-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/deliberate/deliberate-practice-engine.ts` lines 159 to 634, the three suites. The structure was read for all three through a line search of ids, tiers and bug classes. The full text was read for the first suite and the first drills of the second; the clinical suite prompts and the second and third impasse texts were not read in full. Tests were not run. Findings: the correct option is always first; one drill has two options; an overclaim word in a prompt; one tag looks wrong for its error; the clinical suite needs a no advice line on its screen.

### PLN-535 Suite table shape

- **Parent / sub-features:** PLN-502
- **What it does:** A fixed table holds three deliberate practice suites, each with drills and impasse checkpoints.
- **Rules and edge cases:**
  - 1. The table is keyed by suite id and has three suites: lock free concurrency, deep learning numerical stability and clinical diagnostic debiasing.
  - 2. Each suite has an id, title, domain, theory text, mastery goal, drills and impasse checkpoints.
  - 3. Each drill has a prompt, a targeted deficit, a tier, a key insight and options.
  - 4. Each option has a flag for correct, a diagnostic text and, when wrong, a bug class and a repair line.
  - 5. The correct option is listed first in every drill read, so a learner can learn the position, a finding.
  - 6. Each suite has exactly one impasse checkpoint in the code read.
  - 7. Drill counts are four, three and three, and the last drill of the first suite has only two options, a finding.
  - 8. A test asserts the shape, the key and id match, one correct option per drill and a bug class on every wrong option.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:159` to `:168`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:159` to `:168`
- **Baseline:** `[x]` exists, option order `[ ]`.
- **Arabic and RTL:** Suites are English technical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-536 Lock free suite drills

- **Parent / sub-features:** PLN-502
- **What it does:** The first suite teaches compare and swap loops, ABA tags, memory order and safe reclamation.
- **Rules and edge cases:**
  - 1. Drill one asks what is re read on each retry and the correct answer is the head pointer; its tier is foundational.
  - 2. Drill two asks why a generation counter solves ABA; the tier is intermediate.
  - 3. Drill three asks which memory order publishes a node; the tier is advanced and the answer is release.
  - 4. Drill four asks why a popped node cannot be freed at once; the tier is frontier stretch.
  - 5. One wrong option says ABA only occurs on 32 bit CPUs, tagged as a boundary oversight.
  - 6. One wrong option says only the strongest memory order is allowed and is tagged an attentional slip, though it is a belief about design and not a slip, a finding.
  - 7. The technical claims are authored text and are marked [unverified] in this lane.
  - 8. A test asserts the four ids, the four tiers in order and the bug classes on the wrong options.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:169` to `:318`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:169` to `:318`
- **Baseline:** `[x]` exists, tag labels `[~]`.
- **Arabic and RTL:** Suites are English technical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-537 Lock free impasse checkpoint

- **Parent / sub-features:** PLN-502
- **What it does:** A worked failure shows an ABA pop on a three node stack.
- **Rules and edge cases:**
  - 1. The scenario has a stack A, B, C, a suspended first thread and a second thread that pops A and B and pushes A back.
  - 2. The failure trigger is a compare that succeeds while the cached next node was freed.
  - 3. The bug class is misconception.
  - 4. The checkpoint gives the wrong reasoning, the repair rule and a reframing line.
  - 5. The reframing line says the error marks the boundary of expertise, which is a tone choice for a learner who failed.
  - 6. Three reflection questions follow, one about why the compare passed.
  - 7. The scenario text is data and runs nothing.
  - 8. A test asserts all fields are non empty and three questions exist.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:319` to `:340`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:319` to `:340`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Suites are English technical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-538 Numerical stability suite

- **Parent / sub-features:** PLN-502
- **What it does:** The second suite teaches stable softmax, norm clipping and layer norm epsilon.
- **Rules and edge cases:**
  - 1. Drill one is foundational and asks why a naive softmax sum fails on large logits; the answer subtracts the maximum.
  - 2. Drill two is intermediate and asks why norm scaling beats element clipping.
  - 3. The word strictly superior in the prompt is an overclaim, a finding, since each method has uses.
  - 4. Drill three is advanced and asks what fails when the epsilon is zero.
  - 5. The suite holds three drills and one impasse about cross entropy underflow, which is boundary oversight.
  - 6. A wrong option says casting to double is immune to overflow and is tagged a procedural lapse.
  - 7. Numbers like 88.7 for float32 overflow are authored and marked [unverified].
  - 8. A test asserts the three drills, their tiers and the impasse bug class.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:341` to `:481`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:341` to `:481`
- **Baseline:** `[x]` exists, wording `[ ]`.
- **Arabic and RTL:** Suites are English technical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-539 Clinical debiasing suite

- **Parent / sub-features:** PLN-502
- **What it does:** The third suite teaches bias traps in diagnosis with three drills and one impasse.
- **Rules and edge cases:**
  - 1. Drill one is foundational about anchoring in triage.
  - 2. Drill two is intermediate about base rate neglect.
  - 3. Drill three is advanced about premature closure.
  - 4. The impasse is about premature closure in a case of pulmonary embolism, tagged boundary oversight.
  - 5. This suite is teaching content for reasoning practice and gives no advice for any real patient or person, and the app must say so on its surface, a proposal.
  - 6. Medical claims are authored and marked [unverified].
  - 7. The suite domain is medical decision making, so any use for health advice needs a separate review.
  - 8. A test asserts the three drills, the impasse id and the presence of the disclaimer line on the screen.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:482` to `:634`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:482` to `:634`
- **Baseline:** `[x]` content exists, disclaimer `[ ]`.
- **Arabic and RTL:** Suites are English technical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-540 Bug class and tier labels in suites

- **Parent / sub-features:** PLN-502
- **What it does:** The suites tag every wrong option with one of four bug classes and every drill with a tier.
- **Rules and edge cases:**
  - 1. The four bug classes are misconception, procedural lapse, boundary oversight and attentional slip.
  - 2. The tiers are foundational, intermediate, advanced and frontier stretch.
  - 3. Each suite drills climb tiers in order as the data is written.
  - 4. The same tag can be applied to quite different errors, such as over caution tagged a slip, a finding.
  - 5. The tag text appears in feedback strings with a colon, such as Misconception, in English only.
  - 6. The tags feed the error counts and severity weights read in the engine and listed in 19.54.
  - 7. Tags are a tool for the learner to see error types and never a grade of the person.
  - 8. A test asserts only these four classes and four tiers appear in the table.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:159` to `:634`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:159` to `:634`
- **Baseline:** `[x]` exists, label review `[ ]`.
- **Arabic and RTL:** Suites are English technical text; an Arabic set is a proposal, and the layout mirrors for RTL.
