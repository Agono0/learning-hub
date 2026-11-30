# Database repositories: focus extras, 3D palaces, physio, power tools, prototype sessions

Grounded in `packages/db/src/repos/{focus-extras,palace3d,physio,power-tools,prototype-exemplar}.ts` (headers and interfaces read this session).

### DISC-424 Focus extras repository

- **What it does:** repos/focus-extras.ts stores the distraction blocklist and structured routines: morning/evening rituals built from time-boxed steps.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Rules:**
  - Blocklist entries carry a `kind` from the closed set app, website, habit; the kind drives which enforcement surface consumes the entry, so free-form kinds are rejected.
  - The blocklist feeds the seeded distraction defaults (DISC-377/378); user additions and seed rows live in the same table with the same shape.
  - Routines are structured: a routine row owns ordered `routine_steps`, each with a name, optional `minutes` time box, and an explicit `order`; steps are not a comma-separated text field.
  - Steps read back in stored order (ascending `order`), and reordering is a write of new order values, never a client-side sort of unordered data.
  - Deletes across blocklist, routines, and steps register `pendingTombstone` rows; routine deletion cascades to its steps inside one transaction.
  - Multi-row writes (routine plus steps) run in one `withTransaction`.
- **Acceptance:**
  - [ ] A routine with 5 steps reads back in the exact stored order.
  - [ ] A blocklist entry with kind 'game' is rejected.
  - [ ] Deleting a routine removes its steps atomically and syncs the deletion.
- **Baseline:** [x] Implemented: `packages/db/src/repos/focus-extras.ts` shipped.
- **Dependencies:** DISC-358, DISC-374, DISC-393 (the focus sessions these support).
- **Notes:** The `habit` kind lets the blocklist name patterns, not just software; enforcement interprets it as a reminder-level block.

### DISC-425 3D spatial palace repository

