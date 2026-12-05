# 14.4 Public sites and wikis

**Status:** reachable - `apps/web/app/s/[publicId]/[[...path]]/page.tsx` exists and the import graph reaches it; `packages/core/tests/html-scan.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns publishing pages as a small public site: what becomes readable, in which access mode, how assets are served, how unpublishing works, and what a wiki adds on top. The base publishing rules in `01-forms-publishing-automations-api.md` (PUB-001 to PUB-009, PUB-020 to PUB-022) stay as they are; this file expands them into full entries and adds the parts they do not cover.

Read in the tree before writing:

- `packages/core/src/share-channels/`: `engine.ts` (visibility `link` or `invite`), `host-policy.ts` (pinned host check, `MAX_REDIRECT_HOPS = 3`), `bounded-body.ts`, `publish.ts`, `transport.ts`, `import.ts`, `collections.ts`, `proposals.ts`.
- `packages/core/src/share/index.ts`: the `lh-share/v1` envelope with a checksum, the base64url codec and the `lh-stats/v1` schema.
- `packages/core/src/html-scan.ts` for markup safety, `packages/core/src/media.ts` for assets.
- Web: `apps/web/app` route tree (no published-site route exists), `apps/web/public/manifest.webmanifest`, `apps/web/public/sw.js`, `apps/web/public/offline.html`.
- No site table, site route or wiki table exists in `packages/db/src/schema.ts`.

### SIT-001 A published site is a page tree with an explicit include list

- **Parent / sub-features:** root of 14.4. Children SIT-002 (access modes), SIT-003 (databases), SIT-004 (assets), SIT-005 (unpublish).
- **What it does:** Publishing a page publishes that page and the sub-pages the owner ticks, as a small site with its own navigation. Nothing outside the include list becomes readable, even if it is linked from an included page.
- **Rules and edge cases:**
  - 1. The include list is explicit: the root page is always included, and every child is opt-in, with the default off.
  - 2. A link to an excluded page renders as plain text with its title, never as a working link, so a private title is the only thing that leaks and the owner is warned about that in the publish sheet.
  - 3. A database linked inside an included page publishes only through SIT-003; a database not linked publishes nothing.
  - 4. The site's navigation is generated from the include list order, which is the page order in the tree, not the order pages were ticked.
  - 5. The site has its own public id, separate from the page ids, so a page id cannot be used to walk the tree.
  - 6. A page added to the tree after publishing is not included until the owner ticks it, and the publish sheet shows a "new pages since last publish" count.
  - 7. A page moved inside the tree keeps its published state and its URL changes with the tree order (`proposal`: stable slugs per page, so the URL survives a move).
  - 8. A page whose content fails validation (a broken block reference) publishes with that block replaced by a placeholder, and the publish sheet lists the affected pages.
  - 9. The site respects the owner's theme tokens but never loads a font or asset from a third party by default (SIT-004).
  - 10. Deleting an included page removes it from the site on the next publish, and the site shows a 404 for its old URL rather than a blank page.
- **Data:** `sites(id, workspace_id, public_id, root_page_id, title, theme JSON, created_at, updated_at)`, `site_pages(site_id, page_id, position, include_children)` (`new`).
- **API and events:** `POST /api/sites`, `PATCH /api/sites/:id`, `POST /api/sites/:id/pages` (`new`). Events `site.created`, `site.pages.changed`, `site.published`.
- **UI:** publish sheet with the tree and checkboxes, a preview that renders the site as a visitor sees it, and a site settings page.
- **Repo placement:** core `packages/core/src/sites/model.ts` (`new`), repo `packages/db/src/repos/sites.ts` (`new`), handler `apps/web/src/server/handlers/sites/route.ts` (`new`), public page `apps/web/app/s/[publicId]/[[...path]]/page.tsx` (`new`), tests (`new`).
- **Dependencies:** PUB-001, PUB-002, PRM-013, SIT-003, SIT-005.
- **Acceptance:**
  - [ ] An excluded page linked from an included one renders as text, not a link.
  - [ ] A page added after publishing is absent until ticked.
  - [ ] The site's public id is not a page id.
  - [ ] A broken block becomes a placeholder and the page is listed.
  - [ ] Deleting an included page yields a 404, not a blank page.
- **Test plan:** include-list tests; a leak test on an excluded page; a navigation order test; a broken block test.
- **Sources:** our design; the share channel and envelope modules were read in the tree. Publishing modes in `../research/gap4-forms-publishing-apis.md` (Coda) are a comparison only, and no default from that file is adopted.
- **Baseline:** `[ ]` no site table, route or page exists.
- **Arabic and RTL:** The site direction comes from the owner's language setting per page; navigation mirrors and page slugs stay ASCII and left to right.

### SIT-002 View, play and edit as three access modes

- **Parent / sub-features:** SIT-001. Children SIT-002.1 (view), SIT-002.2 (play), SIT-002.3 (edit).
- **What it does:** A published site can be read-only, interactive without saving, or editable by signed-in visitors. The mode is chosen per site and stated on the page.
- **Rules and edge cases:**
  - 1. View mode renders content with controls disabled: no checkbox ticks, no form writes, no filters that change stored state.
  - 2. Play mode allows interaction that never saves: a visitor can tick a checklist, run a quiz or change a filter, and nothing is written. A banner says the changes are not saved.
  - 3. Edit mode requires sign-in and writes real changes, and the site lists who may edit (SIT-002 rule 6).
  - 4. A site's mode applies to every page in it; a per-page override is out of scope for the first release.
  - 5. Switching from edit to view stops accepting writes at once, and a visitor with an unsaved edit is told before their change is lost.
  - 6. Edit access is granted to named accounts, not to everyone with the link, because a link is a weak capability.
  - 7. Play mode never creates a row, a comment or an event in the workspace, proven by a row-count test.
  - 8. A database in play mode can be filtered and sorted by the visitor, and the visitor's filters live in the URL so a shared link reproduces the view.
  - 9. Edit mode writes with the visitor's own permissions, never with the owner's, so a visitor cannot exceed their role (PRM-004).
  - 10. The mode is shown in the page footer for view and play, and in the header for edit.
- **Data:** `sites.mode` enum view, play, edit (`new`), `site_editors(site_id, principal_id)` (`new`).
- **API and events:** `PATCH /api/sites/:id/mode` (`new`), and the public page reads the mode. Events `site.mode.changed`.
- **UI:** a mode selector in the site settings with one line per mode, and a banner in play mode.
- **Repo placement:** core `packages/core/src/sites/modes.ts` (`new`), public page (`new`), tests (`new`).
- **Dependencies:** SIT-001, PRM-004, FFM-001 for form behavior in each mode.
- **Acceptance:**
  - [ ] Play mode writes nothing, proven by a row-count test.
  - [ ] A visitor filter in play mode appears in the URL.
  - [ ] Edit mode writes with the visitor's role.
  - [ ] Switching to view tells a visitor with unsaved edits.
  - [ ] Edit access is limited to named accounts.
- **Test plan:** mode tests per surface (checklist, quiz, database); a URL filter test; a role test; a switch test.
- **Sources:** our design; the three-mode idea is credited as an idea input from `../research/gap4-forms-publishing-apis.md` section 5 and section 9, with no vendor behavior copied.
- **Baseline:** `[ ]` no site mode exists.
- **Arabic and RTL:** Banners and footers are translated; the mode word never depends on an icon alone, and the visitor's filter chips mirror.

### SIT-003 Publishing a database without leaking its relations

- **Parent / sub-features:** SIT-001. Children SIT-003.1 (visible rows), SIT-003.2 (columns), SIT-003.3 (relations).
- **What it does:** A database inside a published page shows the rows of one view, with the columns the owner ticks, and does not expose related tables unless the owner includes them.
- **Rules and edge cases:**
  - 1. Only one view per database is published, and the publish sheet names it.
  - 2. The view's filters and sorts apply to the published data, so a view that hides private rows publishes only the visible ones.
  - 3. Columns are ticked individually; an unticked column is not sent to the browser at all, not hidden in CSS.
  - 4. A relation column is published as text (the related row's title) unless the owner includes the related database, in which case it becomes a link inside the site.
  - 5. A person column publishes the display name only, never the account id or email.
  - 6. A file column publishes a link that requires the site's access mode; a view-mode site serves the file through the site, not a private path.
  - 7. A formula column publishes its computed value; a rollup over an unpublished relation publishes nothing and says so in the sheet.
  - 8. The row limit for a published view is stated (`proposal`: 5000 rows) and a larger view is paginated on the public page.
  - 9. Search on a published database searches only published columns.
  - 10. A published database never allows a visitor to see the count of hidden rows.
  - 11. The published table is live, not a snapshot: it is read from the database's current rows each time, through the named view and the ticked columns, so an edit shows on the site at once. This matches a published page, which is live too. The publish sheet says so. Unpublishing the site clears its public id, so the table, like the pages and assets, then answers the same not-found as a site that never existed.
- **Data:** `site_databases(site_id, database_id, view_id, columns JSON, max_rows)` (`new`).
- **API and events:** the site publish path; `PATCH /api/sites/:id/databases/:databaseId` (`new`). Events `site.database.published`, `site.database.unpublished`.
- **UI:** a database section in the publish sheet with a view picker and a column checklist, and a preview of the public table.
- **Repo placement:** core `packages/core/src/sites/databases.ts` (`new`), public page (`new`), tests (`new`).
- **Dependencies:** SIT-001, DBS-001 views, PRM-033, PUB-002.
- **Acceptance:**
  - [ ] An unticked column is absent from the response, not merely hidden.
  - [ ] A person column shows no account id.
  - [ ] A rollup over an unpublished relation shows nothing and is listed.
  - [ ] A view filter excludes rows from the published data.
  - [ ] A view above the row limit is paginated.
- **Test plan:** response payload inspection for hidden columns; a person column test; a filter test; a pagination test.
- **Sources:** our design. The render-necessary-only boundary described in `../research/gap4-forms-publishing-apis.md` section 4 and section 9 is credited as an idea input, not copied.
- **Baseline:** `[ ]` no published database path exists.
- **Arabic and RTL:** Column headers are translated or raw per the owner's choice; the table mirrors and numbers keep the learner's digits.

### SIT-004 Assets, fonts and third party requests on a published site

- **Parent / sub-features:** SIT-001. Children SIT-004.1 (images), SIT-004.2 (fonts), SIT-004.3 (no third party by default).
- **What it does:** A published site serves its own assets from its own origin, uses fonts it can ship, and makes no third party request unless the owner explicitly adds one.
- **Rules and edge cases:**
  - 1. Images are served from the site's own path, resized on demand, with a cache header that allows a year and a content hash in the path.
  - 2. An image over the size cap is refused at publish time with the file named, not silently downscaled.
  - 3. Fonts are limited to the set shipped with the app plus any file the owner uploads, and an uploaded font is served with a stated licence field the owner must fill.
  - 4. No analytics, no tracking pixel and no third party script is injected by the site itself.
  - 5. An embed block that would load a third party is disabled in a published site unless the owner opts in per embed, and the publish sheet lists the domains that would be contacted.
  - 6. The site sets a content security policy that blocks script from other origins by default.
  - 7. A published page works with images blocked, with alt text in place of the picture.
  - 8. Video and audio are served with range requests and a poster image, and a large file is not streamed through the page renderer.
  - 9. An asset used by two sites is stored once.
  - 10. Deleting an asset that a published site references is refused while the site includes it, and the refusal names the site.
- **Data:** reuse the media storage; `site_assets(site_id, asset_id, path)` (`new`).
- **API and events:** `GET /s/:publicId/assets/:path` (`new`), publish checks. Events `site.asset.published`, `site.asset.refused`.
- **UI:** an asset list in the site settings with sizes and licences, and a "third party domains" line in the publish sheet.
- **Repo placement:** core `packages/core/src/sites/assets.ts` (`new`), `packages/core/src/media.ts` (exists), public route (`new`), tests (`new`).
- **Dependencies:** SIT-001, PLAT performance entries, area 16.
- **Acceptance:**
  - [ ] An oversized image is refused with its name.
  - [ ] The published page sets a CSP that blocks foreign script.
  - [ ] An embed is disabled unless opted in, and its domain is listed.
  - [ ] An uploaded font requires a licence field.
  - [ ] Deleting a referenced asset is refused.
- **Test plan:** publish size test; a header test for CSP; an embed default test; an asset delete guard test.
- **Sources:** our design; `media.ts` and the public manifest were read in the tree.
- **Baseline:** `[ ]` no site asset path exists.
- **Arabic and RTL:** An uploaded Arabic font is served with the right subset; the licence field is plain text, and alt text keeps its own direction.

### SIT-005 Unpublish, cache and link rotation

- **Parent / sub-features:** SIT-001. Children SIT-005.1 (unpublish), SIT-005.2 (cache), SIT-005.3 (rotation).
- **What it does:** Unpublishing takes a site off the internet immediately, including cached copies we control, and rotating the link makes the old one stop working without changing the content.
- **Rules and edge cases:**
  - 1. Unpublish sets the site to unpublished and every public path returns the same not-found response as a nonexistent site.
  - 2. A cache purge runs for the site's asset and page paths in the same action, and the UI reports when the purge finished.
  - 3. A cache purge that fails is retried and surfaced; the site stays unpublished regardless, so a stale cache cannot keep it readable for long.
  - 4. Rotation issues a new public id, keeps the content and the include list, and returns the new link.
  - 5. The old link after rotation returns not-found, and the owner sees a warning that links already shared will break.
  - 6. Unpublishing does not delete the site definition, so republishing restores the same include list.
  - 7. A site unpublished for more than a stated period (`proposal`: 90 days) is flagged in the owner's settings but not deleted.
  - 8. The site's own service worker, if any, must not serve stale pages after unpublish; the published site registers no service worker in the first release.
  - 9. Every unpublish and rotation writes an audit event (PRM-040).
  - 10. A site that was never published has no public id and no unpublish action.
- **Data:** `sites.public_id` nullable, `sites.unpublished_at` (`new`).
- **API and events:** `POST /api/sites/:id/unpublish`, `POST /api/sites/:id/rotate` (`new`). Events `site.unpublished`, `site.link.rotated`.
- **UI:** unpublish with a confirmation that names the URL, a purge progress line, and a rotate action with its warning.
- **Repo placement:** core `packages/core/src/sites/lifecycle.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** SIT-001, PRM-040, PUB-004, PUB-022.
- **Acceptance:**
  - [ ] Every path under an unpublished site returns not-found.
  - [ ] Rotation makes the old link not-found and keeps the content.
  - [ ] Republishing restores the same include list.
  - [ ] Unpublish and rotation write audit events.
  - [ ] A never-published site has no unpublish action.
