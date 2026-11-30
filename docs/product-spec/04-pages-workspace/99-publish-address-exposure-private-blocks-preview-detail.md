# 04.99 State and error detail for the publish switch, published exposure, private blocks and search and share previews

Per state and per error detail that deepens PGS-290, PGS-291, PGS-292 and PGS-293. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-04-sharing.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-290 to 293 give the main rules; permission, takedown timing, leak and preview image states are not written out.

### PGS-1130 [ ] Publish permission and address

- **Parent / sub-features:** deepens PGS-290. Children .1 rules, .2 states, .3 errors.
- **What it does:** Publishing needs the right to share and for a page with children an explicit choice of whether children publish, per PGS-290 rule 1.
- **Rules and edge cases:**
  1. Publishing needs the right to share and for a page with children an explicit choice of whether children publish, per PGS-290 rule 1.
  2. The address is a random 12 character token path and never contains the title or workspace name, per rule 2.
  3. A custom slug is allowed only with a published site and is unique per site, per rule 3.
  4. A publish without the right is refused naming the right.
  5. A slug collision names the other page only to people who can read it.
  6. The children choice has no default and must be picked.
  7. The address is shown in full once published.
  8. An address is never derived from the page id.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/address.ts` (new).
- **Dependencies:** PGS-290
- **Acceptance:**
  - [ ] Random token.
  - [ ] Children choice explicit.
  - [ ] Slug unique per site.
- **Test plan:** address tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1131 [ ] Off, on again and regenerate

- **Parent / sub-features:** deepens PGS-290. Children .1 rules, .2 states, .3 errors.
- **What it does:** Turning off makes the address return 404 within 60 seconds and it is never reused for another page, per PGS-290 rule 4.
- **Rules and edge cases:**
  1. Turning off makes the address return 404 within 60 seconds and it is never reused for another page, per PGS-290 rule 4.
  2. Turning on again restores the same address unless a new one is asked, per rule 5.
  3. Regenerate invalidates the old address at once and shows the new one, per rule 6.
  4. The dialog says anyone with the address can read and the page is not searchable unless indexing is on, per rule 7.
  5. A published badge shows in the sidebar and header for people with access, per rule 8.
  6. A regenerate asks for confirmation naming the old address end.
  7. A failed off keeps the page published and says so.
  8. A 404 after off has no page details.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/lifecycle.ts` (new).
- **Dependencies:** PGS-290
- **Acceptance:**
  - [ ] 404 within 60 seconds.
  - [ ] Never reused.
  - [ ] Regenerate invalidates at once.
- **Test plan:** lifecycle tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1132 [ ] Visible and hidden content

- **Parent / sub-features:** deepens PGS-291. Children .1 rules, .2 states, .3 errors.
- **What it does:** Body, title, icon and cover are visible and comments, suggestions, history and backlinks never are, per PGS-291 rule 1.
- **Rules and edge cases:**
  1. Body, title, icon and cover are visible and comments, suggestions, history and backlinks never are, per PGS-291 rule 1.
  2. Properties are hidden by default and each can be marked visible, per rule 2.
  3. A person property shows the display name only when visible and never the email, per rule 3.
  4. A mention renders as the display name without a profile link, per rule 8.
  5. The publish dialog lists what will be visible.
  6. A property added after publish is hidden.
  7. A visible property of a removed person shows removed user.
  8. Hidden content never appears in the public HTML source.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/exposure.ts` (new).
- **Dependencies:** PGS-291
- **Acceptance:**
  - [ ] Comments never visible.
  - [ ] Properties opt in.
  - [ ] No email.
- **Test plan:** exposure tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1133 [ ] Links, files and views

- **Parent / sub-features:** deepens PGS-291. Children .1 rules, .2 states, .3 errors.
- **What it does:** A block marked private is omitted with no placeholder, per PGS-291 rule 4.
- **Rules and edge cases:**
  1. A block marked private is omitted with no placeholder, per PGS-291 rule 4.
  2. A link to an unpublished page renders as plain text with no title leak, per rule 5.
  3. An embedded file is served through a public token path and the storage URL is never exposed, per rule 6.
  4. A database view shows only visible properties and rows in its filter, per rule 7.
  5. A file token path stops working when the page is unpublished.
  6. A view with no visible properties shows an empty table with a notice to the publisher.
  7. A link to a published page of the same site works.
  8. A file over the public size limit is not served and shows a note.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/public-content.ts` (new).
