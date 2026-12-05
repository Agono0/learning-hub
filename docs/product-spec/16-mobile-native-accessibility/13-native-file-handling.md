# 16.13 Native file handling and document exchange

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how the desktop and mobile builds take a file from the operating system and give one back. Verified anchors: `apps/native/src-tauri/capabilities/default.json` grants `dialog:default`, `dialog:allow-save`, `fs:allow-write-file`, `notification:default`, `log:default` and a broad `http:default`, and nothing else, so opening, saving and exporting are exactly what the current capability set allows. Research: `research/obsidian-inventory-17-mobile.md` (verified), `research/gap7-platform-accessibility-performance.md` (verified).

### NFH-001 Open a file from the operating system

- **Parent / sub-features:** NFH-000 files. Children NFH-002 save, NFH-003 associations, NFH-004 recent, NFH-005 large files, NFH-006 unwritable location, NFH-007 drag out, NFH-008 scope.
- **What it does:** A PDF, EPUB, image or Markdown file opens from the system file picker, from a drag onto the window, or from the system open with action, and lands in the library as one item.
- **Rules and edge cases:**
  1. All three entry points call one import path, so the result is identical.
  2. The picker filters to the accepted types from the intake policy (INX-004) and shows the reason for a refused type.
  3. A drag onto the window shows a drop target for the whole window, with the accepted count before drop.
  4. A drop of several files creates one batch, not one dialog per file.
  5. A drop outside an open dialog always works; a drop onto a text field inserts the path only when the user holds the modifier.
  6. The item shows the source filename and the import batch, per INX-008.
  7. Cancelling the picker leaves no state and no empty batch.
- **Data:** reads the import batch tables from INX-004.
- **API and events:** the native layer forwards a path list to the same import route; event `import.started` with the source surface.
- **UI:** a drop overlay, a picker action, and one import progress row.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (extend with an open command), `apps/web/src/platform/` file bridge (new), tests `apps/web/tests/native-open.test.ts` (new).
- **Dependencies:** INX-004, NFH-002, DSK-001.
- **Acceptance:**
  - [ ] Picker, drag and open with all produce the same item.
  - [ ] A multi file drop creates one batch.
  - [ ] A refused type names the reason.
  - [ ] Cancelling leaves nothing behind.
- **Test plan:** manual on macOS, Windows and Linux for the three entry points, unit on the shared import path.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified capability list), `research/obsidian-inventory-17-mobile.md` (verified).
- **Baseline:** `[~]` the native shell can write a file; there is no open path.
- **Arabic and RTL:** filenames in Arabic are stored as given; the drop overlay follows interface direction.

### NFH-002 Save and export to a location the user picks

- **Parent / sub-features:** NFH-001.
- **What it does:** Any export asks where to save through the system save dialog and writes only to the path the user chose.
- **Rules and edge cases:**
  1. The save dialog uses the granted `dialog:allow-save` and the write uses `fs:allow-write-file`, so no other filesystem path is touched.
  2. The default filename is the item title, with characters the platform forbids replaced and the extension kept.
  3. An existing file is confirmed by the system dialog, not by a second in-app dialog.
  4. A failed write shows the path and the reason and offers save as again.
  5. The app never writes to a remembered directory without asking, except an explicit save again to the same file, which asks once per session.
  6. After a successful save the app shows one line with the filename and a show in folder action where the platform allows it.
  7. A cancelled dialog writes nothing and reports nothing.
- **Data:** none stored; the last directory is remembered per platform, not per user.
- **API and events:** `saveFile(defaultName, bytes)` in the native layer; event `file.saved` with the extension only.
- **UI:** one save action per export surface, with the progress state for a long write.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (extend), `apps/web/src/platform/save.ts` (new), tests `apps/web/tests/native-save.test.ts` (new).
- **Dependencies:** NFH-001, INX-001, INX-002.
- **Acceptance:**
  - [ ] The dialog is the only path choice.
  - [ ] An invalid character in the title does not break the save.
  - [ ] A failed write names the path and offers save as.
  - [ ] A cancelled dialog writes nothing.
- **Test plan:** manual on three platforms with a title containing a colon and a slash, unit on filename sanitization.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified), our design.
- **Baseline:** `[~]` `fs:allow-write-file` is granted, no save flow uses it.
- **Arabic and RTL:** Arabic filenames save as typed; right-to-left marks in a filename are stripped from the default suggestion only.

### NFH-003 File associations and the open with claim

