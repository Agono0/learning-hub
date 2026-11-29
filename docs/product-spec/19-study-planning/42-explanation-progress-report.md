# 19.42 Explanation practice progress report

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/report.ts` (62 lines, read in full): session reporting and export for explanation practice; an attempt holds fact id, prompt style, score, band and day number; `bandHistogram` counts attempts per band and always lists all five bands (restating, shallow, developing, solid, deep); `styleMeans` gives the rounded mean score and count per prompt style sorted from the lowest mean, ties by style name; `trend(attempts, window)` returns the mean of the last window attempts minus the mean of the window before, rounded, with a default window of 5 and none when there are fewer than twice the window; `toMarkdown(facts, states)` writes a bank file with a heading, one bullet per fact with its id and statement and a progress line (best score out of 100, level and attempts, or not attempted, plus key terms). The scores are rubric heuristics and are for the learner only.

### PLN-427 A histogram that always has five bands

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** The band count shows all five bands, even those with zero.
- **Rules and edge cases:**
  - 1. 1. Bands are restating, shallow, developing, solid and deep.
  - 2. 2. Each band is listed with its count, zero included.
  - 3. 3. The counts sum to the number of attempts.
  - 4. 4. The order is fixed from restating to deep.
  - 5. 5. The histogram is for the learner only.
  - 6. 6. It has a text table as well as bars.
  - 7. 7. A band is a rubric reading and not a verdict on the learner.
  - 8. 8. A test with 3 attempts in 2 bands asserts five keys and a sum of 3.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a histogram with a table.
- **Repo placement:** `packages/core/src/elaborative-interrogation/report.ts:12`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] All five bands appear.
  - [ ] Counts sum right.
- **Test plan:** a five-key test; a sum test; a zero test.
- **Sources:** `packages/core/src/elaborative-interrogation/report.ts:11` to `:25`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Band names are bilingual.

### PLN-428 Which prompt styles are hardest

- **Parent / sub-features:** PLN-427.
- **What it does:** A mean score per prompt style shows where practice is hardest.
- **Rules and edge cases:**
  - 1. 1. Each style has a mean score and a count.
  - 2. 2. The mean is rounded to a whole number.
  - 3. 3. Styles are listed from the lowest mean.
  - 4. 4. Ties are sorted by style name.
  - 5. 5. A style with one attempt is shown with its count so the learner sees how little data it has.
  - 6. 6. The list is private.
  - 7. 7. It is a pointer to practice and not a grade.
  - 8. 8. A test with two styles at means 60 and 80 asserts the order, and a tie asserts name order.
- **Data:** none.
- **API and events:** none.
- **UI:** a style list with counts.
- **Repo placement:** `packages/core/src/elaborative-interrogation/report.ts:28`.
- **Dependencies:** PLN-427.
- **Acceptance:**
  - [ ] The order is exact.
  - [ ] Counts are shown.
- **Test plan:** an order test; a tie test; a one-attempt test.
- **Sources:** `packages/core/src/elaborative-interrogation/report.ts:27` to `:42`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The list mirrors.

### PLN-429 A trend that needs enough data

- **Parent / sub-features:** PLN-427.
- **What it does:** A trend compares the last attempts with the ones before and is shown only with enough data.
- **Rules and edge cases:**
  - 1. 1. The window is 5 by default.
  - 2. 2. The trend is the mean of the last 5 minus the mean of the 5 before, rounded.
  - 3. 3. With fewer than 10 attempts the trend is none.
  - 4. 4. None is shown as not enough data and not as zero.
  - 5. 5. A negative trend gets calm wording.
  - 6. 6. The trend is private.
  - 7. 7. The window can be changed.
  - 8. 8. A test with 10 attempts of 40 then 60 asserts a trend of 20, and 9 attempts asserts none.
- **Data:** none.
- **API and events:** none.
- **UI:** a trend line.
- **Repo placement:** `packages/core/src/elaborative-interrogation/report.ts:45`.
- **Dependencies:** PLN-427.
- **Acceptance:**
  - [ ] The window is exact.
  - [ ] A short history gives none.
- **Test plan:** a 20 test; a nine test; a negative test.
- **Sources:** `packages/core/src/elaborative-interrogation/report.ts:44` to `:52`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The line uses the user's numerals.

### PLN-430 A Markdown export of the bank

- **Parent / sub-features:** PLN-427.
- **What it does:** The bank and its progress can be exported as a plain Markdown file.
- **Rules and edge cases:**
  - 1. 1. The file starts with the heading Elaborative Interrogation bank.
  - 2. 2. Each fact is a bullet with its id and statement.
  - 3. 3. A second line shows best score out of 100, level and attempts, or not attempted.
  - 4. 4. Key terms are listed when present.
  - 5. 5. The file ends with one newline.
  - 6. 6. The export is built on the device.
  - 7. 7. The export holds the learner's own facts only.
  - 8. 8. A test exports two facts, one attempted, and asserts the two progress lines.
- **Data:** none.
- **API and events:** none.
- **UI:** an export button.
- **Repo placement:** `packages/core/src/elaborative-interrogation/report.ts:55`.
- **Dependencies:** PLN-427.
- **Acceptance:**
  - [ ] The format is exact.
  - [ ] Nothing leaves the device.
- **Test plan:** a format test; a not-attempted test; a key-terms test.
- **Sources:** `packages/core/src/elaborative-interrogation/report.ts:54` to `:62`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The file keeps Arabic text as written, and the heading is English.

### PLN-431 Attempts are the record

- **Parent / sub-features:** PLN-427.
- **What it does:** A report is built from a plain list of attempts.
- **Rules and edge cases:**
  - 1. 1. An attempt holds the fact id, the style, the score, the band and the day.
  - 2. 2. The score is 0 to 100 from the rubric.
  - 3. 3. All report functions are pure.
  - 4. 4. The same attempts give the same report.
  - 5. 5. Attempts are stored locally.
  - 6. 6. An attempt is never shared unless the learner shares it.
  - 7. 7. A rubric score is a heuristic and is marked as such.
  - 8. 8. A test builds the report twice from one list and asserts equal output.
- **Data:** attempts.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/report.ts:4`.
- **Dependencies:** PLN-427.
- **Acceptance:**
  - [ ] Reports are repeatable.
  - [ ] Attempts stay local.
