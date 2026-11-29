# 61.4 Page link graph, local graph and orphans (PLANNED, PR-B)

Header: rules read on branch `feat/links-graph` at `13612dd2614bb5d9f17b19a8b7c1621f7b4b4f09` in `packages/core/src/pages/link-graph.ts`. Nothing is on main, so the baseline is `[ ]`. Product target: KNW-010, KNW-080 to KNW-087 (graph view, local graph, orphans) and KNW-312 (orphan definition).

### OBX-204 Page link graph, local graph and orphans

- **Status:** branch only. Three pure functions exist at `13612dd`; no route and no screen read them.
- **Parent / sub-features:** OBX. Parent OBX-201 (the rows this graph is built from). Children: none.
- **What it does:** Turns the page link rows into a graph of pages, gives the neighbourhood of one page to a depth, and lists the pages that nothing links to and that link nowhere. It is the data half of a graph view; drawing it is a separate entry.
- **Rules and edge cases:**
  1. Nodes are live pages in one workspace. A page that is soft-deleted, or in another workspace, is not a node, even when a link points at it.
  2. Edges are resolved links between two different pages. A link with no target page (unresolved or ambiguous) is not an edge. A link from a page to itself is skipped, so a same-page fragment link never becomes a self edge.
  3. One edge per ordered pair. Repeated links from A to B collapse into one edge whose weight is the number of individual links behind it, so an embed and a link from the same page to the same page count two.
  4. Direction is kept. A to B and B to A are two edges with their own weights; the graph is directed data even when a view draws it undirected.
  5. Degree is the number of collapsed edges that touch the node, in plus out, so it counts distinct neighbours on each side, not individual links.
  6. Order is stable. Edges sort by source id then target id, and nodes sort by id, so two runs on the same data produce the same arrays and a diff is meaningful.
  7. Local graph. `localGraph` takes a centre and a depth, clamps the depth to 1 through 5, and walks outwards following edges in both directions. A centre that is not a node returns an empty graph rather than a single node.
  8. Local graph, edge rule. It keeps every edge whose two ends are both in the reached set, so an edge between two neighbours of the centre appears even when neither hop used it. The view must not present that edge as a path through the centre.
  9. Orphans. `orphanPages` returns nodes whose degree is zero: no resolved incoming link and no resolved outgoing link. A page that only links to an unresolved title has degree zero and counts as an orphan.
  10. No limits. Neither function caps node or edge count. A workspace with thousands of pages builds the whole graph in one pass, which is a performance item for the route, not a rule here.
  11. What the graph is not. `apps/web/app/graph` and `/api/graph` are the learning knowledge graph of notes, ideas, skills and cards (`apps/web/src/server/handlers/graph/route.ts` header), and they do not read `workspace_page_links`. The page graph has no screen.
- **Data:** no new table. It reads `workspace_pages` and the rows from `workspace_page_links` described in OBX-201.
- **API and events:** none. A planned route would return `{ nodes, edges }` for a workspace and a second one would take a page id and a depth; neither exists.
- **UI:** none. KNW-080 to KNW-087 own the view, its filters, its layout and its local graph mode.
- **Repo placement:** `packages/core/src/pages/link-graph.ts` (`buildLinkGraph`, `localGraph`, `orphanPages`), exported from `packages/core/src/pages/index.ts`; test `packages/core/tests/obsidian-links.test.ts`; the rows come from `packages/db/src/repos/page-links.ts`.
- **Dependencies:** OBX-201 (rows and resolution), OBX-202 (embeds count as links), KNW-080 (graph data contract), KNW-085, KNW-087.
- **Acceptance:**
  - [ ] Two links from A to B produce one edge with weight 2 and a degree of 1 for each of A and B.
  - [ ] A link to a deleted page or another workspace produces no node and no edge.
  - [ ] A same-page fragment link produces no self edge.
  - [ ] A page with one link to an unresolved title is listed as an orphan.
  - [ ] `localGraph` with depth 0 or 9 clamps to 1 and 5.
  - [ ] `localGraph` on an unknown id returns empty nodes and edges.
  - [ ] Two runs on the same data return identical arrays.
- **Test plan:** the branch test covers the graph, a local graph and the orphan list in one case. Add: the clamp cases, the unknown centre, a deleted target, and a weight test with an embed plus a link.
- **Sources:** `packages/core/src/pages/link-graph.ts` on `feat/links-graph` (read, whole file); `packages/core/tests/obsidian-links.test.ts` test names (read); `apps/web/src/server/handlers/graph/route.ts` (read); `apps/web/app/graph/page.tsx` lines 190 to 205 (read).
- **Baseline:** [ ] on main. No page graph module exists; `packages/core/src/pages/` on main holds `daily`, `links`, `operations`, `slug`, `tree`, `types` and `validation`.
- **Arabic and RTL:** node labels are page titles shown as stored, so an Arabic title renders in its own direction with `dir="auto"` (proposal, matching `ui/Markdown.tsx`). Sorting is by id, not by title, so an Arabic title never changes the order of the arrays. Title comparison for orphans is not involved: degree is computed from rows only.
