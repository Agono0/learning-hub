# Platform Spec Entries - DB Second Pass C

Platform-specific entries for the platform-specific lane. Batch 170, file 3 of 3: the last unspecced migrations and the app 404 page. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1843 Migration 034 SP task columns contract

What it does: Migration 034 - sp-task-columns (the header cites S3-08/S3-15/S3-20 follow-ups, recorded descriptively): task_items.section_id for true section dividers in the Today list (the S3-20 upgrade: inline headers plus drag-into-section); task_repeat_cfgs.title as an optional user-facing rule title (SP generates titles; the UI may rename them); task_reminders.offset_ms as the real storage for relative reminder offsets (the S3-08 core model carries offsetMs).

Repo placement: `packages/db/src/migrations/034-sp-task-columns.ts`.

Rules:

- Three additive columns: section_id, repeat-cfg title, reminder offset_ms.
- offset_ms is the real storage for relative reminders.

Acceptance:

- [x] Three recorded column additions

Baseline: Implemented. Migration 034 shipped.

Dependencies: DISC-1285 sections/assignments route (the section_id consumer); DISC-1280 reminders (the offset consumer).

Cross-references: Duplicate of DISC-881 (canonical) for the same subject under a spelling variant.

Notes: The assignments route's sparse map reads exactly this section_id column.

### PLAT-1844 Migration 037 arena drill lineage contract

What it does: Migration 037 - drill lineage on arena_sessions. A run issued as a weak-card drill (?rematch=<runId>) records which settled run it rematches, so settlement can report per-card improvement against the original grades. Additive and backfill-safe: existing runs get NULL (not a drill).

Repo placement: `packages/db/src/migrations/037-arena-session-drill-of.ts`.

Rules:

- drill_of column records the rematched run.
- Additive and backfill-safe: NULL means not a drill.

Acceptance:

- [x] Drill lineage column with NULL backfill

Baseline: Implemented. Migration 037 shipped.

Dependencies: arena settlement entries (the improvement reporter); arena-3d DISC-1315.

Notes: Lineage on the session row keeps rematch reporting a settlement-time join, not a client guess.

### PLAT-1845 App 404 page contract

What it does: The app 404 page - dark-theme consistent with the rest of the app, built on Link, lucide icons (Compass, Home) and ClayIn motion. The card is centered in the viewport with a 70dvh grid instead of top-anchoring, because the shell already pads the top; the inline comment records this is safe at 360px (the card shrinks, never overflows horizontally).

Repo placement: `apps/web/app/not-found.tsx`.

Rules:

- Dark-theme consistent with the app.
- 70dvh grid centering; safe at 360px with no horizontal overflow.

Acceptance:

- [x] Recorded 404 layout and small-width safety

Baseline: Implemented. App 404 page shipped.

Dependencies: lib/motion ClayIn; the app shell.

Notes: With this entry the app directory is fully specced.

---

_Batch 170, file 3 of 3. Entries PLAT-1843 through PLAT-1845. Sources: packages/db/src/migrations heads (034-sp-task-columns.ts, 037-arena-session-drill-of.ts), apps/web/app/not-found.tsx head, 2026-11-29._
