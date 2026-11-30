# Core contracts: schema migrations B (006 SQ3R through 010 social)

Grounded in `packages/db/src/migrations/00{6,7,8,9}-*.ts` and `010-social.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-853 Migration 006 SQ3R reading contract

- **What it does:** 006-sq3r-reading.ts (24 lines) creates sq3r_sessions: the Survey, Question, Read, Recite, Review state linked one-to-one with sources.
- **Repo placement:** `packages/db/src/migrations/006-sq3r-reading.ts`.
- **Rules:**
  - The table references sources(id) with ON DELETE CASCADE: deleting a source removes its session.
  - survey_headings, questions, and completed_steps default to empty JSON arrays; recite_notes defaults to empty text.
  - A unique index on source_id enforces the one-session-per-source rule the reading repo relies on (DISC-823).
- **Acceptance:**
  - [ ] A second session row for the same source is rejected.
  - [ ] Deleting a source cascades to its SQ3R session.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/006-sq3r-reading.ts` shipped.
- **Dependencies:** DISC-823, DISC-848.
- **Notes:** One-to-one by unique index, not by application discipline: the database enforces what the repo assumes.

### DISC-854 Migration 007 Max Focus contract

- **What it does:** 007-max-focus.ts (56 lines) expands focus_sessions with the commitment-lock columns and creates focus_allowlists and focus_bridge.
- **Repo placement:** `packages/db/src/migrations/007-max-focus.ts`.
- **Rules:**
  - Adds focus_sessions mode (default standard), locked_until, allowlist_id, allow_snapshot, exit_requested_at, and ended_early (default 0).
  - Creates focus_allowlists (name, domains, apps, is_default) as the domain and executable preset library.
  - Creates focus_bridge for the device-local extension pairing credentials the PLAT-1303 session lock uses.
- **Acceptance:**
  - [ ] An existing focus_sessions table gains all six columns with their defaults.
  - [ ] Allowlist and bridge tables exist after the run.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/007-max-focus.ts` shipped.
- **Dependencies:** PLAT-1303, DISC-848.
- **Notes:** Mode defaults to standard so existing sessions retroactively read as non-locked, which is the only honest reading.

### DISC-855 Migration 008 reminders contract

- **What it does:** 008-reminders.ts (43 lines) adds reminder preferences and the two append-only reminder tables.
- **Repo placement:** `packages/db/src/migrations/008-reminders.ts`.
- **Rules:**
  - Adds user_settings reminders_enabled (default 1), reminders_quiet_start (default 22:00), reminders_quiet_end (default 08:00), reminders_daily_cap (default 3), and reminders_kinds defaulting to the four kinds daily_review, streak_saver, break_reminder, and curriculum_nudge.
  - Creates reminder_log as the append-only audit trail of dispatched notifications and reminder_clicks as the append-only interaction tracking (PLAT-1316).
- **Acceptance:**
  - [ ] A fresh settings row reads quiet hours 22:00 to 08:00 and cap 3.
  - [ ] Both ledger tables exist with their documented columns.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/008-reminders.ts` shipped.
- **Dependencies:** PLAT-1316, DISC-814, DISC-848.
- **Notes:** The defaults encode the calm policy: on, capped at three, quiet overnight.

### DISC-856 Migration 009 visual learning contract

- **What it does:** 009-visual-learning.ts (30 lines) creates mindmaps and the append-only card_attempt_images trail.
- **Repo placement:** `packages/db/src/migrations/009-visual-learning.ts`.
- **Rules:**
  - mindmaps stores title, nodes_json, and edges_json (default empty array) with created and updated timestamps (DISC-829).
  - card_attempt_images references cards(id) plus an optional review_id, recording handwritten and sketch attempts as an append-only audit trail.
- **Acceptance:**
  - [ ] Both tables exist with the documented columns after the run.
  - [ ] An attempt image row links to its card.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/009-visual-learning.ts` shipped.
- **Dependencies:** DISC-829, PLAT-1347, DISC-848.
- **Notes:** Attempt images are audit, not state: the trail grows, nothing rewrites it.

### DISC-857 Migration 010 social contract

- **What it does:** 010-social.ts (35 lines) creates boss_battles and friends for the serverless social surface.
- **Repo placement:** `packages/db/src/migrations/010-social.ts`.
- **Rules:**
  - boss_battles stores boss_key, boss_name, max_hp, current_hp, player_hp (default 100), status (default active), started_at, ended_at, and revlog_start_id: the baseline snapshot that pins which reviews count (PLAT-1328).
  - friends holds the decentralized Gist friend connections for leaderboards.
- **Acceptance:**
  - [ ] A new battle row defaults to active with player HP 100.
  - [ ] revlog_start_id is required, so no battle exists without its baseline.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/010-social.ts` shipped.
- **Dependencies:** PLAT-1328, DISC-848.
- **Notes:** The required revlog_start_id is the schema-level guarantee behind the no-retroactive-damage rule.
