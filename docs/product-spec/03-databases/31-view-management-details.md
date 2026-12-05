# 03.31 View management details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (view concepts, ideas), `../research/airtable-inventory-01-views-automations-interfaces.md` (view management concepts, ideas).

These entries expand DBS-002.2 (view tabs, short) into the full view-management layer: tabs, creation, duplication, ordering, deletion, the modified state, defaults and deep links. Layout internals per type live in DBS-200 to DBS-210 (pinned); collaboration roles per view in DBS-253 (pinned).

### DBS-394 The view tab bar

- **Parent / sub-features:** DBS-002, DBS-002.2. Children: DBS-395 to DBS-403.
- **What it does:** the tab strip above a database listing its views.
- **Rules and edge cases:**
  1. Tabs show view icon and name; the active tab underlines (proposal; active state is also in the URL, DBS-403).
  2. Overflow: tabs scroll horizontally at roughly 6 visible tabs; the active tab scrolls into view on load; a dropdown lists all views when overflowing (proposal; pinned affordance trio).
  3. Tab order is per database, shared (proposal; not per user; DBS-398 owns reordering).
  4. The + button sits after the last tab and opens DBS-395 (pinned from DBS-002.2).
  5. On phone the tab bar becomes a dropdown naming the current view with a count ("Table, 1 of 5", proposal; BLK-347's responsive family).
- **Data:** tab order on the database record (view config per DBS-003).
- **API and events:** standard change events.
- **UI:** the tab bar and dropdown.
- **Repo placement:** web `apps/web/src/components/database/ViewTabs.tsx` (new), tests (new).
- **Dependencies:** BLK-347, DBS-002, DBS-003, DBS-395, DBS-398, DBS-403.
- **Acceptance:**
  - [ ] Overflow trio test.
  - [ ] Mobile dropdown test.
  - [ ] Shared order sync test.
- **Test plan:** UI tests.
- **Sources:** tab bar per `notion-inventory-01-databases.md` (verified as concept); rules proposal.
- **Baseline:** [x] the tab bar is `apps/web/src/components/databases/DatabaseWorkspace.tsx`, which lists the database's views and switches between them.
- **Arabic and RTL:** the bar mirrors; overflow scroll direction mirrors.

### DBS-395 Creating views

- **Parent / sub-features:** DBS-394. Children: DBS-209 (layout conversion cousin).
- **What it does:** adding a view to a database.
- **Rules and edge cases:**
  1. The + menu lists every layout type (DBS-200 to DBS-208's set) with a one-line description each (proposal).
  2. A new view starts empty of configuration: no filters, no sorts, default layout options per DBS-210 (proposal; a fresh view is not a copy of the current one; duplication is DBS-397).
  3. The default name is the layout's localized name plus a number on collision ("Table 2") (proposal).
  4. Creation requires view-edit permission per DBS-253 (pinned); read-only users see no +.
  5. The new view activates immediately and announces per BLK-358's catalog (proposal).
- **Data:** the view record.
- **API and events:** `view.create` (proposal, consistent with DBS-001 family routes).
- **UI:** the + menu.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** BLK-358, DBS-002, DBS-200 to DBS-210, DBS-253, DBS-394.
- **Acceptance:**
  - [ ] Empty-configuration test.
  - [ ] Name collision numbering test.
  - [ ] Permission gate test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] `putView` in `packages/core/src/databases/views.ts:216` with route `[id]/views`; covered by `packages/core/tests/database-views.test.ts`.
- **Arabic and RTL:** default names localize.

### DBS-396 Renaming views and view icons

- **Parent / sub-features:** DBS-394. Children: DBS-385 (database appearance cousin).
- **What it does:** a view's name and icon.
- **Rules and edge cases:**
  1. Rename via double-click on the tab, the tab menu, or the view settings panel (proposal; all one field).
  2. Names are plain text, 100 characters max, unique per database with the collision numbering rule on duplicates (proposal; DBS-395 rule 3's rule applied to renames).
  3. Icons: the shared emoji picker (BLK-028 family) or none; layout-type icons are the default when none is chosen (proposal; a calendar view without a custom icon shows the calendar glyph).
  4. Renaming propagates to tabs, dropdowns, deep links (the slug is id-based, DBS-403) and linked view headers (DBS-335 family) (proposal; live, no reload).
  5. Empty names reject with an inline hint (proposal; unlike databases, views need names because tabs need labels).
- **Data:** name and icon on the view record.
- **API and events:** standard change events.
- **UI:** inline tab editing, the icon picker.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-028, DBS-002, DBS-335, DBS-385, DBS-394, DBS-403.
- **Acceptance:**
  - [ ] Collision numbering on rename test.
  - [ ] Live propagation test.
  - [ ] Empty-name rejection test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] a view carries `name` and `icon` (`db_views` in `047-databases.ts`) and `putView` writes both; covered by `packages/core/tests/database-views.test.ts`.
- **Arabic and RTL:** Arabic view names are a fixture; inline editing handles bidi per BLK-117.

### DBS-397 Duplicating views

- **Parent / sub-features:** DBS-394. Children: DBS-080 (database duplication cousin).
- **What it does:** a view copies with its full configuration.
- **Rules and edge cases:**
  1. Duplicate copies: layout, filters, sorts, grouping, property visibility and widths (DBS-293), layout options (DBS-210), chart settings (DBS-206 family) (proposal; everything in the view config, nothing outside it).
  2. The copy gets the collision-numbered name ("Table 2") and inserts after the source tab (proposal).
  3. Duplication never copies data or rows (proposal; views are configuration, DBS-002 pinned).
  4. Personal drafts (the DBS-400 modified state) duplicate the SAVED configuration, not the draft (proposal; pinned, the draft stays with the source tab until saved).
  5. Duplication needs the same permission as creation (DBS-395 rule 4, pinned).
- **Data:** none beyond the new view record.
- **API and events:** `view.duplicate` (proposal).
- **UI:** tab menu item.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-002, DBS-080, DBS-206, DBS-210, DBS-293, DBS-394, DBS-395, DBS-400.
- **Acceptance:**
  - [ ] Full-config copy fixture.
  - [ ] Saved-not-draft rule test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] `duplicateView` in `packages/core/src/databases/views.ts:231` copies config, not rows; covered by `packages/core/tests/database-views.test.ts`.
