# 05.91 State and error detail for index build, incremental index on write, index storage and index staleness

**Status:** reachable - `packages/db/src/repos/search.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens KNW-240, KNW-241, KNW-242 and KNW-243. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-08-search.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-240 to 243 give the main rules; batch builds, transactional writes, pruning and version mismatch are not written out.

### KNW-1070 [ ] Build order, batches and idempotence

- **Parent / sub-features:** deepens KNW-240. Children .1 rules, .2 states, .3 errors.
- **What it does:** A build is idempotent and a second run over unchanged content reports zero changes, per KNW-240 rule 1.
- **Rules and edge cases:**
  1. A build is idempotent and a second run over unchanged content reports zero changes, per KNW-240 rule 1.
  2. A build reads pages in id order in batches of 200, per rule 2.
  3. The batch size is a labeled proposal.
  4. A page deleted during the build is skipped and not counted as failed.
  5. A page added during the build with a lower id is picked up by the next incremental pass.
  6. A build records the content hash per page, per rule 6.
  7. The next incremental pass skips pages with an equal hash.
  8. A hash mismatch with unchanged text is treated as changed once.
- **Data:** none new.
- **API and events:** POST rebuild index.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-240
- **Acceptance:**
  - [ ] Second run zero changes.
  - [ ] Batches of 200.
  - [ ] Hash skips.
- **Test plan:** build idempotence tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1071 [ ] Progress, cancel and failures

- **Parent / sub-features:** deepens KNW-240. Children .1 rules, .2 states, .3 errors.
- **What it does:** A rebuild is offered in settings with page count and estimate and never blocks the app, per KNW-240 rule 3.
- **Rules and edge cases:**
  1. A rebuild is offered in settings with page count and estimate and never blocks the app, per KNW-240 rule 3.
  2. Progress shows pages processed and total, per rule 4.
  3. A build with no page in 60 seconds is reported stalled with the last page id.
  4. A cancel leaves the previous index intact and usable, per rule 5.
  5. A page with a parse error is recorded with id and reason and the build continues, per rule 7.
  6. The diagnostics page lists failed pages.
  7. A second rebuild request while one runs joins it.
  8. A rebuild offered with zero pages says there is nothing to build.
- **Data:** none new.
- **API and events:** POST rebuild index.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-240
- **Acceptance:**
  - [ ] Stall reported.
  - [ ] Cancel keeps old index.
  - [ ] Parse errors listed.
- **Test plan:** progress and cancel tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1072 [ ] Transaction and body changes

- **Parent / sub-features:** deepens KNW-241. Children .1 rules, .2 states, .3 errors.
- **What it does:** The index update runs inside the save transaction, per KNW-241 rule 1.
- **Rules and edge cases:**
  1. The index update runs inside the save transaction, per KNW-241 rule 1.
  2. Either body and index rows both commit or neither does.
  3. A property only save updates only property rows, per rule 2.
  4. A body save re-parses the whole body.
  5. A failed index update rolls back the save and reports the reason, per rule 7.
  6. The error tells the person the page was not saved.
  7. Two quick saves of one page serialize per page id and the later body wins, per rule 6.
  8. A save with no change writes no index rows.
- **Data:** none new.
- **API and events:** PATCH page.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-241
- **Acceptance:**
  - [ ] Atomic save.
  - [ ] Property only rows.
  - [ ] Failure rolls back.
- **Test plan:** incremental write tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1073 [ ] Rename, delete and block moves

- **Parent / sub-features:** deepens KNW-241. Children .1 rules, .2 states, .3 errors.
- **What it does:** Renaming a page updates the target rows of every link to it in one statement, per KNW-241 rule 3.
- **Rules and edge cases:**
  1. Renaming a page updates the target rows of every link to it in one statement, per KNW-241 rule 3.
  2. The count is recorded in the change log.
  3. Deleting a page removes its rows and marks inbound links unresolved in the same transaction, per rule 4.
  4. A report right after a delete is correct.
  5. A block move updates the block page id and keeps its links, per rule 5.
  6. A rename to the same title changes nothing and logs nothing.
  7. A rename that affects over 10,000 links runs in batches inside one transaction series and shows progress.
  8. A failure part way rolls back every batch.
- **Data:** none new.
- **API and events:** PATCH page title.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-241
- **Acceptance:**
  - [ ] One statement rename.
  - [ ] Delete unresolves.
  - [ ] Move keeps links.
- **Test plan:** rename and delete tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1074 [ ] Row shape and size

- **Parent / sub-features:** deepens KNW-242. Children .1 rules, .2 states, .3 errors.
- **What it does:** One row per link occurrence keyed by source page, target kind and target id with line and display text, per KNW-242 rule 1.
- **Rules and edge cases:**
  1. One row per link occurrence keyed by source page, target kind and target id with line and display text, per KNW-242 rule 1.
  2. A page linking five times to one target has five rows and one backlink.
  3. The index stores no page body or snippet text, per rule 2.
  4. The size budget is under 1 KB of rows per page, a labeled proposal, per rule 3.
  5. The diagnostics page shows the actual average.
  6. An actual average over the budget shows a warning line.
  7. A display text longer than 200 characters is cut in the row.
  8. Rows are ordered by line within a source page.
- **Data:** none new.
- **API and events:** GET index diagnostics.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-242
- **Acceptance:**
  - [ ] Five rows one backlink.
  - [ ] No body stored.
  - [ ] Average shown.
- **Test plan:** row shape tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1075 [ ] Pruning and diagnostics

- **Parent / sub-features:** deepens KNW-242. Children .1 rules, .2 states, .3 errors.
- **What it does:** A row whose source page is purged is pruned by a job, never on trash, per KNW-242 rule 4.
- **Rules and edge cases:**
  1. A row whose source page is purged is pruned by a job, never on trash, per KNW-242 rule 4.
  2. A restore from trash needs no rebuild.
  3. A row whose target was purged stays unresolved with the deleted title, per rule 5.
  4. Pruning runs in batches of 1,000 and reports the count, per rule 6.
  5. A prune never runs while a build is in progress.
  6. A prune interrupted by a build resumes after it.
  7. The diagnostics page shows rows, pages indexed, average rows per page and last prune time, per rule 7.
  8. A page never pruned shows never as the last prune time.
- **Data:** none new.
- **API and events:** GET index diagnostics.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-242
- **Acceptance:**
  - [ ] Trash not pruned.
  - [ ] Batches of 1,000.
  - [ ] Diagnostics complete.
- **Test plan:** prune tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1076 [ ] Lag and reports

- **Parent / sub-features:** deepens KNW-243. Children .1 rules, .2 states, .3 errors.
- **What it does:** The index stores the last write version processed and lag is writes after it as a count and an age, per KNW-243 rule 1.
- **Rules and edge cases:**
  1. The index stores the last write version processed and lag is writes after it as a count and an age, per KNW-243 rule 1.
  2. A report from a lagging index shows results may be out of date with the lag, per rule 2.
  3. The line clears when the index catches up, without a reload.
  4. A lag over 30 seconds shows in the page information panel too, per rule 3.
  5. The 30 seconds is a labeled proposal.
  6. A stale report shows its rows with the marker, never hidden, per rule 7.
  7. A report with lag zero shows no line.
  8. The age uses the user locale.
- **Data:** none new.
- **API and events:** GET index status.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** KNW-243
- **Acceptance:**
  - [ ] Lag count and age.
  - [ ] Line clears.
  - [ ] Rows never hidden.
- **Test plan:** lag display tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1077 [ ] Version mismatch and rebuild serving

- **Parent / sub-features:** deepens KNW-243. Children .1 rules, .2 states, .3 errors.
- **What it does:** An index built by an older app version is marked incompatible and triggers an automatic rebuild on first use, per KNW-243 rule 4.
- **Rules and edge cases:**
  1. An index built by an older app version is marked incompatible and triggers an automatic rebuild on first use, per KNW-243 rule 4.
  2. The rebuild notice names the cause.
  3. A rebuild in progress shows rebuilding and serves the previous index, per rule 5.
  4. The index version is one row compared at startup, per rule 6.
  5. A downgrade is detected as a mismatch and reads are refused rather than wrong.
  6. The refusal states the versions and offers a rebuild.
  7. A rebuild that fails keeps the previous index when it is compatible.
  8. With an incompatible index and a failed rebuild panels show an error with retry.
- **Data:** none new.
- **API and events:** POST rebuild index.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** KNW-243
- **Acceptance:**
  - [ ] Old version rebuilds.
  - [ ] Previous served.
  - [ ] Downgrade detected.
- **Test plan:** version tests.
- **Sources:** `../research/obsidian-inventory-08-search.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/db/src/repos/search.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
