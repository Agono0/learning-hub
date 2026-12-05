# 10.21 Exporting review history

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `6c6a4772` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the learner's own review history as an export: what a history file contains, what it deliberately leaves out, and how it stays readable after the app changes. The deck export is `06-decks-hierarchy-and-settings.md` (DKC-007); the workspace export and its job are `../15-plans-admin-export/05-export-and-archive.md` (XAR-001 and after); the import side and its no-fabrication rule are `13-anki-import.md` (IMP-007, STC-001).

Read in the tree before writing:

- `packages/db/src/schema.ts` line 163: `revlog` fields are `id` (epoch ms), `cardId`, `rating` (1 to 4), `state` (state before review), `elapsedDays`, `scheduledDays`, `timeMs`, `confidence` (default 1), `retrievability` and `reviewedAt` (ISO).
- `packages/db/src/schema.ts` line 181: `revlog_undos` names the `revlogId` it undoes, and every derived view filters undone rows out.
- `packages/db/src/backup.ts` already round-trips append-only tables with explicit ids inside one transaction (`backupAll`, `restoreAll`, `BACKUP_VERSION = 1`), which is the envelope precedent a history export should not contradict.
- `13-anki-import.md` IMP-007 keeps the epoch-ms id meaningful, and STC-001 states that no fabricated review is ever written, so an export may not invent a review either.

### RVX-001 A history file is the log as recorded, with a version tag

- **Parent / sub-features:** root of 10.21. Children RVX-002 (what it excludes), RVX-003 (pairing with card content).
- **What it does:** A learner exports their review history as a documented file that carries each review's recorded fields, the app version that wrote it, and nothing computed.
- **Rules and edge cases:**
  - 1. The file is JSON lines by default, one review per line, with a header line carrying the format name, its version, the export time and the timezone the timestamps are written in.
  - 2. Each review carries the fields the log holds: id, card id, rating, prior state, elapsed days, scheduled days, time in milliseconds, confidence, retrievability when present, and the review time.
  - 3. No derived value is added: no interval computed after the fact, no smoothed retention, no "streak" column, because a derived column in an export becomes a number someone relies on years later.
  - 4. Ids are written as the exact values stored, so a re-import or a diff against another export matches row for row.
  - 5. Undone reviews are included with an `undone` flag rather than dropped, so the file is the log and the filter is explicit (RVX-002).
  - 6. A card id that no longer resolves is exported as recorded, with no attempt to substitute a title, since titles change and the log is about ids.
  - 7. The export is bounded by a stated row cap and a stated size, and a request beyond it is refused with the cap named rather than truncated silently.
  - 8. The same export run twice on an unchanged log produces byte-identical output apart from the header's export time, which a test asserts.
  - 9. A test exports a small log and asserts every recorded field is present and no extra computed field appears.
  - 10. A test asserts the exact id values survive the round trip through the file.
