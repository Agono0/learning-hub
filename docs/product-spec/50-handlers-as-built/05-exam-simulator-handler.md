# 50.5 Mock exam simulator handler (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/curriculum/exam/simulator/route.ts` (re-exported by `apps/web/app/api/curriculum/exam/simulator/route.ts`), `packages/core/src/practice/text.ts` (`matchText`, `normalizeAnswer`, `typoBudget`) and the page that calls it, `apps/web/app/exam-sim/page.tsx`. The inventory entry DISC-1041 in `26-local-sync-device-discovery/234-curriculum-deep-routes.md` states the contract in two lines; the regional exam entries in `24-arabic-regional-exams` describe a target simulator and use the same `bloomBreakdown` name for a different design. These entries state what this route does today. Nothing here was run; every rule was read in code, and `apps/web/tests/cognitive-expansion-routes.test.ts` (describe block `/api/curriculum/exam/simulator`) was read for coverage only.

### EXS-101 Assembling an exam: the card pool, the shuffle and what is not kept

- **Parent / sub-features:** EXS (mock exam simulator). Children: EXS-102..104.
- **What it does:** `GET /api/curriculum/exam/simulator` builds a timed mock exam from the learner's own cards. It returns questions without answers, the time allowed, and the list of decks to pick from. The server keeps nothing about the exam it hands out.
- **Rules and edge cases:**
  1. Query values are coerced and bounded: `count` 1 to 50 (default 10), `durationMinutes` 1 to 180 (default 15), optional positive `deckId`. A value outside a range fails validation with 400.
  2. The pool is every card that is not suspended, optionally restricted to the deck, read with `limit(100)` and no ordering clause. A library with more than 100 matching cards is sampled from whichever 100 rows the database returns first, so later cards can never appear in an exam. Due dates, memory state and review history play no part.
  3. The pool is shuffled with a random-comparator sort and cut to `count`. That shuffle is not uniform, so a card's chance of appearing is not equal for all cards in the pool.
  4. When the pool is smaller than `count` the exam is shorter and `totalQuestions` says how many; an empty pool returns 200 with an empty `questions` array, not an error. An unknown `deckId` behaves like an empty deck.
  5. The response is `{ ok, examId, durationMinutes, totalQuestions, questions, availableDecks }`. `examId` is `exam-` plus the millisecond clock; it is not stored and no later call looks it up.
  6. `availableDecks` lists every deck with id and name, including decks with no cards.
  7. Each question carries only `cardId`, `type`, `prompt`, optional `options` and a Bloom level (EXS-102); the stored answer is never included.
  8. Because nothing is stored, the server enforces no time limit and cannot tell whether a graded card was ever part of an exam (EXS-103 rule 6). The time limit lives in the page.
- **Data:** reads `cards` (id, deck, type, content, suspended) and `decks` (id, name). No writes.
- **API and events:** `GET /api/curriculum/exam/simulator?deckId=&count=&durationMinutes=`. No events.
- **UI:** `apps/web/app/exam-sim/page.tsx` builds the same URL from its pickers (line 145) and starts a countdown from `durationMinutes` (line 163); it also issues a one-question call (`count=1`, line 139) to fill the deck list before the learner starts.
- **Repo placement:** handler lines 14 to 18 and 113 to 148.
- **Dependencies:** EXS-102; the card content shapes owned by the card entries.
- **Acceptance:**
  - [ ] `count=51` and `durationMinutes=0` each return 400.
  - [ ] A deck with 3 cards and `count=10` returns 3 questions and `totalQuestions` 3.
  - [ ] No response contains an answer field.
  - [ ] With 150 eligible cards, cards beyond the first 100 returned by the query never appear (documents the present state; sampling the full pool would be a new rule).
- **Test plan:** the existing handler test checks status 200, the duration echo and a valid Bloom level; add the range errors, the short pool, the empty deck and a 150-card library.
- **Sources:** the files above (read); the test file named above (read).
- **Baseline:** [x] works; the 100-row ceiling and the non-uniform shuffle are not documented anywhere else.
- **Arabic and RTL:** prompts are returned as stored; no direction-specific behavior in the route.

### EXS-102 Question shaping, cloze masking and the Bloom guess

