# 20.38 Course identity keys and text terms

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/keyed.ts` (header, `stableStringify`, `contentHash`, `exerciseKey`, `exerciseKeys` and `matchExercises` read) and `terms.ts` (header, stop list, `shingles` and `textSimilarity` read): diff, merge and refactors need to say this lesson or this exercise across two versions; modules, lessons, skills, projects and stages carry slugs; an exercise carries an optional id, else a content key `c:type:hash` made from its lowercased, whitespace-collapsed question text, and duplicate keys get `#2`, `#3`; `contentHash` joins four 32-bit hashes (128 bits) and the code says it is a staleness check and not a defence against an attacker; `stableStringify` sorts object keys and drops undefined values; `matchExercises` matches by key first, then the closest unmatched exercise of the same type whose question is at least 0.6 similar, marks the pairing ambiguous when a runner-up is within 0.1, and the code says this step is a guess that callers must surface as changed, never silently; `terms.ts` is a small deterministic English-biased toolkit: the stop list and the stemmer are English, other languages tokenize on Unicode letters but common words are not removed, so overlap runs higher; `textSimilarity` is the larger of word-shingle Jaccard (3-word shingles) and 0.9 times bigram Dice, and 1 for equal normalized text.

### LMS-313 Stable keys across versions

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** Parts of a course are identified the same way in every version.
- **Rules and edge cases:**
  - 1. 1. Modules, lessons, skills, projects and stages are identified by slug.
  - 2. 2. An exercise is identified by its id when it has one.
  - 3. 3. Without an id the key is the type plus a hash of the lowercased, whitespace-collapsed question.
  - 4. 4. Two exercises with the same key get the suffixes #2, #3 so keys are unique.
  - 5. 5. Keys are the same on every device.
  - 6. 6. Editing an exercise question without an id changes its key, which is why ids are stamped, per LMS-289.
  - 7. 7. Diff, merge and refactor all use these keys.
  - 8. 8. A test builds two equal questions and asserts keys k and k#2.
- **Data:** none stored.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/keyed.ts:65` and `:72`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Keys are unique.
  - [ ] An id wins over content.
- **Test plan:** a duplicate-key test; an id test; a stability test.
- **Sources:** `packages/core/src/curriculum/authoring/keyed.ts:1` to `:9` and `:63` to `:80`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Arabic questions hash by text and keep their letters.

### LMS-314 A hash for staleness, not for security

- **Parent / sub-features:** LMS-313.
- **What it does:** The content hash detects accidental change and says so.
- **Rules and edge cases:**
  - 1. 1. `contentHash` joins four 32-bit hashes, 128 bits.
  - 2. 2. Equal JSON gives an equal hash whatever the key order.
  - 3. 3. Undefined values are ignored.
  - 4. 4. The hash is used for tokens and keys only.
  - 5. 5. It is never used as a signature, a password or proof of origin.
  - 6. 6. A refactor token built from it is not a secret, per LMS-289.
  - 7. 7. Docs say it does not defend against an attacker.
  - 8. 8. A test hashes two objects with different key order and asserts equal output, and one changed value asserts a different one.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/keyed.ts:40` and `:54`.
- **Dependencies:** LMS-313.
- **Acceptance:**
  - [ ] Key order does not matter.
  - [ ] It is not used for security.
- **Test plan:** an order test; a change test; a use-scan test.
- **Sources:** `packages/core/src/curriculum/authoring/keyed.ts:40` to `:58`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### LMS-315 Matching edited exercises is a guess

- **Parent / sub-features:** LMS-313.
- **What it does:** An edited exercise is paired by similarity, and the pairing is shown as changed.
- **Rules and edge cases:**
  - 1. 1. Same key matches first.
  - 2. 2. Unmatched exercises pair with the closest unmatched one of the same type.
  - 3. 3. The question must be at least 0.6 similar.
  - 4. 4. The best score wins.
  - 5. 5. If another candidate is within 0.1, the pairing is marked ambiguous.
  - 6. 6. A similarity pair is always shown as changed with both texts.
  - 7. 7. A pair is never accepted silently in a merge.
  - 8. 8. A test with two near-equal candidates asserts the ambiguous flag.
