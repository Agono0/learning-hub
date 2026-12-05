# 04.08 Page properties, locks, sidebar, trash and the mobile tree

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Five surfaces of the page lane that the earlier files named but did not specify: the property panel in depth, the lock and permission UI, sidebar customization, what trash does to links and parents, and the page tree on a phone. PGS-010 owns the property panel entry, PGS-009 the lock entry, PGS-002 the tree and sidebar, PGS-004 trash, PGS-086 sidebar sections and PGS-012 accessibility checks. This file adds the rules those entries leave open and never repeats their text.

Research: `../research/obsidian-inventory-06-properties.md` (property types, frontmatter display and invalid values), `../research/obsidian-inventory-12-tags-navigation.md` (sidebar, file tree, drag targets), `../research/obsidian-inventory-17-mobile.md` (mobile navigation and gestures), `../research/notion-inventory-04-sharing.md` (lock and share surfaces). Behavior sources only; no vendor number, price or plan limit is adopted.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `notes` in `packages/db/src/schema.ts` (line 40) carries `title`, `content`, `supertag`, `fields` as a JSON `Record<string, string>`, `status`, `deckId`, `createdAt`, `updatedAt`. There is no property type, no property index and no per-property validation.
- No lock column, no permission column and no read-only flag exists on `notes`. `packages/core/src/permissions/index.ts` holds an OS capability catalog only.
- `packages/core/src/tasks/trash.ts` implements a task trash with `TRASH_TTL_DAYS = 30`, `daysUntilExpiry`, `isExpired`, `purgeExpired` and `restoreFromTrash` over an in-memory entry list. There is no page trash and no persisted trash table.
- `apps/web/src/components/AppShell.tsx` holds the desktop sidebar (`COLLAPSED_STORAGE_KEY = 'lh-sidebar-collapsed-v2'`, synced through the `sidebarCollapsedGroups` settings field) and a tablet icon rail (`RAIL_COLLAPSED_STORAGE_KEY = 'lh-rail-collapsed-v2'`, deliberately local). Navigation comes from `apps/web/src/components/nav.ts` as a fixed list. There is no page tree, no user ordering and no mobile page drawer.
- `apps/native/src-tauri` exists as a Tauri shell. It renders the same web surface; there is no native page tree.

### PGS-140 [ ] Page property types and validation

- **Parent / sub-features:** parent PGS-010. Children PGS-140.1 text and number, PGS-140.2 date, PGS-140.3 select and multi select, PGS-140.4 person, PGS-140.5 relation, PGS-140.6 checkbox and URL.
- **What it does:** A page property has a declared type. The type decides the editor, the comparison, the sort order and what happens when an imported value does not fit. A page created without a declaration stores a text value and shows a type badge offering a one-time conversion.
- **Rules and edge cases:**
  1. A property value that fails its type validation is kept as entered, shown with a warning marker, and excluded from sorting and filtering until it is fixed or the type is relaxed. Silent coercion is forbidden because a date that quietly becomes text breaks every view over it.
  2. Number accepts an optional unit suffix and stores the numeric part plus the unit string separately, so sorting compares numbers and the unit renders after the value.
  3. Date accepts a date alone, a date and time, or a range; a range whose end is before its start is refused at entry with the two values shown.
  4. Select options are per property, ordered by the user, and a value whose option was deleted shows the raw text with a "removed option" badge instead of disappearing.
  5. Relation stores target page ids; a relation pointing at a trashed page shows the target as trashed and offers restore, and a relation pointing at a deleted page shows "missing target" with the last known title.
  6. Person accepts a workspace member or a plain name; a plain name is not a member and never becomes a notification recipient.
  7. Changing a property type asks for a conversion preview with the count of values that will fail, and the change is one undo step.
  8. Two properties with the same name in one page are refused, compared case-insensitively after trimming, because the panel keys values by name today.
