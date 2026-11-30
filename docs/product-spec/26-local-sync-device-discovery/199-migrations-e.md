# Core contracts: schema migrations E (021 sync devices through 023 delayed feedback)

Grounded in `packages/db/src/migrations/02{1,2,3}-*.ts` (read this session). Shipped migrations are described as-is and never renumbered.

### DISC-868 Migration 021 sync devices contract

- **What it does:** 021-sync-devices.ts (24 lines) creates sync_devices: one row per device that has synced against the shared cloud target.
- **Repo placement:** `packages/db/src/migrations/021-sync-devices.ts`.
- **Rules:**
  - device_id is unique; identity is client-side (a stable localStorage UUID), so the table is pure roster state.
  - The roster is safe to merge and powers the Backup page display of which devices share a target.
  - Rows carry name, optional platform, last_push_at, last_pull_at, last_revision, and created_at (DISC-825).
- **Acceptance:**
  - [ ] A duplicate device_id is rejected.
  - [ ] The roster merges across devices without conflicts.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/021-sync-devices.ts` shipped.
- **Dependencies:** DISC-825, DISC-852, DISC-835.
- **Notes:** Because identity is client-generated, the roster carries no accounts and no secrets: merging it is always safe.

### DISC-869 Migration 022 goal if-then contract

- **What it does:** 022-goal-if-then.ts (17 lines) splits goals' if-then plans into two optional free-text columns: if_condition and then_action.
- **Repo placement:** `packages/db/src/migrations/022-goal-if-then.ts`.
- **Rules:**
  - Purely additive: the free-text if_then_plan stays as-is and existing goals are untouched.
  - The split lets the goals editor coach the if-then frame (the header cites Gollwitzer and Sheeran 2006, effect size d = 0.65, as the repo's framework note, recorded descriptively).
- **Acceptance:**
  - [ ] An existing goal row gains both columns as NULL with every other field unchanged.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/022-goal-if-then.ts` shipped.
- **Dependencies:** PLAT-1306, DISC-848.
- **Cross-references:** Duplicate of PLAT-1839 (canonical) for the same subject.
- **Notes:** Seventeen lines, two columns, zero data movement: the smallest possible behavior-enabling migration.

### DISC-870 Migration 023 deck delayed feedback contract

- **What it does:** 023-deck-delayed-feedback.ts (16 lines) adds the per-deck delayed_feedback toggle.
- **Repo placement:** `packages/db/src/migrations/023-deck-delayed-feedback.ts`.
- **Rules:**
  - decks.delayed_feedback is an integer defaulting to 0: off by default, existing decks untouched.
  - When a deck turns it on, the review flow grades blind and restudies the misses at the start of the next session (DISC-804).
  - The header cites Butler and Roediger 2008 (delayed feedback beat immediate feedback for final-test performance) as the repo's framework note, recorded descriptively.
- **Acceptance:**
  - [ ] Every pre-existing deck reads delayed_feedback 0 after the run.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/023-deck-delayed-feedback.ts` shipped.
- **Dependencies:** DISC-804, DISC-848.
- **Notes:** A behavior-changing feature ships dark: the column arrives off, and only an explicit deck setting turns it on.