- **Arabic and RTL:** none beyond standard localization.

### DBS-398 Reordering views

- **Parent / sub-features:** DBS-394. Children: none.
- **What it does:** dragging tabs into a new order.
- **Rules and edge cases:**
  1. Drag reorders with an insertion indicator (proposal; DBS-002.2's drag rule operationalized); keyboard alternative: the tab menu's move-left and move-right actions (BLK-107 rule 6's posture).
  2. Order persists on the database and syncs to all viewers live (DBS-394 rule 3, pinned).
  3. Reordering never changes view configs or the active view (proposal; pure ordering).
  4. Concurrent reorders merge by last-writer order vector (proposal; ordering conflicts are harmless and rare).
  5. On phone, reordering lives in the dropdown's edit mode (proposal; no tab dragging on touch).
- **Data:** the order vector.
- **API and events:** standard change events.
- **UI:** drag indicator, menu actions, mobile edit mode.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, DBS-002, DBS-003, DBS-394.
- **Acceptance:**
  - [ ] Keyboard alternative test.
  - [ ] Live sync test.
  - [ ] Active-view stability test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] views carry `position` (`047-databases.ts`) and reordering writes it; covered by `packages/core/tests/database-views.test.ts`.
- **Arabic and RTL:** move-left and move-right mirror to the reading direction.

### DBS-399 Deleting views

- **Parent / sub-features:** DBS-394. Children: DBS-226 (trash cousin).
- **What it does:** removing a view.
- **Rules and edge cases:**
  1. Deleting confirms when the view has any configuration (filters, sorts, custom options); a pristine default view deletes without confirm (proposal; friction matches loss).
  2. The last remaining view cannot delete: a database always has at least one view (proposal; the delete action disables with a hint).
  3. Deleted views recover for 30 days from the database's trash section (DBS-226 family, proposal; config restored exactly).
  4. Deleting the active view activates the nearest remaining tab (proposal; the DBS-361 family survivor rule).
  5. Linked views pointing at the deleted view fall back to the source database's default view with a notice (DBS-336's banner family, proposal).
- **Data:** trash record.
- **API and events:** `view.delete`, restore (proposal).
- **UI:** confirm variants, fallback notice.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-002, DBS-226, DBS-335, DBS-336, DBS-394, DBS-401.
- **Acceptance:**
  - [ ] Confirm-versus-pristine test.
  - [ ] Last-view refusal test.
  - [ ] Linked-view fallback test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] `deleteView` in `packages/core/src/databases/views.ts:249` refuses the last view; covered by `packages/core/tests/database-views.test.ts`.
- **Arabic and RTL:** dialogs localize and mirror.

### DBS-400 The temporary modified state

