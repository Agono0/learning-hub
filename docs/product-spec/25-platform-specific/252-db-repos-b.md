# Platform Spec Entries - DB Repositories B

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 146, file 3 of 3: packages/db repositories (canvas, cards, circadian, cognitive-telemetry, cognitive-trials). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1670 Canvas repository contract

What it does: Canvas and chat-sessions repository - spatial infinite canvas boards (items plus edges) and AI multi-turn dialogue transcripts (tutor, feynman, council, brainwrite) with hint tracking. Uses `pendingTombstone` from the sync module for soft-delete semantics and `rowLimit` for bounded reads.

Repo placement: `packages/db/src/repos/canvas.ts` (281 lines).

Rules:

- Boards persist items plus edges.
- Dialogue transcripts cover tutor, feynman, council and brainwrite modes, with hint tracking.
- Soft deletes go through `pendingTombstone` from the sync module.
- Reads bounded by `rowLimit`.

Acceptance:

- [x] Canvas boards persist items and edges
- [x] AI transcripts persist for tutor/feynman/council/brainwrite with hint tracking
- [x] Soft deletes via `pendingTombstone`
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Canvas repository shipped in packages/db.

Dependencies: sync tombstone convention DISC-790 (sync module); canvas route surfaces.

Notes: Hint tracking on transcripts is what lets surfaces report how much help a dialogue used.

### PLAT-1671 Cards repository contract

What it does: Cards and decks repository - deck creation, AI-free basic card generation ("Q:/A:" pairs, "front :: back", "front | back"), and the read-only card and review-event projections the cognitive tools share (weakness radar, sleep TMR planner, pretest protocol). One definition, every host: the MCP server previously carried verbatim copies of the deck upsert, the basic-card parser and the cognitive card projections, and the copies had drifted - they now live here once.

Repo placement: `packages/db/src/repos/cards.ts` (183 lines).

Rules:

- Basic card generation is AI-free and accepts exactly three pair syntaxes: "Q:/A:", "front :: back", "front | back".
- Cognitive projections (weakness radar, TMR planner, pretest protocol) are read-only and shared from this one definition.
- Deck upsert and the basic-card parser have a single home here; hosts (web handlers, headless server, MCP tools) consume them, never re-implement.

Acceptance:

- [x] Deck creation and AI-free basic card parsing for the three documented syntaxes
- [x] Read-only projections shared by weakness radar, TMR planner and pretest protocol
- [x] Single definition consumed by every host (drift removed)

Baseline: Implemented. Cards repository shipped in packages/db.

Dependencies: cards core PLAT-1586; weakness radar PLAT-1664, TMR PLAT-1661 and pretesting PLAT-1649 as projection consumers.

Cross-references: DISC-797 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The "one definition, every host" note is the repo's own record of why these projections centralized here, recorded descriptively.

### PLAT-1672 Circadian repository contract

What it does: Circadian and passive learning DB repository. Imports TMR types and the earcon generator from core (`generateTmrEarcon`, `BinauralMode`) and persists circadian and passive-learning state with bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/circadian.ts` (171 lines).

Rules:

- TMR earcon generation comes from core (`generateTmrEarcon`); the repo persists and queries, it does not re-implement generation.
- `BinauralMode` typing is shared from core.
- Reads bounded by `rowLimit`.

Acceptance:

- [x] Circadian/passive-learning persistence with bounded reads
- [x] TMR earcon generation sourced from core, not duplicated
- [x] `BinauralMode` type shared from core

Baseline: Implemented. Circadian repository shipped in packages/db.

Dependencies: TMR engine PLAT-1661 and circadian domain DISC-1096 (core).

Cross-references: DISC-798 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Core-computes, repo-persists is the standing split; this repo is a clean instance.

### PLAT-1673 Cognitive telemetry repository contract

What it does: Real-time cognitive load telemetry DB repository. Persists and queries `cognitiveTelemetryEvents` rows with bounded, ordered reads (descending by time) via drizzle.

Repo placement: `packages/db/src/repos/cognitive-telemetry.ts` (65 lines).

Rules:

- Persistence target is the `cognitiveTelemetryEvents` schema table.
- Reads bounded by `rowLimit`.
- Small, single-purpose repository (65 lines).

Acceptance:

- [x] Telemetry events persist to `cognitiveTelemetryEvents`
- [x] Bounded ordered reads via `rowLimit` and drizzle ordering

Baseline: Implemented. Cognitive telemetry repository shipped in packages/db.

Dependencies: cognitive-load engine DISC-1097 (core); schema table in packages/db schema PLAT-1606.

Cross-references: DISC-799 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Deliberately small surface: write events, read recent events.

### PLAT-1674 Cognitive trials repository contract

What it does: Cognitive-trials repository - the shared read-only queries that turn raw `revlog` history into the trial shapes the metacognition engines consume (calibration profile, hypercorrection crucible). One definition, every host: web handlers, the headless server and MCP tools previously each re-implemented these queries and mappings, and the copies had drifted - only the web handlers excluded undone reviews, so a review the user undid still counted everywhere else. Undone-review exclusion is now defined once here.

Repo placement: `packages/db/src/repos/cognitive-trials.ts` (105 lines).

Rules:

- Read-only trial projections over raw `revlog`.
- Consumers: calibration profile and hypercorrection crucible metacognition engines.
- Undone reviews are excluded - defined once here for every host.
- Single shared definition; hosts consume, never re-implement.

Acceptance:

- [x] Trial projections over `revlog` shared across web handlers, headless server and MCP tools
- [x] Undone reviews excluded in the one shared definition
- [x] Calibration profile and hypercorrection crucible consume these shapes

Baseline: Implemented. Cognitive trials repository shipped in packages/db.

Dependencies: metacognition DISC-1130 (core engine consumer); `revlog` schema PLAT-624.

Cross-references: DISC-800 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The drift record (only web excluded undone reviews) is the repo's own history note, recorded descriptively - it is why the projection centralized.

---

_Batch 146, file 3 of 3. Entries PLAT-1670 through PLAT-1674. Sources: packages/db/src/repos heads (canvas.ts, cards.ts, circadian.ts, cognitive-telemetry.ts, cognitive-trials.ts), 2026-11-29._
