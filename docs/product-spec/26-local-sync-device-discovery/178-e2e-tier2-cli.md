# E2E test contracts: tier 2 CLI bounds and MCP input limits

Grounded in `tests/e2e/tier2-boundaries/{cli-exit-codes,cli-flags-unit,cli-numeric-flags,import-apkg,mcp-input-bounds}.test.ts` (read this session).

### DISC-774 E2E CLI exit codes contract

- **What it does:** tests/e2e/tier2-boundaries/cli-exit-codes.test.ts (62 lines) pins CLI exit codes on bad input: usage errors and not-found exit non-zero.
- **Repo placement:** `tests/e2e/tier2-boundaries/cli-exit-codes.test.ts` via runCli (the header records the fixed behavior: errors used to print to stderr and still exit 0).
- **Rules:**
  - Usage errors and not-found conditions exit non-zero so scripts can tell failure from success.
  - Numeric flags that fail parsing produce a one-line usage error with exit 2.
- **Acceptance:**
  - [ ] Pinned bad invocations exit with their expected non-zero codes.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/cli-exit-codes.test.ts` shipped.
- **Dependencies:** DISC-754.
- **Notes:** Exit codes are the CLI's API contract with shell scripts; stderr text is for humans.

### DISC-775 CLI flags unit contract

- **What it does:** tests/e2e/tier2-boundaries/cli-flags-unit.test.ts (41 lines) unit-pins the flag parsers: numFlag and limitFlag with FlagError.
- **Repo placement:** `tests/e2e/tier2-boundaries/cli-flags-unit.test.ts` over `apps/cli/src/flags` (FlagError, limitFlag, numFlag).
- **Rules:**
  - Absent or blank flags give the fallback.
  - Finite numbers parse; invalid input raises FlagError.
- **Acceptance:**
  - [ ] Each pinned input class produces its expected value or error.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/cli-flags-unit.test.ts` shipped.
- **Dependencies:** DISC-774.
- **Notes:** The parsers live in one module so every command validates the same way.

### DISC-776 E2E CLI numeric flags contract

- **What it does:** tests/e2e/tier2-boundaries/cli-numeric-flags.test.ts (46 lines) pins numeric flag validation end to end through the real CLI.
- **Repo placement:** `tests/e2e/tier2-boundaries/cli-numeric-flags.test.ts` via runCli (the header records the historical failure: --limit abc became NaN and SQL LIMIT NULL, --limit -1 meant no limit).
- **Rules:**
  - Invalid numeric flags fail with a one-line usage error (exit 2).
  - Absent flags fall back to defaults.
  - No NaN ever reaches the repos (PLAT-1267).
- **Acceptance:**
  - [ ] --limit abc and --limit -1 both reject.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/cli-numeric-flags.test.ts` shipped.
- **Dependencies:** DISC-775, PLAT-1267.
- **Notes:** This is the defense in depth pair for PLAT-1267: the CLI rejects bad numbers, and the db guard survives anything that slips through.

### DISC-777 E2E Anki and JSON import contract

- **What it does:** tests/e2e/tier2-boundaries/import-apkg.test.ts (109 lines) pins the import-to-review pipeline: Anki TSV and JSON imports land as reviewable cards.
- **Repo placement:** `tests/e2e/tier2-boundaries/import-apkg.test.ts` over `app/api/import/route` and `app/api/review/route` with core exportDeckToJSON and db cards and revlog.
- **Rules:**
  - Plain-text Anki TSV exports import with format fields preserved.
  - Imported cards enter the review pipeline: a review on an imported card writes revlog like any other.
- **Acceptance:**
  - [ ] The pinned TSV imports and its cards review normally.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/import-apkg.test.ts` shipped.
- **Dependencies:** DISC-753, DISC-593.
- **Notes:** Import is not done until the imported card reviews; the pipeline assertion is what separates import from file parsing.

### DISC-778 E2E MCP input bounds contract

- **What it does:** tests/e2e/tier2-boundaries/mcp-input-bounds.test.ts (32 lines) pins MCP numeric input bounds: unbounded numeric tool inputs reject at the schema instead of running forever.
- **Repo placement:** `tests/e2e/tier2-boundaries/mcp-input-bounds.test.ts` via McpTestClient.
- **Rules:**
  - Numeric tool arguments validate against the input schema before execution.
  - Out-of-range values reject with a tool error, not a long-running query.
- **Acceptance:**
  - [ ] Pinned out-of-range inputs reject at the schema.
- **Baseline:** [x] Implemented: `tests/e2e/tier2-boundaries/mcp-input-bounds.test.ts` shipped.
- **Dependencies:** DISC-760, PLAT-1267.
- **Notes:** The MCP twin of DISC-776: every agent-facing surface bounds its numbers before the database sees them.
