# 05.48 Links to attachments and files

Treating files as link targets: which notes use a file, what happens on rename or delete. Unused file cleanup is KNW-423.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Attachments are stored; usage by notes is not tracked as links.

### KNW-610 [ ] Attachment usage index

- **Parent / sub-features:** parent KNW-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each note records the attachments it references.
- **Rules and edge cases:**
  1. Each note records the attachments it references.
  2. The index updates in the same transaction as the note save.
  3. A file used by several notes lists all of them.
  4. Usage counts exclude trashed notes.
  5. Embeds and plain links both count.
  6. Pasted images count.
  7. Rebuild is available to admins.
  8. The index is exact, not sampled.
- **Data:** `attachment_refs(note_id, attachment_id, kind)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/attachments/[id]/usage`.
- **UI:** a used in list on the file info panel.
- **Repo placement:** `packages/core/src/knowledge/attachment-refs.ts` (new).
- **Dependencies:** link index pipeline (05.12)
- **Acceptance:**
  - [ ] Save updates refs atomically.
  - [ ] Trashed notes are not counted.
  - [ ] Rebuild gives the same result.
- **Test plan:** index tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List translated.

### KNW-611 [ ] File as a link target

- **Parent / sub-features:** parent KNW-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** A file can be linked by wiki link with its file name.
- **Rules and edge cases:**
  1. A file can be linked by wiki link with its file name.
  2. Name clashes show a picker.
  3. The link shows the file icon and name.
  4. Clicking opens a viewer or downloads by type.
  5. Links survive file rename.
  6. A missing file shows the broken file state.
  7. Links to private files follow the file's access.
  8. Files appear in backlinks as a kind.
- **Data:** none.
- **API and events:** `GET /api/attachments/[id]`.
- **UI:** file chip and viewer.
- **Repo placement:** `packages/core/src/knowledge/file-links.ts` (new).
- **Dependencies:** wiki link syntax (05.14)
- **Acceptance:**
  - [ ] Rename keeps links.
  - [ ] Missing file shows broken state.
  - [ ] Backlinks include files.
- **Test plan:** link tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Chip mirrors.

### KNW-612 [ ] Rename and replace

- **Parent / sub-features:** parent KNW-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Renaming a file updates the display name only.
- **Rules and edge cases:**
  1. Renaming a file updates the display name only.
  2. Replacing a file keeps its id and bumps a version.
  3. Replacement asks if it should apply to all notes using it.
  4. The previous version is kept 30 days.
  5. A replacement with a different type is refused.
  6. Size limits follow the usage panel (PGS-530).
  7. Replacement is a history entry on each note.
  8. Failure keeps the old file.
- **Data:** `attachments.version`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/attachments/[id]`.
- **UI:** replace dialog.
- **Repo placement:** `packages/core/src/knowledge/file-replace.ts` (new).
- **Dependencies:** usage panel (04.42)
- **Acceptance:**
  - [ ] Type change is refused.
  - [ ] Old version restorable for 30 days.
  - [ ] Failure leaves old file.
- **Test plan:** replace tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog translated.

### KNW-613 [ ] Deleting a used file

- **Parent / sub-features:** parent KNW-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Deleting a used file warns with the count of notes.
- **Rules and edge cases:**
  1. Deleting a used file warns with the count of notes.
  2. The warning lists up to 10 notes the person can read.
  3. Confirm moves it to trash for 30 days.
  4. Notes show a missing file chip with a restore link.
  5. Restoring fixes all links at once.
  6. Purge turns chips into broken state.
  7. Deleting needs edit rights on every note or an admin.
  8. Delete is an audit event.
- **Data:** none new.
- **API and events:** `DELETE /api/attachments/[id]`.
- **UI:** delete warning dialog.
- **Repo placement:** `packages/core/src/knowledge/file-delete.ts` (new).
- **Dependencies:** trash.ts, audit log (04.43)
- **Acceptance:**
  - [ ] Restore fixes links.
  - [ ] Warning lists at most 10.
  - [ ] Audit event is written.
- **Test plan:** delete tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog translated.

### KNW-614 [ ] Attachment export

- **Parent / sub-features:** parent KNW-610. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export copies each used file once.
- **Rules and edge cases:**
  1. Export copies each used file once.
  2. Files go in an attachments folder with ids in names when names clash.
  3. Links in notes are rewritten to relative paths.
  4. Unused files are skipped unless chosen.
  5. Missing files are listed in the report.
  6. Total size is shown before export.
  7. Export stops at 2 GB per archive and splits.
  8. The report counts files and bytes.
- **Data:** none.
- **API and events:** export routes.
- **UI:** export options.
- **Repo placement:** `packages/core/src/knowledge/attachment-export.ts` (new).
- **Dependencies:** link round trip (05.35)
- **Acceptance:**
  - [ ] Archives split at 2 GB.
  - [ ] Relative paths resolve.
  - [ ] Missing files are reported.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** File names are NFC.
