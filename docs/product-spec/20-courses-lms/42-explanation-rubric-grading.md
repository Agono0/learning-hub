# 20.42 Explanation rubric grading

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/engine.ts` (668 lines; header, marker lists, `overlapWithSource`, `novelShare`, `countMarkers` and `gradeExplanation` at lines 394 to 505 read): the header says all logic is deterministic, grades are transparent heuristics and never an opaque score; `gradeExplanation(fact, answer)` returns a total out of 100, a band, a rubric list, a copied flag and feedback lines, with six visible rubric items: length (15 at 40 words or more, 12 at 25, 8 at 15, 4 at 8, else 0), causal reasoning (25 max from reason words plus at most one contrast word, scored 0, 10, 18, 24, 25 for 0 to 4 links), key ideas covered (20 times the covered share of key terms, or of the first 6 content words of the fact when no key terms), own words (20 times novel share over 0.6, capped, and 0 when copied), links to prior knowledge (5 per example or analogy marker, at most 2) and specificity (up to 10 from long words of 7 or more letters at 2 each plus 2 for a number, minus 3 per hedge, floor 0); copied means overlap with the source of 0.8 or more and novel share under 0.25; bands are restating when copied, then deep at 80 or more, solid at 62, developing at 42, else shallow; the code comment says to surface it as coaching and never as a hard fail. Marker lists are English, so Arabic answers are graded poorly, a finding.

### LMS-337 Six visible rubric items

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** A grade shows six items so the learner sees exactly why.
- **Rules and edge cases:**
  - 1. 1. The items are length, causal reasoning, key ideas, own words, links and specificity.
  - 2. 2. Their maxima are 15, 25, 20, 20, 10 and 10, total 100.
  - 3. 3. Each item has a label, a score, a maximum and a short note.
  - 4. 4. The total is the sum, kept between 0 and 100.
  - 5. 5. Feedback lines name what to improve.
  - 6. 6. With no feedback the line says to try a harder prompt style.
  - 7. 7. The grade is coaching and never a hard fail.
  - 8. 8. A test grades one answer and asserts six items, maxima summing to 100 and a total equal to the item sum.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a rubric table with notes.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:394`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Six items are shown.
  - [ ] The total is the sum.
- **Test plan:** a six-item test; a sum test; a no-feedback test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:1` to `:12` and `:386` to `:505`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Item labels are English in code, Arabic labels are a gap.

### LMS-338 Length and causal scores

- **Parent / sub-features:** LMS-337.
- **What it does:** Length and reason words earn fixed points.
- **Rules and edge cases:**
  - 1. 1. 40 words or more give 15, 25 give 12, 15 give 8, 8 give 4, fewer give 0.
  - 2. 2. Under 15 words the feedback asks for a couple of full sentences.
  - 3. 3. Reason words count: because, therefore, since, leads to, causes and the rest of the list.
  - 4. 4. At most one contrast word adds to the count.
  - 5. 5. The count is capped at 4.
  - 6. 6. Counts of 0 to 4 give 0, 10, 18, 24 and 25 points.
  - 7. 7. With 0 links the feedback asks for a reason word.
  - 8. 8. A test asserts scores for 7, 8, 15, 25 and 40 words and for 0 to 4 links.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:403` to `:418`.
- **Dependencies:** LMS-337.
- **Acceptance:**
  - [ ] The tables are exact.
  - [ ] Feedback fires at the right times.
- **Test plan:** a length test; a causal test; a feedback test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:403` to `:418`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The reason word list is English, a major gap for Arabic.

### LMS-339 Copying is caught

- **Parent / sub-features:** LMS-337.
- **What it does:** An answer that mostly repeats the fact gets no credit for own words.
- **Rules and edge cases:**
  - 1. 1. Overlap is the share of the fact's content words found in the answer.
  - 2. 2. Novel share is the share of the answer's distinct content words that are not in the fact.
  - 3. 3. Copied means overlap of 0.8 or more and novel share under 0.25.
  - 4. 4. A copied answer scores 0 for own words and gets the band restating.
  - 5. 5. Otherwise own words is 20 times novel share over 0.6, capped at 20.
  - 6. 6. Feedback tells the learner to use their own words and add the reason.
  - 7. 7. A copied answer maps to rating 1, per PLN-421.
  - 8. 8. A test pastes the fact and asserts copied, 0 and restating, and a reworded answer asserts not copied.
- **Data:** none.
- **API and events:** none.
- **UI:** a copied note.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:358` to `:392` and `:437` to `:445`.
- **Dependencies:** LMS-337, PLN-421.
- **Acceptance:**
  - [ ] A paste is caught.
  - [ ] The thresholds are exact.
