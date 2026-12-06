# 03.30 Database lifecycle, appearance and watching (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (database concepts, ideas), `../research/appflowy-inventory-02-databases-views.md` (view and database concepts, ideas).

These entries cover the database as an object: creating it, naming and dressing it, moving and archiving it, and watching it for changes. Templates and duplication live in DBS-075 to DBS-084 (pinned); trash lives in DBS-226 (pinned).

### DBS-384 Creating a database

- **Parent / sub-features:** DBS-001. Children: DBS-075 (templates), DBS-170 (import path).
- **What it does:** every way a database comes into existence.
- **Rules and edge cases:**
  1. Paths: new full-page database, inline database on an existing page, from a template (DBS-077 picker), from import (DBS-170 family), from table conversion (DBS-338), by duplication (DBS-080) (proposal; all converge on one creation pipeline).
  2. A new database starts with: a title property, one default view (grid, named per the locale's "Table" default), created and edited stamps (DBS-289 family) (proposal; pinned minimal set).
  3. Inline versus full-page is a placement choice, not a database kind: the same database can gain other placements via linked views (DBS-335, pinned) and an inline database can be "opened as full page" and back without data change (proposal).
  4. Creation inside a locked structure requires structure-admin (DBS-252 family, pinned).
  5. The default title is the localized "Untitled database"; titles are never required (proposal; empty titles render as the placeholder, per the DBS-180 title rules).
- **Data:** standard database and view records.
- **API and events:** `db.create` (existing path per DBS-001, verify the exact route at implementation).
- **UI:** creation dialog, placement choice, template picker hook.
- **Repo placement:** core creation pipeline (new), web dialog (new), tests (new).
- **Dependencies:** DBS-001, DBS-075, DBS-077, DBS-080, DBS-170, DBS-180, DBS-252, DBS-289, DBS-335, DBS-338.
- **Acceptance:**
  - [ ] Each path produces the same minimal record set (fixture compare).
  - [ ] Placement independence test (inline to full page and back).
  - [ ] Permission test.
- **Test plan:** unit; UI.
- **Sources:** creation paths per `notion-inventory-01-databases.md` (ideas); rules proposal.
- **Baseline:** [x] creating a database writes the `databases` row and its page (`packages/db/src/repos/databases.ts`, `packages/db/src/migrations/047-databases.ts`); covered by `packages/db/tests/databases-repo.test.ts`.
- **Arabic and RTL:** default names localize.

### DBS-385 Database appearance: icon, cover and description

- **Parent / sub-features:** DBS-001. Children: BLK-290 (page icon cousin).
- **What it does:** a database carries an icon, an optional cover and a description shown on its page and in pickers.
- **Rules and edge cases:**
  1. Icon: emoji (the shared picker, BLK-028 family) or an uploaded image; none by default (proposal; same rules as pages, one picker implementation).
  2. Cover: an uploaded image or a gradient from the design-token palette; positions center-cropped with a focal-point picker (proposal; BLK-290's family rules).
  3. Description: plain text, 500 characters max, shown under the title on the database page and as picker tooltips (proposal; no rich text, pinned).
  4. Appearance is per database, not per view (proposal; views carry layout, not identity).
  5. Appearance syncs everywhere the database appears: page header, sidebars, relation pickers, linked view headers (proposal; one source of truth, DBS-003's sync).
- **Data:** icon, cover, description fields on the database record (new migration, number assigned at implementation).
- **API and events:** standard change events.
- **UI:** pickers, header rendering.
- **Repo placement:** core fields (new), web header (new), tests (new).
- **Dependencies:** BLK-028, BLK-290, DBS-001, DBS-003, design tokens.
- **Acceptance:**
  - [ ] Sync-across-surfaces test.
  - [ ] Description cap test.
  - [ ] Focal-point persistence test.
- **Test plan:** unit; visual.
- **Sources:** proposal.
- **Baseline:** [~] the database row carries `title` and `icon` (`047-databases.ts`) and the workspace edits them; a cover image and a description field were not found.
- **Arabic and RTL:** the header mirrors; Arabic descriptions are a fixture.

### DBS-386 Watching a database or row

- **Parent / sub-features:** DBS-001. Children: DBS-387 (notification content), 13 lane (delivery, coordinate).
- **What it does:** a user subscribes to changes on a database or a single row.
- **Rules and edge cases:**
  1. Watch scopes: the whole database (any change), a view (changes visible in its filter), a single row (proposal; three scopes, one mechanism).
  2. Watchable change classes: row added, row deleted, cell changed, structure changed (properties, views), comments (BLK-348 family) (proposal; per-scope checkboxes, all on by default).
  3. Watching is per user and private: nobody sees who watches (proposal; the DBS-255 guest visibility posture).
  4. Creators auto-watch rows they create; commenters auto-watch threads they join (BLK-351 rule 1, aligned); both can unwatch (proposal).
  5. View-scope watches re-evaluate membership: a row entering or leaving the filter notifies as added or removed (proposal; pinned semantics).
- **Data:** new migration, number assigned at implementation: `database_watches` (user, scope, change classes) (new).
- **API and events:** `watch:set|get|clear` (proposal); change detection hooks into the DBS-272 live update events.
- **UI:** the watch bell on database, view and row surfaces.
- **Repo placement:** core (new), db repo (new), web affordances (new), tests (new).
- **Dependencies:** BLK-348, BLK-351, DBS-001, DBS-003, DBS-255, DBS-272.
- **Acceptance:**
  - [ ] Per-scope fan-out tests.
  - [ ] View-membership enter/leave notification test.
  - [ ] Privacy test (watch lists never render).
- **Test plan:** unit; integration.
- **Sources:** watch concepts per `appflowy-inventory-02-databases-views.md` (ideas); rules proposal.
- **Baseline:** [ ] no watching a database or row: nothing in `packages/core/src/databases` or the handlers records a watcher.
- **Arabic and RTL:** bell states and labels localize.

### DBS-387 Watch notifications and digests

- **Parent / sub-features:** DBS-386. Children: 13 lane (delivery and settings, coordinate).
- **What it does:** what a watcher receives.
- **Rules and edge cases:**
  1. Notification content: database name, actor, change summary ("Sam changed Status: Doing to Done on 3 rows"), deep link (proposal; counts and names, not full payloads).
  2. Batching: rapid changes by one actor within 5 minutes merge into one notification (proposal; anti-spam, aligned with DBS-243's family).
  3. A daily digest option per watch (proposal; the 13 lane owns scheduling, this entry owns the content shape: grouped by database, then by actor).
  4. The watcher's own changes never notify them (proposal; BLK-351 rule 1's no-self rule, pinned).
  5. Changes by automations (DBS-240 family) attribute to the automation, not a user, and batch separately (proposal; automation storms must not look like human activity).
- **Data:** none beyond the watch record.
- **API and events:** notification events (proposal).
- **UI:** none in the database surface.
- **Repo placement:** core event shaping (new), tests (new).
- **Dependencies:** BLK-351, DBS-240, DBS-243, DBS-386, 13 lane.
- **Acceptance:**
  - [ ] Batching window test.
  - [ ] No-self test.
  - [ ] Automation attribution test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] no watch notifications or digests: there is no watch model.
- **Arabic and RTL:** summaries localize with proper plural rules (Arabic has six plural categories; fixture with 0, 1, 2, 3, 11, 100).

### DBS-388 Renaming and title behavior

- **Parent / sub-features:** DBS-001. Children: DBS-385.
- **What it does:** the database title everywhere it shows.
- **Rules and edge cases:**
  1. The title is plain text, 200 characters max (proposal; DBS-180's title rules).
  2. Renaming propagates live to every surface (DBS-385 rule 5's list, pinned) with no reload.
  3. Renaming never breaks links: links point by id, titles render at display time (proposal; pinned architecture rule).
  4. An empty title renders the localized "Untitled database" placeholder everywhere except edit fields, where the field is empty with placeholder text (proposal; display-time placeholder, stored empty).
  5. The rename records in the activity log (DBS-259) as a structure change (proposal).
- **Data:** the title field (existing per DBS-001).
- **API and events:** standard change events.
- **UI:** inline title editing.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-001, DBS-003, DBS-180, DBS-259, DBS-385.
- **Acceptance:**
  - [ ] Live propagation test.
  - [ ] Placeholder rendering test.
  - [ ] Activity log entry test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] renaming is a database write and a property rename rewrites formula references (`renameFormulaReferences` in `packages/core/src/databases/formula-bridge.ts`); covered by `packages/db/tests/databases-repo.test.ts`.
- **Arabic and RTL:** Arabic titles with diacritics are a fixture; bidi per BLK-117.

### DBS-389 Moving a database within the workspace

- **Parent / sub-features:** DBS-001. Children: 05 lane (page tree owns placement, coordinate).
- **What it does:** relocating a database's home in the page tree.
- **Rules and edge cases:**
  1. Moving changes placement only: id, rows, views, links and watches survive (proposal; move is cheap, the DBS-371 philosophy).
  2. Linked views to the database keep working (proposal; they point by id, DBS-335).
  3. Moving into a subtree with different sharing expands or narrows effective access per the 05 lane's inheritance rules (coordinate); the move dialog warns when access widens, naming the added audience (proposal; widening is the dangerous direction).
  4. Guests lose access when their granted page no longer reaches the database (BLK-063 scope rules, coordinate); the dialog lists affected guests (proposal).
  5. The move logs in the activity log (DBS-259) with old and new placement (proposal).
- **Data:** the placement pointer (05 lane's schema).
- **API and events:** the 05 lane's move operation (coordinate).
- **UI:** the move dialog with the access warning.
- **Repo placement:** 05 lane for the move, this lane for the warning content (coordinate), tests (new).
- **Dependencies:** BLK-063, DBS-001, DBS-259, DBS-335, 05 lane.
- **Acceptance:**
  - [ ] Widening-access warning test.
  - [ ] Affected-guest listing test.
  - [ ] Linked-view survival test.
- **Test plan:** integration; UI.
- **Sources:** proposal.
- **Baseline:** [~] a database is bound to a page in a workspace (`databases.page_id` and `workspace_id` in `047-databases.ts`); moving it to another workspace was not found.
- **Arabic and RTL:** the dialog localizes and mirrors.

### DBS-390 Archiving a database

- **Parent / sub-features:** DBS-001. Children: DBS-226 (trash is the other end-state, pinned).
- **What it does:** a database goes dormant: readable, not editable, out of the way.
- **Rules and edge cases:**
  1. Archive versus trash: archived databases stay visible in a dedicated Archived section, restore intact, and never auto-purge; trash (DBS-226) is deletion with a 30-day clock (proposal; two distinct states, both recoverable).
  2. An archived database is read-only everywhere: cells, structure, comments, automations (proposal; automations on it pause, DBS-240 family, with a paused marker).
  3. Archived databases drop out of pickers (relation target pickers, linked view pickers, template creation) but existing relations and linked views keep working read-only (proposal).
  4. Search excludes archived content by default with an "include archived" toggle (proposal; the search lane owns indexing, coordinate).
  5. Unarchiving restores editability and automation activity exactly as before (proposal; state round-trip is total).
- **Data:** an `archivedAt` field (new migration, number assigned at implementation).
- **API and events:** `db.archive|unarchive` (proposal); change events.
- **UI:** the Archived section, read-only banners, the toggle.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-001, DBS-226, DBS-240, search lane (coordinate).
- **Acceptance:**
  - [ ] Read-only enforcement test across surfaces.
  - [ ] Picker exclusion with working existing relations test.
  - [ ] Round-trip test (archive, unarchive, byte-compare state).
- **Test plan:** unit; integration.
- **Sources:** archive concepts per `notion-inventory-01-databases.md` (ideas); rules proposal.
- **Baseline:** [~] archiving is the trash path: `apps/web/src/components/databases/DatabaseTrash.tsx` over the `deleted_at` column on `db_properties` and the page trash in `047-databases.ts`.
- **Arabic and RTL:** banners and section names localize.

### DBS-391 Row count and size indicators

- **Parent / sub-features:** DBS-006 (limits). Children: DBS-362 (chart perf cousin).
- **What it does:** visible signals of database size before limits bite.
- **Rules and edge cases:**
  1. The database menu shows row count and an approximate storage size (proposal; computed asynchronously, cached 5 minutes).
  2. At 80 percent of the DBS-006 row limit a hint appears in the menu; at 95 percent a banner in every view (proposal; thresholds pinned, tied to the limit entries so they move together).
  3. The indicators never block work (proposal; only the hard limit blocks, per DBS-006).
  4. Size estimation counts rows, property data and file references' metadata, not file bytes (proposal; file storage is the media lane's accounting).
  5. The counts localize numerals and units (proposal; Arabic MB rendering fixture).
- **Data:** cached counts (derived, not authoritative).
- **API and events:** `db.stats` (proposal).
- **UI:** menu section, banner.
- **Repo placement:** core computation (new), web display (new), tests (new).
- **Dependencies:** DBS-001, DBS-006.
- **Acceptance:**
  - [ ] Threshold boundary tests.
  - [ ] Cache behavior test.
  - [ ] Non-blocking posture test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] `queryDatabase` returns `total` for the filtered set (`packages/core/src/databases/query.ts`), so a row count is available; a size indicator is not.
- **Arabic and RTL:** rule 5 fixture.

### DBS-392 Empty database states

- **Parent / sub-features:** DBS-001. Children: DBS-206 rule 3 (chart empties cousin).
- **What it does:** what a brand-new or emptied database shows.
- **Rules and edge cases:**
  1. States: fresh (just created, one empty row offered), emptied (had rows, all deleted or filtered out), archived-empty (proposal; three distinct presentations, consistent with DBS-206 rule 3's philosophy).
  2. Fresh state offers the three fastest starts: add a row, pick a template (DBS-077), import (DBS-170) (proposal; pinned trio).
  3. Emptied-by-filter shows the active filter chips with a clear-all action (DBS-223 family pattern, pinned).
  4. Empty states never show fake demo data (proposal; samples belong to templates, not to the user's database).
  5. Illustrations follow the design tokens and mirror in RTL (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the three states.
- **Repo placement:** web (new), visual tests (new).
- **Dependencies:** DBS-001, DBS-077, DBS-170, DBS-206, DBS-223.
- **Acceptance:**
  - [ ] Three-state rendering test.
  - [ ] No-fake-data test.
  - [ ] RTL mirror visual test.
- **Test plan:** visual tests.
- **Sources:** proposal.
- **Baseline:** [~] an empty view renders its headers with no rows (`apps/web/src/components/databases/DatabaseTable.tsx`); a dedicated empty state with guidance was not found.
- **Arabic and RTL:** rule 5 is the RTL test.

### DBS-393 Database onboarding hints

- **Parent / sub-features:** DBS-001. Children: DBS-392.
- **What it does:** lightweight, dismissible teaching moments inside databases.
- **Rules and edge cases:**
  1. Hints trigger on first encounter per user per surface: first database created, first grouped view, first formula error (proposal; a hint shows once, ever, per user).
  2. A hint is one line plus one action (try it or dismiss); no multi-step tours (proposal; the spec-wide posture against modal tours).
  3. Dismissal syncs across the user's devices (proposal; the 13 lane's settings sync owns storage, coordinate).
  4. Hints never cover the content they teach (proposal; anchored to the side with a pointer, mobile uses a bottom nudge).
  5. A "reset hints" control lives in settings (13 lane owns the settings surface, coordinate; this entry owns the hint registry).
- **Data:** per-user dismissed set (synced, 13 lane storage unknown).
- **API and events:** none.
- **UI:** hint bubbles.
- **Repo placement:** web (new), the registry in core (new), tests (new).
- **Dependencies:** DBS-001, DBS-392, 13 lane.
- **Acceptance:**
  - [ ] Once-ever trigger test.
  - [ ] Synced dismissal test.
  - [ ] Non-covering placement test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no onboarding hints: nothing in `apps/web/src/components/databases` shows a first-run hint for a new database.
- **Arabic and RTL:** hint text localizes and mirrors.
