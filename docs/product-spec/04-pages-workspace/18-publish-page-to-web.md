# 04.18 Publish a page to the web

Making one page readable by anyone with a link: the publish switch, the address, what is exposed, what is hidden, search engine rules, and how a published page is taken down. Permissions are owned by lane 11 and sites by lane 14; this file owns the page level surface and the exact rules shown to the publisher.

Research: `../research/notion-inventory-04-sharing.md` (publish to web behavior), `../research/obsidian-inventory-10-publish.md` (publish selection and hiding), `../research/logseq-inventory-06-publishing-export.md` (static publish). Behavior sources only; no paid host is used.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The repo has no publish route, no public page renderer and no public address table. Every page route needs a signed in session.
- `apps/web/app/notes/[id]/page.tsx` has no share control.

### PGS-290 [ ] Publish switch and published address

- **Parent / sub-features:** parent PGS-290. Children .1 turn on, .2 address, .3 turn off.
- **What it does:** One switch makes a page readable at a public address and one switch takes it down.
- **Rules and edge cases:**
  1. Publishing needs the right to share the page and, for a page with children, an explicit choice of whether children publish too.
  2. The address is a random 12 character token path and never contains the page title or workspace name.
  3. A custom slug is allowed only when the workspace has a published site (lane 14), and a slug is unique per site.
  4. Turning off publish makes the address return a 404 within 60 seconds, and the same address is never reused for another page.
  5. Turning publish on again restores the same address unless the person asks for a new one.
  6. A regenerate address action invalidates the old address at once and shows the new one.
  7. The dialog states in one sentence that anyone with the address can read, and that the page is not searchable unless search indexing is on.
  8. A published page shows a published badge in the sidebar and the header for people with access.
- **Data:** `published_pages(page_id, token, slug, include_children, search_index, published_by, published_at, revoked_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/publish`, `DELETE /api/pages/[id]/publish`; emits `page.published`, `page.unpublished`.
- **UI:** a share dialog tab, a switch, an address field with copy, a badge.
- **Repo placement:** `apps/web/src/components/pages/PublishDialog.tsx` (new), `apps/web/app/p/[token]/page.tsx` (new).
- **Dependencies:** PGS-011, lane 11 share rights.
- **Acceptance:**
  - [ ] The address has no title text.
  - [ ] Off returns 404 within 60 seconds.
  - [ ] A reused address never points to another page.
- **Test plan:** token shape test; revoke timing test; reuse test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The address field stays left to right inside an RTL dialog; the sentence is translated.

### PGS-291 [ ] What a published page exposes and hides

- **Parent / sub-features:** parent PGS-290. Children .1 body, .2 properties, .3 comments, .4 private blocks.
- **What it does:** A fixed rule list says which parts of a page are visible to a public reader.
- **Rules and edge cases:**
  1. The body, title, icon and cover are visible; comments, suggestions, version history and backlinks are never visible.
  2. Properties are hidden by default, and each property can be marked visible in the publish dialog.
  3. A person property shows the display name only when the property is marked visible, and never the email.
  4. A block marked private (PGS-292) is replaced by nothing, with no placeholder, so its presence is not shown.
  5. A link to a page that is not published renders as plain text with no title leak.
  6. An embedded file is served through a public token path, and the file's original storage URL is never exposed.
  7. A database view inside the page shows only the visible properties of its rows, and rows are limited to those in the view filter.
  8. A mention of a person renders as the display name without a profile link.
- **Data:** `published_pages.visible_properties` array. New migration, number assigned at implementation.
- **API and events:** `GET /api/public/pages/[token]`; emits `public.page.viewed` counts only.
- **UI:** a property visibility list in the dialog, a preview as visitor action.
- **Repo placement:** `apps/web/src/lib/public-render.ts` (new).
- **Dependencies:** PGS-290, lane 11.
- **Acceptance:**
  - [ ] Comments never render publicly.
  - [ ] Unpublished link targets leak no title.
  - [ ] Original storage URLs are not exposed.
- **Test plan:** visitor render snapshot test; leak test on links and files.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The preview as visitor action renders in the page direction.

### PGS-292 [ ] Private blocks inside a published page

- **Parent / sub-features:** parent PGS-290. Children .1 mark, .2 render, .3 export.
- **What it does:** A person can mark single blocks private so they never leave the app when the page is published.
- **Rules and edge cases:**
  1. A block is marked private from the block menu and shows a lock glyph for people with edit rights.
  2. A private block is omitted from the public render, the public API, the public RSS and any export made from the public address.
  3. A private block that contains child blocks hides all its children.
  4. Marking a block private after publish takes effect for visitors within 60 seconds.
  5. A private block cannot be linked from a public page; the link renders as plain text.
  6. Copying a private block into a non published page keeps the mark; into a published page keeps the mark too, never silently exposing it.
  7. A page with only private blocks publishes as an empty page with a notice to the publisher.
  8. A count of private blocks shows in the publish dialog.
