# CLI and MCP host surfaces: bounded input, flags, dispatch and tool registry

Grounded in `apps/cli/src/{bounded-input,flags,index}.ts` and `apps/mcp/src/{tool-kit,index}.ts` (headers and bodies read this session).

### PLAT-1016 CLI bounded input

- **What it does:** apps/cli/src/bounded-input.ts caps local input for CLI commands: `--file` and stdin payloads used to be read with an unbounded `readFileSync`, so a huge file, a device file like /dev/zero, or an endless pipe could exhaust memory.
- **Repo placement:** `apps/cli/src/bounded-input.ts`.
- **Rules:**
  - Payloads cap at `MAX_CLI_INPUT_BYTES` (8 MiB) by default; exceeding the cap throws `InputTooLargeError` naming the source and the byte limit.
  - Non-regular files (devices, FIFOs, sockets) are refused outright: the reader stats the descriptor with `fstatSync` before reading.
  - Reading uses `openSync`/`readSync`/`closeSync` so the size check happens on the open descriptor, not on a path that could change between check and read.
  - Parse failures convert into one clear Error; a truncated JSON payload never surfaces a raw parser stack.
  - Every CLI command accepting file or stdin payloads uses these helpers; a raw `readFileSync` on user input is a defect.
- **Acceptance:**
  - [ ] A 9 MiB payload fails with the named limit.
  - [ ] `/dev/zero` as input is refused before reading.
  - [ ] An endless pipe terminates at the cap instead of growing memory.
- **Baseline:** [x] Implemented: `apps/cli/src/bounded-input.ts` shipped.
- **Dependencies:** DISC-457 (the same bounded-read doctrine).
- **Notes:** The descriptor-first check closes the check-then-open race that path-based checks leave open.

### PLAT-1017 CLI numeric flag parsing

- **What it does:** apps/cli/src/flags.ts parses numeric CLI flags strictly, because `Number('abc')` is NaN and `Number('')` is 0, and both flow straight into SQL LIMIT and into scoring engines that then print NaN.
- **Repo placement:** `apps/cli/src/flags.ts`.
- **Rules:**
  - The failure modes are documented: NaN binds as NULL in SQLite and -1 means "no limit", so an unvalidated flag can silently turn a bounded query into a full-table read.
  - `numFlag` accepts a finite number only; anything else throws `FlagError` with a one-line message.
  - `FlagError` is a distinct named class so the dispatch layer renders usage-style errors differently from crashes.
  - Flag validation happens at parse time, before any command logic runs.
- **Acceptance:**
  - [ ] `--limit abc` and `--limit ''` both fail with a one-line FlagError.
  - [ ] `--limit -1` cannot reach a SQL LIMIT (bounded by the db layer regardless, DISC-368).
  - [ ] A valid integer flag reaches the command as a number.
- **Baseline:** [x] Implemented: `apps/cli/src/flags.ts` shipped.
- **Dependencies:** DISC-368, PLAT-978 (the same defense on the web side).
- **Notes:** The error-type distinction keeps `learning-hub review abc` a usage error, not a bug report.

### PLAT-1018 CLI dispatch architecture

- **What it does:** apps/cli/src/index.ts is only the argv parser, the plugin merge, and dispatch: a thin adapter over packages/core and packages/db.
- **Repo placement:** `apps/cli/src/index.ts`.
- **Rules:**
  - Every command lives in a ./commands/*.ts domain module exporting a `RegisteredCommand[]` group; this file holds no command logic.
  - The concatenation preserves the historical help-panel order one-to-one; reordering the imports changes user-facing help.
  - Plugins loaded from `plugins/` contribute additional `cliCommands` entries at dispatch time, so a plugin command works without touching this file.
  - The CLI is an adapter: all logic lives in core and db; a command that grows SQL or scheduling logic here is a defect (host parity).
  - Flag errors surface through the shared `FlagError` path (PLAT-1017).
- **Acceptance:**
  - [ ] The help panel order matches the historical order exactly.
  - [ ] A plugin's command dispatches with no edit to this file.
  - [ ] No inline SQL exists in this file or the command modules (repo calls only).
- **Baseline:** [x] Implemented: `apps/cli/src/index.ts` shipped.
- **Dependencies:** DISC-385, DISC-360; PLAT-953.
- **Notes:** Thin-adapter discipline is what keeps CLI, MCP, and server behavior identical by construction.

### PLAT-1019 MCP server architecture

- **What it does:** apps/mcp/src/index.ts is the MCP server over stdio: built-in tools grouped one array per file and concatenated at startup, with all data access through the shared repositories.
- **Repo placement:** `apps/mcp/src/index.ts`.
- **Rules:**
  - Tool groups live in ./tools/*.ts (ideas, notes, review, goals, focus, cards, system, and the domain families), one array per file, concatenated in main().
  - Host parity is explicit: every inline drizzle block that used to live here moved to the shared repositories in packages/db/src/repos, the same queries the web handlers, CLI, and headless server run; no host carries its own SQL.
  - The server speaks stdio transport; there is no network listener.
  - Tool names follow the documented catalog (idea_create, note_search, review_log, goal_woop, focus_summary, card_generate, search, fsrs_optimize, cloud_sync, and the domain prefixes).
  - A new capability lands as a repo function first, then a thin tool wrapper; tool files contain no query logic.
- **Acceptance:**
  - [ ] A grep of ./tools finds no inline SQL.
  - [ ] Every tool name in the catalog resolves to a registered tool.
  - [ ] A review through MCP produces identical state to the same review through the web API.
- **Baseline:** [x] Implemented: `apps/mcp/src/index.ts` shipped.
- **Dependencies:** DISC-443 (the dedup doctrine), DISC-360.
- **Notes:** The migration history (inline SQL moved to repos) is why "no host carries its own SQL" is testable: the diff is the audit.

### PLAT-1020 MCP tool kit contract

- **What it does:** apps/mcp/src/tool-kit.ts holds the shared helpers for declaring MCP tools: the registry entry shape and the JSON result wrapper.
- **Repo placement:** `apps/mcp/src/tool-kit.ts`.
- **Rules:**
  - `RegisteredTool` is exactly core's `McpToolContribution` contract; the MCP server adds no fields and removes none.
  - `json(value)` wraps any value as a pretty-printed JSON text result (2-space indent), so every tool's structured output reads the same.
  - Tool input schemas are zod; validation failures surface as tool errors, not server crashes.
  - Tool groups from ./tools/* concatenate into the registry in index.ts; a group exporting the wrong shape fails type-check, not runtime.
- **Acceptance:**
  - [ ] Every registered tool satisfies core's `McpToolContribution`.
  - [ ] A structured result is valid pretty-printed JSON.
  - [ ] An invalid tool input returns a tool error, not a process exit.
- **Baseline:** [x] Implemented: `apps/mcp/src/tool-kit.ts` shipped.
- **Dependencies:** PLAT-1019, DISC-370.
- **Cross-references:** PLAT-1732 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** One wrapper for results is what keeps tool output paste-able into other tools without reformatting surprises.
