# 14.19 Preview links for an unpublished site

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns showing an unpublished site to someone before it goes live: a preview link that renders the site as a visitor would see it, without publishing it and without giving the reviewer any access to the workspace. Publishing is `04-public-sites-and-wikis.md` (SIT-001); access modes are SIT-002; indexing and previews are SIT-006; the per-link grant mechanism is `12-per-link-grants.md` (LNK-001).

Read in the tree before writing:

- No site, page or link table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- `04-public-sites-and-wikis.md` SIT-001's publish sheet renders a preview for the owner inside the app; that is the owner's own view, and it does not let anyone else see the unpublished site. This file is the shareable version of that preview.
- `12-per-link-grants.md` LNK-001 defines a per-link expiring grant with a password and revocation; a preview link is that mechanism applied to an unpublished site, and this file states only what differs.
- `apps/web/next.config.ts` sets the security headers; a preview page carries the same set.

### PVW-001 A preview link shows the site as a visitor would see it, and it is not a publish

- **Parent / sub-features:** root of 14.19. Children PVW-002 (expiry and revocation), PVW-003 (what a preview never does).
- **What it does:** The owner can create a link that opens the unpublished site rendered exactly as a visitor would see it after publishing, while the site itself stays unpublished to everyone else.
- **Rules and edge cases:**
  - 1. The preview renders the same page tree, theme and assets the publish would produce (SIT-001, SIT-004), so a reviewer is looking at the real thing, not a mock.
  - 2. The site stays unpublished: the public URL answers as before, and only the preview link renders anything.
  - 3. The preview carries a stated banner marking it as a preview, so a reviewer cannot mistake it for the live site or share it onward believing it is public.
  - 4. The preview link is a token link, not a guessable path, and it never exposes the workspace's own URL structure or page ids.
  - 5. Interactive parts that would write, such as a form, render but refuse to submit in preview with a stated reason, because a preview must not create data.
  - 6. Search and indexing are off: the preview sets noindex and is excluded from every sitemap and share preview (SIT-006).
  - 7. The owner sees who created the link and when, and how many times it was opened, so a forwarded link is visible.
  - 8. A test opens a preview link and asserts the rendered page tree matches what the publish would produce.
  - 9. A test asserts the public URL is unchanged and that a form submission in preview is refused with a stated reason.
  - 10. A test asserts the preview page carries noindex and the app's security headers.
- **Data:** `site_preview_links(id, site_id, token_hash, created_by, created_at, expires_at, revoked_at, open_count)` (`new`), migration number placeholder.
- **API and events:** `POST /api/sites/:id/preview-links` (`new`). Events `site.preview.opened`.
- **UI:** the preview-link row in the publish sheet and the banner on the preview page.
- **Repo placement:** core `packages/core/src/sites/preview.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-004, SIT-006, LNK-001.
- **Acceptance:**
  - [ ] The preview matches what publishing would render.
  - [ ] The public URL is unchanged.
  - [ ] The preview is bannered as a preview.
  - [ ] Submissions are refused with a stated reason.
  - [ ] The page sets noindex and the app's headers.
- **Test plan:** a render-parity test; a public-unchanged test; a submit-refusal test; a header test.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview link exists.
- **Arabic and RTL:** The banner is translated; the previewed pages keep the site's own language and direction.

### PVW-002 A preview link expires, can be revoked, and states both before it is shared

- **Parent / sub-features:** PVW-001. Children PVW-002.1 (expiry), PVW-002.2 (revocation).
- **What it does:** Every preview link has a stated expiry the owner chooses within a maximum, and the owner can revoke it at any time, with the date and the revoke action visible before the link is sent.
- **Rules and edge cases:**
  - 1. The owner picks the expiry from stated choices, up to a stated maximum, and the link row shows the exact date it stops working.
  - 2. An expired link answers with a stated page that says the preview has ended and names who created it, never a raw error.
  - 3. Revoking works immediately, and the revoked page states that the link was revoked rather than pretending the site never existed.
  - 4. A new link can be created at any time; links are independent, so revoking one does not affect another.
  - 5. The publish sheet warns when a link is close to expiry, so a review cycle is not cut short silently.
  - 6. Publishing the site does not extend a preview link; the link keeps its own expiry and keeps rendering the preview, banner included, until it ends.
  - 7. A test lets a link expire and asserts the ended page renders with the creator's name.
  - 8. A test revokes a link and asserts the revoked page renders immediately.
  - 9. A test publishes the site and asserts the link still renders the bannered preview until its own expiry.
- **Data:** the link row's expiry and revocation fields (PVW-001).
- **API and events:** `POST /api/sites/:id/preview-links/:id/revoke` (`new`). Events `site.preview.revoked`, `site.preview.expired`.
- **UI:** the link row with its date and revoke action, and the expiry warning.
- **Repo placement:** core `packages/core/src/sites/preview.ts` (`new`), tests (`new`).
- **Dependencies:** PVW-001, LNK-001, SIT-001.
- **Acceptance:**
  - [ ] The expiry is chosen, capped and shown before sharing.
  - [ ] An expired link shows a stated ended page with the creator named.
  - [ ] Revocation is immediate and shows a stated page.
  - [ ] Links are independent.
  - [ ] Publishing does not extend a link.
- **Test plan:** an expiry test; a revocation test; an independence test; a publish test.
- **Sources:** our design.
- **Baseline:** `[ ]` no expiry state exists.
- **Arabic and RTL:** The ended and revoked pages are translated; dates use the locale's format.

### PVW-003 A preview never becomes a back door to the workspace

- **Parent / sub-features:** PVW-001. Children PVW-003.1 (scope), PVW-003.2 (no editing).
- **What it does:** A preview link grants exactly one thing: viewing the unpublished site. It grants no workspace access, no editing, no list of pages beyond the site, and no way to find the real publish URL.
- **Rules and edge cases:**
  - 1. The link opens the preview and nothing else; every other workspace URL asked for with the same token is refused with a 404, the same as a missing page (ERR-001).
  - 2. The preview renders the site's own pages only; a page outside the site's include list (SIT-001) is not reachable through the preview even by id.
  - 3. The preview page carries no editing affordance and no link into the workspace, because a reviewer's browser must not become a workspace session.
  - 4. Comments or feedback on the preview are not collected through the preview itself; the reviewer replies through whatever channel the owner used to share the link, and the preview says so in one line.
  - 5. The token is stored hashed, appears in no log line and no analytics event property, and the open count is the only telemetry kept (PVW-001).
  - 6. A test asks for a workspace URL with the preview token and asserts a 404.
  - 7. A test asks for a page outside the include list and asserts a 404.
  - 8. A test asserts the token appears in no log line or analytics property.
- **Data:** none new.
- **API and events:** part of the preview route. Events `site.preview.scope_refused`.
- **UI:** the preview page's one-line feedback note.
- **Repo placement:** core `packages/core/src/sites/preview.ts` (`new`), tests (`new`).
- **Dependencies:** PVW-001, SIT-001, SIT-002, ERR-001.
- **Acceptance:**
  - [ ] The link grants view only, and everything else is a 404.
  - [ ] Pages outside the include list are unreachable.
  - [ ] No editing affordance and no workspace link.
  - [ ] The token is hashed, unlogged and untracked beyond the open count.
- **Test plan:** a workspace-URL test; an outside-page test; a token-leak grep over logs.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview route exists.
- **Arabic and RTL:** The note is translated; the pages keep their own direction.
