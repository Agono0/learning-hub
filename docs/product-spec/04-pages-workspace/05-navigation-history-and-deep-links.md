# 04.05 Navigation, breadcrumbs, history and deep links

**Status:** reachable - `apps/web/app/not-found.tsx` exists and the import graph reaches it; `apps/web/tests/branched-nav.test.ts` imports it; not driven in a browser.

How a person moves around the workspace: the sidebar and its responsive shells, the breadcrumb path, back and forward, session restore, and links that open a specific page from outside the app. The page tree itself is PGS-002; this file specifies the navigation around it.

Research: `../research/obsidian-inventory-12-tags-navigation.md` (folders, bookmarks and outline navigation, fetched 2026-11-29), `../research/obsidian-inventory-18-uri-cli.md` (external addressing) and `../research/obsidian-inventory-17-mobile.md` (mobile navigation). Behavior sources only, no code copied.

## What exists

- `apps/web/src/components/nav.ts` (532 lines) is the single navigation model. Every surface renders from it: the desktop sidebar, the tablet rail, and the phone tab bar plus a More sheet, so a new entry appears everywhere.
- `apps/web/src/components/AppShell.tsx` (706 lines) renders those shells, closes the sheet on navigation, and reads the pathname with `usePathname`.
- Routes are plain paths under `apps/web/app`. There is no breadcrumb, no back and forward beyond the browser, no session restore, no external URL scheme, no sidebar filter and no pinned navigation.

### PGS-080 [ ] Breadcrumbs

- **Parent / sub-features:** parent PGS-002. Children PGS-080.1 to PGS-080.3.
- **What it does:** A page shows its path from the workspace root to itself as a breadcrumb above the title. Each crumb is a link, the last crumb is the current page and is not a link, and a long path collapses its middle into an overflow menu.
- **Rules and edge cases:**
  1. The crumb chain follows the page parent chain, so moving a page changes its breadcrumb immediately, and a database row shows its database as the parent.
  2. A chain longer than four levels shows the root, an overflow control, the parent and the current page, and the overflow lists every skipped ancestor in order.
  3. Each crumb truncates at 24 characters with an ellipsis and shows the full title on hover and on focus.
  4. A crumb whose page is in the trash shows a struck style and is not clickable, and the current page still renders normally.
  5. The breadcrumb is hidden on the phone shell, where the back control and the title carry the same information.
  6. A page opened from a link that is not in the tree (a shared page) shows a single crumb with the shared indicator instead of a broken chain.
  7. Clicking a crumb uses client navigation and preserves the sidebar scroll position.
- **Data:** derived from `parent_id`; no storage.
- **API and events:** none; the page payload already carries ancestors.
- **UI:** a horizontal list with separators, overflow menu, truncation and hover titles.
- **Repo placement:** `apps/web/src/components/Breadcrumbs.tsx` (new), ancestor query in `packages/db/src/repos/pages.ts` (new), tests `apps/web/tests/breadcrumbs.test.ts` (new).
- **Dependencies:** PGS-001, PGS-002.
- **Acceptance:**
  - [ ] Moving a page changes its breadcrumb without a reload.
  - [ ] A five level path collapses to root, overflow, parent, current.
  - [ ] A trashed ancestor is shown struck and is not clickable.
  - [ ] The phone shell hides the breadcrumb.
- **Test plan:** unit test for collapse at four and five levels; UI test for the overflow menu contents; test for a trashed ancestor.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (folder path navigation; verified at the claim level).
- **Baseline:** [ ] no breadcrumb exists.
- **Arabic and RTL:** The crumb order follows the logical parent chain in both directions and the separators mirror, so the root sits at the reading start in RTL. Each title keeps its own direction inside the crumb.

### PGS-081 [ ] Back and forward history

