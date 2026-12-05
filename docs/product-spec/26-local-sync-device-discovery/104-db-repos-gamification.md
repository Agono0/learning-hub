# Database repositories: quests, memory, study plan, world, arena

**Status:** reachable - `packages/db/src/repos/arena.ts` exists and the import graph reaches it; `packages/db/tests/arena-settlement.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{quests,memory,study-plan,world,arena}.ts` (headers and interfaces read this session).

### DISC-399 Quests and achievements repository

- **What it does:** repos/quests.ts runs the daily 4-part quest loops with live multi-metric progress and evaluates achievement unlocks, with all generation and unlock logic held in core so every host sees the same quests on the same day.
- **Repo placement:** `packages/db/src/repos/quests.ts`.
- **Rules:**
  - Daily quests come from core's `generateDailyQuests` keyed by `dayKey`; the repo persists and tracks, never re-rolls a day's set.
  - Progress is live and multi-metric: quest rows read against the fact tables (cards, lessons, habits, journal, focus sessions, arena runs, mastery, and more) rather than against stored counters that could drift.
  - Achievement definitions come from core's `ACHIEVEMENTS`; unlock evaluation is core's `unlockedAchievementKeys` over an `AchievementStats` aggregate the repo assembles.
  - The stats aggregate spans arenaRuns, certificates, courseExamAttempts, examDates, focusSessions, habitLogs, habits, ideas, journalEntries, lessons, mastery, palaces, and quests; adding a metric means extending this one join set.
  - Unlock rows are insert-once: an unlocked achievement is never re-inserted or re-awarded.
  - Immediate-reward and competence rationale (Clear; Ryan and Deci SDT) is documented in the header and explains why quests are daily and small.
- **Acceptance:**
  - [ ] Two hosts on the same day show the same four quests.
  - [ ] Completing the underlying activity flips quest progress without any manual refresh write.
  - [ ] Unlocking an achievement twice is impossible (unique key enforcement).
  - [ ] The achievement stats aggregate includes every table the core evaluator reads.
- **Baseline:** [x] Implemented: `packages/db/src/repos/quests.ts` shipped.
- **Dependencies:** DISC-380 (achievement XP awards), DISC-369.
- **Notes:** Keep quest definitions in core; a host-specific quest would break the same-day rule.

### DISC-400 Memory repository: mnemonic tables and palaces

- **What it does:** repos/memory.ts stores the mnemonic systems (Major, PAO, Dominic) and memory palaces with loci ordering, room layouts, and card attachments.
- **Repo placement:** `packages/db/src/repos/memory.ts`.
- **Rules:**
  - Mnemonic entries carry `kind`, `code`, and optional `person`, `action`, `object`, `word`, and `image`; PAO rows use the person/action/object triple, other systems use word/image, and the columns are not repurposed per system.
  - Palace walk order comes from core's `palaceWalkOrder`; the repo stores loci and reads them back in core's order, never a locally re-sorted one.
  - Palaces persist with their items as one unit (`PalaceWithItems`); a palace read returns the palace row plus its item rows together.
  - Card attachments link palace items to cards so a locus can surface its card during review; attachments are item columns, not a separate link table.
  - Deletes across palaces, items, and mnemonic entries register `pendingTombstone` rows.
  - Multi-row writes (palace plus items) run in one `withTransaction`.
- **Acceptance:**
  - [ ] A palace saved with 20 loci reads back in exactly core's walk order.
  - [ ] A PAO entry never carries word/image values and a Major entry never carries person/action/object.
  - [ ] Deleting a palace removes its items in the same transaction and syncs the deletion.
- **Baseline:** [x] Implemented: `packages/db/src/repos/memory.ts` shipped.
- **Dependencies:** DISC-358, DISC-374, DISC-377 (the seeded mnemonic defaults).
- **Notes:** The starter library seeds Major and PAO tables (DISC-378); this repo is what serves them at runtime.

### DISC-401 Study plan repository

