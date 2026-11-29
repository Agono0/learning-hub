# Platform Spec Entries - MCP Tools D

Platform-specific entries for the platform-specific lane. Batch 156, file 1 of 3: MCP tool groups (implementation-intentions, interference, leagues, learning-path, lifestyle). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1735 MCP implementation intentions tools contract

What it does: Implementation Intentions and Habit Formation MCP tools - exposes the if-then planning engine to external AI agents (the file cites Gollwitzer 1999; Lally 2009; Oettingen and Gollwitzer 2010 MCII, recorded descriptively). Recorded tools: ii_list_templates (canonical plan templates plus obstacle library), ii_evaluate_plan (rubric scores for one if-then plan), ii_project (Lally-curve automaticity projection from adherence).

Repo placement: `apps/mcp/src/tools/implementation-intentions.ts` (86 lines).

Rules:

- Three tools: ii_list_templates, ii_evaluate_plan, ii_project.
- Engine exposure; citations recorded descriptively.

Acceptance:

- [x] Template listing, plan evaluation and automaticity projection tools present

Baseline: Implemented. Implementation intentions MCP tools shipped.

Dependencies: implementation-intentions core PLAT-1634.

Notes: Rubric scoring keeps plan evaluation transparent to the calling agent.

### PLAT-1736 MCP interference tools contract

What it does: Interference MCP tools. Same repository functions as the web handler and the CLI `interf` command. Basis recorded descriptively: similar items compete at recall (McGeoch 1942; Underwood 1957; fan effect, Anderson 1974). The audit reads card wording and review history; present it as suspects, not proof. Recorded tool: interf_audit (lookalike pairs with severity, evidence and advice).

Repo placement: `apps/mcp/src/tools/interference.ts` (94 lines).

Rules:

- Same repo functions as web handler and CLI `interf`.
- Audit output presents lookalike pairs as suspects, not proof.
- Citations recorded descriptively.

Acceptance:

- [x] interf_audit tool with severity, evidence and advice
- [x] Suspects-not-proof presentation rule recorded

Baseline: Implemented. Interference MCP tools shipped.

Dependencies: interference repo PLAT-1679.

Notes: The suspects framing matches the repo's never-write stance: the tool advises, the learner decides.

### PLAT-1737 MCP leagues tools contract

What it does: Competitive Leagues MCP tools - seasonal leagues, duels and tournaments through the shared leagues repository. Calls include `awardLeaguePoints` and `syncLeaguePoints` from @learning-hub/db.

Repo placement: `apps/mcp/src/tools/leagues.ts` (510 lines).

Rules:

- All league operations via the shared leagues repository.
- Point flows through repo functions (`awardLeaguePoints`, `syncLeaguePoints`).

Acceptance:

- [x] Seasonal leagues, duels and tournaments via shared repo
- [x] Point award/sync through repo functions

Baseline: Implemented. Leagues MCP tools shipped.

Dependencies: leagues repo PLAT-1684.

Notes: Points stay in the repo path so Elo exchange and tournament seeding remain consistent across hosts.

### PLAT-1738 MCP learning path tools contract

What it does: Learning Path MCP tools - incremental reading, study planner and graph knowledge tracing. Recorded tools: reading_list (query queued/reading/done sources ordered by SuperMemo priority), reading_add (ingest extracted full-text source materials for incremental reading), study_plan_get (inspect weekly distributed study blocks or export a human summary), study_plan_set (regenerate the weekly template honoring spacing and exam deadlines), gkt_session (Bayesian concept-DAG knowledge tracing and root-cause misconception diagnosis).

Repo placement: `apps/mcp/src/tools/learning-path.ts` (230 lines).

Rules:

- Five tools: reading_list, reading_add, study_plan_get, study_plan_set, gkt_session.
- Plan regeneration honors spacing and exam deadlines (the core planner rules).

Acceptance:

- [x] Five learning-path tools present
- [x] study_plan_set regenerates via the core planner

Baseline: Implemented. Learning path MCP tools shipped.

Dependencies: reading repo DISC-1178, study-plan repo PLAT-1697, gkt repo DISC-1168.

Notes: reading_add ingests extracted text only; extraction happens upstream.

### PLAT-1739 MCP lifestyle tools contract

What it does: Lifestyle MCP tools - habits, reflection journal and physiology telemetry. Recorded tools: habit_list (habit loops, current streaks, automaticity stages), habit_checkin (idempotent daily habit check-ins with streak tracking and canonical XP), journal_write (daily reflection, mood tracking, small wins, gratitude, worry dump), journal_search (search journal entries by keyword across text fields), physio_log (sleep, exercise, caffeine and Yerkes-Dodson arousal telemetry plus evidence-based learning advice).

Repo placement: `apps/mcp/src/tools/lifestyle.ts` (204 lines).

Rules:

- Five tools: habit_list, habit_checkin, journal_write, journal_search, physio_log.
- habit_checkin is idempotent with canonical XP (repo-enforced).

Acceptance:

- [x] Five lifestyle tools present
- [x] Idempotent check-ins with canonical XP via the repo

Baseline: Implemented. Lifestyle MCP tools shipped.

Dependencies: habits repo PLAT-1675, journal repo PLAT-1680, physio repo DISC-1172.

Notes: Idempotency and canonical XP come from the repos; the tools inherit both by delegation.

---

_Batch 156, file 1 of 3. Entries PLAT-1735 through PLAT-1739. Sources: apps/mcp/src/tools heads (implementation-intentions.ts, interference.ts, leagues.ts, learning-path.ts, lifestyle.ts), 2026-11-29._
