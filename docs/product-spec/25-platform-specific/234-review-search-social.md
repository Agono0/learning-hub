# Platform: reminder plan, review pipeline, search, social routes

**Status:** reachable - `apps/web/src/server/handlers/reminders/plan/route.ts` exists and the import graph reaches it; `apps/web/tests/cognitive-expansion-routes.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{reminders/plan,review,search,social/guilds,social/leaderboard}/route.ts` (read this session).

### PLAT-1580 Reminder plan route contract

- **What it does:** reminders/plan/route.ts (51 lines) computes actionable push and desktop reminders obeying quiet hours, daily caps, and anti-nag deduplication.
- **Repo placement:** `apps/web/src/server/handlers/reminders/plan/route.ts`.
- **Rules:**
  - Planning delegates to core `planReminders` over `collectUserFacts` and the stored settings.
- **Acceptance:**
  - [ ] Quiet hours and daily caps hold.
  - [ ] Duplicate nags are suppressed.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reminders/plan/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/reminders`; `@learning-hub/db`.
- **Notes:** Anti-nag is a recorded product rule.

### PLAT-1581 Review pipeline route contract

- **What it does:** review/route.ts (359 lines) is `/api/review`: the review pipeline.
- **Repo placement:** `apps/web/src/server/handlers/review/route.ts`.
- **Rules:**
  - GET builds a session via core `buildSession` from candidate cards joined with each card's most recent revlog entry (hypercorrection input); with courseId the session covers the whole course deck regardless of due dates (cram semantics) and interleaves across lessons round-robin while preserving weak-first priority within each lesson (the header's Rohrer mixed-practice note, recorded descriptively); each card carries `blind` when its deck runs delayed feedback.
- **Acceptance:**
  - [ ] Cram sessions ignore due dates.
  - [ ] Interleaving preserves weak-first within lessons.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/review/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/review` buildSession.
- **Notes:** The canonical session builder every surface reuses.

### PLAT-1582 Global search route contract

- **What it does:** search/route.ts (48 lines) is global search for the command palette: FTS5 across notes, cards, lessons, highlights, and ideas, with a LIKE fallback.
- **Repo placement:** `apps/web/src/server/handlers/search/route.ts`.
- **Rules:**
  - Unified with the task list per the header's recorded ticket note: open and done tasks rank in the same result set through core `searchTasks` (title-prefix, then title-substring, then notes; won't-do work excluded), so one box finds knowledge and work.
- **Acceptance:**
  - [ ] Tasks and knowledge rank together.
  - [ ] Won't-do tasks are excluded.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/search/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` searchAll; `@learning-hub/core` searchTasks.
- **Notes:** NL search sibling is PLAT-1499.

### PLAT-1583 Guilds route contract

- **What it does:** social/guilds/route.ts (99 lines) is study guild clans with member rosters and pooled XP.
- **Repo placement:** `apps/web/src/server/handlers/social/guilds/route.ts`.
- **Rules:**
  - XP contributions go through `contributeGuildXp`; guild creation validates and persists through the db.
- **Acceptance:**
  - [ ] Pooled XP aggregates per guild.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/social/guilds/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` guild repos.
- **Notes:** Local social layer; distinct from remote leagues in DISC-1060.

### PLAT-1584 Leaderboard route contract

- **What it does:** social/leaderboard/route.ts (58 lines) is decentralized Gist friend connections and leaderboard stats.
- **Repo placement:** `apps/web/src/server/handlers/social/leaderboard/route.ts`.
- **Rules:**
  - Friends add with an alias (1-50 chars); stats envelopes generate through `generateUserStatsEnvelope`; the sync sub-route follows in the next pass.
- **Acceptance:**
  - [ ] Stats come from the envelope generator.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/social/leaderboard/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` friend repos.
- **Notes:** Gist-based, matching the serverless sync family in DISC-991.
