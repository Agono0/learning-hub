# 21.33 Nemesis cards in the arena

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/arena/nemesis.ts` (179 lines, read): pure and deterministic analysis of the accepted grade logs of settled arena sessions, oldest first; the header says it is a practice insight aid from self-reported grades (grading is client controlled and honor system), and it never feeds the SRS scheduler and never moves coins; `NemesisGradeEntry` (card id, grade, confidence, time); `CardMasteryTier` new, shaky, learning, steady, mastered; `NEMESIS_MIN_ATTEMPTS` 2 and `NEMESIS_DRILL_SIZE` 8; `analyzeCardPerformance`; `masteryTier` (mastered needs accuracy at least 0.9, at least 5 attempts and a correct streak of 3; steady 0.75 and streak 2; learning 0.5; else shaky); `nemesisScore` (miss rate times volume capped at 6 attempts, plus up to 20 for confident misses at 5 each, plus up to 15 for miss streaks, minus up to 30 for recovery at 10 per correct streak, floored at 0); `rankNemeses` (ties: more misses, then lower card id); `redeemedCards` (worst miss streak at least 2 and correct streak at least 3); `tierBreakdown`. This is the learner's own view of their own cards.

### SOC-2455 Which cards keep catching you

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** The arena lists the cards the learner misses most, with a plain reason.
- **Rules and edge cases:**
  - 1. 1. A card needs at least 2 attempts to be considered.
  - 2. 2. The nemesis score is a deterministic number from misses, volume, confident misses, miss streaks and recovery.
  - 3. 3. The list is the top cards by score, with ties broken by more misses and then lower card id.
  - 4. 4. The default list length is 5.
  - 5. 5. Each card shows a reason line, such as missed 4 of 5 and 2 confident misses.
  - 6. 6. The list is the learner's own and never shown to others.
  - 7. 7. The list never changes review scheduling.
  - 8. 8. A test builds three cards and asserts order and the tie-breaks.
- **Data:** none stored, computed from run logs.
- **API and events:** none.
- **UI:** a nemesis list with reasons.
- **Repo placement:** `packages/core/src/arena/nemesis.ts:152`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] The order is deterministic.
  - [ ] Scheduling is untouched.
- **Test plan:** an order test; a tie test; a no-scheduler test.
- **Sources:** `packages/core/src/arena/nemesis.ts:1` to `:9` and `:152`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Reason lines are English in the UI idea, Arabic reasons are a proposal.

### SOC-2456 The score formula

- **Parent / sub-features:** SOC-2455.
- **What it does:** The nemesis score is a fixed formula that tests pin.
- **Rules and edge cases:**
  - 1. 1. Miss rate is misses over attempts.
  - 2. 2. Volume is attempts over 6, capped at 1.
  - 3. 3. Base is miss rate times volume times 100.
  - 4. 4. Confident misses add 5 each, up to 20.
  - 5. 5. A worst miss streak adds 5 per miss beyond the first, up to 15.
  - 6. 6. A live correct streak subtracts 10 per answer, up to 30.
  - 7. 7. The result is rounded and floored at 0, and fewer than 2 attempts is 0.
  - 8. 8. A test with 5 attempts, 4 misses, 2 confident misses, worst streak 3 and no correct streak asserts round(80 times 0.833 plus 10 plus 10), which is 87.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/arena/nemesis.ts:134`.
- **Dependencies:** SOC-2455.
- **Acceptance:**
  - [ ] The formula is exact.
  - [ ] Under 2 attempts is 0.
- **Test plan:** an 87 test; a floor test; a recovery test.
- **Sources:** `packages/core/src/arena/nemesis.ts:134` to `:150`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.

### SOC-2457 Mastery tiers need volume

- **Parent / sub-features:** SOC-2455.
- **What it does:** A card reaches mastered only with real volume and a streak.
- **Rules and edge cases:**
  - 1. 1. Under 2 attempts the tier is new.
  - 2. 2. Mastered needs accuracy 0.9 or more, 5 attempts or more and a correct streak of 3 or more.
  - 3. 3. Steady needs 0.75 and a streak of 2.
  - 4. 4. Learning needs 0.5.
  - 5. 5. Anything else with enough attempts is shaky.
  - 6. 6. A lucky first answer never earns mastered.
  - 7. 7. Tier names are plain words, not ranks of the learner.
  - 8. 8. A test asserts the tier for six cases around each boundary.