- **Parent / sub-features:** NFH-001.
- **What it does:** The desktop build can be chosen as the handler for PDF and EPUB, and the claim is honest about what the app does with the file.
- **Rules and edge cases:**
  1. Associations are offered in settings, never taken silently at install.
  2. The claim covers PDF, EPUB and our own archive format, and nothing else.
  3. Opening an associated file while the app is closed starts the app and imports it (DPL-003 cold start).
  4. Opening a second file while the app runs imports it and opens it, keeping the first open.
  5. Removing the association is one action in settings and takes effect without a restart.
  6. The settings screen states that the operating system may still ask the user which app to use.
  7. A file with our association but a refused type is refused with the intake policy reason.
- **Data:** none.
- **API and events:** association registration through the native bundle configuration; event `file.opened_externally`.
- **UI:** a settings row per type with a toggle and a line about the system dialog.
- **Repo placement:** `apps/native/src-tauri/` bundle configuration, `apps/web/app/settings/` (extend), manual scripts in `apps/native/tests/` (new).
- **Dependencies:** NFH-001, INX-004, DPL-003.
- **Acceptance:**
  - [ ] No association is taken at install.
  - [ ] An associated file opens the app and imports.
  - [ ] Removing the association needs no restart.
- **Test plan:** manual on macOS and Windows, check of the settings copy, cold start with an associated file.
- **Sources:** `research/obsidian-inventory-17-mobile.md` (verified), our design.
- **Baseline:** `[ ]` no association is claimed.
- **Arabic and RTL:** the settings copy follows interface direction.

### NFH-004 Recent files and reopening after a restart

- **Parent / sub-features:** NFH-001.
- **What it does:** After a restart the app offers the documents that were open, with the reading position, and never reopens a file it can no longer reach.
- **Rules and edge cases:**
  1. The recent list holds the last ten opened documents with their position and the time.
  2. A document whose file was moved is listed with a relink action and a missing mark, not silently dropped.
  3. Restoring on launch is a setting, off by default on a shared machine profile.
  4. A restored document opens at its stored position, not at page one.
  5. The recent list can be cleared in one action, and clearing it does not delete anything.
  6. A document deleted in the app is removed from the recent list.
  7. The list never shows a document the user no longer has access to.
- **Data:** `recent_documents` (document id, opened at, position), migration `046` (placeholder).
- **API and events:** `GET /api/reading/recent`; event `reading.recent_opened`.
- **UI:** a recent section on the home screen and a restore prompt after an unexpected exit.
- **Repo placement:** `apps/web/app/reading/` (extend), `packages/core/src/reading/recent.ts` (new), tests `packages/core/tests/recent.test.ts` (new).
- **Dependencies:** NFH-001, PGM-001.
- **Acceptance:**
  - [ ] The list holds ten and shows positions.
  - [ ] A moved file shows a relink action.
  - [ ] Clearing removes nothing from the library.
  - [ ] No inaccessible document appears.
- **Test plan:** unit on the list cap and the missing file case, manual restart and restore.
- **Sources:** our design.
- **Baseline:** `[ ]` no recent list exists.
- **Arabic and RTL:** titles show as given; times format per locale.

### NFH-005 Large files and long imports

- **Parent / sub-features:** NFH-001.
- **What it does:** A large PDF or a big folder imports with visible progress, a cancel that actually stops the work, and no frozen window.
- **Rules and edge cases:**
  1. Progress is per file and overall, with the current file named.
  2. Cancel stops after the current file and leaves the completed files imported, and the report says so.
  3. Import work runs off the interface thread, so the window stays responsive and the reading view stays usable.
  4. A file over the size cap is refused before reading it fully when the size is known.
  5. A file that takes longer than 30 seconds shows a background state and a notification when done.
  6. A partially imported file leaves no document, per CRL-002.
  7. Memory use is bounded: a large PDF is streamed page by page rather than loaded whole.
- **Data:** import batch progress fields.
- **API and events:** progress through the existing batch record; event `import.progress`.
- **UI:** a progress row with file name, counts and cancel, plus a background badge after 30 seconds.
- **Repo placement:** `packages/core/src/import/progress.ts` (new), `apps/worker/src/` long import job, tests `packages/core/tests/import-progress.test.ts` (new).
- **Dependencies:** NFH-001, INX-004, CRL-002.
- **Acceptance:**
  - [ ] The window stays responsive during a large import.
  - [ ] Cancel stops and reports what completed.
  - [ ] A partial file leaves no document.
  - [ ] Memory stays bounded on a large PDF.
- **Test plan:** manual import of a 400 MB PDF and a 2000 file folder, cancel halfway, memory check during the run.
- **Sources:** our design; the partial write rule is CRL-002.
- **Baseline:** `[ ]` no import progress exists.
- **Arabic and RTL:** file names show as given; counts format per locale.

### NFH-006 Read-only and unwritable locations

