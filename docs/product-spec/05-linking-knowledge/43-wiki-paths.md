# 05.43 Wiki paths and namespaces

**Status:** reachable - `packages/core/src/knowledge/paths.ts` exists and the import graph reaches it; `packages/core/tests/note-paths.test.ts` imports it; not driven in a browser.

Path style names such as projects/alpha/plan for notes, with namespace pages. Titles stay unique rules per KNW-001; paths are an added convention, not a folder tree.

Research: `../research/logseq-inventory-02-queries.md`, `../research/obsidian-inventory-02-canvas.md`, `../research/roam-inventory-01-core-model.md` (page names). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Titles are flat. No path or namespace support exists.

### KNW-560 [ ] Path syntax

- **Parent / sub-features:** parent KNW-560. Children .1 separator, .2 segments, .3 length.
- **What it does:** A slash in a title makes a namespace path.
- **Rules and edge cases:**
  1. The separator is a slash.
  2. A path has up to 6 segments.
  3. A segment is 1 to 80 characters after trim.
  4. Empty segments are rejected.
  5. The whole title is at most 255 characters.
  6. Segments are case preserved and compared case insensitively.
  7. A title with a literal slash uses an escape of two slashes.
  8. Rename changes the full path.
- **Data:** none; stored in title.
- **API and events:** note create and rename routes.
- **UI:** a title field.
- **Repo placement:** `packages/core/src/knowledge/paths.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] 6 segment cap.
  - [ ] Empty segment rejected.
  - [ ] Escape works.
- **Test plan:** parse tests.
- **Sources:** `../research/logseq-inventory-02-queries.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Segments keep their own direction; the separator is not mirrored.

### KNW-561 [ ] Namespace pages

- **Parent / sub-features:** parent KNW-560. Children .1 auto, .2 children list, .3 create.
- **What it does:** A parent path shows its children.
- **Rules and edge cases:**
  1. A namespace page lists direct children, then a collapsed list of deeper ones.
  2. A missing parent shows as a virtual page that can be created.
  3. Creating it makes a real note.
  4. Children are sorted by title or updated time.
  5. A count shows per child.
  6. Virtual parents are not stored.
  7. A virtual parent is not in search results unless chosen.
  8. Deleting a parent does not delete children.
- **Data:** none.
- **API and events:** `GET /api/namespaces/[path]`.
- **UI:** a namespace page.
- **Repo placement:** `apps/web/src/components/knowledge/Namespace.tsx` (new).
- **Dependencies:** KNW-560.
- **Acceptance:**
  - [ ] Virtual not stored.
  - [ ] Children survive parent delete.
  - [ ] Counts shown.
- **Test plan:** namespace tests.
- **Sources:** `../research/logseq-inventory-02-queries.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List mirrors.

### KNW-562 [ ] Moving a branch

- **Parent / sub-features:** parent KNW-560. Children .1 rename, .2 links, .3 preview.
- **What it does:** Renaming a parent renames descendants.
- **Rules and edge cases:**
  1. The dialog shows how many notes change before applying.
  2. Links to renamed notes are updated.
  3. Collisions block the whole operation and list conflicts.
  4. Maximum 500 notes per move.
  5. The move is one history entry per note.
  6. Undo reverses the whole move.
  7. Locked or unreadable notes block the move.
  8. The result reports counts.
- **Data:** none.
- **API and events:** `POST /api/namespaces/move`.
- **UI:** a move dialog.
- **Repo placement:** `packages/core/src/knowledge/path-move.ts` (new).
- **Dependencies:** KNW-560, KNW-052.
- **Acceptance:**
  - [ ] Collision blocks all.
  - [ ] 500 cap.
  - [ ] Undo is whole.
- **Test plan:** move tests.
- **Sources:** `../research/logseq-inventory-02-queries.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

### KNW-563 [ ] Breadcrumbs and navigation

- **Parent / sub-features:** parent KNW-560. Children .1 crumbs, .2 collapse, .3 keyboard.
- **What it does:** The path shows as breadcrumbs.
- **Rules and edge cases:**
  1. Each segment is a link to its namespace page.
  2. Long paths collapse the middle to an ellipsis menu.
  3. The sidebar can group by namespace.
  4. Keyboard moves up one segment with a shortcut.
  5. Breadcrumbs are text for screen readers.
  6. Virtual segments are shown in a lighter style.
  7. Segment links do not create notes by click.
  8. Copy path copies the full title.
- **Data:** none.
- **API and events:** none.
- **UI:** breadcrumbs.
- **Repo placement:** `apps/web/src/components/knowledge/PathCrumbs.tsx` (new).
- **Dependencies:** KNW-560.
- **Acceptance:**
  - [ ] Click never creates.
  - [ ] Collapse works.
  - [ ] Accessible text.
- **Test plan:** crumb tests.
- **Sources:** `../research/logseq-inventory-02-queries.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Crumbs mirror; separators flip direction.

### KNW-564 [ ] Paths in export

- **Parent / sub-features:** parent KNW-560. Children .1 folders, .2 names, .3 collisions.
- **What it does:** Paths become folders on export.
- **Rules and edge cases:**
  1. Each segment becomes a folder, the last a file.
  2. Illegal file characters are replaced and reported.
  3. Case collisions on case insensitive systems are renamed with a suffix.
  4. Import turns folders back into paths on request.
  5. The folder depth cap is 6.
  6. The report lists renamed paths.
  7. Round trip preserves titles.
  8. Virtual parents produce no file.
- **Data:** none.
- **API and events:** export routes.
- **UI:** export options.
- **Repo placement:** `packages/core/src/knowledge/path-export.ts` (new).
- **Dependencies:** KNW-560.
- **Acceptance:**
  - [ ] Titles survive round trip.
  - [ ] Collisions renamed and reported.
  - [ ] No virtual files.
- **Test plan:** round trip test.
- **Sources:** `../research/logseq-inventory-02-queries.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Folder names are written in NFC.