- **Parent / sub-features:** parent PGS-002. Children PGS-081.1 to PGS-081.2.
- **What it does:** The app keeps its own navigation history per tab with back and forward controls, so moving between pages works even when the browser history is polluted by modals and query changes.
- **Rules and edge cases:**
  1. A history entry is recorded on a route change to a different page, not on a query change that only filters the current page.
  2. Opening the same page twice in a row records one entry, so back never appears to do nothing.
  3. Back restores the previous scroll position and the previous selection, and forward restores them again.
  4. History is per tab and capped at 50 entries, dropping the oldest.
  5. A page removed from history (deleted or access revoked) is skipped on back and forward with a brief notice.
  6. The controls are disabled at the ends rather than hidden, and the keyboard shortcuts are the platform ones (Alt Left and Alt Right, Cmd [ and ] on macOS).
  7. Reloading the app clears history, and the UI never claims otherwise.
- **Data:** in memory stack per tab with route, scroll position and selection.
- **API and events:** listens to the router's route change events.
- **UI:** back and forward buttons in the top bar on desktop, back only on phone.
- **Repo placement:** `apps/web/src/lib/nav-history.ts` (new), integration in `AppShell.tsx`, tests `apps/web/tests/nav-history.test.ts` (new).
- **Dependencies:** PGS-080.
- **Acceptance:**
  - [ ] A query change does not create a history entry.
  - [ ] Back restores scroll and selection.
  - [ ] The stack caps at 50 and drops the oldest.
  - [ ] A revoked page is skipped with a notice.
- **Test plan:** unit test for the stack rules; UI test for scroll restore; test for skipping a deleted page.
- **Sources:** our design; `../research/obsidian-inventory-12-tags-navigation.md` does not specify a history stack, so this is `unverified` as a competitor claim.
- **Baseline:** [ ] only browser history exists.
- **Arabic and RTL:** The back and forward icons mirror in RTL, so back points right and forward points left, matching the reading direction.

### PGS-082 [ ] Restore last session

- **Parent / sub-features:** parent PGS-002. Children PGS-082.1 to PGS-082.2.
- **What it does:** On launch the app reopens the last workspace, the last page, and the sidebar state, so a returning user lands where they left off. A "start at Today" preference overrides this.
- **Rules and edge cases:**
  1. The restore target is the last page the user was on when the app closed, stored per device, not per account, because two devices should not fight over one target.
  2. If the last page was deleted, the app opens its parent, or Today when the parent is gone too, and shows a one line notice.
  3. A restore never happens after a crash within 30 seconds of launch more than twice, and the app falls back to Today to avoid a crash loop.
  4. The sidebar's expanded sections and scroll position are restored with the page.
  5. A user whose preference is "start at Today" always gets Today, and the last page is still reachable from the recent list.
  6. Restoring is silent, with no dialog, and the state is written on page change with a 500 ms debounce.
  7. The stored target is cleared when the user signs out.
- **Data:** `localStorage` key per device: `{workspaceId, pageId, sidebar, at}`.
- **API and events:** none.
- **UI:** no visible control beyond the preference in settings and the notice when the target is gone.
- **Repo placement:** `apps/web/src/lib/session-restore.ts` (new), integration in `AppShell.tsx`, tests `apps/web/tests/session-restore.test.ts` (new).
- **Dependencies:** PGS-080, PGS-034.
- **Acceptance:**
  - [ ] The last page reopens after a normal close.
  - [ ] A deleted last page opens its parent or Today with a notice.
  - [ ] Two crash restores in a row fall back to Today.
  - [ ] The "start at Today" preference wins.
- **Test plan:** unit test for fallbacks; UI test for the crash guard; sign out test that clears the key.
- **Sources:** our design; `../research/obsidian-inventory-17-mobile.md` (session behavior on mobile; verified at the claim level).
- **Baseline:** [ ] the app opens a fixed route each launch.
- **Arabic and RTL:** No direction specific behavior; the restored page renders in its own direction.

### PGS-083 [ ] Deep links into the app