- **Data:** `page_properties(id, page_id, name, type, options JSON, position, created_at)`, `page_property_values(page_id, property_id, value JSON, raw_text, invalid_reason)`. `notes.fields` stays as the read path for existing pages. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/properties`, `PATCH /api/pages/[id]/properties/[propertyId]`, `POST /api/pages/[id]/properties/[propertyId]/convert`; emits `page.property.changed`, `page.property.type.converted`.
- **UI:** property panel rows with a type icon, an inline editor per type, a warning badge on invalid values, a conversion preview dialog, and a keyboard path to every row.
- **Repo placement:** `packages/core/src/pages/properties.ts` (new), `packages/db/src/repos/page-properties.ts` (new), handler `apps/web/src/server/handlers/pages/properties/route.ts` (new), panel `apps/web/src/components/pages/PropertyPanel.tsx` (new), tests `packages/core/tests/page-properties.test.ts` (new).
- **Dependencies:** PGS-010, PGS-001, KNW-031.
- **Acceptance:**
  - [ ] An invalid value is kept, marked and excluded from sort until fixed.
  - [ ] A reversed date range is refused with both values visible.
  - [ ] A deleted select option leaves the raw text with a badge.
  - [ ] A type change shows a failure count before it applies and undoes in one step.
- **Test plan:** unit tests per type for valid, invalid and empty values; conversion test with three failing values; UI test for the warning badge and the refusal message.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (property types and invalid frontmatter values, fetched 2026-11-29); our rules for relation and person types.
- **Baseline:** [~] `notes.fields` exists as untyped JSON; no type, no validation, no panel.
- **Arabic and RTL:** Property names and values follow the page direction. Numeric values render Latin digits in both directions, dates follow the page calendar setting, and a property name in Arabic keeps its own direction inside a Latin panel.

### PGS-141 [ ] Property editing states and bulk property edits

- **Parent / sub-features:** parent PGS-010. Children PGS-141.1 save states, PGS-141.2 conflict on concurrent edit, PGS-141.3 bulk edit over a selection.
- **What it does:** Editing a property saves on blur, shows a saving state, and reconciles a value changed elsewhere. A multi-page selection allows setting one property on every selected page, with a preview of the pages that will change.
- **Rules and edge cases:**
  1. Each row has four states: idle, saving, saved and failed. A failed save keeps the typed value in the field with a retry action, and the page does not claim the value is stored.
  2. A save that loses a conflict (the stored value changed since the field loaded) shows both values and asks which to keep; it never overwrites silently.
  3. Offline edits queue and show a pending badge per row, and the row resolves to saved or failed when sync returns, in the order the edits were made.
  4. Bulk edit is limited to 200 selected pages and refuses a larger selection with the count, because the operation runs as one transaction.
  5. Bulk edit preview lists the pages whose current value differs and the pages where the property is absent, as two counts, before it applies.
  6. Bulk clearing is a distinct action from setting an empty string, and both are one undo step that restores every prior value.
  7. A property locked by a template shows read-only in bulk edit with the template name, and the operation skips it and reports the skip count.
- **Data:** no new table; writes go to `page_property_values` plus an edit log row `page_property_edits(id, page_id, property_id, from_value JSON, to_value JSON, actor, at)` for undo. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/properties` for one page, `POST /api/pages/properties/bulk` with `{pageIds, propertyId, value, clear}`; emits `page.property.bulk.applied` with `changed`, `skipped` and `failed` counts.
- **UI:** per-row state indicator, conflict dialog with both values, bulk bar over a selection with preview counts, and a skip report after apply.
- **Repo placement:** `packages/core/src/pages/property-edits.ts` (new), handler `apps/web/src/server/handlers/pages/properties/bulk/route.ts` (new), component `apps/web/src/components/pages/PropertyBulkBar.tsx` (new), tests `apps/web/tests/property-bulk.test.ts` (new).
- **Dependencies:** PGS-140, PGS-031, PGS-033.
- **Acceptance:**
  - [ ] A failed save keeps the typed value and offers retry.
  - [ ] A lost conflict shows both values and never overwrites.
  - [ ] A selection over 200 pages is refused with the count.
  - [ ] Bulk apply reports changed, skipped and failed counts.
- **Test plan:** conflict test with two clients; offline queue test that reconnects; bulk test with 201 pages; undo test restoring all prior values.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (editing surface only); our states and limits.
- **Baseline:** [ ] no property panel exists.
- **Arabic and RTL:** Field direction follows the value's own script. The conflict dialog aligns both values to the interface direction and keeps each value's internal direction, and counts use Arabic-Indic digits when the interface numeral setting says so.

### PGS-142 [ ] Page header property strip and visibility

- **Parent / sub-features:** parent PGS-010. Children PGS-142.1 header strip, PGS-142.2 per-page visibility, PGS-142.3 template-driven visibility.
- **What it does:** A page header shows up to five properties as a strip above the title, each editable in place, with the rest behind a "show all" control. Which properties appear is decided per page and can be set by the template that created the page.
- **Rules and edge cases:**
  1. The strip shows at most five properties and the overflow control reports how many are hidden, so the header height stays stable across pages.
  2. A property hidden from the strip is still searchable and still filters in views; hiding is display only and says so in its tooltip.
  3. Visibility set by a template applies at creation and stops applying when the user edits visibility on that page, and the page records which of the two rules won.
  4. On a narrow viewport the strip collapses to a count control instead of scrolling horizontally, because a horizontal strip inside a vertical page steals touch scrolling.
  5. An invalid value shows in the strip with its warning marker, so a broken property is visible without opening the panel.
  6. A page with no properties shows no strip and no placeholder row.
