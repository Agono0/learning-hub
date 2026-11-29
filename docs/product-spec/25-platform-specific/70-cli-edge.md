# 25. Platform: CLI and MCP-adjacent edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per CLI and tool-integration failure mode. Basics live in 16-cli-and-mcp; these entries cover TTY detection, scripting contract, exit codes, credential storage and headless environments.

### PLAT-690 CLI TTY detection and output modes

- **Parent / sub-features:** 16-cli-and-mcp.
- **What it does:** Interactive versus piped output.
- **Rules and edge cases:**
  1. Non-TTY output is machine-readable (JSON) by default; interactive output is human-formatted (new rule).
  2. A `--json` flag forces machine output; a `--plain` flag forces text (new rule).
  3. Color output disables on non-TTY and on NO_COLOR (new rule).
  4. Progress indicators suppress on non-TTY (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Terminal output.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-177.
- **Acceptance:**
  - [ ] Piped output is always parseable.
- **Test plan:** TTY matrix tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** CLI output is English; errors may localize per PLAT-274.

### PLAT-691 CLI exit code contract

- **Parent / sub-features:** PLAT-690.
- **What it does:** Scripting-friendly exit codes.
- **Rules and edge cases:**
  1. Exit codes document per command: 0 success, 1 user error, 2 system error, 3 partial (proposal) (new rule).
  2. Partial success (batch with failures) exits 3 with per-item results in output (new rule).
  3. Exit codes never change within a major version (new rule).
  4. Signal termination (SIGINT) exits 130 per convention (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-690.
- **Acceptance:**
  - [ ] Scripts can rely on documented exit codes.
- **Test plan:** Exit code matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-692 CLI credential storage

- **Parent / sub-features:** 16-cli-and-mcp.
- **What it does:** Where CLI tokens live.
- **Rules and edge cases:**
  1. Credentials store in the OS keychain per PLAT-489; file-based fallback (0600 permissions) for headless systems (new rule).
  2. Credentials never appear in shell history, environment dumps or process lists (new rule).
  3. `logout` removes credentials from every store (new rule).
  4. Headless environments accept credentials via environment variable or stdin, never as argv (new rule).
- **Data:** Credential references.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-489.
- **Acceptance:**
  - [ ] Credentials never leak via argv or logs.
- **Test plan:** Leak surface audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-693 CLI offline behavior

- **Parent / sub-features:** 16-cli-and-mcp.
- **What it does:** Commands with no server and no local sync.
- **Rules and edge cases:**
  1. Commands needing the server fail fast with a clear error and exit code per PLAT-691 (new rule).
  2. Read-only commands against local state work offline where data exists (aligns with PLAT-399) (new rule).
  3. An `--offline` flag forces local-only behavior for testing (new rule).
  4. Offline results mark as potentially stale in machine output metadata (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** CLI output.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-399, PLAT-691.
- **Acceptance:**
  - [ ] Offline behavior is explicit and documented.
- **Test plan:** Offline command matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-694 CLI version compatibility

- **Parent / sub-features:** PLAT-175.
- **What it does:** Old CLI against new server.
- **Rules and edge cases:**
  1. The CLI announces its version; the server rejects below-minimum versions with an upgrade message (new rule).
  2. Version skew warnings appear in machine output metadata, not only human output (new rule).
  3. Breaking CLI changes bump major version with migration notes (new rule).
  4. CI tests current CLI against minimum supported server (aligns with PLAT-627) (new rule).
- **Data:** Version metadata.
- **API and events:** Version handshake.
- **UI:** Upgrade message.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-175, PLAT-627.
- **Acceptance:**
  - [ ] Skew never fails silently.
- **Test plan:** Version matrix CI.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Message localized.

### PLAT-695 CLI concurrency and locking

- **Parent / sub-features:** 16-cli-and-mcp.
- **What it does:** Two CLI processes at once.
- **Rules and edge cases:**
  1. Mutating commands take the repo lock (PLAT-325) and report contention clearly (new rule).
  2. Read-only commands run unlocked (new rule).
  3. Lock timeout (proposal: 30s) fails with exit code 2 and a message naming the holder (new rule).
  4. Lock files clean up on crash via staleness detection (aligns with PLAT-325) (new rule).
- **Data:** Lock state.
- **API and events:** None.
- **UI:** Error message.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-325.
- **Acceptance:**
  - [ ] Concurrent runs never corrupt state.
- **Test plan:** Parallel invocation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error localized.

### PLAT-696 CLI scripting contract stability

- **Parent / sub-features:** PLAT-691.
- **What it does:** Promises to scripts and CI.
- **Rules and edge cases:**
  1. Machine output schema versions explicitly; consumers pin a version (new rule).
  2. Field removals only in major versions; additions are free (new rule).
  3. Deprecations announce in output metadata for one major version before removal (new rule).
  4. Contract tests run in CI against golden outputs (aligns with PLAT-627) (new rule).
- **Data:** Schema version metadata.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-691, PLAT-627.
- **Acceptance:**
  - [ ] Scripts never break without a major bump.
- **Test plan:** Golden output CI.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-697 CLI on headless servers and containers

- **Parent / sub-features:** PLAT-692.
- **What it does:** Docker, CI runners and servers without desktops.
- **Rules and edge cases:**
  1. No keychain means file-based credential storage per PLAT-692 rule 1 (new rule).
  2. Browser-based auth flows print a URL for out-of-band completion (new rule).
  3. Locale and timezone come from environment; missing values default to UTC with a log (aligns with PLAT-363) (new rule).
  4. Container images pin CLI versions and record checksums in the release record (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/cli/` (`unknown`).
- **Dependencies:** PLAT-363, PLAT-692.
- **Acceptance:**
  - [ ] Headless operation is fully documented.
- **Test plan:** Container test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