- **Parent / sub-features:** parent PGS-002. Children PGS-083.1 to PGS-083.3.
- **What it does:** A URL or an app scheme opens a specific page, block, database row or view: `lh://page/<id>`, `lh://block/<pageId>/<blockId>`, `lh://row/<databaseId>/<rowId>`, `lh://search?q=...`, and `lh://graph-view/<id>`. The web app accepts the same targets as paths.
- **Rules and edge cases:**
  1. Every scheme target has a web path equivalent, so a link works in a browser and in the desktop and mobile apps, and the apps translate the scheme to the path.
  2. A target the user cannot read opens the standard not found page, not a permission error, so a link cannot be used to test whether an id exists.
  3. A link to a block scrolls to the block and highlights it for two seconds, and a link to a missing block opens the page at the top with a notice.
  4. A link to a search runs the query on arrival and leaves the query in the input so it can be edited.
  5. The scheme is registered only when the app is installed, and the web app offers a copy link action that always copies the web form.
  6. A malformed target shows a friendly error page with a link home, and it never crashes the router.
  7. Links never carry credentials or tokens in the query string.
- **Data:** none.
- **API and events:** the router parses the target through one function used by both the web route and the scheme handler.
- **UI:** a copy link action on every page and on block menus, with a toast naming the copied form.
- **Repo placement:** parser in `packages/core/src/links/deep-link.ts` (new), web routes under `apps/web/app/p/[id]/page.tsx` (new) and `apps/web/app/p/[id]/b/[blockId]/page.tsx` (new), scheme handling in `apps/native/src-tauri` (extend), tests `packages/core/tests/deep-link.test.ts` (new).
- **Dependencies:** PGS-001, PGS-021, PGS-005.
- **Acceptance:**
  - [ ] Every scheme target has a working web path.
  - [ ] A denied target shows the same page as a missing target.
  - [ ] A block link highlights the block for two seconds.
  - [ ] A malformed target shows the friendly error page.
- **Test plan:** unit test for the parser against ten malformed inputs; handler test for denied and missing equivalence; manual scheme test on desktop.
- **Sources:** `../research/obsidian-inventory-18-uri-cli.md` (URI actions and parameters; verified), `../research/obsidian-inventory-01-links.md` (external addressing; verified).
- **Baseline:** [ ] no app scheme and no stable page path exist.
- **Arabic and RTL:** Targets are ASCII ids, so a link never depends on an Arabic title. The error page and notices follow the interface direction, and a page title inside a notice is bidi isolated.

### PGS-084 [ ] Page URLs and history entries

- **Parent / sub-features:** parent PGS-002. Children PGS-084.1 to PGS-084.2.
- **What it does:** A page has a stable URL that survives rename and move: `/p/<id>` with an optional readable slug appended for humans, which the router ignores.
- **Rules and edge cases:**
  1. The id is authoritative. A slug that no longer matches the title redirects to the correct slug with a 301, so old shared links keep working.
  2. The slug is the title transliterated for Latin titles and percent encoded for Arabic, truncated at 60 characters, with a numeric suffix on collision.
  3. The browser title is the page title, and it updates on rename without a reload.
  4. A query string carries view state that should survive a share: the active tab, a filter on a database view, and a search term. It never carries transient state such as a selected block.
  5. The back button after a redirect replaces the history entry, so a user cannot get stuck bouncing between the old and new slug.
  6. A page opened through a share token keeps the token in the path and never in a query that could be logged by a proxy.
  7. The URL for a database row is `/p/<pageId>?row=<rowId>` so a row is addressable without its own route.
- **Data:** `pages.slug` stored alongside the title and updated on rename.
- **API and events:** a middleware resolves the slug to the id and issues redirects; emits no events.
- **UI:** no visible control beyond the address bar and the copy link action.
- **Repo placement:** `apps/web/middleware.ts` (new or extend), slug helper `packages/core/src/links/slug.ts` (new), tests `packages/core/tests/slug.test.ts` (new).
- **Dependencies:** PGS-083, PGS-001.
- **Acceptance:**
  - [ ] A stale slug redirects with 301 to the current slug.
  - [ ] Rename updates the browser title without a reload.
  - [ ] A row URL opens the row.
  - [ ] A share token never appears in a query string.
