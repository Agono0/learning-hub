# E2E test contracts: tier 1 CLI and MCP surfaces

Grounded in `tests/e2e/tier1-features/{cli-commands,cli-remote-leagues,cli-share-channels,curriculum-agents,mcp-remote-leagues}.test.ts` (read this session).

### DISC-754 E2E CLI commands contract

- **What it does:** tests/e2e/tier1-features/cli-commands.test.ts (324 lines) drives the terminal CLI subsystem: running the real binary against a real database.
- **Repo placement:** `tests/e2e/tier1-features/cli-commands.test.ts` via `helpers/cli-runner` (runCli) and `helpers/setup` (getActiveDbPath).
- **Rules:**
  - Running with no arguments exits 0 and prints the command summary including learning-hub and capture.
  - Subcommands execute against the active database path.
- **Acceptance:**
  - [ ] The no-argument summary and pinned subcommands behave as expected.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/cli-commands.test.ts` shipped.
- **Dependencies:** DISC-712.
- **Notes:** The CLI is a first-class host; this suite is what keeps it from rotting while the web app moves.

### DISC-755 E2E CLI remote leagues contract

- **What it does:** tests/e2e/tier1-features/cli-remote-leagues.test.ts (108 lines) pins the CLI remote-leagues commands against a stubbed remote server.
- **Repo placement:** `tests/e2e/tier1-features/cli-remote-leagues.test.ts` over `apps/cli/src/commands/leagues-remote` (leaguesRemoteCommands) with captured out and err arrays.
- **Rules:**
  - Commands run against a pinned fake server (league.example.dev) and league id.
  - Output and errors are captured per command for assertion.
- **Acceptance:**
  - [ ] Remote league commands produce their pinned output against the stub.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/cli-remote-leagues.test.ts` shipped.
- **Dependencies:** DISC-680, DISC-754.
- **Notes:** The CLI remote surface mirrors the web client (DISC-680): same envelopes, different shell.

### DISC-756 E2E CLI share channels contract

- **What it does:** tests/e2e/tier1-features/cli-share-channels.test.ts (165 lines) pins CLI parity for the share-channels stateful subcommands: host a manifest, list hosted, publish a version, propose and decide, collections.
- **Repo placement:** `tests/e2e/tier1-features/cli-share-channels.test.ts` via runCli, with manifests built by core's createChannel.
- **Rules:**
  - The stateful subcommands work from the terminal: host, list, publish, propose, decide, and collections.
  - Manifests come from the same core builder the other hosts use.
- **Acceptance:**
  - [ ] The pinned subcommand sequence completes from the CLI.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/cli-share-channels.test.ts` shipped.
- **Dependencies:** DISC-738, DISC-754.
- **Notes:** Parity is the point: channel administration does not require opening the web app.

### DISC-757 E2E curriculum through agent surfaces contract

- **What it does:** tests/e2e/tier1-features/curriculum-agents.test.ts (105 lines) pins curriculum v2 through both agent surfaces: the MCP server an AI assistant talks to, and the CLI, over the same repositories as the web app.
- **Repo placement:** `tests/e2e/tier1-features/curriculum-agents.test.ts` via McpTestClient and runCli, loading examples from `curricula/examples`.
- **Rules:**
  - The same curriculum content loads and reads through MCP tools and CLI commands.
  - Both surfaces use the same repositories as the web app (no parallel implementations).
- **Acceptance:**
  - [ ] An example curriculum round-trips through both surfaces.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/curriculum-agents.test.ts` shipped.
- **Dependencies:** DISC-687, DISC-745.
- **Notes:** This is the cross-host parity promise for curriculum: one brain, three doors.

### DISC-758 E2E MCP remote leagues contract

- **What it does:** tests/e2e/tier1-features/mcp-remote-leagues.test.ts (97 lines) pins remote league operations through the MCP server against a stubbed remote.
- **Repo placement:** `tests/e2e/tier1-features/mcp-remote-leagues.test.ts` via McpTestClient against league.example.dev with a pinned digest fixture.
- **Rules:**
  - Remote league tools queue mutations against the stub server and report ok or error.
  - The queued-mutation shape is pinned (ok flag, optional error).
- **Acceptance:**
  - [ ] Queue operations return their pinned result shapes.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/mcp-remote-leagues.test.ts` shipped.
- **Dependencies:** DISC-755, DISC-680.
- **Notes:** CLI and MCP both cover remote leagues (DISC-755) because an AI assistant and a terminal user need the same guarantees.