- **Parent / sub-features:** EXS. Parent EXS-101.
- **What it does:** Each card is turned into a public question by card type, and a Bloom level is guessed from the wording. The guess feeds the breakdown in the graded report.
- **Rules and edge cases:**
  1. Content may be stored wrapped under its type (`{ basic: { front, back } }`) or flat; the route reads the wrapped form first and falls back to the flat one for every field.
  2. `basic` uses the front; `cloze` uses the text with every `{{cN::answer}}` replaced by `[_____]` (the hint part of `{{c1::answer::hint}}` is masked with the answer); `mcq` uses the question and returns the options in stored order, with no shuffle; `typein` uses the question; `exercise` uses the prompt.
  3. When a field is missing the prompt falls back to the shared card preview text, and when that is empty to `Card #<id>`. A card of any other type gets only the preview.
  4. The Bloom level is chosen by the first match: `apply` if the prompt contains whole words apply, calculate, derive, compute, solve, implement or design; else `understand` if it contains explain, why, how, distinguish, compare or interpret; else `apply` for type `exercise`, `understand` for `mcq`, and `remember` for the rest. The word lists are English only and case-insensitive.
  5. The level therefore depends on wording first and card type second: a cloze containing the word "how" is `understand`, and an MCQ that says "calculate" is `apply`.
  6. Only three levels exist. Analyze, evaluate and create are never produced.
  7. The prompt text is not escaped or sanitized by the route.
- **Data:** none stored; the question objects are built per request.
- **API and events:** the `questions` array of EXS-101.
- **UI:** the exam page renders prompt and options; Bloom counts appear in the graded report (EXS-103).
- **Repo placement:** `inferBloomLevel` lines 20 to 27 and `extractPublicQuestion` lines 29 to 67 of the handler.
- **Dependencies:** EXS-101; `cardPreviewText` in `@learning-hub/core`.
- **Acceptance:**
  - [ ] A cloze `The {{c1::mitochondria::organelle}} makes energy` is returned as `The  [_____]  makes energy` with no hint visible.
  - [ ] An MCQ returns options in stored order.
  - [ ] "Why does ice float?" is `understand` and "Solve 2x = 4" is `apply`.
  - [ ] A plain basic card with no keyword is `remember`.
- **Test plan:** pure function tests for both helpers (they are not exported today, so test through GET with seeded cards); the existing test only asserts that the level is one of the three.
- **Sources:** the handler (read).
- **Baseline:** [x] works; the wording-based level is a heuristic with no test of its rules.
- **Arabic and RTL:** the keyword lists are Latin script, so Arabic prompts always fall to the card-type rule (`remember` for most types).

### EXS-103 Grading: what counts as correct

- **Parent / sub-features:** EXS. Parent EXS-101.
- **What it does:** `POST` with action `grade` takes the learner's answers for the cards of an exam, marks each, and returns a score, a Bloom breakdown, per-question results and the questions to review. Feedback arrives only after the whole test, as the file header says.
- **Rules and edge cases:**
  1. The body is `{ action: 'grade', examId?, submissions: [{ cardId, answer }] }`; `answer` defaults to an empty string. An empty `submissions` list returns 200 with a zero score, no results and the summary "No questions submitted." `examId` is accepted and ignored.
  2. Cards are looked up by id with no check against the exam that was issued. A submission for a card that was never in the exam is graded like any other, and an unknown card id is skipped without a result or an error.
  3. The same card id sent twice is graded twice and counts twice in the total.
  4. An empty or whitespace answer is always wrong, as is any card whose stored answer is empty.
  5. For `mcq` the match must be exact after normalization against the text of the correct option: the option at `correctIndex`, else the stored `answer` field. No typo tolerance applies, and the learner must send the option text, not a letter.
  6. For other types the answer list is: basic back; all cloze answers (stored list, else parsed from the text); typein accepted answers or the single answer; exercise solution; for unknown types the preview. A learner answer matching any one entry, exactly or within the typo budget, is correct. A cloze with three blanks is therefore correct when the answer matches one blank.
  7. Normalization lowercases, strips accents, trims edge punctuation and collapses spaces. The typo budget is 0 edits below 5 characters, 1 from 5, 2 from 12, and 0 for answers made only of digits and signs.
  8. When no match is found and the expected display answer is at least 40 characters, the answer is also accepted if at least 70 percent of the expected words longer than 4 characters (after removing punctuation) appear as substrings in the learner's answer. A long answer that repeats most of the key words in any order is correct.
  9. The score is `round(correct / graded * 100)` over graded results only (skipped cards do not count), and is 0 when nothing was graded. The breakdown reports `total` and `correct` for `remember`, `understand` and `apply`.
  10. Each wrong answer adds a review item whose front is `[Exam Miss] ` plus the prompt and whose back is the display answer, or the text "See textbook reference" when the card has none.
  11. The summary text is fixed English prose that cites a delayed-feedback study; the route never varies it.
