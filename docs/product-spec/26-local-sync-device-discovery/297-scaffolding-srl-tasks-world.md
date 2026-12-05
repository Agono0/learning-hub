# Local Sync Spec Entries - Scaffolding SRL Tasks World

**Status:** reachable - `packages/core/src/scaffolding/worked-example-engine.ts` exists and the import graph reaches it; `packages/core/tests/worked-example-engine.test.ts` imports it; not driven in a browser.

Local-sync and device-discovery entries for the local-sync lane. Batch 169, file 3 of 3: worked examples, self-regulated learning, tasks internals, and the TMR/world leftovers. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1331 Worked example engine contract

What it does: Cognitive Load Theory and Worked-Example Fading Engine. Implements (header, recorded descriptively): Cognitive Load Theory (Sweller 1988, 2010; Paas and van Merriënboer 1994) with intrinsic load (element interactivity), extraneous load (split-attention and unguided search penalty), germane load (sub-goal labeling and self-explanation schema acquisition), and working-memory capacity overload modeling (about 4 chunks, Cowan 2001).

Repo placement: `packages/core/src/scaffolding/worked-example-engine.ts` (702 lines).

Rules:

- Three load kinds modeled separately (intrinsic, extraneous, germane).
- Working-memory overload modeled against the recorded capacity.

Acceptance:

- [x] CLT-based fading engine with load modeling

Baseline: Implemented. Worked example engine shipped.

Dependencies: PLAT-1784 WorkedExampleStudio contract (the display); scaffolding route PLAT-1498.

Cross-references: DISC-747 pins the test file.

Notes: This is the server-side engine the studio's snapshot protocol drives.

### DISC-1332 Self regulated learning engine contract

What it does: Self-Regulated Learning (SRL) and Metacognitive Matrix Engine. Grounded in recorded citations (descriptive): Zimmerman 2000/2002 tripartite cyclical model - Forethought, Performance/Volitional Control, Self-Reflection. Zod-validated.

Repo placement: `packages/core/src/srl/self-regulated-learning-engine.ts` (645 lines).

Rules:

- Cyclical three-phase model: forethought, performance, self-reflection.
- Zod validation on the engine's data shapes.

Acceptance:

- [x] Cyclical SRL engine with schema validation

Baseline: Implemented. SRL engine shipped.

Dependencies: SRL studio/route entries.

Cross-references: DISC-699 pins the test file.

Notes: The cycle is the contract: engines never skip straight to reflection.

### DISC-1333 Tasks short syntax contract

What it does: The tasks short-syntax parser (the file cites S3-09, recorded descriptively): SP's add-task-bar grammar. One input line parses into a task draft: #tag, +project, time estimates (10m, 1h, 1h30m), due dates (@today, @tom, @2026-12-24, @+3), repeats (@every 1w, @every d), priorities (p1..p3), deadlines (!2026-12-31), all mixed with free title text. Quoting with "..." protects text from tokenization.

Repo placement: `packages/core/src/tasks/short-syntax.ts` (368 lines).

Rules:

- Full token grammar as recorded: tags, projects, estimates, dues, repeats, priorities, deadlines.
- Quoted text is never tokenized.

Acceptance:

- [x] Complete add-task-bar grammar with quote protection

Baseline: Implemented. Tasks short syntax shipped.

Dependencies: tasks core repository DISC-529 (what drafts become).

Notes: The grammar table here is the authoritative list of what the add-task bar understands.

### DISC-1334 Tasks time tracking and wontdo contract

What it does: Two task-state modules. time-tracking.ts (136 lines; the file cites S3-10, recorded descriptively): SP's per-task time model in two pure layers - the per-day map on the task (timeSpentOnDay, the display truth: day to ms worked) and the append-only session log (task_time_logs, one row per tracked session with a source of manual/focus/idle). wontdo.ts (54 lines; cites S3-66, recorded descriptively): the explicit "I'm not doing this" state - a won't-do task is written off, not deleted: it leaves every count and list (Today, overdue, project totals) while keeping its history for archive/trash and a later change of heart (reopenTask clears it). The module is the count-exclusion authority.

Repo placement: `packages/core/src/tasks/time-tracking.ts`, `packages/core/src/tasks/wontdo.ts`.

Rules:

- Display reads the per-day map; history lives in the append-only log.
- Session sources: manual, focus, idle.
- Won't-do excludes from every count while preserving history; reopen restores.

Acceptance:

- [x] Two-layer time model with sourced session log
- [x] Won't-do exclusion authority with reopen path

Baseline: Implemented. Tasks time tracking and won't-do shipped.

Dependencies: DISC-529 SP tasks core repository contract; tasks migrations (task_time_logs).

Notes: Won't-do as exclusion-authority means no caller can invent its own "not doing this" semantics.

### DISC-1335 TMR neuro acoustic and world procedural contract

What it does: Two modules. tmr/neuro-acoustic.ts (145 lines): Neuro-Acoustic Sleep Consolidation and Slow-Wave Oscillation Coupling - models slow-wave sleep delta rhythm oscillations (0.5-2 Hz), acoustic pink-noise 1/f spectral densities, and sub-arousal earcon delivery for hippocampal-to-neocortical memory consolidation (Ngo et al. 2013; Rasch and Born 2013, citations recorded descriptively). world/procedural.ts (162 lines): procedural low-poly 3D geometry definitions and palette configurations - vertex layouts, color schemes and transform hierarchies used by the Three.js canvas renderer across Web, Desktop and Android (ColorPalette with grass1 and friends).

Repo placement: `packages/core/src/tmr/neuro-acoustic.ts`, `packages/core/src/world/procedural.ts`.

Rules:

- TMR: delta band 0.5-2 Hz, pink-noise 1/f, sub-arousal delivery.
- World: pure geometry/palette data consumed by the renderer on all three platforms.

Acceptance:

- [x] Recorded neuro-acoustic model parameters
- [x] Cross-platform procedural world definitions

Baseline: Implemented. TMR neuro-acoustic and world procedural shipped.

Dependencies: TMR vein entries; arena-3d DISC-1315 (the decorative renderer family).

Notes: With these two, the core second pass closes: every packages/core/src subdirectory file is specced.

---

_Batch 169, file 3 of 3. Entries DISC-1331 through DISC-1335. Sources: packages/core/src heads (scaffolding/worked-example-engine.ts, srl/self-regulated-learning-engine.ts, tasks/short-syntax.ts, time-tracking.ts, wontdo.ts, tmr/neuro-acoustic.ts, world/procedural.ts), 2026-11-29._
