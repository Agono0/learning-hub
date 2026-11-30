# E2E test contracts: world economy, tier 4 scenarios, security bounds

Grounded in `tests/e2e/tier3-combinations/world-economy.test.ts`, `tests/e2e/tier4-scenarios/{ai-streaming,application-scenarios,cross-host-parity}.test.ts`, and `tests/e2e/security/cli-bounded-input.test.ts` (read this session). This file finishes e2e coverage.

### DISC-789 E2E world economy contract

- **What it does:** tests/e2e/tier3-combinations/world-economy.test.ts (98 lines) pins the 3D world economy: market purchases and ledger invariants.
- **Repo placement:** `tests/e2e/tier3-combinations/world-economy.test.ts` over `app/api/world/{state,market,verify/review,avatar}` routes with db getCoinBalance, recordCoinTransaction, and studyCoinLedger.
- **Rules:**
  - Purchases move through the market route and record in the study coin ledger.
  - Balance reads agree with the ledger; review verification feeds the economy through its own route.
- **Acceptance:**
  - [ ] A purchase's ledger entries reconcile with the balance.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/world-economy.test.ts` shipped.
- **Dependencies:** DISC-688.
- **Notes:** Game currency is still a ledger: invariants are checked in the database, not the response.

### DISC-790 E2E AI surfaces and offline resilience contract

- **What it does:** tests/e2e/tier4-scenarios/ai-streaming.test.ts (104 lines) pins AI assistant surfaces and manual-mode offline resilience (the header names the repo's own Rule 9).
- **Repo placement:** `tests/e2e/tier4-scenarios/ai-streaming.test.ts` over `app/api/search/nl/route` and `app/api/weekly/route` with seeded notes, decks, and cards.
- **Rules:**
  - AI retrieval and search planning work over seeded knowledge content.
  - With no provider configured, surfaces show manual mode and keep working offline (PLAT-1261).
- **Acceptance:**
  - [ ] The pinned surfaces respond in both configured and manual modes.
- **Baseline:** [x] Implemented: `tests/e2e/tier4-scenarios/ai-streaming.test.ts` shipped.
- **Dependencies:** PLAT-1261, DISC-711.
- **Notes:** Offline resilience is the tier-4 property: AI enhances, never gates.

### DISC-791 E2E application scenarios contract

- **What it does:** tests/e2e/tier4-scenarios/application-scenarios.test.ts (289 lines) pins realistic application scenarios across decks, cards, review, stats, streaks, and MCP.
- **Repo placement:** `tests/e2e/tier4-scenarios/application-scenarios.test.ts` via callRoute and McpTestClient over the review, review/stats, and streaks routes.
- **Rules:**
  - Scenarios chain the routes the way a real learner session does.
  - Stats and streaks reflect the scenario's reviews.
- **Acceptance:**
  - [ ] The pinned scenarios end in their expected stats and streak state.
- **Baseline:** [x] Implemented: `tests/e2e/tier4-scenarios/application-scenarios.test.ts` shipped.
- **Dependencies:** DISC-780, DISC-753.
- **Notes:** Tier 4 is the learner's day, scripted: routes in the order a person actually hits them.

### DISC-792 E2E cross-host parity contract

- **What it does:** tests/e2e/tier4-scenarios/cross-host-parity.test.ts (319 lines) pins that the same learner history yields the same derived answers on every host.
- **Repo placement:** `tests/e2e/tier4-scenarios/cross-host-parity.test.ts` through each host's real transport: Next.js route modules, the headless server, and MCP (the header cites the repo's own docs/adr/0004 and docs/contracts.md C3, and records the historical drift where web, server, and MCP derived stats independently).
- **Rules:**
  - All three surfaces read the same repos (packages/db/src/repos); undone reviews and deck-listing shapes agree everywhere.
  - The suite proves parity through real transports, not shared-helper calls.
- **Acceptance:**
  - [ ] Trials and stats match byte-for-byte across hosts on the same history.
- **Baseline:** [x] Implemented: `tests/e2e/tier4-scenarios/cross-host-parity.test.ts` shipped.
- **Dependencies:** DISC-782, DISC-785.
- **Notes:** This is the parity doctrine's enforcement suite: the drift it describes is exactly what shared repos plus this test prevent from returning.

### DISC-793 CLI bounded input security contract

- **What it does:** tests/e2e/security/cli-bounded-input.test.ts (55 lines) pins the CLI's bounded input readers: readBoundedJson and readBoundedText with InputTooLargeError.
- **Repo placement:** `tests/e2e/security/cli-bounded-input.test.ts` over `apps/cli/src/bounded-input`.
- **Rules:**
  - Reads are capped; oversized input raises InputTooLargeError instead of loading unbounded data.
  - The suite writes real temp files to exercise the bound.
- **Acceptance:**
  - [ ] A file past the cap refuses with InputTooLargeError.
- **Baseline:** [x] Implemented: `tests/e2e/security/cli-bounded-input.test.ts` shipped.
- **Dependencies:** DISC-774, PLAT-1267.
- **Notes:** The security tier's smallest suite and the same shape as the worker's body cap (PLAT-1248): unbounded reads are refused everywhere.