- **Data:** `page_property_visibility(page_id, property_id, visible, source)` where `source` is `user` or `template`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/properties/visibility`; emits `page.properties.visibility.changed`.
- **UI:** header strip with inline editors, an overflow control with a count, and a collapsed count control under 640 px.
- **Repo placement:** `apps/web/src/components/pages/PagePropertyStrip.tsx` (new), placement inside the page shell `apps/web/app/notes/[id]/page.tsx` (exists), tests `apps/web/tests/page-property-strip.test.ts` (new).
- **Dependencies:** PGS-140, PGS-006, PGS-085.
- **Acceptance:**
  - [ ] The strip never shows more than five properties.
  - [ ] Hiding a property does not remove it from search or filters.
  - [ ] A user visibility change stops the template rule and records the winner.
  - [ ] Under 640 px the strip collapses to a count control.
- **Test plan:** unit test for the five limit; template visibility test; narrow viewport visual check; search test proving a hidden property still matches.
- **Sources:** `../research/notion-inventory-03-templates.md` (template-provided defaults, behavior only); our strip limit.
- **Baseline:** [ ] no page header properties exist.
- **Arabic and RTL:** The strip mirrors its order in RTL so the first property sits at the right edge, property names keep their own direction, and the overflow control sits at the inline end in both directions.

### PGS-143 [ ] Lock scopes: what a lock blocks

- **Parent / sub-features:** parent PGS-009. Children PGS-143.1 lock levels, PGS-143.2 what each level blocks, PGS-143.3 inherited lock from a parent page.
- **What it does:** A page can be locked at one of three levels: content lock (body read only, properties editable), full lock (body and properties read only) and structural lock (the page cannot be moved, renamed, trashed or shared). The lock states exactly which actions it blocks in a list the user can read.
- **Rules and edge cases:**
  1. Every lock level renders the same "what this blocks" list, so a user never has to guess why a control is disabled.
  2. A structural lock blocks move, rename, trash, duplicate to another parent and share link creation, and it does not block reading or copying text out.
  3. A lock on a parent page applies to descendants as an inherited lock, shown with the parent's name, and it does not create a lock record on each child.
  4. An inherited lock can be tightened by a child (a child may add full lock) and cannot be loosened by a child; the child's attempt shows which ancestor holds the stronger lock.
  5. A lock never blocks a background process the user already started, such as an import into that page; instead the import reports the page as locked at write time and stops with a partial result.
  6. Locking a page with unsaved editor changes saves them first and says so, because a lock that discards a draft is a data loss bug.
  7. A page locked by another member shows who locked it and when, and the lock list is visible to anyone who can read the page.
  8. A lock survives export and import as a property in the export metadata, and an import of a locked page asks whether to keep the lock or import it unlocked.
- **Data:** `page_locks(id, page_id, level, locked_by, locked_at, note)`; level is `content`, `full` or `structural`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/lock` with `{level, note}`, `DELETE /api/pages/[id]/lock`; emits `page.locked`, `page.unlocked`.
- **UI:** lock control in the page menu and the header, a blocked-action list in the lock dialog, a lock badge with the locker's name, and disabled controls with a reason tooltip.
- **Repo placement:** `packages/core/src/pages/locks.ts` (new), `packages/db/src/repos/page-locks.ts` (new), handler `apps/web/src/server/handlers/pages/lock/route.ts` (new), tests `packages/core/tests/page-locks.test.ts` (new).
- **Dependencies:** PGS-009, PGS-021, PGS-005.
- **Acceptance:**
  - [ ] Each level lists exactly the actions it blocks.
  - [ ] A structural lock blocks move, rename, trash and share.
  - [ ] A child cannot loosen an inherited lock and sees which ancestor holds it.
  - [ ] Locking a page with unsaved changes saves them first.
- **Test plan:** unit matrix of three levels against seven actions; inheritance test over three depths; import with a locked page; lock during an active import.
- **Sources:** `../research/notion-inventory-04-sharing.md` (page lock surface, behavior only); our three levels.
- **Baseline:** [ ] no lock exists on `notes`; no column and no record.
- **Arabic and RTL:** The blocked-action list follows the interface direction. The lock badge uses a text label as well as an icon, and the locker's name keeps its own direction inside a Latin sentence.

### PGS-144 [ ] Unlock, lock change and denied states

