# Database repositories: social, guilds, online, curriculum, learning

Grounded in `packages/db/src/repos/{social,guilds,online,curriculum,learning}.ts` (headers and interfaces read this session).

### DISC-404 Serverless social repository

- **What it does:** repos/social.ts implements the serverless social layer: solo boss battles derived from the review log and decentralized friend connections over Gist, with no game server anywhere in the design.
- **Repo placement:** `packages/db/src/repos/social.ts`.
- **Rules:**
  - Boss battles derive from revlog: combat math comes from core's `calculateCombatTurn` over the shared `BOSS_ROSTER`; the repo records battle state and applies outcomes, it does not invent combat numbers.
  - Undone reviews never count: the shared `notUndone` SQL predicate (a `NOT EXISTS` against revlog_undos) filters every revlog-derived combat aggregate, matching the stats repo's undo clause.
  - Friend connections are decentralized through Gist payloads shaped by core's `FriendStats`; the repo stores the friends rows and keeps no centralized friend graph.
  - Levels come from core's `computeLevel` and streaks from core's `liveStreak`; stored rows hold raw events, not derived motivation values.
  - Battle XP flows through `awardXp` inside the same transaction as the battle state change.
  - Only one battle can be active at a time: `getActiveBossBattle` reads the newest row with status 'active', and starting a new battle settles or abandons the old one first.
- **Acceptance:**
  - [ ] Undoing a review after a battle turn never changes the recorded turn, but excludes that review from any future aggregate.
  - [ ] Starting a battle while one is active leaves exactly one active row.
  - [ ] A friend's displayed level equals core's `computeLevel` of their shared XP.
  - [ ] No network call to a game server appears anywhere in this module.
- **Baseline:** [x] Implemented: `packages/db/src/repos/social.ts` shipped.
- **Dependencies:** DISC-380, DISC-398 (shared undo semantics), DISC-402 (coins are separate from boss XP).
- **Notes:** The serverless rule is architectural: any feature needing authoritative multiplayer state belongs to the engagement worker, not this repo.

### DISC-405 Guilds, season pass, and duel records

- **What it does:** repos/guilds.ts persists Milestone 14's social structures: study guilds with member progression, the 30-tier seasonal motivation pass, and 1v1 review duel match records.
- **Repo placement:** `packages/db/src/repos/guilds.ts`.
- **Rules:**
  - The season pass has exactly `SEASON_TIERS` (30) tiers; the constant is exported and shared with the season handler and core, so a tier-count change lands in one place.
  - Guild levels come from core's `calculateGuildLevel` and season progress from core's `calculateSeasonProgress`; stored rows keep raw XP, not derived levels or tiers.
  - Guild identity is name plus a short `tag`; tags are part of the uniqueness story and display, and avatars are emoji, not uploaded images.
  - Duel records are append-only match results in `review_duels`; a duel's outcome is never edited after settlement.
  - `totalXp` on a guild aggregates member contributions through writes in this repo; counter updates run inside the same transaction as the contributing event.
  - List reads apply `rowLimit`.
- **Acceptance:**
  - [ ] Changing a guild's stored XP changes its displayed level per core's function, with no separate level write.
  - [ ] A settled duel row is immutable (no update path exists).
  - [ ] The tier ladder rendered in UI has exactly 30 entries.
- **Baseline:** [x] Implemented: `packages/db/src/repos/guilds.ts` shipped.
- **Dependencies:** DISC-374, DISC-369.
- **Notes:** Guild and duel sync across devices follows the standard merge rules; nothing here is server-authoritative.

### DISC-406 Online engagement repository

- **What it does:** repos/online.ts manages the device-local online identity, online preferences, registered worker servers, and the append-only online inbox used by opt-in engagement features.
- **Repo placement:** `packages/db/src/repos/online.ts`.
- **Rules:**
  - The default identity is offline: `getOnlineIdentity` creates a row with mode 'offline' and a locally generated `usr_` id on first use; nothing about the user leaves the device until they opt in.
  - The generated id combines a random base36 segment with a timestamp base36 segment; it is a local identifier, not a credential, and entries must not treat it as one.
  - The default engagement server is the single constant `DEFAULT_ONLINE_SERVER`; registered servers live in `onlineServers` and the default is a starting row, not a hardcoded fallback scattered through code.
  - The online inbox is append-only: delivered engagement events are rows that are read and acknowledged, never edited in place.
  - Online preferences (`onlinePrefs`) gate every engagement feature; an absent prefs row means features are off, matching the offline default.
  - All multi-row writes run in `withTransaction`; list reads apply `rowLimit`.
