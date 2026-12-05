# 20.47 Reciprocal teaching engine

**Status:** reachable - `packages/core/src/reciprocal-teaching/reciprocal-engine.ts` exists and the import graph reaches it; `packages/core/tests/reciprocal-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/reciprocal-teaching/reciprocal-engine.ts` (733 lines): lines 1 to 600 were read; the peer turn text builder and the deck generator at lines 600 to 733 were not read. The word lists and passages in `content.ts` (509 lines) were not read. Tests were not run. Findings: scores come from keyword counts and word counts, so they measure wording and not understanding; connector matching is by substring; a clarifier turn counts as a successful repair when its elaboration score reaches 60 even with no misconception named; the empty session fixes scores at 10; band cut points and weights are fixed numbers with no source here beyond the cited papers. Scores here must never be shown as a mark for a person.

### LMS-370 Reciprocal roles and turn shape

- **Parent / sub-features:** LMS-074
- **What it does:** A dialogue turn carries a role, an engagement level and an elaboration score.
- **Rules and edge cases:**
  - 1. The four roles are questioner, clarifier, summarizer and predictor.
  - 2. The four engagement levels are passive, active, constructive and interactive.
  - 3. A turn has an id, a speaker of user, peer agent or tutor, a role, an index, text of at least one character, a time and optional links to a stem, a target turn and a resolved misconception.
  - 4. The elaboration score is 0 to 100.
  - 5. Question stems have four categories and a target level.
  - 6. The schemas validate every boundary.
  - 7. The time is a number set by the caller.
  - 8. A test asserts an empty text is refused and a score of 101 is refused.
- **Data:** dialogue turns and passages.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:37` to `:111`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:37` to `:111`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-371 Passage shape

- **Parent / sub-features:** LMS-074
- **What it does:** A text passage holds the reading and its prompts.
- **Rules and edge cases:**
  - 1. A passage has an id, title, discipline, difficulty, word count, content, core thesis and key mechanisms.
  - 2. Disciplines are evolutionary biology, computer science, astrophysics, macroeconomics and neurobiology.
  - 3. Difficulty is introductory, intermediate or advanced.
  - 4. A passage lists common misconceptions with a clarification and evidence, plus stems and prediction prompts with a falsification case.
  - 5. The word count is a number given in data, so it may not match the content, a finding.
  - 6. The five passages live in `content.ts`, so a new one needs a release.
  - 7. Passage claims were not checked here and need an expert review.
  - 8. A test asserts the stated word count is within a tolerance of the real count.
- **Data:** five passages in code.
- **API and events:** none.
- **UI:** A passage picker.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:77` to `:96`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:77` to `:96`
- **Baseline:** `[x]` shape exists, count check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-372 Engagement level classifier

- **Parent / sub-features:** LMS-074
- **What it does:** One turn is placed on the passive to interactive scale by simple rules.
- **Rules and edge cases:**
  - 1. Causal connectors and interactive markers are counted by substring in the lower case text.
  - 2. Shared words longer than four letters with the previous turn give a ratio.
  - 3. A responsive turn of at least 15 words with a marker, or a shared ratio over 0.15 and one connector, is interactive.
  - 4. Two connectors, or one connector and 25 words, is constructive.
  - 5. Ten words or more is active and anything shorter is passive.
  - 6. The causal score is 22 per connector plus 20 for over 35 words or the word count, capped at 100, and capped at 20 for passive.
  - 7. Substring matching counts a connector inside another word, a finding.
  - 8. A test asserts the boundaries at 9 and 10 words and 14 and 15 words.
- **Data:** none.
- **API and events:** none.
- **UI:** A label on each turn, shown to the learner only.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:206` to `:303`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:206` to `:303`
- **Baseline:** `[x]` exists, whole word match `[ ]`.
- **Arabic and RTL:** The word lists and counts are English only; Arabic dialogue would score as passive, a finding that needs Arabic lists.

### LMS-373 Engagement and balance scores

