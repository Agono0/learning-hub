# E2E test contracts: tier 1 sync and tasks surfaces, tier 2 backup and validation

Grounded in `tests/e2e/tier1-features/{share-channels-sync,tasks-organize-cli-mcp,tasks-reports-cli-mcp}.test.ts` and `tests/e2e/tier2-boundaries/{backup-roundtrip,boundary-validation}.test.ts` (read this session).

### DISC-769 E2E share-channels sync contract

- **What it does:** tests/e2e/tier1-features/share-channels-sync.test.ts (250 lines) pins share-channel synchronization: publish updates and sync them through the headless server.
- **Repo placement:** `tests/e2e/tier1-features/share-channels-sync.test.ts` over `apps/server/src/routes` dispatch with core createChannel, publishUpdate, and ChannelManifest.
- **Rules:**
  - A published update becomes visible to the syncing side through the server routes.
  - Manifests and versions follow the core channel model (DISC-738).
- **Acceptance:**
  - [ ] A published version syncs end to end.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/share-channels-sync.test.ts` shipped.
- **Dependencies:** DISC-768, LSYN-004.
- **Notes:** Publish-then-sync is the actual user story; the suite pins the loop, not the halves.

### DISC-770 E2E tasks organize via CLI and MCP contract

- **What it does:** tests/e2e/tier1-features/tasks-organize-cli-mcp.test.ts (175 lines) pins task organization through both agent surfaces: CLI and MCP.
- **Repo placement:** `tests/e2e/tier1-features/tasks-organize-cli-mcp.test.ts` via runCli and McpTestClient against the active database.
- **Rules:**
  - Organization operations (the tasks-organize command and tool family) work identically from CLI and MCP.
  - Results carry the ok/error envelope shape.
- **Acceptance:**
  - [ ] The pinned organize operations succeed on both surfaces.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/tasks-organize-cli-mcp.test.ts` shipped.
- **Dependencies:** PLAT-1236, DISC-754.
- **Notes:** One suite for both surfaces keeps parity claims honest: they run against the same database in the same test.

### DISC-771 E2E tasks reports via CLI and MCP contract

- **What it does:** tests/e2e/tier1-features/tasks-reports-cli-mcp.test.ts (120 lines) pins task reporting through CLI and MCP.
- **Repo placement:** `tests/e2e/tier1-features/tasks-reports-cli-mcp.test.ts` via runCli and McpTestClient with the ok/error result envelope.
- **Rules:**
  - Report operations (the tasks-reports family) return consistent data on both surfaces.
- **Acceptance:**
  - [ ] Reports match across CLI and MCP.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/tasks-reports-cli-mcp.test.ts` shipped.
- **Dependencies:** DISC-770, DISC-714.
- **Notes:** Reports are read-only, which makes them the cleanest parity check the tasks family has.

### DISC-772 E2E backup round-trip fidelity contract

- **What it does:** tests/e2e/tier2-boundaries/backup-roundtrip.test.ts (110 lines) pins full backup and restore round-trip fidelity through the web backup route.
- **Repo placement:** `tests/e2e/tier2-boundaries/backup-roundtrip.test.ts` over `app/api/backup/route` with db decks, cards, and notes.
- **Rules:**
  - A backup through the route restores the original content exactly (PLAT-1265).
  - The round-trip is measured on real rows, not fixture counts.
- **Acceptance:**
  - [ ] Restored decks, cards, and notes match the originals.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/backup-roundtrip.test.ts` shipped.
- **Dependencies:** PLAT-1265.
- **Notes:** PLAT-1265 pins the mechanism; this tier-2 suite pins the mechanism through the HTTP route users actually call.

### DISC-773 E2E boundary validation contract

- **What it does:** tests/e2e/tier2-boundaries/boundary-validation.test.ts (206 lines) pins input validation across the route surface: decks, cards, review, goals, focus, and reading highlights.
- **Repo placement:** `tests/e2e/tier2-boundaries/boundary-validation.test.ts` over the six route families with CardRow, DeckRow, and NoteRow types.
- **Rules:**
  - Invalid input at each route rejects with the validation error contract, never a 500.
  - The sweep covers create, update, and action endpoints across families.
- **Acceptance:**
  - [ ] Each pinned invalid input returns its 400-class contract.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/boundary-validation.test.ts` shipped.
- **Dependencies:** PLAT-1159, DISC-772.
- **Notes:** Tier 2 is boundaries: this suite is the wide net that catches a route forgetting its zod parse.
