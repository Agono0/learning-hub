# 18.9 Reading data, retention and privacy

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading/data-map.ts` exists and the import graph reaches it; `packages/core/tests/data-map.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what reading surfaces store, how long, who can see it and how it leaves the app. Encryption itself is owned by area 27. Research: `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only).

### RDX-001 What a reading item stores

- **Parent / sub-features:** RDX-000 data. Children RDX-002 retention, RDX-003 deletion.
- **What it does:** One page lists exactly what is stored for a reading item: the file or text, extracted text, positions, annotations, statistics, transcripts and cached images, with a size per category.
- **Rules and edge cases:**
  1. The list is generated from the data model, not written by hand, so a new field appears.
  2. Each category has a delete action with its consequence stated.
  3. Extracted text can be deleted while keeping the file; search then stops covering that item and says so.
  4. Statistics are a separate category and can be deleted alone.
  5. The page is reachable from the item menu.
- **Data:** derived from the schema.
- **API and events:** `GET /api/documents/:id/data-map`.
- **UI:** item data page with category rows and sizes.
- **Repo placement:** `packages/core/src/reading/data-map.ts` (new), page `apps/web/app/library/[id]/data/page.tsx` (new), tests `packages/core/tests/data-map.test.ts` (new).
- **Dependencies:** PDF-002, PDF-012.
- **Acceptance:**
  - [ ] The list is generated from the model.
  - [ ] Each category can be deleted with its consequence shown.
  - [ ] Deleting extracted text stops search for that item and says so.
  - [ ] Statistics can be deleted alone.
- **Test plan:** unit comparing the model to the list, manual deletion per category.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReadingSourceTools.tsx`, `packages/core/src/reading/data-map.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no data map exists.
- **Arabic and RTL:** the page is translated and sizes use locale units.

### RDX-002 Retention for transcripts and extracted text

- **Parent / sub-features:** RDX-001.
- **What it does:** Transcripts and extracted text have a retention setting per item type, off by default, and a retention run reports what it removed.
- **Rules and edge cases:**
  1. Options are keep, 30, 90 and 365 days from last open.
  2. Retention removes derived data only, never the source file or annotations.
  3. A run writes a summary line to the notifications center, not a push notification.
  4. Retention never touches an item with a queued mutation.
  5. Turning retention off stops future runs and does not restore removed data.
- **Data:** `retention_prefs(kind, days)` and a run log.
- **API and events:** worker job `retention-sweep`.
- **UI:** retention settings with a last run line.
- **Repo placement:** `packages/core/src/reading/retention.ts` (new), tests `packages/core/tests/retention.test.ts` (new).
- **Dependencies:** RDX-001, area 12.
- **Acceptance:**
  - [ ] Retention is off by default.
  - [ ] Only derived data is removed.
  - [ ] The run reports a summary.
  - [ ] Queued items are skipped.
- **Test plan:** unit with a fake clock, manual run, review of the summary.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/page.tsx`, `apps/web/src/components/reading/ReadingPrivacyPanel.tsx`, `packages/core/src/reading/retention.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no retention exists.
- **Arabic and RTL:** the summary is translated and dates use locale format.

### RDX-003 Deleting a reading item and its annotations

- **Parent / sub-features:** RDX-001.
- **What it does:** Deleting a reading item asks separately about its annotations, its cards made from it and its literature note, and the answers are remembered for the session.
- **Rules and edge cases:**
  1. The dialog lists three counts: annotations, cards, notes.
  2. Keeping cards removes the source link and keeps the card with a note that the source is gone.
  3. Deleting goes to the trash for 30 days and restores all three kinds together.
  4. A remembered choice applies to the rest of the session only.
  5. Deleting from the trash permanently removes the source and keeps kept cards.
- **Data:** trash entries referencing the three kinds.
- **API and events:** `DELETE /api/documents/:id?annotations=&cards=&notes=`.
- **UI:** dialog with three checkboxes and counts.
- **Repo placement:** `packages/core/src/reading/delete.ts` (new), tests `packages/core/tests/reading-delete.test.ts` (new).
- **Dependencies:** RDX-001, ANN-001.
- **Acceptance:**
  - [ ] Counts appear before the choice.
  - [ ] Keeping cards removes only the link.
  - [ ] Trash restore brings back all three.
  - [ ] A remembered choice lasts one session.
- **Test plan:** e2e delete and restore, handler test, manual.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReadingSourceTools.tsx`, `packages/core/src/reading/delete.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no delete flow exists.
- **Arabic and RTL:** the dialog mirrors and counts use locale digits.

### RDX-004 Sharing a reading item without leaking annotations

- **Parent / sub-features:** RDX-001, ANN-010.
- **What it does:** Sharing a book or a PDF shares the file only by default, and annotations, statistics and transcripts are separate choices with their own audience.
- **Rules and edge cases:**
  1. The share dialog lists four things: file, annotations, statistics, transcripts.
  2. Statistics are never shared with anyone but the user unless explicitly chosen.
  3. A shared transcript is marked as machine made where it is.
  4. Revoking the file share revokes the derived shares made in the same dialog.
  5. The dialog states what a recipient will see in one sentence.
- **Data:** share grants per kind.
- **API and events:** `POST /api/documents/:id/share`.
- **UI:** share dialog with four rows and a summary line.
- **Repo placement:** `packages/core/src/reading/share.ts` (new), tests `packages/core/tests/reading-share.test.ts` (new).
- **Dependencies:** ANN-010, area 11.
- **Acceptance:**
  - [ ] Only the file is shared by default.
  - [ ] Statistics are private by default.
  - [ ] Revoking the file revokes derived shares.
  - [ ] The summary line is accurate.
- **Test plan:** two account test, handler test, manual.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/components/reading/ReaderShareDialog.tsx`, `packages/core/src/reading/share.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no reading share exists.
- **Arabic and RTL:** the summary sentence is translated with correct plural forms.

### RDX-005 Reading statistics privacy and aggregation

- **Parent / sub-features:** RDX-001, PDF-012.
- **What it does:** Reading statistics are local by default, sync only for the user's own devices, and never appear in any shared surface or leaderboard unless the user opts in per surface.
- **Rules and edge cases:**
  1. Statistics sync is on for the user's devices and off for any social surface.
  2. A leaderboard opt in names which numbers are shown.
  3. Turning statistics off deletes per page history but keeps the totals shown in settings.
  4. Exported statistics are a CSV the user chooses to create.
  5. No third party analytics receives reading events.
- **Data:** statistics rows with a `shared` flag false by default.
- **API and events:** `PATCH /api/reading/stats/visibility`.
- **UI:** privacy section with two switches and a preview of what others would see.
- **Repo placement:** `packages/core/src/reading/stats-privacy.ts` (new), tests `packages/core/tests/stats-privacy.test.ts` (new).
- **Dependencies:** PDF-012, area 21 leagues.
- **Acceptance:**
  - [ ] Statistics never reach a social surface by default.
  - [ ] An opt in names the numbers shown.
  - [ ] Turning it off deletes per page history.
  - [ ] No third party analytics receives events.
- **Test plan:** unit on the default, e2e opt in, manual.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/page.tsx`, `apps/web/src/components/reading/ReadingPrivacyPanel.tsx`, `packages/core/src/reading/stats-privacy.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no statistics privacy exists.
- **Arabic and RTL:** the preview sentence is translated.

### RDX-006 Import from another reader without breaking anchors

- **Parent / sub-features:** RDX-001, area 15.
- **What it does:** An import of a reading library from another app brings documents and, where the source file provides them, annotations, with anchors rebuilt from quotes rather than coordinates.
- **Rules and edge cases:**
  1. Import accepts PDFs, EPUBs and a markdown export with quote and page data.
  2. A highlight imported without a quote is dropped with a count in the report.
  3. An imported highlight is resolved by quote and marked detached when it cannot be.
  4. Duplicate documents are detected by file hash.
  5. The import report lists added, skipped and unresolved counts.
- **Data:** none new.
- **API and events:** `POST /api/reading/import`.
- **UI:** import dialog with a mapping step and a report.
- **Repo placement:** `packages/core/src/reading/import.ts` (new), tests `packages/core/tests/reading-import.test.ts` (new).
- **Dependencies:** ANN-002, RDG-001.
- **Acceptance:**
  - [ ] A highlight without a quote is dropped with a count.
  - [ ] Anchors are rebuilt from quotes.
  - [ ] Duplicates are detected by hash.
  - [ ] The report has three counts.
- **Test plan:** fixture imports from two formats, unit on anchor rebuild, manual.
- **Sources:** our design; no third party library is a dependency and no vendor format is adopted as a requirement.
- **Baseline:** `[ ]` no reading import exists.
- **Arabic and RTL:** Arabic quotes rebuild anchors after normalization, tested with a fixture.

### RDX-007 Reading data export for portability

- **Parent / sub-features:** RDX-001, area 15.
- **What it does:** A user exports their whole reading library: files, extracted text, annotations, statistics and transcripts, as a folder with a manifest.
- **Rules and edge cases:**
  1. The export is a zip with a manifest listing every file and its kind.
  2. File names are stable and derived from ids, not titles, to avoid collisions.
  3. The manifest records the schema version and the export date.
  4. An export over the size limit is split into parts with a continuation file.
  5. The export never includes another user's shared annotations.
- **Data:** none.
- **API and events:** `POST /api/export/reading`.
- **UI:** export dialog with a size estimate and a progress line.
- **Repo placement:** `packages/core/src/reading/export-all.ts` (new), tests `packages/core/tests/reading-export-all.test.ts` (new).
- **Dependencies:** RAX-007, RDX-004.
- **Acceptance:**
  - [ ] The manifest lists every file.
  - [ ] Names derive from ids.
  - [ ] The schema version is recorded.
  - [ ] Other users' annotations are excluded.
- **Test plan:** export then import round trip, file inspection, size test.
- **Sources:** our design.
- **Baseline:** `[ ]` no full export exists.
- **Arabic and RTL:** the manifest keeps Arabic titles as UTF-8 and file names stay ASCII.

### RDX-008 Reading on a shared or borrowed device

- **Parent / sub-features:** RDX-001, CAP-007.
- **What it does:** A guest reading session opens documents read only, keeps no position or statistics, and clears downloads on sign-out.
- **Rules and edge cases:**
  1. Guest sessions can open files already on the device and files shared by link.
  2. Positions and statistics are not written for a guest.
  3. Downloads and cached images are cleared on sign-out with a progress line.
  4. A guest cannot create annotations or cards.
  5. The sign-in screen states that a guest session leaves nothing behind.
- **Data:** `session_kind` on reading rows.
- **API and events:** sign-out handler clears guest artifacts.
- **UI:** guest banner in the reader.
- **Repo placement:** `packages/core/src/reading/guest.ts` (new), tests `packages/core/tests/reading-guest.test.ts` (new).
- **Dependencies:** CAP-007, area 27.
- **Acceptance:**
  - [ ] Guest sessions write no position or statistics.
  - [ ] Downloads are cleared on sign-out.
  - [ ] Annotations are disabled for a guest.
  - [ ] The sign-in screen states the rule.
- **Test plan:** guest session test, manual sign-out, storage inspection.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/GuestSessionBar.tsx`, `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/lib/reading-guest.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no guest reading exists.
- **Arabic and RTL:** the guest banner is translated and the reader follows the document language.
