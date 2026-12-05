# 28.10 CER evaluation metrics

**Status:** reachable - `apps/web/src/server/handlers/argumentation/route.ts` exists and the import graph reaches it; `packages/core/tests/cer-engine.test.ts` imports it; not driven in a browser.

Header: read at head of `docs/product-spec-1` (spec head 28182a68 for the overlap check). Template: `../00-entry-template.md`. This file covers the Claim-Evidence-Reasoning (CER) argumentation studio at `/argumentation`, which sits next to the dialectic studio of 28.01 to 28.08 and shares no entry with it. Overlap, read by content at head 11d37a8a: 25/194 PLAT-1382 (studio contract), 25/240 PLAT-1611 (engine barrel), 26/204 DISC-895 (HUD contract), 26/216 DISC-953 (route contract), 25/137 and 26/143 (test pins) and 20/01 (names cer-engine only as unknown-reuse rubric code). Those entries state that the pieces exist and name the exports. None states a formula, threshold, default, fallback or defect, so this file records only the as-built mechanics and cites them as dependencies. Note: DISC-953 and its baseline line give the path `argumentation/argumentation/route.ts`, which is not the path I fetched (`apps/web/src/server/handlers/argumentation/route.ts`); the owner of 26 may want to check.

### DIA-911 The evidence quality index punishes pseudo-evidence harder than it rewards genuine evidence

- **Parent / sub-features:** area 28. Parent DIA-902. Siblings DIA-912 to DIA-914.
- **What it does:** EQI is an integer from 0 to 100 computed from the evidence the learner picked.
- **Rules and edge cases:**
  - 1. Formula: round(average reliability times 0.7, plus the smaller of 15 per genuine item and 30, minus 45 per pseudo item), clamped to 0 to 100.
  - 2. Average reliability adds up the reliability of the genuine picks only but divides by all picks, so a pseudo pick lowers the average as well as costing 45.
  - 3. One pseudo item with one genuine item at reliability 90 gives 45 times 0.7 = 31.5, plus 15, minus 45 = 1.5, which rounds to 2. A single genuine item at 90 gives 63 plus 15 = 78.
  - 4. Picking nothing is blocked by the schema (at least one id). The function itself returns 0 for an empty list, because the average is guarded.
  - 5. The text feedback is separate: any pseudo pick adds the vulnerability line about pseudo-evidence, and two or more genuine picks with no pseudo add a strength line about triangulation.
  - 6. More than two genuine items adds nothing, because the bonus caps at 30.
- **Data:** A number on the evaluation object.
- **API and events:** Returned by the evaluate action.
- **UI:** A bar in the telemetry panel, shown in a rose accent below 50.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`evaluateCERArgument`, section 2).
- **Dependencies:** DIA-903. Also: DISC-895 (how the HUD renders the index).
- **Acceptance:**
  - [ ] One genuine item at reliability 90 gives EQI 78.
  - [ ] Adding one pseudo item to that pick drops EQI to 2 or lower.
  - [ ] Three and four genuine items give the same bonus.
- **Test plan:** Table test on those three cases plus the empty list.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` and `apps/web/src/ui/ArgumentationHUD.tsx` (bar colour at 50).
- **Baseline:** `[x]` implemented in the files above.
- **Arabic and RTL:** The index and its bar are numbers with a localized digit style. The bar fills from the right in a right to left page.

### DIA-912 The reasoning depth index counts principles, English causal words and length

- **Parent / sub-features:** area 28. Parent DIA-902. Siblings DIA-911, DIA-913.
- **What it does:** RDI is an integer from 0 to 100 that rewards naming scientific principles, using causal connectors and writing enough.
- **Rules and edge cases:**
  - 1. Formula: the smaller of 35 per picked principle and 70, plus the smaller of 6 per marker and 18, plus 12 when the reasoning has at least 25 words or half the word count below that. The total is rounded and capped at 100.
  - 2. The marker list is 15 English words and phrases: because, consequently, therefore, thus, mechanistically, mediates, catalyzes, inhibits, necessitates, causally, however, whereas, leads to, due to, furthermore.
  - 3. Markers are matched as lower-case substrings of the reasoning plus the rebuttal text together, one point per marker present, not per occurrence. Substring matching means `thus` also matches inside a longer word.
  - 4. Two principles give the 70 ceiling. A third principle adds nothing.
  - 5. AS-BUILT: the marker list is English only, so reasoning written in Arabic earns no marker points and loses up to 18 of 100. This is a language bias in the index, not only a missing translation.
  - 6. Padding the text with the 15 markers raises the score without any real reasoning. The index measures form.
- **Data:** A number on the evaluation object.
- **API and events:** Returned by the evaluate action.
- **UI:** A bar in the telemetry panel.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`evaluateCERArgument`, section 3).
- **Dependencies:** DIA-902.
- **Acceptance:**
  - [ ] Two principles, three markers and 25 words give 70 + 18 + 12 = 100.
  - [ ] The same text in Arabic with no English markers gives 82 at most.
  - [ ] A reasoning text of 10 words with no markers and one principle gives 35 + 5 = 40.
- **Test plan:** Unit tests for the caps and a test documenting the substring match.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` section 3.
- **Baseline:** `[x]` implemented. The English-only marker list is a known gap.
- **Arabic and RTL:** Not Arabic safe as written. An Arabic marker list, or a language-neutral check, is needed before Arabic reasoning can score fairly.