- **Data:** `blocks.private` boolean. New migration, number assigned at implementation.
- **API and events:** block patch field `private`; emits `block.private.changed`.
- **UI:** a lock glyph, a block menu item, a dialog count.
- **Repo placement:** `apps/web/src/components/pages/PrivateBlock.tsx` (new).
- **Dependencies:** PGS-291.
- **Acceptance:**
  - [ ] A private block never reaches the public render.
  - [ ] Children are hidden too.
  - [ ] A copy keeps the mark.
- **Test plan:** render omission test; copy test; timing test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The lock glyph is on the leading side and mirrors.

### PGS-293 [ ] Search engine and share preview rules

- **Parent / sub-features:** parent PGS-290. Children .1 indexing, .2 preview, .3 robots.
- **What it does:** A published page tells search engines and link previews only what the publisher chose.
- **Rules and edge cases:**
  1. Search indexing is off by default, and the page sends a noindex robots header and meta tag while off.
  2. Turning indexing on removes noindex and adds the page to the sitemap of the workspace site, if one exists.
  3. The share preview uses the page title, the first 160 characters of visible text and the cover; if none, a plain default image.
  4. A private block's text never appears in the preview text.
  5. The preview title is capped at 70 characters with an ellipsis.
  6. The preview image must be at least 600 px wide to be used; smaller covers fall back to the default.
  7. A page that turns indexing off again sends noindex at once, and the sitemap drops it on its next build.
  8. Preview text strips markdown and never includes the text of properties that are hidden.
- **Data:** uses `published_pages.search_index`.
- **API and events:** response headers on `/p/[token]`.
- **UI:** an indexing toggle with a one line warning, a preview card in the dialog.
- **Repo placement:** `apps/web/src/lib/public-meta.ts` (new).
- **Dependencies:** PGS-290, PGS-291.
- **Acceptance:**
  - [ ] noindex while off.
  - [ ] Preview text excludes private blocks.
  - [ ] Small covers fall back.
- **Test plan:** header test; preview text test; cover size test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Preview text keeps its direction through the dir attribute and a lang attribute from the page language.

### PGS-294 [ ] Published page reader features

- **Parent / sub-features:** parent PGS-290. Children .1 theme, .2 print, .3 copy link.
- **What it does:** A public visitor can read, change light or dark, print and copy a link to a heading.
- **Rules and edge cases:**
  1. The reader follows the visitor system theme and has a toggle that is remembered in a cookie-less local setting.
  2. A visitor can copy a link to any heading, and the link scrolls to it.
  3. Print uses the print layout (PGS-109) and hides the toggle and the footer.
  4. The reader has no editing affordances and no login prompt except a small footer link when the workspace enables it.
  5. A visitor cannot see which other pages exist; the sidebar tree is hidden unless the page is part of a published site.
  6. The reader loads without any account cookie and sets no tracking cookie.
  7. Text size follows the browser zoom and the visitor can use a keyboard to navigate headings.
  8. A visitor can report a page with a form that goes to the workspace owners, rate limited to 3 reports per hour per address.
- **Data:** `page_reports(page_id, reason, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/public/pages/[token]/report`; emits `public.page.reported`.
- **UI:** a reader layout, a theme toggle, a report link.
- **Repo placement:** `apps/web/src/components/public/Reader.tsx` (new).
- **Dependencies:** PGS-290, PGS-109.
- **Acceptance:**
  - [ ] No tracking cookie is set.
  - [ ] Report is rate limited.
  - [ ] Print hides chrome.
- **Test plan:** cookie test; rate limit test; print test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The reader mirrors in RTL, headings anchor links are on the leading side.

### PGS-295 [ ] Take down and expiry

- **Parent / sub-features:** parent PGS-290. Children .1 unpublish, .2 expiry date, .3 abuse removal.
- **What it does:** A published page can be taken down at once, expire on a date, or be removed by an administrator.
- **Rules and edge cases:**
  1. An optional expiry date unpublishes the page at 00:00 in the workspace timezone on that date.
  2. A reminder is sent to the publisher 3 days before expiry, once.
  3. An administrator can unpublish any page, and the publisher is told who did it and when.
  4. A removed page shows a neutral gone message and no title.
  5. Deleting a page unpublishes it before it goes to trash.
  6. Restoring a page from trash does not republish it; the publisher must publish again.
  7. Changing page owner does not change the published state.
  8. A takedown is logged with actor, reason and time in the audit log.
- **Data:** `published_pages.expires_at`, `published_pages.revoked_by`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/publish` with `{expiresAt}`; emits `page.publish.expired`.
- **UI:** an expiry date field, a gone message.
- **Repo placement:** `apps/web/src/lib/publish-expiry.ts` (new).
- **Dependencies:** PGS-290.
- **Acceptance:**
  - [ ] A trashed page is unpublished first.
  - [ ] Restore does not republish.
  - [ ] Expiry reminder is sent once.
- **Test plan:** expiry test with a fake clock; restore test; reminder test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The date field uses the user calendar and digit setting; the gone message is translated.
