# Platform persistence: db repositories I (channel publish, channels store, social, stats, study plan)

**Status:** reachable - `packages/db/src/repos/share-channel-publish.ts` exists and the import graph reaches it; `packages/db/tests/share-channel-publish.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{share-channel-publish,share-channels,social,stats,study-plan}.ts` (read this session).

### PLAT-1326 Channel publish-from-library repository contract

- **What it does:** repos/share-channel-publish.ts (141 lines) turns an existing deck or course into a channel (or a channel update) without hand-writing item JSON.
- **Repo placement:** `packages/db/src/repos/share-channel-publish.ts` over cards with core courseLessonsToChannelItems, deckCardsToChannelItems, createChannel, diffPublishableItems, and publishUpdate, composing exportCurriculum.
- **Rules:**
  - Pure mapping lives in core; this repo reads library rows and composes createChannel or publishUpdate.
  - Non-transportable cards are skipped with a per-card reason; a deck with zero transportable cards (only basic and cloze transport) fails with the explicit no-transportable-cards error and the skipped list.
  - Updates report a changeSummary (added, removed, changed) computed by core diffPublishableItems against the previous version.
  - Course channels map through exportCurriculum and courseLessonsToChannelItems.
- **Acceptance:**
  - [ ] A deck with no basic or cloze cards fails with the skipped reasons and publishes nothing.
  - [ ] A channel update reports the exact added, removed, and changed keys.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channel-publish.ts` shipped.
- **Dependencies:** PLAT-1323, DISC-803, DISC-797.
- **Notes:** Skipping with reasons keeps publish honest: the author sees exactly what did not make the channel.

### PLAT-1327 Share channels sync store repository contract

- **What it does:** repos/share-channels.ts (325 lines) is the local persistence for lh-share/v2 subscriptions, mirrored items with learner state, and the append-only sync-record log; it implements the core ChannelSyncStore contract so the SyncCoordinator runs against SQLite in every host.
- **Repo placement:** `packages/db/src/repos/share-channels.ts` over raw SQL through the RawSqliteHandle, implementing core ChannelSyncStore with canonicalJson and sha256Hex from core crypto-sync.
- **Rules:**
  - Writes go through raw SQL over the RawSqliteHandle so the store works identically on better-sqlite3 and the wasm driver, exactly like sync-meta.
  - Mirrored items separate channel_content (the publisher's version) from local_content and learner_state, so a channel update never clobbers the learner's edits or progress.
  - Sync records are append-only: every sync run logs from_version, to_version, outcome, and merge detail.
  - Subscription rows join the manifest fields the dashboard shows, with hasPending derived from seenVersion versus localVersion.
  - The store is interchangeable with core's InMemoryChannelSyncStore, which tests use.
- **Acceptance:**
  - [ ] A channel update refreshes channel_content while local_content and learner_state persist.
  - [ ] Every sync run appends exactly one record row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/share-channels.ts` shipped.
- **Dependencies:** PLAT-984, DISC-449, LSYN-250.
- **Notes:** The lh-share/v2 tag is the repo's own schema version marker, recorded descriptively.

### PLAT-1328 Serverless social repository contract

- **What it does:** repos/social.ts (246 lines) persists solo boss battles derived from the revlog and decentralized Gist friend connections.
- **Repo placement:** `packages/db/src/repos/social.ts` over bossBattles, friends, onlineIdentity, revlog, streaks, and xpEvents with core BOSS_ROSTER, calculateCombatTurn, computeLevel, and liveStreak.
- **Rules:**
  - Undone reviews never count: the notUndone predicate (a NOT EXISTS against revlog_undos) filters every combat derivation.
  - startBossBattle runs in one transaction: any active battle ends as defeat, the latest revlog id is snapshotted as revlogStartId, and the new battle starts at full HP against the roster boss (unknown keys fall back to chronos).
  - Combat turns compute through core calculateCombatTurn; levels through computeLevel; XP through shared awardXp.
  - Friend connections are decentralized (Gist-based) with FriendStats from core share.
- **Acceptance:**
  - [ ] Starting a battle while one is active ends the old one as defeat in the same transaction.
  - [ ] An undone review contributes no combat progress.
- **Baseline:** [x] Implemented: `packages/db/src/repos/social.ts` shipped.
- **Dependencies:** PLAT-1282, DISC-449, DISC-800.
- **Notes:** The revlogStartId snapshot pins the battle's baseline, so past reviews never retroactively damage a new boss.

### PLAT-1329 Learning stats repository contract

- **What it does:** repos/stats.ts (226 lines) is the read-only due, today, retention, forecast, and decks aggregation surface shared by every host.
- **Repo placement:** `packages/db/src/repos/stats.ts` over cards, decks, streaks, and xpEvents with core dayKey and forecastNext30Days.
- **Rules:**
  - One definition, every host: these queries were previously re-implemented per host (the header cites five due-count, four today-tally, four retention-plus-forecast, and two diverged deck-listing copies, tracked as the repo's tech-debt item TD-01, recorded descriptively); this module is their single address.
  - The NOT EXISTS revlog_undos exclusion inside the tallies is the undo semantics (the header cites the repo's ADR 0004, recorded descriptively); no caller hand-writes that clause.
  - Due counts exclude suspended cards; new counts are state 0; today's tallies bucket by UTC dayKey with rating above 1 counting as correct.
  - Every function accepts an injectable now and database for tests.
- **Acceptance:**
  - [ ] All hosts return identical due, new, and today numbers for the same database.
  - [ ] Undone reviews never appear in today's tallies.
- **Baseline:** [x] Implemented: `packages/db/src/repos/stats.ts` shipped.
- **Dependencies:** DISC-800, DISC-792, PLAT-994.
- **Cross-references:** PLAT-1696 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** This is the canonical drift-repair example: one module replaced four to five divergent per-host copies.

### PLAT-1330 Study plan repository contract

- **What it does:** repos/study-plan.ts (112 lines) persists the single weekly study template with workload distribution, rest-day handling, and exam timeline integration.
- **Repo placement:** `packages/db/src/repos/study-plan.ts` over studyPlans and examDates, composing listCourses, with core buildStudyPlan and WeeklyPlan.
- **Rules:**
  - getPlanCourses shapes active courses for the planner: estHours defaults to 4, progressFraction derives from lesson completion, and examDate joins from examDates by courseId.
  - There is exactly one active weekly plan: getSavedStudyPlan returns the earliest row and saveStudyPlan updates it in place rather than appending.
  - The plan itself is built by core buildStudyPlan; the repo persists weeklyMinutes, the optional restDay, and the WeeklyPlan payload.
- **Acceptance:**
  - [ ] Saving a plan twice leaves one row with the latest values.
  - [ ] A course with no exam anchor plans with examDate null.
- **Baseline:** [x] Implemented: `packages/db/src/repos/study-plan.ts` shipped.
- **Dependencies:** DISC-811, DISC-822, PLAT-1230.
- **Cross-references:** PLAT-1697 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-523 pins the test file.
- **Notes:** One-plan-by-design keeps the workload surface unambiguous: there is never a question of which template is active.
