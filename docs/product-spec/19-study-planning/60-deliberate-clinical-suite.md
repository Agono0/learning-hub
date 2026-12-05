# 19.60 Deliberate practice clinical suite

**Status:** reachable - `packages/core/src/deliberate/deliberate-practice-engine.ts` exists and the import graph reaches it; `packages/core/tests/deliberate-practice-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/deliberate/deliberate-practice-engine.ts` lines 482 to 634, the clinical suite, read in full. The posterior in the base rate drill was recomputed by hand and matches. Clinical claims were not checked against any source and are marked [unverified]. Tests were not run. Findings: instruction style repair lines in clinical voice; an unsourced leading cause claim; one tag that fits a belief badly; no safety frame on the suite.

### PLN-541 Clinical suite background and goal

- **Parent / sub-features:** PLN-502
- **What it does:** The suite opens with a theory text and a mastery goal about diagnostic habits.
- **Rules and edge cases:**
  - 1. The theory text names two authors and years for cognitive forcing functions and four biases: anchoring, premature closure, search satisficing and base rate neglect.
  - 2. The mastery goal is a habit of pausing, checking base rates, checking lethal red flags and resisting early closure.
  - 3. The domain is medical decision making and cognitive psychology.
  - 4. The citations are authored text and are marked [unverified] in this lane.
  - 5. The goal says acquire habits, which no screen can measure, so the goal is not a score, a finding.
  - 6. The suite is practice in reasoning and no tool for a real case.
  - 7. Every screen that shows it states that in plain words, a proposal.
  - 8. A test asserts the text, the goal and the disclaimer line.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:482` to `:490`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:482` to `:490`
- **Baseline:** `[x]` content exists, disclaimer `[ ]`.
- **Arabic and RTL:** Content is English clinical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-542 Anchoring drill on a triage label

- **Parent / sub-features:** PLN-502
- **What it does:** The first drill asks what to do before treating a patient labelled with a benign triage diagnosis.
- **Rules and edge cases:**
  - 1. The prompt gives a triage label, a heart rate of 105 and a blood pressure of 90 over 60.
  - 2. The correct option is an electrocardiogram and a basic metabolic panel to rule out a heart attack and metabolic shock.
  - 3. One wrong option gives an anti nausea drug first and is tagged procedural lapse.
  - 4. One wrong option confirms the label because the common illness is more common and is tagged misconception.
  - 5. The repair line says never give symptom drugs in a patient with abnormal shock signs without ruling out emergencies, which is an instruction in clinical voice, a finding.
  - 6. The feedback calls anchoring the single leading cause of preventable delays, an unsourced claim [unverified].
  - 7. The drill tier is foundational.
  - 8. A test asserts the three options and their tags.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:491` to `:531`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:491` to `:531`
- **Baseline:** `[x]` content exists, claim `[ ]`.
- **Arabic and RTL:** Content is English clinical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-543 Base rate drill with a worked check

- **Parent / sub-features:** PLN-502
- **What it does:** The second drill asks for the chance of disease after a positive test on a rare disease.
- **Rules and edge cases:**
  - 1. The prompt gives a prevalence of 1 in 1000, a sensitivity of 99 percent and a specificity of 95 percent.
  - 2. The correct answer is about 2 percent.
  - 3. A check by Bayes rule gives 0.00099 divided by 0.00099 plus 0.04995, which is about 1.9 percent, so the stated answer is right.
  - 4. The key insight text says about 50 false positives against about 1 true positive and one in 51, which matches.
  - 5. One wrong option says 99 percent and is tagged misconception, with the prosecutor fallacy named in the feedback.
  - 6. One wrong option says 95 percent and is tagged boundary oversight.
  - 7. This is the one drill whose maths this lane re computed.
  - 8. A test recomputes the posterior from the three numbers and asserts it is within half a percent of 2.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:532` to `:570`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:532` to `:570`
- **Baseline:** `[x]` content exists, maths checked.
- **Arabic and RTL:** Content is English clinical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-544 Search satisficing drill

- **Parent / sub-features:** PLN-502
- **What it does:** The third drill asks why a trauma survey continues after one obvious injury.
- **Rules and edge cases:**
  - 1. The prompt gives a clavicle fracture on a plain image after high energy trauma.
  - 2. The correct option says an obvious injury primes early stopping and hidden lethal injuries must be hunted.
  - 3. One wrong option says high energy trauma rarely gives more than one major injury and is tagged misconception.
  - 4. One wrong option says imaging should stop to save radiation and is tagged attentional slip, though it is a belief and not a slip, a finding.
  - 5. The feedback says withholding imaging over radiation concern breaks triage protocols, a strong claim [unverified].
  - 6. The drill tier is advanced.
  - 7. The suite has no drill on how to weigh radiation against benefit, so a learner may take the one sided line, a finding.
  - 8. A test asserts the options, tags and tier.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:571` to `:611`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:571` to `:611`
- **Baseline:** `[x]` content exists, tag label `[~]`.
- **Arabic and RTL:** Content is English clinical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-545 Impasse: premature closure and pulmonary embolism

- **Parent / sub-features:** PLN-502
- **What it does:** The checkpoint tells a story of a missed pulmonary embolism after a benign diagnosis.
- **Rules and edge cases:**
  - 1. The scenario is a 28 year old runner with chest pain, tender chest wall, a diagnosis of costochondritis and a collapse two hours later.
  - 2. The failure trigger is confirmation bias: tenderness on touch does not rule out a clot.
  - 3. The bug class is boundary oversight.
  - 4. The repair rule is rule out the worst first, and notes low negative predictive value of tenderness when risk factors exist.
  - 5. The story ends in a collapse, which can upset a learner, so a content warning is a proposal.
  - 6. The reframing line says errors are not moral failures but predictable traps of bounded rationality.
  - 7. Three reflection questions ask about the bias, the Wells score and a final question before discharge.
  - 8. A test asserts the fields and that the warning shows before the story.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:612` to `:633`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/deliberate/deliberate-practice-engine.ts`:`:612` to `:633`
- **Baseline:** `[x]` content exists, warning `[ ]`.
- **Arabic and RTL:** Content is English clinical text; an Arabic set is a proposal, and the layout mirrors for RTL.

### PLN-546 Clinical suite safety frame

- **Parent / sub-features:** PLN-502
- **What it does:** The suite needs a frame so that practice content is not read as medical advice.
- **Rules and edge cases:**
  - 1. The suite holds drug, test and discharge choices written as correct answers.
  - 2. None of them applies to any real person, and no part of the app may give advice about the health of the user or another person.
  - 3. A banner on every drill and checkpoint states this in plain English and Arabic, a proposal.
  - 4. A learner who types a real symptom into any text box of this suite gets a line that points to a clinician, a proposal.
  - 5. No score in the suite ranks a person and none is shown as a medical skill level.
  - 6. The authored clinical facts need a reviewer with the right training before release, a gate.
  - 7. Until that review the suite is marked not reviewed on its page, a proposal.
  - 8. A test asserts the banner, the reviewed flag and the symptom redirect.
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
- **Baseline:** `[ ]` all frame items.
- **Arabic and RTL:** Content is English clinical text; an Arabic set is a proposal, and the layout mirrors for RTL.
