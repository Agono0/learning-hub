# 06.22 Page designer: history and restore

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the pages area (page model in DSG-001) and the layout sync rules in DSG-1104. Everything below is our design unless a Sources line says otherwise.

### DSG-2200 What the history records

- **Parent / sub-features:** child of DSG-001, children DSG-2200.1 (events), DSG-2200.2 (granularity), DSG-2200.3 (retention)
- **What it does:** Every change to a page records who, when and what changed, at the level of a group of blocks rather than every keystroke.
- **Rules and edge cases:**
  - 1. Recorded: block added, removed, edited, moved, property changed, style changed, layout changed, access changed, page renamed, page moved.
  - 2. Edits to the same block by the same person within 5 minutes merge into one entry, so typing does not create hundreds of rows.
  - 3. Each entry stores a diff of the affected blocks, not a full copy of the page.
  - 4. A full snapshot is taken every 50 entries or every 24 hours, whichever comes first, so restore has a base.
  - 5. History is kept for 90 days for free tier and is not deleted when a page is archived.
  - 6. History entries respect permissions: a reader sees only entries for blocks they can read.
  - 7. The history never stores comment bodies or note content, only that a change happened (DSG-2105).
- **Data:** history entries with diffs, snapshots.
- **API and events:** none.
- **UI:** a history panel with grouped entries.
- **Repo placement:** page history module.
- **Dependencies:** DSG-001, DSG-2001.
- **Acceptance:**
  - [ ] Five minute merge per block per person.
  - [ ] Diffs, not full copies.
  - [ ] Snapshots every 50 entries or 24 hours.
  - [ ] Permissions applied.
- **Test plan:** unit (merge window, snapshot cadence), handler (permission filtering).
- **Sources:** our design.
- **Baseline:** `[ ]` no page history.
- **Arabic and RTL:** Entries are translated; names keep their own direction.

### DSG-2201 Viewing and comparing versions

- **Parent / sub-features:** child of DSG-2200, children DSG-2201.1 (compare), DSG-2201.2 (rendering), DSG-2201.3 (navigation)
- **What it does:** Any two points in the history can be compared, with a block level diff and a rendered side by side view.
- **Rules and edge cases:**
  - 1. Compare takes two entries and shows added, removed and changed blocks with their text.
  - 2. Side by side rendering uses the current theme for both sides, so the diff is about content, not styling.
  - 3. A style only change shows a token level diff instead of a text diff.
  - 4. Comparing across more than 30 days loads lazily and shows a progress indicator for large pages.
  - 5. The comparison is read only and never writes anything.
  - 6. Keyboard navigation moves between changed blocks with a shortcut, and the count of changes is announced.
  - 7. A comparison can be exported as text for a review note.
- **Data:** none new.
- **API and events:** none.
- **UI:** a compare view with a change list and side by side panes.
- **Repo placement:** page history module.
- **Dependencies:** DSG-2200.
- **Acceptance:**
  - [ ] Block level diff with text.
  - [ ] Same theme on both sides.
  - [ ] Style only change shows tokens.
  - [ ] Read only.
- **Test plan:** UI (compare across edits), a11y (keyboard between changes), manual script (export the comparison).
- **Sources:** our design.
- **Baseline:** `[ ]` no compare view.
- **Arabic and RTL:** Both panes render in the page direction; the change list mirrors.

### DSG-2202 Restoring a version

- **Parent / sub-features:** child of DSG-2201, children DSG-2202.1 (restore), DSG-2202.2 (safety), DSG-2202.3 (scope)
- **What it does:** A user with edit rights can restore the page to an earlier point, with a preview of what will change and a new history entry for the restore itself.
- **Rules and edge cases:**
  - 1. Restore always creates a new entry; it never rewrites or deletes history.
  - 2. Before restoring, the user sees a diff of what will change, counted by block.
  - 3. Blocks added since the restore point are removed, and the preview states the count.
  - 4. Restoring never changes page permissions, sharing links or the page's place in the tree.
  - 5. Restore is undoable by restoring the entry created by the restore itself.
  - 6. A restore on a page with unsaved local changes asks once and discards them on confirmation.
  - 7. Comments and suggestions are untouched by a restore.
- **Data:** restore entry with target entry id.
- **API and events:** events `page.restored`.
- **UI:** a restore action with a diff preview.
- **Repo placement:** page history module, page editor.
- **Dependencies:** DSG-2201, DSG-2100.
- **Acceptance:**
  - [ ] History never rewritten.
  - [ ] Counts shown before restore.
  - [ ] Permissions and links untouched.
  - [ ] Restore is itself undoable.
- **Test plan:** handler (restore and re-restore), UI (preview counts), manual script (restore with unsaved changes).
- **Sources:** our design.
- **Baseline:** `[ ]` no restore.
- **Arabic and RTL:** Preview text is translated; block text keeps its own direction.

### DSG-2203 Restoring a single block

- **Parent / sub-features:** child of DSG-2202, children DSG-2203.1 (block restore), DSG-2203.2 (placement), DSG-2203.3 (limits)
- **What it does:** A user can restore one block to an earlier version of itself without touching the rest of the page.
- **Rules and edge cases:**
  - 1. The block history shows that block's versions with a text diff per version.
  - 2. Restoring a block replaces its content and properties and keeps its position and id.
  - 3. A block that was deleted cannot be restored individually; the page restore path is the only way, and the panel says so.
  - 4. Restoring a block that has been moved since its old version keeps the current position.
  - 5. Block restore is one undo step and creates one history entry.
  - 6. A block whose type changed in the meantime cannot be restored to an older type without confirmation.
  - 7. Restoring a restricted block requires membership in its audience.