- **Test plan:** a paste test; a reworded test; a threshold test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:358` to `:392` and `:437` to `:445`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Content words are English oriented, so Arabic overlap is approximate, a gap.

### LMS-340 Key idea coverage

- **Parent / sub-features:** LMS-337.
- **What it does:** Coverage counts how many key terms the answer touches.
- **Rules and edge cases:**
  - 1. 1. Key terms are the author's, up to 12 per fact.
  - 2. 2. Without key terms the first 6 content words of the fact are used.
  - 3. 3. Coverage is the share of distinct terms found in the answer.
  - 4. 4. The score is 20 times that share, rounded.
  - 5. 5. Under half covered the feedback asks for more key ideas.
  - 6. 6. No terms gives 0 and no feedback.
  - 7. 7. The note shows covered over total.
  - 8. 8. A test with 4 terms and 2 found asserts 10 and the feedback line.
- **Data:** none.
- **API and events:** none.
- **UI:** a covered over total note.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:420` to `:432`.
- **Dependencies:** LMS-337.
- **Acceptance:**
  - [ ] The share is exact.
  - [ ] The fallback is 6 words.
- **Test plan:** a half test; a fallback test; a no-terms test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:420` to `:432`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Arabic terms match only on exact forms, a gap.

### LMS-341 Links and specificity

- **Parent / sub-features:** LMS-337.
- **What it does:** Examples and analogies earn points, and hedges cost points.
- **Rules and edge cases:**
  - 1. 1. Each example or analogy marker adds 5, at most 2 markers.
  - 2. 2. With no link the feedback asks for an example or analogy.
  - 3. 3. Specificity is 2 per distinct long word of 7 letters or more, plus 2 for any digit, capped at 10.
  - 4. 4. Each hedge word subtracts 3, and the result is not below 0.
  - 5. 5. Hedges suggest a gap, so feedback asks the learner to note what they are unsure of.
  - 6. 6. A hedge is never a penalty on the learner beyond points.
  - 7. 7. The note says no hedging when there is none.
  - 8. 8. A test with 3 long words, a number and 1 hedge asserts 6 plus 2 minus 3 equal 5.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:434` to `:447`.
- **Dependencies:** LMS-337.
- **Acceptance:**
  - [ ] The formula is exact.
  - [ ] Hedges do not go below 0.
- **Test plan:** a link test; a hedge test; a floor test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:447` to `:462`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Marker lists and long word length are English tuned, a gap for Arabic.

### LMS-342 Bands and the limits of the grade

- **Parent / sub-features:** LMS-337.
- **What it does:** Totals map to five bands, and the screen says the grade is a heuristic and not a judge of truth.
- **Rules and edge cases:**
  - 1. 1. Restating is any copied answer.
  - 2. 2. Deep is 80 or more, solid is 62 to 79, developing is 42 to 61 and shallow is under 42.
  - 3. 3. The grade rewards wording and reasoning and does not check whether the answer is true.
  - 4. 4. A correct answer in unusual words can score low, and a fluent wrong answer can score high.
  - 5. 5. The screen says so near the grade.
  - 6. 6. The learner can disagree and re-rate themselves, `proposal`.
  - 7. 7. No band is shared as proof or ranks anyone.
  - 8. 8. A test asserts band edges at 41, 42, 61, 62, 79 and 80.
- **Data:** none.
- **API and events:** none.
- **UI:** a band with a limits note.
- **Repo placement:** `packages/core/src/elaborative-interrogation/engine.ts:479` to `:488`.
- **Dependencies:** LMS-337.
- **Acceptance:**
  - [ ] The edges are exact.
  - [ ] The limit is stated.
- **Test plan:** an edge test; a note test; a no-rank test.
- **Sources:** `packages/core/src/elaborative-interrogation/engine.ts:386` to `:392` and `:479` to `:488`.
- **Baseline:** `[x]` the bands exist, the note and re-rate `[ ]`.
- **Arabic and RTL:** The note mirrors.
