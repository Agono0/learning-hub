# Platform persistence: db repositories E (goals, guilds, habits, ideas, images)

**Status:** reachable - `packages/db/src/repos/goals.ts` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{goals,guilds,habits,ideas,images}.ts` (read this session).

### PLAT-1306 Goals repository contract

- **What it does:** repos/goals.ts (295 lines) persists WOOP goals (wish, outcome, obstacle, plan), structured if-then implementation intentions, and goal-quote bindings.
- **Repo placement:** `packages/db/src/repos/goals.ts` over goals, goalsQuotes, and ifthenPlans with pendingTombstone sync deletes.
- **Rules:**
  - listGoals orders newest first, filters by status when given, and bounds any limit through rowLimit (PLAT-1031).
  - Goal fields follow the WOOP shape: wish is required; outcome, obstacle, ifThenPlan, ifCondition, thenAction, dueDate, status, progressPct, and quoteId are optional patches.
  - If-then plans carry condition, action, optional context, an optional linked entity id, and an active flag.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] A status filter returns only matching goals, newest first.
  - [ ] A goal patch updates only supplied fields.
  - [ ] A deleted goal tombstones for sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/goals.ts` shipped.
- **Dependencies:** DISC-461, PLAT-1031.
- **Cross-references:** DISC-1169 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header cites Oettingen 2014 and Gollwitzer and Sheeran 2006 as the repo's framework notes, recorded descriptively.

### PLAT-1307 Guilds and seasonal pass repository contract

- **What it does:** repos/guilds.ts (281 lines) persists study guilds with member progression, the 30-tier seasonal motivation pass, and 1v1 review duel match records.
- **Repo placement:** `packages/db/src/repos/guilds.ts` over guilds, guildMembers, reviewDuels, and seasonalProgress with core calculateGuildLevel and calculateSeasonProgress.
- **Rules:**
  - SEASON_TIERS is 30 and must match the season handler and core constant.
  - createGuild runs in one transaction: insert the guild (tag uppercased, level 1, totalXp 0), then move the creator into it as leader, resetting xpContributed to 0 whether the alias already had a membership row or not.
  - getGuild refuses non-integer or non-positive ids by returning null before querying.
  - Guild level and season progress derive through the shared core calculators, never a local formula.
  - listGuilds defaults to a limit of 20, bounded through rowLimit.
- **Acceptance:**
  - [ ] Guild creation leaves the creator as leader with zeroed contribution in the same transaction.
  - [ ] A malformed guild id returns null, not a query error.
- **Baseline:** [x] Implemented: `packages/db/src/repos/guilds.ts` shipped.
- **Dependencies:** PLAT-1031, DISC-449, DISC-672.
- **Notes:** The header marks this as the repo's Milestone 14 module, recorded descriptively.

### PLAT-1308 Habits repository contract

- **What it does:** repos/habits.ts (219 lines) persists habits under a four-law loop (cue, craving, response, reward), stacking chains, automaticity stages, and idempotent daily check-ins.
- **Repo placement:** `packages/db/src/repos/habits.ts` over habits and habitLogs with core dayKey, solidifying, and stackChainOrder.
- **Rules:**
  - listHabits hydrates each habit with its last 90 days of log dates, a todayDone flag against the caller's timezone-adjusted day key, and its core-computed automaticity stage; archived habits are excluded unless requested.
  - Check-ins are idempotent per habit per day: repeating the same day does not double-count.
  - XP and streak effects route through shared awardXp and updateStreakInTx.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] Re-checking the same habit on the same day is a no-op.
  - [ ] todayDone respects the supplied timezone offset.
- **Baseline:** [x] Implemented: `packages/db/src/repos/habits.ts` shipped.
- **Dependencies:** DISC-461, PLAT-1282, DISC-449.
- **Cross-references:** PLAT-1675 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header cites Clear 2018 and Lally 2010 as the repo's framework notes, recorded descriptively.

### PLAT-1309 Ideas incubator repository contract

- **What it does:** repos/ideas.ts (360 lines) persists the idea incubator: staged ideation (seed, growing, validated, project), typed idea links, decay scoring, and hybrid offspring synthesis between two ideas.
- **Repo placement:** `packages/db/src/repos/ideas.ts` over ideas, ideaLinks, and projects with core incubatorScore and promoteToProject.
- **Rules:**
  - Idea stages are exactly seed, growing, validated, project; listIdeas filters by stage and defaults to a 200-row limit bounded through rowLimit.
  - IdeaDetail joins an idea to its outgoing and incoming links plus its core decay score.
  - Hybrid offspring records both parent ids and the synthesis mode (ai or manual).
  - Promotion to a project goes through core promoteToProject; XP routes through shared awardXp.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] A stage filter returns only ideas in that stage, updated newest first.
  - [ ] An offspring row records both parents and its mode.
- **Baseline:** [x] Implemented: `packages/db/src/repos/ideas.ts` shipped.
- **Dependencies:** DISC-461, PLAT-1031, PLAT-1282.
- **Notes:** The header cites Luhmann 1981 as the repo's framework note, recorded descriptively.

### PLAT-1310 Images repository contract

- **What it does:** repos/images.ts (81 lines) is the registry and storage record for card images and occlusion cards.
- **Repo placement:** `packages/db/src/repos/images.ts` over the images table.
- **Rules:**
  - Filenames are stored UUID-plus-extension keys; lookup works by auto-increment id or by filename.
  - createImage defaults mime to application/octet-stream and data to null (metadata-only records are legal).
  - deleteImage reports success by affected row count, not by assuming the id existed.
  - listImages orders newest first and bounds limit and offset through rowLimit.
- **Acceptance:**
  - [ ] A filename lookup returns the same row as its id lookup.
  - [ ] Deleting a missing id returns false.
- **Baseline:** [x] Implemented: `packages/db/src/repos/images.ts` shipped.
- **Dependencies:** PLAT-1031, DISC-796.
- **Cross-references:** PLAT-1677 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Occlusion cards (DISC-796 canvas family) hold their pixels here as ordinary image rows.