- **Test plan:** not-found tests on three paths; a rotation test; a republish test; an audit test.
- **Sources:** our design; PUB-004 and PUB-022 already state the cache purge and the identical not-found rule, and this entry makes them testable for a site.
- **Baseline:** `[ ]` no site lifecycle exists.
- **Arabic and RTL:** The confirmation and warning are translated; the URL is shown as a Latin identifier and copied raw.

### SIT-006 Indexing, sharing previews and referrers

- **Parent / sub-features:** SIT-001. Children SIT-006.1 (robots), SIT-006.2 (preview card), SIT-006.3 (referrer).
- **What it does:** A published site is not indexed by search engines unless the owner turns it on, and a shared link shows a plain preview card built from the site's own title and image.
- **Rules and edge cases:**
  - 1. The default is no index: a `noindex, nofollow` meta tag and a robots response header.
  - 2. Turning indexing on requires a confirmation that states the site will be findable by search engines, and the setting is per site.
  - 3. A sitemap is generated only when indexing is on, and it lists published pages only.
  - 4. The preview card uses the site title, a description the owner writes, and an image the owner picks; a missing image means no image, never a generated one.
  - 5. The preview description is capped at a stated length and truncated with an ellipsis, and the owner sees the truncation in the settings.
  - 6. The referrer policy is `no-referrer` by default so an internal page URL is not sent to a third party the owner embeds.
  - 7. Open Graph and Twitter card tags are emitted from the same values, so the two previews cannot disagree.
  - 8. A page with no description uses its first paragraph, truncated, and the settings screen says so.
  - 9. The published page sets a canonical URL to its own public address, which matters after a rotation.
  - 10. Turning indexing off after it was on does not remove existing search results, and the settings text says so plainly.