- **Acceptance:**
  - [ ] A fresh database yields an offline-mode identity without any network call.
  - [ ] The identity id matches the `usr_` prefix shape.
  - [ ] With default prefs, no engagement feature makes a request.
  - [ ] Inbox rows are never updated after insert (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/online.ts` shipped.
- **Dependencies:** DISC-374, DISC-369; PLAT-130 (the HTTP scope these calls would use).
- **Notes:** The offline-default rule is a privacy commitment; an opt-in flow must flip mode explicitly, never as a side effect.

### DISC-407 Curriculum import upsert contract

- **What it does:** repos/curriculum.ts imports and exports LHCF courses identically on every host, using an idempotent upsert keyed by slugs so re-importing a course updates it in place without destroying learner progress.
- **Repo placement:** `packages/db/src/repos/curriculum.ts`.
- **Rules:**
  - Import is an upsert keyed by slugs: the same course slug updates in place and is never duplicated; lessons, modules, and project stages match by slug so progress survives.
  - Every lesson exercise is a real exercise card keyed `lhcf:<course>/<lesson>/<exercise id|position>`; re-importing updates card content but keeps its FSRS memory state and review history.
  - Exercises removed from a course are suspended, never deleted, so the review log stays intact; removed modules and lessons are deleted, but only after their cards are suspended first.
  - The whole import lands in one transaction: a course import fully applies or not at all.
  - Validation (`isBloomVerb`, `slugify`, LHCF types) comes from core's curriculum module; the repo never hand-parses course files.
  - A course that fails validation imports nothing (the transaction rolls back).
- **Acceptance:**
  - [ ] Importing the same course twice leaves one course row and stable card ids.
  - [ ] Editing an exercise's text and re-importing preserves the card's due date and reps.
  - [ ] Removing an exercise from the source suspends its card; the revlog rows remain.
  - [ ] A mid-import failure leaves the previous course version fully intact.
- **Baseline:** [x] Implemented: `packages/db/src/repos/curriculum.ts` shipped.
- **Dependencies:** DISC-376 (the review state being preserved), DISC-378 (the starter catalog using this importer).
- **Notes:** The suspend-instead-of-delete rule is what makes course upgrades safe for active learners; it overrides any tidiness instinct.

### DISC-408 Learning repository: decisions in core, facts in db

- **What it does:** repos/learning.ts serves everything a learner does inside a course (catalog, overview, lesson player, practice bookkeeping, project checklists, final exam, certificate) with every decision computed by pure core functions.
- **Repo placement:** `packages/db/src/repos/learning.ts`.
- **Rules:**
  - Locking, next-lesson, progress, and eligibility decisions come from `@learning-hub/core/curriculum`: `isLessonLocked`, `nextLessonId`, `courseProgress`, `lockedSkills`, `certificateEligibility`, and `certificateCode`; this module only gathers facts and persists.
  - Lesson facts are assembled into core's `LessonFacts` shape and statuses come from core's `LessonStatus`; no host re-derives lock state from raw rows.
  - Practice exercises use core's `Exercise` type from `@learning-hub/core/practice`; the repo stores attempts and results against those typed exercises.
  - Certificates are issued only when core's eligibility function says so, and their verification code comes from core's `certificateCode`; a certificate row written any other way is invalid.
  - Exam attempts persist per course in `courseExamAttempts`; retakes append new attempts rather than overwriting, preserving the attempt history.
  - The catalog read is the shared `listCourses` used by the study planner (DISC-401); one definition of an active course.
- **Acceptance:**
  - [ ] A lesson locked by core's rule shows locked identically on web, CLI, and MCP.
  - [ ] Two exam attempts on one course produce two attempt rows.
  - [ ] A certificate's code verifies against core's function of the same inputs.
  - [ ] No lock or eligibility computation exists in this repo's source (code audit).
- **Baseline:** [x] Implemented: `packages/db/src/repos/learning.ts` shipped.
- **Dependencies:** DISC-407 (the imported courses), DISC-375 (exam answers feeding mastery), DISC-380.
- **Notes:** The facts-in-db, decisions-in-core split is the module's reason to exist; resist moving "just one" decision down here.
