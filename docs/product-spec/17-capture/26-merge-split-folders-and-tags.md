# 17.26 Merge, split, folders and tags

**Status:** reachable - `packages/core/src/capture/merge.ts` exists and the import graph reaches it; `packages/core/tests/merge.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover merging, splitting, folders, tag management, archive, note links and bulk history. Core capture is 17.1 to 17.16.

### MSC-001 Merge captures

- **Parent / sub-features:** MSC-000 organizing. Children MSC-002 to MSC-008.
- **What it does:** Several captures can be merged into one note, with sources listed.
- **Rules and edge cases:**
  1. Merge keeps each original text under a heading with its source.
  2. Originals go to trash for 30 days.
  3. Merge asks first and shows the result.
  4. Tags union.
  5. Attachments move.
  6. Undo restores originals.
- **Data:** merge record.
- **API and events:** event `capture.merged`.
- **UI:** a merge action.
- **Repo placement:** `packages/core/src/capture/merge.ts` (new), tests `packages/core/tests/merge.test.ts` (new)
- **Dependencies:** CHR-004
- **Acceptance:**
  - [ ] Sources listed.
  - [ ] Originals recoverable.
  - [ ] Tags union.
  - [ ] Undo works.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MSC-002 Split a capture

- **Parent / sub-features:** MSC-001.
- **What it does:** A long capture can be split at chosen points into several.
- **Rules and edge cases:**
  1. Split points are chosen in the text.
  2. Each part keeps the source.
  3. Highlights follow their text.
  4. Undo restores the whole.
  5. Parts get titles from first lines.
  6. Works with mixed direction text.
- **Data:** parts.
- **API and events:** event `capture.split`.
- **UI:** a split tool.
- **Repo placement:** `packages/core/src/capture/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** TXD-006
- **Acceptance:**
  - [ ] Choose points.
  - [ ] Marks follow.
  - [ ] Undo.
  - [ ] Mixed text.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** split points respect bidi runs.

### MSC-003 Folders and courses for captures

- **Parent / sub-features:** MSC-001.
- **What it does:** Captures file into courses and nested folders up to three levels.
- **Rules and edge cases:**
  1. Three levels (proposal).
  2. An item has one folder and many tags.
  3. Moving keeps links.
  4. Deleting a folder asks what happens to items.
  5. Folder names up to 60 characters.
  6. Folder tree is keyboard navigable.
- **Data:** `folders`, migration `074` (placeholder).
- **API and events:** event `capture.filed`.
- **UI:** a folder tree.
- **Repo placement:** `packages/core/src/capture/folders.ts` (new), tests `packages/core/tests/folders.test.ts` (new)
- **Dependencies:** CXS-002, SWC-001
- **Acceptance:**
  - [ ] Three levels.
  - [ ] One folder per item.
  - [ ] Delete asks.
  - [ ] Keyboard tree.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** tree indentation mirrors.

### MSC-004 Tags management

- **Parent / sub-features:** MSC-001.
- **What it does:** Tags can be renamed, merged and deleted from one page with counts.
- **Rules and edge cases:**
  1. Rename updates all items.
  2. Merge shows the count.
  3. Delete removes the tag only.
  4. Tags are case insensitive.
  5. Arabic tags fold diacritics.
  6. Tag colors are optional and named.
- **Data:** tags.
- **API and events:** event `capture.tag_merged`.
- **UI:** a tag manager.
- **Repo placement:** `packages/core/src/capture/tags.ts` (new), tests `packages/core/tests/tags.test.ts` (new)
- **Dependencies:** CHR-006
- **Acceptance:**
  - [ ] Rename updates items.
  - [ ] Merge shows count.
  - [ ] Delete safe.
  - [ ] Fold applies.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** tag matching uses the Arabic fold.

### MSC-005 Archive

- **Parent / sub-features:** MSC-001.
- **What it does:** Archived captures leave the inbox but stay searchable.
- **Rules and edge cases:**
  1. Archive is one action.
  2. Archived items show a mark in search.
  3. Unarchive returns them.
  4. Archived items are included in export.
  5. Auto archive after filing is optional.
  6. Count of archived is shown.
- **Data:** `archived_at`.
- **API and events:** none.
- **UI:** an archive view.
- **Repo placement:** `packages/core/src/capture/archive.ts` (new), tests `packages/core/tests/archive.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] Searchable.
  - [ ] Unarchive.
  - [ ] Export includes.
  - [ ] Optional auto.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MSC-006 Link between notes

- **Parent / sub-features:** MSC-001.
- **What it does:** Notes can link to other notes with a double bracket syntax and show backlinks.
- **Rules and edge cases:**
  1. Syntax: double brackets with a title.
  2. Titles resolve by search at typing time.
  3. Broken links show as unresolved.
  4. Backlinks list on each note.
  5. Renaming updates links.
  6. Links work in Arabic titles.
- **Data:** `note_links`, migration `074` (placeholder).
- **API and events:** none.
- **UI:** a link picker.
- **Repo placement:** `packages/core/src/capture/note-links.ts` (new), tests `packages/core/tests/note-links.test.ts` (new)
- **Dependencies:** DFT-003
- **Acceptance:**
  - [ ] Links resolve.
  - [ ] Backlinks.
  - [ ] Rename updates.
  - [ ] Arabic titles.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** link titles keep their direction in the picker.

### MSC-007 Bulk edit history

- **Parent / sub-features:** MSC-001.
- **What it does:** Bulk operations log what changed and offer undo for 24 hours.
- **Rules and edge cases:**
  1. Log lists operation, count and time.
  2. Undo within 24 hours.
  3. Undo restores tags and folders.
  4. Log is local.
  5. Deleted items follow trash rules.
  6. Log clears after a week.
- **Data:** local log.
- **API and events:** none.
- **UI:** a log list.
- **Repo placement:** `packages/core/src/capture/bulk-log.ts` (new), tests `packages/core/tests/bulk-log.test.ts` (new)
- **Dependencies:** CHR-006
- **Acceptance:**
  - [ ] Operation logged.
  - [ ] Undo 24 hours.
  - [ ] Local.
  - [ ] Clears after a week.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MSC-008 Organizing evidence table

- **Parent / sub-features:** MSC-001.
- **What it does:** A table of organizing features with verification state and next step.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Files cited.
  3. Updated per batch.
  4. No state without evidence.
  5. Open items have steps.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/organize-evidence.ts` (new), tests `packages/core/tests/organize-evidence.test.ts` (new)
- **Dependencies:** MSC-001
- **Acceptance:**
  - [ ] Table exists.
  - [ ] Evidence cited.
  - [ ] Updated.
  - [ ] Steps for open.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