- **Data:** `sites.indexable`, `sites.description`, `sites.preview_asset_id` (`new`).
- **API and events:** the site settings route. Events `site.indexing.changed`.
- **UI:** an indexing toggle with its confirmation, description and image fields with a live preview card.
- **Repo placement:** core `packages/core/src/sites/meta.ts` (`new`), public page head rendering (`new`), tests (`new`).
- **Dependencies:** SIT-001, PUB-008, PUB-020.
- **Acceptance:**
  - [ ] The default head carries noindex and a robots header.
  - [ ] A sitemap exists only when indexing is on.
  - [ ] The preview card and the Open Graph tags come from one source.
  - [ ] The referrer policy is no-referrer by default.
  - [ ] The settings text states that turning indexing off does not remove existing results.
- **Test plan:** head tag tests; a sitemap presence test; a preview parity test; a copy test for the indexing warning.
- **Sources:** our design; PUB-008 and PUB-020 state the defaults already, and this entry makes them concrete.
- **Baseline:** `[ ]` no site meta exists.
- **Arabic and RTL:** The description is owner-authored per language; the preview card renders in the site's language and the canonical URL stays Latin.

### SIT-007 Custom domains, deferred with the reason written down

- **Parent / sub-features:** SIT-001. Children SIT-007.1 (DNS proof), SIT-007.2 (TLS), SIT-007.3 (what is out of scope).
- **What it does:** A custom domain for a published site is a later feature. This entry records what it would require and why it is not in the first release, so the decision is not re-litigated from memory.
- **Rules and edge cases:**
  - 1. A custom domain needs proof of control through a DNS record, and the proof must be re-checked on a schedule because domains change hands.
  - 2. TLS for a customer domain requires automated issuance and renewal, which is an operational dependency, not a code feature.
  - 3. Without a paid service, the only workable path is an automated certificate client on our own host, which is out of scope for the first release.
  - 4. A domain that loses its proof is disabled with a stated grace period, and the site falls back to its public id address.
  - 5. Domain verification failures are shown to the owner with the record to create, and never with a generic error.
  - 6. An apex domain and a www subdomain are two records, and the UI asks for both when the owner wants both.
  - 7. A domain can be attached to one site only, and attaching it elsewhere requires detaching first.
  - 8. The feature is not promised in any plan tier, because a promise in a plan page becomes a commitment (PLN-005).
  - 9. Nothing in the current spec depends on a custom domain, so deferring it breaks no other entry.
  - 10. The deferred status is stated in the site settings when the owner looks for it, with a short reason, rather than a disabled control with no explanation.