- **Parent / sub-features:** parent PGS-009. Children PGS-144.1 unlock flow, PGS-144.2 denied state, PGS-144.3 lock change notification.
- **What it does:** Unlocking asks for a confirmation that names what will become editable, and a member without unlock rights sees a denied state with the reason instead of a disabled control with no explanation. A lock change notifies the people who had the page open.
- **Rules and edge cases:**
  1. Unlock is one click for the locker and a request for anyone else, and the request carries an optional message that the locker sees in their notification list.
  2. A denied state names the rule that denied it (not a member, lock held by another person, workspace read only) and offers the one action that can change it.
  3. A lock change while a second person is editing pushes a state change to their editor within one second: the editor becomes read only and keeps their draft in a banner with a copy action.
  4. A lock request that is refused notifies the requester once and does not re-ask automatically.
  5. Unlocking a page that has an inherited stronger lock from a parent refuses with the ancestor named.
  6. An unlock of a page that was already unlocked by someone else reports "already unlocked" and refreshes the page state rather than showing an error.
  7. Every lock and unlock writes an entry to the page history with the actor, time and level, and the history entry is visible on the page.
- **Data:** reuse `page_locks`; add `page_lock_requests(id, page_id, requester, message, state, created_at)` with state `pending`, `granted` or `refused`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/lock/requests`, `POST /api/pages/[id]/lock/requests/[requestId]/grant`; emits `page.lock.requested`, `page.lock.granted`, `page.lock.denied`.
- **UI:** unlock confirmation naming the level, request form with a message field, denied panel with the reason and one action, and an in-editor banner when a lock arrives mid-edit.
- **Repo placement:** `packages/core/src/pages/lock-requests.ts` (new), handler `apps/web/src/server/handlers/pages/lock/requests/route.ts` (new), component `apps/web/src/components/pages/LockDenied.tsx` (new), tests `apps/web/tests/page-lock-flow.test.ts` (new).
- **Dependencies:** PGS-143, PGS-021, PGS-033.
- **Acceptance:**
  - [ ] A denied state names the rule and offers one action.
  - [ ] A lock arriving mid-edit makes the editor read only and keeps the draft.
  - [ ] A refused request notifies once and is not re-asked.
  - [ ] Every lock change appears in page history with actor and level.
- **Test plan:** two-client lock race test; request and grant test; denied state test for each of three rules; history assertion.
- **Sources:** `../research/notion-inventory-04-sharing.md` (lock and request surfaces, behavior only); our state names.
- **Baseline:** [ ] no lock exists.
- **Arabic and RTL:** Denied reasons follow the interface language. The mid-edit banner keeps the draft text in its own direction, and the copy action copies the draft without direction marks added.

### PGS-145 [ ] Sidebar customization: order and section visibility

- **Parent / sub-features:** parent PGS-086. Children PGS-145.1 section order, PGS-145.2 hide and show sections, PGS-145.3 reset to default.
- **What it does:** The sidebar's sections can be reordered by dragging and hidden individually, and the choice syncs across devices. Hidden sections stay reachable through the command palette and through a "hidden sections" list, so nothing becomes unreachable.
- **Rules and edge cases:**
  1. Order is a list of section keys; an unknown key in a stored order is ignored and kept in storage, so a section added by a later release appears at its default position instead of disappearing.
  2. Hiding a section that contains the current page keeps the page open and shows a one-time notice that the section is hidden, with an undo action.
  3. The settings section cannot be hidden and shows no hide control, because it is the only route back to the setting.
  4. A drag that ends outside the sidebar cancels and restores the previous order, with no partial reorder left behind.
  5. Keyboard reorder is available on the focused section handle with the arrow keys, and each move is announced.
  6. Reset restores the default order and visibility and is one undo step, and it never touches collapsed state.
  7. Order and visibility sync through the settings store, and a device that is offline applies its local change and reconciles last-write-wins per key with the server value shown in the settings row after sync.
- **Data:** add `sidebarOrder: string[]` and `sidebarHidden: string[]` to the settings store shape; no new table if the store stays JSON, otherwise `ui_preferences(user_id, device_id, key, value JSON, updated_at)`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/settings` with the two keys; emits `ui.sidebar.changed`.
- **UI:** drag handles per section, a hide control in each section header, a "hidden sections" list in settings, a reset action, and keyboard reorder with announcements.
- **Repo placement:** `apps/web/src/components/AppShell.tsx` (exists, sidebar at line 126), `apps/web/src/components/nav.ts` (exists, the section list), settings row in `apps/web/app/settings/page.tsx` (exists), tests `apps/web/tests/sidebar-customization.test.ts` (new).
- **Dependencies:** PGS-086, PGS-034, PGS-087.
- **Acceptance:**
  - [ ] An unknown stored section key does not break the sidebar.
  - [ ] Hiding the section of the current page keeps the page open and offers undo.
  - [ ] The settings section cannot be hidden.
  - [ ] Reset restores order and visibility and leaves collapsed state alone.
