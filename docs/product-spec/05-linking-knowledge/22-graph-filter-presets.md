# 05.22 Graph filters and presets

**Status:** reachable - `apps/web/src/components/graph/Display.tsx` exists and the import graph reaches it; `packages/core/tests/knowledge-graph-filter.test.ts` imports it; not driven in a browser.

Saved ways of looking at the link graph: filter sets, groups, colors, depth, and how a preset is saved and shared. KNW-040 to 052 own the graph view and KNW-100 the graph algorithms; this file owns the filter model and preset lifecycle.

Research: `../research/obsidian-inventory-04-graph.md` (filters, groups, display), `../research/anytype-inventory-02-queries-collections-views-graph.md` (graph filters), `../research/capacities-inventory-02-linking-graph-dates.md` (graph settings). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/core/src/knowledge-graph/traversal.ts` exports traversal helpers. The graph view has no saved filters and no group colors stored.

### KNW-360 [ ] Filter model

- **Parent / sub-features:** parent KNW-360. Children .1 fields, .2 operators, .3 combine.
- **What it does:** A filter is a list of conditions on nodes that decides which nodes and edges are drawn.
- **Rules and edge cases:**
  1. Fields are title, tag, space, kind, created, updated, link count and property.
  2. Operators per field are fixed: text has contains and equals, dates have before, after and within last, numbers have at least and at most.
  3. Conditions combine with all or any, one choice per filter, with no nesting in this version.
  4. A filter holds up to 12 conditions.
  5. An empty filter draws everything within the node cap of the graph.
  6. A filter that matches nothing shows an empty message with the active conditions listed.
  7. Edges are drawn only when both ends pass the filter, unless Show edges to hidden is on, which draws a stub.
  8. Filters are evaluated on the server for graphs over 2000 nodes and on the client below.
- **Data:** `graph_filters(id, owner_id, name, filter_json, scope)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/graph/query` with the filter; emits none.
- **UI:** a filter panel with condition rows.
- **Repo placement:** `packages/core/src/knowledge-graph/filter.ts` (new).
- **Dependencies:** KNW-040.
- **Acceptance:**
  - [ ] 12 conditions at most.
  - [ ] Edges need both ends.
  - [ ] Server evaluates over 2000 nodes.
- **Test plan:** filter fixtures per operator; threshold test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text conditions normalize Arabic as in search.

### KNW-361 [ ] Graph group rules and colors

- **Parent / sub-features:** parent KNW-360. Children .1 rules, .2 order, .3 legend.
- **What it does:** Groups color nodes by rules so patterns are visible.
- **Rules and edge cases:**
  1. A group is a rule plus a color from the 10 named tag colors.
  2. The first matching group in the list wins for a node, and order is by drag.
  3. A graph holds at most 10 groups.
  4. A legend lists groups with a count of nodes each.
  5. Nodes that match no group use the neutral tone.
  6. Color is paired with a shape or a letter code so it is not the only cue.
  7. Groups are part of a preset.
  8. A group rule uses the same condition model as filters.
- **Data:** `graph_presets.groups_json`.
- **API and events:** part of preset route.
- **UI:** a groups panel and a legend.
- **Repo placement:** `apps/web/src/components/graph/Groups.tsx` (new).
- **Dependencies:** KNW-360, PGS-365.
- **Acceptance:**
  - [ ] First match wins.
  - [ ] Max 10 groups.
  - [ ] Legend shows counts.
- **Test plan:** order test; count test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Legend mirrors; group names keep script.

### KNW-362 [ ] Depth and neighborhood

- **Parent / sub-features:** parent KNW-360. Children .1 depth, .2 direction, .3 focus.
- **What it does:** A local graph shows a page and its neighbors to a chosen depth.
- **Rules and edge cases:**
  1. Depth is 1 to 5 with a default of 2.
  2. Direction is incoming, outgoing or both, default both.
  3. Focus is the current page and can be pinned so it does not change when the person navigates.
  4. A node cap of 500 stops expansion and shows that the cap was reached.
  5. Expansion order is breadth first, with ties broken by link count then title.
  6. The depth and direction are part of the preset.
  7. Depth 1 shows counts of hidden neighbors on each node.
  8. The local graph updates within 2 seconds of a link change.
- **Data:** `graph_presets.depth`, `direction`.
- **API and events:** `GET /api/graph/local?page=&depth=&dir=`.
- **UI:** a depth control and a direction switch.
- **Repo placement:** `packages/core/src/knowledge-graph/neighborhood.ts` (new).
- **Dependencies:** KNW-360.
- **Acceptance:**
  - [ ] Cap is 500.
  - [ ] Order is deterministic.
  - [ ] Depth is 1 to 5.
- **Test plan:** BFS fixture with ties; cap test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Direction names follow link meaning, not text direction.

### KNW-363 [ ] Preset save and recall

- **Parent / sub-features:** parent KNW-360. Children .1 save, .2 apply, .3 default.
- **What it does:** A person saves a view as a named preset.
- **Rules and edge cases:**
  1. A preset stores the filter, groups, depth, direction, display options and the layout seed, not node positions.
  2. Names are 1 to 60 characters, unique per person.
  3. A person can keep 30 presets.
  4. Apply replaces current settings and is one undo step.
  5. One preset can be the default for the graph view and one for the local graph.
  6. Changes after applying show a modified marker with an update action.
  7. A preset that refers to a deleted tag or space still loads and shows the broken condition.
  8. Presets sync across the person's devices.
- **Data:** `graph_presets(id, owner_id, name, filter_json, groups_json, depth, direction, display_json)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/graph/presets`; emits `graph.preset.saved`.
- **UI:** a preset menu.
- **Repo placement:** `apps/web/src/components/graph/Presets.tsx` (new).
- **Dependencies:** KNW-360 to KNW-362.
- **Acceptance:**
  - [ ] 30 presets at most.
  - [ ] Apply is one undo step.
  - [ ] Broken conditions are shown.
- **Test plan:** limit test; broken condition test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names keep script; menu mirrors.

### KNW-364 [ ] Share a preset

- **Parent / sub-features:** parent KNW-360. Children .1 workspace, .2 link, .3 version.
- **What it does:** A preset can be shared with the workspace or by link.
- **Rules and edge cases:**
  1. Sharing to the workspace makes a read only copy for everyone; edits by the owner publish on Save.
  2. Anyone can copy a shared preset to their own presets.
  3. A preset link carries the preset id only, not the data, and resolves under the viewer's permissions.
  4. The viewer sees only the nodes they can read, whatever the preset.
  5. A shared preset shows its owner and last updated time.
  6. Unsharing keeps copies others made.
  7. A shared preset cannot be the default for others, except by an admin setting a workspace default.
  8. Sharing is logged.
- **Data:** `graph_presets.scope` values personal and workspace.
- **API and events:** `PATCH /api/graph/presets/[id]/scope`.
- **UI:** a share toggle.
- **Repo placement:** `apps/web/src/components/graph/SharePreset.tsx` (new).
- **Dependencies:** KNW-363.
- **Acceptance:**
  - [ ] Permissions limit nodes.
  - [ ] Copies persist after unshare.
  - [ ] Workspace default needs an admin.
- **Test plan:** permission test; unshare test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar.

### KNW-365 [ ] Display options

- **Parent / sub-features:** parent KNW-360. Children .1 labels, .2 size, .3 forces.
- **What it does:** Display options change how the graph is drawn without changing what it shows.
- **Rules and edge cases:**
  1. Label visibility has three modes: always, on zoom and on hover, default on zoom.
  2. Node size follows link count on a scale from 4 to 24 px, or is fixed.
  3. Arrows can be on or off, and thickness is 1 to 4 px.
  4. Force strengths are center, repel, link and distance, each a slider with a reset.
  5. Forces can be paused with a freeze action and unfrozen at once.
  6. A text only list view is available as an alternative to the drawing.
  7. Reduced motion starts frozen and does not animate layout.
  8. Display options are part of a preset.
- **Data:** `graph_presets.display_json`.
- **API and events:** part of preset route.
- **UI:** a display panel.
- **Repo placement:** `apps/web/src/components/graph/Display.tsx` (new).
- **Dependencies:** KNW-360.
- **Acceptance:**
  - [ ] Reduced motion starts frozen.
  - [ ] A list view exists.
  - [ ] Sliders reset.
- **Test plan:** reduced motion test; list view test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels isolate bidi; sliders mirror.

### KNW-366 [ ] Filter by time and recency

- **Parent / sub-features:** parent KNW-360. Children .1 range, .2 recency, .3 age color.
- **What it does:** The graph can show only what changed in a period or color nodes by age.
- **Rules and edge cases:**
  1. The time field filters by created or updated within a range chosen from a fixed list: 24 hours, 7 days, 30 days, 1 year or a custom range.
  2. Custom range dates use the user calendar and are stored as UTC days.
  3. Recency coloring uses 4 steps from today to older than a year, with a legend and labels.
  4. Edges follow the node rule of KNW-360.
  5. A person can compare two ranges side by side as two small graphs.
  6. The time field never reads the content, only the stored times.
  7. A page edited by import has its import time as updated, marked in the node info.
  8. The range is part of a preset only as a relative period, so a preset stays useful over time.
- **Data:** uses `graph_presets.filter_json`.
- **API and events:** part of graph query.
- **UI:** a time control and legend.
- **Repo placement:** `packages/core/src/knowledge-graph/time-filter.ts` (new).
- **Dependencies:** KNW-360.
- **Acceptance:**
  - [ ] Presets store relative periods.
  - [ ] Legend has labels.
  - [ ] Custom range uses UTC days.
- **Test plan:** range test; relative period test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our model.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar; the legend order mirrors.
