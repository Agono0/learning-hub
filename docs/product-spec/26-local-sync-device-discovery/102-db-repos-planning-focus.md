# Database repositories: retention, retrieval coverage, habits, journal, focus lock

**Status:** reachable - `packages/db/src/repos/focus-lock.ts` exists and the import graph reaches it; `packages/db/tests/journal-written-days.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{retention-planner,retrieval,habits,journal,focus-lock}.ts` (headers and interfaces read this session).

### DISC-389 Retention planner read repository

- **What it does:** repos/retention-planner.ts loads everything the retention planner needs (cards, active revlog, and the retention/weights currently in force) as pure reads, so the planner's timing and calibration never mutate study state.
- **Repo placement:** `packages/db/src/repos/retention-planner.ts`.
- **Rules:**
  - The repository writes nothing: it is a read-only projection over cards, revlog, decks, and userSettings.
  - At most `PLANNER_MAX_REVLOG` (50,000) revlog rows are ever read for timing and calibration; larger histories are sampled to the most recent rows, never fully scanned.
  - The card list is capped by core's `MAX_CARDS_READ`, and the result's `cardsTruncated` flag must be set whenever the ceiling cut the list short; the UI shows the truncation, it is never silent.
  - Deck-scoped settings win over global: when a `deckId` is given, a non-null deck `desiredRetention` overrides the global 0.9 default and deck weights override global FSRS weights; the result reports which source ('deck' or 'global') supplied the values.
  - Planner math types (`PlannerCard`, `PlannerInput`, `PlannerReview`) come from `@learning-hub/core`; the repo only loads and annotates.
  - An absent settings row degrades to the 0.9 retention default with source 'global', never an error.
- **Acceptance:**
  - [ ] Running the loader performs no writes (verified by transaction audit).
  - [ ] A deck with `desiredRetention` 0.85 reports 0.85 with source 'deck' while the global stays 0.9.
  - [ ] A card list over the read ceiling returns `cardsTruncated: true`.
  - [ ] Revlog reads never exceed 50,000 rows on a large database.
- **Baseline:** [x] Implemented: `packages/db/src/repos/retention-planner.ts` shipped.
- **Dependencies:** DISC-369 (the broader row-limit doctrine), DISC-379 (the revlog view it shares).
- **Notes:** `loadRetentionPlannerData` accepts `now` for deterministic tests; production callers omit it.

### DISC-390 Retrieval coverage: read but never tested

