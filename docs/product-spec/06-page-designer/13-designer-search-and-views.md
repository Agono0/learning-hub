# 06.13 Page designer: finding pages, widgets and layouts

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx` (registry names and descriptions), `apps/web/app/page.tsx` and the pages area (page list and search as described in DSG-001). Everything below is our design unless a Sources line says otherwise.

### DSG-1300 Designer search scope

- **Parent / sub-features:** child of DSG-001, children DSG-1300.1 (what is searched), DSG-1300.2 (ranking), DSG-1300.3 (empty)
- **What it does:** One search box in the designer finds pages, layouts, widget types and widget settings by name, so a user does not have to remember where a setting lives.
- **Rules and edge cases:**
  - 1. Searched: page titles, layout names, widget type names and descriptions, widget setting labels and their current values.
  - 2. Results are grouped in that order with a count per group, and each result says what it is.
  - 3. A widget setting result opens the widget's settings panel with the setting highlighted, not a separate screen.
  - 4. Ranking: exact name match first, then prefix, then substring; ties break by most recently used.
  - 5. An empty query shows recent pages and layouts, never a blank panel.
  - 6. No results shows the query, the scope searched and a hint about what cannot be found (page body text is not searched).
  - 7. Search runs locally over the loaded index with no network call.
- **Data:** local search index built from the registry and the user's pages.
- **API and events:** none.
- **UI:** a command palette style panel with grouped results.
- **Repo placement:** designer search component, core `packages/core/src/designer/search.ts` (new).
- **Dependencies:** DSG-001, DSG-600.
- **Acceptance:**
  - [ ] All four result kinds appear and are labelled.
  - [ ] Setting results deep link to the panel.
  - [ ] Empty query and no results are both useful.
  - [ ] Search is local only.
- **Test plan:** unit (ranking), UI (each result kind), manual script (search Arabic and English terms).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` has names and descriptions to index; no designer search exists.
- **Arabic and RTL:** Search matches Arabic with diacritics removed and alef and yeh variants normalized; results mirror and the panel opens from the start edge.

### DSG-1301 Filters on the page list

- **Parent / sub-features:** child of DSG-1300, children DSG-1301.1 (filters), DSG-1301.2 (combine), DSG-1301.3 (counts)
- **What it does:** The page list can be filtered by surface, by layout, by whether a page is shared, and by updated date, with counts shown before applying.
- **Rules and edge cases:**
  - 1. Filters: surface, layout, shared state, updated within (7, 30, 90 days), and has warnings (from layout lint).
  - 2. Filters combine with AND and the active set is shown as removable chips.
  - 3. Each filter option shows its count for the current other filters, so a user does not apply a filter that returns nothing.
  - 4. The filtered count appears next to the list title and the total count stays visible.
  - 5. Filters are stored in the URL so a filtered list can be linked and reloaded.
  - 6. Clearing filters is one action and keeps the sort order.
  - 7. A filter that returns nothing shows the active chips plus a clear action, never a bare empty page.
- **Data:** filter state in the URL.
- **API and events:** none.
- **UI:** a filter bar with chips and a count per option.
- **Repo placement:** page list component.
- **Dependencies:** DSG-1300, DSG-905.
- **Acceptance:**
  - [ ] Counts are per current filters.
  - [ ] URL round trips the filter set.
  - [ ] Clearing keeps sort.
  - [ ] Empty results keep the chips.
- **Test plan:** UI (combine filters, reload from URL), unit (count computation).
- **Sources:** our design.
- **Baseline:** `[ ]` no filters on the page list.
- **Arabic and RTL:** Chips mirror and dates use the locale calendar; counts use locale digits.

### DSG-1302 Saved views

