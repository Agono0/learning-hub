# Device & Sync Spec Entries - CLI B

Device-sync lane entries for local-sync and device-discovery concerns. Batch 157, file 2 of 3: CLI commands (capture, today-stats, review, focus-pomodoro, telemetry-audio). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1236 CLI capture command contract

What it does: `capture` CLI command - quick-capture an idea into the inbox via the shared ideas repository (repos/ideas), calling `createIdea` from @learning-hub/db.

Repo placement: `apps/cli/src/commands/capture.ts` (26 lines).

Rules:

- Capture goes through the shared ideas repository only.

Acceptance:

- [x] Quick capture via `createIdea` from the shared repo

Baseline: Implemented. Capture command shipped.

Dependencies: ideas repo PLAT-1676.

Notes: Same one-set-of-queries parity as the MCP idea_create tool DISC-1230.

### DISC-1237 CLI today and stats commands contract

What it does: `today` and `stats` CLI commands - the daily snapshot and the learning panel. Both read the shared stats repos (repos/stats, repos/quests, repos/quotes, repos/focus-lock) - one definition for every host. Uses core `dayKey`, `levelFromXp` and `levelProgress`.

Repo placement: `apps/cli/src/commands/today-stats.ts` (68 lines).

Rules:

- All reads via the shared stats/quests/quotes/focus-lock repos.
- Level math via core helpers (`levelFromXp`, `levelProgress`); day bucketing via `dayKey`.

Acceptance:

- [x] today and stats panels over shared repos
- [x] Core level and day helpers used

Baseline: Implemented. Today/stats commands shipped.

Dependencies: stats PLAT-1696, quests DISC-1175, quotes DISC-1176, focus-lock DISC-1166 repos.

Notes: The four-repo read set matches the web dashboard's data sources exactly.

### DISC-1238 CLI review command contract

What it does: `review` CLI command - the terminal review session over THE shared due queue (repos/fsrs.dueQueue): same candidate fetch, undo-exclusion and hypercorrection-first ordering as the web review session builder. Grading goes through the canonical executeReview engine (the file's rule-7 citation, recorded descriptively). Terminal IO via node readline.

Repo placement: `apps/cli/src/commands/review.ts` (100 lines).

Rules:

- Due queue from repos/fsrs.dueQueue: same fetch, undo-exclusion and ordering as web.
- Grading through executeReview only.
- readline-based terminal session.

Acceptance:

- [x] Shared due queue with web-identical ordering
- [x] Grading via executeReview
- [x] Terminal session over readline

Baseline: Implemented. Review command shipped.

Dependencies: fsrs repo DISC-1167 (dueQueue); review-service PLAT-1496 (executeReview); MCP review PLAT-1744 (sibling surface).

Notes: Three grading surfaces (web, MCP, CLI) now spec'd, all converging on executeReview.

### DISC-1239 CLI focus command contract

What it does: `focus` CLI command - start a pomodoro focus session (or report cognitive load via `focus load`). Session lifecycle goes through the shared focus-lock repo: completing pays canonical focus XP plus streak activity, Ctrl+C logs a leak - identical to the web /api/focus routes. Calls `abandonFocusSession`, `createPomodoroSession`, `finishFocusSession` from @learning-hub/db.

Repo placement: `apps/cli/src/commands/focus-pomodoro.ts` (70 lines).

Rules:

- Session lifecycle via the shared focus-lock repo functions.
- Completion pays canonical focus XP plus streak activity.
- Ctrl+C abandonment logs a leak, identical to the web routes.

Acceptance:

- [x] Pomodoro lifecycle via shared repo
- [x] Canonical XP and leak logging matching web behavior

Baseline: Implemented. Focus command shipped.

Dependencies: focus-lock repo DISC-1166; focus MCP tools DISC-1228.

Notes: Leak-on-Ctrl+C is the parity detail that keeps focus honesty intact on the terminal.

### DISC-1240 CLI telemetry and audio commands contract

What it does: Audio schedule, Cognitive Load telemetry and Solo RPG Games CLI commands. Uses core `BOSS_ROSTER`, `buildTonightPlan` and `sleepProfileSchema`; db functions include `getActiveBossBattle`. Flags via the CLI flags helpers (`limitFlag`, `numFlag`, `optNumFlag`).

Repo placement: `apps/cli/src/commands/telemetry-audio.ts` (230 lines).

Rules:

- Audio schedule, CL telemetry and solo RPG commands share this file.
- Boss/t Tonight planning via core helpers; battle state via db functions.
- Numeric flags via the flags module.

Acceptance:

- [x] Three command families present
- [x] Core roster/plan helpers and db battle state used
- [x] Flags parsed via the flags module

Baseline: Implemented. Telemetry/audio commands shipped.

Dependencies: boss core PLAT-1614; social repo PLAT-1695 (boss battles); TMR/circadian family for the audio schedule.

Notes: Solo RPG commands read the same boss state the social repo maintains for the web.

---

_Batch 157, file 2 of 3. Entries DISC-1236 through DISC-1240. Sources: apps/cli/src/commands heads (capture.ts, today-stats.ts, review.ts, focus-pomodoro.ts, telemetry-audio.ts), 2026-11-29._
