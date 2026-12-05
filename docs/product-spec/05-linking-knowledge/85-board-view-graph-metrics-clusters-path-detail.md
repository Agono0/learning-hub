# 05.85 State and error detail for board pan and zoom, graph metrics, clusters and shortest path

Per state and per error detail that deepens KNW-069, KNW-200, KNW-201 and KNW-202. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-04-graph.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-069, 200, 201 and 202 give the main rules; zoom limits, density states, cluster manual moves and path ties are not written out.

### KNW-1010 [ ] Zoom limits and pointer anchor

- **Parent / sub-features:** deepens KNW-069. Children .1 rules, .2 states, .3 errors.
- **What it does:** Zoom is limited to 10 to 400 percent, per KNW-069 rule 1.
- **Rules and edge cases:**
  1. Zoom is limited to 10 to 400 percent, per KNW-069 rule 1.
  2. One wheel notch changes zoom by 10 percent with interpolation that settles in under 120 ms.
  3. Zoom keeps the point under the pointer fixed, per rule 2.
  4. Zoom by keyboard anchors on the centre of the view.
  5. A zoom request beyond a limit clamps and shows the limit once in a status line.
  6. Zoom below 35 percent hides node text and shows solid cards, per rule 7.
  7. Crossing the 35 percent line does not move any card.
  8. All zoom limits are proposals and stored as settings.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` board view (new).
- **Dependencies:** KNW-069
- **Acceptance:**
  - [ ] Limits clamp.
  - [ ] Anchor stays.
  - [ ] Text hides below 35.
- **Test plan:** zoom clamp and anchor tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1011 [ ] Fit, saved view and minimap

- **Parent / sub-features:** deepens KNW-069. Children .1 rules, .2 states, .3 errors.
- **What it does:** Fit to content pads by 48 pixels, per KNW-069 rule 3.
- **Rules and edge cases:**
  1. Fit to content pads by 48 pixels, per KNW-069 rule 3.
  2. Fit on an empty board leaves the view at 100 percent on the origin.
  3. A saved view is restored on reopen only if it is under 24 hours old, per rule 4.
  4. An older view opens with fit to content.
  5. The minimap hides below 900 pixels of board width and can be turned off in board settings, per rule 5.
  6. The minimap viewport box can be dragged to pan.
  7. Trackpad pinch zooms and two finger scroll pans, and the two never swap, per rule 6.
  8. In right to left layout the minimap sits on the left edge.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` board view (new).
- **Dependencies:** KNW-069
- **Acceptance:**
  - [ ] Fit pads 48.
  - [ ] Old view discarded.
  - [ ] Minimap hides.
- **Test plan:** fit, restore and minimap tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1012 [ ] Degree and density states

- **Parent / sub-features:** deepens KNW-200. Children .1 rules, .2 states, .3 errors.
- **What it does:** Degree counts distinct neighbours and the link count is shown separately, per KNW-200 rule 1.
- **Rules and edge cases:**
  1. Degree counts distinct neighbours and the link count is shown separately, per KNW-200 rule 1.
  2. Density states its formula in one line, per rule 2.
  3. Density is computed among pages with at least one link.
  4. A graph with fewer than two linked pages shows density as not defined.
  5. Unresolved links are counted in a separate row, per rule 4.
  6. The report states the computed time, per rule 6.
  7. After an index change the numbers are marked stale with a refresh action.
  8. A shared view says the numbers are scoped to readable pages, per rule 7.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-200
- **Acceptance:**
  - [ ] Degree distinct.
  - [ ] Density not defined shown.
  - [ ] Stale marked.
- **Test plan:** metric tests on small graphs.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1013 [ ] Clustering coefficient states

- **Parent / sub-features:** deepens KNW-200. Children .1 rules, .2 states, .3 errors.
- **What it does:** Clustering uses undirected neighbours, per KNW-200 rule 3.
- **Rules and edge cases:**
  1. Clustering uses undirected neighbours, per KNW-200 rule 3.
  2. It is shown to two decimals.
  3. The tooltip explains a high value in plain words.
  4. A node with fewer than two neighbours shows not defined, per rule 5.
  5. A node whose neighbours are all linked shows 1.00.
  6. A refresh recomputes and replaces the stale mark.
  7. A refresh failure keeps the old numbers and shows an error line with retry.
  8. Arabic text uses the locale digits and keeps two decimals.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-200