- **Test plan:** storage test with an unknown key; drag cancel test; keyboard reorder test with announcements; offline change and reconcile test.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (sidebar and navigation surfaces, behavior only); our rules for unknown keys and reset.
- **Baseline:** [~] `AppShell.tsx` renders a fixed `NAV` list with collapsible groups; no order, no hide and no reset.
- **Arabic and RTL:** The sidebar sits at the inline start, so it is on the right in RTL. Drag direction and the reorder arrows invert with it, and section labels keep their own direction.

### PGS-146 [ ] Sidebar width, density and per-device layout

- **Parent / sub-features:** parent PGS-086. Children PGS-146.1 width presets, PGS-146.2 density, PGS-146.3 per-device layout memory.
- **What it does:** The sidebar offers three widths (compact, standard, wide) and two densities (comfortable, compact), and each device keeps its own layout. The desktop sidebar, the tablet rail and the phone drawer each remember their own state and never overwrite each other.
- **Rules and edge cases:**
  1. Width is stored per device, not synced, because a laptop and a wide monitor want different widths and syncing them fights the user.
  2. A width change reflows the main content without a page reload and without losing editor scroll position.
  3. The tablet rail and the desktop sidebar keep separate collapse keys, which is the existing behavior in `AppShell.tsx` and is kept, and a test asserts the two keys never write to each other.
  4. Compact density reduces row height and hides row descriptions, and it never hides a section label, because an unlabeled icon row is not readable.
  5. A window narrower than the standard width plus a 640 px content column forces compact width and says so in the width control, rather than squeezing the content column.
  6. A width set while the window is narrow applies when the window widens again, and the control shows the stored value with a note that the current window overrides it.
  7. Resetting layout resets width and density for the current device only, with the device named in the confirmation.
- **Data:** device-local storage keys `lh-sidebar-width-v1` and `lh-sidebar-density-v1`; no table.
- **API and events:** none; layout stays on the device.
- **UI:** a width control with three options, a density toggle, a forced-compact note under 960 px, and a per-device reset.
- **Repo placement:** `apps/web/src/components/AppShell.tsx` (exists), `apps/web/src/lib/layout-prefs.ts` (new), tests `apps/web/tests/sidebar-layout.test.ts` (new).
- **Dependencies:** PGS-086, PGS-145.
- **Acceptance:**
  - [ ] Width is per device and is never synced.
  - [ ] The sidebar and rail collapse keys never write to each other.
  - [ ] Compact density keeps every section label.
  - [ ] Under 960 px the width is forced compact and the control says so.
- **Test plan:** two-device storage test; key isolation test; reflow test asserting scroll position survives; narrow window visual check.
- **Sources:** our design; `apps/web/src/components/AppShell.tsx` for the existing two-key pattern.
- **Baseline:** [~] two collapse keys exist; there is no width or density control.
- **Arabic and RTL:** Width grows from the inline start, so the content edge moves on the left in RTL. Density row padding mirrors with direction, and the forced-compact note follows the interface language.

### PGS-147 [ ] Trash interplay with links, parents and views

- **Parent / sub-features:** parent PGS-004. Children PGS-147.1 incoming links after trash, PGS-147.2 restore into a missing parent, PGS-147.3 trashed pages in views and search.
- **What it does:** Trashing a page keeps its links resolvable as "trashed" rather than broken, restores it to a valid place when its parent is also gone, and removes it from views and search by default.
- **Rules and edge cases:**
  1. A link to a trashed page shows the page title with a trashed marker and opens a preview with a restore action, instead of rendering as an unresolved link, because a trashed page is recoverable and an unresolved link implies it never existed.
  2. Trashing a parent does not trash its children; the children move to the nearest live ancestor and the trash entry records the original parent id, and the confirmation states how many children will be re-parented.
  3. Restoring a page whose recorded parent is still trashed restores it at the workspace root with a notice naming the trashed parent, and offers to restore the parent too.
  4. Restoring a page whose parent was deleted offers the root placement and never recreates the deleted parent.
  5. A trashed page is excluded from search, from the page tree, from view results and from graph and backlink counts by default, and a trash filter shows it on request.
  6. A trashed page keeps its backlinks in the database, and the backlink panel of a live page lists a trashed source as trashed with a restore action.
  7. Trashing a page that is a template source keeps the template working from its last saved definition and marks the template as needing a new source.
  8. A page that is trashed twice is one trash entry with a bumped timestamp, not two entries.
