# Platform Spec Entries - MCP Tools E

Platform-specific entries for the platform-specific lane. Batch 156, file 2 of 3: MCP tool groups (notes, prototype-exemplar, readiness, retrieval-forgetting, review). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1740 MCP notes tools contract

What it does: Notes MCP tools - wiki-style note creation ([[wikilinks]] become note_links via the shared notes repository) and keyword search. Uses core `SUPERTAG_TEMPLATES` and `wikilinkParse`; calls `createNote` and `listNotes` from @learning-hub/db.

Repo placement: `apps/mcp/src/tools/notes.ts` (40 lines).

Rules:

- Wikilinks parse via core `wikilinkParse` and persist as note_links through the shared repo.
- Supertag templates come from core `SUPERTAG_TEMPLATES`.
- Create/list via the shared notes repository.

Acceptance:

- [x] Note creation with wikilink parsing through core plus repo
- [x] Keyword search via shared repo

Baseline: Implemented. Notes MCP tools shipped.

Dependencies: notes repo PLAT-1687; notes core DISC-1135.

Notes: Wikilinks becoming note_links in the repo is what keeps the backlink graph intact from MCP-created notes.

### PLAT-1741 MCP prototype exemplar tools contract

What it does: Prototype and Exemplar Categorization MCP tools - exposes the pure categorization engines (the file cites Rosch 1975, Reed 1972, Nosofsky 1986 GCM, Ashby and Gott 1988 rules; Landauer and Bjork 1978 / Kang 2016 study planning, recorded descriptively) - the SAME engine calls the web handler makes, with the SAME result shapes (host-parity contract, verified by apps/web/tests/host-parity-prototype-exemplar.test.ts, recorded descriptively). No DB access.

Repo placement: `apps/mcp/src/tools/prototype-exemplar.ts` (205 lines).

Rules:

- Same engine calls and result shapes as the web handler.
- Parity verified by a dedicated host-parity test (recorded descriptively).
- No DB access: pure engine surface.

Acceptance:

- [x] Host-parity categorization engine exposure
- [x] Parity test referenced
- [x] No DB access

Baseline: Implemented. Prototype-exemplar MCP tools shipped.

Dependencies: prototype-exemplar core PLAT-1651 and repo DISC-1174.

Notes: A named parity test per engine is the strongest parity evidence in the tool set.

### PLAT-1742 MCP readiness tools contract

What it does: MCP exam readiness tools. Read-only, and the same pipeline as GET /api/readiness and the CLI, via `listReadinessExams` and `runReadiness` from @learning-hub/db. Every result carries `assumptions`: the figures are model estimates, not validated exam scores, and the review scenario is hypothetical.

Repo placement: `apps/mcp/src/tools/readiness.ts` (37 lines).

Rules:

- Read-only; same pipeline as API and CLI.
- Every result carries `assumptions` with the model-estimate framing.

Acceptance:

- [x] Shared readiness pipeline via repo functions
- [x] Assumptions carried on every result

Baseline: Implemented. Readiness MCP tools shipped.

Dependencies: readiness repo DISC-1177.

Notes: Same estimates-not-scores honesty rule as the exam-prep tool DISC-1226.

### PLAT-1743 MCP retrieval forgetting tools contract

What it does: Retrieval-induced forgetting guard MCP tools. Same repository functions as the web handler and the CLI `rif` command. Basis recorded descriptively: Anderson, Bjork and Bjork (1994) - practising some items under a shared cue suppresses similar unpractised ones. Risk is a heuristic from card wording and review history; agents should present it as a prompt to check, not a measurement. Cards, schedules and reviews are never written (only audit summaries and dismissals).

Repo placement: `apps/mcp/src/tools/retrieval-forgetting.ts` (80 lines).

Rules:

- Same repo functions as web handler and CLI `rif`.
- Risk presented as a prompt to check, not a measurement.
- Never writes cards, schedules or reviews; only audit summaries and dismissals.

Acceptance:

- [x] Repo-shared RIF guard tools
- [x] Heuristic framing rule recorded
- [x] Write scope limited to summaries and dismissals

Baseline: Implemented. Retrieval-forgetting MCP tools shipped.

Dependencies: retrieval-forgetting repo DISC-1181.

Notes: The write scope mirrors the repo's own contract exactly.

### PLAT-1744 MCP review tools contract

What it does: Review MCP tools - the canonical grading path (executeReview) and the shared review statistics. All FSRS/XP/mastery writes go through packages/db review-service (the file's "Hard Rule #7" citation, recorded descriptively); stats come from repos/stats. Errors typed from the db layer (`CardNotFoundError` and friends).

Repo placement: `apps/mcp/src/tools/review.ts` (69 lines).

Rules:

- Grading goes through executeReview in review-service only.
- FSRS, XP and mastery writes never happen in the tool itself.
- Stats come from repos/stats.
- Typed errors from the db layer surface to the agent.

Acceptance:

- [x] Grading via executeReview only
- [x] Stats via repos/stats
- [x] No direct FSRS/XP/mastery writes in the tool

Baseline: Implemented. Review MCP tools shipped.

Dependencies: review-service PLAT-1496 (executeReview); stats repo PLAT-1696.

Notes: This is the single most sensitive MCP surface (it writes review history), and the delegation to review-service is what keeps it canonical.

---

_Batch 156, file 2 of 3. Entries PLAT-1740 through PLAT-1744. Sources: apps/mcp/src/tools heads (notes.ts, prototype-exemplar.ts, readiness.ts, retrieval-forgetting.ts, review.ts), 2026-11-29._