- **Test plan:** unit test for slug generation with Arabic and Latin titles and collisions; redirect test for a renamed page; title update test.
- **Sources:** our design; `../research/obsidian-inventory-10-publish.md` (slugs and redirects for published pages; verified at the claim level).
- **Baseline:** [ ] pages have no route of their own; routes are fixed app paths.
- **Arabic and RTL:** Arabic titles produce percent encoded slugs that browsers display decoded in their own direction. The readable slug never changes the id resolution, so an Arabic URL is safe to share.

### PGS-085 [ ] One navigation model for every shell

- **Parent / sub-features:** parent PGS-002. Children PGS-085.1 to PGS-085.3.
- **What it does:** Every navigation surface renders from the single `NAV` list: desktop sidebar, tablet rail, phone tab bar and the More sheet. A new destination is added once and appears everywhere with the right shape per shell.
- **Rules and edge cases:**
  1. An entry declares a path, a label, an icon, a group, a minimum shell (`all`, `desktop`, `mobile`) and an optional badge source.
  2. The phone tab bar shows at most five primary entries; everything else lives in the More sheet, and a user can choose which five, with a reset to the default.
  3. The tablet rail shows icons only with accessible names, and expands on hover on a wide tablet.
  4. The active entry is computed by longest matching path prefix, so a nested route highlights its parent and never two entries at once.
  5. A badge source that fails leaves the entry without a badge rather than with a zero, and the failure is not shown as an error.
  6. The More sheet closes on navigation, on Escape and on backdrop click, and returns focus to the button that opened it.
  7. Adding an entry with a duplicate path is refused at build time by a unit test, so the model cannot hold two destinations for one route.
- **Data:** `NAV` entries in `apps/web/src/components/nav.ts`.
- **API and events:** badge sources are queried per shell with a shared cache.
- **UI:** three shells rendered from the model, with the phone tab bar and More sheet sharing one item component.
- **Repo placement:** `apps/web/src/components/nav.ts` (exists), shells in `AppShell.tsx` (exists), tests `apps/web/tests/nav-model.test.ts` (new).
- **Dependencies:** PGS-002.
- **Acceptance:**
  - [ ] Every shell renders the same entry set filtered by its minimum shell.
  - [ ] The active entry is unique for a nested route.
  - [ ] A failing badge source shows no badge and no error.
  - [ ] A duplicate path fails a unit test.
- **Test plan:** unit test over the NAV list for unique paths and valid icons; UI test for the More sheet focus return; test for active prefix matching.
- **Sources:** repo `apps/web/src/components/nav.ts` and `AppShell.tsx` (verified at commit 37105ab), `../research/obsidian-inventory-17-mobile.md` (mobile navigation patterns; verified at the claim level).
- **Baseline:** [x] the single model and the three shells exist.
- **Arabic and RTL:** Labels are localized and the tab bar order follows the interface direction, so the first entry sits at the reading start in both directions.

### PGS-086 [ ] Sidebar sections and collapse state

- **Parent / sub-features:** parent PGS-002. Children PGS-086.1 to PGS-086.2.
- **What it does:** The desktop sidebar is made of sections (Favorites, Pages, Shared, Recent, Trash, and app areas from `NAV`) that collapse individually, and the whole sidebar collapses to a rail.
- **Rules and edge cases:**
  1. Each section header is a button with `aria-expanded`, and the collapse state is stored per device per section.
  2. Collapsing a section never changes its content, so reopening shows the same scroll position.
  3. The sidebar collapses to a 64 pixel rail with icons and tooltips, and the toggle shortcut works from anywhere.
  4. Below 1,024 pixels the sidebar starts collapsed, and the user's manual choice overrides the default for the session.
  5. A section with zero items still renders its header with an empty line, so a user can see the section exists and add to it.
  6. The sidebar scrolls independently of the page, and the page scroll is preserved when the sidebar is used.
  7. Section order is fixed in the first version, with the Favorites section movable to the top or bottom as the only ordering choice.