- **Test plan:** a repeat test; a local test; a heuristic-note test.
- **Sources:** `packages/core/src/elaborative-interrogation/report.ts:4` to `:10`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-432 Progress view without pressure

- **Parent / sub-features:** PLN-427.
- **What it does:** The progress view is calm and gives the learner choices.
- **Rules and edge cases:**
  - 1. 1. It shows the histogram, the style list and the trend.
  - 2. 2. It never shows a rank or a comparison with others.
  - 3. 3. It never shows a streak that can break.
  - 4. 4. It offers one next step, such as practising the hardest style.
  - 5. 5. A low trend gets kind wording.
  - 6. 6. The learner can hide any block.
  - 7. 7. Nothing in it moves coins.
  - 8. 8. A test lists the fields shown and asserts no rank or streak field.
- **Data:** none.
- **API and events:** none.
- **UI:** a progress page.
- **Repo placement:** `packages/core/src/elaborative-interrogation/report.ts:1`.
- **Dependencies:** PLN-427.
- **Acceptance:**
  - [ ] No rank or streak exists.
  - [ ] One next step is offered.
- **Test plan:** a field-list test; a wording test; a hide test.
- **Sources:** `packages/core/src/elaborative-interrogation/report.ts:1` to `:62`.
- **Baseline:** `[~]` the data exists, the page `[unverified]`.
- **Arabic and RTL:** The page mirrors.
