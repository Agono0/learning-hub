# 14.17 Error pages and maintenance on a published site

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a visitor sees on a published site when the page is missing, when the site is unpublished, and when the app itself is unavailable: the error pages, the maintenance state, and what is cached versus what is refused. Publishing and unpublishing are `04-public-sites-and-wikis.md` (SIT-001, SIT-005); indexing and referrers are SIT-006; assets are SIT-004.

Read in the tree before writing:

- `apps/web/next.config.ts` sets the security headers for the app, including `X-Frame-Options: DENY` and `frame-ancestors 'none'`, asserted by `apps/web/tests/security-headers.test.ts`; a published site's error pages have to carry the same headers rather than being served bare.
- `04-public-sites-and-wikis.md` SIT-005 states the unpublish and cache rules, including link rotation; this file states the visitor-facing result rather than restating the cache mechanics.
- `apps/worker/src/` holds the background work and has no maintenance-state concept, so a maintenance flag is `[ ]` new.
- No site, page or redirect table exists in `packages/db/src/schema.ts`.

### ERR-001 A missing page says so, and a deleted page does not become a 200

- **Parent / sub-features:** root of 14.17. Children ERR-002 (unpublished), ERR-003 (maintenance).
- **What it does:** A published site answers a missing page with a stated not-found page and the right status, so a visitor and a crawler both learn the page is gone.
- **Rules and edge cases:**
  - 1. A missing page returns a 404 status with a page that names the site, links to its root, and states that the page is not available.
  - 2. A page removed from the include list (SIT-001) is missing, not a redirect to the root, unless the owner set a redirect (the redirect surface is `11-site-navigation-search-and-redirects.md`, NAV-001).
  - 3. The not-found page carries the same security headers the app asserts, and no indexable content.
  - 4. The not-found page never lists other pages of the site, because a 404 that enumerates a private tree is a disclosure.
  - 5. A page that exists but that the visitor cannot read returns the same 404 rather than a 403, so a private page's existence is not confirmed (SIT-002's access modes are enforced before this decision).
  - 6. The status code is correct for each case, which a test asserts for missing, unpublished and forbidden pages separately.
  - 7. The page's text is the site's own language, not the app's, and the site's theme applies.
  - 8. A test requests a missing page and asserts a 404 with the site's not-found page and the app's headers.
  - 9. A test requests a private page as an anonymous visitor and asserts a 404, not a 403.
  - 10. A test asserts the not-found page lists no other page titles.
- **Data:** none new.
- **API and events:** the published route's 404 path (`new`). Events `site.page.missing`.
- **UI:** the not-found page, themed by the site.
- **Repo placement:** the published route and its error components (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-002, SIT-004, NAV-001.
- **Acceptance:**
  - [ ] A missing page returns 404 with a site-branded page.
  - [ ] A forbidden page returns the same 404, never a 403.
  - [ ] The page carries the app's security headers.
  - [ ] The page enumerates no other pages.
  - [ ] Status codes are asserted per case.
- **Test plan:** a missing-page test; a forbidden-page test; a header test; a no-enumeration test.
- **Sources:** our design; the header set is asserted by `apps/web/tests/security-headers.test.ts`.
- **Baseline:** `[ ]` no published site surface exists.
- **Arabic and RTL:** The not-found page is translated into the site's language and mirrors.

### ERR-002 An unpublished site tells visitors it is unavailable and nothing else

- **Parent / sub-features:** ERR-001. Children ERR-002.1 (status), ERR-002.2 (no residue).
- **What it does:** When a site is unpublished, every URL under it answers with a stated unavailable page, the right status, and no trace of the content that used to be there.
- **Rules and edge cases:**
  - 1. The status is 404 for a site that was unpublished and 410 is not used, so a crawler treats it as gone in the same way as a missing page; the choice is stated in one line on the unpublish confirmation.
  - 2. The page names the site's title only, and never a page title, a page count or a date of last publication.
  - 3. Cached copies are invalidated per SIT-005, and the page sets no long cache so a re-published site is visible immediately.
  - 4. A share preview for the URL shows the unavailable page, not the old title and description (SIT-006).
  - 5. Assets under the site's path answer the same way, so an image URL does not leak that the site existed.
  - 6. A custom domain that was pointed at the site keeps answering the unavailable page rather than falling through to another site's content (SDO-001's verification state is separate from this).
  - 7. A test unpublishes and asserts the site root, a deep page and an asset URL all answer the same unavailable page.
  - 8. A test asserts no page title appears in the response body.
  - 9. A test re-publishes and asserts the site is visible without a cache purge.
- **Data:** the site's published state (SIT-001's site row).
- **API and events:** the published route's unpublished path (`new`). Events `site.unpublished.served`.
- **UI:** the unavailable page and the unpublish confirmation's status line.
- **Repo placement:** the published route (`new`), tests (`new`).
- **Dependencies:** ERR-001, SIT-005, SIT-006, SDO-001.
- **Acceptance:**
  - [ ] The status is stated and consistent for root, deep page and asset.
  - [ ] No page title, count or date appears.
  - [ ] No long cache is set.
  - [ ] Share preview shows the unavailable page.
  - [ ] Re-publishing is visible without a purge.
- **Test plan:** a three-URL test; a no-title test; a cache-header test; a re-publish test.
- **Sources:** our design.
- **Baseline:** `[ ]` no unpublished path exists.
- **Arabic and RTL:** The unavailable page is translated into the site's language and mirrors.

### ERR-003 Maintenance is a stated window, and it never looks like deletion

- **Parent / sub-features:** ERR-001. Children ERR-003.1 (window), ERR-003.2 (what stays up).
- **What it does:** When the hosted service needs maintenance, published sites answer with a maintenance page that states when service returns, distinct from the not-found and unavailable pages, so a visitor does not conclude the site is gone.
- **Rules and edge cases:**
  - 1. The maintenance state is set per deployment and carries a stated return time that the page shows in the visitor's own clock.
  - 2. The status is 503 with a `Retry-After` header matching the stated return time, so a crawler treats it as temporary.
  - 3. The page is served from the same static path as the error pages, so it works when the application server is down.
  - 4. The maintenance page states that content is not lost, in the visitor's language, because the difference between maintenance and deletion is the whole point of having a separate page.
  - 5. Published sites that are fully static continue to serve their pages during maintenance, and only the parts that need the server answer with the maintenance page; the rule is stated so nobody assumes a total outage.
  - 6. Ending maintenance is one switch, and the page stops being served on the next request rather than after a cache window.
  - 7. A test turns maintenance on and asserts 503 with `Retry-After` and the return time rendered in a stated timezone.
  - 8. A test asserts a static page still serves during maintenance.
  - 9. A test ends maintenance and asserts the site answers normally on the next request.
- **Data:** a maintenance state with a return time (`new`).
- **API and events:** internal only. Events `maintenance.started`, `maintenance.ended`.
- **UI:** the maintenance page, and an internal switch.
- **Repo placement:** the static error path (`new`), tests (`new`).
- **Dependencies:** ERR-001, ERR-002, OPS-002.
- **Acceptance:**
  - [ ] 503 with a matching `Retry-After`.
  - [ ] The return time is shown in the visitor's clock.
  - [ ] The page states content is not lost.
  - [ ] Static pages keep serving.
  - [ ] Ending is immediate.
- **Test plan:** a maintenance-header test; a static-still-serves test; an immediate-end test.
- **Sources:** our design.
- **Baseline:** `[ ]` no maintenance state exists.
- **Arabic and RTL:** The page is translated and mirrors; the return time uses the visitor's locale format.
