# Platform Spec Entries - Core Modules U

Platform-specific entries for the platform-specific lane. Batch 144, file 3 of 3: five core modules, R range. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1655

What it does: Reciprocal teaching barrel. Re-exports the reciprocal-teaching engine from `reciprocal-engine`.

Repo placement: `packages/core/src/reciprocal-teaching/index.ts` (1-line barrel).

Rules:

- Barrel exports the reciprocal-teaching engine.

Acceptance:

- [x] `reciprocal-teaching/index.ts` re-exports `reciprocal-engine`

Baseline: Implemented. Reciprocal-teaching engine shipped in packages/core.

Dependencies: related tutoring-pattern modules (socratic-ladder and peer-instruction PLAT-1644 are sibling engines).

Notes: Thin barrel entry; engine internals live in `reciprocal-engine.ts`.

### PLAT-1656

What it does: Reminders domain logic - a calm, respectful reminder planner (the header cites Kahneman and Tversky attention science and Leroy 2009 on context switching, recorded descriptively). It protects cognitive load with: strict quiet hours that handle overnight wraps like 22:00 to 08:00; a strict daily cap (default 3, user-configurable); anti-nag deduplication (suppressed if the same kind was sent within 120 minutes or clicked today); and grounded triggers (spaced repetition due, streak saver, 50-minute focus break, curriculum nudge).

Repo placement: `packages/core/src/reminders/index.ts` (251 lines).

Rules:

- Pure, runtime-neutral domain logic.
- Quiet hours are strict and handle overnight wraps such as 22:00 -> 08:00.
- Daily cap default is 3 reminders, user-configurable.
- Anti-nag dedupe: suppress a reminder if the same kind was sent within 120 minutes or was clicked today.
- Trigger kinds are grounded: spaced repetition due, streak saver, 50-minute focus break, curriculum nudge.
- Zod used for boundary validation.

Acceptance:

- [x] Quiet hours enforced including overnight wraps like 22:00 -> 08:00
- [x] Daily cap defaults to 3 and is user-configurable
- [x] Anti-nag dedupe suppresses same-kind sends within 120 minutes or after a click today
- [x] Trigger kinds: spaced repetition due, streak saver, 50-minute focus break, curriculum nudge
- [x] Module is pure and runtime-neutral

Baseline: Implemented. Reminders domain logic shipped in packages/core.

Dependencies: streak-saver concept ties to streaks PLAT-1588; focus-break ties to the focus session family PLAT-1499.

Notes: The cap, dedupe and quiet-hours triple is the "calm technology" stance of the module; all three are enforced in core so surfaces cannot nag by accident.

### PLAT-1657

What it does: Representation domain barrel. Re-exports the representational-fluency engine.

Repo placement: `packages/core/src/representation/index.ts` (1-line barrel).

Rules:

- Barrel exports `representational-fluency-engine`.

Acceptance:

- [x] `representation/index.ts` re-exports `representational-fluency-engine`

Baseline: Implemented. Representational-fluency engine shipped in packages/core.

Dependencies: sibling math/representation surfaces consume the engine.

Notes: Thin barrel entry; engine internals live in `representational-fluency-engine.ts`.

### PLAT-1658

What it does: Retention-planner barrel. Re-exports model, timing, simulate, recommend and validate modules - the pieces of a planner that models retention over time, simulates schedules and recommends review timing with validation.

Repo placement: `packages/core/src/retention-planner/index.ts` (5-line barrel).

Rules:

- Barrel exports model, timing, simulate, recommend, validate.

Acceptance:

- [x] `retention-planner/index.ts` re-exports model, timing, simulate, recommend, validate

Baseline: Implemented. Retention planner shipped in packages/core.

Dependencies: scheduling constants PLAT-1545; FSRS-family models PLAT-1577 as the retention model line.

Notes: Thin barrel entry; the five submodules carry the substance.

### PLAT-1659

What it does: Retrieval-induced forgetting guard. The barrel re-exports cues, clusters, risk, audit, plan and report; the header points to `cues.ts` for the research basis. The guard watches for retrieval practice on one item suppressing related items and plans around it.

Repo placement: `packages/core/src/retrieval-forgetting/index.ts` (7-line barrel).

Rules:

- Barrel exports cues, clusters, risk, audit, plan, report.
- Research basis lives in `cues.ts` (the header defers to it).
- The guard models retrieval-induced forgetting risk across clustered items and produces plans and reports.

Acceptance:

- [x] `retrieval-forgetting/index.ts` re-exports cues, clusters, risk, audit, plan, report
- [x] Research basis deferred to `cues.ts` as documented in the header

Baseline: Implemented. Retrieval-induced forgetting guard shipped in packages/core.

Dependencies: retrieval practice family (retrieval core PLAT-1592); clustering of related items is internal to the module.

Notes: Distinct from the retrieval practice module (PLAT-1592): that one schedules retrieval; this one guards against its known side effect on unpracticed neighbors.

---

_Batch 144, file 3 of 3. Entries PLAT-1655 through PLAT-1659. Sources: packages/core/src heads (reciprocal-teaching/, reminders/, representation/, retention-planner/, retrieval-forgetting/), 2026-11-29._
