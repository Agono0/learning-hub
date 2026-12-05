# Platform Spec Entries - MCP Server A

Platform-specific entries for the platform-specific lane. Batch 154, file 3 of 3: the MCP server vein opens (server entry, tool kit, and the tools directory shape). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1731 MCP server contract

What it does: Learning HUB MCP server (stdio transport; the header notes implementation by "Agent C", recorded descriptively). Built-in tools live in ./tools/{ideas,notes,review,goals,focus,cards,system} - one array per file, concatenated in main() - alongside the other ./tools/* groups. Every inline drizzle block that used to live here moved to the shared repositories in packages/db/src/repos: the same queries the web handlers, CLI and headless server run (host parity, no host carries its own SQL). Tool list recorded in the header begins: idea_create, idea_search, idea_connect, idea_evolve, idea_list_inbox (ideas), note_create, note_search (notes), and continues across the groups.

Repo placement: `apps/mcp/src/index.ts` (223 lines).

Rules:

- Stdio transport.
- Tool groups are one array per file under ./tools, concatenated in main().
- No inline SQL: all queries come from packages/db repositories (host parity rule).

Acceptance:

- [x] Stdio MCP server with per-file tool arrays concatenated in main()
- [x] All queries sourced from shared repositories, no inline drizzle
- [x] Tool inventory recorded from the header

Baseline: Implemented. MCP server shipped in apps/mcp.

Dependencies: repos barrel PLAT-1678 (query source); tool kit PLAT-1732.

Notes: Host parity is the architectural point: MCP is a fourth host over the same repos, not a parallel implementation.

### PLAT-1732 MCP tool kit contract

What it does: Shared helpers for declaring MCP tools. Tool groups live in ./tools/* and are concatenated into the server's registry in ./index. `RegisteredTool` is identical to core's `McpToolContribution` contract; results follow core `McpToolResult`.

Repo placement: `apps/mcp/src/tool-kit.ts` (62 lines).

Rules:

- Registry entry shape is exactly core `McpToolContribution`.
- Results typed as core `McpToolResult`.
- Zod used for input schemas.

Acceptance:

- [x] RegisteredTool aliases core McpToolContribution
- [x] Zod input schemas; core result typing

Baseline: Implemented. MCP tool kit shipped in apps/mcp.

Dependencies: core MCP contract types.

Cross-references: Duplicate of PLAT-1020 (canonical) for the same subject.

Notes: Aliasing the core contract (instead of a local shape) is what keeps MCP tool declarations type-locked to the platform.

### PLAT-1733 MCP tools directory contract

What it does: The MCP tools directory - 32 tool-group files spanning the platform's domains: advanced-learning, cards, cognitive-load, cognitive, community, context-variability, curriculum, dualcoding, elaborative-interrogation, embodied-learning, exam-prep, feedback, focus, goals, ideas, implementation-intentions, interference, leagues, learning-path, lifestyle, notes, prototype-exemplar, readiness, retrieval-forgetting, review, share-channels, study-session, system, tasks-organize, tasks-reports (and the remaining files completing the 32).

Repo placement: `apps/mcp/src/tools/` (32 files).

Rules:

- One tool group per file, each exporting an array concatenated by the server.
- Group scope mirrors the domain repos it calls.

Acceptance:

- [x] 32 tool-group files covering the recorded domains
- [x] One array per file for server concatenation

Baseline: Implemented. MCP tools directory shipped in apps/mcp.

Dependencies: MCP server PLAT-1731; the domain repos behind each group.

Notes: The file-per-domain shape mirrors the repos vein one level up: a tool group is a thin adapter over its repo.

### PLAT-1734 MCP parity convention contract

What it does: The recorded MCP parity convention across the tool groups: an MCP tool never re-implements a query or derivation - it calls the same repository function the web handler, CLI and headless server call, so all four hosts return the same numbers. This entry consolidates the per-repo "one definition, every host" records (cards PLAT-1671, cognitive-trials PLAT-1674, difficulty-audit DISC-1161, stats PLAT-1696, workload PLAT-1704, fsrs DISC-1167, prototype-exemplar DISC-1174) as the MCP-side statement of the pattern.

Repo placement: Convention spanning apps/mcp/src/tools/* against packages/db/src/repos/*.

Rules:

- MCP tools call repo functions; they never carry their own SQL or derivations.
- The seven recorded consolidation cases are the standing evidence of the pattern.

Acceptance:

- [x] Tool groups observed calling repository functions rather than inlining queries
- [x] Consolidation cases cross-referenced

Baseline: Implemented. Parity convention holds across the tool groups inspected.

Dependencies: repos barrel PLAT-1678.

Notes: This convention entry exists so future MCP tool additions have an explicit spec rule to point at.

---

_Batch 154, file 3 of 3. Entries PLAT-1731 through PLAT-1734. Sources: apps/mcp/src heads (index.ts, tool-kit.ts, tools/ listing), 2026-11-29._
