# 14.97 Duplicating a published site

Header: repo read at branch head `68ab76f2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns copying a site's pages, navigation and theme into a new site in the same workspace, so a conference site from last year becomes this year's starting point. Duplicating a whole workspace is `39-duplicating-a-workspace.md` in 15; backing a site up is `42-backing-up-a-published-site.md`; copying a form is FFM-008.

Read in the tree before writing:

- the publishing stack behind `04-public-sites-and-wikis.md` (SIT family) for what a site is made of

### SDU-001 Duplicating a site copies pages, navigation and theme, never its audience-facing state

- **Parent / sub-features:** SIT-001. Children SDU-001.1 (what copies), SDU-001.2 (what never does).
- **What it does:** One action copies a site into a new unpublished site with its pages, nav structure, theme and redirects, named as a copy, ready to edit before anyone can see it.
- **Rules and edge cases:**
  - 1. The copy is always unpublished, whatever the source's state, because a duplicate that goes live on its own is a publishing accident, not a feature.
  - 2. Pages, their blocks, the navigation tree, the theme, the favicon choices and the redirect table copy; the source's changelog (47's family) does not, because the new site's history starts empty.
  - 3. Forms embedded in pages copy as references to the same forms, not as new forms, because a site copy must not fork the response streams; duplicating a form stays FFM-008's separate, deliberate act.
  - 4. The copy gets a fresh slug with a "-copy" suffix the owner edits before publishing, and the source's slug is never reserved or blocked by the copy.
  - 5. Draft pages (41's family) copy as drafts, published pages as published content inside an unpublished site, so no editorial state silently upgrades.
  - 6. Analytics, search-index entries and link previews do not copy; the new site earns its own from its own publish date.
  - 7. The copy records its source in the site's own history ("copied from <site> on <date>"), because a year later nobody remembers which site was the original.
  - 8. A site the member cannot edit cannot be duplicated by them, per the workspace's permission rules; duplication is an edit-power act.
  - 9. Duplicating a site with unpublished changes asks which version to copy: the published state or the working state, with the published state preselected.
  - 10. The action is one click plus the naming dialog; there is no copy options panel, because every option we considered turned out to be a way to surprise someone.
- **Data:** new rows for the site's pages and settings through the existing site tables; a `copied_from` note in the site history (`new` field within the existing history storage, [ ] verify the history storage shape before adding).
- **API and events:** a duplicate-site mutation (`new`); a `site.duplicated` event naming source and destination.
- **UI:** Duplicate under the site menu, the naming dialog, then the new site's editor in unpublished state.
- **Repo placement:** the copy routine next to the site publishing code (`new` module); reuses the block-copy path from FFM-008's family where the shapes allow.
- **Dependencies:** SIT family; FFM-008 for the form-copy boundary; 41 for draft state; 47 for the changelog exclusion.
- **Acceptance:**
  - [ ] The copy is unpublished with pages, nav, theme and redirects, and nothing audience-facing.
  - [ ] Forms copy as references; the changelog and analytics do not copy.
  - [ ] The source is recorded in the copy's history.
- **Test plan:** a copy-content test; a no-audience-state test; a form-reference test; a draft-preservation test.
- **Sources:** our design; the workspace-duplication rules in 15 informed the copy boundary.
- **Baseline:** [ ] verify the site history storage before placing the `copied_from` note.
- **Arabic and RTL:** the "-copy" suffix localizes ("نسخة") and lands on the correct side of the slug's display form.

### SDU-002 A duplicated site's pages keep working links inside the copy

- **Parent / sub-features:** SDU-001.
- **What it does:** Links between the site's own pages are rewritten to point inside the copy, while links to anywhere else stay untouched.
- **Rules and edge cases:**
  - 1. An internal link whose target page is in the copy is rewritten to the copy's page; one whose target was left out (a draft the owner excluded later) is flagged in the new site's page list, because a silently broken link ships 404s.
  - 2. External links and links to other sites in the workspace are never rewritten, because guessing intent there rewrites meaning.
  - 3. Anchor links within a page are preserved as-is.
  - 4. The rewrite happens at copy time and its result is stored plainly; there is no live link indirection layer to debug later.
- **Data:** none new; the rewritten links are stored in the copied pages.
- **API and events:** none.
- **UI:** the new site's page list flags pages with a link that lost its target.
- **Repo placement:** the rewrite inside the copy routine (`new`).
- **Dependencies:** SDU-001; the broken-link checker of 40 for the flag rendering.
- **Acceptance:**
  - [ ] Internal links rewrite into the copy; external links are untouched.
  - [ ] A lost target is flagged, not silently broken.
- **Test plan:** a rewrite test; an external-link preservation test; a lost-target flag test.
- **Sources:** our design.
- **Baseline:** [ ] verify how internal links are stored (path vs page id) before choosing the rewrite key.
- **Arabic and RTL:** the flag text is localized; links themselves are never translated.