- **Data:** per device `localStorage` for section collapse states and sidebar width.
- **API and events:** none.
- **UI:** section headers with chevrons, a rail mode with tooltips, and a resizable divider on desktop.
- **Repo placement:** `apps/web/src/components/Sidebar.tsx` (new or extend from `AppShell`), tests `apps/web/tests/sidebar-sections.test.ts` (new).
- **Dependencies:** PGS-085, PGS-002.
- **Acceptance:**
  - [ ] Collapse state persists per section per device.
  - [ ] Reopening a section restores its scroll position.
  - [ ] Below 1,024 pixels the sidebar starts collapsed.
  - [ ] An empty section still renders its header.
- **Test plan:** UI test for collapse persistence and scroll restore; responsive check at 1,023 and 1,025 pixels.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (sidebar sections and collapse; verified at the claim level).
- **Baseline:** [~] the sidebar renders `NAV` with no sections, collapse memory or rail mode.
- **Arabic and RTL:** The sidebar sits at the reading start, so it moves to the right in RTL. Chevrons mirror, and tooltips in rail mode follow the interface direction.

### PGS-087 [ ] Sidebar filter

- **Parent / sub-features:** parent PGS-002. Children PGS-087.1 to PGS-087.2.
- **What it does:** A filter field at the top of the sidebar narrows the tree and the app entries to matching titles as the user types, keeping ancestors of matches visible so the tree structure stays readable.
- **Rules and edge cases:**
  1. The filter matches titles case insensitively and with the same Arabic folding as search, so a query without diacritics finds a title with them.
  2. Ancestors of a match are shown even when they do not match, and they are marked as context with a dimmer style.
  3. Clearing the filter restores the previous expansion state exactly.
  4. A filter with no matches shows "no pages match" inside the sidebar with a clear action, and the app entries stay visible.
  5. The filter is scoped to the sidebar and never triggers a full search request; it filters the already loaded tree and loads children lazily when a match is below the loaded depth, with a "search deeper" row when it is not loaded.
  6. Escape in the filter field clears it and returns focus to the tree.
  7. The filter does not change the tree order; matches keep their place.
- **Data:** none stored.
- **API and events:** a lazy children load uses the existing page children endpoint.
- **UI:** a small input with a clear button, dimmed context rows, and a "search deeper" row.
- **Repo placement:** `apps/web/src/components/SidebarFilter.tsx` (new), tests `apps/web/tests/sidebar-filter.test.ts` (new).
- **Dependencies:** PGS-086, PGS-002.
- **Acceptance:**
  - [ ] Arabic folding matches a title typed without diacritics.
  - [ ] Ancestors of a match are visible and marked as context.
  - [ ] Clearing restores the exact prior expansion.
  - [ ] Escape clears the filter and focuses the tree.
- **Test plan:** unit test for folding; UI test for expansion restore; test for the not loaded case.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (sidebar search; verified at the claim level).
- **Baseline:** [ ] the sidebar has no filter.
- **Arabic and RTL:** The filter input sits at the reading start, and matched Arabic titles highlight the folded span on the original characters.

### PGS-088 [ ] Section counts and badges

- **Parent / sub-features:** parent PGS-086. Children PGS-088.1 to PGS-088.2.
- **What it does:** Sections and entries can carry a count or a dot: unread notifications, due today, items in trash, and reviews waiting. Counts are capped in display and always accessible in full.
- **Rules and edge cases:**
  1. A count over 99 shows "99+" visually and carries the exact number in the accessible name.
  2. A count of zero shows nothing, not a zero badge.
  3. Counts refresh on the events that change them (a task completed, a review graded) and on a slow poll of 60 seconds, so a badge is never stale for long without a live event.
  4. A badge that cannot be computed because its source failed shows nothing and logs once, and it never shows a stale value as if fresh.
  5. A dot (no number) is used where an exact count would be noise, such as new shared pages, and the accessible name says "new items".
  6. Counts are per workspace and never include another workspace's items.
  7. The phone tab bar shows at most one badge per entry, and the More sheet shows all of them.
