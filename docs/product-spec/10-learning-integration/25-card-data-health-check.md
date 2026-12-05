# 10.25 Checking and repairing card data

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the self-check a learner can run on their own library: whether the card state agrees with the review log, whether two cards claim the same source, and whether media references point at files that exist, plus the repair that fixes what it finds. The backup envelope is `../15-plans-admin-export/05-export-and-archive.md` (XAR-002) reading `packages/db/src/backup.ts`; the log merge is `20-review-log-sync.md` (RVS-001); import identity is `23-importing-from-other-apps.md` (OIM-001).

Read in the tree before writing:

- `packages/db/src/backup.ts` gives `backupAll` and `restoreAll` over `{ version, exportedAt, tables }` with `BACKUP_VERSION = 1`, one transaction and explicit ids; that is the only existing whole-library safety net, and a repair should require one before it runs.
- `packages/db/src/schema.ts`: `cards` carries the scheduling state, `cards_source_key_idx` is a unique index on `sourceKey`, `revlog` refers to `cardId` and is append-only, `revlog_undos` filters undone reviews out of derived views, and `images` is a registry of files on disk with a `data` fallback column.
- Nothing in the tree checks any of those relationships; there is no integrity check, no repair path and no health report.

### CHK-001 The check reports what disagrees, and it changes nothing

- **Parent / sub-features:** root of 10.25. Children CHK-002 (repair), CHK-003 (what it cannot fix).
- **What it does:** A learner can run a check over their own library that reports every disagreement it finds between cards, the review log and media, and the check itself writes nothing.
- **Rules and edge cases:**
  - 1. The checks are a stated list: a card whose due date or state does not follow from its own reviews, a review pointing at a card that does not exist, a card with two rows claiming the same `sourceKey`, a card referencing an image row that does not exist, an image row no card references, and a review that is both counted and undone.
  - 2. The report groups findings by kind and states the count and the first stated number of examples per kind, with the ids needed to look further.
  - 3. The check runs read-only, in one pass, with a stated time limit, and a library too large to check inside the limit reports how far it got rather than appearing to have finished.
  - 4. The report distinguishes a finding that affects what the learner sees from one that is only untidy, so a cosmetic orphan does not look like a scheduling fault.
  - 5. The check never sends library content anywhere; the report contains ids, counts and kinds, and no card text.
  - 6. Running the check twice without changing anything produces the same report, which a test asserts.
  - 7. A test seeds each kind of disagreement and asserts the report names every kind with a count.
  - 8. A test asserts no table changes during a check by hashing before and after.
  - 9. A test asserts a report carries no card text.
- **Data:** none new; reads `cards`, `revlog`, `revlog_undos` and `images`.
- **API and events:** `POST /api/health/check` (`new`). Events `health.checked`.
- **UI:** a health screen with the grouped report.
- **Repo placement:** core `packages/core/src/health/check.ts` (`new`), tests (`new`).
- **Dependencies:** RVS-001, XAR-002, SCH-001.
- **Acceptance:**
  - [ ] The check list is closed and stated.
  - [ ] Findings are grouped with counts and examples.
  - [ ] The check is read-only and time-limited.
  - [ ] A visible fault and an untidy orphan are distinguished.
  - [ ] The report carries no card text.
- **Test plan:** a seeded-fault test per kind; a no-write test; an idempotent-report test; a no-text test.
- **Sources:** our design; the relationships checked are read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no check exists.
- **Arabic and RTL:** The report is translated and mirrors; ids stay Latin.

### CHK-002 A repair needs a backup, states its scope, and can be undone