- **Parent / sub-features:** NFH-001.
- **What it does:** When the chosen location cannot be written, the app says exactly that and offers another location, instead of a generic failure.
- **Rules and edge cases:**
  1. A permission denial, a read-only volume, a full disk and a locked file are four distinct messages.
  2. Each message names the location and the next action.
  3. The save dialog reopens at the last writable directory, not the failed one.
  4. A disk full failure keeps the export data so save as can retry without re-exporting.
  5. A locked file names the other program when the platform reports it.
  6. The app never retries a write to the same failing path automatically.
  7. The failure is announced to a screen reader and the details toggle holds the technical code.
- **Data:** none.
- **API and events:** the native layer returns a typed error kind, not a raw message.
- **UI:** an error block in the export surface with one action and a details toggle.
- **Repo placement:** `apps/web/src/platform/save.ts` (extend), `packages/core/src/files/errors.ts` (new), tests `packages/core/tests/file-errors.test.ts` (new).
- **Dependencies:** NFH-002, CAX-008.
- **Acceptance:**
  - [ ] The four failure kinds show four distinct messages.
  - [ ] Retry reopens at a writable directory.
  - [ ] A full disk keeps the export for a retry.
- **Test plan:** manual on a read-only volume and a full disk image, unit on the error mapping.
- **Sources:** our design.
- **Baseline:** `[ ]` no typed file errors exist.
- **Arabic and RTL:** messages follow interface language.

### NFH-007 Drag out of the app and clipboard handoff

- **Parent / sub-features:** NFH-001.
- **What it does:** An item, a page or an exported file can be dragged out to the desktop or another app, and copying gives the useful form of the content.
- **Rules and edge cases:**
  1. Dragging a document out writes a real file to the temporary export directory and hands the system its path.
  2. Dragging a page out exports that page as PDF or PNG, per the drag modifier.
  3. Copy on a selection gives text with its source link; copy on an item gives the title and link; copy on a page image gives the image.
  4. A copy never puts ink or a signature on the clipboard unless the user copied that page image.
  5. Temporary drag files are cleaned up on next launch.
  6. A drag out of a read only shared document gives the exported copy, not an editable one.
  7. The clipboard content carries no tracking parameters, per DPL-008.
- **Data:** none.
- **API and events:** native drag and clipboard bridge; no server route.
- **UI:** draggable item rows and page tiles with a drag handle, plus copy actions in the context menu.
- **Repo placement:** `apps/web/src/platform/drag.ts` (new), tests `apps/web/tests/native-drag.test.ts` (new).
- **Dependencies:** NFH-002, INX-001, DPL-008.
- **Acceptance:**
  - [ ] A dragged document lands as a real file.
  - [ ] A page drag exports the chosen format.
  - [ ] Copy forms match the three stated cases.
  - [ ] Temporary files are cleaned up.
- **Test plan:** manual drag to desktop and to two other apps, check of the clipboard in a plain text editor.
- **Sources:** our design.
- **Baseline:** `[ ]` no drag out exists.
- **Arabic and RTL:** copied text keeps its direction marks so it pastes correctly into an RTL document.

### NFH-008 Reaching a file again after a restart

- **Parent / sub-features:** NFH-001.
- **What it does:** A document opened from outside is reopened from our own copy, so a moved or deleted original never breaks the library, and the link back to the original is optional.
- **Rules and edge cases:**
  1. On import the file's bytes are stored once in our own storage; the original path is kept only as a reference.
  2. Reopening uses our copy and never the original path, so a moved file still opens.
  3. The original path is shown in the item detail with a relink action when the file is gone.
  4. Relinking points the reference at a new file without importing it twice.
  5. A platform that requires a security scoped bookmark stores one and renews it on open, and a revoked bookmark is reported as a relink case.
  6. Removing our copy is not offered while the original is missing, since the item would then be unrecoverable.
  7. Export always writes a fresh file to the chosen location; it never writes back to the original path.
- **Data:** `documents.source_reference` JSON (path, bookmark, last seen at), migration `046` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/relink`; event `reading.relinked`.
- **UI:** a source line in the item detail with the path and a relink action.
- **Repo placement:** `packages/core/src/files/reference.ts` (new), tests `packages/core/tests/file-reference.test.ts` (new).
- **Dependencies:** NFH-001, NFH-004, INX-007.
- **Acceptance:**
  - [ ] A moved original does not break reopening.
  - [ ] Relink does not duplicate the document.
  - [ ] A revoked bookmark shows the relink case.
  - [ ] Export never writes to the original path.
- **Test plan:** unit on the reference kinds, manual move of an original file, manual relink.
- **Sources:** our design.
- **Baseline:** `[ ]` no source reference is stored.
- **Arabic and RTL:** paths with Arabic segments are stored and shown as given.
