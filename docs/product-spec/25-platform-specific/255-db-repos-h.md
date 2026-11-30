# Platform Spec Entries - DB Repositories H

Platform-specific entries for the platform-specific lane. Batch 148, file 3 of 3: packages/db repositories (learning, memory, notes, notification-center, online). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1685 Learning repository contract

What it does: Learning repository - everything a learner does inside a course: the catalog, the course overview, the lesson player, practice bookkeeping, project checklists, the final exam and the certificate. Decisions (locking, next lesson, eligibility) are pure functions from `@learning-hub/core/curriculum`; this module only gathers facts and persists.

Repo placement: `packages/db/src/repos/learning.ts` (602 lines).

Rules:

- Covers catalog, overview, lesson player, practice bookkeeping, project checklists, final exam and certificate.
- All decisions (locking, next lesson, eligibility) come from core curriculum pure functions.
- The repo gathers facts and persists; it never decides.

Acceptance:

- [x] All seven learner-facing course concerns persist
- [x] Locking/next-lesson/eligibility decisions sourced from core curriculum
- [x] Repo is facts-plus-persistence only

Baseline: Implemented. Learning repository shipped in packages/db.

Dependencies: curriculum core DISC-1099; course catalog route PLAT-1336.

Notes: The decisions-in-core split is what lets the CLI, MCP and web show identical course progress.

### PLAT-1686 Memory repository contract

What it does: Memory repository - mnemonic tables (Major system, PAO, Dominic system) and memory palaces (loci ordering, room layouts and card attachments). Uses core `palaceWalkOrder` for the walk order, soft deletes via `pendingTombstone`, transactional writes via `withTransaction`.

Repo placement: `packages/db/src/repos/memory.ts` (289 lines).

Rules:

- Mnemonic tables cover Major, PAO and Dominic systems.
- Palaces persist loci ordering, room layouts and card attachments.
- Walk order comes from core `palaceWalkOrder`.
- Soft deletes via `pendingTombstone`; multi-row writes transactional.

Acceptance:

- [x] Major/PAO/Dominic mnemonic tables persist
- [x] Palaces persist loci order, room layouts and card attachments
- [x] Core `palaceWalkOrder` used; tombstone soft deletes

Baseline: Implemented. Memory repository shipped in packages/db.

Dependencies: memory core PLAT-1585; palace3d repo for the 3D palace variant.

Notes: Card attachments tie palaces into the review pipeline: a locus can carry a card.

### PLAT-1687 Notes repository contract

What it does: Notes repository - note catalog, backlinks, wikilinks and bullet outliner bookkeeping. The header records the design basis descriptively: Luhmann's Zettelkasten slip-box principles (Luhmann 1981) and networked thought graphs with bi-directional wikilinks. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/notes.ts` (292 lines).

Rules:

- Persists notes, backlinks, bi-directional wikilinks and outliner bullets.
- Wikilinks are bi-directional (backlinks maintained).
- Bounded reads via `rowLimit`.
- Zettelkasten citation recorded descriptively.

Acceptance:

- [x] Note catalog, backlinks, wikilinks and outliner bookkeeping persist
- [x] Wikilinks bi-directional with maintained backlinks
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Notes repository shipped in packages/db.

Dependencies: notes core DISC-1135; notes route PLAT-1313.

Cross-references: Duplicate of DISC-813 (canonical) for the same subject.

Notes: Backlinks are maintained by the repo, not computed at render time, so the graph is queryable.

### PLAT-1688 Notification center repository contract

What it does: Notification Center repository. Persists the user-managed delivery policy (`user_settings.notification_prefs` JSON, defaults derived from the pure catalog) and maintains the append-only delivery ledger (`notification_log`) that powers the center's history feed. The policy is a single JSON column on purpose: adding channels later needs no migration, and unknown ids are dropped by the core parser.

Repo placement: `packages/db/src/repos/notification-center.ts` (112 lines).

Rules:

- Delivery policy persists as one JSON column (`user_settings.notification_prefs`); defaults derive from the core pure catalog.
- `notification_log` is append-only and powers the history feed.
- Single-JSON-column policy is deliberate: new channels need no migration; unknown ids are dropped by the core parser.

Acceptance:

- [x] Delivery policy in `user_settings.notification_prefs` JSON with catalog-derived defaults
- [x] Append-only `notification_log` ledger
- [x] Unknown ids dropped by the core parser, channels addable without migration

Baseline: Implemented. Notification center repository shipped in packages/db.

Dependencies: notification-center core DISC-1136; notification-prefs route PLAT-1247.

Cross-references: Duplicate of DISC-814 (canonical) for the same repository; DISC-517 covers the test file.

Notes: The JSON-column stance trades strict schema for forward compatibility, with the core parser as the validator.

### PLAT-1689 Online repository contract

What it does: Online Engagement DB repository. Manages device-local identity, online preferences, registered worker servers and the append-only inbox. Bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/online.ts` (184 lines).

Rules:

- Persists device-local identity, online preferences and registered worker servers.
- Inbox is append-only.
- Bounded reads via `rowLimit`.

Acceptance:

- [x] Device-local identity, preferences and worker server registry persist
- [x] Inbox append-only
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Online repository shipped in packages/db.

Dependencies: online core DISC-1138; online route DISC-852; identity crypto PLAT-1633 for the identity side.

Notes: Device-local identity here is the sync identity anchor the device-discovery lane depends on.

---

_Batch 148, file 3 of 3. Entries PLAT-1685 through PLAT-1689. Sources: packages/db/src/repos heads (learning.ts, memory.ts, notes.ts, notification-center.ts, online.ts), 2026-11-29._
