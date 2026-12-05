# 05.41 Graph path finder

**Status:** reachable - `packages/core/src/knowledge-graph/path-alt.ts` exists and the import graph reaches it; `packages/core/tests/path-alt.test.ts` imports it; not driven in a browser.

A tool that shows the shortest chain of links between two notes. Traversal code lives in `packages/core/src/knowledge-graph/traversal.ts`; this file owns the user rules.

Research: `../research/obsidian-inventory-04-graph.md` (graph), `../research/roam-inventory-01-core-model.md` (linked references). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Traversal exists in `traversal.ts`; no path UI exists.

### KNW-540 [ ] Choosing endpoints

- **Parent / sub-features:** parent KNW-540. Children .1 pick, .2 swap, .3 current.
- **What it does:** A person picks a start and end note.
- **Rules and edge cases:**
  1. Both pickers search notes by title and alias.
  2. A button uses the open note as start.
  3. Swap reverses endpoints.
  4. Same start and end shows a note instead of a path.
  5. Only readable notes are offered.
  6. Recent picks are listed, up to 5.
  7. Endpoints are kept in the URL.
  8. Clearing resets both.
- **Data:** none.
- **API and events:** none.
- **UI:** two pickers.
- **Repo placement:** `apps/web/src/components/knowledge/PathFinder.tsx` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Same note handled.
  - [ ] Readable only.
  - [ ] URL shareable.
- **Test plan:** picker tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Pickers mirror.

### KNW-541 [ ] Path search rules

- **Parent / sub-features:** parent KNW-540. Children .1 direction, .2 kinds, .3 limit.
- **What it does:** The search is bounded and explainable.
- **Rules and edge cases:**
  1. Search is breadth first and finds a shortest path.
  2. Direction is any, outgoing or incoming.
  3. Edge kinds can be limited.
  4. Maximum depth is 8 hops.
  5. A search stops after 5000 visited notes and says so.
  6. Notes the person cannot read are never traversed.
  7. Ties are broken by most recent update.
  8. Results are cached for 60 seconds.
- **Data:** none.
- **API and events:** `GET /api/graph/path?from=&to=`.
- **UI:** options.
- **Repo placement:** `packages/core/src/knowledge-graph/path.ts` (new).
- **Dependencies:** KNW-540.
- **Acceptance:**
  - [ ] 8 hop cap.
  - [ ] Never crosses hidden notes.
  - [ ] Stop reported.
- **Test plan:** path tests on fixture graphs.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-542 [ ] Showing the path

- **Parent / sub-features:** parent KNW-540. Children .1 list, .2 graph, .3 export.
- **What it does:** The result is a readable chain.
- **Rules and edge cases:**
  1. A list shows each note with the edge kind between them.
  2. A mini graph highlights the chain.
  3. No path shows the reason: none, depth reached or limit reached.
  4. Each node opens its note.
  5. Copy as a markdown list is available.
  6. The list is keyboard navigable.
  7. Screen readers get a numbered list.
  8. Export is not offered for private notes.
- **Data:** none.
- **API and events:** none.
- **UI:** a result view.
- **Repo placement:** `apps/web/src/components/knowledge/PathResult.tsx` (new).
- **Dependencies:** KNW-540.
- **Acceptance:**
  - [ ] Reason shown.
  - [ ] Accessible list.
  - [ ] Copy works.
- **Test plan:** view tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Chain reads from the inline start.

### KNW-543 [ ] Alternate paths

- **Parent / sub-features:** parent KNW-540. Children .1 count, .2 diverse, .3 order.
- **What it does:** Show up to a few other routes.
- **Rules and edge cases:**
  1. Up to 3 further paths are offered on request.
  2. Alternates share no middle note with earlier paths.
  3. Alternates are longer or equal.
  4. Order is by length then recency.
  5. None is shown when no disjoint route exists.
  6. The same limits apply.
  7. Each alternate can be highlighted.
  8. Selection is not saved.
- **Data:** none.
- **API and events:** `GET /api/graph/path?alternates=3`.
- **UI:** a more routes control.
- **Repo placement:** `packages/core/src/knowledge-graph/path-alt.ts` (new).
- **Dependencies:** KNW-541.
- **Acceptance:**
  - [ ] No shared middle notes.
  - [ ] 3 cap.
  - [ ] Limits apply.
- **Test plan:** alternate tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
