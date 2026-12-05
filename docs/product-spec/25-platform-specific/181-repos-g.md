# Platform persistence: db repositories G (reminders, retention planner, retrieval, retrieval-forgetting, search)

**Status:** reachable - `packages/db/src/repos/reminders.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{reminders,retention-planner,retrieval,retrieval-forgetting,search}.ts` (read this session).

### PLAT-1316 Reminders repository contract

- **What it does:** repos/reminders.ts (360 lines) persists reminder preferences, aggregates the learner's facts for scheduling, and maintains the append-only audit trail of dispatched notifications and user clicks.
- **Repo placement:** `packages/db/src/repos/reminders.ts` over userSettings, reminderLog, reminderClicks, pushSubscriptions, and fact tables (cards, revlog, streaks, xpEvents, examDates, ideas, frictionEvents) with core planReminders and reminderSettingsSchema.
- **Rules:**
  - userSettings is a singleton row with id default, created on first access by getOrCreateUserSettings; every settings reader funnels through it.
  - Settings parse and revalidate through core reminderSettingsSchema on every read and write (enabled, quiet hours, daily cap, allowed kinds).
  - Scheduling decisions are core planReminders over gathered UserFacts, which include the live streak from core liveStreak and any open focus session from getOpenFocusSession so a reminder never fires mid-lock.
  - reminderLog and reminderClicks are append-only: dispatched notifications and clicks are history, never rewritten.
  - Reads bound through rowLimit.
- **Acceptance:**
  - [ ] An open focus session suppresses interrupting reminder kinds.
  - [ ] A settings patch revalidates; invalid shapes never reach the column.
- **Baseline:** [x] Implemented: `packages/db/src/repos/reminders.ts` shipped.
- **Dependencies:** PLAT-1303, DISC-814, PLAT-1031.
- **Cross-references:** DISC-1179 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-525 pins the test file.
- **Notes:** Quiet hours, daily cap, and focus-session awareness are the three calm guarantees, and all three are enforced in one place.

### PLAT-1317 Retention planner read repository contract

- **What it does:** repos/retention-planner.ts (97 lines) gathers the pure planner's inputs: cards, active revlog, and the retention and FSRS weights currently in force. It writes nothing.
- **Repo placement:** `packages/db/src/repos/retention-planner.ts` over cards, decks, revlog, and userSettings with core MAX_CARDS_READ, PlannerCard, and PlannerInput.
- **Rules:**
  - Desired retention and weights resolve deck-first: a deck with its own desiredRetention overrides global and is labeled source deck; deck weights override global weights.
  - Card reads cap at MAX_CARDS_READ plus one row so cardsTruncated reports honestly when the ceiling cut the list.
  - Revlog reads cap at PLANNER_MAX_REVLOG 50,000 rows.
  - Global-scope runs also collect the set of decks carrying their own retention or weights so the planner can flag mixed configurations.
- **Acceptance:**
  - [ ] A deck with custom retention reports source deck and its own value.
  - [ ] A card list past the ceiling reports cardsTruncated true.
- **Baseline:** [x] Implemented: `packages/db/src/repos/retention-planner.ts` shipped.
- **Dependencies:** DISC-721, DISC-722, PLAT-1304.
- **Notes:** Deck-over-global resolution here must match what the scheduler honors, or the planner would plan for a retention the deck does not run.

### PLAT-1318 Untested-material retrieval coverage contract

- **What it does:** repos/retrieval.ts (97 lines) is the read-only query behind the "read but never tested" panel: reading sources and notes that have content but zero linked cards.
- **Repo placement:** `packages/db/src/repos/retrieval.ts`, a single UNION query over sources and notes, with ranking in core rankUntestedMaterial.
- **Rules:**
  - Link-back semantics are exact: a note is tested when a card has its note_id or a minted note_bullets.card_id; a source is tested when a card carries source sq3r:SOURCE_ID or one of its highlights has a card_id.
  - Cards mined through the generic miner carry source mined with no per-source link, so those surfaces honestly still report untested.
  - Ranking (most-recently-opened first, cap 20) lives in core so web, MCP, and CLI share one definition; sources order by last_read_at falling back to added_at, notes by updated_at falling back to created_at.
  - Each row carries a 2000-character excerpt for the card miner prefill and a deep link (/reading for sources, /notes for notes).
  - Read-only; an empty result means everything is tested and the panel says so.
- **Acceptance:**
  - [ ] A source whose only cards came through the generic miner still appears untested.
  - [ ] Whitespace-only content never lists.
- **Baseline:** [x] Implemented: `packages/db/src/repos/retrieval.ts` shipped.
- **Dependencies:** DISC-823, DISC-813, PLAT-1156.
- **Notes:** The header cites Roediger and Karpicke 2006 as the repo's fluency-illusion framework note, recorded descriptively.

### PLAT-1319 Retrieval-induced forgetting guard repository contract

- **What it does:** repos/retrieval-forgetting.ts (227 lines) reads cards and recent reviews, runs the pure audit in core, and stores audit summaries and learner dismissals.
- **Repo placement:** `packages/db/src/repos/retrieval-forgetting.ts` over cards, revlog, revlogUndos, rifAudits, and rifDismissals with core runAudit, summarizeAudit, rescueQueue, expandSession, and interleaveByCluster.
- **Rules:**
  - Cards, schedules, and reviews are never written: only rifAudits summaries and rifDismissals persist.
  - Candidate cards are non-suspended with a usable cue-target pair, ordered by id and cut at RIF_DEFAULTS.maxCards + 1 so truncation is visible.
  - Review evidence excludes undone reviews through revlog_undos.
  - The rescue queue, session expansion, and cluster interleaving are all core functions; the repo gathers and persists.
- **Acceptance:**
  - [ ] Running the audit writes only rifAudits and leaves cards and revlog untouched.
  - [ ] A dismissed pair stays out of later reports.
- **Baseline:** [x] Implemented: `packages/db/src/repos/retrieval-forgetting.ts` shipped.
- **Dependencies:** PLAT-1312, DISC-800, PLAT-1031.
- **Notes:** Same shape as the interference audit (PLAT-1312): pure analysis in core, typed persistence here, learning data untouched.

### PLAT-1320 Global search repository contract

- **What it does:** repos/search.ts (301 lines) is the FTS5 global search across the whole knowledge base, with a graceful LIKE fallback when FTS5 is unavailable.
- **Repo placement:** `packages/db/src/repos/search.ts`, read-only over the FTS5 shadow tables maintained by migrations.
- **Rules:**
  - Search kinds are exactly the 17 SEARCH_KINDS: note, card, lesson, highlight, idea, journal, quote, source, project, mindmap, canvas, palace, goal, habit, capture, sq3r, chat.
  - The result reports which engine answered (mode fts5 or like) and the UI surfaces it; a silent degradation is not allowed.
  - Every hit carries a deep-link href with query params, safe for the static export.
  - The repo never writes: shadow tables are maintained by migrations, not by search.
- **Acceptance:**
  - [ ] A wasm build without FTS5 answers through the like mode and says so.
  - [ ] Every hit kind is one of the 17 declared kinds.
- **Baseline:** [x] Implemented: `packages/db/src/repos/search.ts` shipped.
- **Dependencies:** PLAT-983, PLAT-1030.
- **Cross-references:** Duplicate of DISC-1183 (canonical) for the same subject.
- **Notes:** The header names migrations 003 and 018 as the FTS coverage history, recorded descriptively; those shipped migrations are not renumbered.