- **Parent / sub-features:** child of DSG-1301, children DSG-1302.1 (save), DSG-1302.2 (share), DSG-1302.3 (update)
- **What it does:** A user can save a filter and sort combination as a named view and reopen it from a short list.
- **Rules and edge cases:**
  - 1. A view stores filters, sort, grouping and column choice, never the result set.
  - 2. Views are personal by default and can be shared with a team space, where they appear for members who can read the pages.
  - 3. A shared view stores the creator and the last change, shown in the view list.
  - 4. At most 20 personal views and 20 shared per space; the limit message names which is full.
  - 5. Updating a view saves the current state over it, with an undo for 10 seconds.
  - 6. A view whose filter references a deleted layout drops that filter and says so when opened.
  - 7. A shared view never grants access to pages a member cannot read; those pages are simply absent from the results.
- **Data:** `saved_view` with filters, sort, scope.
- **API and events:** events `view.saved`, `view.updated`.
- **UI:** a view switcher above the list with save and update actions.
- **Repo placement:** page list and views module.
- **Dependencies:** DSG-1301, PRM-003.
- **Acceptance:**
  - [ ] Views never store result rows.
  - [ ] Limits enforced with clear messages.
  - [ ] Deleted reference handled.
  - [ ] Permissions respected in shared views.
- **Test plan:** handler (shared view with restricted pages), UI (save, update, undo), unit (filter cleanup).
- **Sources:** our design.
- **Baseline:** `[ ]` no saved views.
- **Arabic and RTL:** View names keep their own direction; the switcher mirrors.

### DSG-1303 Sorting and grouping

- **Parent / sub-features:** child of DSG-1301, children DSG-1303.1 (sort), DSG-1303.2 (group), DSG-1303.3 (stability)
- **What it does:** The page list sorts by name, updated, created or surface, and groups by surface or layout, with a stable order when values tie.
- **Rules and edge cases:**
  - 1. Sort fields: name, updated, created, surface; each ascending or descending.
  - 2. Name sorting uses a locale aware collation so Arabic names sort naturally, not by code point.
  - 3. Ties always break by name then by page id, so the order never jitters between loads.
  - 4. Grouping by surface or layout shows group headers with counts and keeps the sort inside each group.
  - 5. Changing sort never changes the filter set.
  - 6. The chosen sort is part of a saved view and is remembered for the session otherwise.
  - 7. A grouped list keeps headers sticky while scrolling and announces the group name to screen readers.
- **Data:** sort and group state in the URL alongside filters.
- **API and events:** none.
- **UI:** a sort menu and a group toggle.
- **Repo placement:** page list component.
- **Dependencies:** DSG-1301.
- **Acceptance:**
  - [ ] Locale collation for Arabic names.
  - [ ] Ties are stable.
  - [ ] Group headers carry counts.
  - [ ] Sticky headers announce to screen readers.
- **Test plan:** unit (collation and tie breaking), UI (grouped scrolling), a11y (header announcements).
- **Sources:** our design.
- **Baseline:** `[ ]` no sort or group controls.
- **Arabic and RTL:** Arabic collation uses the locale collator; group headers mirror.

### DSG-1304 Finding where a widget is used

- **Parent / sub-features:** child of DSG-1300, children DSG-1304.1 (usage), DSG-1304.2 (impact), DSG-1304.3 (change)
- **What it does:** From a widget type, a user can see every layout and page that uses it, so a change or removal can be judged before it happens.
- **Rules and edge cases:**
  - 1. Usage lists layouts and pages with the placement count per page and a link to open each.
  - 2. The list states the total pages and layouts at the top and paginates after 25.
  - 3. A widget removed from the registry lists pages still referencing it, so they can be fixed before the removal ships.
  - 4. Changing a widget's default settings shows how many placements use the default and would change.
  - 5. The usage view is read only; opening a page from it navigates to the designer, not to a live edit.
  - 6. Usage counts are computed on demand and cached for 5 minutes.
  - 7. The view respects page permissions: pages the user cannot read are counted but not listed.
