# 05.32 Tag and graph bridges

How tags and links work together: tags as hub nodes in the graph, tag pages, tag co-occurrence, and turning tags into links and back. PGS-360 to 365 own tag management; KNW-081 and KNW-361 own graph filters and groups. This file owns the bridge rules.

Research: `../research/obsidian-inventory-04-graph.md` (tags in graph), `../research/logseq-inventory-03-journals-graph-search.md` (tags as pages), `../research/capacities-inventory-02-linking-graph-dates.md` (tags and graph). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Tags are text on notes. The graph draws note links only; tags do not appear in it.

### KNW-460 [ ] Tags as graph nodes

- **Parent / sub-features:** parent KNW-460. Children .1 option, .2 style, .3 counts.
- **What it does:** An option draws each tag as a node linked to its pages.
- **Rules and edge cases:**
  1. Tag nodes are off by default and turned on in display options.
  2. A tag node has a distinct shape and a label with the tag name and count.
  3. Edges connect a tag node to every page that uses it, up to 200 edges per tag, then a stub.
  4. Nested tags connect to their parent tag node.
  5. Tag nodes count toward the node cap of the graph.
  6. A tag node click opens the tag search (PGS-021).
  7. A tag with a count of 1 is hidden unless Show single use tags is on.
  8. Tag node color follows the tag color.
- **Data:** none; derived.
- **API and events:** graph query with `includeTags`.
- **UI:** a tag display option.
- **Repo placement:** `packages/core/src/knowledge-graph/tag-nodes.ts` (new).
- **Dependencies:** KNW-360, PGS-360.
- **Acceptance:**
  - [ ] Off by default.
  - [ ] 200 edge cap.
  - [ ] Single use tags hidden.
- **Test plan:** graph fixtures with tags.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` (behavior only); our bridge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels isolate bidi.

### KNW-461 [ ] Tag co-occurrence

- **Parent / sub-features:** parent KNW-460. Children .1 matrix, .2 pairs, .3 threshold.
- **What it does:** A report shows which tags are used together.
- **Rules and edge cases:**
  1. Co-occurrence counts pages holding both tags.
  2. The report lists the top 50 pairs by count and by lift.
  3. Lift is the pair count divided by the product of both tag counts over the page total, shown with 2 decimals.
  4. A pair needs at least 3 pages to be listed.
  5. Each pair has an open action to the search with both tags.
  6. The report excludes archived pages by default.
  7. Suggestions to merge appear for tags with lift over 5 and nearly equal names.
  8. The report exports as CSV.
- **Data:** none; computed.
- **API and events:** `GET /api/tags/cooccurrence`.
- **UI:** a report.
- **Repo placement:** `packages/core/src/tags/cooccurrence.ts` (new).
- **Dependencies:** KNW-460.
- **Acceptance:**
  - [ ] Pairs need 3 pages.
  - [ ] Lift has 2 decimals.
  - [ ] Archived excluded by default.
- **Test plan:** lift fixtures.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` (behavior only); our bridge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV has a byte order mark.

### KNW-462 [ ] Tag pages

- **Parent / sub-features:** parent KNW-460. Children .1 create, .2 body, .3 list.
- **What it does:** A tag can have a page that describes it and lists its pages.
- **Rules and edge cases:**
  1. A tag page is created on request and is a normal page linked to the tag.
  2. The page body is free text above an automatic list of pages with the tag.
  3. The list shows 50 pages with a Load more action and sorts by updated.
  4. A tag page is archived when the tag is deleted.
  5. Renaming a tag renames the tag page title if it still matches the old name.
  6. The list section cannot be edited and is marked automatic.
  7. A tag page appears in the graph as the tag node.
  8. A tag can have only one page.
- **Data:** `tags.page_id`. New migration, number assigned at implementation.
- **API and events:** `POST /api/tags/[id]/page`.
- **UI:** a tag page action.
- **Repo placement:** `apps/web/src/components/tags/TagPage.tsx` (new).
- **Dependencies:** KNW-460, PGS-360.
- **Acceptance:**
  - [ ] One page per tag.
  - [ ] List is automatic.
  - [ ] Rename follows.
- **Test plan:** rename test.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` (behavior only); our bridge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Titles keep script.

### KNW-463 [ ] Convert tags to links and back

- **Parent / sub-features:** parent KNW-460. Children .1 to link, .2 to tag, .3 preview.
- **What it does:** A person can turn a tag into page links or the reverse.
- **Rules and edge cases:**
  1. Convert to link replaces inline tag text with a link to the tag page.
  2. Convert to tag replaces a link to a tag page with the inline tag.
  3. A preview shows the count of changes before applying.
  4. Conversion applies only to pages the person can edit and lists skipped pages.
  5. The job is undoable for 10 minutes.
  6. Property tags are not changed by this action.
  7. A converted tag keeps its text.
  8. The job is logged.
- **Data:** none new.
- **API and events:** `POST /api/tags/[id]/convert`; emits `tag.converted`.
- **UI:** a convert dialog.
- **Repo placement:** `packages/core/src/tags/convert.ts` (new).
- **Dependencies:** KNW-460, KNW-462.
- **Acceptance:**
  - [ ] Preview before apply.
  - [ ] Property tags unchanged.
  - [ ] Undo lasts 10 minutes.
- **Test plan:** convert tests.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` (behavior only); our bridge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text is preserved.

### KNW-464 [ ] Tag based groups in the graph

- **Parent / sub-features:** parent KNW-460. Children .1 rule, .2 priority, .3 legend.
- **What it does:** A graph group can be defined by a tag.
- **Rules and edge cases:**
  1. A group rule of kind tag matches pages with the tag or its children.
  2. Priority follows the order of KNW-361.
  3. Matching includes aliases of the tag if the tag has any.
  4. The legend shows the tag and the count.
  5. A group on a deleted tag shows a broken mark.
  6. A group can match any of several tags.
  7. Groups on tags update when a page changes tags within 5 seconds.
  8. Groups on tags are part of presets.
- **Data:** uses `graph_presets.groups_json`.
- **API and events:** part of preset route.
- **UI:** a tag rule in groups.
- **Repo placement:** `packages/core/src/knowledge-graph/tag-groups.ts` (new).
- **Dependencies:** KNW-460, KNW-361.
- **Acceptance:**
  - [ ] Children match.
  - [ ] Broken tags are marked.
  - [ ] Updates within 5 seconds.
- **Test plan:** rule tests.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` (behavior only); our bridge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Legend mirrors.

### KNW-465 [ ] Tag suggestions from links

- **Parent / sub-features:** parent KNW-460. Children .1 signal, .2 accept, .3 limits.
- **What it does:** A page can get tag suggestions from the tags of the pages it links to.
- **Rules and edge cases:**
  1. A suggestion is a tag used on at least 2 of the page's linked pages and not on the page.
  2. Suggestions show up to 5 with the reason such as used on 3 linked pages.
  3. Accept adds the tag in the page tag property.
  4. Dismiss hides the suggestion for the page.
  5. Suggestions are computed locally without a model.
  6. They never include tags the person cannot read.
  7. They are off by default.
  8. A tag over 500 uses is not suggested.
- **Data:** `tag_suggestion_dismissals(page_id, tag_id)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/tag-suggestions`.
- **UI:** suggestion chips.
- **Repo placement:** `packages/core/src/tags/suggest.ts` (new).
- **Dependencies:** KNW-460.
- **Acceptance:**
  - [ ] Needs 2 linked pages.
  - [ ] Off by default.
  - [ ] Over 500 uses excluded.
- **Test plan:** suggestion fixtures.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` (behavior only); our bridge rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Chips keep script.
