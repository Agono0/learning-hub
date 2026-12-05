# 05.10 Graph algorithms and insights

**Status:** reachable - `apps/web/app/graph/page.tsx` exists and the import graph reaches it; `packages/core/tests/insight-export.test.ts` imports it; not driven in a browser.

What the app computes over the link graph beyond drawing it: metrics, communities, paths, bridges, learning paths and the insight cards that surface them. KNW-080 owns the graph data contract, KNW-081 to KNW-094 the graph view, KNW-103 to KNW-112 the constellation and knowledge space, KNW-160 the link analytics report. This file specifies the computations and their outputs.

Research: `../research/obsidian-inventory-04-graph.md` (graph display and local graph), `../research/capacities-inventory-02-linking-graph-dates.md` (object graph surfaces), `../research/anytype-inventory-02-queries-collections-views-graph.md` (graph and relation views), `../research/logseq-inventory-03-journals-graph-search.md` (graph and journal structure). Behavior sources only; no vendor algorithm or threshold is adopted.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/core/src/knowledge-graph/traversal.ts` exports `computeOptimalLearningPath`, `identifyCurriculumBottlenecks` and `suggestCrossDomainSyntheses`, with `LearningPathStep`, `OptimalLearningPath`, `CurriculumBottleneck` and `CrossDomainSynthesis` types. These are learning path functions over a prerequisite graph.
- `packages/core/src/knowledge-graph/content.ts`, `schema-distillation.ts` and `spatial-constellation.ts` hold the constellation and distillation logic.
- `apps/web/app/graph/page.tsx` renders the graph and `apps/web/src/server/handlers/graph/route.ts` serves it. `note_links` supplies the edges.
- There is no metric computation, no community detection, no path query, no bridge detection and no insight surface.

### KNW-200 [ ] Graph metrics: degree, density and clustering

- **Parent / sub-features:** parent KNW-160. Children KNW-200.1 per node metrics, KNW-200.2 workspace metrics, KNW-200.3 metric definitions.
- **What it does:** The app computes degree, in-degree, out-degree, the workspace density and a local clustering coefficient per node, and shows them in the page information panel and in the analytics report.
- **Rules and edge cases:**
  1. Degree counts distinct neighbours, not links, so two links of different types between the same pages count once, and the link count is shown separately.
  2. Density is links divided by possible links among pages with at least one link, and the report states the formula in one line because density means different things in different tools.
  3. The clustering coefficient is computed over undirected neighbours and is shown to two decimals, with a tooltip that says what a high value means in plain words.
  4. Metrics are computed from resolved links only, and unresolved links are counted in a separate row.
  5. A node with fewer than two neighbours shows a clustering coefficient of "not defined" rather than zero, because zero implies a measurement.
  6. The report states the computed time and marks the numbers stale after the index changes, with a refresh action.
  7. Metrics respect access: a shared page shows metrics computed over the pages the viewer can read, and the report says the numbers are scoped.
- **Data:** `graph_metrics(page_id, degree, in_degree, out_degree, clustering, computed_at)` and `workspace_metrics(workspace_id, nodes, edges, density, computed_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/graph/metrics?pageId=`, `GET /api/graph/metrics/workspace`; emits `graph.metrics.computed`.
- **UI:** a metrics block in the page information panel, a workspace metrics section in the report, a definition tooltip, and a stale marker.
- **Repo placement:** `packages/core/src/knowledge-graph/metrics.ts` (new), handler `apps/web/src/server/handlers/graph/metrics/route.ts` (new), tests `packages/core/tests/graph-metrics.test.ts` (new).
- **Dependencies:** KNW-080, KNW-160, PGS-021.
- **Acceptance:**
  - [ ] Degree counts distinct neighbours and the link count is separate.
  - [ ] The density formula is stated in the report.
  - [ ] A node with one neighbour shows not defined, not zero.
  - [ ] Metrics are scoped to readable pages and say so.
- **Test plan:** fixture graph with 6 nodes and 9 edges; degree dedup test; undefined clustering test; access scoped test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (graph surfaces only); the formulas are standard definitions stated in the report.
- **Baseline:** [ ] no metric computation exists.
- **Arabic and RTL:** Numbers use the interface numerals, decimals keep a Latin separator, and definitions follow the interface language.

### KNW-201 [ ] Community detection and topic clusters

- **Parent / sub-features:** parent KNW-200. Children KNW-201.1 detection, KNW-201.2 cluster naming, KNW-201.3 stability.
- **What it does:** The graph is partitioned into communities of densely linked pages, each cluster gets a name from its most central page or its most common tag, and the cluster is shown as a colour group in the graph and as a list in the report.
- **Rules and edge cases:**
  1. Detection is deterministic for the same graph and the same seed, so a refresh does not shuffle clusters for no reason.
  2. A cluster name is the title of its most central page, and when the user renames that page the cluster name follows on the next computation.
  3. A cluster smaller than three pages is listed as a pair or a singleton group rather than given a name that implies a topic.
  4. A page can be moved to another cluster by hand, and the manual assignment survives recomputation until the user resets it.
  5. Clusters are computed on resolved links only, and an unresolved link never joins two clusters.
  6. A recomputation that changes more than 30 percent of assignments shows a "clusters changed" line with the count, so a person is not confused by a graph that moved overnight.
  7. The graph view's colour groups (KNW-082) can read clusters or user groups, and the switch states which source is active.
- **Data:** `graph_clusters(workspace_id, cluster_id, label, page_ids JSON, computed_at, manual_assignments JSON)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/graph/clusters`, `POST /api/graph/clusters/assign`; emits `graph.clusters.computed`.
- **UI:** a cluster list with sizes, colour groups in the graph, a manual assign action, and a changed line with a count.
- **Repo placement:** `packages/core/src/knowledge-graph/communities.ts` (new), handler `apps/web/src/server/handlers/graph/clusters/route.ts` (new), tests `packages/core/tests/graph-clusters.test.ts` (new).
- **Dependencies:** KNW-200, KNW-082, KNW-050.
- **Acceptance:**
  - [ ] Detection is deterministic for the same graph and seed.
  - [ ] A cluster of fewer than three pages is not given a topic name.
  - [ ] A manual assignment survives recomputation until reset.
  - [ ] A change over 30 percent is stated with a count.
- **Test plan:** determinism test run twice; small cluster test; manual assignment test; change threshold test.
- **Sources:** our design; the community algorithm is standard and is named in the report, with no vendor parameter adopted.
- **Baseline:** [ ] no cluster computation exists; graph colour groups are user-defined only.
- **Arabic and RTL:** Cluster names come from page titles and keep their own direction, the list follows the interface direction, and sizes use the interface numerals.

### KNW-202 [ ] Shortest path between two pages

- **Parent / sub-features:** parent KNW-200. Children KNW-202.1 path query, KNW-202.2 path display, KNW-202.3 no path.
- **What it does:** A person can ask how two pages are connected, and the app returns the shortest chain of links between them, drawn in the graph and listed as steps with the link type of each step.
- **Rules and edge cases:**
  1. The path is computed over undirected links by default, with a visible switch for directed, because a learning path usually follows either direction of a relation.
  2. Each step shows the link type and the direction it was traversed, and a step that used a prereq link is marked so a prerequisite is not read as a plain relation.
  3. The result is the shortest path, and when several paths have the same length the app shows the first two with the choice stated, not a random one.
  4. A path longer than 8 steps is reported as "more than 8 steps apart" with the nearest common neighbour, rather than returning a chain nobody can read.
  5. No path at all returns a clear "not connected" state with the two pages named and an action to look at the local graph of each.
  6. The path is drawn in the graph view as a highlighted chain and the rest of the graph dims, and the highlight clears with Escape.
  7. The query is available from the page menu and from the graph, and it never runs on a graph larger than the stated node cap without asking.
- **Data:** none new; computed on demand.
- **API and events:** `GET /api/graph/path?from=&to=&directed=`; emits `graph.path.computed` with the step count.
- **UI:** a two page picker, a step list with types and directions, a highlighted chain in the graph, and a not connected state.
- **Repo placement:** `packages/core/src/knowledge-graph/paths.ts` (new), handler `apps/web/src/server/handlers/graph/path/route.ts` (new), tests `packages/core/tests/graph-paths.test.ts` (new).
- **Dependencies:** KNW-200, KNW-089, KNW-180.
- **Acceptance:**
  - [ ] Each step shows the link type and the traversal direction.
  - [ ] A path over 8 steps is reported as more than 8 with a common neighbour.
  - [ ] No path returns a named not connected state.
  - [ ] Escape clears the highlight.
- **Test plan:** path fixture with two equal length paths; long path test; disconnected test; directed switch test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` for graph interaction surfaces only.
- **Baseline:** [ ] no path query exists.
- **Arabic and RTL:** The step list follows the interface direction and each step keeps the page title in its own direction. Step counts use the interface numerals.

### KNW-203 [ ] Common neighbours and shared context

- **Parent / sub-features:** parent KNW-200. Children KNW-203.1 common neighbours, KNW-203.2 shared tags, KNW-203.3 suggested bridge.
- **What it does:** For two pages, the app lists the pages that link to both, the tags they share and a suggested bridge: a page that would connect them if it linked to both.
- **Rules and edge cases:**
  1. Common neighbours are listed with their link type to each side, and a neighbour that relates to both with the same type is marked as a strong bridge.
  2. Shared tags are compared after Arabic normalization, so a tag written with diacritics matches one without.
  3. A suggested bridge is a page that links to one side and is linked from the other's cluster, and it is always presented as a suggestion with an accept action that creates the link.
  4. The list is capped at 20 rows with a true count, sorted by the number of shared neighbours.
  5. The surface is available from a page pair, from a link suggestion (KNW-162) and from the graph context menu.
  6. Accepting a bridge suggestion is one undo step and records that the link came from a suggestion, so the suggestion history stays honest.
  7. A pair with no common neighbour shows an empty state naming the two pages, not a zero table.
- **Data:** none new; computed on demand.
- **API and events:** `GET /api/graph/common?from=&to=`; emits `graph.common.computed`.
- **UI:** a common neighbour list with types, a shared tag list, a bridge suggestion with accept, and an empty state.
- **Repo placement:** `packages/core/src/knowledge-graph/common.ts` (new), handler `apps/web/src/server/handlers/graph/common/route.ts` (new), tests `packages/core/tests/graph-common.test.ts` (new).
- **Dependencies:** KNW-200, KNW-162, KNW-031.
- **Acceptance:**
  - [ ] Shared tags match across Arabic diacritics.
  - [ ] A bridge suggestion is a suggestion with an accept action, never an automatic link.
  - [ ] The list is capped at 20 with a true count.
  - [ ] Accepting a bridge is one undo step and records its origin.
- **Test plan:** fixture pair with 3 common neighbours; Arabic tag test; cap test; accept and undo test.
- **Sources:** our design; `../research/obsidian-inventory-04-graph.md` for graph surfaces only.
- **Baseline:** [ ] no common neighbour computation exists.
- **Arabic and RTL:** Page titles and tags keep their own direction, the row follows the interface direction, and counts use the interface numerals.

### KNW-204 [ ] Bridge and bottleneck pages

- **Parent / sub-features:** parent KNW-200. Children KNW-204.1 articulation points, KNW-204.2 bottleneck ranking, KNW-204.3 what to do with the list.
- **What it does:** The report lists pages whose removal would disconnect part of the graph, and pages that sit on many shortest paths between other pages, so a person can see the load bearing notes and the fragile joints.
- **Rules and edge cases:**
  1. A bridge page is one whose removal increases the number of connected components, computed over resolved links, and the report states that definition in one line.
  2. A bottleneck page is ranked by how many shortest paths pass through it, and the rank is shown as a position and a share, not a raw score.
  3. Both lists are capped at 20 with true counts, and each row states the component count or the path share that put it there.
  4. A page that is a bridge only because it is the sole page in a folder is still listed, because the structure is real whatever the cause.
  5. The list offers one action per row: open the page, and for a bridge page, look at its local graph so the two sides are visible.
  6. A graph with fewer than 10 pages shows an empty state saying the computation needs a larger graph, rather than listing every page.
  7. The report never recommends deleting or merging a page; it states the structure and leaves the decision, because a bridge page is often the most important note.
- **Data:** `graph_bridges(workspace_id, page_id, kind, value, computed_at)` where kind is `bridge` or `bottleneck`. New migration, number assigned at implementation.
- **API and events:** `GET /api/graph/bridges`; emits `graph.bridges.computed`.
- **UI:** two lists with the measure that placed each row, a local graph action, and a small graph empty state.
- **Repo placement:** `packages/core/src/knowledge-graph/bridges.ts` (new), handler `apps/web/src/server/handlers/graph/bridges/route.ts` (new), tests `packages/core/tests/graph-bridges.test.ts` (new).
- **Dependencies:** KNW-200, KNW-085, KNW-161.
- **Acceptance:**
  - [ ] The bridge definition is stated in the report.
  - [ ] Each row states the measure that placed it.
  - [ ] A graph under 10 pages shows a stated empty state.
  - [ ] No row recommends deleting or merging a page.
- **Test plan:** fixture with a known articulation point; bottleneck ranking test; small graph test; cap test.
- **Sources:** our design; the definitions are standard and are stated in the report.
- **Baseline:** [ ] no bridge or bottleneck computation exists.
- **Arabic and RTL:** Lists follow the interface direction, page titles keep their own direction, and shares use the interface numerals.

### KNW-205 [ ] Learning path through prerequisites

- **Parent / sub-features:** parent KNW-200. Children KNW-205.1 input, KNW-205.2 output, KNW-205.3 blocked and cyclic input.
- **What it does:** Given a target page and the prereq links between pages, the app returns an ordered path of pages to study, with the reason for each step and the steps that are already mastered skipped.
- **Rules and edge cases:**
  1. The computation uses `computeOptimalLearningPath` from `packages/core/src/knowledge-graph/traversal.ts` and the prereq link type only, so a plain related link never orders a path.
  2. The output lists each step with its page, its position, the prerequisites it satisfies and the estimated effort if a mastery record exists.
  3. A step already mastered (a mastery record at or above the threshold in `MASTERY_THRESHOLD`) is skipped from the study order and shown in a collapsed "already known" group.
  4. A prerequisite cycle is detected before ordering and reported with the pages in the cycle, and the path is not produced, because an order through a cycle is arbitrary.
  5. A target with no prerequisite links returns a single step and says the page has no recorded prerequisites, rather than pretending a path exists.
  6. The path is a proposal: it is not written to the study plan until the user accepts it, and accepting it creates plan items that are ordinary plan entries.
  7. The computation states the number of pages it considered, so a person can tell a short path on a small graph from a short path on a large one.
- **Data:** reuse `note_links` with type `prereq` and the mastery records used by the constellation; no new table for the path itself.
- **API and events:** `GET /api/graph/learning-path?targetId=`; emits `graph.learning_path.computed` with the step count.
- **UI:** a path list with reasons, an already known group, a cycle error with the pages named, and an accept action that creates plan items.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (exists, extended with the path surface), handler `apps/web/src/server/handlers/graph/learning-path/route.ts` (new), tests `packages/core/tests/learning-path.test.ts` (new).
- **Dependencies:** KNW-103, KNW-180, PGS-030.
- **Acceptance:**
  - [ ] Only prereq links order the path.
  - [ ] A mastered step is skipped and shown in the already known group.
  - [ ] A cycle is reported and no path is produced.
  - [ ] A path becomes plan items only after acceptance.
- **Test plan:** path fixture with 6 pages and 8 prereq links; cycle fixture; mastery skip test; acceptance creates plan items test.
- **Sources:** `../research/logseq-inventory-03-journals-graph-search.md` for graph structure only; the ordering logic is the repo function, not a vendor algorithm.
- **Baseline:** [~] `computeOptimalLearningPath` exists in `traversal.ts`; there is no route, no accept action and no plan link.
- **Arabic and RTL:** Step titles keep their own direction, the ordered list runs top to bottom in both directions, and step numbers use the interface numerals.

### KNW-206 [ ] Curriculum bottleneck diagnosis

- **Parent / sub-features:** parent KNW-205. Children KNW-206.1 bottleneck input, KNW-206.2 output, KNW-206.3 action from a diagnosis.
- **What it does:** The app identifies the concepts that block the most of a curriculum, using `identifyCurriculumBottlenecks`, and shows each bottleneck with what it blocks and one action to strengthen it.
- **Rules and edge cases:**
  1. A bottleneck is a concept whose prerequisites block more downstream concepts than a stated threshold, and the threshold is named in the report.
  2. Each row shows the concept, the count of concepts it blocks, the count of mastered and unmastered prerequisites above it, and the shortest chain to the target.
  3. The output is computed from prereq links plus mastery records, and a concept with no mastery record is treated as unknown rather than unmastered, and the report says so.
  4. The action per row opens the concept page, starts a review deck for it, or adds it to the plan, and each action states what it will create.
  5. A curriculum with no recorded mastery at all shows the report with an "unknown mastery" note and the structural bottlenecks only.
  6. The report is read only for a viewer without access to the mastery records, and the structural part is still shown.
  7. Two bottlenecks with the same downstream count are ordered by the shorter chain to the target, so the more immediate one comes first.
- **Data:** none new; computed from `note_links` and mastery records.
- **API and events:** `GET /api/graph/bottlenecks?targetId=`; emits `graph.bottlenecks.computed`.
- **UI:** a bottleneck table with counts, an unknown mastery note, three actions per row, and a stated threshold.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (exists, `identifyCurriculumBottlenecks`), handler `apps/web/src/server/handlers/graph/bottlenecks/route.ts` (new), tests `packages/core/tests/bottlenecks.test.ts` (new).
- **Dependencies:** KNW-205, KNW-108, PGS-021.
- **Acceptance:**
  - [ ] The threshold is named in the report.
  - [ ] A concept without a mastery record is treated as unknown, not unmastered.
  - [ ] Each action states what it will create.
  - [ ] Ties are ordered by the shorter chain to the target.
- **Test plan:** fixture with two bottlenecks and a tie; no mastery test; read only test; action creation test.
- **Sources:** the repo function `identifyCurriculumBottlenecks`; no vendor algorithm is adopted.
- **Baseline:** [~] `identifyCurriculumBottlenecks` exists in `traversal.ts`; there is no route and no report.
- **Arabic and RTL:** Concept titles keep their own direction, counts use the interface numerals, and the table follows the interface direction.

### KNW-207 [ ] Cross domain synthesis suggestions

- **Parent / sub-features:** parent KNW-200. Children KNW-207.1 candidate pairs, KNW-207.2 why a pair is suggested, KNW-207.3 accept and dismiss.
- **What it does:** The app suggests pairs of concepts from different areas that share structural neighbours, using `suggestCrossDomainSyntheses`, so a person can see where two subjects might connect.
- **Rules and edge cases:**
  1. A pair is suggested only when the two pages belong to different clusters or different top level folders, so a suggestion is genuinely cross domain.
  2. Each suggestion states the shared neighbours and the link types that connect them, and never a score alone.
  3. The suggestion is never applied automatically; accepting creates a link of type related with a context line the user can edit first.
  4. A dismissed pair is not suggested again for 90 days, and the dismissal is stored per pair with the date.
  5. The list is capped at 10 with a true count, ordered by the number of shared neighbours and then by recency of the pages.
  6. A pair that already links in either direction is excluded, because the connection exists.
  7. The surface states that a suggestion is structural and may be wrong, in one line, because a confident tone about a guess is misleading.
- **Data:** `synthesis_dismissals(workspace_id, from_page_id, to_page_id, dismissed_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/graph/syntheses`, `POST /api/graph/syntheses/dismiss`; emits `graph.synthesis.accepted`, `graph.synthesis.dismissed`.
- **UI:** a suggestion list with shared neighbours, an accept action with an editable context, a dismiss action, and a one line caveat.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (exists, `suggestCrossDomainSyntheses`), handler `apps/web/src/server/handlers/graph/syntheses/route.ts` (new), tests `packages/core/tests/syntheses.test.ts` (new).
- **Dependencies:** KNW-201, KNW-162, KNW-181.
- **Acceptance:**
  - [ ] A pair is suggested only across clusters or top level folders.
  - [ ] Each suggestion states its shared neighbours.
  - [ ] A dismissed pair is silent for 90 days.
  - [ ] The surface states that a suggestion may be wrong.
- **Test plan:** cross cluster test; same cluster exclusion test; dismissal expiry with a clock; existing link exclusion test.
- **Sources:** the repo function `suggestCrossDomainSyntheses`; the caveat line is ours.
- **Baseline:** [~] `suggestCrossDomainSyntheses` exists in `traversal.ts`; there is no surface.
- **Arabic and RTL:** Pair titles keep their own direction, the list follows the interface direction, and counts use the interface numerals.

### KNW-208 [ ] Insight cards and where they surface

- **Parent / sub-features:** parent KNW-200. Children KNW-208.1 card types, KNW-208.2 placement, KNW-208.3 dismissal and quiet mode.
- **What it does:** A small set of computed insights appears as cards in the graph sidebar and in the page information panel: a bridge page, a cluster that grew, a pair worth connecting, a page with no links, a broken link to repair.
- **Rules and edge cases:**
  1. The five card types are exactly those listed, each computed from an existing report, and a card never restates a report row without a link to it.
  2. A card appears in the graph sidebar and, for a page specific insight, in that page's information panel, and never as a modal or a toast.
  3. A card carries one action and one dismiss action, and a dismissed card type stays quiet for that page or workspace for 30 days.
  4. Quiet mode turns all insight cards off with one setting and leaves the reports available, so a person can compute without being nudged.
  5. A card is never shown for a page the viewer cannot read, and a workspace with fewer than 10 pages shows no cards at all.
  6. A card states the number behind it (for example "12 links pass through this page"), so it is checkable rather than atmospheric.
  7. Cards are recomputed with the reports and carry the same stale marker, and a stale card shows its timestamp in the card footer.
- **Data:** `insight_dismissals(workspace_id, page_id, card_type, dismissed_at)`; cards themselves are computed. New migration, number assigned at implementation.
- **API and events:** `GET /api/graph/insights`, `POST /api/graph/insights/dismiss`; emits `graph.insight.dismissed`.
- **UI:** insight cards in the graph sidebar and page information panel, one action and one dismiss per card, a quiet mode setting, and a footer timestamp.
- **Repo placement:** `packages/core/src/knowledge-graph/insights.ts` (new), handler `apps/web/src/server/handlers/graph/insights/route.ts` (new), tests `packages/core/tests/insights.test.ts` (new).
- **Dependencies:** KNW-204, KNW-207, KNW-161, KNW-201.
- **Acceptance:**
  - [ ] The five card types are the only ones, and each links to its report.
  - [ ] No insight is delivered as a modal or a toast.
  - [ ] Quiet mode turns cards off and keeps the reports.
  - [ ] Each card states the number behind it.
- **Test plan:** card type test; dismissal expiry; quiet mode test; small workspace test; stale timestamp test.
- **Sources:** our design; `../research/obsidian-inventory-04-graph.md` for graph sidebar surfaces only.
- **Baseline:** [ ] no insight surface exists.
- **Arabic and RTL:** Card text follows the interface language, numbers use the interface numerals, and titles inside a card are isolated.

### KNW-209 [ ] Computation budgets, caching and offline behavior

- **Parent / sub-features:** parent KNW-200. Children KNW-209.1 budgets, KNW-209.2 caching, KNW-209.3 offline and failure.
- **What it does:** Every computation in this file has a budget, a cache with an invalidation rule, and a defined behavior when it is slow, cached, stale or unavailable.
- **Rules and edge cases:**
  1. Budgets are 200 ms for metrics and paths on a graph under 5,000 edges and 2 seconds for communities and bridges, stated as proposals, and each result carries the measured time.
  2. A computation over its budget shows a slow state with cancel, and a cancelled computation leaves the previous cached result with its timestamp.
  3. The cache key includes the graph version, so an index write invalidates every derived result and no stale cluster survives a link change.
  4. Cached results are stored per workspace and served with `computed_at`, and a result older than the graph version is marked stale rather than hidden.
  5. Offline, metrics and paths for the locally available graph are computed locally, and communities and bridges show the last cached result with a not current line.
  6. A failure shows the reason and a retry, never an empty list, because an empty insight list reads as "nothing to see".
  7. A graph over the node cap refuses the heavier computations with the cap and the current node count, and offers the metrics only.
- **Data:** `graph_computation_cache(workspace_id, kind, payload JSON, graph_version, computed_at, took_ms)`. New migration, number assigned at implementation.
- **API and events:** none new beyond the routes above; each returns `{cached, computedAt, graphVersion, tookMs}`.
- **UI:** a slow state with cancel, a stale marker, a not current line offline, a failure with retry, and a cap message with the node count.
- **Repo placement:** `packages/core/src/knowledge-graph/compute-cache.ts` (new), worker `apps/worker/src/graph-compute.ts` (new), tests `packages/core/tests/graph-compute.test.ts` (new).
- **Dependencies:** KNW-200 to KNW-208, PGS-030, PGS-031.
- **Acceptance:**
  - [ ] A cancelled computation leaves the previous cached result with its timestamp.
  - [ ] An index write invalidates every derived result.
  - [ ] A result older than the graph version is marked stale, not hidden.
  - [ ] A graph over the cap refuses heavy computations with the node count.
- **Test plan:** budget test with an artificial delay; invalidation test; offline test with a cached result; cap test.
- **Sources:** our design; budgets are proposals.
- **Baseline:** [ ] no cache and no budget exist.
- **Arabic and RTL:** Times and counts use the interface numerals, state lines follow the interface language, and cached timestamps follow the interface calendar setting.

### KNW-210 [ ] Exporting graph insights

- **Parent / sub-features:** parent KNW-200. Children KNW-210.1 export scope, KNW-210.2 format, KNW-210.3 provenance.
- **What it does:** Metrics, clusters, paths, bridges and insight cards can be exported as CSV or as a Markdown report page, with the graph version and the computed time in the file.
- **Rules and edge cases:**
  1. The export states scope (one page, one cluster, the workspace), the graph version and the computed time in a header, so a report is reproducible.
  2. A path export lists the steps in order with their link types, and a cluster export lists each cluster with its pages and its label.
  3. A CSV export quotes values containing a comma, a quote or a newline, and escapes a title that starts with a formula character.
  4. The Markdown report page is created in a chosen folder with a table per section and a link to every page named, so the report is navigable.
  5. An export over 5,000 rows asks for confirmation with the count and streams the file, and a cancelled export leaves no partial file.
  6. The export never includes a page the viewer cannot read, and the header says the numbers are scoped to readable pages.
  7. A stale cached result is exported with its stale marker and timestamp, never silently refreshed during an export.
- **Data:** none new.
- **API and events:** `GET /api/graph/export?kind=&scope=&format=`; emits `graph.exported` with the row count.
- **UI:** an export control per report, a scope and format choice, a confirmation over 5,000 rows, and a header block in the file.
- **Repo placement:** `packages/core/src/knowledge-graph/insight-export.ts` (new), handler `apps/web/src/server/handlers/graph/export/route.ts` (new), tests `packages/core/tests/insight-export.test.ts` (new).
- **Dependencies:** KNW-209, KNW-168, PGS-106.
- **Acceptance:**
  - [ ] The header carries scope, graph version and computed time.
  - [ ] CSV quotes values with commas, quotes or newlines and escapes formula characters.
  - [ ] A cancelled large export leaves no partial file.
  - [ ] A stale result is exported with its marker.
- **Test plan:** CSV round trip; header content test; cancelled stream; stale export test.
- **Sources:** our design; `../research/capacities-inventory-06-import-export.md` for export surface shape only.
- **Baseline:** [ ] no graph export exists.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark, titles in tables keep their own direction, and the report page follows the interface direction.

### KNW-211 [ ] Graph insights accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children KNW-211.1 lists and tables, KNW-211.2 actions, KNW-211.3 direction.
- **What it does:** Every insight surface has a non-visual equivalent: a list or a table with the same data and the same actions as the graph, labelled regions, announced results, and correct direction and numerals.
- **Rules and edge cases:**
  1. Every computed result is available as a list or a table, and the graph is never the only way to read a result.
  2. A computation in progress is announced as busy, and a completed result is announced once with the row count.
  3. Each report is a labelled region with its own heading, and its table has a caption naming the computation and the graph version.
  4. A row action is a button in the tab order, and a row's accessible name carries the page title, the measure and the action available.
  5. A path list is an ordered list, so a screen reader reads the order without relying on visual position.
  6. A cluster's colour is always paired with its label, and a legend is available wherever clusters are coloured.
  7. Page titles, cluster labels and shared tags keep their own direction inside reports that follow the interface direction, and a mixed row does not reorder punctuation.
  8. Counts, shares, times and versions use the interface numerals, and a decimal keeps a Latin separator so it reads as a number.
  9. At 200 percent zoom a report table scrolls in its container and its actions stay reachable.
- **Data:** none.
- **API and events:** none.
- **UI:** list and table equivalents, labelled regions with captions, announced busy and done states, ordered path lists, and a reflow rule.
- **Repo placement:** `apps/web/src/components/graph/` (new components), tests `apps/web/tests/graph-insights-a11y.test.ts` (new).
- **Dependencies:** KNW-200 to KNW-210, PGS-012.
- **Acceptance:**
  - [ ] Every result is available as a list or a table, not only as a graph.
  - [ ] A completed computation is announced once with the row count.
  - [ ] A path is an ordered list.
  - [ ] A cluster colour is always paired with a label.
- **Test plan:** keyboard script per report; axe run; screen reader announcement check; zoom check; RTL visual check.
- **Sources:** our design; `../research/obsidian-inventory-04-graph.md` for surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; no insight surface exists.
- **Arabic and RTL:** This entry is the direction contract for the file: own-direction titles inside interface-direction reports, and interface numerals for every measure.