- **Parent / sub-features:** DBS-394. Children: DBS-253 (who may save).
- **What it does:** tweaking filters or sorts in a shared database does not edit it for everyone until saved.
- **Rules and edge cases:**
  1. Any config change in a shared database opens a per-tab draft: the tab shows a dot, a banner offers Save and Reset (proposal; DBS-002's short-entry rule, pinned and operationalized).
  2. The draft is per user per view, survives reload (local persistence), and never syncs (proposal; viewing is not editing).
  3. Save writes the draft as the view config (permission-gated per DBS-253); Reset discards it (proposal; both announce per BLK-358).
  4. A saved-by-someone-else update while you hold a draft keeps your draft and offers a "view updated" compare affordance (proposal; no silent overwrite either way).
  5. Diffs summarize in words ("2 filters added, 1 sort changed") in the banner on hover or focus (proposal).
- **Data:** the local draft (device-local, per user).
- **API and events:** save and reset endpoints (proposal).
- **UI:** the dot, banner, compare affordance.
- **Repo placement:** web (new), core save path (new), tests (new).
- **Dependencies:** BLK-358, DBS-002, DBS-003, DBS-253, DBS-394.
- **Acceptance:**
  - [ ] Draft persistence across reload test.
  - [ ] Concurrent save compare test.
  - [ ] Permission gate on Save test.
- **Test plan:** unit; UI.
- **Sources:** the modified-state concept per `notion-inventory-01-databases.md` (verified as concept); rules proposal.
- **Baseline:** [x] the modified-view draft lifecycle is `apps/web/tests/database-view-drafts.test.ts` over the view config draft path in `packages/core/src/databases/view-config.ts`.
- **Arabic and RTL:** banner text localizes with plural rules.

### DBS-401 The default view

- **Parent / sub-features:** DBS-394. Children: DBS-399 rule 2.
- **What it does:** which view a database opens on.
- **Rules and edge cases:**
  1. The default view is the first tab unless a view is explicitly marked as default (proposal; the marker lives in the tab menu).
  2. Marking a new default unmarks the old (exactly one default, proposal).
  3. Deep links without a view id open the default (DBS-403, pinned); links with a view id open that view regardless (proposal).
  4. The default marker requires view-edit permission (DBS-253, pinned).
  5. Deleting the default view moves the marker to the new first tab (proposal; DBS-399 rule 2 keeps a database never viewless).
- **Data:** the default flag.
- **API and events:** standard change events.
- **UI:** the menu marker.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-002, DBS-253, DBS-394, DBS-399, DBS-403.
- **Acceptance:**
  - [ ] Single-default invariant test.
  - [ ] Marker migration on delete test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [x] `databases.default_view_id` (`047-databases.ts`) with `defaultViewConfig` in `packages/core/src/databases/views.ts:31`; covered by `packages/core/tests/database-views.test.ts`.
- **Arabic and RTL:** none.

### DBS-402 View count limits and tab performance

- **Parent / sub-features:** DBS-006. Children: DBS-394.
- **What it does:** many views on one database stay manageable.
- **Rules and edge cases:**
  1. Soft limit: 50 views per database; beyond it the + menu shows a management hint, creation still works to 100 hard cap (proposal; pinned numbers, tied to DBS-006's limit family).
  2. Tab bar rendering virtualizes beyond 20 tabs (proposal; the dropdown lists all regardless).
  3. Loading a database loads the active view's config eagerly and others lazily (proposal; 50 views never mean 50 queries).
  4. The activity log (DBS-259) records view create, delete and default changes (proposal; DBS-259 rule 1's set).
  5. View count shows in the database menu's stats section (DBS-391, pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** the hint, virtualization.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-006, DBS-259, DBS-391, DBS-394.
- **Acceptance:**
  - [ ] Soft and hard cap tests.
  - [ ] Lazy-loading test (one query on open).
- **Test plan:** unit; performance test.
- **Sources:** proposal.
- **Baseline:** [x] the 50-view cap is `DATABASE_LIMITS.views` (`packages/core/src/databases/types.ts:7`), enforced in `packages/core/src/databases/views.ts`; covered by `packages/core/tests/database-view-config.test.ts`.
- **Arabic and RTL:** none.

### DBS-403 View deep links

- **Parent / sub-features:** DBS-394. Children: BLK-316 (block link cousin), DBS-344 (row deep links cousin).
- **What it does:** a URL that opens a database on a specific view, optionally with a specific filter state.
- **Rules and edge cases:**
  1. The URL carries the view id (proposal; ids, not names, so renames never break links, DBS-388's rule family).
  2. A copied link captures the SAVED view config, not the current user's draft (DBS-400 rule 4's posture, pinned).
  3. An optional row anchor opens the view scrolled to that row (DBS-344's family, proposal).
  4. Opening a link to a deleted view falls back per DBS-399 rule 5 (pinned).
  5. Copy-link actions live in the tab menu and the view settings panel (proposal; no auto-URL-munging on navigation).
- **Data:** none.
- **API and events:** none.
- **UI:** copy-link actions.
- **Repo placement:** web routing (new), tests (new).
- **Dependencies:** BLK-316, DBS-344, DBS-388, DBS-394, DBS-399, DBS-400, DBS-401.
- **Acceptance:**
  - [ ] Rename-stability test.
  - [ ] Saved-not-draft capture test.
  - [ ] Row anchor scroll test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] a view is addressable by its database and view id in the route `[id]/views`; a shareable deep link that selects one view was not found.
- **Arabic and RTL:** none.
