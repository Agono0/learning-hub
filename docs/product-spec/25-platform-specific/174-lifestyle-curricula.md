# Platform contracts: lifestyle surfaces, remote leagues CLI, curricula examples

Grounded in `apps/cli/src/commands/{lifestyle,leagues-remote}.ts`, `apps/mcp/src/tools/lifestyle.ts`, and `curricula/examples/` (read this session).

### PLAT-1276 Lifestyle CLI contract

- **What it does:** apps/cli/src/commands/lifestyle.ts pins the Habits, Journal, and Physio CLI commands over the shared core functions.
- **Repo placement:** `apps/cli/src/commands/lifestyle.ts` over core (checkinHabit, getJournalEntry, getPhysioInsights, listHabits, listJournalEntries, upsertJournalEntry, upsertPhysioLog) with numFlag/optNumFlag and dayKey.
- **Rules:**
  - Commands thin-wrap core lifestyle functions; no CLI-local business logic.
  - Numeric arguments parse through the shared flag validators (DISC-775).
- **Acceptance:**
  - [ ] Habit check-in and journal write round-trip from the terminal.
- **Baseline:** [x] Implemented: `apps/cli/src/commands/lifestyle.ts` shipped.
- **Dependencies:** DISC-751, DISC-775.
- **Notes:** Lifestyle data is daily by design; dayKey anchors every command to the same day boundary the web app uses.

### PLAT-1277 Lifestyle MCP tools contract

- **What it does:** apps/mcp/src/tools/lifestyle.ts pins five lifestyle tools: habit_list, habit_checkin, journal_write, journal_search, physio_log.
- **Repo placement:** `apps/mcp/src/tools/lifestyle.ts` over the same core functions as the CLI (PLAT-1276).
- **Rules:**
  - habit_checkin is idempotent per day with streak tracking and canonical XP.
  - journal_search queries across text fields; physio_log records sleep, exercise, caffeine, and arousal telemetry with evidence-based advice (the file's own description).
  - All inputs validate with zod.
- **Acceptance:**
  - [ ] A repeated same-day check-in does not double-count.
- **Baseline:** [x] Implemented: `apps/mcp/src/tools/lifestyle.ts` shipped.
- **Dependencies:** PLAT-1276, DISC-778.
- **Notes:** Idempotent check-in matters most through an agent: retries are normal, double XP is not.

### PLAT-1278 Remote leagues CLI contract

- **What it does:** apps/cli/src/commands/leagues-remote.ts pins the leagues-remote CLI command for the signed remote league authority: link, list, enqueue, queue, sync, state.
- **Repo placement:** `apps/cli/src/commands/leagues-remote.ts`.
- **Rules:**
  - INACTIVE GROUNDWORK (the file's own status): link, queue, and list are offline operations.
  - sync and state reach the network and refuse unless LH_REMOTE_LEAGUES=1, the same gate the app's route uses.
  - sync signs with the stored device key and sends the queue; the authority decides what counts (DISC-684).
- **Acceptance:**
  - [ ] Network subcommands refuse without the env gate.
- **Baseline:** [x] Implemented: `apps/cli/src/commands/leagues-remote.ts` shipped.
- **Dependencies:** DISC-755, PLAT-1246.
- **Notes:** The same dormant-by-default posture as the worker league room (PLAT-1246): groundwork ships, activation is the owner's decision.

### PLAT-1279 LHCF curriculum format contract

- **What it does:** curricula/examples/sql-essentials.yaml pins the LHCF curriculum format in YAML flavour: a complete course with tracks, skills, and prerequisites.
- **Repo placement:** `curricula/examples/sql-essentials.yaml` (lhcf: 1 envelope), importable from Curriculum > Import or the CLI curriculum import command.
- **Rules:**
  - The envelope carries lhcf version, slug, title, subtitle, emoji, track, level, language, estHours, tags, and outcomes.
  - Skills declare prerequisites (filtering requires select-basics).
  - generatedBy records provenance (hand-written example).
- **Acceptance:**
  - [ ] The example imports through the standard path.
- **Baseline:** [x] Implemented: `curricula/examples/sql-essentials.yaml` shipped.
- **Dependencies:** DISC-687, DISC-757.
- **Notes:** Outcomes are pinned learning objectives, not marketing copy: "Write SELECT queries that filter, sort and limit rows."

### PLAT-1280 Curriculum example variants contract

- **What it does:** curricula/examples/ also pins the JSON and Markdown flavours of curriculum content (javascript-functions.json, learning-how-to-learn.md).
- **Repo placement:** `curricula/examples/{javascript-functions.json,learning-how-to-learn.md}`.
- **Rules:**
  - The same curriculum model accepts JSON, YAML, and Markdown flavours.
  - Examples double as fixtures for the curriculum-agents e2e suite (DISC-757).
- **Acceptance:**
  - [ ] Both flavours import through their pinned paths.
- **Baseline:** [x] Implemented: `curricula/examples/` shipped.
- **Dependencies:** PLAT-1279.
- **Notes:** Three flavours, one model: the format is a serialization choice, not a semantic one.
