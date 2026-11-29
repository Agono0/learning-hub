# 20.40 Explanation calibration

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/calibration.ts` (104 lines, read in full): before seeing a grade the learner predicts how well they explained (0 to 100) and the prediction is compared with the rubric score; the header cites Dunning and Kruger 1999 and Bjork, Dunlosky and Kornell 2013 and says the code is pure and deterministic; `calibrationPointSchema` has predicted and actual from 0 to 100; `classifyBias` uses a plus or minus 8 point dead zone (over 8 is overconfident, under minus 8 underconfident, else well-calibrated); `calibrationReport` gives n, mean bias (predicted minus actual, rounded to one decimal), mean absolute error, a Brier style score on values scaled to 0 to 1 (three decimals, lower is better), a Pearson correlation as resolution (null under 3 points or when either side has no spread), the bias class and one advice sentence; with no points the report says to predict before each check; `calibratedLevel` moves a prompt level down by one for overconfident learners and up by one for underconfident learners, within 1 to 4, and only from 5 points. The actual score comes from a rubric, which is a heuristic and not a verified grade.

### LMS-325 Predict before the grade

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** The learner predicts their score before seeing the rubric result.
- **Rules and edge cases:**
  - 1. 1. The prediction is a number from 0 to 100.
  - 2. 2. It is entered before the grade is shown.
  - 3. 3. After the grade the pair of predicted and actual is saved.
  - 4. 4. A learner can skip the prediction, and a skipped one is not saved as a pair.
  - 5. 5. The prediction is private.
  - 6. 6. A prediction outside 0 to 100 is refused.
  - 7. 7. The actual value comes from the rubric and is shown as such.
  - 8. 8. A test saves a pair of 70 and 55 and asserts both are kept, and 101 is refused.
- **Data:** calibration points.
- **API and events:** none.
- **UI:** a slider before submit.
- **Repo placement:** `packages/core/src/elaborative-interrogation/calibration.ts:11`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Predictions come first.
  - [ ] Skips save nothing.
- **Test plan:** a pair test; a range test; a skip test.
- **Sources:** `packages/core/src/elaborative-interrogation/calibration.ts:1` to `:14`.
- **Baseline:** `[x]` the schema exists, the slider `[unverified]`.
- **Arabic and RTL:** The slider mirrors and uses the user's numerals.

### LMS-326 Bias with a dead zone

- **Parent / sub-features:** LMS-325.
- **What it does:** Bias is named only when it is clear of noise.
- **Rules and edge cases:**
  - 1. 1. Mean bias is the average of predicted minus actual.
  - 2. 2. Over 8 points is overconfident.
  - 3. 3. Under minus 8 points is underconfident.
  - 4. 4. Between is well-calibrated, with the edges at exactly 8 and minus 8 well-calibrated.
  - 5. 5. The label is for the learner only.
  - 6. 6. The label never moves coins or ranks.
  - 7. 7. The dead zone is a constant and tests import it, a proposal since it is inline.
  - 8. 8. A test asserts labels for bias 9, 8, 0, minus 8 and minus 9.
- **Data:** none.
- **API and events:** none.
- **UI:** a bias chip.
- **Repo placement:** `packages/core/src/elaborative-interrogation/calibration.ts:34`.
- **Dependencies:** LMS-325.
- **Acceptance:**
  - [ ] The edges are exact.
  - [ ] The label is private.
- **Test plan:** a five-value test; an edge test; a private test.
- **Sources:** `packages/core/src/elaborative-interrogation/calibration.ts:33` to `:38`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The chip is bilingual.

### LMS-327 The calibration report

- **Parent / sub-features:** LMS-325.
- **What it does:** A report gives bias, error, a Brier score and a correlation with plain advice.
- **Rules and edge cases:**
  - 1. 1. n is the number of pairs.
  - 2. 2. Mean bias and mean absolute error are in points, to one decimal.
  - 3. 3. The Brier style score is the mean of squared differences on a 0 to 1 scale, to three decimals, and lower is better.
  - 4. 4. Resolution is the Pearson correlation of predicted and actual, or none under 3 pairs or without spread.
  - 5. 5. Advice is one sentence by class.
  - 6. 6. With no pairs the advice says to predict before each check and n is 0.
  - 7. 7. The report is computed on the device.
  - 8. 8. A test with pairs 80 and 60, 70 and 50 asserts mean bias 20, mae 20 and brier 0.04.
- **Data:** none.
- **API and events:** none.
- **UI:** a report card.
- **Repo placement:** `packages/core/src/elaborative-interrogation/calibration.ts:62`.
- **Dependencies:** LMS-325.
- **Acceptance:**
  - [ ] The numbers are exact.
  - [ ] The empty report has advice.
- **Test plan:** a numbers test; an empty test; a correlation-null test.
- **Sources:** `packages/core/src/elaborative-interrogation/calibration.ts:62` to `:93`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals, advice is English in code and an Arabic version is a gap.

### LMS-328 Correlation needs spread and volume

- **Parent / sub-features:** LMS-325.
- **What it does:** Resolution is shown only when the data can support it.
- **Rules and edge cases:**
  - 1. 1. Under 3 pairs the correlation is none.
  - 2. 2. If every prediction is equal, or every actual is equal, it is none.
  - 3. 3. Otherwise it is the Pearson value rounded to two decimals.
  - 4. 4. The screen says none as not enough data and not as zero.
  - 5. 5. A value near 1 means the learner ranks their own answers well.
  - 6. 6. A correlation is not a grade.
  - 7. 7. A bad value gets calm wording.
  - 8. 8. A test with equal predictions asserts none, and with 3 perfect pairs asserts 1.
- **Data:** none.
- **API and events:** none.
- **UI:** a resolution line.
- **Repo placement:** `packages/core/src/elaborative-interrogation/calibration.ts:41` to `:59`.
- **Dependencies:** LMS-325.
- **Acceptance:**
  - [ ] Edge cases give none.
  - [ ] None is not shown as zero.
- **Test plan:** an under-3 test; a no-spread test; a perfect test.
- **Sources:** `packages/core/src/elaborative-interrogation/calibration.ts:41` to `:59`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The line mirrors.

### LMS-329 Advice by class

- **Parent / sub-features:** LMS-325.
- **What it does:** Each class gets one calm sentence that tells the learner what to try.
- **Rules and edge cases:**
  - 1. 1. Overconfident advice says to check for a reason and own words before submitting.
  - 2. 2. Underconfident advice says the learner explains better than they think and may try harder prompt styles.
  - 3. 3. Well-calibrated advice says to keep predicting.
  - 4. 4. No advice shames.
  - 5. 5. Advice is shown with the report only.
  - 6. 6. Advice is for the learner, never for a tutor or group, unless the learner shares.
  - 7. 7. Advice text is a string table with a bilingual version, a proposal.
  - 8. 8. A test asserts a non-empty advice for each class and no word from a banned shaming list.
- **Data:** none.
- **API and events:** none.
- **UI:** an advice line.
- **Repo placement:** `packages/core/src/elaborative-interrogation/calibration.ts:80` to `:90`.
- **Dependencies:** LMS-325.
- **Acceptance:**
  - [ ] Each class has advice.
  - [ ] Advice is calm.
- **Test plan:** a class test; a tone test; a private test.
- **Sources:** `packages/core/src/elaborative-interrogation/calibration.ts:80` to `:90`.
- **Baseline:** `[x]` English exists, Arabic `[ ]`.
- **Arabic and RTL:** An Arabic string table is needed.

### LMS-330 Calibration moves prompt level

- **Parent / sub-features:** LMS-325.
- **What it does:** After 5 pairs an overconfident learner stays one level lower and an underconfident one goes one up.
- **Rules and edge cases:**
  - 1. 1. Levels run from 1 to 4.
  - 2. 2. Under 5 pairs the level does not change.
  - 3. 3. Overconfident gives level minus 1, not below 1.
  - 4. 4. Underconfident gives level plus 1, not above 4.
  - 5. 5. Well-calibrated keeps the level.
  - 6. 6. The learner is told when the level was adjusted and why.
  - 7. 7. The learner can override the level.
  - 8. 8. A test asserts level 3 with overconfident and 5 pairs gives 2, and with 4 pairs gives 3.
- **Data:** none.
- **API and events:** none.
- **UI:** an adjusted-level note.
- **Repo placement:** `packages/core/src/elaborative-interrogation/calibration.ts:98`.
- **Dependencies:** LMS-325.
- **Acceptance:**
  - [ ] The pair minimum is 5.
  - [ ] Levels stay in 1 to 4.
- **Test plan:** a minus test; a plus test; an under-5 test.
- **Sources:** `packages/core/src/elaborative-interrogation/calibration.ts:97` to `:104`.
- **Baseline:** `[x]` exists, the note and override `[ ]`.
- **Arabic and RTL:** The note mirrors.
