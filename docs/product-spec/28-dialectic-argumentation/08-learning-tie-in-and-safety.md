# 28.08 Learning tie-in, scoring and honest limits

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in the verdict assessor, the concept-coverage matcher, the protege responder, the reward constants and the arena handler.

### DIA-801 The ruling score is a fixed formula out of one hundred

- **Parent / sub-features:** area 28. Children DIA-802 (coverage), DIA-803 (reward).
- **What it does:** A ruling is scored by rule, not by a model: up to seventy points for covering the case's core concepts, twenty for addressing the conditional, and ten for substance in the writing.
- **Rules and edge cases:**
  - 1. Concept coverage carries the most weight at seventy points, which makes naming the core ideas the dominant way to score.
  - 2. The conditional carries twenty points and is awarded when the ruling addresses the case's stated condition rather than only picking a side.
  - 3. Substance carries ten points and is awarded on length and structure signals in the writing.
  - 4. The three parts sum to one hundred, and the total is an integer.
  - 5. The same ruling text against the same case always produces the same score, because no part of the assessor is random or model-driven.
  - 6. The assessment also returns the missing concepts and a feedback string, so the learner learns which idea was absent rather than only the number.
- **Data:** none stored beyond the score.
- **API and events:** the verdict action's assessment.
- **UI:** the score panel with the breakdown and the missing concepts.
- **Repo placement:** the verdict assessor.
- **Dependencies:** DIA-301.
- **Acceptance:**
  - [ ] A ruling that names every concept and addresses the conditional scores above ninety.
  - [ ] A one-line ruling that picks a side scores below forty.
  - [ ] The same input twice returns the same score.
- **Test plan:** table-driven assessor tests across the three components.
- **Sources:** repo verified at e248f30: the assessor and its weights.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** scoring runs on the ruling text; matching is English-token based today, which is a stated limit for Arabic rulings.

### DIA-802 Concept coverage is a stem match, not a judgement

- **Parent / sub-features:** DIA-801.
- **What it does:** Coverage is decided by looking for each core concept's words, with light stemming, inside the ruling text. A concept counts as covered when its words appear, not when the learner means it.
- **Rules and edge cases:**
  - 1. Matching is case-insensitive and ignores surrounding punctuation.
  - 2. Light stemming lets a plural or a suffix variant count, so a concept stated as a noun matches the same word used as a verb form.
  - 3. A multi-word concept needs its words present, so a ruling that mentions one word of a two-word concept does not cover it.
  - 4. The match is literal. A synonym or a paraphrase that avoids the concept's words does not count, which is the main honest limit of the scoring.
  - 5. Coverage is a ratio of matched concepts to total concepts, and it drives both the seventy-point component and the protege's understood flag.
  - 6. The matcher is shared by the verdict path and the protege path, so both agree on what coverage means.
- **Data:** none.
- **API and events:** used by the verdict and protege actions.
- **UI:** the missing-concepts list.
- **Repo placement:** the coverage function.
- **Dependencies:** DIA-801.
- **Acceptance:**
  - [ ] A plural form of a concept word counts as covered.
  - [ ] A synonym that avoids the concept word does not count.
  - [ ] One word of a two-word concept does not count.
- **Test plan:** matcher tests for the three cases.
- **Sources:** repo verified at e248f30: the coverage function.
- **Baseline:** `[x]` implemented; synonym handling is `[ ]` absent.
- **Arabic and RTL:** matching is English-token based, so an Arabic ruling scores low even when it argues well. Recorded as an open item.

### DIA-803 The reward threshold is forty, and the reward is the shared debate amount

- **Parent / sub-features:** DIA-801, DIA-702.
- **What it does:** A ruling scoring forty or more earns the shared debate experience amount, once. A ruling below forty is stored and earns nothing.
- **Rules and edge cases:**
  - 1. The threshold is forty out of one hundred, which is reachable by covering a little over half the concepts with some substance.
  - 2. The amount is the same constant used by the rest of the app for a debate, not a value chosen here.
  - 3. The threshold is a named constant, so changing it changes every future ruling and no stored score.
  - 4. A ruling exactly at forty earns the reward, since the comparison is inclusive.
  - 5. The reward is granted on the ruling, not on the quality of the flagging. Fallacy flags contribute no experience on this path.
  - 6. A learner can reach the threshold without flagging a single fallacy, which is worth stating because the fallacy control looks like the scored part of the exercise.
