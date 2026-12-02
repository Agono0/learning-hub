# 07.15 Design marketplace: collections and bundles

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema`), `packages/core/src/design-tokens/index.ts` and the theme package rules in MKT-700. Everything below is our design unless a Sources line says otherwise. Collections are free groupings; nothing here introduces a price, a paid bundle or a store.

### MKT-1400 What a collection is

- **Parent / sub-features:** child of MKT-002, children MKT-1400.1 (contents), MKT-1400.2 (owner), MKT-1400.3 (order)
- **What it does:** A collection groups themes that belong together (a set for a subject, a set that pairs light and dark, a starter set) and installs them one at a time.
- **Rules and edge cases:**
  - 1. A collection holds 2 to 20 theme references with a required title and an optional description.
  - 2. A collection never contains another collection, to keep the model flat.
  - 3. The owner can be a user or a team space; a team collection is editable by space editors.
  - 4. Order is manual and the owner sets it; the order is what the collection page shows.
  - 5. Installing from a collection installs one theme at a time with its own confirmation, never all at once.
  - 6. A collection is free and has no price field anywhere in its schema.
  - 7. Deleting a collection never uninstalls anything.
- **Data:** `theme_collection` with title, description, items.
- **API and events:** events `collection.created`, `collection.deleted`.
- **UI:** a collection page with the ordered theme cards.
- **Repo placement:** Not built. No collection kind and no module: `communityItemSchema` in `packages/core/src/online/index.ts` covers deck and course only, and nothing matches `theme_collection`. The collection rule belongs in `parseCollection` in `packages/core/src/online/collection.ts` (new).
- **Dependencies:** MKT-002, MKT-700.
- **Acceptance:**
  - [ ] Item limits enforced.
  - [ ] No nesting.
  - [ ] No price field exists.
  - [ ] Install is per theme.
- **Test plan:** unit (schema), handler (create, delete), UI (install from a collection).
- **Sources:** our design.
- **Baseline:** `[x]` `communityItemSchema` in `packages/core/src/online/index.ts` covers deck and course kinds; a collection kind does not exist.
- **Arabic and RTL:** Titles and descriptions keep their own direction; the card list mirrors.

### MKT-1401 Curating a collection

- **Parent / sub-features:** child of MKT-1400, children MKT-1401.1 (add), MKT-1401.2 (remove), MKT-1401.3 (notes)
- **What it does:** A curator adds published themes by search, reorders them, and writes a one line note per item saying why it belongs.
- **Rules and edge cases:**
  - 1. Only published themes can be added; a removed or deprecated theme is refused with its status.
  - 2. Each item can carry a note of up to 140 characters, shown on the collection page.
  - 3. Reordering works by drag and by keyboard with the same result.
  - 4. Removing an item keeps its position numbering contiguous and asks once.
  - 5. A theme that is later removed from the marketplace stays in the collection marked unavailable, and can be swapped in one action.
  - 6. Adding the same theme twice is refused with the existing position named.
  - 7. The curator sees a compatibility line per item: surfaces covered and modes declared (MKT-1000, MKT-1003).
- **Data:** collection items with notes and positions.
- **API and events:** events `collection.updated`.
- **UI:** a curation screen with search, drag handles and a note field per item.
- **Repo placement:** marketplace screens, worker routes.
- **Dependencies:** MKT-1400, MKT-703.
- **Acceptance:**
  - [ ] Only published themes added.
  - [ ] Duplicates refused with position.
  - [ ] Removed theme marked and swappable.
  - [ ] Compatibility line per item.
- **Test plan:** handler (add removed theme, duplicate), UI (reorder, note), manual script (swap a removed theme).
- **Sources:** our design.
- **Baseline:** `[ ]` no curation.
- **Arabic and RTL:** Notes are free text and keep their direction; the list mirrors.

### MKT-1402 Collection pages and sharing

- **Parent / sub-features:** child of MKT-1400, children MKT-1402.1 (page), MKT-1402.2 (link), MKT-1402.3 (embed)
- **What it does:** A collection has a page with its items, and can be shared by link or embedded in a page as a card list block.
- **Rules and edge cases:**
  - 1. The page shows title, description, item count, the ordered items with notes, and a total size across packages.
  - 2. A share link opens the page read only; the link can be revoked and expires after 180 days by default.
  - 3. Embedding uses a block that renders the same list with the same order and links out to each theme.
  - 4. An embedded collection never loads remote scripts or trackers; it is rendered by the app from its own data.
  - 5. The embed shows the item count and the last updated date so a reader knows how fresh it is.
  - 6. A private collection cannot be embedded; the block shows a placeholder in the editor and nothing in the published page.
  - 7. The page is indexable only if the owner explicitly allows it, off by default.
- **Data:** collection visibility and share token.
- **API and events:** events `collection.shared`.
- **UI:** a share dialog and a collection block in the editor.
- **Repo placement:** marketplace screens, page blocks.
- **Dependencies:** MKT-1400, DSG-806.
- **Acceptance:**
  - [ ] No scripts or trackers in the embed.
  - [ ] Private collections never render in a published page.
  - [ ] Indexing off by default.
  - [ ] Freshness shown.
- **Test plan:** handler (private embed), UI (share and revoke), manual script (open the link signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` no collection page.
- **Arabic and RTL:** The page and embed mirror; dates use the locale calendar.

