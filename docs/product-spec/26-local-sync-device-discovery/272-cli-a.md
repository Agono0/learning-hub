# Device & Sync Spec Entries - CLI A

Device-sync lane entries for local-sync and device-discovery concerns. Batch 157, file 1 of 3: the apps/cli vein opens (entry point, bounded input, flags, registry, ui). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1231 CLI entry contract

What it does: Learning HUB CLI - a thin adapter over packages/core plus packages/db (the header notes implementation by "Agent C", recorded descriptively). Recorded usage: `learning-hub capture "idea text"` (quick-capture into the idea inbox), `learning-hub today` (due cards, quests, quote), `learning-hub stats` (retention, streak, XP, focus), `learning-hub review [limit]` (terminal review session), `learning-hub focus 25` (start a focus session), `learning-hub quote` (random quote).

Repo placement: `apps/cli/src/index.ts` (225 lines).

Rules:

- Thin adapter only: domain logic lives in core/db, not in the CLI.
- Built-in command groups concatenate here next to plugin contributions.

Acceptance:

- [x] Thin-adapter entry with the recorded command surface
- [x] Command concatenation including plugin contributions

Baseline: Implemented. CLI shipped in apps/cli.

Dependencies: registry DISC-1234; plugins via the plugin loader PLAT-1647.

Notes: The CLI is the third host (after web and MCP) over the same repos; parity entries recur throughout this vein.

### DISC-1232 CLI bounded input contract

What it does: Bounded local input for CLI commands. `--file` and stdin payloads used to be read with an unbounded `readFileSync` and parsed straight away, so a huge file, a device file (`/dev/zero`) or an endless pipe could exhaust memory. These helpers cap the size, refuse non-regular files, and turn parse failures into one clear Error. Implemented with low-level fs calls (openSync, fstatSync, readSync, closeSync).

Repo placement: `apps/cli/src/bounded-input.ts` (79 lines).

Rules:

- File and stdin payloads are size-capped.
- Non-regular files (device files, pipes of unbounded length) are refused.
- Parse failures surface as one clear Error.

Acceptance:

- [x] Size cap on file/stdin payloads
- [x] Non-regular files refused
- [x] Single clear parse-failure Error

Baseline: Implemented. Bounded CLI input shipped.

Dependencies: used by commands accepting --file or stdin payloads.

Notes: fstat-before-read is the mechanism: the size check happens on the descriptor, not after allocation.

### DISC-1233 CLI flags contract

What it does: Numeric CLI flag parsing. `Number('abc')` is NaN and `Number('')` is 0, and both flow straight into SQL `LIMIT` (NaN binds as NULL, -1 means "no limit") and into scoring engines that then print NaN. `numFlag` accepts a finite number only and otherwise throws a `FlagError` with a one-line message. Variants recorded in use: `limitFlag`, `numFlag`, `optNumFlag`.

Repo placement: `apps/cli/src/flags.ts` (71 lines).

Rules:

- Numeric flags accept finite numbers only.
- Invalid input throws `FlagError` with a one-line message.
- The NaN/empty-string/-1 failure modes are the recorded motivation.

Acceptance:

- [x] Finite-only numeric flag parsing
- [x] `FlagError` with one-line messages
- [x] limitFlag/numFlag/optNumFlag variants available

Baseline: Implemented. CLI flags shipped.

Dependencies: sibling discipline to the web query-params readers PLAT-1204 (same failure-mode family).

Notes: Same attack surface as web query strings: unbounded or NaN limits reaching SQL.

### DISC-1234 CLI registry contract

What it does: CLI command registry types - the shape every dispatchable command (built-in or plugin contribution) satisfies, plus the help-line renderer. Built-in command groups live in ./commands/*.ts and are concatenated in ../index.ts next to the plugin contributions. The shape is core `CliCommandContribution`.

Repo placement: `apps/cli/src/commands/registry.ts` (19 lines).

Rules:

- `RegisteredCommand` shape is exactly core `CliCommandContribution`.
- Built-ins and plugin contributions share one registry shape.
- Help-line renderer lives here.

Acceptance:

- [x] Registry shape aliases core CliCommandContribution
- [x] Help renderer present

Baseline: Implemented. CLI registry shipped.

Dependencies: core CLI contribution contract; MCP tool-kit PLAT-1732 (the parallel MCP pattern).

Notes: Same aliasing discipline as the MCP tool kit: registry types stay type-locked to core.

### DISC-1235 CLI ui helpers contract

What it does: Terminal display helpers shared by the built-in CLI commands: Unicode panels, progress bars, and the card renderer used by review sessions. Moved verbatim from the former monolithic src/index.ts (recorded descriptively). The card renderer uses core `clozeSegments` and `CardContent`, mirroring the web review page.

Repo placement: `apps/cli/src/commands/ui.ts` (64 lines).

Rules:

- Shared panels, progress bars and card renderer.
- Card rendering via core `clozeSegments`, mirroring the web review page.

Acceptance:

- [x] Panel, progress-bar and card-renderer helpers
- [x] Core cloze segmentation used for card display

Baseline: Implemented. CLI UI helpers shipped.

Dependencies: cards core PLAT-1586 (`clozeSegments`).

Notes: Mirroring the web review page keeps the terminal session recognizable to web users.

---

_Batch 157, file 1 of 3. Entries DISC-1231 through DISC-1235. Sources: apps/cli/src heads (index.ts, bounded-input.ts, flags.ts, commands/registry.ts, commands/ui.ts), 2026-11-29._