- **Data:** reads `revlog` and `revlog_undos` (both exist); nothing new is stored.
- **API and events:** `GET /api/export/review-history` (`new`). Events `export.review_history.started`, `export.review_history.completed`.
- **UI:** an export action on the study statistics screen with the format and the caps stated.
- **Repo placement:** core `packages/core/src/export/review-history.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, IMP-007, XAR-001.
- **Acceptance:**
  - [ ] The file is versioned and states its format and timezone.
  - [ ] Every recorded field is present and no computed field is added.
  - [ ] Ids are exact.
  - [ ] Undone reviews are included with a flag.
  - [ ] A request over the cap is refused with the cap named.
  - [ ] Two runs on an unchanged log are identical apart from the export time.
- **Test plan:** a field-completeness test; an id-round-trip test; an idempotent-output test; a cap-refusal test.
- **Sources:** our design; the field list is read from `packages/db/src/schema.ts`.
- **Baseline:** `[~]` the log exists; there is no user-facing history export.
- **Arabic and RTL:** The file is UTF-8 with timestamps in ISO form; the screen is translated and mirrors.

### RVX-002 The export states what it leaves out, and undone reviews are a stated choice

- **Parent / sub-features:** RVX-001. Children RVX-002.1 (undone rows), RVX-002.2 (excluded content).
- **What it does:** The export screen says exactly what the file will and will not contain, and the learner chooses whether undone reviews are included, with the default stated.
- **Rules and edge cases:**
  - 1. The screen lists what the file contains and what it does not: no card text, no images, no audio, no note content and no personal identifiers, unless the deck export is requested separately (RVX-003).
  - 2. Undone reviews are included by default with the flag, because a file that silently omits them cannot be reconciled against the app's own numbers.
  - 3. Excluding them is a stated option, and the file's header records which choice was made, so a later reader can tell the two files apart.
  - 4. Suspended and buried cards' reviews are included; suspension changes the queue, not the history.
  - 5. Reviews belonging to a deleted card are included as recorded, with the card id, because the log's own rule is that history is not rewritten when a card goes.
  - 6. The screen states the row count and the approximate size before the export starts, so a learner is not surprised by a large file.
  - 7. A test exports with undone rows included and asserts the count matches the app's filtered plus unfiltered counts.
  - 8. A test exports with them excluded and asserts the header records the choice.
  - 9. A test asserts no card text or media appears anywhere in the file.
- **Data:** none new; the choice is recorded in the file header and in the export job record (XAR-002).
- **API and events:** the same endpoint with an `includeUndone` flag (`new`).
- **UI:** the export sheet's inclusion list and the choice.
- **Repo placement:** core `packages/core/src/export/review-history.ts` (`new`), tests (`new`).
- **Dependencies:** RVX-001, XAR-002, SES-005.
- **Acceptance:**
  - [ ] The screen lists what is in and out of the file.
  - [ ] Undone rows are included by default with a flag.
  - [ ] The header records the choice.
  - [ ] Reviews of deleted cards are included with their id.
  - [ ] No card text or media appears in the file.
- **Test plan:** an undone-count test; an excluded-header test; a no-content test; a size-statement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no export options exist.
- **Arabic and RTL:** The sheet is translated and mirrors; the header keys stay Latin.

### RVX-003 History and card content are two exports, and the pairing rule is stated

- **Parent / sub-features:** RVX-001. Children RVX-003.1 (history only), RVX-003.2 (paired export).
- **What it does:** A learner can export history alone or pair it with a deck export, and the paired case states how the two files join so nobody has to guess which card id belongs to which card.
- **Rules and edge cases:**
  - 1. History alone is the default and contains no card content (RVX-002).
  - 2. A paired export writes two files into one archive with a manifest naming both and the join key, which is the card id as stored.
  - 3. The deck export in the pair is DKC-007's format, not a second format invented here.
  - 4. The manifest states the app version, the export time and the join key, and nothing else that would need maintaining.
  - 5. A card in the deck file with no reviews and a review whose card is missing from the deck file are both possible and are counted in the manifest rather than treated as errors.
  - 6. The archive is named with the workspace and the date, and the name uses only characters that survive every common filesystem, since a name that becomes `deck` on export is a defect the export path already has (`../15-plans-admin-export/05-export-and-archive.md` XAR-004).
  - 7. A learner deleting the archive deletes both files; nothing is left behind in the app's storage beyond the job record.
  - 8. A test produces a paired export and asserts the manifest names both files and the join key resolves every review to a card or is counted as unmatched.
  - 9. A test asserts the archive name survives a workspace name in Arabic and one with spaces and punctuation.
  - 10. A test asserts a review with no matching card is counted, not dropped silently.
- **Data:** the archive and its manifest (`new`).
- **API and events:** `POST /api/export/review-history/paired` (`new`). Events `export.completed`.
- **UI:** the paired option on the export sheet.
- **Repo placement:** core `packages/core/src/export/review-history.ts` (`new`), tests (`new`).
- **Dependencies:** RVX-001, RVX-002, DKC-007, XAR-004.
- **Acceptance:**
  - [ ] History alone stays the default.
  - [ ] The paired archive carries a manifest with the join key.
  - [ ] The deck file uses DKC-007's format.
  - [ ] Unmatched reviews and review-less cards are counted, not errors.
  - [ ] The archive name survives non-Latin and punctuation.
- **Test plan:** a manifest-join test; an unmatched-count test; an archive-name test; a delete test.
- **Sources:** our design; the file-name defect is the one recorded in XAR-004.
- **Baseline:** `[ ]` no paired export exists.
- **Arabic and RTL:** The manifest is UTF-8; the archive name keeps the workspace's own characters where the filesystem allows them.