- **Data:** `page_trash(id, page_id, trashed_by, trashed_at, original_parent_id, expires_at, reason)`; `expires_at` is `trashed_at` plus the retention period. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/trash`, `POST /api/pages/[id]/restore`; emits `page.trashed`, `page.restored` with `placement` set to `original` or `root`.
- **UI:** trashed link preview with restore, trash confirmation with the child count, restore placement notice, and a trash filter in search and views.
- **Repo placement:** `packages/core/src/pages/trash.ts` (new, modeled on `packages/core/src/tasks/trash.ts` which exists), `packages/db/src/repos/page-trash.ts` (new), handler `apps/web/src/server/handlers/pages/trash/route.ts` (new), tests `packages/core/tests/page-trash.test.ts` (new).
- **Dependencies:** PGS-004, PGS-001, KNW-002, PGS-040.
- **Acceptance:**
  - [ ] A link to a trashed page resolves with a trashed marker and a restore action.
  - [ ] Trashing a parent re-parents children to the nearest live ancestor.
  - [ ] Restoring under a trashed parent places at root with a notice.
  - [ ] A trashed page is excluded from search, views, graph and backlink counts by default.
- **Test plan:** unit tests for each of the eight rules; three-level parent trash test; search exclusion test; double trash test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` and `../research/logseq-inventory-03-journals-graph-search.md` (search exclusion behavior only); our trash and restore rules.
- **Baseline:** [~] `packages/core/src/tasks/trash.ts` provides TTL and restore helpers for tasks; no page trash, no persistence and no link handling.
- **Arabic and RTL:** Trashed and restore markers use words as well as icons. The restore notice keeps the page title in its own direction, and the trash filter label follows the interface language.

### PGS-148 [ ] Trash retention, purge and empty states

- **Parent / sub-features:** parent PGS-004. Children PGS-148.1 retention window, PGS-148.2 purge, PGS-148.3 empty and error states.
- **What it does:** Trashed pages stay for a fixed retention window, then purge. The trash page shows what is expiring soon, allows restoring or purging one page or all of them, and explains exactly what a purge removes.
- **Rules and edge cases:**
  1. The retention window is 30 days, the same number the task trash already uses (`TRASH_TTL_DAYS = 30`), and the trash page states the number and the exact expiry date per row.
  2. The expiry date is computed and shown per row; a row in its last 3 days carries an "expiring soon" marker and sorts first in that group.
  3. Purge one page asks for confirmation naming the page and its attachment count, because assets go with it.
  4. Empty trash asks for typed confirmation of the count and reports how many pages and assets were removed.
  5. A purge in progress shows progress and blocks a second submission.
  6. A purge of a page that was already purged by another device reports "already gone" and refreshes the list instead of failing.
  7. An expired page is purged by a background job, and a page whose purge failed stays in the trash with an error marker and a retry, never silently dropped from the list.
  8. An empty trash shows a plain empty state with the retention rule, not a blank panel.
  9. A page purged while a member has it open in a read-only view shows a "no longer exists" state with no restore action, because the restore is impossible.
- **Data:** reuse `page_trash` with `expires_at`; add `page_purge_log(id, page_id, purged_at, assets_removed, outcome)` where outcome is `purged` or `failed`. New migration, number assigned at implementation.
- **API and events:** `POST /api/trash/purge` with `{pageIds}` or `{all: true}`, `GET /api/trash?filter=expiring`; emits `page.purged`, `page.purge.failed`.
- **UI:** trash page with expiry dates, expiring-soon group, per-row restore and purge, typed confirmation for empty trash, progress state and failure rows with retry.
- **Repo placement:** `apps/web/app/trash/page.tsx` (new), handler `apps/web/src/server/handlers/trash/purge/route.ts` (new), `packages/core/src/pages/trash.ts` (new), tests `apps/web/tests/trash-purge.test.ts` (new).
- **Dependencies:** PGS-147, PGS-032, PGS-130.
- **Acceptance:**
  - [ ] Each trash row shows its expiry date and the retention window is stated once.
  - [ ] A row within 3 days is marked and sorted first in its group.
  - [ ] Empty trash requires typed confirmation and reports page and asset counts.
  - [ ] A failed purge stays listed with an error marker and a retry.
