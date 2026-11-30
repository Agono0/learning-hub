# Device & Sync Spec Entries - DB Repositories I

Device-sync lane entries for local-sync and device-discovery concerns. Batch 149, file 1 of 3: packages/db repositories (palace3d, physio, power-tools, prototype-exemplar, quests). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1171 Palace3d repository contract

What it does: 3D Spatial Memory Palace DB repository. Persists over `palace3dScenes`, `palaceItems` and `palaces` schema tables, with `SpatialLocus` typing from core.

Repo placement: `packages/db/src/repos/palace3d.ts` (84 lines).

Rules:

- Three persistence targets: `palace3dScenes`, `palaceItems`, `palaces`.
- `SpatialLocus` typing sourced from core.

Acceptance:

- [x] 3D palace scenes, items and palaces persist
- [x] Core `SpatialLocus` typing used

Baseline: Implemented. Palace3d repository shipped in packages/db.

Dependencies: spatial engine DISC-1149 (core); memory repo PLAT-1686 for the 2D palace variant.

Notes: Small persistence surface for the 3D palace; layout math stays in the core spatial engine.

### DISC-1172 Physio repository contract

What it does: Physiology repository - sleep, exercise, caffeine and arousal tracking mapped against retention and memory consolidation curves (the header cites Walker 2017 and Stickgold 2005, recorded descriptively). Uses core helpers such as `caffeineCutoffAdvice` and bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/physio.ts` (187 lines).

Rules:

- Tracks sleep, exercise, caffeine and arousal.
- Mapping against retention/consolidation is via core helpers (`caffeineCutoffAdvice` and friends).
- Bounded reads via `rowLimit`.
- Research citations recorded descriptively.

Acceptance:

- [x] Sleep, exercise, caffeine and arousal tracking persist
- [x] Core advice helpers used for the retention mapping
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Physio repository shipped in packages/db.

Dependencies: physio core PLAT-1645; `physio_log` table PLAT-627.

Notes: Core computes the advice; the repo records the measurements.

### DISC-1173 Power tools repository contract

What it does: Power Tools repository covering two Milestone-12 families (the milestone label is the file's own note, recorded descriptively): Quick Captures (inbox thoughts, external references) and card vector embeddings with similarity search. Similarity math uses core `cosineSimilarity` from the embeddings module. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/power-tools.ts` (428 lines).

Rules:

- Two families: quick captures and card embeddings with similarity search.
- Similarity ranking via core `cosineSimilarity`.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Quick captures persist
- [x] Card embeddings persist with similarity search
- [x] Core `cosineSimilarity` used; bounded reads

Baseline: Implemented. Power tools repository shipped in packages/db.

Dependencies: embeddings core PLAT-1623; quick-capture surfaces.

Cross-references: Duplicate of DISC-818 (canonical) for the same repository; DISC-519 covers the test file.

Notes: Embedding search is local: vectors live in the database and similarity is computed with the core helper, no external service.

### DISC-1174 Prototype exemplar repository contract

What it does: Prototype and Exemplar repository - the append-only session ledger shared by every host (web handler, headless server, CLI). One definition, every host: save/list/stats queries live here so the web History section, the dashboard widget and the hosts agree on the same facts. The table is append-only (the file cites rule 8, guarded by `packages/db/tests/rules-guard.test.ts`, recorded descriptively): a completed session is a completed event.

Repo placement: `packages/db/src/repos/prototype-exemplar.ts` (210 lines).

Rules:

- Session ledger is append-only: completed sessions are immutable events.
- One save/list/stats definition shared by web handler, headless server and CLI.
- Append-only property is guarded by a test (`rules-guard.test.ts`), recorded descriptively.

Acceptance:

- [x] Append-only session ledger
- [x] Shared save/list/stats across all hosts
- [x] Guard test referenced descriptively

Baseline: Implemented. Prototype-exemplar repository shipped in packages/db.

Dependencies: prototype-exemplar core PLAT-1651.

Notes: Append-only ledgers make host disagreement impossible: there is nothing to update differently.

### DISC-1175 Quests repository contract

What it does: Quests and Achievements repository - daily 4-part quest loops, live multi-metric progress tracking, and unlock evaluations (the header cites Clear's immediate rewards and Ryan and Deci's SDT competence, recorded descriptively). Uses core `ACHIEVEMENTS` and `dayKey`.

Repo placement: `packages/db/src/repos/quests.ts` (445 lines).

Rules:

- Daily quest loop has exactly 4 parts.
- Progress tracking is live and multi-metric.
- Achievement definitions come from core `ACHIEVEMENTS`; day bucketing via core `dayKey`.
- Research citations recorded descriptively.

Acceptance:

- [x] Daily 4-part quest loops persist
- [x] Live multi-metric progress tracking
- [x] Core `ACHIEVEMENTS` and `dayKey` used

Baseline: Implemented. Quests repository shipped in packages/db.

Dependencies: quests core family; XP system PLAT-1582.

Notes: The 4-part daily loop is the exact quest shape surfaces render.

---

_Batch 149, file 1 of 3. Entries DISC-1171 through DISC-1175. Sources: packages/db/src/repos heads (palace3d.ts, physio.ts, power-tools.ts, prototype-exemplar.ts, quests.ts), 2026-11-29._