- **Data:** none.
- **API and events:** none.
- **UI:** a tier chip.
- **Repo placement:** `packages/core/src/arena/nemesis.ts:117`.
- **Dependencies:** SOC-2455.
- **Acceptance:**
  - [ ] Boundaries are exact.
  - [ ] Volume is required.
- **Test plan:** a six-case test; a first-answer test; a name test.
- **Sources:** `packages/core/src/arena/nemesis.ts:113` to `:131`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Tier words are bilingual.

### SOC-2458 Nemesis defeated

- **Parent / sub-features:** SOC-2455.
- **What it does:** A card that used to hurt and now has a streak is celebrated calmly.
- **Rules and edge cases:**
  - 1. 1. A redeemed card has a worst miss streak of 2 or more and a correct streak of 3 or more.
  - 2. 2. The list is ordered by correct streak and then card id.
  - 3. 3. The default list length is 5.
  - 4. 4. The message is a plain line, with no reward of value.
  - 5. 5. A redeemed card can return to the nemesis list if it is missed again.
  - 6. 6. The line shows the card and the streak.
  - 7. 7. The list is private.
  - 8. 8. A test builds a card with miss streak 2 and correct streak 3 and asserts it is redeemed.
- **Data:** none.
- **API and events:** none.
- **UI:** a defeated list.
- **Repo placement:** `packages/core/src/arena/nemesis.ts:160`.
- **Dependencies:** SOC-2455.
- **Acceptance:**
  - [ ] The thresholds are exact.
  - [ ] No reward is attached.
- **Test plan:** a threshold test; an order test; a return test.
- **Sources:** `packages/core/src/arena/nemesis.ts:160`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The line mirrors.

### SOC-2459 A nemesis drill

- **Parent / sub-features:** SOC-2455.
- **What it does:** A drill deals the top nemesis cards in a short session.
- **Rules and edge cases:**
  - 1. 1. The drill size is 8 cards, `NEMESIS_DRILL_SIZE`.
  - 2. 2. Cards are the top by score.
  - 3. 3. Fewer than 8 qualifying cards gives a shorter drill.
  - 4. 4. No qualifying cards gives a message and no drill.
  - 5. 5. A drill is optional and starts only on the learner's action.
  - 6. 6. A drill result is logged as an arena run like any other.
  - 7. 7. A drill never changes a card's review state, since grading is self-reported.
  - 8. 8. A test builds 12 qualifying cards and asserts 8 in the drill.
- **Data:** none new.
- **API and events:** none.
- **UI:** a start drill button.
- **Repo placement:** `packages/core/src/arena/nemesis.ts:47`.
- **Dependencies:** SOC-2455.
- **Acceptance:**
  - [ ] The size is 8.
  - [ ] The scheduler is untouched.
- **Test plan:** a size test; a short test; a none test.
- **Sources:** `packages/core/src/arena/nemesis.ts:46` and `:47`.
- **Baseline:** `[x]` the constant exists, the flow is `[unverified]`.
- **Arabic and RTL:** The button mirrors.

### SOC-2460 Self-reported grades, honestly named

- **Parent / sub-features:** SOC-2455.
- **What it does:** The screen says grades here are self-reported and are not a record.
- **Rules and edge cases:**
  - 1. 1. The header says grading is client controlled and honor system.
  - 2. 2. The screen says self-reported practice insight.
  - 3. 3. No result is called verified.
  - 4. 4. No tier or list is exported as proof.
  - 5. 5. A shared recap carries the same marker, per SOC-2403.
  - 6. 6. The marker is text.
  - 7. 7. The insight never moves coins.
  - 8. 8. A test scans the nemesis strings for the word verified and asserts none.
- **Data:** none.
- **API and events:** none.
- **UI:** a marker line.
- **Repo placement:** `packages/core/src/arena/nemesis.ts:1`.
- **Dependencies:** SOC-2455, SOC-2403.
- **Acceptance:**
  - [ ] The marker is shown.
  - [ ] No verified claim exists.
- **Test plan:** a marker test; a string-scan test; a coins test.
- **Sources:** `packages/core/src/arena/nemesis.ts:1` to `:9`.
- **Baseline:** `[x]` stated in the header, the screen is `[unverified]`.
- **Arabic and RTL:** The marker is bilingual.