- **Data:** none.
- **API and events:** none.
- **UI:** a before and after view with an ambiguous note.
- **Repo placement:** `packages/core/src/curriculum/authoring/keyed.ts:105`.
- **Dependencies:** LMS-313, LMS-235.
- **Acceptance:**
  - [ ] Ambiguity is shown.
  - [ ] Pairs are never silent.
- **Test plan:** an ambiguous test; a threshold test; a type-mismatch test.
- **Sources:** `packages/core/src/curriculum/authoring/keyed.ts:88` to `:135`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The view keeps text direction.

### LMS-316 Keyed paths

- **Parent / sub-features:** LMS-313.
- **What it does:** A place in a course can be addressed by a path that uses keys and not positions.
- **Rules and edge cases:**
  - 1. 1. A path segment is a property, an index or a key match such as a slug.
  - 2. 2. `parseKeyedPath` reads a path text into segments.
  - 3. 3. `getAtPath` reads a value and returns nothing for a missing place.
  - 4. 4. `setAtPath` writes a value and returns whether it worked.
  - 5. 5. A keyed segment survives reordering of siblings.
  - 6. 6. A slug with special characters is escaped, `[unverified]`.
  - 7. 7. Paths are used in diff output, fixes and findings.
  - 8. 8. A test sets a value under a lesson by slug, reorders lessons and asserts the path still finds it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/keyed.ts:159` to `:195`.
- **Dependencies:** LMS-313.
- **Acceptance:**
  - [ ] Keyed paths survive reorder.
  - [ ] A missing place gives none.
- **Test plan:** a reorder test; a missing test; an escape test.
- **Sources:** `packages/core/src/curriculum/authoring/keyed.ts:159` to `:210`.
- **Baseline:** `[x]` exists, escaping `[unverified]`.
- **Arabic and RTL:** Not applicable.

### LMS-317 Text similarity

- **Parent / sub-features:** LMS-313.
- **What it does:** Text similarity is a deterministic blend and its limits are stated.
- **Rules and edge cases:**
  - 1. 1. Equal normalised text scores 1.
  - 2. 2. Otherwise the score is the larger of 3-word shingle Jaccard and 0.9 times bigram Dice.
  - 3. 3. Text shorter than 3 words uses one shingle of all words.
  - 4. 4. Empty text gives no shingles.
  - 5. 5. The same inputs always give the same score.
  - 6. 6. Scores run from 0 to 1.
  - 7. 7. The score is a heuristic and not a judgment.
  - 8. 8. A test asserts 1 for equal text, near 0 for unrelated text and the max rule for a mid case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/terms.ts:98` and `:111`.
- **Dependencies:** LMS-313.
- **Acceptance:**
  - [ ] The blend is exact.
  - [ ] It is deterministic.
- **Test plan:** an equal test; an unrelated test; a short-text test.
- **Sources:** `packages/core/src/curriculum/authoring/terms.ts:97` to `:117`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Works on Arabic letters but without stemming.

### LMS-318 English stop words and stemming

- **Parent / sub-features:** LMS-313.
- **What it does:** Overlap rules say that the stop list and stemmer are English.
- **Rules and edge cases:**
  - 1. 1. Tokens are runs of Unicode letters and digits.
  - 2. 2. The stop list and stemmer are English.
  - 3. 3. In other languages common words are not removed, so overlap runs higher.
  - 4. 4. Rules that use overlap say so in their false positive text.
  - 5. 5. For Arabic courses alignment scores are read with that caution.
  - 6. 6. An Arabic stop list and a light stemmer are a proposal.
  - 7. 7. Adding them is a spec change with tests.
  - 8. 8. A test tokenizes an Arabic sentence and asserts the tokens are kept with no removal.
- **Data:** none.
- **API and events:** none.
- **UI:** a caution line.
- **Repo placement:** `packages/core/src/curriculum/authoring/terms.ts:1` and `:23`.
- **Dependencies:** LMS-313, LMS-295.
- **Acceptance:**
  - [ ] The limit is stated.
  - [ ] Arabic tokens are kept.
- **Test plan:** an Arabic-token test; a caution test; an English-stop test.
- **Sources:** `packages/core/src/curriculum/authoring/terms.ts:1` to `:21`.
- **Baseline:** `[x]` stated, Arabic support `[ ]`.
- **Arabic and RTL:** This is a known gap for Arabic courses.