- **Data:** usage index built from layouts and placements.
- **API and events:** none.
- **UI:** a usage panel from the widget catalog entry.
- **Repo placement:** designer catalog screen, core usage module.
- **Dependencies:** DSG-1300, DSG-1103.
- **Acceptance:**
  - [ ] Pages and layouts both listed with counts.
  - [ ] Restricted pages counted but not listed.
  - [ ] Default change impact shown.
  - [ ] Cache expires after 5 minutes.
- **Test plan:** unit (usage computation), handler (permission filtering), UI (open from usage).
- **Sources:** our design.
- **Baseline:** `[ ]` no usage lookup.
- **Arabic and RTL:** Counts use locale digits; the panel mirrors.

### DSG-1305 Recent and pinned items

- **Parent / sub-features:** child of DSG-1300, children DSG-1305.1 (recent), DSG-1305.2 (pinned), DSG-1305.3 (privacy)
- **What it does:** The designer shows recently opened pages and layouts and lets the user pin a few, so the common entries are one click away.
- **Rules and edge cases:**
  - 1. Recent holds the last 8 pages and last 8 layouts, ordered by last opened.
  - 2. Pinned items are explicit, capped at 6, and stay above recents.
  - 3. Recent entries are local to the device and never synced; pinned items are part of the user's settings and do sync.
  - 4. A recent or pinned page the user can no longer read is removed from the list silently on open.
  - 5. The empty query panel shows pinned then recent, each with a heading.
  - 6. Removing a recent entry is possible from its context menu and is not undoable, which the menu states.
  - 7. Recents never include pages opened in the public preview mode.
- **Data:** local `recent_items`, synced `pinned_items`.
- **API and events:** none.
- **UI:** two short lists in the empty search panel.
- **Repo placement:** designer search component, settings store.
- **Dependencies:** DSG-1300.
- **Acceptance:**
  - [ ] Recents local only, pins synced.
  - [ ] Pins capped at 6.
  - [ ] Unreadable items drop out.
  - [ ] Public preview never records recents.
- **Test plan:** unit (list trimming), UI (pin, unpin, remove recent), manual script (lose access to a page).
- **Sources:** our design.
- **Baseline:** `[ ]` no recents or pins.
- **Arabic and RTL:** Titles keep their own direction; both lists mirror.

### DSG-1306 Bulk actions on the page list

- **Parent / sub-features:** child of DSG-1301, children DSG-1306.1 (selection), DSG-1306.2 (actions), DSG-1306.3 (safety)
- **What it does:** A user can select several pages and apply one action: move to a layout, change surface, share or unshare, or delete, with a preview of the impact.
- **Rules and edge cases:**
  - 1. Selection supports shift click for a range and a select all filtered action that states the count.
  - 2. Actions: apply layout, change surface, share, unshare, delete.
  - 3. Before applying, a summary shows how many pages change and how many are skipped for permissions, with the skipped ones listed by name.
  - 4. Delete is a two step action with a typed count confirmation only above 10 pages, and undo for 30 seconds.
  - 5. Bulk actions run in batches of 20 with progress, and a failure in one batch does not roll back the others; the report lists per batch results.
  - 6. Sharing in bulk never changes the audience of an already shared page; it only shares unshared ones, and says so.
  - 7. Bulk actions are refused while an import or export is running.
- **Data:** bulk job with per page result.
- **API and events:** events `pages.bulk.completed` with counts.
- **UI:** a selection bar with actions and an impact summary dialog.
- **Repo placement:** page list component, bulk job module.
- **Dependencies:** DSG-1301, DSG-1103.
- **Acceptance:**
  - [ ] Permissions skipped pages are listed.
  - [ ] Delete undo works for 30 seconds.
  - [ ] Partial failure is reported per batch.
  - [ ] Bulk share never widens an existing audience.
- **Test plan:** handler (mixed permission batch, partial failure), UI (range select, impact dialog).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk actions.
- **Arabic and RTL:** Counts and dialogs are translated and mirrored.
