# 05.47 Local graph of one note

**Status:** reachable - `apps/web/src/components/knowledge/LocalFilters.tsx` exists and the import graph reaches it; `packages/core/tests/knowledge-graph-local.test.ts` imports it; not driven in a browser.

A small graph around the open note. The global graph is 05.03; this file owns the local neighborhood view.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Only the global graph is described.

### KNW-600 [ ] Depth and direction

- **Parent / sub-features:** parent KNW-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** The local graph shows neighbors up to a depth from 1 to 3, as KNW-085 states.
- **Rules and edge cases:**
  1. The local graph shows neighbors up to a depth from 1 to 3, as KNW-085 states.
  2. Default depth is 1.
  3. Direction is all, outgoing or incoming.
  4. Edge kinds can be limited (KNW-530).
  5. A cap of 300 nodes applies, as KNW-085 rule 6 states, with a notice and a way to narrow.
  6. Unreadable notes are not shown.
  7. The open note is centered and marked.
  8. Settings are per device.
- **Data:** none.
- **API and events:** `GET /api/graph/local?noteId=&depth=&dir=`.
- **UI:** side panel with depth stepper and direction select.
- **Repo placement:** `packages/core/src/knowledge-graph/local.ts` (new).
- **Dependencies:** traversal.ts, relation edges (05.40)
- **Acceptance:**
  - [ ] Depth 4 is rejected.
  - [ ] The 301st node is dropped with a notice.
  - [ ] Hidden notes never appear.
- **Test plan:** neighborhood tests on fixtures.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Panel mirrors.

### KNW-601 [ ] Interaction

- **Parent / sub-features:** parent KNW-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** Clicking a node opens the note.
- **Rules and edge cases:**
  1. Clicking a node opens the note.
  2. Double click expands one level from that node.
  3. Hover shows the preview card (KNW-570).
  4. Drag pins a node until reset.
  5. Keyboard arrows move focus between neighbors.
  6. Escape clears focus.
  7. A reset action recenters.
  8. Reduced motion stops the layout animation.
- **Data:** none.
- **API and events:** none new.
- **UI:** panel graph canvas.
- **Repo placement:** `apps/web/src/components/knowledge/LocalGraph.tsx` (new).
- **Dependencies:** link hover previews (05.44)
- **Acceptance:**
  - [ ] Expand adds one level only.
  - [ ] Keyboard reaches every node.
  - [ ] Reduced motion respected.
- **Test plan:** interaction tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Layout is direction neutral.

### KNW-602 [ ] Local graph filters

- **Parent / sub-features:** parent KNW-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** Filter by tag, type and date range.
- **Rules and edge cases:**
  1. Filter by tag, type and date range.
  2. Filters combine with and.
  3. The count of matches shows.
  4. Non matching nodes are dimmed, not removed.
  5. Filters reset on note change unless pinned.
  6. Presets from 05.22 can be applied.
  7. Filter state is in the URL.
  8. Invalid filters show a message.
- **Data:** none.
- **API and events:** query parameters on `GET /api/graph/local`.
- **UI:** filter bar.
- **Repo placement:** `apps/web/src/components/knowledge/LocalFilters.tsx` (new).
- **Dependencies:** graph filters and presets (05.22)
- **Acceptance:**
  - [ ] Non matches dim.
  - [ ] URL restores state.
  - [ ] Invalid tag shows message.
- **Test plan:** filter tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Tag names keep their direction.

### KNW-603 [ ] Local graph accessibility

- **Parent / sub-features:** parent KNW-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** A text list of neighbors is available with the same data.
- **Rules and edge cases:**
  1. A text list of neighbors is available with the same data.
  2. The list groups by direction and kind.
  3. Each item has a role and name.
  4. The graph has a text summary with counts.
  5. Contrast of nodes and edges meets 3 to 1.
  6. Edge style is not color alone.
  7. Focus order follows the list.
  8. A skip link jumps past the graph.
- **Data:** none.
- **API and events:** none.
- **UI:** list view toggle.
- **Repo placement:** `apps/web/src/components/knowledge/LocalList.tsx` (new).
- **Dependencies:** direction and accessibility index (05.08)
- **Acceptance:**
  - [ ] List matches graph data.
  - [ ] Contrast tests pass.
  - [ ] Skip link works.
- **Test plan:** a11y tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List mirrors.

### KNW-604 [ ] Local graph performance

- **Parent / sub-features:** parent KNW-600. Children .1 rules, .2 states, .3 errors.
- **What it does:** First render is within 300 ms for 50 nodes.
- **Rules and edge cases:**
  1. First render is within 300 ms for 50 nodes.
  2. Layout runs in a worker.
  3. Layout stops after 3 seconds or on stability.
  4. Data requests are cancelled on note change.
  5. Repeat requests use a 60 second cache.
  6. Offline shows cached neighbors only.
  7. Large neighborhoods use a simple layout.
  8. Limits are labeled proposals.
- **Data:** none.
- **API and events:** same route.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/local-graph-layout.ts` (new).
- **Dependencies:** KNW-600
- **Acceptance:**
  - [ ] Layout halts at 3 seconds.
  - [ ] Cancel on navigation.
  - [ ] Offline works from cache.
- **Test plan:** perf test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
