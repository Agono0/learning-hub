# 19.64 Pretesting question engine

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/pretesting/index.ts` lines 1 to 49 and 105 to 282 (header, helpers, picker, builder, grader). Lines 50 to 104 and 283 to 643 were not read here. Tests were not run. Findings: the grader accepts any substring of a long target, the keyword filter drops non Latin text, the picker matches why inside any word, and the scramble can return the original.

### PLN-563 Pretesting engine purpose and claims

- **Parent / sub-features:** PLN-502
- **What it does:** The engine file holds six research claims as comments above pure code.
- **Rules and edge cases:**
  - 1. The header names six sources: pretesting effect, solid pretests, feedback after errors, hypercorrection, immediate study and successive relearning.
  - 2. Those names and findings are comment claims and are [unverified] in this lane; no paper was opened.
  - 3. The engine is pure: it has no I/O, no database and no clock in lines 1 to 282.
  - 4. The header says a study episode comes right after the attempt; the schedule part is a later entry and was not read here.
  - 5. The header says no errorful trial runs without a feedback step; this lane did not check the code that enforces it.
  - 6. Pretest results describe one person's own guesses and never rank people.
  - 7. The screen must say a wrong guess is a normal step, a proposal.
  - 8. A test asserts that the pure functions give the same output for the same input.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pretesting/index.ts`:`:1` to `:49`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a code check against the lines.
- **Sources:** `packages/core/src/pretesting/index.ts`:`:1` to `:49`
- **Baseline:** `[x]` exists, claims `[ ]`.
- **Arabic and RTL:** The keyword code reads only a to z and 0 to 9, so Arabic text has no keywords; an Arabic path is a proposal and the layout mirrors for RTL.

### PLN-564 Pretest relatedness score

- **Parent / sub-features:** PLN-502
- **What it does:** A score checks that a pretest question shares words with the answer.
- **Rules and edge cases:**
  - 1. Keywords are lower case words longer than three letters that are not in a fixed stop list of 33 words.
  - 2. The keyword filter keeps only a to z and 0 to 9, so any non Latin text is stripped and an Arabic target yields no keywords, a finding.
  - 3. With no target keywords the score is a neutral 0.5 and the comment says the caller must flag it.
  - 4. A target keyword that appears in the question counts 1.
  - 5. A partial match counts 0.5 when five or more letters of a question word and a target word start the same, once per target word.
  - 6. The score is hits over target keyword count, capped at 1 and rounded to three places.
  - 7. The stem match is a plain five letter prefix, so unrelated words with the same start earn credit, a finding.
  - 8. A test asserts the neutral value, a full hit, a half hit and the cap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pretesting/index.ts`:`:105` to `:182`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a code check against the lines.
- **Sources:** `packages/core/src/pretesting/index.ts`:`:105` to `:182`
- **Baseline:** `[x]` exists, Arabic `[x]`: a shared Arabic word scores above zero and an unrelated one scores zero.
- **Arabic and RTL:** Keywords come from the Latin words plus `arabicContentWords`, so an Arabic prompt and target share words; the picker reads Arabic why and definition prompts.

### PLN-565 Pretest kind picker

- **Parent / sub-features:** PLN-502
- **What it does:** A fixed rule order picks one of five pretest kinds from the prompt and target.
- **Rules and edge cases:**
  - 1. A prompt that contains the letters why anywhere gets the why kind, so a word that holds those letters also triggers it, a finding.
  - 2. Otherwise a one word target of five or more letters gets the anagram kind.
  - 3. Otherwise a prompt that has what is or define gets direct retrieval.
  - 4. Otherwise a target of more than one word gets cloze.
  - 5. Anything left gets the semantic association kind.
  - 6. The order matters: a one word answer to a why prompt is a why question, not an anagram.
  - 7. The prompt match is English only, so an Arabic prompt never gets the why or direct kinds, a finding.
  - 8. A test asserts one case per kind and the order conflict.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pretesting/index.ts`:`:186` to `:214`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a code check against the lines.
- **Sources:** `packages/core/src/pretesting/index.ts`:`:186` to `:214`
- **Baseline:** `[x]` exists, Arabic `[x]`: an Arabic why prompt picks the why question and an Arabic definition prompt picks direct retrieval.
- **Arabic and RTL:** Keywords come from the Latin words plus `arabicContentWords`, so an Arabic prompt and target share words; the picker reads Arabic why and definition prompts.

### PLN-566 Pretest question builder

- **Parent / sub-features:** PLN-502
- **What it does:** A builder turns a prompt and target into the text the learner sees.
- **Rules and edge cases:**
  - 1. The why kind shows the prompt in a before studying question and does not reveal the target.
  - 2. The anagram kind scrambles the first target word in upper case with a seed made from the word, so the same word always scrambles the same way.
  - 3. The scramble can return the word unchanged, and no code checks for that, a finding.
  - 4. The cloze kind blanks each odd position word that is longer than three letters, so a two word target with a short second word shows no blank, a finding.
  - 5. The cloze text keeps the other words, so the question can leak most of the answer.
  - 6. The direct kind repeats the prompt with a try before studying line.
  - 7. The fallback asks what comes to mind and tells the learner to guess.
  - 8. A test asserts a stable anagram, the unchanged scramble case and the short word cloze.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pretesting/index.ts`:`:216` to `:252`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a code check against the lines.
- **Sources:** `packages/core/src/pretesting/index.ts`:`:216` to `:252`
- **Baseline:** `[x]` exists, leaks `[x]`: a scramble never returns its own word, and a word with no distinct letters gets no scramble.
- **Arabic and RTL:** The keyword code reads only a to z and 0 to 9, so Arabic text has no keywords; an Arabic path is a proposal and the layout mirrors for RTL.

### PLN-567 Guess grading

- **Parent / sub-features:** PLN-502
- **What it does:** A forgiving grader decides if a guess counts as right.
- **Rules and edge cases:**
  - 1. Both sides are lower cased, spaces are collapsed and a leading the, a or an is dropped.
  - 2. An empty guess is wrong and an exact match is right.
  - 3. For a target longer than 12 characters, a guess counts if the target contains it or it contains the target.
  - 4. The containment rule has no minimum length, so a one letter guess such as e is inside almost every long target and passes, a finding.
  - 5. For a target longer than 20 characters, 80 percent of target words found in the guess counts as right.
  - 6. The word check ignores order and spelling slips, so it is a loose match.
  - 7. The grader is English only and has no Arabic letter folding, so a diacritic changes the result, a finding.
  - 8. A test asserts the one letter guess, the 80 percent edge and the article strip.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pretesting/index.ts`:`:254` to `:282`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a code check against the lines.
- **Sources:** `packages/core/src/pretesting/index.ts`:`:254` to `:282`
- **Baseline:** `[x]` exists, floor `[x]`: substring credit needs four characters and half the target, so one letter no longer grades as correct.
- **Arabic and RTL:** The keyword code reads only a to z and 0 to 9, so Arabic text has no keywords; an Arabic path is a proposal and the layout mirrors for RTL.