- **Dependencies:** PGS-291
- **Acceptance:**
  - [ ] No placeholder for private.
  - [ ] Storage URL hidden.
  - [ ] Rows limited to filter.
- **Test plan:** public content tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1134 [ ] Private block marking

- **Parent / sub-features:** deepens PGS-292. Children .1 rules, .2 states, .3 errors.
- **What it does:** A block is marked private from the block menu and shows a lock glyph for people with edit rights, per PGS-292 rule 1.
- **Rules and edge cases:**
  1. A block is marked private from the block menu and shows a lock glyph for people with edit rights, per PGS-292 rule 1.
  2. A private block hides all its children, per rule 3.
  3. Marking after publish takes effect for visitors within 60 seconds, per rule 4.
  4. The publish dialog shows the count of private blocks, per rule 8.
  5. A page with only private blocks publishes as an empty page with a notice, per rule 7.
  6. The lock glyph has a text label.
  7. Unmarking restores the block on the next render.
  8. A mark on a block without edit rights is refused.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/private-blocks.ts` (new).
- **Dependencies:** PGS-292
- **Acceptance:**
  - [ ] Children hidden.
  - [ ] 60 seconds effect.
  - [ ] Count in dialog.
- **Test plan:** private block tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1135 [ ] Private block outputs and copying

- **Parent / sub-features:** deepens PGS-292. Children .1 rules, .2 states, .3 errors.
- **What it does:** A private block is omitted from the public render, API, RSS and any export from the public address, per PGS-292 rule 2.
- **Rules and edge cases:**
  1. A private block is omitted from the public render, API, RSS and any export from the public address, per PGS-292 rule 2.
  2. A private block cannot be linked from a public page and the link renders as plain text, per rule 5.
  3. Copying a private block keeps the mark in any page and never silently exposes it, per rule 6.
  4. A search inside the public page never matches private text.
  5. A public API request names no hidden field.
  6. A copy into a published page warns that the block stays private.
  7. The public API returns the same omission as the render.
  8. A cache of the public render is cleared on marking.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/private-outputs.ts` (new).
- **Dependencies:** PGS-292
- **Acceptance:**
  - [ ] All outputs omit.
  - [ ] Copy keeps mark.
  - [ ] Cache cleared.
- **Test plan:** private output tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1136 [ ] Indexing and sitemap

- **Parent / sub-features:** deepens PGS-293. Children .1 rules, .2 states, .3 errors.
- **What it does:** Indexing is off by default and the page sends a noindex header and meta tag while off, per PGS-293 rule 1.
- **Rules and edge cases:**
  1. Indexing is off by default and the page sends a noindex header and meta tag while off, per PGS-293 rule 1.
  2. Turning on removes noindex and adds the page to the site sitemap if a site exists, per rule 2.
  3. Turning off sends noindex at once and the sitemap drops the page on next build, per rule 7.
  4. A page without a site has no sitemap entry and the dialog says so.
  5. The header and meta tag always agree.
  6. A sitemap build failure keeps the previous sitemap.
  7. Indexing state is shown in the dialog as text.
  8. A page unpublished is removed from the sitemap.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/indexing.ts` (new).
- **Dependencies:** PGS-293
- **Acceptance:**
  - [ ] Noindex by default.
  - [ ] Off sends noindex at once.
  - [ ] Sitemap on next build.
- **Test plan:** indexing tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1137 [ ] Preview text and image

- **Parent / sub-features:** deepens PGS-293. Children .1 rules, .2 states, .3 errors.
- **What it does:** The preview uses the title, the first 160 characters of visible text and the cover or a default image, per PGS-293 rule 3.
- **Rules and edge cases:**
  1. The preview uses the title, the first 160 characters of visible text and the cover or a default image, per PGS-293 rule 3.
  2. A private block's text never appears in the preview, per rule 4.
  3. The preview title is capped at 70 characters with an ellipsis, per rule 5.
  4. A cover under 600 px wide falls back to the default, per rule 6.
  5. Preview text strips markdown and never includes hidden properties, per rule 8.
  6. A page with no visible text uses the title only.
  7. The default image has a text alternative.
  8. A preview is regenerated within 60 seconds of an edit.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/preview.ts` (new).
- **Dependencies:** PGS-293
- **Acceptance:**
  - [ ] 160 characters.
  - [ ] No private text.
  - [ ] 600 px minimum.
- **Test plan:** preview rule tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our exposure rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