- **What it does:** repos/palace3d.ts persists the 3D spatial memory palace scenes: the environment, camera start, walk path, and spatial loci that render a palace as a navigable space.
- **Repo placement:** `packages/db/src/repos/palace3d.ts`.
- **Rules:**
  - One scene per palace: `upsertPalace3dScene` keys on `palaceId`, so re-saving a scene updates it rather than stacking scenes.
  - The scene carries `environmentArchetype`, an optional `cameraStartPos` (x, y, z plus pitch and yaw), an optional `walkPath` of 3D points, the `spatialLoci` list (core's `SpatialLocus` type), and an `audioPanningEnabled` flag.
  - Spatial loci come from core's type; the repo stores them as structured data, never serialized ad hoc per host.
  - The 3D scene links to the same palace the 2D loci live on (`palaces` / `palaceItems`); a palace can have both, and the 3D scene does not replace the classic item list.
  - Camera and path data are render hints, not learning data: losing them degrades the view, never the loci.
- **Acceptance:**
  - [ ] Saving a scene twice for one palace leaves exactly one scene row.
  - [ ] A scene round-trips camera pitch/yaw and every walk-path point.
  - [ ] A palace with both 2D items and a 3D scene serves both without conflict.
- **Baseline:** [x] Implemented: `packages/db/src/repos/palace3d.ts` shipped.
- **Dependencies:** DISC-400 (the classic palace model), DISC-374.
- **Notes:** Audio panning is a per-scene preference because it depends on the environment, not a global setting.

### DISC-426 Physiology repository

- **What it does:** repos/physio.ts tracks sleep, exercise, caffeine, and arousal against retention and consolidation curves (Walker 2017; Stickgold 2005), with all interpretation computed in core.
- **Repo placement:** `packages/db/src/repos/physio.ts`.
- **Rules:**
  - Logs are one row per date, upserted: sleep hours and quality, exercise minutes, caffeine, and arousal fields update in place for the day.
  - All advice comes from core functions: `caffeineCutoffAdvice`, `exerciseNudge`, `sleepVsRetention`, and `yerkesDodsonZone`; the repo stores measurements, never advice text.
  - The retention mapping consumes core's `SleepRetentionDay` shape; day boundaries use core's `dayKey`.
  - All log fields are nullable: a day with only sleep logged is a valid row, and absent fields mean "not recorded", never zero.
  - Advice rendered next to a log must be recomputed from the row at display time, so a core update changes advice everywhere at once.
  - Reads apply `rowLimit` and order newest first.
- **Acceptance:**
  - [ ] Two logs for one date leave one row with the merged fields.
  - [ ] A row with only caffeine recorded reads back with null sleep fields, not zeros.
  - [ ] The Yerkes-Dodson zone shown for a row matches core's function of that row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/physio.ts` shipped.
- **Dependencies:** DISC-369; DISC-389 (retention data the curves join against).
- **Notes:** Null-means-not-recorded is what keeps averages honest; a zero would be a measurement.

### DISC-427 Power tools: quick captures and card embeddings

- **What it does:** repos/power-tools.ts covers Milestone 12's power tools: quick captures (inbox thoughts and external references) and card vector embeddings with similarity search.
- **Repo placement:** `packages/db/src/repos/power-tools.ts`.
- **Rules:**
  - A quick capture stores text, optional source URL and title, optional tags, a `processed` flag, and its timestamp; unprocessed captures are the inbox, and processing flips the flag rather than deleting the row.
  - Capture processing (turning one into a card, note, or task) is a separate write that consumes the capture; the capture row stays as the record of where the item came from.
  - Card embeddings persist in `cardEmbeddings` alongside the general `embeddings` table; similarity search computes core's `cosineSimilarity` over stored vectors, never a repo-local metric.
  - Embedding rows key to card ids; a card edit invalidates its embedding rather than silently searching stale vectors.
  - Deletes across captures and embeddings register `pendingTombstone` rows.
  - Similarity queries apply `rowLimit` to candidate sets before scoring.
- **Acceptance:**
  - [ ] Processing a capture flips `processed` and leaves the row intact.
  - [ ] Similarity ordering for a query vector matches core's cosine similarity exactly.
  - [ ] Editing a card's text marks its embedding stale (invalidation path exists).
  - [ ] A deleted capture stays deleted after sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/power-tools.ts` shipped.
- **Dependencies:** PLAT-960 (the engine producing vectors), DISC-358, DISC-369.
- **Notes:** The processed-flag design keeps provenance: every inbox item remains traceable to its raw text.

### DISC-428 Prototype-exemplar session ledger

- **What it does:** repos/prototype-exemplar.ts is the append-only session ledger for the prototype/exemplar categorization engine, shared by web, headless server, and CLI, with append-only behavior guarded by a dedicated test.
- **Repo placement:** `packages/db/src/repos/prototype-exemplar.ts`.
- **Rules:**
  - The table is append-only (rule 8), guarded by `packages/db/tests/rules-guard.test.ts`: a completed session is a completed event, with no update, no delete, and no resume path; "start new" is the only forward action, matching the engine's own session model.
  - Submissions validate against core's `categorizationSubmissionSchema` and evaluations against `categorizationEvaluationSchema` at the repo boundary; JSON columns are typed in core, not cast in the repo.
  - One definition, every host: save, list, and stats queries live here so the History section, the dashboard widget, and the hosts agree on the same facts.
  - Stats are computed from the ledger, not stored as aggregates; the guard test fails any future update/delete path.
  - Day scoping uses core's `dayKey`; list reads apply `rowLimit` and order newest first.
- **Acceptance:**
  - [ ] The rules-guard test fails if an update or delete path is added to the table.
  - [ ] A submission failing the core schema never reaches the database.
  - [ ] All three hosts render identical session history for the same database.
- **Baseline:** [x] Implemented: `packages/db/src/repos/prototype-exemplar.ts` shipped with the guard test.
- **Dependencies:** DISC-374, DISC-369; DISC-398 (the same stats-from-history doctrine).
- **Notes:** The no-resume rule is a modeling choice: partial sessions are abandoned, not paused; do not add a resume flag without an engine change.
