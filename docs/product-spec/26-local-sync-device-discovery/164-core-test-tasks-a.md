# Core test contracts: tasks A (archive, deadlines, estimates, grouping, mentions)

Grounded in `packages/core/tests/{tasks-archive,tasks-deadlines,tasks-estimates,tasks-grouping,tasks-mentions}.test.ts` (read this session).

### DISC-703 Tasks archive contract

- **What it does:** tests/tasks-archive.test.ts (124 lines) pins the archive core: tier desires by age, the orchestrator pass (archive, promote, restore, idempotence), and restore (the header cites the repo's own ticket S3-11).
- **Repo placement:** `packages/core/tests/tasks-archive.test.ts` over `src/tasks` and the archive module (DEFAULT_ARCHIVE_CONFIG, desiredTier, planArchivePass, restoreFromArchive).
- **Rules:**
  - desiredTier buckets tasks by age against DEFAULT_ARCHIVE_CONFIG.
  - planArchivePass is idempotent: a second pass over the same state plans nothing.
  - restoreFromArchive brings an archived task back intact.
- **Acceptance:**
  - [ ] Repeated passes produce no further changes.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-archive.test.ts` shipped.
- **Dependencies:** PLAT-1156, DISC-461.
- **Notes:** Idempotence is what makes the archive safe to run on a schedule.

### DISC-704 Tasks deadlines contract

- **What it does:** tests/tasks-deadlines.test.ts (70 lines) pins deadline semantics: the due-vs-deadline distinction, urgency ranking, done-task exemption, and stable sorting (S3-63 in the repo's own numbering).
- **Repo placement:** `packages/core/tests/tasks-deadlines.test.ts` over `src/tasks/deadlines` (deadlineOf, deadlineUrgency, isPastDeadline, sortByDeadline) with TODAY pinned at 2026-11-22.
- **Rules:**
  - A deadline is distinct from a due date; deadlineOf resolves it per task.
  - Done tasks are exempt from past-deadline status.
  - sortByDeadline is stable and urgency-ranked.
- **Acceptance:**
  - [ ] Done tasks never report past deadline.
  - [ ] Sort order is deterministic on pinned fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-deadlines.test.ts` shipped.
- **Dependencies:** PLAT-1156.
- **Notes:** Due is when you plan to do it; deadline is when it matters. The UI treats them differently because the core does.

### DISC-705 Tasks estimates contract

- **What it does:** tests/tasks-estimates.test.ts (102 lines) pins time estimates: the grammar (shared with the short-syntax parser), remaining math, progress percent, calm formatting, and the max bound (S3-62).
- **Repo placement:** `packages/core/tests/tasks-estimates.test.ts` over `src/tasks` and the estimates module (estimateProgressPct, estimateRemainingMs, ESTIMATE_MAX_MS).
- **Rules:**
  - One estimate grammar is shared with the short-syntax parser (DISC-707).
  - Remaining and progress-percent derive from logged time against the estimate.
  - ESTIMATE_MAX_MS bounds accepted values; formatting stays calm (no alarm styling).
- **Acceptance:**
  - [ ] Over-max estimates reject.
  - [ ] Progress percent matches pinned logged/estimate pairs.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-estimates.test.ts` shipped.
- **Dependencies:** DISC-713, PLAT-1156.
- **Notes:** A single grammar means the CLI, the web quick-add, and the agent surface parse estimates identically.

### DISC-706 Tasks grouping contract

- **What it does:** tests/tasks-grouping.test.ts (96 lines) pins grouping helpers: project buckets (inbox last), multi-bucket tag grouping, due-day ordering, and id rollups (S3-61).
- **Repo placement:** `packages/core/tests/tasks-grouping.test.ts` over `src/tasks/grouping` (groupByDueDay, groupByProject, groupByTag, groupIds) with TODAY pinned at 2026-11-22.
- **Rules:**
  - Project grouping puts the inbox last; tag grouping places multi-tag tasks in each bucket.
  - Due-day ordering runs past, today, future, undated last.
  - groupIds rolls up ids per bucket for view bookkeeping.
- **Acceptance:**
  - [ ] Bucket order and membership match the pinned fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-grouping.test.ts` shipped.
- **Dependencies:** PLAT-1156.
- **Notes:** Grouping order is a promise: past work surfaces first, undated noise sinks last.

### DISC-707 Tasks mentions contract

- **What it does:** tests/tasks-mentions.test.ts (79 lines) pins the mention config: prefix toggles, known-name resolution, escaped at-signs, and validation (S3-86).
- **Repo placement:** `packages/core/tests/tasks-mentions.test.ts` over the mentions module (DEFAULT_MENTION_CONFIG, escapeAtSigns, extractMentions, mentionConfigSchema, unescapeAtSigns).
- **Rules:**
  - mentionConfigSchema validates config; the default config pins prefix behavior.
  - extractMentions resolves known names only; escapeAtSigns and unescapeAtSigns round-trip literal at-signs.
- **Acceptance:**
  - [ ] Escaped at-signs never produce mentions.
  - [ ] Unknown names are not extracted.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-mentions.test.ts` shipped.
- **Dependencies:** DISC-706.
- **Notes:** The escape hatch keeps email addresses and literal at-signs from becoming phantom mentions.
