# 19.61 Difficulty audit technique mix

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/difficulty-audit/index.ts` lines 1 to 330 (technique table, inputs, mix audit, start of the fluency risk section). Lines 330 to 775 were not read. Tests were not run and the page and route were not read in this entry. Findings: the schema comment says unknown ids are rejected but the record accepts any string; one comment does not match its field; the scores are code choices and not published numbers; the citations are unchecked and marked [unverified]; the dividend must never be shown against other people.

### PLN-547 Technique table

- **Parent / sub-features:** PLN-502
- **What it does:** A fixed table lists ten study techniques with a utility tier and a score.
- **Rules and edge cases:**
  - 1. The table holds ten techniques: practice testing, distributed practice, interleaved practice, self explanation, elaborative interrogation, rereading, highlighting, summarization, keyword mnemonic and imagery for text.
  - 2. Each has an id, a label, a tier of high, moderate or low, a score from 0 to 100 and a note.
  - 3. The scores are 95, 92, 60, 58, 55, 25, 22, 28, 27 and 26.
  - 4. The header comment maps high to 90, moderate to 60 and low to 25 and lets scores vary within a tier, so the scores are the code authors choice and not published numbers, a finding.
  - 5. The summarization note says low to moderate while its tier is low, a finding.
  - 6. A lookup function returns the profile for an id or nothing.
  - 7. The id list is derived from the table.
  - 8. A test asserts ten ids, no duplicates and tiers that match the score bands.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:36` to `:118`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:36` to `:118`
- **Baseline:** `[x]` exists, summarization tier `[~]`.
- **Arabic and RTL:** Technique labels and guidance are English text; the Arabic labels are a proposal, and the layout mirrors for RTL.

### PLN-548 Technique notes and evidence claims

- **Parent / sub-features:** PLN-502
- **What it does:** Each technique carries a note that cites a paper and a claim.
- **Rules and edge cases:**
  - 1. Every note starts with the 2013 monograph name and a tier word.
  - 2. Some notes cite a second paper, such as one for the testing effect and one for spacing gaps.
  - 3. Notes make direct claims, for example that highlighting can hurt inference questions and that rereading is among the least effective.
  - 4. The notes are authored text and none was checked against a paper in this lane, so each is [unverified].
  - 5. The screen must show the citation with the claim so a learner can look it up, a proposal.
  - 6. The tone is plain, but words like trap and illusion may shame a learner, a finding for the copy review.
  - 7. No note gives a numeric effect size, and the comment says so on purpose.
  - 8. A test asserts every note has a citation string.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:46` to `:118`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:46` to `:118`
- **Baseline:** `[x]` exists, review `[ ]`.
- **Arabic and RTL:** Technique labels and guidance are English text; the Arabic labels are a proposal, and the layout mirrors for RTL.

### PLN-549 Self report input

- **Parent / sub-features:** PLN-502
- **What it does:** The audit takes minutes per technique over a window chosen by the learner.
- **Rules and edge cases:**
  - 1. The window is a whole number of days from 1 to 28 and defaults to 7.
  - 2. Minutes per technique are numbers from 0 to 10000 in a record keyed by any string.
  - 3. The record key is a plain string, so unknown ids pass the schema although a comment says they are rejected, a finding.
  - 4. An optional note of up to 500 characters is allowed, and the comment above it speaks of cards from reading sources, which does not match, a finding.
  - 5. The request body adds a time zone offset from minus 720 to 840 minutes.
  - 6. The offset is used by the server to derive telemetry, per its comment.
  - 7. Ten thousand minutes in one technique exceeds the minutes in a 28 day window, a finding.
  - 8. A test asserts the limits and the unknown id case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:120` to `:150`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:120` to `:150`
- **Baseline:** `[x]` exists, key check `[ ]`, cap `[ ]`.
- **Arabic and RTL:** Technique labels and guidance are English text; the Arabic labels are a proposal, and the layout mirrors for RTL.

### PLN-550 Measured telemetry input

- **Parent / sub-features:** PLN-502
- **What it does:** The audit also takes numbers the app measures from review logs.
- **Rules and edge cases:**
  - 1. Retrieval minutes are the sum of review times in the window.
  - 2. Session count is the count of distinct day and deck pairs.
  - 3. A list holds retrieval minutes per day with day zero as today.
  - 4. Two counts give consecutive same deck reviews and total reviews for interleaving.
  - 5. A count gives distinct decks touched.
  - 6. An empty value object with all zeros and an empty list is exported.
  - 7. The telemetry never leaves the device unless sync is on, which this file does not decide.
  - 8. A test asserts the schema and the empty object.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:152` to `:185`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:152` to `:185`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Technique labels and guidance are English text; the Arabic labels are a proposal, and the layout mirrors for RTL.

### PLN-551 Technique mix audit result

- **Parent / sub-features:** PLN-502
- **What it does:** The audit turns the minutes into shares, a dividend score and a status.
- **Rules and edge cases:**
  - 1. Unknown ids and zero minutes are dropped before the sum.
  - 2. With a zero total the result is no data with a message that asks the learner to log real study.
  - 3. Each share is minutes over total, rounded to three places, with a weighted contribution of share times score.
  - 4. The shares are sorted with the most minutes first.
  - 5. The difficulty dividend is the sum of weighted contributions, from 0 to 100.
  - 6. Low and high tier minutes are summed and the biggest technique is named.
  - 7. A low tier share of 0.6 or more gives fluency trap; a dividend of 75 or more with a high tier share of 0.5 or more gives healthy; anything else is mixed.
  - 8. A test covers no data, each status, the boundaries 0.6 and 0.5 and the rounding.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:187` to `:297`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:187` to `:297`
- **Baseline:** `[x]` exists, boundary tests `[ ]`.
- **Arabic and RTL:** Technique labels and guidance are English text; the Arabic labels are a proposal, and the layout mirrors for RTL.

### PLN-552 Audit status wording and the one person rule

- **Parent / sub-features:** PLN-502
- **What it does:** The audit gives a number about the learner's own habits and must not rank people.
- **Rules and edge cases:**
  - 1. The dividend and the status describe one person's own study mix over their own window.
  - 2. No screen shows the dividend next to another learner's.
  - 3. No league, group or leaderboard may use the dividend, a rule.
  - 4. The status words fluency trap and healthy are labels for habits, not for the person.
  - 5. Self report is the input for most techniques, so the number is as honest as the input, which the file comment states.
  - 6. The guidance text for the trap status tells the learner to follow a substitution plan, which is built in a later part not read here.
  - 7. The dividend is not a grade and a course never uses it for a mark.
  - 8. A test asserts that no export or group payload carries the dividend.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:187` to `:297`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:187` to `:297`
- **Baseline:** `[ ]` rule items, labels `[x]`.
- **Arabic and RTL:** Technique labels and guidance are English text; the Arabic labels are a proposal, and the layout mirrors for RTL.