- **Data:** counts come from the owning feature's query, cached per shell.
- **API and events:** subscribes to `task.completed`, `review.graded`, `notification.created` and the equivalent events.
- **UI:** numeric badges with a cap, dots, and accessible names that state the exact value.
- **Repo placement:** `apps/web/src/components/nav-badges.ts` (new), tests `apps/web/tests/nav-badges.test.ts` (new).
- **Dependencies:** PGS-085.
- **Acceptance:**
  - [ ] A count over 99 shows 99+ and the accessible name carries the exact number.
  - [ ] Zero shows no badge.
  - [ ] A failed source shows no badge and does not show a stale value.
  - [ ] Counts exclude other workspaces.
- **Test plan:** unit test for the cap and accessible name; event driven refresh test; failure test with a mocked error.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (badge behavior is not described there, so this is our design), `../research/quarantine/duolingo-inventory-01-mechanics.md` (QUARANTINED, no credit) (counts and badges; verified at the claim level).
- **Baseline:** [ ] no badges or counts exist in navigation.
- **Arabic and RTL:** Counts use the user's numeral system, so an Arabic locale shows Arabic-Indic digits. The badge sits at the reading end of the entry.

### PGS-089 [ ] Pinned navigation and bookmarks

- **Parent / sub-features:** parent PGS-086. Children PGS-089.1 to PGS-089.2.
- **What it does:** A user pins a page, a saved search, a database view or a graph view to the Favorites section, orders them by drag, and opens them from any shell.
- **Rules and edge cases:**
  1. A pin stores the target kind and id, and the label is resolved at render time so a rename shows in the pin.
  2. A pin to a deleted target renders struck with a remove action and does not navigate.
  3. Favorites are per workspace and sync across devices, unlike the section collapse state.
  4. Drag ordering uses the same fractional position scheme as the page tree, so a reorder is one write.
  5. A pin can be renamed independently of its target, and a rename that matches the target name is shown without the custom marker.
  6. Pinning the same target twice is refused with a focus on the existing pin.
  7. The Favorites section is hidden when empty, unlike other sections, because an empty favorites list is noise.
- **Data:** `nav_pins(id, workspace_id, user_id, kind, target_id, label_override, position)`. Migration 064.
- **API and events:** `POST /api/nav/pins`, `PATCH /api/nav/pins/[id]`, `DELETE /api/nav/pins/[id]`, emitting `nav.pin.changed`.
- **UI:** Favorites section with drag handles, a context menu with rename and remove, and struck style for dead targets.
- **Repo placement:** repo `packages/db/src/repos/nav-pins.ts` (new), handler `apps/web/src/server/handlers/nav/pins/route.ts` (new), tests `apps/web/tests/nav-pins.test.ts` (new).
- **Dependencies:** PGS-086, PGS-041.
- **Acceptance:**
  - [ ] A rename of the target shows in the pin label.
  - [ ] A deleted target is struck and does not navigate.
  - [ ] Pins sync across devices within a workspace.
  - [ ] Duplicate pinning is refused with focus on the existing pin.
- **Test plan:** handler test for duplicate refusal; sync test across two device fixtures; UI test for the dead target state.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (bookmarks; verified at the claim level).
- **Baseline:** [ ] no pins or favorites exist in navigation.
- **Arabic and RTL:** Pin labels render in their own direction, drag handles sit at the reading end, and custom labels keep their exact characters.

### PGS-090 [ ] Navigation loading, error and not found states