- **Test plan:** clock-driven expiry test; purge failure test with a stubbed asset delete; double purge from two devices; empty state visual check.
- **Sources:** our design; `packages/core/src/tasks/trash.ts` for the existing 30 day constant.
- **Baseline:** [~] the task trash has TTL and purge helpers in memory; no page trash page and no persistence.
- **Arabic and RTL:** Dates follow the page calendar setting and the interface numerals. The typed confirmation compares the exact characters the user typed, and the purge summary uses the interface plural rules.

### PGS-149 [ ] Mobile page tree drawer and gestures

- **Parent / sub-features:** parent PGS-002. Children PGS-149.1 drawer open and close, PGS-149.2 tree navigation by tap, PGS-149.3 swipe actions.
- **What it does:** On a phone the page tree lives in a drawer opened from the header or by an edge swipe, closes on selection, and supports expand, collapse and one-level-at-a-time drilling without losing the reading position.
- **Rules and edge cases:**
  1. The drawer opens from the inline start edge only and a right-edge swipe in RTL, and the gesture needs at least 24 px of horizontal travel before it takes over from scrolling.
  2. Selecting a page closes the drawer and keeps the scroll position of the page that opens, and the back action returns to the tree with the same expanded nodes.
  3. The tree remembers expansion per device, and a page opened from a deep link expands its ancestors before the drawer is first shown, so the current page is never hidden inside a collapsed branch.
  4. A tap on a row with children expands it; a tap on the label opens the page; the two targets are separated by a hit area of at least 44 by 44 px and are announced separately to assistive technology.
  5. Swipe left on a row in LTR reveals three actions (pin, move, trash); the same swipe direction in RTL is a right swipe, and the action order mirrors with the direction.
  6. A swipe that passes 50 percent of the row width performs the first action without a second confirmation only for pin, and never for trash.
  7. The drawer traps focus while open, closes on Escape, and returns focus to the control that opened it.
  8. With the drawer open a horizontal drag on a row scrolls the action tray and does not change pages, and an accidental vertical drag closes the tray.
- **Data:** device-local tree expansion key `lh-tree-expanded-v1`; no table.
- **API and events:** none; the tree reads the existing page list route.
- **UI:** drawer with a scrim, tree rows with separate expand and open targets, swipe action tray, focus trap, and a 44 px minimum hit area.
- **Repo placement:** `apps/web/src/components/pages/MobilePageTree.tsx` (new), gesture helper `apps/web/src/lib/swipe.ts` (new), tests `apps/web/tests/mobile-page-tree.test.ts` (new). The Tauri shell in `apps/native/src-tauri` renders the same surface.
- **Dependencies:** PGS-002, PGS-085, PGS-093.
- **Acceptance:**
  - [ ] The drawer opens from the inline start edge and needs 24 px of travel.
  - [ ] Deep links expand their ancestors before the first drawer open.
  - [ ] Expand and open are separate targets of at least 44 by 44 px.
  - [ ] Trash is never performed by a single swipe.
- **Test plan:** gesture unit tests for both directions; drawer focus trap test; deep link expansion test; touch target visual check at 375 px width.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (mobile navigation surfaces, behavior only); our gesture thresholds.
- **Baseline:** [ ] `AppShell.tsx` has a desktop sidebar and a tablet rail only; no phone drawer and no page tree.
- **Arabic and RTL:** The drawer and the swipe actions mirror with direction, the expand control sits at the inline end, and row labels keep their own direction. Numerals in row counts follow the interface numeral setting.

### PGS-150 [ ] Mobile page actions, long press and reorder

- **Parent / sub-features:** parent PGS-002. Children PGS-150.1 long press menu, PGS-150.2 reorder by drag, PGS-150.3 create from the tree.
- **What it does:** A long press on a tree row opens the page menu, a press and hold then drag reorders siblings, and a create action adds a child or a sibling in place without leaving the drawer.
- **Rules and edge cases:**
  1. A long press is 500 ms with no movement beyond 8 px; moving earlier starts a scroll and cancels the press, and the menu opens at the touch point without covering the row's label.
  2. The menu offers open, rename, move, duplicate, pin, share, lock and trash, each with the same disabled reasons as the desktop menu.
  3. Reorder is limited to siblings; dragging a row over a different parent shows a "no drop" state and does not silently re-parent.
  4. A reorder that ends outside the drawer cancels and restores the order.
  5. Creating a child opens the new page with the title field focused, and a created page that fails to save keeps the draft in the drawer with a retry.
  6. Reorder and rename respect the page lock: a structurally locked page shows the action disabled with the lock reason.
  7. Haptics fire once on long press and once on a successful drop, and are absent when the device reports no haptics support.
  8. A long press on a page with unsaved changes in the editor asks before navigating away.