- **Data:** the threshold and the reward constants.
- **API and events:** the verdict action.
- **UI:** the score panel states the threshold.
- **Repo placement:** the reward constants and the verdict function.
- **Dependencies:** DIA-702.
- **Acceptance:**
  - [ ] A score of exactly forty earns the reward.
  - [ ] A score of thirty-nine earns nothing.
  - [ ] Flagging fallacies alone earns no experience.
- **Test plan:** boundary tests at thirty-nine, forty and forty-one.
- **Sources:** repo verified at e248f30: the constants and the comparison.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-804 The protege understands an explanation on a stated rule

- **Parent / sub-features:** DIA-801, DIA-404.
- **What it does:** The protege reports that it understood an explanation when the explanation covers at least sixty percent of the key concepts and runs at least thirty words. Both conditions must hold.
- **Rules and edge cases:**
  - 1. Coverage of sixty percent is the concept condition, and it is higher than the verdict's payout threshold's concept share.
  - 2. Thirty words is the length condition, counted on the trimmed explanation.
  - 3. A concise explanation that covers everything still fails the length condition, and the reply says so.
  - 4. A long explanation that names nothing fails the coverage condition.
  - 5. The reply is chosen from a small set by rule, so the protege never produces free text.
  - 6. The exchange is not stored, so the protege cannot be revisited later and cannot contribute to the debate's score.
- **Data:** none.
- **API and events:** the protege action.
- **UI:** the protege panel.
- **Repo placement:** the protege responder.
- **Dependencies:** DIA-606.
- **Acceptance:**
  - [ ] A twenty-word explanation covering every concept is not understood.
  - [ ] A two-hundred-word explanation naming no concept is not understood.
  - [ ] An explanation meeting both conditions is understood.
- **Test plan:** responder tests for the three cases.
- **Sources:** repo verified at e248f30: the responder's conditions.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** word counting splits on whitespace, which is a reasonable proxy for Arabic and exact for English.

### DIA-805 No generated text reaches the learner

- **Parent / sub-features:** DIA-801, DIA-302.
- **What it does:** Every learner-facing string in the arena is either case content written by the team or a translated interface string. No model output is generated at runtime.
- **Rules and edge cases:**
  - 1. The case library is fixed content in the repo, with two cases today.
  - 2. The assessor's feedback, the protege's reply and the error messages are all chosen from fixed sets.
  - 3. Nothing in the arena path calls a model, so there is no prompt to inject and no generated claim to moderate.
  - 4. This is the safety property that makes the feature appropriate for a learning product: the worst case is a low score, not an unsafe sentence.
  - 5. The cost of that property is the narrow content set: two cases, six fallacies reachable, and a fixed reply vocabulary.
  - 6. A future move to generated debate text would remove this property and would need its own moderation design, which this spec does not assume.
- **Data:** none.
- **API and events:** none.
- **UI:** all arena text.
- **Repo placement:** the case library and the fixed string sets.
- **Dependencies:** DIA-401.
- **Acceptance:**
  - [ ] No arena path calls a model provider.
  - [ ] Every learner-facing string resolves to a repo constant or a translation key.
  - [ ] The case library is the only source of debate content.
- **Test plan:** static check for model imports in the arena module tree; a test that the reply sets are finite.
- **Sources:** repo verified at e248f30: the case library and the string sets.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** interface strings are translated; case content is English.

### DIA-806 The abuse surface is small, and the limits are length caps

