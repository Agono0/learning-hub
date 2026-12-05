# 14.41 Draft pages and unpublished changes

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the gap between editing and publishing on a site: a page can exist without being public, and a published page can carry edits the public has not seen yet. Publishing is `04-public-sites-and-wikis.md` (SIT-001's family); navigation and the not-found page are `11-site-navigation-search-and-redirects.md`; the link checker is `40-finding-broken-links-on-a-site.md` (BLR-001).

Read in the tree before writing:

- `site_pages(site_id, page_id, position, include_children)` (per SIT's stated shape) holds membership, not state; the draft state rides a `[ ]` new column, migration number placeholder.
- SIT-001's publish sheet is the surface that makes things public; this file's states must render there honestly, stated in DRX-001.
- Search engines and previews (SIT-006) must never see a draft, and DRX-002 pins that.

### DRX-001 A page on a site can be a draft: in the tree, out of the public eye

- **Parent / sub-features:** root of 14.41. Children DRX-002 (what a draft never touches), DRX-003 (unpublished changes to a live page).
- **What it does:** Any site page can be marked draft; drafts appear in the owner's tree with their mark, are absent from every public surface, and publish through the ordinary publish action.
- **Rules and edge cases:**
  - 1. Draft is a per-page state, shown in the owner's tree with a stated mark, and new pages added to a site start as drafts, because an accidental publish is the expensive direction.
  - 2. A draft is absent from the public site: no route answers it, the navigation omits it, the sitemap (NAV-005's family) excludes it, and its URL returns the site's ordinary not-found page, never a "draft exists" hint.
  - 3. Publishing a draft is the ordinary publish action with its confirmation (SIT-001's family); unpublishing returns the page to draft with the public URL dying cleanly into the not-found page.
  - 4. A draft child under a published parent is skipped in navigation and child listings, stated where the tree is edited, so a gap in the menu never puzzles the owner.
  - 5. The publish sheet (SIT-001) shows draft states per page, so a publish run never surprises anyone about what goes live.
  - 6. A test drafts a page and asserts absence from route, navigation and sitemap.
  - 7. A test publishes and unpublishes and asserts the clean transitions.
  - 8. A test asserts the publish sheet's draft marks.
- **Data:** `site_pages.state` (`new` column: draft, published), migration number placeholder.
- **API and events:** part of the site routes. Events `site.page.published`, `site.page.unpublished`.
- **UI:** the tree marks and the publish action.
- **Repo placement:** core `packages/core/src/sites/drafts.ts` (`new`), public renderer (exists, touched), tests (`new`).
- **Dependencies:** SIT-001, NAV-005.
- **Acceptance:**
  - [ ] Drafts marked in the owner tree; new pages start drafted.
  - [ ] No public trace: route, navigation, sitemap.
  - [ ] Publish and unpublish are the ordinary confirmed actions.
  - [ ] Draft children are skipped visibly.
  - [ ] The publish sheet shows states.
- **Test plan:** an absence test; a transition test; a sheet test.
- **Sources:** our design.
- **Baseline:** `[ ]` no draft state exists.
- **Arabic and RTL:** The marks and actions are translated.

### DRX-002 A draft leaks nothing: no preview cards, no indexing, no link-check noise, no embed

- **Parent / sub-features:** DRX-001. Children DRX-002.1 (the leak surfaces), DRX-002.2 (the preview-for-owner exception).
- **What it does:** Every surface that talks to the outside world treats a draft as absent; the single exception is the owner's own preview, which carries a stated banner.
- **Rules and edge cases:**
  - 1. Indexing and preview cards (SIT-006's family) never see a draft: no meta tags, no sitemap entry, no social card, because a search result pointing at tomorrow's page is a promise made early.
  - 2. The link checker (BLR-001) excludes drafts per its own rule, and a published page linking to a draft is reported as linking to an unpublished page, per BLR-002's kind.
  - 3. Embeds (EMB-001's family) of a draft refuse like a missing page, because an iframe is a window and drafts have no windows.
  - 4. The owner's preview of a draft renders the page with a persistent banner saying it is a draft, because a preview that looks published is how drafts get screenshot-shared by mistake.
  - 5. Draft content never appears in site search (NAV's family) results, including the owner's own search on the public surface.
  - 6. A test asserts each surface's draft treatment: meta, link report, embed, search.
  - 7. A test previews and asserts the banner.
- **Data:** the state column (DRX-001).
- **API and events:** part of DRX-001's routes. No new events.
- **UI:** the preview banner.
- **Repo placement:** core `packages/core/src/sites/drafts.ts` (`new`), tests (`new`).
- **Dependencies:** DRX-001, SIT-006, BLR-001, EMB-001.
- **Acceptance:**
  - [ ] No indexing or previews of drafts.
  - [ ] Links to drafts are reported.
  - [ ] Embeds refuse drafts.
  - [ ] Owner preview carries the banner.
  - [ ] Search never returns drafts.
- **Test plan:** a surface-matrix test; a banner test.
- **Sources:** our design.
- **Baseline:** `[ ]` no draft semantics exist.
- **Arabic and RTL:** The banner is translated.

### DRX-003 A published page can carry unpublished changes, and the two versions never mix

- **Parent / sub-features:** DRX-001. Children DRX-003.1 (the working copy), DRX-003.2 (publishing the changes).
- **What it does:** Editing a published page edits a working copy; the public keeps seeing the last published version until the owner publishes the changes, and the owner can always see which pages have pending edits.
- **Rules and edge cases:**
  - 1. The public version is the last published one; edits accumulate in the working copy, and the page's mark in the tree shows pending changes, because "did I publish that fix" should be a glance, not a diff in the head.
  - 2. Publishing changes is the ordinary publish action; the confirmation says the page's public version will be replaced, never implying a merge.
  - 3. Discarding the working copy is an explicit action with a confirm, returning the editor to the published version, because a wrong-turn edit session deserves a clean exit.
  - 4. There is one working copy per page, not per member: a second editor sees the first's pending changes, stated in the editor, because parallel drafts of one page are a merge conflict with extra steps.
  - 5. The version history (SIT's family, where it exists) records publishes, and the working copy is not a version until published, stated in the history view.
  - 6. A test edits a published page and asserts the public version is unchanged until publish.
  - 7. A test discards and asserts the clean return.
  - 8. A test opens the page as a second member and asserts the shared working copy with its note.
- **Data:** the working-copy pointer per page (`new`), migration number placeholder.
- **API and events:** part of the site routes. Events `site.page.changes_published`, `site.page.changes_discarded`.
- **UI:** the pending-changes mark and the discard action.
- **Repo placement:** core `packages/core/src/sites/drafts.ts` (`new`), editor (exists, touched), tests (`new`).
- **Dependencies:** DRX-001, SIT-001.
- **Acceptance:**
  - [ ] Public serves the last published version.
  - [ ] Pending-changes mark in the tree.
  - [ ] Discard is explicit and confirmed.
  - [ ] One shared working copy, stated.
  - [ ] History records publishes only.
- **Test plan:** a separation test; a discard test; a two-member test.
- **Sources:** our design.
- **Baseline:** `[ ]` no working copy exists.
- **Arabic and RTL:** The marks and confirms are translated.