- **Data:** `pages.parent_id` and `pages.position` (or the existing tree order field once pages exist); no new table.
- **API and events:** `PATCH /api/pages/[id]` for rename, `POST /api/pages/[id]/move` with `{parentId, position}`; emits `page.moved`, `page.renamed`.
- **UI:** long press menu as a bottom sheet, drag handle state, no-drop indicator, inline create with a focused title, and disabled rows with reasons.
- **Repo placement:** `apps/web/src/components/pages/MobilePageMenu.tsx` (new), `apps/web/src/components/pages/MobilePageTree.tsx` (new), tests `apps/web/tests/mobile-page-actions.test.ts` (new).
- **Dependencies:** PGS-149, PGS-005, PGS-143.
- **Acceptance:**
  - [ ] A press with more than 8 px of movement scrolls and does not open the menu.
  - [ ] Dragging across parents shows a no-drop state and does not re-parent.
  - [ ] A locked page shows the action disabled with the lock reason.
  - [ ] A long press with unsaved editor changes asks before navigating.
- **Test plan:** timing test for the 500 ms threshold; drag across parents; create failure and retry; locked page action test.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (mobile actions, behavior only); our thresholds.
- **Baseline:** [ ] no mobile page tree or menu exists.
- **Arabic and RTL:** The bottom sheet follows the interface direction, drag handles sit at the inline end, and the menu label order mirrors while keeping destructive actions last in both directions.

### PGS-151 [ ] Accessibility and RTL for properties, locks, sidebar and mobile tree

- **Parent / sub-features:** parent PGS-012. Children PGS-151.1 property panel, PGS-151.2 lock states, PGS-151.3 sidebar and tree, PGS-151.4 mobile gestures.
- **What it does:** The five surfaces in this file get one accessibility and direction contract: roles, names, focus order, announcements, hit areas, mirroring and numeral rules, with the failures that must be caught in review.
- **Rules and edge cases:**
  1. Every property row exposes its name, type, value and validity state through one accessible name, and an invalid value is announced as invalid rather than only colored.
  2. The property panel is a labelled group with a roving tabindex over rows, and Escape leaves the panel without discarding an unsaved row.
  3. A lock state is conveyed by text in the accessible name of every disabled control, not only by a tooltip, because a tooltip is not reachable by keyboard.
  4. A lock change arriving mid-edit is announced through a live region once, and the banner is focusable.
  5. Sidebar reorder announces the new position and the total count on each move, and the drawer traps focus and restores it.
  6. Every interactive target in the mobile tree is at least 44 by 44 px, and the expand and open targets are separate elements with separate names.
  7. Swipe-only actions always have a keyboard and menu equivalent, because a swipe is unavailable to a switch user and to a screen reader user in touch exploration.
  8. Icons that carry meaning mirror in RTL (chevrons, send, back) and icons that do not (clock, trash, lock) do not mirror, and the rule is a list in the component, not a judgement per screen.
  9. Numbers, dates and percentages in these surfaces follow the interface numeral and calendar settings, and a value in a Latin script keeps Latin digits.
  10. Focus never moves to a control that a lock or a permission just disabled; it moves to the nearest enabled ancestor with an announcement.
  11. At 200 percent text zoom the property panel, lock dialog and drawer stay usable without horizontal scrolling, and rows wrap rather than clip.
  12. A screen reader user can complete these tasks with the keyboard only: set a property, lock and unlock a page, reorder a sidebar section, restore a page from trash, open a page from the mobile tree.
- **Data:** none.
- **API and events:** none.
- **UI:** accessible names and roles for each surface, a mirrored icon list, a live region for lock changes, and a zoom-safe layout.
- **Repo placement:** `apps/web/src/components/pages/` (new components above), `packages/core/src/a11y/wcag.ts` (exists, checklist reference), tests `apps/web/tests/pages-a11y.test.ts` (new).
- **Dependencies:** PGS-140 to PGS-150, PGS-012, PGS-093.
- **Acceptance:**
  - [ ] An invalid property is announced as invalid, not only colored.
  - [ ] Every disabled control names its lock reason in its accessible name.
  - [ ] Every swipe action has a menu or keyboard equivalent.
  - [ ] The five listed tasks pass with the keyboard alone.
- **Test plan:** keyboard-only script for the five tasks; axe run on each surface; RTL visual check with mirrored and non-mirrored icons; 200 percent zoom check.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` and `../research/obsidian-inventory-06-properties.md` (surfaces only); our rules.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; none of these surfaces exist.
- **Arabic and RTL:** This entry is the direction contract for the file: mirroring list, numeral and calendar rules, and the requirement that Arabic labels keep their own direction inside Latin panels.