- **Parent / sub-features:** DIA-805, DIA-601.
- **What it does:** The arena's protection against abuse is input length caps and the once-only payout. There is no rate limit, no per-learner quota and no cooldown.
- **Rules and edge cases:**
  - 1. Rulings are capped at five thousand characters and protege explanations at five thousand.
  - 2. Starting a case has no cap on how many debates a learner can create, so repeated starts are limited only by the once-per-debate payout and by nothing else.
  - 3. There is no rate limit on any action.
  - 4. Because each new debate pays once, a learner could farm experience by starting the same case repeatedly. That is the clearest abuse path in the feature.
  - 5. The absence of a rate limit is a stated gap, and closing it is a product decision rather than an implementation detail.
  - 6. Nothing in the arena stores free-form content that other learners can see, so there is no reporting or moderation surface to build.
- **Data:** none.
- **API and events:** all actions.
- **UI:** no quota indicator.
- **Repo placement:** the length caps in the schema.
- **Dependencies:** DIA-703.
- **Acceptance:**
  - [ ] A ruling over five thousand characters is rejected.
  - [ ] No rate limit exists on the start action.
  - [ ] Repeated starts of the same case each pay once, which is recorded as an open abuse path.
- **Test plan:** boundary tests on the caps; a documented open item for the farming path.
- **Sources:** repo verified at e248f30: the schema bounds and the payout rule.
- **Baseline:** `[~]` partial: caps exist, rate limiting is `[ ]` absent.
- **Arabic and RTL:** caps count characters, so an Arabic ruling reaches the cap sooner in words.

### DIA-807 Three mechanisms exist in code but do not affect the learner

- **Parent / sub-features:** DIA-801, DIA-306.
- **What it does:** Three pieces of the arena are built but unused: the fallacy experience amounts, the turn-append function, and the argument-graph edge weights. Naming them keeps a reader from assuming they are live.
- **Rules and edge cases:**
  - 1. The fallacy evaluator returns experience amounts of thirty-five for a correct flag and five for a wrong one, and the route discards both.
  - 2. The turn-append function exists in the repository and has no route caller, so a debate cannot grow after creation.
  - 3. The argument-graph edge strength field is validated between zero and one and is never read by the scoring.
  - 4. Each of the three is a plausible next step and none is a promise. The spec records them as present-but-inert.
  - 5. A reader testing the feature should expect no experience from flagging and no way to add a turn.
  - 6. If any of the three is wired later, the affected entries in this area need revision.
- **Data:** none.
- **API and events:** none.
- **UI:** the flag control shows a verdict but no reward.
- **Repo placement:** the fallacy evaluator, the append function, the graph schema.
- **Dependencies:** DIA-306, DIA-504.
- **Acceptance:**
  - [ ] Flagging a fallacy changes no experience total.
  - [ ] No route calls the append function.
  - [ ] Edge strength does not enter any score.
- **Test plan:** static checks for each of the three.
- **Sources:** repo verified at e248f30: the evaluator return, the append function's callers, the graph scoring.
- **Baseline:** `[~]` present but inert.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-808 What this area does not cover

- **Parent / sub-features:** area 28 boundary.
- **What it does:** This area stops at the arena. Group debate rooms, cross-learner matches, leagues and signed result envelopes belong to area 21 and are not restated here.
- **Rules and edge cases:**
  - 1. Duels, leagues and divisions are specified in the social area, including the signed envelope and the replay rule, and this area does not duplicate them.
  - 2. The arena is single-learner: one learner against a fixed case, with no other participant.
  - 3. The argument-graph engine is specified in this area at the level the code supports; a fuller graph editor would need its own entries.
  - 4. The six advanced fallacies and any generated debate content are outside what the code supports today.
  - 5. Where this area and area 21 touch the same word, area 21 owns the multi-learner meaning and this area owns the single-learner meaning.
  - 6. Traceability for this area is maintained on the shared spec branch and is not part of this file.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the boundary between the dialectic module and the social module.
- **Dependencies:** area 21 entries SOC-2001 to SOC-2008.
- **Acceptance:**
  - [ ] No entry in this area restates a league or envelope rule.
  - [ ] The single-learner scope is stated in the area header.
  - [ ] The advanced fallacies are marked absent.
- **Test plan:** review against the area 21 entries.
- **Sources:** repo verified at e248f30: the dialectic module boundary.
- **Baseline:** `[x]` scope stated.
- **Arabic and RTL:** no direction-specific behaviour.
