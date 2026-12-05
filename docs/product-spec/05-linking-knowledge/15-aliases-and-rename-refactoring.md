# 05.15 Aliases and rename refactoring

Pages can have other names, and renaming or moving a page must not break links. This file owns aliases, the rename job that rewrites links, and the report. KNW-001 owns the link index.

Research: `../research/obsidian-inventory-06-properties.md` (aliases property), `../research/obsidian-inventory-01-links.md` (updating links on rename), `../research/capacities-inventory-02-linking-graph-dates.md` (renaming objects). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `notes` (line 40) holds one title. Links in `noteLinks` (line 61) point to ids, so a rename does not break stored links, but typed text in other pages is not rewritten.

### KNW-290 [ ] Aliases on a page

- **Parent / sub-features:** parent KNW-290. Children .1 add, .2 limits, .3 clash.
- **What it does:** A page can carry other names that links and search also match.
- **Rules and edge cases:**
  1. A page can hold up to 20 aliases of 1 to 120 characters each.
  2. An alias is compared by the normalized form and cannot equal the normalized title of another page or an alias of another page.
  3. A clash on add shows the page that owns the name with a link to it.
  4. Aliases appear in autocomplete (KNW-281) and in search results with the matched alias shown.
  5. An alias appears in the page header menu and in the properties list as a multi value property.
  6. Removing an alias does not change links that were stored by id.
  7. Typed links by the old alias that are not yet resolved become pending links.
  8. Aliases are shown to everyone who can read the page.
- **Data:** `page_aliases(page_id, alias, normalized)` with unique `normalized` per workspace. New migration, number assigned at implementation.
- **API and events:** `PUT /api/pages/[id]/aliases`; emits `page.aliases.changed`.
- **UI:** an alias editor.
- **Repo placement:** `apps/web/src/components/pages/Aliases.tsx` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] The 21st alias is refused.
  - [ ] A clash names the owner page.
  - [ ] Autocomplete shows aliases.
- **Test plan:** uniqueness test; limit test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our job rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Aliases normalize with the Arabic rules, so two spellings by letter form clash.

### KNW-291 [ ] Rename job

- **Parent / sub-features:** parent KNW-290. Children .1 scan, .2 rewrite, .3 commit.
- **What it does:** Renaming a page can rewrite typed links in other pages in one job.
- **Rules and edge cases:**
  1. The rename dialog shows the count of pages with typed links to the old title and offers update links, on by default.
  2. Typed links that used an alias the person kept are not changed.
  3. Rewrite changes the target text and keeps the alias text of the link as written.
  4. Links stored by id never need rewriting and are not counted.
  5. The job rewrites in batches of 100 pages and commits each batch.
  6. A page that the person cannot edit is skipped and listed, and the link keeps working by id once resolved.
  7. The rename and rewrite are logged as one entry in the activity feed.
  8. A job can be cancelled and the cancelled state keeps the pages already rewritten consistent.
- **Data:** `rename_jobs(id, page_id, old_title, new_title, state, rewritten, skipped)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/rename` with `{title, updateLinks}`; emits `page.renamed`.
- **UI:** a rename dialog with counts.
- **Repo placement:** `packages/core/src/links/rename-job.ts` (new).
- **Dependencies:** KNW-290, KNW-001.
- **Acceptance:**
  - [ ] Counts match rewrites.
  - [ ] Uneditable pages are listed.
  - [ ] Cancel leaves a consistent state.
- **Test plan:** job fixture with 250 pages; cancel test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our job rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting; dialog is translated.

### KNW-292 [ ] Move and merge effect on links

- **Parent / sub-features:** parent KNW-290. Children .1 move, .2 merge, .3 split.
- **What it does:** Moving, merging and splitting pages keep links working.
- **Rules and edge cases:**
  1. A move never changes links because they point by id.
  2. A merge of page A into page B redirects all incoming links of A to B and records A as an alias of B.
  3. A merge asks which title wins and keeps the other as an alias.
  4. Block ids from A are kept in B with a suffix if they clash, and block links are repaired to the new ids.
  5. A split makes a new page from selected blocks and leaves a link in the original at that place.
  6. Links to a block moved by split are repaired to the new page.
  7. A merge is undoable for 10 minutes and the undo restores A with its links.
  8. A redirect is kept for the life of the alias.