- **Parent / sub-features:** parent PGS-002. Children PGS-090.1 to PGS-090.2.
- **What it does:** Moving to a page always ends in one of a small set of states: loaded, loading, not found, denied, offline cached, or error with retry. Each state has a page level treatment, not a blank screen.
- **Rules and edge cases:**
  1. Loading shows a skeleton that matches the page layout shape, and never a spinner alone, so the layout does not jump.
  2. Not found and denied render the same page with the same copy, so a share link cannot reveal that an id exists.
  3. An error keeps the shell, the sidebar and the breadcrumb, so the user can navigate away without a reload.
  4. Offline cached shows the cached page with a banner naming the age of the cache and disables write actions.
  5. A navigation that fails mid transition keeps the previous page visible with a toast, rather than replacing a working page with an error page.
  6. Every state offers at least one action: retry, go home, or open the parent page.
  7. The not found page is a real route (`apps/web/app/not-found.tsx`) and is reachable directly, so a stale link lands somewhere sensible.
- **Data:** cached page content per device for the offline state.
- **API and events:** none beyond the page request.
- **UI:** skeleton, error panel with retry, not found page with search, and the offline banner.
- **Repo placement:** `apps/web/src/components/PageStates.tsx` (new), tests `apps/web/tests/page-states.test.ts` (new).
- **Dependencies:** PGS-083, PGS-030.
- **Acceptance:**
  - [ ] Not found and denied render identical copy.
  - [ ] An error keeps the shell and breadcrumb.
  - [ ] A mid transition failure keeps the previous page and shows a toast.
  - [ ] Every state offers an action.
- **Test plan:** UI test per state; test that a failed transition preserves the previous page; direct navigation to a bad id.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (error and recovery states; verified at the claim level).
- **Baseline:** [~] the app has `error.tsx`, `not-found.tsx` and `global-error.tsx` routes with no shared treatment and no offline state.
- **Arabic and RTL:** All state copy follows the interface direction and language, and a page title inside an error message is bidi isolated.

### PGS-091 [ ] Recent items menu

- **Parent / sub-features:** parent PGS-086. Children PGS-091.1 to PGS-091.2.
- **What it does:** A recent items list shows the last 20 pages and views opened on this device, in order, with a section for the last five in the sidebar and the full list on a dedicated surface.
- **Rules and edge cases:**
  1. Only successful opens are recorded, and a failed navigation records nothing.
  2. Opening the same page again moves it to the front instead of adding a duplicate.
  3. Recents are per device and never sync, because a device's recent list is about that device's session.
  4. A page in the trash is removed from recents immediately.
  5. The cap is 20, and entries older than 30 days are dropped on read.
  6. The list is filtered by workspace, so switching workspace shows that workspace's recents.
  7. Clearing recents requires no confirmation and is undoable for ten seconds.
- **Data:** `localStorage` per device: array of `{kind, id, title, at}` capped at 20.
- **API and events:** none.
- **UI:** sidebar section with five rows and a "see all" action opening the full list.
- **Repo placement:** `apps/web/src/lib/recent-items.ts` (new), tests `apps/web/tests/recent-items.test.ts` (new).
- **Dependencies:** PGS-089.
- **Acceptance:**
  - [ ] Reopening a page moves it to the front without duplication.
  - [ ] A trashed page disappears from recents.
  - [ ] Entries older than 30 days are dropped.
  - [ ] Clearing is undoable for ten seconds.
- **Test plan:** unit test for dedupe, cap and age drop; UI test for undo; workspace filter test.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (recent files; verified at the claim level).
- **Baseline:** [~] recent searches exist; recent pages do not.
- **Arabic and RTL:** Titles render in their own direction and the time labels follow the interface language.

### PGS-092 [ ] Pop-out windows and multi window

