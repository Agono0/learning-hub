# Device & Sync Spec Entries - CLI C

Device-sync lane entries for local-sync and device-discovery concerns. Batch 157, file 3 of 3: CLI commands (workload, exposure, leagues, leagues-remote, system). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1241 CLI workload command contract

What it does: `workload` CLI command - forecast, fuzz-smoothed balancing and overdue backlog recovery over the shared workload repo (repos/workload) and core's pure forecast/balance/catch-up engines. The due-date writes are the same transactional path the MCP workload_balance tool uses. Calls `applyWorkloadShifts` and `workloadCards` from @learning-hub/db and `balanceWorkload`, `catchUpBacklog`, `forecastWorkload` from core/workload.

Repo placement: `apps/cli/src/commands/workload.ts` (61 lines).

Rules:

- Pure math from core/workload; persistence via the shared workload repo.
- Due-date writes on the same transactional path as the MCP tool.

Acceptance:

- [x] Forecast/balance/catch-up via core engines plus shared repo
- [x] Transactional due-date shifts matching the MCP path

Baseline: Implemented. Workload command shipped.

Dependencies: workload repo PLAT-1704 (the "one definition" home); workload core PLAT-1666.

Notes: The header explicitly names the MCP parity path, closing the loop on the workload consolidation record.

### DISC-1242 CLI exposure command contract

What it does: `exposure` CLI command - the ambient vocabulary ledger (the file cites Krashen i+1, recorded descriptively) over the shared exposure repo, calling `getWordExposureSummaries` from @learning-hub/db and rendering with the `panel` UI helper.

Repo placement: `apps/cli/src/commands/exposure.ts` (29 lines).

Rules:

- Exposure summaries via the shared exposure repo only.

Acceptance:

- [x] Exposure ledger read via `getWordExposureSummaries`

Baseline: Implemented. Exposure command shipped.

Dependencies: exposure repo DISC-1164; MCP exposure_ledger DISC-1219 (sibling).

Notes: Read-only command: promotion rules stay in core, rollups stay read-time.

### DISC-1243 CLI leagues command contract

What it does: `leagues` CLI command - competitive study leagues (lh-leagues/v1): seasonal divisions with promotion/relegation, head-to-head duels and seeded tournaments, over the shared leagues repository. Recorded usage begins: `leagues list`, `leagues create <slug> "<title>" [--season-start DATE] [--round-days N] [--season-rounds N]`, and continues across the management surface.

Repo placement: `apps/cli/src/commands/leagues.ts` (787 lines).

Rules:

- All league operations over the shared leagues repository.
- Version tag lh-leagues/v1.
- Full management surface (list, create with season options, and the rest of the recorded grammar).

Acceptance:

- [x] League management CLI over the shared repo
- [x] Recorded command grammar with season options

Baseline: Implemented. Leagues command shipped.

Dependencies: leagues repo PLAT-1684; leagues MCP tools PLAT-1737.

Notes: At 787 lines this is the largest CLI command file; it mirrors the leagues repo's own size.

### DISC-1244 CLI leagues remote command contract

What it does: `leagues-remote` CLI command for the signed remote league authority. INACTIVE GROUNDWORK (recorded descriptively). Linking, queueing and showing the queue are offline. `sync` and `state` reach the network, so they refuse to run unless the owner set LH_REMOTE_LEAGUES=1 - the same gate the app's route uses. `sync` signs with the stored device key and sends the queue; the authority decides what counts.

Repo placement: `apps/cli/src/commands/leagues-remote.ts` (227 lines).

Rules:

- Offline operations: link, queue, show queue.
- Network operations (sync, state) refuse without LH_REMOTE_LEAGUES=1 (same gate as the app route).
- `sync` signs with the stored device key; the authority adjudicates.

Acceptance:

- [x] Offline link/queue operations
- [x] Network operations gated on LH_REMOTE_LEAGUES=1
- [x] Device-key signing on sync

Baseline: Implemented (inactive groundwork). Leagues-remote command shipped behind the env gate.

Dependencies: league-remote PLAT-1683 and league-remote-sync PLAT-1682 repos.

Notes: The env gate is identical to the route's, so CLI and web enable remote leagues together.

### DISC-1245 CLI system commands contract

What it does: System CLI commands - quote, search, fsrs, starter, sync. Each reads the shared repos/services (repos/quotes, repos/search, repos/fsrs, starter catalog, cloud sync) - no host-local SQL. Uses `executeCloudSync` among the db imports.

Repo placement: `apps/cli/src/commands/system.ts` (158 lines).

Rules:

- Five command families: quote, search, fsrs, starter, sync.
- No host-local SQL; shared repos and services only.
- Cloud sync via `executeCloudSync`.

Acceptance:

- [x] Five system command families over shared repos
- [x] Cloud sync through the shared `executeCloudSync`

Baseline: Implemented. System commands shipped.

Dependencies: quotes DISC-1176, search DISC-1183, fsrs DISC-1167 repos; cloud-sync PLAT-1599; MCP system tools PLAT-1747 (sibling surface).

Notes: The sync command is the CLI face of the local-sync lane: same cloud-sync engine the web app drives.

---

_Batch 157, file 3 of 3. Entries DISC-1241 through DISC-1245. Sources: apps/cli/src/commands heads (workload.ts, exposure.ts, leagues.ts, leagues-remote.ts, system.ts), 2026-11-29._
