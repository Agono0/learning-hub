# Platform persistence: db repositories F (repos index, interference, journal, knowledge graph, remote league links)

**Status:** reachable - `packages/db/src/repos/index.ts` exists and the import graph reaches it; `packages/db/tests/journal-written-days.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{index,interference,journal,knowledge-graph,league-remote}.ts` (read this session).

### PLAT-1311 Repository index contract

- **What it does:** repos/index.ts (73 lines) is the barrel that re-exports all 69 repository modules as the packages/db query surface.
- **Repo placement:** `packages/db/src/repos/index.ts`, one export-star line per repo module.
- **Rules:**
  - A query moves into a repo module as soon as a second caller needs it; hosts (web handlers, MCP tools, CLI, headless server) import from this barrel, never from a sibling host.
  - Every repo module is re-exported here; a module missing from the barrel is unreachable to hosts.
  - The barrel adds no logic: no wrappers, no defaults, no renames.
- **Acceptance:**
  - [ ] Every file in repos/ has exactly one export line in index.ts.
  - [ ] Host code compiles importing repo functions only through this barrel.
- **Baseline:** [x] Implemented: `packages/db/src/repos/index.ts` shipped.
- **Dependencies:** PLAT-1267.
- **Notes:** The header's placement rule (second caller promotes a query here) is the repo's own stated convention, recorded descriptively.

### PLAT-1312 Interference audit repository contract

- **What it does:** repos/interference.ts (299 lines) reads cards and recent reviews, runs the pure confusability audit in core, and stores the learner's pair decisions and drill tallies.
- **Repo placement:** `packages/db/src/repos/interference.ts` over cards, revlog, revlogUndos, interferencePairs, and interferenceDrills, with all analysis in `@learning-hub/core/interference`.
- **Rules:**
  - Cards, schedules, and reviews are never written: the audit is read-only against learning data; only pair decisions and drill tallies persist.
  - Hard caps guard every surface: INF_MAX_DECISIONS 2000 stored pair decisions, INF_MAX_DRILL_ROWS 5000 drill day-rows, INF_MAX_DRILL_PER_DAY 200 answers per pair per day, INF_MAX_REVIEWS 100,000 reviews read for evidence (newest first).
  - Candidate cards are non-suspended with a usable cue-target pair from cardCueTarget, ordered by id and cut at maxCards + 1 so the audit can report truncation honestly.
  - Overflow raises InterferenceLimitError (409 in the API); bad input raises InterferenceValidationError (400).
  - Review evidence excludes undone reviews through revlog_undos.
- **Acceptance:**
  - [ ] Running an audit performs no writes to cards, revlog, or schedules.
  - [ ] Exceeding a stored-decision or drill cap raises the 409 error type.
  - [ ] An undone review never counts as evidence.
- **Baseline:** [x] Implemented: `packages/db/src/repos/interference.ts` shipped.
- **Dependencies:** DISC-330, DISC-800, PLAT-1031.
- **Notes:** Cap overflow is a typed 409, not a silent truncation: the learner sees the limit instead of a quietly wrong audit.

### PLAT-1313 Journal repository contract

- **What it does:** repos/journal.ts (173 lines) persists daily reflection entries: mood, small wins, gratitude, worry dump, and AI insights.
- **Repo placement:** `packages/db/src/repos/journal.ts` over journalEntries with core XP_REWARDS and shared awardXp.
- **Rules:**
  - Entries key on the calendar day string (YYYY-MM-DD); one entry per day, upserted by date.
  - listJournalEntries filters an inclusive from-to range and orders newest first; listJournalEntriesSince reads ascending from a day for weekly summaries.
  - searchJournalEntries matches a lowercased query across smallWins, gratitude, worryDump, and aiInsight, with optional from-to bounds.
  - XP awards route through shared awardXp (PLAT-1282), the canonical single path.
- **Acceptance:**
  - [ ] Upserting the same date updates the entry instead of duplicating it.
  - [ ] Range listing is inclusive at both ends and newest first.
- **Baseline:** [x] Implemented: `packages/db/src/repos/journal.ts` shipped.
- **Dependencies:** PLAT-1282, DISC-449.
- **Cross-references:** PLAT-1680 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header cites Pennebaker 1997 and Emmons and McCullough 2003 and a "Rule 7" XP reference as the repo's own conventions, recorded descriptively.

### PLAT-1314 Prerequisite graph and Anki mapping repository contract

- **What it does:** repos/knowledge-graph.ts (229 lines) persists curriculum concept dependencies (the prerequisite graph) and Anki note/card synchronization mappings.
- **Repo placement:** `packages/db/src/repos/knowledge-graph.ts` over conceptDependencies, ankiSyncMappings, notes, noteLinks, ideas, ideaLinks, and cards, with core willCreateCycle.
- **Rules:**
  - Concept names are trimmed on write; strength clamps to the 0 to 1 range with default 1.0.
  - Adding an existing identical edge updates its strength in place instead of duplicating the row.
  - The cycle check runs in the same transaction as the insert: a new edge that would close a cycle (including self-loops) throws ConceptCycleError naming both endpoints, and no partial write escapes.
  - Anki sync mappings persist the note and card id correspondence per AnkiSyncMode so repeated syncs stay idempotent.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] A cycle-closing edge is rejected with both endpoint names and nothing is written.
  - [ ] Re-adding an edge updates strength without a second row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/knowledge-graph.ts` shipped.
- **Dependencies:** DISC-449, DISC-461, DISC-665.
- **Notes:** The header marks this as the repo's Milestone 13 module, recorded descriptively. The graph stays a DAG by construction, not by cleanup.

### PLAT-1315 Remote league link repository contract

- **What it does:** repos/league-remote.ts (220 lines) is local bookkeeping for remote league authority links: which remote league this device talks to and the next signing sequence number.
- **Repo placement:** `packages/db/src/repos/league-remote.ts` over leagueRemoteLinks and leagueRemoteQueues with core SyncQueueSchema, createSyncQueue, and enqueue.
- **Rules:**
  - The link table holds no keys and no scores: the authority owns standings (DISC-684); the local database only remembers where it stopped signing.
  - Server URLs normalize to a bare origin: https only (http allowed solely for localhost or 127.0.0.1), no credentials, no path, query, or fragment; violations throw LeagueRemoteInputError.
  - Remote league ids match the strict slug pattern (6 to 40 lowercase letters, digits, or hyphens, starting with a letter or digit).
  - linkRemoteLeague is idempotent per (serverUrl, remoteLeagueId) pair inside one transaction: re-linking returns the existing row.
  - Outbound mutations stage through the core SyncQueue validated by SyncQueueSchema.
- **Acceptance:**
  - [ ] A URL with credentials, a path, or non-localhost http is rejected before any write.
  - [ ] Re-linking the same server and league returns the same row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/league-remote.ts` shipped.
- **Dependencies:** DISC-684, PLAT-1129, PLAT-1278.
- **Notes:** The header marks this groundwork for the worker LeagueRoom, recorded descriptively; the e2e coverage is DISC-779 and DISC-786.