- **Data:** none in the first release; a `proposal` `site_domains(site_id, domain, proof_token, verified_at)`.
- **API and events:** none in the first release.
- **UI:** a line in the site settings explaining that custom domains are not available yet.
- **Repo placement:** none until built.
- **Dependencies:** PUB-005.
- **Acceptance:**
  - [ ] No other entry requires a custom domain.
  - [ ] The settings screen states the deferral and the reason.
  - [ ] No plan page mentions custom domains.
- **Test plan:** a spec link check that no entry depends on this one; a copy check on plan pages.
- **Sources:** our design; PUB-005 already marks it out of scope for the first release.
- **Baseline:** `[ ]` not built and not planned for the first release.
- **Arabic and RTL:** Not applicable beyond the translated explanation line; a domain is ASCII by definition.

### SIT-008 A wiki: review markers and staleness

- **Parent / sub-features:** SIT-001. Children SIT-008.1 (marker), SIT-008.2 (review interval), SIT-008.3 (owner list).
- **What it does:** A wiki is a published page tree where each page carries a review state (verified, needs review, stale) and a review interval, so readers can tell how current a page is.
- **Rules and edge cases:**
  - 1. Each page has a review marker with three states: verified, needs review, stale. The marker is set by an editor, not computed silently.
  - 2. A page's review interval defaults to 180 days (`proposal`) and becomes stale automatically when the interval passes without a verification.
  - 3. The marker and the last verified date are shown at the top of the page, not in a footer, because a reader decides whether to trust the page before reading it.
  - 4. A page with no marker is shown as unverified rather than verified.
  - 5. A wiki site keeps a list of editors per page, and an editor can verify a page only if they can edit it.
  - 6. Staleness never blocks reading and never blocks editing; it only informs.
  - 7. A stale page is listed in an owner dashboard with its age, so a wiki can be maintained rather than abandoned.
  - 8. The site's navigation shows the marker per page as a small word, not a colour dot alone.
  - 9. Verifying a page records who verified it and when, and the record is kept after the page is edited, with the edit resetting the marker to needs review (`proposal`).
  - 10. A wiki and a plain site share the same publish machinery; the wiki is a site with markers enabled, not a second product.