- **What it does:** repos/retrieval.ts powers the "Read but never tested" panel, the fluency-illusion guard (Roediger and Karpicke 2006): it lists reading sources and notes that have content but zero linked cards, honestly including material whose cards carry no per-source link.
- **Repo placement:** `packages/db/src/repos/retrieval.ts`.
- **Rules:**
  - A note counts as tested only through `cards.note_id` directly or a minted `note_bullets.card_id` (the RemNote pattern: any bullet can be a card); notes with neither are untested.
  - A source counts as tested only through `cards.source = 'sq3r:<sourceId>'` (SQ3R minting) or a triaged `highlights.card_id` on that source.
  - Cards from the generic miner carry `source = 'mined'` with no per-source link, so their source is honestly still reported as untested; the panel must not infer coverage the data does not record.
  - Ranking policy (most-recently-opened first, capped at 20 rows) lives in core's `rankUntestedMaterial`; this repo only gathers facts so web, MCP, and CLI share one definition.
  - Each panel row carries an `excerpt` (whitespace-trimmed content sample, the card miner's prefill) and an `href` deep link to the surface that opens and mines the material; content samples stay small to keep payloads light.
  - The module is read-only; mining a card from a row is a separate write path.
- **Acceptance:**
  - [ ] A note whose bullet was minted into a card leaves the panel; a note with only text stays.
  - [ ] A source with only `mined` cards remains listed as untested.
  - [ ] Web, MCP, and CLI render the same 20 rows for the same database.
  - [ ] Panel rows include both a non-empty excerpt and a working deep link.
- **Baseline:** [x] Implemented: `packages/db/src/repos/retrieval.ts` shipped.
- **Dependencies:** DISC-382 (notification surfaces that may surface the panel), DISC-387 (the note/bullet schema it reads).
- **Notes:** The honesty rule about `mined` cards is deliberate; tightening it requires a real link column, not a heuristic.

### DISC-391 Habits repository and idempotent check-ins

- **What it does:** repos/habits.ts implements the Atomic Habits 4-law loop (Clear 2018) with habit-stacking chains, Lally automaticity curves (Lally 2010), and daily check-ins that are safe to record more than once.
- **Repo placement:** `packages/db/src/repos/habits.ts`.
- **Rules:**
  - The 4-law fields are first-class columns: cue (with cueType), craving, response, reward; a habit is incomplete without at least a cue, and the anchor field links it into a stacking chain.
  - Chain order comes from core's `stackChainOrder`; the repo never re-sorts chains locally.
  - Automaticity state (the Lally curve) is computed by core's `solidifying`; stored rows hold raw check-ins, not derived curve values.
  - Check-ins are idempotent per day (keyed by core's `dayKey`): recording the same habit twice in one day produces one log row, so retries and double taps are free.
  - A check-in awards XP through `awardXp` and updates the streak through `updateStreakInTx` inside the same transaction; the three effects commit or roll back together.
  - Deletes register a `pendingTombstone` so a deleted habit stays deleted across sync merges.
- **Acceptance:**
  - [ ] Two check-in calls for the same habit and day yield exactly one `habit_logs` row.
  - [ ] A check-in commits exactly one XP event and one streak update, or neither on failure.
  - [ ] Chain order returned to clients matches core's `stackChainOrder` output.
  - [ ] A deleted habit does not reappear after a sync merge.
- **Baseline:** [x] Implemented: `packages/db/src/repos/habits.ts` shipped.
- **Dependencies:** DISC-380 (XP path), DISC-376 (streak helper), DISC-358 (tombstones).
- **Notes:** Citations in the header (Clear, Lally) document the behavior model; keep them when editing.

### DISC-392 Journal repository and reflection fields

- **What it does:** repos/journal.ts stores daily reflection entries (mood, small wins, gratitude, worry dump) with one row per date, backing the expressive-writing and metacognition features (Pennebaker 1997; Emmons and McCullough 2003).
- **Repo placement:** `packages/db/src/repos/journal.ts`.
- **Rules:**
  - Entries are keyed by date and upserted: writing the same date updates the existing row instead of duplicating it.
  - The reflection fields are `mood` (numeric, nullable), `smallWins`, `gratitude`, and `worryDump`; all are optional so a partial day's entry still saves.
  - Range listing is inclusive on both ends and ordered newest first.
  - XP for journaling goes through the canonical `awardXp` path with core's `XP_REWARDS`; no journal-specific point math.
  - Writes run inside `withTransaction` even for single rows, keeping the package's atomicity contract uniform.
  - AI insights attach to entries through the schema's own columns; the repository does not call any AI endpoint itself.
- **Acceptance:**
  - [ ] Two upserts for one date leave exactly one row with the second call's fields.
  - [ ] Listing a range returns its boundary dates and nothing outside them.
  - [ ] A first entry awards the core-defined journal XP amount exactly once.
- **Baseline:** [x] Implemented: `packages/db/src/repos/journal.ts` shipped.
- **Dependencies:** DISC-380, DISC-374.
- **Notes:** The mood field stays numeric and nullable by design; do not replace it with an enum that would orphan existing rows.

### DISC-393 Focus session repository contract

- **What it does:** repos/focus-lock.ts coordinates Max Focus session state in the database: active sessions, commitment-lock early exits with a mandatory cooldown and reflection, allowlists, and the companion extension bridge pairing.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts`.
- **Rules:**
  - Early exit from a commitment lock passes core's `exitGate`: a mandatory `COOLDOWN_SECONDS` (60) wait plus a recorded reflection reason; the gate cannot be skipped by any client.
  - Session length is bounded by core's `MAX_FOCUS_HARD_CAP_MINUTES`; the cap applies at start time, not as a runtime kill, so a session never silently truncates.
  - Allowlist entries normalize through core (`normalizeDomain`, `normalizeExeName`) before persisting, so the web layer and the Windows watchdog compare identical forms.
  - Bridge/session tokens come from a 32-byte secure random generator; tokens are never derived from timestamps or counters.
  - Session state, allowlists, and friction events live in `focus_sessions`, `focus_allowlists`, `focus_bridge`, and `frictionEvents`; `frictionEvents` is the append-only record of every gated exit and trigger.
  - Session completion awards XP through `awardXp` and updates the streak via `updateStreakInTx` in the same transaction.
  - `DbOrTx` typing lets every function join a caller's transaction; list reads apply `rowLimit`.
- **Acceptance:**
  - [ ] An early-exit attempt before 60 seconds is rejected with the remaining cooldown.
  - [ ] An exit without a reflection reason never closes the session.
  - [ ] The same allowlist entry stored via web and read by the watchdog compares equal after normalization.
  - [ ] Two generated tokens never share a prefix pattern (32-byte random, spot-checked).
- **Baseline:** [x] Implemented: `packages/db/src/repos/focus-lock.ts` shipped.
- **Dependencies:** DISC-374, DISC-380; PLAT-934 (the native watchdog consuming the allowlist), PLAT-935.
- **Notes:** The tier type `FocusSessionTier` and phase type `MaxSessionPhase` come from core; native and web tiers must stay aligned through that shared definition.