### DIA-913 The completeness score weights claim, evidence, reasoning and rebuttal 20, 35, 30 and 15

- **Parent / sub-features:** area 28. Parent DIA-902. Siblings DIA-911, DIA-912, DIA-914.
- **What it does:** CCS is the McNeill and Krajcik style completeness score from 0 to 100.
- **Rules and edge cases:**
  - 1. Formula: claim score times 0.20, plus 0.35 times 100 if there is at least one genuine evidence pick (30 otherwise), plus 0.30 times 100 if the reasoning has at least 20 words (4 per word below that), plus 0.15 times 100 if a rebuttal of at least 20 characters exists. The sum is rounded.
  - 2. Claim score is 100 when the chosen claim id exists and the statement has at least 15 characters, 70 when the claim exists but the statement is short, and 40 when the claim id is not in the case.
  - 3. A rebuttal counts only by length (20 characters), so twenty spaces trimmed to nothing do not count, but twenty filler letters do.
  - 4. A learner with no genuine evidence still gets 30 percent of the evidence weight, so the floor of CCS for a complete-looking answer is not 0.
  - 5. The score ignores the reliability of evidence and the number of principles. Those are in EQI and RDI.
  - 6. The three scores overlap in what they reward (rebuttal presence also feeds the TAP level and ERS), so they are not independent.
- **Data:** A number on the evaluation object.
- **API and events:** Returned by the evaluate action.
- **UI:** A bar in the telemetry panel.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`evaluateCERArgument`, section 5).
- **Dependencies:** DIA-911, DIA-912. Also: 20-courses-lms/01 (names cer-engine only as unknown-reuse rubric code).
- **Acceptance:**
  - [ ] A full answer with a genuine pick, 20 words of reasoning, a 20 character rebuttal and a 15 character claim gives 100.
  - [ ] The same answer with only pseudo-evidence picks gives 100 minus 24.5, which rounds to 76 (the 30 percent floor still applies).
  - [ ] A claim id not in the case gives a claim contribution of 8, not 20.
- **Test plan:** Table tests at the 20 word and 20 character boundaries.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` section 5.
- **Baseline:** `[x]` implemented in the file above.
- **Arabic and RTL:** Word count splits on whitespace, which works for Arabic. The 20 character rebuttal minimum is counted in code units.

### DIA-914 The Toulmin level ladder has a hole: evidence and a rebuttal without a principle scores level 1

- **Parent / sub-features:** area 28. Parent DIA-902. Sibling DIA-915.
- **What it does:** `tapLevel` places the answer on the Erduran, Osborne and Simon five level scale from 1 to 5.
- **Rules and edge cases:**
  - 1. Level 1 is the default. Level 2 needs at least one genuine evidence pick and no rebuttal, with or without a principle. Level 3, 4 and 5 need a genuine pick, at least one principle and a rebuttal.
  - 2. With those three present: the rebuttal must be longer than 80 characters and the reasoning plus rebuttal must carry at least 2 markers (DIA-912) to reach level 4. Level 5 also needs at least 3 genuine picks. Otherwise the level is 3.
  - 3. AS-BUILT: a genuine pick plus a rebuttal but no principle falls through every branch and stays at level 1. It scores lower than the same answer without a rebuttal (level 2). Adding a rebuttal can lower the level.
  - 4. Level 5 is called an extended multi-rebuttal synthesis in the comments, but the code checks only the count of genuine picks and the rebuttal length. There is one rebuttal field and no multi-rebuttal structure.
  - 5. The feedback sentence depends on the level: level 4 or 5 is exemplary, level 3 asks for a named mechanism, below that asks for explicit rebuttals.
  - 6. A pseudo pick does not lower the level directly. It matters only if it leaves no genuine picks.
- **Data:** An integer from 1 to 5 on the evaluation object.
- **API and events:** Returned by the evaluate action.
- **UI:** A five step stepper in the telemetry panel.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`evaluateCERArgument`, section 6); `apps/web/src/ui/ArgumentationHUD.tsx`.
- **Dependencies:** DIA-911, DIA-912. Also: DISC-895 (level stepper display).
- **Acceptance:**
  - [ ] Genuine pick, one principle and a 30 character rebuttal give level 3.
  - [ ] Genuine pick, no principle and a rebuttal give level 1, and the spec records it as a defect to fix.
  - [ ] Three genuine picks, a principle, an 81 character rebuttal and two markers give level 5.
- **Test plan:** Branch tests for each level, plus a regression test once the hole is closed.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` section 6 and `apps/web/src/ui/ArgumentationHUD.tsx` lines 150 to 165.
- **Baseline:** `[~]` implemented with the level 1 hole.
- **Arabic and RTL:** The stepper shows five steps and its direction follows the page.