- **Data:** `site_pages.review_state`, `site_pages.verified_at`, `site_pages.verified_by`, `site_pages.review_interval_days` (`new`).
- **API and events:** `POST /api/sites/:id/pages/:pageId/verify` (`new`). Events `wiki.page.verified`, `wiki.page.stale`.
- **UI:** marker at the page top with the date, a verify action for editors, and an owner dashboard of stale pages.
- **Repo placement:** core `packages/core/src/sites/wiki.ts` (`new`), public page (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-002 edit mode, PRM-004.
- **Acceptance:**
  - [ ] An unmarked page reads as unverified.
  - [ ] A page past its interval becomes stale without an editor action.
  - [ ] Only an editor can verify, proven by a permission test.
  - [ ] An edit resets the marker to needs review.
  - [ ] The marker appears above the content, not in the footer.
- **Test plan:** interval boundary test with a fixed clock; a permission test; an edit reset test; a rendering position test.
- **Sources:** our design; PUB-009 records the same idea as unverified demand, and this entry makes it a concrete design rather than a promise.
- **Baseline:** `[ ]` no wiki marker exists.
- **Arabic and RTL:** The marker words are translated; the date uses the site's calendar setting, and the marker row mirrors.

### SIT-009 Reading a published page offline and on paper

- **Parent / sub-features:** SIT-001. Children SIT-009.1 (print), SIT-009.2 (save for later), SIT-009.3 (what is lost).
- **What it does:** A published page prints cleanly and can be saved for offline reading, and both paths state what they cannot keep.
- **Rules and edge cases:**
  - 1. A print stylesheet removes navigation, banners and interactive controls, and prints the page title, the site title and the canonical URL.
  - 2. A published database prints as a table of the visible columns with the row limit stated if it was paginated.
  - 3. An interactive block prints as a static statement of its content, and the print sheet says which blocks print statically.
  - 4. Save for later stores the page HTML and its images in the browser's own storage, with no server account.
  - 5. A saved copy is marked as a snapshot with its date, because the live page can change.
  - 6. A saved copy of a page from a site that later unpublished still opens, and says it is a snapshot.
  - 7. Offline reading never includes data from a database the reader was not allowed to see at save time.
  - 8. Print and save both work with the site's fonts, and fall back to system fonts when a font is not available.
  - 9. A page with an embed prints a placeholder naming the embed, not a broken frame.
  - 10. The print layout is tested with an Arabic page and a mixed Arabic and Latin page.
- **Data:** no server table; the saved copy is client storage.
- **API and events:** none.
- **UI:** a print action and a save action on the published page, and a snapshot badge on a saved copy.
- **Repo placement:** public page (`new`), print stylesheet `apps/web/app/s/[publicId]/print.css` (`new`), client storage helper (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-004, PLAT offline entries in area 25.
- **Acceptance:**
  - [ ] Print output has no navigation or banners.
  - [ ] A paginated table states its limit in print.
  - [ ] A saved copy carries a date and opens after unpublish.
  - [ ] An embed prints a placeholder.
  - [ ] The Arabic print layout is checked visually.
- **Test plan:** a print snapshot test; a saved-copy test with the site unpublished; an embed print test; a visual check of the Arabic print page.
- **Sources:** our design.
- **Baseline:** `[ ]` no print or save path exists for a site.
- **Arabic and RTL:** The print stylesheet sets the page direction from the content language; page numbers and headers use the learner's digits, and mixed paragraphs keep their runs.
