# 05.27 Links and sharing rules

What a link reveals to someone who may not have access: titles, previews, backlinks, graph nodes and search. This file states leak rules for the linking features, so no feature shows a person more than they may read.

Research: `../research/notion-inventory-04-sharing.md` (what a link shows without access), `../research/anytype-inventory-03-collaboration-sharing.md` (space privacy), `../research/obsidian-inventory-10-publish.md` (what is hidden when publishing). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The app has a single user model today. Rules here apply when lane 11 permissions land and are written now so linking features are built to them.

### KNW-410 [ ] Link target disclosure

- **Parent / sub-features:** parent KNW-410. Children .1 title, .2 icon, .3 existence.
- **What it does:** A link to an unreadable page shows no title.
- **Rules and edge cases:**
  1. A link to a page the viewer cannot read shows a generic label No access and a lock glyph.
  2. The label never includes the title, the icon, the space or the owner.
  3. A link to a page that does not exist and one with no access look the same to the viewer.
  4. Hover and peek show the same generic label.
  5. Search inside the page text for the title still hides the title of an unreadable target.
  6. Autocomplete never suggests unreadable pages.
  7. Link counts shown to the viewer count only readable links.
  8. A copy of text containing such a link keeps the stored target and shows the label.
- **Data:** none.
- **API and events:** all link resolve routes.
- **UI:** a No access chip.
- **Repo placement:** `packages/core/src/links/disclosure.ts` (new).
- **Dependencies:** lane 11.
- **Acceptance:**
  - [ ] Nothing about the target leaks.
  - [ ] Missing and unreadable look alike.
  - [ ] Autocomplete hides them.
- **Test plan:** leak fixtures per surface.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Label is translated.

### KNW-411 [ ] Backlinks and permissions

- **Parent / sub-features:** parent KNW-410. Children .1 list, .2 count, .3 snippets.
- **What it does:** Backlink lists show only sources the viewer can read.
- **Rules and edge cases:**
  1. The backlinks list excludes unreadable source pages.
  2. The count excludes them too, so the count cannot hint at hidden pages.
  3. A snippet shows only text from readable blocks.
  4. A private block (PGS-292) in a source is never part of a snippet.
  5. A backlink from a page that later becomes unreadable disappears within 60 seconds.
  6. An admin view with a permission to audit links shows all, labelled as admin view.
  7. Public pages show no backlinks at all.
  8. Sorting by count uses the readable count.
- **Data:** none.
- **API and events:** `GET /api/pages/[id]/backlinks`.
- **UI:** a backlinks panel.
- **Repo placement:** `packages/core/src/links/backlink-access.ts` (new).
- **Dependencies:** KNW-410.
- **Acceptance:**
  - [ ] Counts hide unreadable pages.
  - [ ] Private blocks are not in snippets.
  - [ ] Public pages show none.
- **Test plan:** permission matrix test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-412 [ ] Graph and permissions

- **Parent / sub-features:** parent KNW-410. Children .1 nodes, .2 edges, .3 clusters.
- **What it does:** The graph draws only nodes the viewer can read.
- **Rules and edge cases:**
  1. Unreadable nodes are not drawn, and edges to them are not drawn.
  2. A node's degree shown in the info panel counts only drawn edges.
  3. Cluster labels use only readable titles.
  4. Statistics panels count only readable pages for the viewer.
  5. The server filters before sending, never the client after sending.
  6. A graph preset shared by another person applies under the viewer's permissions.
  7. An export of the graph includes only readable nodes.
  8. A change of permission redraws within 60 seconds.