### DIA-915 The rigor score blends the four measures and names a mastery band

- **Parent / sub-features:** area 28. Parent DIA-902. Sibling DIA-914.
- **What it does:** ERS from 0 to 100 combines CCS, EQI, RDI and the TAP level, and a band label is picked from it.
- **Rules and edge cases:**
  - 1. Formula: round(0.30 times CCS, plus 0.25 times EQI, plus 0.25 times RDI, plus 0.20 times (TAP / 5 times 100)), capped at 100.
  - 2. Bands: 80 or more is dialectic mastery, 60 to 79 is mechanistically reasoned, 40 to 59 is empirically grounded, below 40 is naive assertion.
  - 3. The telemetry panel shows each band with the TAP level and the ERS range in its label, such as `Level 3 TAP, 60 <= ERS < 80`, and a one line description.
  - 4. A perfect answer reaches 100 only with level 5. With level 4 the best case is 96, and with level 3 it is 92.
  - 5. Because TAP and the others share inputs (DIA-913), a small change in rebuttal text can move CCS, RDI and TAP at once.
  - 6. The ERS is the number that calibrates the review deck (DIA-917). It is not stored and not compared across learners.
- **Data:** Number and a band string on the evaluation object.
- **API and events:** Returned by the evaluate action and used by deck generation.
- **UI:** The headline bar and band card in the telemetry panel.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts`; `apps/web/src/ui/ArgumentationHUD.tsx`.
- **Dependencies:** DIA-911 to DIA-914. Also: DISC-895 (band metadata display).
- **Acceptance:**
  - [ ] An answer with CCS 100, EQI 78, RDI 100 and level 4 gives 30 + 19.5 + 25 + 16 = 90.5, which rounds to 91 and the band dialectic mastery.
  - [ ] ERS 59 is empirically grounded and 60 is mechanistically reasoned.
  - [ ] The best case at level 3 is below 100.
- **Test plan:** Boundary tests at 40, 60 and 80.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` and `apps/web/src/ui/ArgumentationHUD.tsx` band table.
- **Baseline:** `[x]` implemented in the files above.
- **Arabic and RTL:** Band labels are translated strings. The panel layout is mirrored in a right to left page.

### DIA-916 The Socratic counter-arguer is a fixed lookup, not a model

- **Parent / sub-features:** area 28. Parent DIA-901. Siblings DIA-902, DIA-915.
- **What it does:** `generateAdversarialCounterArgument` picks an opposing claim, a supporting evidence item and a stored counter-argument and builds one challenge sentence.
- **Rules and edge cases:**
  - 1. The opposing claim is the first claim whose id differs from the chosen claim, or the first claim if none differs.
  - 2. The evidence is the first genuine item that supports that opposing claim, or the first item in the pool as a fallback.
  - 3. AS-BUILT: the counter-argument text is always `counterArguments[0]` of the case, whatever claim the learner chose. With one counter-argument per case, the quoted counter-claim may not belong to the opposing theorist named in the sentence.
  - 4. The output has the theorist, the counter-claim, the evidence description and a rebuttal challenge prompt. It is deterministic for the same input and uses no network or model.
  - 5. The studio computes it locally with a memo on the chosen claim. The API action `counter_argue` returns the same object.
  - 6. The learner's rebuttal is not checked against the counter-argument. Only its length and markers count (DIA-913, DIA-914).
- **Data:** None stored.
- **API and events:** `counter_argue` on `POST /api/argumentation`; the server, MCP and CLI counterparts (DIA-919).
- **UI:** A challenge panel in the reasoning tab.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`generateAdversarialCounterArgument`).
- **Dependencies:** DIA-901.
- **Acceptance:**
  - [ ] The same claim id always returns the same challenge.
  - [ ] Choosing the second claim returns the first claim as the opponent.
  - [ ] The counter-claim text equals the case's single stored counter-argument.
- **Test plan:** Unit test of both opponent branches and a content test that each case's counter-argument matches its opposing claim.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` section 4.
- **Baseline:** `[x]` implemented. The mismatch is a content defect to fix.
- **Arabic and RTL:** The challenge sentence is English. Quotation marks around the counter-claim need bidirectional isolation in a right to left page.
