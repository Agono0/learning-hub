# 07.04 Design marketplace: browse, install, update and offline

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/index.ts` (library search and download routes), `apps/web/app/online/page.tsx` (library page) and `packages/core/src/online/index.ts` (`communityItemSchema`). Entries below are our design unless a Sources line says otherwise.

## Browsing

### MKT-300 Search, filters and ordering

- **Parent / sub-features:** child of MKT-022, children MKT-300.1 (query), MKT-300.2 (filters), MKT-300.3 (ordering)
- **What it does:** The marketplace lists themes, layouts and templates with search, filters for type, direction support, contrast level, license and recency, and an explicit sort order the user can see.
- **Rules and edge cases:**
  - 1. Search matches name, description and tags, with the query trimmed and lowercased; an empty query returns the default order.
  - 2. Filters are combinable and each active filter shows as a removable chip.
  - 3. A "supports Arabic" filter returns items whose design declares an Arabic font pairing (MKT-104).
  - 4. A "passes AA in both modes" filter returns only items whose stored contrast report passes every required pair.
  - 5. Sort options are newest, most installed, highest rated and recently updated; the selected sort is shown in a control, never implied.
  - 6. Results page at 24 items and keep the scroll position on back navigation.
  - 7. No result state suggests removing the narrowest filter and lists the active filters.
- **Data:** search index over `library_items` with name, description, tags, type and flags; worker side.
- **API and events:** `GET /library/search?q=&type=&sort=&cursor=`; event `library.search` with the query length only, no query text.
- **UI:** a search field, a filter row and a result grid with a type badge and a small preview chip.
- **Repo placement:** worker route in `apps/worker/src/index.ts` (extended), page `apps/web/app/online/page.tsx` (extended), component `apps/web/src/components/library/FilterBar.tsx` (new).
- **Dependencies:** MKT-020, MKT-022, MKT-104.
- **Acceptance:**
  - [ ] Filters combine and are individually removable.
  - [ ] The Arabic filter uses the declared pairing, not a guess.
  - [ ] Sort is visible and applied server side.
  - [ ] Empty state names the active filters.
- **Test plan:** handler (filter combinations, paging), UI (chips and empty state), manual script (Arabic filter with a Latin only design).
- **Sources:** our design.
- **Baseline:** `[~]` a library search route exists for deck and course; design types and filters do not.
- **Arabic and RTL:** The filter bar mirrors, chips read in the interface direction, and item names keep their own direction.

### MKT-301 Item detail page content

- **Parent / sub-features:** child of MKT-022, children MKT-301.1 (preview), MKT-301.2 (facts), MKT-301.3 (actions)
- **What it does:** An item page shows a live preview, the facts a user needs before installing, the author credit, the license, the contrast report and the actions available for that item.
- **Rules and edge cases:**
  - 1. Facts shown: type, version, updated date, size, license, author key label, install count and rating distribution.
  - 2. The preview renders inside the isolated preview root (MKT-105) with a direction and digit switch.
  - 3. The contrast report lists failing pairs first; a failing item shows a clear "not recommended" banner and cannot be installed as active.
  - 4. Actions depend on state: Install, Update, Installed, Try, Report, and Unpublish for the author.
  - 5. The page states what the item will change on install (theme only, layout only, or both) before the button.
  - 6. A removed or hidden item shows a short notice instead of a 404 when reached from a saved link.
  - 7. The page works with JavaScript disabled for the facts and license, with the preview replaced by a static image.
- **Data:** item row plus a stored preview image and the contrast report.
- **API and events:** `GET /library/item/:id`; event `library.item.viewed` with the item id only.
- **UI:** two column layout above 900 px, stacked below; sticky action bar on mobile.
- **Repo placement:** page `apps/web/app/online/[id]/page.tsx` (new), component `apps/web/src/components/library/ItemFacts.tsx` (new).
- **Dependencies:** MKT-022, MKT-105, MKT-102.
- **Acceptance:**
  - [ ] Every fact in the list is present.
  - [ ] Preview has direction and digit switches.
  - [ ] Failing items are labelled and cannot be activated.
  - [ ] Facts render without JavaScript.
- **Test plan:** UI (states for each action), visual (preview in both directions), accessibility audit.
- **Sources:** our design.
- **Baseline:** `[ ]` no detail page for designs.
- **Arabic and RTL:** The page mirrors, previews can render Arabic, and numbers use locale digits.

## Install and update

### MKT-302 Install, update and rollback

- **Parent / sub-features:** child of MKT-022, children MKT-302.1 (install), MKT-302.2 (update), MKT-302.3 (rollback)
- **What it does:** Installing saves an item locally and optionally activates it; updates show what changed and apply only on confirmation; every update keeps the previous version for rollback.
- **Rules and edge cases:**
  - 1. Install validates with the shared schema, runs the contrast gate, then writes a local row with `originId` and `originVersion`.
  - 2. Activating is a separate step with its own confirmation, so installing never changes the look of the app silently.
  - 3. An update lists changed seeds, tokens and fonts, and requires confirmation; a layout update lists added and removed widgets.
  - 4. The previous version is kept in a local history of up to 3 versions per item.
  - 5. Rollback restores a previous version and is available from the item row menu.
  - 6. If the local copy was edited by the user, update is offered as "save as new" instead of overwriting.
  - 7. An update that fails validation leaves the installed copy untouched and reports the failing path.
- **Data:** `designs(id, origin_id, origin_version, doc, active, installed_at)` and `design_versions(id, design_id, version, doc, saved_at)`.
- **API and events:** download route plus local writes; events `design.installed`, `design.updated`, `design.rolled_back`.
- **UI:** install dialog with the change summary, and an item row with Update, Rollback and Remove.
- **Repo placement:** core `packages/core/src/design-systems/install.ts` (new), repo `packages/db/src/repos/designs.ts` (new), page `apps/web/app/settings/design/page.tsx` (new).
- **Dependencies:** MKT-011, MKT-020, MKT-102.
- **Acceptance:**
  - [ ] Install never activates silently.
  - [ ] Update requires confirmation and lists changes.
  - [ ] Three versions are kept for rollback.
  - [ ] Local edits are never overwritten.
- **Test plan:** unit (install and version history), UI (update with local edits), manual script (rollback after two updates).
- **Sources:** our design.
- **Baseline:** `[ ]` no design install path.
- **Arabic and RTL:** Change summaries are translated; token names and ids stay LTR.

### MKT-303 Offline catalog and cached previews

- **Parent / sub-features:** child of MKT-022, children MKT-303.1 (catalog cache), MKT-303.2 (preview cache), MKT-303.3 (stale rules)
- **What it does:** With no connection the marketplace shows the last catalog the user saw, marks it stale, and keeps installed items fully usable.
- **Rules and edge cases:**
  - 1. The catalog cache holds the first 100 items of the last query with a fetch time and an ETag.
  - 2. Previews are cached as small images, capped at 5 MB total, evicted least recently used.
  - 3. A stale catalog shows a banner with the fetch time and disables install and update buttons.
  - 4. Installed items remain listed and usable with no network.
  - 5. Reconnect refreshes the catalog in the background and keeps the scroll position.
  - 6. A cached item that was removed since the cache was written shows "no longer available" when the user opens it after reconnect.
  - 7. The cache is cleared on sign out.
- **Data:** IndexedDB store `library_cache` with `{ key, etag, fetchedAt, body }`.
- **API and events:** none beyond search.
- **UI:** stale banner with the fetch time and a Retry action.
- **Repo placement:** `apps/web/src/lib/library-cache.ts` (new), tests `apps/web/tests/library-cache.test.ts` (new).
- **Dependencies:** MKT-300, MKT-302.
- **Acceptance:**
  - [ ] Cached catalog works offline with a stale mark.
  - [ ] Install and update are disabled offline.
  - [ ] Cache clears on sign out.
  - [ ] Removed items are reported after reconnect.
- **Test plan:** unit (cache read and expiry), UI (offline browse), manual script (sign out and confirm the cache is gone).
- **Sources:** our design.
- **Baseline:** `[ ]` no catalog cache.
- **Arabic and RTL:** The stale banner is translated; item names keep their own direction.

### MKT-304 Featured rows and collections from a signed manifest

- **Parent / sub-features:** child of MKT-025, children MKT-304.1 (manifest), MKT-304.2 (verification), MKT-304.3 (fallback)
- **What it does:** Featured rows and curated collections come from a signed JSON manifest served with the app, verified on the client, with a clean fallback when the signature or the file is bad.
- **Rules and edge cases:**
  - 1. The manifest lists collections with a name, a description and item ids; it contains no user data.
  - 2. The signature is checked with the shipped public key; a bad signature drops the whole manifest, not just one row.
  - 3. A missing item id is skipped and the collection still renders with the remaining items.
  - 4. The manifest is cached for 24 hours and refreshed in the background.
  - 5. Collections never override search ranking; they appear only on the marketplace home.
  - 6. The manifest cannot include an item that is hidden or taken down; the client filters by the item state it receives.
  - 7. A manifest larger than 256 KB is rejected.
- **Data:** `manifest.json` plus `manifest.sig` shipped with the app.
- **API and events:** none.
- **UI:** collection rows with a title, a short description and horizontally scrolling cards.
- **Repo placement:** `apps/web/src/lib/featured-manifest.ts` (new), manifest under `apps/web/public/marketplace/` (new).
- **Dependencies:** MKT-025, MKT-022.
- **Acceptance:**
  - [ ] Signature failure drops the manifest entirely.
  - [ ] Missing ids are skipped.
  - [ ] Hidden items never appear.
  - [ ] Size cap is enforced.
- **Test plan:** unit (signature verify with good and bad fixtures), UI (collection row with a missing id), manual script (replace the manifest with a corrupt file).
- **Sources:** our design.
- **Baseline:** `[ ]` no featured manifest.
- **Arabic and RTL:** Collection names and descriptions are localized through the manifest's own translated fields, and rows scroll right to left in RTL.

## Import and export

### MKT-305 Import failures and recovery

- **Parent / sub-features:** child of MKT-012, children MKT-305.1 (error classes), MKT-305.2 (partial import), MKT-305.3 (report)
- **What it does:** Importing a design file, string or link either succeeds with a preview or fails with a specific reason and a next step. Partial imports never leave the app in a half applied state.
- **Rules and edge cases:**
  - 1. Error classes: unreadable file, wrong version, schema failure with a path, size over cap, contrast failure, missing font, missing asset.
  - 2. Each error names the class and one next step, for example "ask the author for a newer export" or "this design needs a font that is not bundled".
  - 3. Import is atomic: nothing is written until validation, contrast and asset checks pass.
  - 4. A design with a missing font is imported as a draft with the fallback font and a warning, and cannot be activated until the font is available.
  - 5. Strings over 8 KB are refused before decoding; decoded size is capped at 64 KB.
  - 6. The error dialog offers "Copy details" with the item id and version but no personal data.
  - 7. Repeated identical failures are counted locally so a user can see whether it is the same file.
- **Data:** none.
- **API and events:** client events `design.import.failed` with the error class only.
- **UI:** an import dialog that moves through Validate, Preview, Apply with the failing step highlighted.
- **Repo placement:** core `packages/core/src/design-systems/import.ts` (new), component `apps/web/src/components/design/ImportDialog.tsx` (new), tests `packages/core/tests/design-systems-import.test.ts` (new).
- **Dependencies:** MKT-012, MKT-102, MKT-104.
- **Acceptance:**
  - [ ] Every error class has a test fixture.
  - [ ] Import is atomic.
  - [ ] Missing font imports as a non activatable draft.
  - [ ] Copy details contains no personal data.
- **Test plan:** unit (fixtures per class), UI (dialog steps), manual script (import a file from a newer version).
- **Sources:** our design.
- **Baseline:** `[ ]` no design import.
- **Arabic and RTL:** Error text is translated; the copied details stay in English keys for support.

### MKT-306 Export formats and round trip

- **Parent / sub-features:** child of MKT-012, children MKT-306.1 (file), MKT-306.2 (string), MKT-306.3 (metadata)
- **What it does:** A design exports as a `.lhdesign` file, a share string or a marketplace link, and every format round trips without losing tokens the app supports.
- **Rules and edge cases:**
  - 1. The file is UTF-8 JSON with a version field and a sorted key order, so two exports of the same design are byte identical.
  - 2. The share string is base64url of deflated JSON with a checksum, capped at 8 KB before deflate and 64 KB after inflate.
  - 3. Export metadata includes name, author label, license, version and the app version that produced it.
  - 4. Round trip test: parse, serialize, parse yields an equal document for every fixture in the corpus.
  - 5. Export never includes the active state, install date or any device identifier.
  - 6. A design with an asset reference exports the reference only, plus a warning that the asset must travel separately.
  - 7. Export is available for built-in themes too, so a user can start from one and share the result.
- **Data:** none.
- **API and events:** none.
- **UI:** an Export menu with File, Share string and Copy link, each with a short explanation of what leaves the device.
- **Repo placement:** core `packages/core/src/design-systems/export.ts` (new), test `packages/core/tests/design-systems-export.test.ts` (new).
- **Dependencies:** MKT-012.
- **Acceptance:**
  - [ ] Two exports of one design are byte identical.
  - [ ] Caps are enforced in both directions.
  - [ ] No device identifiers leave.
  - [ ] Round trip passes on the corpus.
- **Test plan:** unit (round trip and caps), UI (three export paths), manual script (import the exported string on another account).
- **Sources:** our design.
- **Baseline:** `[ ]` no design export.
- **Arabic and RTL:** Metadata keeps the design name in its own script and direction, and the explanation text is translated.

### MKT-307 Publishing from the editor in one flow

- **Parent / sub-features:** child of MKT-021, children MKT-307.1 (preflight), MKT-307.2 (payload preview), MKT-307.3 (result)
- **What it does:** The theme editor hands off to publish with a preflight check, a preview of exactly what will be sent, and a result that can be copied for support.
- **Rules and edge cases:**
  - 1. Preflight runs the contrast gate, the size cap and the required fields (name, description, license) and blocks on any failure with a link to the fix.
  - 2. The payload preview lists every field and the total size, and marks the fields that will be public.
  - 3. Nothing is sent before the confirm button, and the button names the size.
  - 4. The result shows the item id, version and a link that opens the detail page.
  - 5. A network failure keeps the prepared payload locally for one retry within 24 hours.
  - 6. Publishing never changes the local design; it stays editable.
  - 7. The flow works with a screen reader and by keyboard only.
- **Data:** pending publish payload in local storage with an expiry.
- **API and events:** publish route from MKT-200; events `design.publish.preflight_failed`.
- **UI:** a three step sheet: Check, Review, Done.
- **Repo placement:** `apps/web/src/components/design/PublishSheet.tsx` (new), `apps/web/src/lib/pending-publish.ts` (new).
- **Dependencies:** MKT-010, MKT-021, MKT-200.
- **Acceptance:**
  - [ ] Preflight blocks with a fix link.
  - [ ] Payload preview lists public fields and size.
  - [ ] One retry keeps the payload for 24 hours.
  - [ ] Keyboard only path works.
- **Test plan:** UI (three steps, failure path), accessibility audit, manual script (offline at confirm).
- **Sources:** our design.
- **Baseline:** `[ ]` no publish flow for designs.
- **Arabic and RTL:** The sheet mirrors, field labels are translated, and the size and id values stay LTR.
