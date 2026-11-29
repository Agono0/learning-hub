# Platform Spec Entries - DB Repositories F

Platform-specific entries for the platform-specific lane. Batch 148, file 1 of 3: packages/db repositories (habits, ideas, images, index barrel, interference). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1675 Habits repository contract

What it does: Habits repository - the Atomic Habits 4-law loop (Clear 2018, recorded descriptively), habit stacking chains, Lally automaticity curves (Lally 2010, recorded descriptively), and idempotent daily check-ins. Uses core helpers (`dayKey`, `solidifying`, `stackChainOrder`, `XP_REWARDS`) and soft deletes via `pendingTombstone`.

Repo placement: `packages/db/src/repos/habits.ts` (219 lines).

Rules:

- Daily check-ins are idempotent.
- Stacking chains use core `stackChainOrder`; automaticity uses core `solidifying`.
- Day bucketing via core `dayKey`; XP awards via core `XP_REWARDS`.
- Soft deletes via `pendingTombstone`.
- Research citations recorded descriptively.

Acceptance:

- [x] Idempotent daily check-ins
- [x] Habit stacking and automaticity computed with core helpers
- [x] `dayKey` and `XP_REWARDS` sourced from core
- [x] Soft deletes via `pendingTombstone`

Baseline: Implemented. Habits repository shipped in packages/db.

Dependencies: habits core PLAT-1589 (the convention source for the tasks domain too).

Cross-references: Duplicate of PLAT-1308 (canonical) for the same subject.

Notes: Idempotent check-ins make retry-safe UI free: a double-tap cannot double-count.

### PLAT-1676 Ideas repository contract

What it does: Ideas and idea-links repository - Zettelkasten incubator (Luhmann 1981, recorded descriptively), staged ideation (seed -> growing -> validated -> project), and hybrid offspring evolutionary synthesis. Uses core `incubatorScore` for scoring and bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/ideas.ts` (360 lines).

Rules:

- Idea lifecycle stages in order: seed, growing, validated, project.
- Hybrid offspring synthesis combines ideas evolutionarily.
- Scoring via core `incubatorScore`.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Staged ideation with the four documented stages
- [x] Idea links and hybrid offspring synthesis persist
- [x] Core `incubatorScore` used; bounded reads

Baseline: Implemented. Ideas repository shipped in packages/db.

Dependencies: ideas core PLAT-1632; route contract PLAT-1309.

Notes: The stage order is the pipeline invariant; stages never skip.

### PLAT-1677 Images repository contract

What it does: Images repository - registry and storage for card images and occlusion cards. Persists over the `images` schema table with bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/images.ts` (81 lines).

Rules:

- Registry covers card images and occlusion cards.
- Persistence target is the `images` table.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Image registry for card images and occlusion cards
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Images repository shipped in packages/db.

Dependencies: visual learning core PLAT-1663 (occlusion cards); images route family PLAT-1210.

Cross-references: Duplicate of PLAT-1310 (canonical) for the same subject.

Notes: Small single-purpose repo: register, look up, list.

### PLAT-1678 Repos barrel contract

What it does: Repositories barrel and its own stated rule: reusable, transactional queries shared by every host (web handlers, MCP tools, CLI, headless server). The header records the placement rule descriptively: put a query here as soon as a second caller needs it.

Repo placement: `packages/db/src/repos/index.ts` (73 lines, re-exporting the repo modules).

Rules:

- Repos hold reusable, transactional queries shared by every host.
- The recorded placement rule: a query moves here as soon as a second caller needs it.
- The barrel re-exports the individual repo modules.

Acceptance:

- [x] Barrel re-exports repo modules
- [x] Header records the second-caller placement rule descriptively

Baseline: Implemented. Repos barrel shipped in packages/db.

Dependencies: every repo entry in this vein (arena through world).

Notes: The second-caller rule explains the "one definition, every host" pattern repeated across the repo files.

### PLAT-1679 Interference repository contract

What it does: Interference and confusability repository: reads cards and recent reviews, runs the pure audit in core, and stores the learner's pair decisions and drill tallies. Cards, schedules and reviews are never written. Defaults come from core `INF_DEFAULTS`.

Repo placement: `packages/db/src/repos/interference.ts` (299 lines).

Rules:

- Reads cards and recent reviews; runs the core pure audit.
- Persists only the learner's pair decisions and drill tallies.
- Never writes cards, schedules or reviews.
- Defaults from core `INF_DEFAULTS`.

Acceptance:

- [x] Core pure audit used over cards plus recent reviews
- [x] Pair decisions and drill tallies persist
- [x] No writes to cards, schedules or reviews
- [x] `INF_DEFAULTS` sourced from core

Baseline: Implemented. Interference repository shipped in packages/db.

Dependencies: interference core PLAT-1640.

Cross-references: DISC-507 pins the test file.

Notes: Same never-write rule as context-variability: the audit observes and records decisions, it does not reschedule.

---

_Batch 148, file 1 of 3. Entries PLAT-1675 through PLAT-1679. Sources: packages/db/src/repos heads (habits.ts, ideas.ts, images.ts, index.ts, interference.ts), 2026-11-29._