### MKT-1403 Starter collection shipped with the app

- **Parent / sub-features:** child of MKT-1402, children MKT-1403.1 (contents), MKT-1403.2 (maintenance), MKT-1403.3 (removal)
- **What it does:** The app ships with one starter collection of first party themes so a new user has a sensible set without browsing, and it can be hidden.
- **Rules and edge cases:**
  - 1. The starter collection holds 3 to 6 themes, all first party and all covering the app shell surface.
  - 2. It appears once in browse for a new user and in settings afterwards, never as a modal or a blocking screen.
  - 3. Each theme in it installs individually; the collection never installs as a bundle.
  - 4. It is maintained with the app version and its themes follow the same review rules (MKT-1200) as any other theme.
  - 5. A user can hide it permanently from settings, and hiding it is respected across devices.
  - 6. If a theme in it is deprecated, the collection is updated in the next app version and the page says so.
  - 7. The starter collection is never promoted as recommended by an algorithm; it is a fixed editorial list, labelled as a starter set.
- **Data:** bundled collection id, hidden flag per user.
- **API and events:** none.
- **UI:** a starter set card in browse and a row in settings.
- **Repo placement:** marketplace screens, bundled data.
- **Dependencies:** MKT-1400, MKT-1200.
- **Acceptance:**
  - [ ] Individual installs only.
  - [ ] Never a modal.
  - [ ] Hiding syncs.
  - [ ] Labelled as editorial, not algorithmic.
- **Test plan:** UI (new user flow, hide), handler (hidden flag sync).
- **Sources:** our design.
- **Baseline:** `[ ]` no bundled collection.
- **Arabic and RTL:** The starter set includes at least one theme with an Arabic tuned stack (MKT-605); labels are translated.

### MKT-1404 Collection limits and quality signals

- **Parent / sub-features:** child of MKT-1401, children MKT-1404.1 (limits), MKT-1404.2 (signals), MKT-1404.3 (no ranking effect)
- **What it does:** Caps how many collections a user can make and shows quality signals on a collection page, without collections influencing search ranking.
- **Rules and edge cases:**
  - 1. Limits: 20 personal collections and 10 per team space, with the limit message naming which is full.
  - 2. Quality signals shown: how many items cover the app shell, how many pass all accessibility checks, and the total package size.
  - 3. Signals are informational; a collection never ranks higher in search because it exists.
  - 4. A collection with fewer than 2 items cannot be published or shared; it stays a private draft.
  - 5. An item that fails accessibility checks is marked on the collection page with a link to its disclosure (MKT-1300).
  - 6. Signals are recomputed on view from current theme state, not stored stale.
  - 7. No engagement metric (views, installs from the collection) is shown to anyone.
- **Data:** computed signals per view.
- **API and events:** none.
- **UI:** a signal row on the collection page.
- **Repo placement:** marketplace screens.
- **Dependencies:** MKT-1401, MKT-1300.
- **Acceptance:**
  - [ ] Limits enforced.
  - [ ] Signals computed fresh.
  - [ ] No ranking effect.
  - [ ] No engagement metrics.
- **Test plan:** unit (signal computation), handler (limits), UI (failing item mark).
- **Sources:** our design.
- **Baseline:** `[ ]` no collection signals.
- **Arabic and RTL:** Signals use locale digits; the row mirrors.

### MKT-1405 Importing and exporting collections

- **Parent / sub-features:** child of MKT-1400, children MKT-1405.1 (export), MKT-1405.2 (import), MKT-1405.3 (missing themes)
- **What it does:** A collection can be exported as a small JSON file of theme references and imported by another user, with missing themes listed rather than silently dropped.
- **Rules and edge cases:**
  - 1. The file holds theme ids, versions, notes and order, under 32 KB, and no theme content.
  - 2. Import resolves each reference against the marketplace; a theme that is missing or removed is listed as unavailable and kept as a placeholder item.
  - 3. Import never installs anything; it only creates the collection.
  - 4. A placeholder item can be swapped for another theme in one action.
  - 5. Import creates a new collection named after the file and never overwrites.
  - 6. A version mismatch where the referenced version no longer exists resolves to the current version with a note.
  - 7. The import report lists resolved, unavailable and version adjusted items.
- **Data:** collection export schema.
- **API and events:** events `collection.imported` with counts.
- **UI:** export action and an import flow with a report.
- **Repo placement:** core collection module.
- **Dependencies:** MKT-1400, MKT-1401.
- **Acceptance:**
  - [ ] No theme content in the file.
  - [ ] Unavailable themes kept as placeholders.
  - [ ] Import installs nothing.
  - [ ] Version adjustment reported.
- **Test plan:** unit (import with missing themes), UI (report), manual script (round trip between two users).
- **Sources:** our design.
- **Baseline:** `[ ]` no collection import.
- **Arabic and RTL:** Titles and notes round trip with their own direction.
