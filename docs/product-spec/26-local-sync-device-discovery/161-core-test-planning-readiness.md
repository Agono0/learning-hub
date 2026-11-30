# Core test contracts: curriculum progress, elo/xp/journal, exam prep, learner profile, readiness

Grounded in `packages/core/tests/{curriculum-progress,elo-xp-journal,exam-prep-plan,learner-profile,readiness-forecast,readiness-report}.test.ts` (read this session).

### DISC-687 Curriculum progress contract

- **What it does:** tests/curriculum-progress.test.ts (113 lines) pins curriculum progression: course progress, lesson locking, locked skills, next-lesson resolution, and certificate codes.
- **Repo placement:** `packages/core/tests/curriculum-progress.test.ts` over `src/curriculum` (courseProgress, isLessonLocked, lockedSkills, nextLessonId, certificateCode, certificateEligibility, LessonFacts).
- **Rules:**
  - Lesson facts (id, status) drive progress; `isLessonLocked` and `lockedSkills` pin the gating rules.
  - `nextLessonId` resolves the next unlocked lesson from current state.
  - `certificateEligibility` gates and `certificateCode` formats completion certificates.
- **Acceptance:**
  - [ ] Locking and next-lesson resolution agree on pinned lesson graphs.
- **Baseline:** [x] Implemented: `packages/core/tests/curriculum-progress.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Certificates derive from the same progress facts as the UI, so a certificate cannot claim progress the course view does not show.

### DISC-688 Elo, XP, and journal contract

- **What it does:** tests/elo-xp-journal.test.ts (94 lines) pins three small core modules: Elo updates, XP levels, and journal prompts.
- **Repo placement:** `packages/core/tests/elo-xp-journal.test.ts` over `src/elo` (eloUpdate, outcomeFrom, streakBonus), `src/xp` (levelFromXp, levelProgress, xpForLevel), and `src/journal` (moodEmoji, moodLabel, weeklyPrompts).
- **Rules:**
  - outcomeFrom maps grade plus confidence to [0,1]: (1,0) is 0, (4,1) is 1, (3,0) is closeTo 0.7 * 2/3.
  - eloUpdate is zero-sum at equal K and moves toward the surprise.
  - XP level functions invert each other; journal maps moods to emoji and labels and pins weekly prompts.
- **Acceptance:**
  - [ ] Equal-rating updates are zero-sum.
  - [ ] xpForLevel and levelFromXp round-trip.
- **Baseline:** [x] Implemented: `packages/core/tests/elo-xp-journal.test.ts` shipped.
- **Dependencies:** DISC-651.
- **Notes:** Three modules share one suite because each is small and the shared fixture style keeps them honest.

### DISC-689 Exam prep plan contract

- **What it does:** tests/exam-prep-plan.test.ts (244 lines) pins exam prep planning: date parsing, plan generation, planned recall, and the prep assumptions and defaults.
- **Repo placement:** `packages/core/tests/exam-prep-plan.test.ts` over `src/index` (planExamPrep, parseExamDate, plannedRecall, PREP_ASSUMPTIONS, PREP_DEFAULTS) with `readiness-fixtures` (DAY, NOW, iso, mixedDeck, newCard, seenCard).
- **Rules:**
  - An invalid date returns null; a past exam returns an empty plan.
  - Plans are built from the shared readiness fixtures over new, seen, and mixed decks.
  - PREP_ASSUMPTIONS and PREP_DEFAULTS pin the planning parameters.
- **Acceptance:**
  - [ ] Invalid and past dates produce their pinned degenerate results.
  - [ ] Plans on the mixed deck match expected recall allocations.
- **Baseline:** [x] Implemented: `packages/core/tests/exam-prep-plan.test.ts` shipped.
- **Dependencies:** DISC-690, DISC-330.
- **Notes:** Shares readiness-fixtures with both readiness suites so the three suites argue over identical decks.

### DISC-690 Learner profile engine contract

- **What it does:** tests/learner-profile.test.ts (205 lines) pins the learner profile engine: determinism, preset validity, and knob clamping for the settings-driven scheduling knobs.
- **Repo placement:** `packages/core/tests/learner-profile.test.ts` over the profile engine (applyProfile, ARCHETYPE_LABELS, deriveProfile).
- **Rules:**
  - Same answers always produce the same profile: the archetype is a pure function of the trait vector.
  - Knobs clamp to Settings ranges: retention within [0.5, 0.97], minutes within [5, 180], review limits within [5, 100].
  - Every preset archetype has a label and applies cleanly.
- **Acceptance:**
  - [ ] Out-of-range knob values clamp to the pinned bounds.
  - [ ] deriveProfile is deterministic on repeated identical input.
- **Baseline:** [x] Implemented: `packages/core/tests/learner-profile.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-338.
- **Notes:** The clamp ranges exist so a profile can never push the scheduler into an unusable configuration.

### DISC-691 Readiness forecast contract

- **What it does:** tests/readiness-forecast.test.ts (216 lines) pins readiness forecasting: seen-card detection, recall-at-time math, planned recall, and multi-card forecasts.
- **Repo placement:** `packages/core/tests/readiness-forecast.test.ts` over `src/readiness/forecast` (daysBetween, forecastCards, isSeen, plannedRecall, recallAt, SimulatedReview) with `readiness-fixtures`.
- **Rules:**
  - isSeen distinguishes new from reviewed cards; recallAt computes retention at a time from card state.
  - forecastCards projects a deck to an exam date (30 days out in the fixture).
  - plannedRecall folds scheduled reviews (SimulatedReview) into the projection.
- **Acceptance:**
  - [ ] Forecasts on the fixture deck match pinned recall values at the exam date.
- **Baseline:** [x] Implemented: `packages/core/tests/readiness-forecast.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-689.
- **Notes:** The forecast is the honest answer to "will I remember this by the exam": same FSRS math, projected forward.

### DISC-692 Readiness report contract

- **What it does:** tests/readiness-report.test.ts (265 lines) pins the readiness report: confidence assessment, grouping and summarization, budget planning, review-gain ranking, and report building.
- **Repo placement:** `packages/core/tests/readiness-report.test.ts` over `src/readiness/aggregate` (assessConfidence, groupBy, summarizeGroup), `src/readiness/gap` (planBudget, rankReviewGains, reviewsNeededFor), `src/readiness/report` (buildReadinessReport, parseExamDate), and `src/readiness/model` (CardForecast).
- **Rules:**
  - CardForecast carries cardId, deckId, skillId, baseline, planned, and unseen; the f() fixture builder pins defaults.
  - assessConfidence grades the forecast; groupBy and summarizeGroup aggregate per group.
  - planBudget and rankReviewGains turn the gap into a review plan; buildReadinessReport assembles the report.
- **Acceptance:**
  - [ ] Reports over pinned forecasts produce expected confidence and budget numbers.
- **Baseline:** [x] Implemented: `packages/core/tests/readiness-report.test.ts` shipped.
- **Dependencies:** DISC-691.
- **Notes:** The report is forecast plus prioritization: not just where you stand, but which reviews buy the most readiness.
