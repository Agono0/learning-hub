# Core test contracts: blueprint engine

Grounded in `packages/core/tests/{blueprint,blueprint-directory,blueprint-history,blueprint-node-source,boards}.test.ts` (read this session).

### DISC-583 Blueprint engine contract

- **What it does:** tests/blueprint.test.ts (713 lines) pins the blueprint engine: limits, sample blueprints, sessions, phases, and the plugin conversion.
- **Repo placement:** `packages/core/tests/blueprint.test.ts` over `src/blueprint.ts`.
- **Rules:**
  - `BLUEPRINT_LIMITS` bounds blueprint size and structure; `SAMPLE_BLUEPRINTS` ships validated examples.
  - Sessions move through phases: `completePhase` and `canFinish` enforce the phase order; `abortSession` cleans up honestly.
  - `blueprintToPlugin` converts a finished blueprint into an installable plugin shape; the conversion is pinned.
  - A blueprint that fails validation cannot start a session.
- **Acceptance:**
  - [ ] Phases cannot be skipped.
  - [ ] A finished blueprint converts to a plugin.
  - [ ] An invalid blueprint refuses to start.
- **Baseline:** [x] Implemented: `packages/core/tests/blueprint.test.ts` shipped.
- **Dependencies:** PLAT-1117 (blueprint studio).
- **Notes:** Blueprints are user-built study structures; the phase machine is what keeps a half-built one from being usable.

### DISC-584 Blueprint directory contract

- **What it does:** tests/blueprint-directory.test.ts (227 lines) pins the blueprint directory: limits, boot behavior, and directory reads over file sources.
- **Repo placement:** `packages/core/tests/blueprint-directory.test.ts`.
- **Rules:**
  - `DIRECTORY_LIMITS` bounds the directory (count and size); `readBlueprintDirectory` enumerates available blueprints from a `BlueprintFileSource`.
  - `bootBlueprints` initializes the directory state; `resetBlueprintCounters` restores counters deterministically.
  - Directory reads validate each blueprint; an invalid file is skipped with a report, not loaded.
  - The file source abstraction keeps the engine storage-agnostic (DISC-585).
- **Acceptance:**
  - [ ] An invalid blueprint file is skipped with a report.
  - [ ] Directory limits refuse over-limit sets.
- **Baseline:** [x] Implemented: `packages/core/tests/blueprint-directory.test.ts` shipped.
- **Dependencies:** DISC-583.
- **Notes:** Skip-with-report on directory reads is the same doctrine as Anki import: bad content never blocks good content.

### DISC-585 Blueprint node source contract

- **What it does:** tests/blueprint-node-source.test.ts (224 lines) pins the Node file source: directory resolution, containment, and the environment override.
- **Repo placement:** `packages/core/tests/blueprint-node-source.test.ts`.
- **Rules:**
  - `resolveBlueprintDir` resolves the blueprint directory, honoring the `BLUEPRINTS_DIR_ENV` override.
  - `isInside` is the containment check: a blueprint path must resolve inside the blueprint directory; traversal attempts refuse.
  - `createNodeBlueprintSource` builds the Node-backed source; reads go through the containment check.
  - Symlink and `..` tricks are covered by the suite; containment is real, not string-prefix.
- **Acceptance:**
  - [ ] A traversal path refuses.
  - [ ] The env override resolves.
  - [ ] A legitimate file inside the directory reads.
- **Baseline:** [x] Implemented: `packages/core/tests/blueprint-node-source.test.ts` shipped.
- **Dependencies:** DISC-584; path-safety doctrine (PLAT-938 family).
- **Notes:** Directory containment is the file-side of SSRF discipline; same attacker, different protocol.

### DISC-586 Blueprint history contract

- **What it does:** tests/blueprint-history.test.ts (278 lines) pins blueprint history and installation limits: `MAX_HISTORY_ENTRIES`, `MAX_INSTALLED_BLUEPRINTS`, `MAX_STORED_CHARS`.
- **Repo placement:** `packages/core/tests/blueprint-history.test.ts`.
- **Rules:**
  - `addToHistory` appends within `MAX_HISTORY_ENTRIES`; overflow evicts oldest, never blocks.
  - Installed blueprints cap at `MAX_INSTALLED_BLUEPRINTS`; the cap refuses with a typed error.
  - `MAX_STORED_CHARS` bounds stored text; oversized content refuses rather than bloating storage.
  - `completePhase` history integration records progress events in order.
- **Acceptance:**
  - [ ] History evicts oldest at the cap.
  - [ ] Install cap refuses with the typed error.
  - [ ] Oversize content refuses.
- **Baseline:** [x] Implemented: `packages/core/tests/blueprint-history.test.ts` shipped.
- **Dependencies:** DISC-583, DISC-584.
- **Notes:** Bounded history keeps the blueprint feature from becoming an unbounded storage sink on the device.

### DISC-587 Boards engine contract

- **What it does:** tests/boards.test.ts (247 lines) pins the boards engine (S3-24): rule chips, the Kanban and Eisenhower built-ins, board building, and the drag-applies-rule patch.
- **Repo placement:** `packages/core/tests/boards.test.ts` over `src/boards.ts`.
- **Rules:**
  - Rule chips define columns; the Kanban and Eisenhower boards are built-ins expressed as chips, not special code.
  - Board building is first-match: a task lands in the first column whose rule matches, and appears exactly once per board.
  - `applyChip` applies a drag as a rule patch: immutable (returns a new task), zod-validated, and a won't-do state is never silently cleared by a move.
  - Chip evaluation is deterministic; the same task set builds the same board.
- **Acceptance:**
  - [ ] A task appears in exactly one column.
  - [ ] A drag produces a validated patch.
  - [ ] Moving a won't-do task does not silently clear that state.
- **Baseline:** [x] Implemented: `packages/core/tests/boards.test.ts` shipped.
- **Dependencies:** DISC-529 (SP tasks), PLAT-983 (zod boundary).
- **Cross-references:** Test-side pair of PLAT-1604 (canonical implementation entry).
- **Notes:** Rules-as-chips means user boards and built-ins share one evaluation engine; the won't-do guard is the pinned example of a business rule surviving UI gestures.
