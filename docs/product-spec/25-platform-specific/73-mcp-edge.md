# 25. Platform: MCP server edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per MCP server failure mode. Basics live in 16-cli-and-mcp; these entries cover client compatibility, tool schema changes, concurrency, resource limits and security review.

### PLAT-714 MCP client compatibility

- **Parent / sub-features:** 16-cli-and-mcp.
- **What it does:** Different MCP clients (Claude Desktop, Cursor, others) behaving differently.
- **Rules and edge cases:**
  1. Supported clients list with tested versions in 44-platform-version-records (new rule).
  2. Client capability negotiation happens per protocol; unknown capabilities degrade safely (new rule).
  3. Client-specific quirks document per client with workarounds (aligns with PLAT-452 records) (new rule).
  4. CI smoke tests run against at least one reference client (aligns with PLAT-627) (new rule).
- **Data:** Client records.
- **API and events:** Protocol handshake.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-452, PLAT-627.
- **Acceptance:**
  - [ ] Supported clients work; unknown ones degrade safely.
- **Test plan:** Client matrix tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-715 MCP tool schema versioning

- **Parent / sub-features:** PLAT-714.
- **What it does:** Tool definitions changing over time.
- **Rules and edge cases:**
  1. Tool schemas version; breaking changes add new tools rather than mutate old ones (new rule).
  2. Deprecated tools announce in descriptions for one major version before removal (aligns with PLAT-696) (new rule).
  3. Schema changes document in release notes with migration guidance (new rule).
  4. Contract tests pin tool schemas in CI (aligns with PLAT-696) (new rule).
- **Data:** Schema versions.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-696.
- **Acceptance:**
  - [ ] Clients never break without a major bump.
- **Test plan:** Contract tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-716 MCP concurrent tool calls

- **Parent / sub-features:** PLAT-714.
- **What it does:** A client issuing parallel tool calls.
- **Rules and edge cases:**
  1. Tool calls take the repo lock for mutations per PLAT-695 rules (new rule).
  2. Read calls run concurrently without locks (new rule).
  3. Per-tool concurrency limits (proposal: 4) apply with queued execution (new rule).
  4. Deadlock detection fails fast with a typed error (new rule).
- **Data:** Lock state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-695.
- **Acceptance:**
  - [ ] Concurrent calls never corrupt state.
- **Test plan:** Parallel call tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-717 MCP tool result size limits

- **Parent / sub-features:** PLAT-714.
- **What it does:** Huge tool results breaking clients.
- **Rules and edge cases:**
  1. Results truncate at a documented size (proposal: 100KB) with a truncation marker and a follow-up paging tool (new rule).
  2. Large binary content returns as references, not inline (new rule).
  3. Truncation is explicit in the result metadata (new rule).
  4. Size limits document per tool (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-714.
- **Acceptance:**
  - [ ] Oversized results never break the client.
- **Test plan:** Size boundary tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-718 MCP server security review

- **Parent / sub-features:** PLAT-552.
- **What it does:** Threat model for exposing local data to AI clients.
- **Rules and edge cases:**
  1. The MCP server binds to local transports only (stdio or localhost socket) (aligns with LSYN-136) (new rule).
  2. Tool capabilities are least-privilege per PLAT-552 (new rule).
  3. Destructive tools require explicit enablement in configuration (aligns with PLAT-313) (new rule).
  4. Security review is part of every MCP release checklist (aligns with PLAT-687) (new rule).
- **Data:** Configuration.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** LSYN-136, PLAT-313, PLAT-552.
- **Acceptance:**
  - [ ] The server never exposes data beyond its configuration.
- **Test plan:** Security review checklist.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-719 MCP server lifecycle

- **Parent / sub-features:** PLAT-714.
- **What it does:** Starting, stopping and crashing the MCP server.
- **Rules and edge cases:**
  1. The server starts on demand via the client configuration and exits when the client disconnects (new rule).
  2. Crashes report through the standard diagnostics path (50-diagnostics) (new rule).
  3. The server never holds the repo lock across idle periods (aligns with PLAT-695) (new rule).
  4. Startup failures give typed errors with remediation (new rule).
- **Data:** None.
- **API and events:** Lifecycle events.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-695.
- **Acceptance:**
  - [ ] Lifecycle failures never wedge the repo.
- **Test plan:** Lifecycle tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-720 MCP tool discovery and descriptions

- **Parent / sub-features:** PLAT-715.
- **What it does:** Clients finding and understanding tools.
- **Rules and edge cases:**
  1. Tool descriptions are complete, current and reviewed per release (new rule).
  2. Parameter schemas include descriptions and examples (new rule).
  3. Tool count stays small; overlapping tools merge (new rule).
  4. Description changes are part of the schema versioning contract (aligns with PLAT-715) (new rule).
- **Data:** Tool metadata.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-715.
- **Acceptance:**
  - [ ] Descriptions match behavior exactly.
- **Test plan:** Description audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Descriptions in English.

### PLAT-721 MCP server observability

- **Parent / sub-features:** 50-diagnostics.
- **What it does:** Logging tool calls without leaking user data.
- **Rules and edge cases:**
  1. Tool call logs record names, durations and outcomes, never arguments with user content (aligns with PLAT-546) (new rule).
  2. Metrics aggregate per tool for performance review (aligns with PLAT-595) (new rule).
  3. Error logs include typed error codes, not stack traces with user paths (aligns with PLAT-544) (new rule).
  4. Log retention follows the diagnostics policy (aligns with PLAT-547) (new rule).
- **Data:** Logs and metrics.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/mcp-server/` (`unknown`).
- **Dependencies:** PLAT-544, PLAT-546, PLAT-547, PLAT-595.
- **Acceptance:**
  - [ ] Logs never contain user content.
- **Test plan:** Log audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
