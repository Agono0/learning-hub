# 06.11 Page designer: layout sharing, import and export

**Status:** reachable - `packages/core/src/online/index.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/designer` (layout document types described in DSG-002), `packages/core/src/online/index.ts` (`communityItemSchema` with deck and course kinds), `apps/worker/src/index.ts` (signed publish, 512 KB body cap) and `packages/core/src/plugin.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-1100 Layout document export

- **Parent / sub-features:** child of DSG-002, children DSG-1100.1 (file), DSG-1100.2 (contents), DSG-1100.3 (redaction)
- **What it does:** A user can export a layout as a single JSON file that another person can import, containing placements, widget settings and style, and nothing that identifies the user.
- **Rules and edge cases:**
  - 1. The file is `layout.json` with `schemaVersion`, `name`, `surface`, `placements`, `style` and `widgets` settings.
  - 2. It never contains user ids, database ids, database names, page ids or any data rows, only the settings needed to render the layout.
  - 3. A widget setting that references a source (a database or a view) is exported as a placeholder with a label, so the importer is asked to pick their own source.
  - 4. The file name is `name--YYYY-MM-DD.layout.json` with unsafe characters removed.
  - 5. Export refuses a layout that fails lint with errors, and lists the warnings in the file under `exportWarnings`.
  - 6. A layout over 512 KB is refused with the size and the largest contributing widget settings.
  - 7. The export dialog states plainly what is included and what is left out.
- **Data:** `LayoutExport` schema.
- **API and events:** events `layout.exported` with byte size.
- **UI:** export dialog with an include list and a size estimate.
- **Repo placement:** core `packages/core/src/designer/export.ts` (new).
- **Dependencies:** DSG-002, DSG-905.
- **Acceptance:**
  - [ ] No identifying ids in the file.
  - [ ] Sources become placeholders.
  - [ ] Lint errors block export.
  - [ ] Size limit enforced.
- **Test plan:** unit (serialize a layout with every widget type, scan output for ids), manual script (export and inspect the file).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout export.
- **Arabic and RTL:** The file records the layout's direction setting; text labels inside widget settings keep their own direction.

### DSG-1101 Layout import and validation

- **Parent / sub-features:** child of DSG-1100, children DSG-1101.1 (validation), DSG-1101.2 (source mapping), DSG-1101.3 (preview)
- **What it does:** Import validates a layout file against the schema, maps placeholders to the importer's own sources and previews the result before saving.
- **Rules and edge cases:**
  - 1. Validation checks `schemaVersion`, unknown widget types, constraint violations and duplicate placement ids.
  - 2. An unknown widget type is dropped with a list of what was dropped, not silently kept.
  - 3. Each source placeholder must be mapped to an existing source the importer can read; unmapped placeholders leave the widget out and say so.
  - 4. The import preview renders with the importer's theme and data, never the exporter's theme.
  - 5. Import never overwrites an existing layout; it creates a new one named after the file with a numeric suffix when needed.
  - 6. A file from a newer schema version is refused with the version number.
  - 7. The import report lists imported widgets, dropped widgets and mapped sources, and can be copied.
- **Data:** import report object.
- **API and events:** events `layout.imported` with counts.
- **UI:** import flow with a mapping step, a preview and a report.
- **Repo placement:** core `packages/core/src/designer/import.ts` (new), UI in the designer.
- **Dependencies:** DSG-1100, DSG-901.
- **Acceptance:**
  - [ ] Unknown widgets are dropped and reported.
  - [ ] Unmapped sources never produce a broken widget.
  - [ ] Import never overwrites.
  - [ ] Newer schema is refused by version.
- **Test plan:** unit (fixtures: unknown widget, missing source, newer version), UI (full import flow).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout import.
- **Arabic and RTL:** The imported layout keeps its own direction setting and the preview applies the importer's locale.

### DSG-1102 Share a layout as a link

- **Parent / sub-features:** child of DSG-1100, children DSG-1102.1 (link), DSG-1102.2 (permissions), DSG-1102.3 (revoke)
- **What it does:** A layout can be shared as a link that opens a read only preview with an import action, and the owner can revoke the link at any time.
- **Rules and edge cases:**
  - 1. The link carries an unguessable token and resolves to the exported layout document, not to the live page.
  - 2. Opening the link shows the preview with the owner's theme if it is installed for the viewer, else neutral tokens, and an import button.
  - 3. Revoking the link invalidates it within 5 seconds and the preview shows a plain "no longer available" message.
  - 4. A shared layout link never grants read access to the page's content, only to the layout definition.
  - 5. Links expire after 90 days unless the owner extends them, and the expiry date is shown when creating the link.
  - 6. The preview page is not indexed and carries no metadata about the owner beyond a display name the owner chose to show.
  - 7. Each link records a view count for the owner only.
- **Data:** `layout_share` with token hash, expiry, view count.
- **API and events:** events `layout.link.created`, `layout.link.revoked`.
- **UI:** share dialog with an expiry choice, a copy link action and a revoke list.
- **Repo placement:** worker route plus core export module.
- **Dependencies:** DSG-1100, PRM-003.
- **Acceptance:**
  - [ ] Link never grants content access.
  - [ ] Revocation takes effect within 5 seconds.
  - [ ] Expiry is enforced and shown.
  - [ ] Page is not indexable.
- **Test plan:** handler (create, open, revoke, expire), manual script (open the link signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout sharing.
- **Arabic and RTL:** The preview page is translated and mirrors; the token and expiry date stay left to right.

### DSG-1103 Layout library

- **Parent / sub-features:** child of DSG-1100, children DSG-1103.1 (list), DSG-1103.2 (duplicate), DSG-1103.3 (defaults)
- **What it does:** A library lists the user's layouts per surface, lets them duplicate one, set a default and see where each layout is used.
- **Rules and edge cases:**
  - 1. The list groups by surface and shows name, updated time, entry count and a small thumbnail rendered from the layout.
  - 2. Duplicating copies everything including widget settings, names it "name copy", and never copies sharing links.
  - 3. Setting a default applies to new pages of that surface only, never to existing pages.
  - 4. "Used by" counts pages that reference the layout and lists the first 10.
  - 5. Deleting a layout that pages use asks for confirmation and shows the count; the pages fall back to the surface default.
  - 6. Thumbnails are generated once per change, not per list view.
  - 7. The library is searchable by name and filterable by surface.
- **Data:** layout index with `usedByCount`.
- **API and events:** events `layout.duplicated`, `layout.deleted`.
- **UI:** grid or list view with a thumbnail and a context menu.
- **Repo placement:** designer library screen and store.
- **Dependencies:** DSG-1100, DSG-800.
- **Acceptance:**
  - [ ] Duplicate never copies share links.
  - [ ] Default affects new pages only.
  - [ ] Delete shows the usage count.
  - [ ] Thumbnails are cached per change.
- **Test plan:** UI (duplicate, delete in use, set default), handler (usage count accuracy).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout library.
- **Arabic and RTL:** Names keep their own direction; the list and thumbnails mirror.

### DSG-1104 Layout sync across devices

- **Parent / sub-features:** child of DSG-1103, children DSG-1104.1 (sync), DSG-1104.2 (conflicts), DSG-1104.3 (device exceptions)
- **What it does:** Layouts sync across a user's devices, with a defined conflict rule and an explicit way to keep a device's own version.
- **Rules and edge cases:**
  - 1. Layout documents sync as whole documents with a `revision` number and the device id that wrote it.
  - 2. When two devices edit the same layout, the higher revision wins; an equal revision with different content keeps the local one and saves the remote as "name (from other device)".
  - 3. A conflict never merges placements automatically, because a half merged grid is worse than two clean versions.
  - 4. The user can mark a layout as local only on one device; local only layouts never sync and are labelled.
  - 5. Sync runs on change and on app start, with a 5 second debounce.
  - 6. A layout deleted on one device deletes on others, with a 7 day tombstone so an offline device does not resurrect it.
  - 7. Sync failures never block editing; the layout stays local with a "not synced" badge.
- **Data:** `revision`, `lastWriterDevice`, tombstones.
- **API and events:** events `layout.sync.conflict`.
- **UI:** badge for local only and not synced, and a conflict banner with both versions.
- **Repo placement:** sync module for pages and layouts.
- **Dependencies:** DSG-1103.
- **Acceptance:**
  - [ ] Conflict rule is deterministic.
  - [ ] Tombstones stop resurrection.
  - [ ] Sync failure never blocks editing.
  - [ ] Local only layouts never upload.
- **Test plan:** unit (conflict resolution matrix), manual script (edit offline on two devices, reconnect).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout sync.
- **Arabic and RTL:** Sync is content neutral; the conflict banner is translated and mirrors.

### DSG-1105 Layout schema migration

- **Parent / sub-features:** child of DSG-1100, children DSG-1105.1 (versions), DSG-1105.2 (migration), DSG-1105.3 (failure)
- **What it does:** Older layout documents are migrated to the current schema on open, with a recorded step chain and a safe failure path.
- **Rules and edge cases:**
  - 1. Every schema change adds a numbered migration step; steps run in order from the document's version to the current one.
  - 2. Each step is a pure function on the document, tested with a fixture from the version it upgrades.
  - 3. Migration runs on open and the result is saved with the new version only after the layout renders successfully once.
  - 4. A migration failure keeps the original document, opens the layout read only with a notice, and offers an export of the original.
  - 5. A document newer than the app is opened read only with the version named.
  - 6. Migration never drops a widget; unknown fields are kept in an `unmigrated` bag and written back on save.
  - 7. The migration chain is covered by a test that loads the oldest supported fixture and asserts the current schema.
- **Data:** `schemaVersion`, `unmigrated` bag.
- **API and events:** events `layout.migration.failed` with version and step.
- **UI:** read only notice with an export action.
- **Repo placement:** core `packages/core/src/designer/migrations/` (new folder, one file per step).
- **Dependencies:** DSG-1101.
- **Acceptance:**
  - [ ] Steps are ordered and pure.
  - [ ] Failure preserves the original.
  - [ ] Unknown fields survive a round trip.
  - [ ] Oldest fixture migrates to current.
- **Test plan:** unit (fixture per version, failure injection), handler (save after migration).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout schema versioning.
- **Arabic and RTL:** Migration is direction neutral; a layout's direction setting is preserved across steps.

### DSG-1106 Layout ownership and transfer

- **Parent / sub-features:** child of DSG-1103, children DSG-1106.1 (owner), DSG-1106.2 (transfer), DSG-1106.3 (leave)
- **What it does:** Every layout has one owner, can be transferred to another member of the same space, and stays usable if the owner leaves.
- **Rules and edge cases:**
  - 1. The owner is the creator by default and is the only one who can delete or transfer it.
  - 2. Editors can change placements and settings; viewers can preview and duplicate.
  - 3. Transfer requires the recipient to accept, and until they do the current owner keeps control.
  - 4. If an owner's account is removed, ownership passes to the space admin, not to a random editor.
  - 5. A layout with no owner after a transfer failure falls back to the space admin and is marked in the library.
  - 6. Share links created by the previous owner keep working unless the new owner revokes them.
  - 7. A personal space layout can never be transferred to a team space without an explicit copy, because permissions differ.
- **Data:** `ownerId`, `role` per member, `transferPending`.
- **API and events:** events `layout.transfer.requested`, `layout.transfer.accepted`.
- **UI:** member roles in the layout menu and a transfer dialog.
- **Repo placement:** permissions module for pages and layouts.
- **Dependencies:** DSG-1103, PRM-003, MKT-500.
- **Acceptance:**
  - [ ] Only the owner can delete or transfer.
  - [ ] Transfer needs acceptance.
  - [ ] Orphaned layouts go to the admin.
  - [ ] Cross space transfer requires a copy.
- **Test plan:** handler (role matrix, transfer flow, owner removal), manual script (transfer and revoke).
- **Sources:** our design.
- **Baseline:** `[~]` page permissions exist in the pages area; layout ownership is not defined.
- **Arabic and RTL:** Role labels are translated; names keep their own direction.