- **Parent / sub-features:** CHK-001. Children CHK-002.1 (backup first), CHK-002.2 (repair scope).
- **What it does:** A learner can repair what the check found, but only after a backup exists, only for the kinds the repair can handle, and with a way back.
- **Rules and edge cases:**
  - 1. The repair refuses to start without a backup taken inside the current session, and the backup is the existing envelope from `packages/db/src/backup.ts`, not a new format.
  - 2. The repair states exactly what it will do per kind before running: recompute card state from the log, re-point or drop an orphaned review, remove a duplicate `sourceKey` claim by keeping the older card, and clear an image reference that points nowhere.
  - 3. Recomputing a card's state writes only the card row, never `revlog`, so the append-only rule holds (RVS-001).
  - 4. A duplicate `sourceKey` repair keeps the card with more reviews and reports the other card as archived rather than deleting it, because a card may have history worth keeping.
  - 5. An image row with no reference is reported and left alone by default; removing files is an explicit second choice, because a file nobody references may be referenced by a page rather than a card.
  - 6. The repair records every change it made with before and after values, and offers a restore from the backup it took, which is the undo.
  - 7. A test runs a repair without a backup and asserts the refusal.
  - 8. A test repairs a duplicate `sourceKey` and asserts the reviewed card survived and the other is archived.
  - 9. A test asserts `revlog` is byte-identical before and after a repair.
- **Data:** the repair record and the backup taken in-session (`new`).
- **API and events:** `POST /api/health/repair` (`new`). Events `health.repaired`.
- **UI:** the repair preview and its change list.
- **Repo placement:** core `packages/core/src/health/repair.ts` (`new`), tests (`new`).
- **Dependencies:** CHK-001, XAR-002, RVS-001, DKC-005.
- **Acceptance:**
  - [ ] A repair refuses without an in-session backup.
  - [ ] The repair states its per-kind actions before running.
  - [ ] Recompute writes only the card row.
  - [ ] A duplicate `sourceKey` keeps the reviewed card and archives the other.
  - [ ] Unreferenced images are left alone unless explicitly chosen.
- **Test plan:** a no-backup refusal test; a duplicate-key repair test; a revlog-unchanged test; an image-choice test.
- **Sources:** our design; the backup envelope is `packages/db/src/backup.ts`.
- **Baseline:** `[ ]` no repair exists.
- **Arabic and RTL:** The preview is translated and mirrors; ids stay Latin.

### CHK-003 The repair says what it will not touch, and why

- **Parent / sub-features:** CHK-001. Children CHK-003.1 (out of scope), CHK-003.2 (escalation).
- **What it does:** The repair states the kinds it deliberately does not fix, so a learner is not left believing a clean repair means a clean library.
- **Rules and edge cases:**
  - 1. Out of scope and stated: lost media whose file is gone from disk, a review whose card was deleted by the learner on purpose, content that is wrong but internally consistent, and anything that would require guessing what the learner meant.
  - 2. The health screen shows the out-of-scope findings separately, under a heading that says the app will not change them.
  - 3. A finding that appears on every run without being repairable is listed once and not re-announced as new each time.
  - 4. The screen offers the honest next step for each out-of-scope kind: re-import the file, restore from a backup (XAR-002), or accept the finding and dismiss it with a reason.
  - 5. Dismissing a finding records the reason and keeps it out of the default view while still counting it in the totals.
  - 6. The check and repair never contact a server for a local-first library; everything here works offline, and the screen says so.
  - 7. A test seeds a missing media file and asserts it appears as out of scope and is not changed by a repair.
  - 8. A test dismisses a finding and asserts it leaves the default view and stays in the totals.
  - 9. A test runs the check offline and asserts it completes.
- **Data:** dismissed findings with reasons (`new`).
- **API and events:** `POST /api/health/findings/:id/dismiss` (`new`). Events `health.finding_dismissed`.
- **UI:** the out-of-scope section and the dismiss action.
- **Repo placement:** core `packages/core/src/health/report.ts` (`new`), tests (`new`).
- **Dependencies:** CHK-001, CHK-002, XAR-002.
- **Acceptance:**
  - [ ] Out-of-scope kinds are stated and shown separately.
  - [ ] A persistent finding is announced once, not every run.
  - [ ] Each out-of-scope kind offers a next step.
  - [ ] A dismissal records a reason and keeps the count.
  - [ ] The check and repair work offline.
- **Test plan:** a missing-media test; a dismiss test; an offline test; a repeat-announcement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no out-of-scope reporting exists.
- **Arabic and RTL:** The section and reasons are translated; file names keep their own characters.