- **What it does:** repos/study-plan.ts persists the weekly study template with workload distribution, rest-day handling, and exam-timeline integration, while the plan math itself lives in core.
- **Repo placement:** `packages/db/src/repos/study-plan.ts`.
- **Rules:**
  - Plan construction is core's `buildStudyPlan` over `PlanCourse` inputs; the repo only assembles those inputs and persists the resulting `WeeklyPlan`.
  - The persisted shape is `weeklyMinutes`, an optional `restDay`, and the plan; rest-day semantics are core's, and the stored value is a day index or null, never a string.
  - `getPlanCourses` joins the active course catalog with exam deadlines, mapping each course to its exam date from `examDates`; courses without exams still plan, with no invented deadline.
  - The course list comes from the learning repo's `listCourses`; the study-plan repo never queries the courses table directly, so "active course" has one definition.
  - Saving a plan replaces the stored template for the scope; there is no plan history table today, and entries must not describe one.
- **Acceptance:**
  - [ ] A course with an exam date shows that date in the planner input.
  - [ ] Two hosts render the same weekly plan from the same inputs (same core function).
  - [ ] A plan saved with a rest day reads back with the identical day index.
- **Baseline:** [x] Implemented: `packages/db/src/repos/study-plan.ts` shipped.
- **Dependencies:** DISC-384 (reminder facts that include exam dates), DISC-369.
- **Notes:** If plan history is ever added, it is a schema change plus a migration note, not a silent second table.

### DISC-402 World repository and study coin ledger

- **What it does:** repos/world.ts backs the Milestone 16 world features: 3D avatars, forest plots grown from focus sessions, the cryptographic study coin ledger, and the marketplace catalog and purchases.
- **Repo placement:** `packages/db/src/repos/world.ts`.
- **Rules:**
  - The study coin ledger is hash-chained: each row's signature comes from core's `computeLedgerSignature` starting at `GENESIS_LEDGER_HASH`; a row whose signature does not chain is tamper evidence, and verification walks the chain rather than trusting any single row.
  - Coin minting is ledger appends only; balances are sums over the ledger, never a stored mutable balance column.
  - The marketplace catalog defaults come from core's `DEFAULT_MARKET_CATALOG`; purchases record against catalog item ids, not copied item names, so catalog renames do not orphan purchase rows.
  - Forest plots record trees planted by focus sessions; a plot row references its session rather than duplicating session stats.
  - Avatar and world settings persist per user id in `userAvatars` and `userWorldSettings`; equipped slots are nullable columns, not JSON blobs.
  - All ledger and purchase writes run in one `withTransaction`; list reads apply `rowLimit`.
- **Acceptance:**
  - [ ] Editing a historical ledger row breaks chain verification at that row.
  - [ ] The balance shown for a user equals the ledger sum exactly.
  - [ ] Renaming a catalog item leaves prior purchases resolvable.
  - [ ] A forest plot always resolves to its originating focus session.
- **Baseline:** [x] Implemented: `packages/db/src/repos/world.ts` shipped.
- **Dependencies:** DISC-380 (XP economy is separate from coins; the two never mix), DISC-374.
- **Notes:** The ledger is a local integrity device, not a currency backend; no network value attaches to study coins.

### DISC-403 Arena run repository and settlement idempotency

- **What it does:** repos/arena.ts keeps the Review Arena's persistent record: one row per settled session, keyed by the same idempotency key as the coin ledger, with stats always computed from append-only history.
- **Repo placement:** `packages/db/src/repos/arena.ts`.
- **Rules:**
  - Settlement is keyed by `referenceId`, the idempotency key shared with the coin ledger: a replayed settlement is a no-op for the run record exactly as it is for coin minting, so history and economy can never disagree about whether a run happened.
  - Run rows are append-only; stats for the setup screen ("your record") and guardian tuning are computed from that history, never stored as mutable counters that could drift.
  - The result vocabulary is fixed: victory or defeat, with archetype warden, colossus, or shade and a boss flag; new outcomes extend the union in schema, not stringly-typed writes.
  - Recorded metrics are rounds, correct, accuracy, bestCombo, crits, score, and coins; a settled run writes them all in one transaction or none.
  - Deck scope (`deckIds`) is stored on the run so stats can filter by deck without re-deriving the session's scope.
- **Acceptance:**
  - [ ] Settling the same `referenceId` twice yields one run row and one coin mint.
  - [ ] Recorded accuracy equals correct divided by rounds for the row's own numbers.
  - [ ] Setup-screen stats computed from history match a from-scratch recount after any settlement burst.
- **Baseline:** [x] Implemented: `packages/db/src/repos/arena.ts` shipped.
- **Dependencies:** DISC-402 (the coin ledger sharing the idempotency key), DISC-374.
- **Notes:** The shared idempotency key is the invariant to protect; any settlement path that bypasses it creates double-mint bugs.