- **Data:** none.
- **API and events:** `POST /api/graph/query`.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge-graph/access.ts` (new).
- **Dependencies:** KNW-410.
- **Acceptance:**
  - [ ] Server filters before sending.
  - [ ] Degrees count drawn edges only.
  - [ ] Exports are filtered.
- **Test plan:** payload inspection test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-413 [ ] Search and permissions for links

- **Parent / sub-features:** parent KNW-410. Children .1 index, .2 results, .3 suggestions.
- **What it does:** Link related search never surfaces unreadable pages.
- **Rules and edge cases:**
  1. Results are filtered by read access before ranking and before counting.
  2. Suggested links, related pages and unlinked mentions use the same filter.
  3. A mention match to an unreadable title is dropped without a trace.
  4. Aggregate numbers such as totals on the health panel are computed per viewer.
  5. A cached result is keyed by viewer permissions or recomputed.
  6. A permission change invalidates cached results for the pages involved within 60 seconds.
  7. Logs never store query text with page titles of other people's private pages.
  8. Result snippets come from readable blocks only.
- **Data:** none.
- **API and events:** all search routes.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/search-access.ts` (new).
- **Dependencies:** KNW-410.
- **Acceptance:**
  - [ ] Filtering precedes counting.
  - [ ] Caches are keyed by permissions.
  - [ ] Invalidation takes 60 seconds.
- **Test plan:** cache key test; invalidation test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-414 [ ] Embeds and live copies across permissions

- **Parent / sub-features:** parent KNW-410. Children .1 live copy, .2 embed, .3 reference.
- **What it does:** Content pulled in by reference follows the viewer's rights, not the author's.
- **Rules and edge cases:**
  1. A live copy of a block shows its content only to those who can read the source.
  2. Others see a No access frame of the same size as a placeholder, with no text.
  3. A page embed shows the page only if the viewer can read it.
  4. A database view embed shows rows the viewer can read.
  5. Exports expand live copies only for readable sources.
  6. Copying a live copy never copies the source text into a place the source's readers do not share.
  7. The author is warned when they insert a live copy of a block with a narrower audience than the page, with the count of people who will not see it.
  8. The warning has a choice to continue, change the audience or make a snapshot.
- **Data:** none.
- **API and events:** part of block render routes.
- **UI:** a No access frame and a warning.
- **Repo placement:** `apps/web/src/components/editor/AudienceWarning.tsx` (new).
- **Dependencies:** KNW-410, KNW-300.
- **Acceptance:**
  - [ ] Frames show no text.
  - [ ] The warning counts people.
  - [ ] Snapshot is offered.
- **Test plan:** render per role test; warning test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Warning is translated.

### KNW-415 [ ] Redirects, renames and leaks

- **Parent / sub-features:** parent KNW-410. Children .1 redirect, .2 rename, .3 history.
- **What it does:** Redirects and renames do not reveal hidden pages.
- **Rules and edge cases:**
  1. A redirect to an unreadable page shows No access with no new title.
  2. Rename jobs skip pages the person cannot edit and never reveal their titles in the report.
  3. The rename report counts skipped pages without listing unreadable ones.
  4. Version history of a title is shown only to those who can read the page.
  5. Alias lists are shown only with the page.
  6. A merge dialog lists only readable candidate pages.
  7. A broken link report omits unreadable sources.
  8. Link event logs are visible only to admins and show ids, not titles.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/redirect-access.ts` (new).
- **Dependencies:** KNW-410, KNW-292.
- **Acceptance:**
  - [ ] Reports omit unreadable titles.
  - [ ] Merge lists readable pages.
  - [ ] Event logs show ids.
- **Test plan:** report leak fixtures.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-416 [ ] Guests and links

- **Parent / sub-features:** parent KNW-410. Children .1 guest view, .2 sidebar, .3 mentions.
- **What it does:** Guests see links only within what is shared to them.
- **Rules and edge cases:**
  1. A guest sees links to shared pages normally and No access for the rest.
  2. A guest's graph shows only shared pages and their links.
  3. A guest cannot use the link autocomplete beyond shared pages.
  4. A guest cannot create links to pages outside what is shared.
  5. A guest's mention picker lists only people in their shared pages.
  6. Backlinks for a guest list only shared sources.
  7. Search for a guest covers shared pages only.
  8. A guest's export covers shared pages only.
- **Data:** none.
- **API and events:** all link routes with a guest check.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/guest-access.ts` (new).
- **Dependencies:** KNW-410, PGS-325.
- **Acceptance:**
  - [ ] Guests cannot link outside shares.
  - [ ] Graph is limited.
  - [ ] Mention picker is limited.
- **Test plan:** guest role test per surface.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our leak rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
