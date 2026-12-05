# Device & Sync Spec Entries - DB Repositories E

**Status:** reachable - `packages/db/src/repos/focus-lock.ts` exists and the import graph reaches it; `packages/db/tests/fsrs-repo.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 147, file 3 of 3: packages/db repositories (focus-lock, fsrs, gkt, goals, guilds). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1166 Focus lock repository contract

What it does: Max Focus Mode repository. Coordinates active session state, commitment-lock early exits with a mandatory 60-second cooldown and reflection, allowlists, and companion extension bridge pairing. The largest repository in the set at 1,084 lines. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/focus-lock.ts` (1,084 lines).

Rules:

- Commitment-lock early exits require a mandatory 60-second cooldown and a reflection before the session can end early.
- Active session state, allowlists and extension bridge pairing all persist here.
- Reads bounded by `rowLimit`.

Acceptance:

- [x] Active session state, allowlists and bridge pairing persist
- [x] Early exit enforces 60-second cooldown plus mandatory reflection
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Max Focus Mode repository shipped in packages/db.

Dependencies: focus-lock core DISC-1115; companion extension bridge family PLAT-1436.

Cross-references: DISC-511 pins the test file.

Notes: The cooldown-plus-reflection pair is the friction that gives the commitment lock its meaning.

### DISC-1167 FSRS repository contract

What it does: FSRS-6 optimization, evaluation, rescheduling and append-only Undo repository - shared across web handlers, MCP tools, CLI and the headless server. Uses core helpers (`buildSession`, `evaluateFsrsWeights`) for the math.

Repo placement: `packages/db/src/repos/fsrs.ts` (482 lines).

Rules:

- Covers FSRS-6 optimization, evaluation, rescheduling and undo.
- Undo is append-only.
- Shared by web handlers, MCP tools, CLI and headless server - one definition.
- Math (session building, weight evaluation) comes from core.

Acceptance:

- [x] FSRS-6 optimization, evaluation, rescheduling and undo implemented
- [x] Undo append-only
- [x] Single definition shared by all four host kinds
- [x] Core helpers used for the math

Baseline: Implemented. FSRS repository shipped in packages/db.

Dependencies: fsrs core PLAT-1577 and fsrs-optimizer PLAT-1578.

Notes: Same "one definition, every host" pattern as cards and cognitive-trials; the append-only undo matches the house rule on history tables.

### DISC-1168 GKT repository contract

What it does: Graph Knowledge Tracing (GKT) DB repository. Persists the concept DAG (`conceptDagNodes`, `conceptDagEdges`) and uses core's `edgesWithinNodes` for graph queries, with multi-row writes through `withTransaction`.

Repo placement: `packages/db/src/repos/gkt.ts` (150 lines).

Rules:

- Concept DAG persists as nodes plus edges tables.
- Graph traversal helpers (`edgesWithinNodes`) come from core.
- Multi-row writes are transactional.

Acceptance:

- [x] Concept DAG nodes and edges persist
- [x] `edgesWithinNodes` from core used for graph queries
- [x] Transactional multi-row writes

Baseline: Implemented. GKT repository shipped in packages/db.

Dependencies: GKT engine DISC-1123 (core); knowledge-graph engine PLAT-1643 for the graph side.

Notes: The DAG is the structural input GKT traces over.

### DISC-1169 Goals repository contract

What it does: Goals repository - WOOP goal setting (the header cites Oettingen 2014, Rethinking Positive Thinking), structured implementation intentions (Gollwitzer and Sheeran 2006, d = 0.65, recorded descriptively), if-then distraction planning, and goal-quote bindings. Soft deletes via `pendingTombstone`, bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/goals.ts` (295 lines).

Rules:

- WOOP structure (Wish, Outcome, Obstacle, Plan) is the goal-setting shape.
- Implementation intentions are structured if-then plans, including distraction planning.
- Goals can bind quotes.
- Soft deletes via `pendingTombstone`; bounded reads via `rowLimit`.

Acceptance:

- [x] WOOP goals, implementation intentions and if-then distraction plans persist
- [x] Goal-quote bindings supported
- [x] Soft deletes and bounded reads per convention
- [x] Research citations recorded descriptively

Baseline: Implemented. Goals repository shipped in packages/db.

Dependencies: implementation-intentions core PLAT-1634; quotes PLAT-1652 for the bound quotes.

Cross-references: Duplicate of PLAT-1306 (canonical) for the same subject.

Notes: The d = 0.65 effect-size citation is the repo's own framework note, recorded descriptively.

### DISC-1170 Guilds repository contract

What it does: Guilds repository covering three Milestone-14 families (the milestone label is the file's own note, recorded descriptively): Study Guilds and clan member progression, the 30-tier seasonal motivation pass, and 1v1 review duel match records. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/guilds.ts` (281 lines).

Rules:

- Three persisted families: guilds with member progression, a 30-tier seasonal pass, duel match records.
- The seasonal pass has exactly 30 tiers.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Guild and clan member progression persists
- [x] 30-tier seasonal motivation pass persists
- [x] 1v1 review duel match records persist
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Guilds repository shipped in packages/db.

Dependencies: guilds engine DISC-1124 (core); arena/duel surfaces.

Cross-references: DISC-512 pins the test file.

Notes: Three social-motivation families share one repo file; the 30-tier bound is the exact pass size.

---

_Batch 147, file 3 of 3. Entries DISC-1166 through DISC-1170. Sources: packages/db/src/repos heads (focus-lock.ts, fsrs.ts, gkt.ts, goals.ts, guilds.ts), 2026-11-29._
