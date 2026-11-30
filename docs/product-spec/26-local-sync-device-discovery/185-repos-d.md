# Core contracts: db repositories D (remote league sync, leagues, learning, memory, notes)

Grounded in `packages/db/src/repos/{league-remote-sync,leagues,learning,memory,notes}.ts` (read this session).

### DISC-809 Remote league sync repository contract

- **What it does:** repos/league-remote-sync.ts (201 lines) is the one place that pushes a linked remote league's queue and reads its state, shared by the web route and the CLI so both sign, flush, and record outcomes the same way.
- **Repo placement:** `packages/db/src/repos/league-remote-sync.ts` over league-remote links and queues, using core createSeqTracker, flushQueue, leagueSignerFromStoredKey, pruneQueue, and summarizeQueue.
- **Rules:**
  - The caller supplies fetch: the web server routes through its guarded fetch and tests wire straight into a room; the repo never creates its own transport.
  - Replies cap at 64 KiB (MAX_REMOTE_REPLY_BYTES) and requests time out at 8000 ms (REMOTE_REQUEST_TIMEOUT_MS).
  - Redirect mode is always manual: a signed mutation goes to the origin the link names, never wherever a reply points; a redirect yields the fixed notice telling the user the server URL moved, and nothing was followed or re-sent.
  - Failure with no device key is the typed outcome code no_device_key, not an exception.
  - Sequence numbers advance through bumpSeqAtLeast so a retried flush never reuses one.
- **Acceptance:**
  - [ ] An authority redirect produces the redirect notice and zero forwarded mutations.
  - [ ] A missing device key returns ok false with code no_device_key.
- **Baseline:** [x] Implemented: `packages/db/src/repos/league-remote-sync.ts` shipped.
- **Dependencies:** DISC-684, PLAT-1315, PLAT-1278.
- **Notes:** The header marks this inactive groundwork enabled only by the owner, recorded descriptively.

### DISC-810 Competitive leagues repository contract

- **What it does:** repos/leagues.ts (2132 lines, the largest repo module) persists seasonal leagues with divisions, promotion and relegation rounds, head-to-head duels with Elo exchange, and seeded single-elimination tournaments.
- **Repo placement:** `packages/db/src/repos/leagues.ts` over the league* tables plus revlog and focusSessions, with every rule (awardPoints, closeRound, decideDuel, duelEloUpdate, divisionStandings, recordMatchResult, and the transfer and achievement helpers) pure in `@learning-hub/core/leagues` under the LEAGUES_SCHEMA.
- **Rules:**
  - This module persists and reconstructs core league state; it invents no rule. Every function takes an optional trailing database handle so tests and transactions share a connection.
  - Multi-row mutations (round close, duel settle, season close) run inside withTransaction (DISC-449).
  - Duel prompts are built from real cards through buildDuelPromptsFromCards; scoring is scoreDuelSide from core.
  - Notifications route through getNotificationPrefs and logNotification (DISC-814); XP routes through awardXp (PLAT-1282).
  - Reads bound through rowLimit (PLAT-1031).
- **Acceptance:**
  - [ ] Duel settlement, round close, and season close each commit or roll back as one transaction.
  - [ ] Standings computed here equal core divisionStandings over the same events.
- **Baseline:** [x] Implemented: `packages/db/src/repos/leagues.ts` shipped.
- **Dependencies:** DISC-672, DISC-449, PLAT-1282.
- **Notes:** The lh-leagues/v1 tag in the header is the repo's own schema version marker, recorded descriptively.

### DISC-811 Course learning repository contract

- **What it does:** repos/learning.ts (602 lines) covers everything a learner does inside a course: the catalog, the course overview, the lesson player, practice bookkeeping, project checklists, the final exam, and the certificate.
- **Repo placement:** `packages/db/src/repos/learning.ts` over courses, tracks, units, lessons, lessonProgress, courseProjectStages, courseExamAttempts, certificates, mastery, and skillEdges.
- **Rules:**
  - All decisions (locking, next lesson, eligibility, progress, certificate code) are pure functions from `@learning-hub/core/curriculum` (isLessonLocked, nextLessonId, certificateEligibility, courseProgress, certificateCode); this module only gathers facts and persists.
  - courseLessons returns all lessons of a course in study order with status and skill ids, unit-ordered.
  - Facts flow one way: DB rows become LessonFacts for core; core's decisions become persisted progress rows.
- **Acceptance:**
  - [ ] Locking, next-lesson, and eligibility answers equal the core functions over the same facts.
  - [ ] A certificate issues only when certificateEligibility passes on gathered facts.
- **Baseline:** [x] Implemented: `packages/db/src/repos/learning.ts` shipped.
- **Dependencies:** DISC-803, PLAT-1279.
- **Notes:** The gather-decide-persist split is why hosts can disagree on nothing: they share both the facts and the decider.

### DISC-812 Memory techniques repository contract

- **What it does:** repos/memory.ts (289 lines) persists mnemonic tables (Major system, PAO, Dominic) and memory palaces with loci ordering, room layouts, and card attachments.
- **Repo placement:** `packages/db/src/repos/memory.ts` over mnemonicTables, palaces, and palaceItems with core palaceWalkOrder.
- **Rules:**
  - Mnemonic entries carry kind (major, pao, dominic), code, and optional person, action, object, word, and image fields; listing filters by kind and orders by code.
  - A palace hydrates as PalaceWithItems with items in core's palaceWalkOrder, not storage order.
  - Palace loci accept optional cardId attachments and vividImage text.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] Palace items return in walk order regardless of insert order.
  - [ ] A deleted palace or locus tombstones for sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/memory.ts` shipped.
- **Dependencies:** DISC-461, DISC-730.
- **Notes:** Pairs with DISC-730 spatial palace studio on the web side and palace3d scenes (DISC-816 family).

### DISC-813 Notes repository contract

- **What it does:** repos/notes.ts (292 lines) persists the note catalog, backlinks, wikilinks, and bullet outliner bookkeeping.
- **Repo placement:** `packages/db/src/repos/notes.ts` over notes, noteBullets, and noteLinks with core wikilinkParse, extractBacklinks, parseBullets, and bulletSyncPlan.
- **Rules:**
  - Note supertags are exactly BIBLIDEF, DEFINITION, THEOREM, PERSON, BOOK, or CORNELL; status is inbox, project, area, resource, or archive.
  - listNotes filters by text across title and content, defaults to a 100-row limit, and supports projectId filtering through a json_extract on fields.projectId with no schema change (the header marks this the repo's S3-93 convention, recorded descriptively).
  - Backlinks come from core extractBacklinks over content; noteLinks rows and extracted backlinks are both surfaced in NoteDetail.
  - Deletions tombstone through recordDeletionTombstone with the computed natural key (DISC-460, DISC-461).
- **Acceptance:**
  - [ ] A projectId filter returns only notes whose fields JSON carries that project.
  - [ ] A deleted note tombstones under its natural key.
- **Baseline:** [x] Implemented: `packages/db/src/repos/notes.ts` shipped.
- **Dependencies:** DISC-460, DISC-461, PLAT-1031.
- **Cross-references:** PLAT-1687 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header cites Luhmann 1981 as the repo's framework note, recorded descriptively.