- **Data:** `page_redirects(from_page_id, to_page_id, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/merge`, `POST /api/pages/[id]/split`; emits `page.merged`.
- **UI:** a merge dialog, a split action.
- **Repo placement:** `packages/core/src/links/merge.ts` (new).
- **Dependencies:** KNW-290, KNW-291.
- **Acceptance:**
  - [ ] Incoming links redirect.
  - [ ] Clashing block ids get a suffix.
  - [ ] Merge is undoable 10 minutes.
- **Test plan:** merge fixture; block id clash test; undo test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our job rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog text is translated.

### KNW-293 [ ] Redirects and old addresses

- **Parent / sub-features:** parent KNW-290. Children .1 address, .2 chain, .3 removal.
- **What it does:** An old page address keeps working after a merge or a deletion that has a successor.
- **Rules and edge cases:**
  1. A redirect sends the old page id to the new page and keeps the section part of the address.
  2. A chain of redirects is flattened so a request needs one hop.
  3. A redirect loop is refused at write time.
  4. A redirect to a page the person cannot read shows the no access screen with no title.
  5. Redirects are listed on the target page in a settings list with a delete action.
  6. Deleting a redirect makes the old address a 404.
  7. A redirect is not created for a page that is deleted without a successor.
  8. Published addresses never follow redirects; they are separate.
- **Data:** uses `page_redirects`.
- **API and events:** `GET /api/pages/[id]` resolves redirects.
- **UI:** a redirect list.
- **Repo placement:** `packages/core/src/links/redirects.ts` (new).
- **Dependencies:** KNW-292.
- **Acceptance:**
  - [ ] Chains flatten.
  - [ ] Loops are refused.
  - [ ] Published addresses do not follow.
- **Test plan:** chain test; loop test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our job rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-294 [ ] Broken link report

- **Parent / sub-features:** parent KNW-290. Children .1 detect, .2 fix, .3 ignore.
- **What it does:** A page and a workspace can list broken links with fix choices.
- **Rules and edge cases:**
  1. A broken link is a typed link whose target page does not exist or is in the trash past the window.
  2. The report lists the source page, the link text and the reason.
  3. A fix action offers: create the page, choose another page, or remove the link and keep the text.
  4. Ignore hides one finding and is remembered per link.
  5. The report counts findings per page and sorts by count.
  6. The scan runs on demand and after a rename or delete job, and finishes within 60 seconds for 10000 pages or says it is still running.
  7. The report never lists links the person cannot read.
  8. The report is exportable as CSV.
- **Data:** `link_findings(workspace_id, source_page_id, link_text, reason, ignored_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/links/scan`, `GET /api/links/findings`; emits `links.scanned`.
- **UI:** a findings list.
- **Repo placement:** `apps/web/src/components/links/BrokenLinks.tsx` (new).
- **Dependencies:** KNW-001, KNW-290.
- **Acceptance:**
  - [ ] Fix offers three choices.
  - [ ] Ignore is remembered.
  - [ ] Unreadable links are hidden.
- **Test plan:** scan fixture; ignore test; permission test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our job rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark.

### KNW-295 [ ] Title uniqueness policy

- **Parent / sub-features:** parent KNW-290. Children .1 scope, .2 duplicate, .3 override.
- **What it does:** A workspace setting decides whether two pages may share a title.
- **Rules and edge cases:**
  1. The setting has two values: unique per space and allowed.
  2. Under unique per space a second page with the same normalized title in a space gets a numeric suffix such as 2.
  3. The suffix is a visible part of the title and can be edited.
  4. Under allowed, a typed link to a duplicated title opens a chooser of the matching pages.
  5. Switching from allowed to unique does not rename existing pages and lists the duplicates for review.
  6. Daily pages and templates are exempt from uniqueness.
  7. A title with only the suffix differing is shown as a possible duplicate in the list.
  8. The default is unique per space.
- **Data:** `workspaces.title_policy`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/workspaces/[id]/settings`.
- **UI:** a settings choice and a duplicate list.
- **Repo placement:** `apps/web/src/components/settings/TitlePolicy.tsx` (new).
- **Dependencies:** KNW-290.
- **Acceptance:**
  - [ ] Default is unique per space.
  - [ ] Switch lists duplicates.
  - [ ] Daily pages are exempt.
- **Test plan:** policy test; switch test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our job rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Suffix digits follow the digit setting.