- **Parent / sub-features:** LMS-074
- **What it does:** Two scores summarize the mix of levels and of roles.
- **Rules and edge cases:**
  - 1. The composite score weights passive 0.1, active 0.35, constructive 0.75 and interactive 1.0 by the share of user turns, scaled to 100.
  - 2. Only user turns count.
  - 3. The balance score is the entropy of the role shares over the entropy of four equal roles, scaled to 100.
  - 4. The dominant role is the first role with the highest count in the listed order.
  - 5. Roles with no turns are listed as neglected.
  - 6. Ratios are rounded to two places in the result.
  - 7. The balance score is 0 for one role and 100 for an even split of four.
  - 8. A test asserts the two extremes.
- **Data:** none.
- **API and events:** none.
- **UI:** A role chart with no rank of people.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:356` to `:419`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:356` to `:419`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-374 Elaboration depth index

- **Parent / sub-features:** LMS-074
- **What it does:** A depth number is built from the elaboration scores and connector density.
- **Rules and edge cases:**
  - 1. The average is the rounded mean of the stored turn scores.
  - 2. The connector density is the connector count per user turn.
  - 3. The index is 0.7 times the average plus up to 30 from density at 15 per connector, capped at 100.
  - 4. Depth is superficial below 35, moderate from 35, deep from 60 and profound from 80.
  - 5. Connectors are counted by substring again.
  - 6. The stored turn score comes from the caller, which this file does not set, a finding.
  - 7. The label is feedback on wording.
  - 8. A test asserts 34 and 35, 59 and 60, 79 and 80.
- **Data:** none.
- **API and events:** none.
- **UI:** A depth label with the tips.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:421` to `:440`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:421` to `:440`
- **Baseline:** `[x]` exists, caller of score `[ ]` unverified.
- **Arabic and RTL:** Connector counts need Arabic connectors.

### LMS-375 Repair ratio and maturity score

- **Parent / sub-features:** LMS-074
- **What it does:** Clarifier turns count as repairs and feed a combined score.
- **Rules and edge cases:**
  - 1. Each clarifier turn is an attempted repair.
  - 2. It succeeds with a resolved misconception id, or when its text holds the first 20 letters of a known misconception or clarification, or when its elaboration score is 60 or more.
  - 3. The last route can pass a turn that names no misconception, a finding.
  - 4. The ratio is successes over attempts, rounded to two places, and 0 with no attempts.
  - 5. The combined score is 0.35 engagement, 0.25 balance, 0.25 depth and 0.15 repair times 100.
  - 6. Bands are novice passive below 40, developing active from 40, proficient constructive from 60 and mastery interactive from 80.
  - 7. The band names say passive and interactive, so the screen shows a plain label and never a rank of learners.
  - 8. A test asserts a clarifier turn with a high score and no named misconception.
- **Data:** none.
- **API and events:** none.
- **UI:** A band label with its parts.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:442` to `:476`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:442` to `:476`
- **Baseline:** `[x]` exists, repair rule `[~]`.
- **Arabic and RTL:** Band names need Arabic text.

### LMS-376 Feedback lines and empty session

- **Parent / sub-features:** LMS-074
- **What it does:** The evaluation adds fixed advice lines and has a fixed empty result.
- **Rules and edge cases:**
  - 1. A session with no user turns returns an engagement score of 10, a combined score of 10, the novice band and a start message.
  - 2. Interactive share of 0.35 or more earns the exemplary line; otherwise a constructive share of 0.4 or more earns the strong line; otherwise the line asks for more linking.
  - 3. A balance score of 75 or more earns the flexibility line; otherwise a line names the dominant role.
  - 4. Neglected roles produce a recommendation naming them.
  - 5. A depth below 60 produces a connector tip with example words.
  - 6. No clarifier turn produces the clarifier tip.
  - 7. All lines are English, and praise lines use strong words that need the owner's review for tone.
  - 8. A test asserts the empty session result and one line per branch.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:316` to `:353` and `:478` to `:553`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:316` to `:353` and `:478` to `:553`
- **Baseline:** `[x]` exists, tone review `[ ]`.
- **Arabic and RTL:** All lines need Arabic text.
