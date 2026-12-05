# Core contracts: db repositories F (prototype-exemplar, quests, quotes, readiness, reading)

**Status:** reachable - `packages/db/src/repos/prototype-exemplar.ts` exists and the import graph reaches it; `packages/db/tests/quotes-source-rotation.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{prototype-exemplar,quests,quotes,readiness,reading}.ts` (read this session).

### DISC-819 Prototype-exemplar session repository contract

- **What it does:** repos/prototype-exemplar.ts (210 lines) is the append-only categorization session ledger shared by every host (web handler, headless server, CLI), so the History section, dashboard widget, and hosts agree on the same facts.
- **Repo placement:** `packages/db/src/repos/prototype-exemplar.ts` over prototypeExemplarSessions with core categorizationSubmissionSchema and categorizationEvaluationSchema.
- **Rules:**
  - The table is append-only (guarded by the repo's rules-guard test suite, recorded descriptively): a completed session is a completed event with no update, delete, or resume path; start new is the only forward action.
  - saveSession validates both the submission and the evaluation through their core schemas before insert; phase is stamped complete and accuracy mirrors evaluation.overallAccuracy.
  - JSON columns re-parse into typed shapes on read; callers never handle raw JSON.
  - createdAt defaults to now (UTC ISO) and may be overridden only for tests and backfill.
  - Reads bound through rowLimit.
- **Acceptance:**
  - [ ] A session that fails core schema validation is rejected before insert.
  - [ ] Stored accuracy equals the evaluation's overallAccuracy.
- **Baseline:** [x] Implemented: `packages/db/src/repos/prototype-exemplar.ts` shipped.
- **Dependencies:** DISC-727, PLAT-1031.
- **Notes:** Append-only mirrors the engine's own session model: the ledger is history, not state.

### DISC-820 Quests and achievements repository contract

- **What it does:** repos/quests.ts (445 lines) persists the daily four-part quest loops with live multi-metric progress and the achievement unlock surface.
- **Repo placement:** `packages/db/src/repos/quests.ts` over quests and achievements, gathering stats across arenaRuns, cards, certificates, courseExamAttempts, examDates, focusSessions, habitLogs, habits, ideas, journalEntries, lessons, mastery, palaces, revlog, streaks, userSettings, and xpEvents.
- **Rules:**
  - Daily quests generate through core generateDailyQuests keyed on the day; completion returns the typed failure codes no_quests_today or invalid_index rather than throwing.
  - Day ranges are computed with the caller's timezone offset (localDayRange), so a quest day is the learner's day.
  - Achievement unlocks evaluate through core unlockedAchievementKeys and the ACHIEVEMENTS catalog; newlyUnlocked reports only keys unlocked by this call.
  - XP routes through shared awardXp (PLAT-1282); multi-row writes run in withTransaction.
- **Acceptance:**
  - [ ] Completing an out-of-range quest index returns the typed error, not a crash.
  - [ ] Re-listing unlocks after a claim shows no repeated newlyUnlocked key.
- **Baseline:** [x] Implemented: `packages/db/src/repos/quests.ts` shipped.
- **Dependencies:** PLAT-1282, DISC-449, DISC-814.
- **Notes:** The header cites Clear on immediate rewards and Ryan and Deci's SDT competence as the repo's framework notes, recorded descriptively.

### DISC-821 Quotes repository contract

- **What it does:** repos/quotes.ts (169 lines) persists motivational quotes (seeded or user-added) with historical context, deterministic daily selection, and favorites.
- **Repo placement:** `packages/db/src/repos/quotes.ts` over the quotes table with core dailyQuote and dayKey.
- **Rules:**
  - The daily quote is deterministic through core dailyQuote over the day key: every host shows the same quote on the same day.
  - listQuotes filters by tag membership and by case-insensitive search across text and author; when a positive limit applies it slices filtered rows but total reports the unfiltered count.
  - User-added quotes carry isUserAdded; favorites toggle through a patch field.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] Two hosts compute the same daily quote for the same day.
  - [ ] A limited listing still reports the full total.
- **Baseline:** [x] Implemented: `packages/db/src/repos/quotes.ts` shipped.
- **Dependencies:** DISC-461, DISC-798.
- **Cross-references:** Duplicate of DISC-1176 (canonical) for the same subject.
- **Notes:** The header cites Ryan and Deci's SDT autonomy as the repo's framework note, recorded descriptively.

### DISC-822 Exam readiness repository contract

- **What it does:** repos/readiness.ts (210 lines) holds the read-only projections the readiness forecast needs; the forecast itself is pure in core.
- **Repo placement:** `packages/db/src/repos/readiness.ts` over cards, decks, examDates, and skills with core buildReadinessReport, parseExamDate, planBudget, rankReviewGains, and reviewsNeededFor.
- **Rules:**
  - No writes of any kind: the repo reads card columns shaped as core's ReadinessCard, exam anchors, and name maps.
  - listReadinessExams returns upcoming and past anchors soonest first, tie-broken by id.
  - Scoping by deckIds restricts the card projection without touching other decks.
  - All report math is core's (DISC-689, DISC-691); the repo is load-and-shape only.
- **Acceptance:**
  - [ ] A forecast call performs no writes.
  - [ ] Deck-scoped and global forecasts differ only in the card set read.
- **Baseline:** [x] Implemented: `packages/db/src/repos/readiness.ts` shipped.
- **Dependencies:** DISC-689, DISC-691, DISC-808.
- **Notes:** Sibling of exam-prep (DISC-808): same read-only discipline, different question (forecast versus plan).

### DISC-823 Reading repository contract

- **What it does:** repos/reading.ts (517 lines) persists incremental reading sources, Readwise-style highlight resurfacing with spaced triage, and SQ3R active reading sessions.
- **Repo placement:** `packages/db/src/repos/reading.ts` over sources, highlights, sq3rSessions, cards, and decks with core nextFragment, resurfaceHighlights, resurfaceSeen, triageUpdate, and extractSurveyHeadings.
- **Rules:**
  - Sources carry kind, priority, position, and status; SourceDetail joins a source to its highlights and the core-computed next incremental fragment.
  - Resurfacing is core resurfaceHighlights over persisted seen state (resurfaceSeen); triage decisions apply core triageUpdate and persist.
  - SQ3R sessions persist survey headings, questions, recite notes, and completed steps; converting a session to cards returns typed failures (source_not_found, session_not_found, deck_not_found) rather than throwing.
  - Card conversion runs inside withTransaction; deletes tombstone through pendingTombstone.
- **Acceptance:**
  - [ ] A resurfacing run changes nothing outside highlight seen state.
  - [ ] Converting an SQ3R session with a missing deck returns deck_not_found and writes nothing.
- **Baseline:** [x] Implemented: `packages/db/src/repos/reading.ts` shipped.
- **Dependencies:** DISC-449, DISC-461, PLAT-1031.
- **Cross-references:** DISC-1178 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-524 pins the test file.
- **Notes:** The header cites Wozniak 1999 and Robinson 1946 as the repo's framework notes, recorded descriptively.