- **Parent / sub-features:** parent PGS-002. Children PGS-092.1 to PGS-092.2.
- **What it does:** In the desktop app a page opens in its own window, and in the browser the same page opens in a new tab. Both keep the page live, so an edit in one window shows in the other.
- **Rules and edge cases:**
  1. A pop-out carries the page id in the window URL, so the window can be restored after a restart.
  2. Editing the same page in two windows follows the last writer rule with a conflict notice, and the notice names the other window so the user can find it.
  3. Closing the last window closes the app, and closing a pop-out never closes the main window.
  4. A pop-out has no sidebar, and it keeps the breadcrumb and the title bar.
  5. The browser new tab form is a normal page load with the same URL, so there is nothing extra to build.
  6. A pop-out of a deleted page shows the not found state and offers to close the window.
  7. Pop-outs are limited to ten per app instance, with a message when the limit is reached.
- **Data:** none beyond the URL.
- **API and events:** a window registry in the desktop app for the conflict notice target.
- **UI:** a pop-out action in the page menu and a window title showing the page title.
- **Repo placement:** `apps/native/src-tauri/src/windows.rs` (new), web fallback in `apps/web/src/lib/open-page.ts` (new), tests `apps/web/tests/open-page.test.ts` (new).
- **Dependencies:** PGS-008, PGS-084.
- **Acceptance:**
  - [ ] A pop-out restores after an app restart.
  - [ ] Two window edits produce a conflict notice naming the other window.
  - [ ] Closing a pop-out leaves the main window open.
  - [ ] The eleventh pop-out is refused with a message.
- **Test plan:** desktop manual script with two windows; web test for the new tab path; conflict test with two clients.
- **Sources:** `../research/obsidian-inventory-17-mobile.md` (window behavior on desktop and mobile; verified at the claim level).
- **Baseline:** [ ] no pop-out or window registry exists.
- **Arabic and RTL:** Window titles render the page title in its own direction, and the page inside the window follows the workspace direction setting.

### PGS-093 [ ] Navigation accessibility and RTL

- **Parent / sub-features:** parent PGS-002. Children PGS-093.1 to PGS-093.2.
- **What it does:** Every navigation surface is operable by keyboard and screen reader, announces route changes, and mirrors correctly in RTL.
- **Rules and edge cases:**
  1. The sidebar tree uses `role="tree"` with `aria-level`, `aria-expanded` and `aria-setsize`, and the page title is announced on route change through a polite live region.
  2. The phone tab bar is a `tablist` with the current tab marked, and the More sheet is a dialog with focus trapping and return.
  3. Skip links exist for the sidebar and the main content, and the first Tab from the address bar reaches "skip to content".
  4. Focus moves to the page heading after a navigation, never to the document body, so a screen reader starts reading at the title.
  5. In RTL the sidebar, the breadcrumb separators, the back and forward icons and the tab bar order all mirror, and the scrollbar side follows the platform.
  6. Arabic labels are read with the correct language attribute, so a screen reader does not read Arabic with an English voice.
  7. The reduced motion setting removes the sidebar's slide animation and keeps an instant change.
- **Data:** none.
- **API and events:** none.
- **UI:** tree, tablist and dialog semantics, skip links, live region for route changes, language attributes.
- **Repo placement:** `apps/web/src/components/Sidebar.tsx` (extend), `AppShell.tsx` (extend), tests `apps/web/tests/nav-a11y.test.ts` (new).
- **Dependencies:** PGS-085, PGS-012.
- **Acceptance:**
  - [ ] Route changes are announced once each.
  - [ ] Focus lands on the page heading after navigation.
  - [ ] Skip links reach the content in one Tab.
  - [ ] Arabic labels carry the Arabic language attribute.
- **Test plan:** axe pass on each shell; manual screen reader script in English and Arabic; RTL visual check of all four mirrored surfaces.
- **Sources:** `../research/gap3-rtl-arabic-locale.md` (RTL and language attributes; verified at the claim level), `../research/gap7-pkm-accessibility-offline-performance.md` (navigation accessibility; verified at the claim level).
- **Baseline:** [ ] navigation has no tree or tablist semantics, no skip links and no route announcements.
- **Arabic and RTL:** This entry is the direction authority for navigation: mirrored sidebar and icons, mirrored separators and tab order, language attributes per label, and the Arabic font stack from the settings lane.