- **Data:** reads `cards`; no writes and no stored attempt.
- **API and events:** `POST /api/curriculum/exam/simulator`, action `grade`; response `{ ok, score, correctCount, totalQuestions, bloomBreakdown, results, missedCards, feedbackSummary }`.
- **UI:** the page sends one submission per question with the stored answer or an empty string (`apps/web/app/exam-sim/page.tsx` lines 181 to 192), including when the countdown ends (lines 257 to 262).
- **Repo placement:** handler lines 150 to 326; `matchText`, `normalizeAnswer`, `typoBudget` in `packages/core/src/practice/text.ts`.
- **Dependencies:** EXS-101; EXS-102 for the Bloom level.
- **Acceptance:**
  - [ ] An MCQ answer that shares a word with the right option but is not the option text is wrong.
  - [ ] A typein answer one letter off an 8-letter answer is correct, and one letter off a 4-letter answer is wrong.
  - [ ] An empty answer is wrong and appears in `missedCards`.
  - [ ] A long expected answer is accepted when 70 percent of its key words appear.
  - [ ] An unknown card id yields no result and does not change the total.
- **Test plan:** the existing tests cover a wrong and a right MCQ answer and a typein card; add the cloze-one-blank case, the keyword rule, duplicate ids, unknown ids and the empty submission list.
- **Sources:** the handler, `packages/core/src/practice/text.ts` (read); `apps/web/tests/cognitive-expansion-routes.test.ts` lines 578 to 665 (read for names).
- **Baseline:** [~] works; partial cloze credit and the keyword rule are lenient by design choice that no entry records.
- **Arabic and RTL:** normalization removes only the combining marks in the range U+0300 to U+036F, so Arabic vowel marks are kept and a vowelled answer does not match an unvowelled one. The keyword rule strips every character that is not an ASCII word character before splitting, so Arabic letters vanish, the keyword list is empty and long Arabic answers are graded by the edit-distance rule only.

### EXS-104 Turning misses into cards

- **Parent / sub-features:** EXS. Parent EXS-103.
- **What it does:** `POST` with action `create_cards_from_misses` writes one new flashcard per missed question, so the review queue picks them up. The exam page offers it after grading.
- **Rules and edge cases:**
  1. The body is `{ action, deckId?, misses: [{ front, back }] }`. Both texts must be non-empty and the list must hold at least one item. There is no maximum on the list length.
  2. With no `deckId` the target is the first deck the database returns (no ordering clause), and when there are no decks at all the route creates one named `Exam Remediation` first. The two cases are not distinguished in the response.
  3. A supplied `deckId` is not checked. The cards table references decks with a foreign key, so an unknown id makes the insert fail; the route does not catch this, and the generic wrapper turns a plain database error into a 500 "Internal error". This was read, not run.
  4. All cards are inserted in one transaction, so a failure leaves none behind. Each card is type `basic`, with the front and back as given, and is due at once (the request time).
  5. Nothing prevents duplicates: calling the action twice creates every card twice. The page records the first success in a `cardsAdded` flag; the route has no such guard.
  6. The page sends the `missedCards` it received from grading unchanged, so the saved fronts begin with `[Exam Miss] ` and the backs may be the placeholder "See textbook reference". It sends no `deckId`, so the cards land in the first deck, not the deck the exam was drawn from. The adaptive exam view calls the same action for its remedial cards (`apps/web/app/exam-sim/page.tsx` line 347).
  7. No review-log row, tag or link to the source card is written, so a miss card cannot be traced back to the exam or the original card.
  8. The response is `{ ok: true, createdCount }`, where the count is the length of the request list.
- **Data:** inserts into `cards`; may insert one row into `decks`.
- **API and events:** `POST /api/curriculum/exam/simulator`, action `create_cards_from_misses`. No events.
- **UI:** "Add N Misses to Review" in the graded report (`apps/web/app/exam-sim/page.tsx` lines 709 to 743) and the studio export callback (line 347).
- **Repo placement:** handler lines 175 to 208.
- **Dependencies:** EXS-103; the deck and card tables.
- **Acceptance:**
  - [ ] Three misses create three basic cards due now in one transaction.
  - [ ] With no decks, `Exam Remediation` is created and used.
  - [ ] An unknown `deckId` returns a 4xx and writes nothing (target; as built the insert error surfaces as 500).
  - [ ] Calling twice creates duplicates (documents the present state).
- **Test plan:** repo-level test with an in-memory database for the three cases; handler test for the unknown deck. The existing test file does not exercise this action.
- **Sources:** the handler and the exam page (read).
- **Baseline:** [~] works for the page flow; the first-deck default, the prefix in saved fronts and the 500 on a bad deck are as built.
- **Arabic and RTL:** the `[Exam Miss]` prefix is English text prepended to any language; no direction-specific handling.