- **Acceptance:**
  - [ ] Not defined shown.
  - [ ] Two decimals.
  - [ ] Failure keeps old.
- **Test plan:** clustering tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1014 [ ] Cluster determinism and naming

- **Parent / sub-features:** deepens KNW-201. Children .1 rules, .2 states, .3 errors.
- **What it does:** Detection is deterministic for the same graph and seed, per KNW-201 rule 1.
- **Rules and edge cases:**
  1. Detection is deterministic for the same graph and seed, per KNW-201 rule 1.
  2. A refresh with no graph change leaves assignments equal.
  3. A cluster is named by its most central page title, per rule 2.
  4. Renaming that page renames the cluster on the next computation.
  5. A cluster of fewer than three pages is a pair or singleton group with no topic name, per rule 3.
  6. Ties in centrality break by page id so the name is stable.
  7. The seed is stored with the result.
  8. Resolved links only form clusters, per rule 5.
- **Data:** none new.
- **API and events:** none; computed.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-201
- **Acceptance:**
  - [ ] Same seed same result.
  - [ ] Name follows rename.
  - [ ] Small groups unnamed.
- **Test plan:** determinism tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1015 [ ] Manual assignment and change report

- **Parent / sub-features:** deepens KNW-201. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page can be moved to another cluster by hand, per KNW-201 rule 4.
- **Rules and edge cases:**
  1. A page can be moved to another cluster by hand, per KNW-201 rule 4.
  2. A manual assignment survives recomputation until reset.
  3. Reset returns the page to the computed cluster.
  4. A manual assignment to a cluster that vanishes is kept as a user group and listed.
  5. A recomputation that changes over 30 percent of assignments shows a clusters changed line with the count, per rule 6.
  6. The changed line links to the list of moved pages.
  7. The colour groups switch names its source, clusters or user groups, per rule 7.
  8. Moving a page requires edit access to that page.
- **Data:** none new.
- **API and events:** none; small write.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-201
- **Acceptance:**
  - [ ] Manual survives.
  - [ ] Change line shows.
  - [ ] Source named.
- **Test plan:** manual move and change tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1016 [ ] Path computation and ties

- **Parent / sub-features:** deepens KNW-202. Children .1 rules, .2 states, .3 errors.
- **What it does:** The path uses undirected links by default with a switch for directed, per KNW-202 rule 1.
- **Rules and edge cases:**
  1. The path uses undirected links by default with a switch for directed, per KNW-202 rule 1.
  2. The switch state is shown on the result.
  3. Each step shows link type and traversed direction, per rule 2.
  4. A prereq step is marked.
  5. When paths tie, the first two are shown and the choice is stated, per rule 3.
  6. Tie order is by link creation time then id.
  7. A path over 8 steps reports more than 8 steps apart with the nearest common neighbour, per rule 4.
  8. The 8 step limit is a labeled proposal.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-202
- **Acceptance:**
  - [ ] Undirected default.
  - [ ] Ties stated.
  - [ ] Long path reported.
- **Test plan:** path tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1017 [ ] Path errors and display

- **Parent / sub-features:** deepens KNW-202. Children .1 rules, .2 states, .3 errors.
- **What it does:** No path shows not connected with both pages named, per KNW-202 rule 5.
- **Rules and edge cases:**
  1. No path shows not connected with both pages named, per KNW-202 rule 5.
  2. The not connected state offers a local graph action for each page.
  3. The path is drawn as a highlighted chain with the rest dimmed, per rule 6.
  4. Escape clears the highlight.
  5. Choosing the same page twice returns a one line message and no path.
  6. A page the viewer cannot read is excluded and the result says the path may be scoped.
  7. On a graph over the node cap the query asks before it runs, per rule 7.
  8. Declining the ask leaves the graph unchanged.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-202
- **Acceptance:**
  - [ ] Not connected clear.
  - [ ] Escape clears.
  - [ ] Cap asks.
- **Test plan:** path error tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` and `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