- **Data:** block level history entries.
- **API and events:** events `block.restored`.
- **UI:** a version list in the block menu.
- **Repo placement:** page history module, block editor.
- **Dependencies:** DSG-2202, DSG-2000.
- **Acceptance:**
  - [ ] Position and id kept.
  - [ ] Deleted block handled by the page path.
  - [ ] One undo step.
  - [ ] Audience membership required.
- **Test plan:** UI (restore a moved block), handler (permission check).
- **Sources:** our design.
- **Baseline:** `[ ]` no block restore.
- **Arabic and RTL:** The version list is translated; diffs show direction correctly.

### DSG-2204 History for offline edits

- **Parent / sub-features:** child of DSG-2200, children DSG-2204.1 (offline), DSG-2204.2 (merge), DSG-2204.3 (conflict)
- **What it does:** Edits made offline appear in the history when they sync, attributed to the person and time they were made, with conflicts shown as separate entries.
- **Rules and edge cases:**
  - 1. An offline edit records the local time it was made, not the sync time.
  - 2. Synced offline edits appear in chronological order among other entries.
  - 3. A conflicting offline edit that lost to a newer remote version is kept in the history as a rejected entry with its content, so nothing is lost silently.
  - 4. A rejected entry can be restored as a new edit with one action.
  - 5. The history marks offline entries with a small icon so the origin is clear.
  - 6. Merging never rewrites an existing entry.
  - 7. A device that has been offline for more than 7 days is refused a sync and told to refresh first, so history stays coherent.
- **Data:** entries with `origin: offline`.
- **API and events:** events `page.synced` with conflict count.
- **UI:** an origin icon and a rejected entry list.
- **Repo placement:** page history module, sync module.
- **Dependencies:** DSG-2200, DSG-1104.
- **Acceptance:**
  - [ ] Local time recorded.
  - [ ] Rejected edits preserved.
  - [ ] One click restore of a rejected edit.
  - [ ] 7 day offline limit.
- **Test plan:** unit (chronological merge), handler (stale device sync), manual script (restore a rejected edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline history.
- **Arabic and RTL:** Icons sit at the end edge; entries are translated.

### DSG-2205 History for a whole space

- **Parent / sub-features:** child of DSG-2200, children DSG-2205.1 (space view), DSG-2205.2 (filters), DSG-2205.3 (privacy)
- **What it does:** A space admin can see recent changes across all pages in the space, filtered by person or by page, to answer "who changed what".
- **Rules and edge cases:**
  - 1. The space view lists the last 200 entries with page name, person, action and time.
  - 2. Filters: person, page, action type and date range.
  - 3. Entries for pages the admin cannot read are excluded entirely.
  - 4. Block level changes on restricted blocks show only that a change happened, not its content.
  - 5. The view is read only and links to the page history for details.
  - 6. Only space admins can open it, and opening it is recorded in the audit log.
  - 7. The view never exposes comment bodies or note content.
- **Data:** none new.
- **API and events:** none.
- **UI:** a space activity screen with filters.
- **Repo placement:** page history module, space admin screens.
- **Dependencies:** DSG-2200, MKT-500.
- **Acceptance:**
  - [ ] 200 entry cap with filters.
  - [ ] Unreadable pages excluded.
  - [ ] Restricted content not shown.
  - [ ] Admin access recorded.
- **Test plan:** handler (permission matrix), UI (filters), manual script (check the audit entry).
- **Sources:** our design.
- **Baseline:** `[ ]` no space activity view.
- **Arabic and RTL:** The screen is translated and mirrors; names keep their own direction.

### DSG-2206 History retention and export

- **Parent / sub-features:** child of DSG-2200, children DSG-2206.1 (retention), DSG-2206.2 (export), DSG-2206.3 (deletion)
- **What it does:** History has a stated retention period, can be exported for a page, and is deleted with the page after the trash period.
- **Rules and edge cases:**
  - 1. Retention is 90 days for entries and 1 year for snapshots, stated in the history panel footer.
  - 2. Export produces a text file of entries for one page, with names, times and a short description per change, and no block content.
  - 3. Export requires page read access and is recorded in the audit log.
  - 4. Deleting a page moves history to the trash with it, and permanent deletion removes both.
  - 5. An admin can request an earlier deletion of a page's history for privacy reasons, and the request is recorded.
  - 6. Retention never shortens for pages that are referenced by an open review request.
  - 7. The footer states retention plainly, so nobody assumes history is permanent.
- **Data:** retention policy per plan tier.
- **API and events:** events `history.exported`.
- **UI:** an export action and a retention line.
- **Repo placement:** page history module.
- **Dependencies:** DSG-2200, DSG-1904.
- **Acceptance:**
  - [ ] Retention stated in the panel.
  - [ ] Export has no content.
  - [ ] Deletion removes history.
  - [ ] Privacy deletion recorded.
- **Test plan:** handler (retention job, deletion), manual script (export a page history).
- **Sources:** our design.
- **Baseline:** `[ ]` no retention policy.
- **Arabic and RTL:** The footer and export header are translated; timestamps use the locale calendar.
