# 14.11 Site navigation, search and redirects

Header: repo read at branch head `816f1f50` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns how a published site is walked and found: the navigation tree, site search, the redirect that keeps an old link alive after a slug change, the not-found page and the sitemap. Publishing and access rules are `04-public-sites-and-wikis.md`; embeds are `10-embeds-and-cross-origin.md`.

Read in the tree before writing:

- No site, page-slug, redirect or sitemap table exists in `packages/db/src/schema.ts`. These entries are `[ ]` new with migration placeholders.
- `packages/core/src/curriculum/authoring/sanitize.ts` holds the single CSP and `<meta>` allow-list a self-contained published packet may carry (`PACKET_CSP` with `default-src 'none'`), which constrains what a published page may include.
- `apps/web/next.config.ts` holds the app's security headers, and the published site is a separate route surface from the app.
- `packages/core/src/a11y/wcag.ts` is the accessibility checker a published page must pass.
- `../research/logseq-inventory-06-publishing-export.md` covers published-site navigation and export as a comparison only; nothing from it is adopted as a requirement.

### NAV-001 Navigation is a tree the owner orders, not the page tree by accident

- **Parent / sub-features:** root of 14.11. Children NAV-002 (search), NAV-003 (redirects).
- **What it does:** A published site has its own navigation tree, which the owner orders and names, and it is separate from the internal page tree so a page can be moved without changing the public menu.
- **Rules and edge cases:**
  - 1. A navigation item points at a published page, an external URL or a group of items, and nothing else.
  - 2. Order is explicit, drag or numeric, and stored, not inferred from a title or a creation date.
  - 3. An item pointing at an unpublished page is hidden on the public site and flagged in the editor, rather than 404ing.
  - 4. A group is at most two levels deep, because a deeper menu is a symptom rather than a feature.
  - 5. The tree is per site and per language: an Arabic site can order its menu independently of the English one.
  - 6. A navigation label defaults to the page title and can be overridden, so a long title does not break the menu.
  - 7. A cycle is impossible by construction: an item cannot contain itself, and a test asserts the check.
  - 8. Removing a page from the site removes its item, and the editor shows what was removed rather than silently dropping it.
  - 9. The public menu renders as a list of links in the document order the owner set, so a keyboard user follows the same order a sighted user sees.
  - 10. A test builds a tree with a hidden item, a group and a cycle attempt, and asserts the rendered menu and the rejection.
