# 05.40 Relation properties and graph edges

**Status:** reachable - `packages/core/src/knowledge-graph/edges.ts` exists and the import graph reaches it; `packages/core/tests/edges.test.ts` imports it; not driven in a browser.

Relation properties on pages (lane 04) and note links (lane 05) both connect notes. This file says how they map to graph edges, so the graph neither doubles nor misses connections.

Research: `../research/notion-inventory-03-templates.md`, `../research/anytype-inventory-02-queries-collections-views-graph.md` (relations as links), `../research/obsidian-inventory-04-graph.md` (graph edges). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- note_links at `packages/db/src/schema.ts:61` holds edges; relations are not yet edges.

### KNW-530 [ ] Edge kinds

- **Parent / sub-features:** parent KNW-530. Children .1 link, .2 relation, .3 embed.
- **What it does:** Every graph edge has a kind: link, relation or embed.
- **Rules and edge cases:**
  1. A link comes from text, a relation from a property, an embed from an embedded block.
  2. Edge kind is shown on hover and filterable.
  3. A relation edge carries the property name.
  4. Two kinds between the same pair stay two edges.
  5. Edge counts per kind show in the graph panel.
  6. Removing the source removes its edge.
  7. Kinds are a closed list.
  8. New kinds need an entry and a test.
- **Data:** `note_links.kind` check list adds `relation`. New migration, number assigned at implementation.
- **API and events:** `GET /api/graph`.
- **UI:** a kind filter.
- **Repo placement:** `packages/core/src/knowledge-graph/edges.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Kinds stay separate.
  - [ ] Kind is filterable.
  - [ ] List is closed.
- **Test plan:** edge kind tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our mapping.
- **Baseline:** [x] rules 1, 3, 4, 5, 6, 7 and 8 in `packages/core/src/knowledge-graph/edges.ts`: `EDGE_KINDS` is the closed list, the kind is part of an edge identity so two kinds between one pair stay two edges and a duplicate of a kind collapses, a relation edge carries its property name and a link or embed carries none, `countByKind` returns a zero for every kind so the panel never shows a gap, `withoutSource` removes what a source wrote, and `edgeLabelKeys` makes a new kind without a label a test failure. Labels are in the lane A4 catalog in EN and AR. [ ] rule 2 (kind on hover and the filter control itself) is not built. [ ] the `note_links.kind` check list and its migration are not added.
- **Arabic and RTL:** Labels are translated.

### KNW-531 [ ] Relation to edge sync

- **Parent / sub-features:** parent KNW-530. Children .1 create, .2 update, .3 delete.
- **What it does:** Relation edits update edges in the same transaction.
- **Rules and edge cases:**
  1. Setting a relation creates one edge per target.
  2. Clearing it deletes those edges.
  3. Changing targets diffs and applies only changes.
  4. A two way relation creates the reverse edge as virtual, not stored.
  5. Failure rolls back both.
  6. Relation to a trashed page keeps the edge dimmed.
  7. Purge removes the edge.
  8. Sync is idempotent.
- **Data:** none new.
- **API and events:** server side.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge-graph/relation-sync.ts` (new).
- **Dependencies:** KNW-530.
- **Acceptance:**
  - [ ] One transaction.
  - [ ] Idempotent.
  - [ ] Reverse edge is virtual.
- **Test plan:** sync tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our mapping.
- **Baseline:** [x] rules 1, 2, 3, 4 and 8 in `packages/core/src/knowledge-graph/relation-sync.ts`: `relationEdges` writes one stored edge per target and none for an empty relation, `diffRelationEdges` returns only the adds and removes between what a relation had and what it should have, a two-way relation reverse edge is virtual and never enters the diff, and diffing the same list twice returns nothing to do. `markTrashedTargets` dims rather than drops an edge to a trashed page. [ ] rule 5 (one transaction on the server) is not wired. [ ] rules 6 and 7 (the dimmed state and the purge path) need the panel and the purge route.
- **Arabic and RTL:** No directional content.

### KNW-532 [ ] Backlinks from relations

- **Parent / sub-features:** parent KNW-530. Children .1 panel, .2 group, .3 count.
- **What it does:** Relations show in the backlinks panel.
- **Rules and edge cases:**
  1. Backlinks group by kind with a count per group.
  2. Relation backlinks show the property name.
  3. The default shows links first, then relations.
  4. Duplicate sources across kinds are listed once per kind.
  5. Counts match the graph.
  6. Hidden notes are excluded.
  7. The panel can filter by kind.
  8. Empty groups are hidden.
- **Data:** none.
- **API and events:** `GET /api/notes/[id]/backlinks`.
- **UI:** grouped backlinks.
- **Repo placement:** `apps/web/src/components/knowledge/Backlinks.tsx`.
- **Dependencies:** KNW-530.
- **Acceptance:**
  - [ ] Counts match graph.
  - [ ] Groups by kind.
  - [ ] Hidden excluded.
- **Test plan:** backlink tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our mapping.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Groups mirror.

### KNW-533 [ ] Graph display of relations

- **Parent / sub-features:** parent KNW-530. Children .1 style, .2 toggle, .3 weight.
- **What it does:** Relation edges look different from links.
- **Rules and edge cases:**
  1. Relation edges are dashed and links solid.
  2. A toggle hides each kind.
  3. Weight counts all kinds between a pair.
  4. The legend names each style.
  5. Style does not rely on color alone.
  6. Reduced motion disables animation.
  7. Edge labels show only on hover.
  8. Settings persist per graph view.
- **Data:** none.
- **API and events:** none.
- **UI:** edge styles.
- **Repo placement:** `apps/web/src/components/knowledge/GraphEdges.tsx`.
- **Dependencies:** KNW-530.
- **Acceptance:**
  - [ ] Not color alone.
  - [ ] Legend present.
  - [ ] Reduced motion respected.
- **Test plan:** visual tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our mapping.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Legend mirrors.

### KNW-534 [ ] Edge rules for import

- **Parent / sub-features:** parent KNW-530. Children .1 map, .2 dedupe, .3 report.
- **What it does:** Imports map foreign relations to edges consistently.
- **Rules and edge cases:**
  1. Imported relations become relation edges, links become link edges.
  2. Duplicates by kind, source and target are dropped.
  3. Unmapped relations are reported, not guessed.
  4. The report counts created, skipped and failed edges.
  5. Import is dry run first.
  6. Edges to missing targets are not created.
  7. A failure rolls back the batch.
  8. Counts are exact.
- **Data:** none.
- **API and events:** import routes.
- **UI:** import report.
- **Repo placement:** `packages/core/src/knowledge-graph/import-edges.ts`.
- **Dependencies:** KNW-530.
- **Acceptance:**
  - [ ] Dry run first.
  - [ ] No guessing.
  - [ ] Counts exact.
- **Test plan:** import tests.
- **Sources:** `../research/anytype-inventory-02-queries-collections-views-graph.md` (behavior only); our mapping.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report is translated.