- **Data:** `site_nav_items(id, site_id, parent_id, kind, target, label, position, language)` (`new`), migration number placeholder.
- **API and events:** `GET/PATCH /api/sites/:id/nav` (`new`). Events `site.nav.changed`.
- **UI:** the navigation editor with drag order.
- **Repo placement:** core `packages/core/src/sites/nav.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-003, NAV-003.
- **Acceptance:**
  - [ ] Order is explicit and stored.
  - [ ] An unpublished target is hidden and flagged.
  - [ ] Depth is capped at two and a deeper attempt is refused.
  - [ ] A cycle is refused.
  - [ ] An Arabic menu can differ from the English one.
  - [ ] Menu order equals document order for a keyboard user.
- **Test plan:** a tree-render test; a cycle test; a hidden-item test; a two-language order test.
- **Sources:** our design.
- **Baseline:** `[ ]` no site or navigation table exists.
- **Arabic and RTL:** The menu mirrors; item labels keep their own direction and a mixed label renders per its marks.

### NAV-002 Site search covers published pages only, and says what it searched

- **Parent / sub-features:** NAV-001. Children NAV-002.1 (index), NAV-002.2 (result).
- **What it does:** A published site can offer search over its published pages, the result page says what was searched, and a page that is unpublished disappears from results on the next publish.
- **Rules and edge cases:**
  - 1. The index contains published pages only, and an unpublished page is removed at publish time, not at a later sweep.
  - 2. A page behind an access rule is indexed only if the searcher could open it; the result is filtered per requester, never by trusting a cached index alone.
  - 3. Search matches the page title and body text, and the result shows a snippet with the matched words highlighted.
  - 4. A search with no results says so and offers the navigation, not an empty page.
  - 5. The result page states the scope: this site only.
  - 6. Arabic text is matched with its own normalization rules, and a search without diacritics finds a word with them, which is stated.
  - 7. A query shorter than a stated length is refused with a message rather than scanning everything.
  - 8. The index is built at publish and rebuilt when a page changes, and the site's last-indexed time is shown in the editor.
  - 9. Search is off by default for a small site and offered when the page count passes a stated number, so a five-page site does not ship a search box.
  - 10. A test indexes a fixture site, searches an Arabic word with and without diacritics, and asserts both the hit and the exclusion of an unpublished page.
- **Data:** a site search index (`new`), built from published page content.
- **API and events:** `GET /api/sites/:id/search?q=` (`new`). Events `site.index.rebuilt`.
- **UI:** the search box and the results page.
- **Repo placement:** core `packages/core/src/sites/search.ts` (`new`), tests (`new`).
- **Dependencies:** NAV-001, SIT-004, PUB-022.
- **Acceptance:**
  - [ ] Unpublished pages are absent from results immediately after publish.
  - [ ] A page behind an access rule is filtered per requester.
  - [ ] The result page states the scope.
  - [ ] Arabic diacritics do not prevent a match, and the rule is stated.
  - [ ] A short query is refused.
  - [ ] Search is off by default below the stated page count.
- **Test plan:** a publish-then-search test; an access-filter test; an Arabic diacritics test; a short-query test.
- **Sources:** our design.
- **Baseline:** `[ ]` no site search exists.
- **Arabic and RTL:** This is a first-class case: the fixture is Arabic, and the result snippet keeps the page's direction.

### NAV-003 A slug change leaves a redirect, and old links keep working

- **Parent / sub-features:** NAV-001. Children NAV-003.1 (chain), NAV-003.2 (expiry).
- **What it does:** Changing a published page's slug creates a redirect from the old path, so a link someone shared still lands on the page, and a chain of renames collapses to one hop.
- **Rules and edge cases:**
  - 1. The redirect is created at rename time, not left to the owner to remember.
  - 2. A second rename of the same page updates the existing redirect target instead of adding a second hop, so the chain stays one hop.
  - 3. A redirect is a 301 for a permanent move, and the choice is not offered to the owner because a published rename is permanent.
  - 4. A page that is unpublished leaves a stated page rather than a redirect, because redirecting to a page that does not exist is worse than saying so.
  - 5. A redirect that would create a loop is refused, and the refusal names both paths.
  - 6. A redirect list is visible in the site settings, and an owner can see and delete an entry.
  - 7. A redirect is scoped to the site, so two sites can use the same old path independently.
  - 8. A custom domain change does not break the redirect, because it is stored as a site-relative path.
  - 9. A test renames a page twice and asserts one redirect with the final target and a single hop.
  - 10. A request to an old path returns the redirect with no body beyond the location, so a crawler follows it without duplicating content.
- **Data:** `site_redirects(site_id, from_path, to_path, created_at, reason)` (`new`).
- **API and events:** `GET/DELETE /api/sites/:id/redirects` (`new`). Events `site.redirect.created`.
- **UI:** the redirects list in site settings.
- **Repo placement:** core `packages/core/src/sites/redirects.ts` (`new`), tests (`new`).
- **Dependencies:** NAV-001, SIT-002, SDO-001.
- **Acceptance:**
  - [ ] A rename creates a redirect automatically.
  - [ ] A second rename keeps one hop.
  - [ ] A loop is refused with both paths named.
  - [ ] An unpublished page does not redirect.
  - [ ] The list is visible and deletable.
- **Test plan:** a double-rename test; a loop test; a custom-domain test; a response-header test.
- **Sources:** our design.
- **Baseline:** `[ ]` no redirect table exists.
- **Arabic and RTL:** Paths are ASCII slugs; a page titled in Arabic has a slug chosen by the owner and the redirect follows it.

### NAV-004 The not-found page belongs to the site, not to the platform

- **Parent / sub-features:** NAV-001. Children NAV-004.1 (content), NAV-004.2 (status).
- **What it does:** A missing path on a published site shows a page the owner can write, with the site's navigation, and it returns a real 404 status so a crawler does not index it.
- **Rules and edge cases:**
  - 1. The owner can write the text of the page; the default text is short and in the site's language.
  - 2. The status is 404, not 200, because a soft 404 pollutes search results.
  - 3. The page carries the site navigation, so a visitor can leave the dead end.
  - 4. A page that exists but is not published returns the same 404, so an unpublished page cannot be discovered by a different status.
  - 5. A page behind an access rule that the visitor cannot satisfy also returns 404, not 403, for the same reason (PUB-022).
  - 6. The page is not indexed, through the same rule as the rest of the site's private surface.
  - 7. The owner can preview it without publishing anything else.
  - 8. A test asserts the status code for a missing path, an unpublished page and a forbidden page are all 404 with the same body.
  - 9. The page never shows an internal path, a stack trace or a platform name.
  - 10. The page's text is part of the site export and import (XAR-002).
- **Data:** a per-site not-found page row (`new`).
- **API and events:** part of the site routes. Events none.
- **UI:** the not-found editor in site settings.
- **Repo placement:** the published site route (`new`), tests (`new`).
- **Dependencies:** NAV-001, PUB-022, SIT-002.
- **Acceptance:**
  - [ ] The status is 404 for a missing path.
  - [ ] An unpublished and a forbidden page return the same 404 body.
  - [ ] The owner can edit the text.
  - [ ] The navigation appears on it.
  - [ ] No internal detail appears.
- **Test plan:** a three-case status and body test; an editor test; an export test.
- **Sources:** our design; the indistinguishable-response rule is PUB-022.
- **Baseline:** `[ ]` no site not-found page exists.
- **Arabic and RTL:** The page renders in the site's language and direction; the default text is translated.

### NAV-005 A sitemap and robots rules the owner can see

- **Parent / sub-features:** NAV-001. Children NAV-005.1 (sitemap), NAV-005.2 (robots).
- **What it does:** A published site serves a sitemap of its published pages and a robots rule that keeps private surfaces out, and the owner can see both.
- **Rules and edge cases:**
  - 1. The sitemap lists published pages only, with their last-modified time, and is regenerated at publish.
  - 2. A page behind an access rule is not in the sitemap.
  - 3. A site with search turned off still excludes the search path, so the rule does not depend on a setting.
  - 4. The robots rule disallows the private surfaces by path and does not rely on a meta tag alone, because a crawler may not fetch the page.
  - 5. The owner can turn indexing off for the whole site, and then the sitemap is not served and the robots rule disallows everything; the UI states the effect.
  - 6. The sitemap URL is stated in the robots rule, so the two cannot drift.
  - 7. A custom domain does not change the sitemap's URLs, because they are built from the domain currently serving the site (SDO-001).
  - 8. A test asserts an unpublished page is absent from the sitemap and a forbidden page is absent from it too.
  - 9. The sitemap is valid XML and a test parses it rather than comparing strings.
  - 10. Both files are part of the site export, so a site moved elsewhere keeps its rules.
- **Data:** generated from published pages.
- **API and events:** `/sitemap.xml` and `/robots.txt` on the published host (`new`). Events `site.indexing.changed`.
- **UI:** the indexing settings with a preview of both files.
- **Repo placement:** the published site route (`new`), tests (`new`).
- **Dependencies:** NAV-004, SDO-001, SIT-002.
- **Acceptance:**
  - [ ] The sitemap lists published pages only.
  - [ ] A forbidden page is absent from both files.
  - [ ] The robots rule states the sitemap URL.
  - [ ] Turning indexing off disallows everything and stops serving the sitemap.
  - [ ] The XML is parsed in a test, not string-compared.
- **Test plan:** a sitemap membership test; an XML parse test; an indexing-off test; a custom-domain URL test.
- **Sources:** our design.
- **Baseline:** `[ ]` no sitemap or robots handling exists.
- **Arabic and RTL:** URLs are ASCII; page titles in the sitemap keep their script, and the XML is UTF-8.
