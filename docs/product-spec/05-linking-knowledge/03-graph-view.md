# 05.03 Graph view: data, filters, layout and states

The graph view draws pages and learning concepts as nodes and relations as edges. This file specifies what the graph shows, how a user narrows it, how it behaves when it is large, and how the same data is reachable without a canvas. The file format and the link index are specified in KNW-001 and KNW-020.

Research: `../research/obsidian-inventory-04-graph.md` (Obsidian graph view, fetched 2026-11-29). Layout and storage details in that file are proposals or unknowns and are not adopted. `../research/logseq-inventory-03-journals-graph-search.md` is used as ideas only under AGPL and adds the journal and graph search angle only.

## What exists

- `apps/web/app/graph/page.tsx` renders a force directed graph with `react-force-graph-2d`, imported with server side rendering off. Node kinds are `note`, `idea`, `skill` and `card`, each with a fixed color, and a node click routes to the owning page.
- `GET /api/graph` (`apps/web/src/server/handlers/graph/route.ts`) builds nodes from notes, ideas, skills and sampled cards, and typed edges from `note_links`, `idea_links`, `skill_edges` and note to card. With `?courseId=N` it returns a course mind map instead: course, units, lessons and the course's skills with prerequisite edges and lesson completion state.
- `packages/core/src/knowledge-graph` holds the concept types, `willCreateCycle`, `topologicalSort`, `evaluateRemedialPause`, traversal, spatial constellation and schema distillation.
- The graph has no filters, no groups, no local graph, no time-lapse, no search highlight, no saved view, no export and no accessible list.

### KNW-080 [~] Graph data contract

- **Parent / sub-features:** parent KNW-010. Children KNW-080.1 to KNW-080.3.
- **What it does:** One response shape serves every graph surface: a list of nodes with a stable id, a kind, a label, an owner reference and optional state fields, and a list of edges with source, target and relation type. The client never assembles the graph from several endpoints.
- **Rules and edge cases:**
  1. Node ids are namespaced by kind (`note:12`, `skill:4`) so a note and a skill with the same row id never collide in the force simulation.
  2. Every edge references two node ids that exist in the same response. A dangling edge is dropped and counted in a `dropped_edges` field, so a broken reference is visible instead of crashing the renderer.
  3. The response is capped at 2,000 nodes and 8,000 edges. When the cap is hit, the server returns the highest degree nodes first and sets `truncated: true` with the counts.
  4. `stage` and `completed` are optional fields carried only for kinds that have them, and an absent field renders as "unknown state" rather than as incomplete.
  5. The same request twice returns the same node set unless data changed, because the cap applies to a deterministic ordering, not to a database scan order.
  6. A course scoped request returns only course, unit, lesson and skill nodes, never note or card nodes, so a course mind map stays readable.
  7. The response carries a `generated_at` timestamp so the client can show staleness after a long session.
- **Data:** node `{id, kind, label, refId, stage?, completed?}` and edge `{source, target, type}`. No new tables; the response is derived from existing tables.
- **API and events:** `GET /api/graph` with optional `courseId`, `limit`, `kinds` and `maxDepth`. Returns `{nodes, edges, truncated, dropped_edges, generated_at}`. Emits no events, because it is a read.
- **UI:** the graph page shows a truncation notice with the node cap when `truncated` is true, and a "showing top N by connections" line.
- **Repo placement:** handler `apps/web/src/server/handlers/graph/route.ts` (exists, extend), response types in `packages/core/src/knowledge-graph/types.ts` (extend), tests `apps/web/tests/graph-contract.test.ts` (new).
- **Dependencies:** KNW-001, DBS-001.
- **Acceptance:**
  - [ ] Every edge in a response points at a node in the same response, or is counted in `dropped_edges`.
  - [ ] A graph over the cap returns `truncated: true` with the top degree nodes.
  - [ ] A course scoped response contains only the four course kinds.
  - [ ] Two identical requests return the same node set on unchanged data.
- **Test plan:** handler test with a fixture that contains one dangling link; determinism test running the same request twice; test for the cap ordering.
- **Sources:** repo files listed above (verified at commit 37105ab), `../research/obsidian-inventory-04-graph.md` (node and edge concepts; verified).
- **Baseline:** [~] the handler returns nodes and edges with no cap, no truncation flag and no dangling edge accounting.
- **Arabic and RTL:** Labels are Unicode and render in their own direction in the tooltip and the list view. The force layout is direction neutral, and the graph does not mirror in RTL because a spatial layout has no reading edge.

### KNW-081 [ ] Graph filters

- **Parent / sub-features:** parent KNW-080. Children KNW-081.1 to KNW-081.2.
- **What it does:** A filter bar narrows the graph by node kind, by relation type, by tag, by folder or parent page, by depth from a focus node, and by connection count. Filters compose with AND across categories and OR inside a category.
- **Rules and edge cases:**
  1. Deselecting a kind removes its nodes and every edge attached to them, and the edge count in the footer updates immediately.
  2. Filtering by depth requires a focus node. Without one, the depth control is disabled with a hint to select a node first.
  3. A filter combination that leaves zero nodes shows an empty state that lists the active filters with a one click reset, never a blank canvas.
  4. Filters are not saved with the board or page; they reset on reload unless the user saves the view (KNW-089).
  5. The tag filter matches a tag and its descendants, and the chip shows how many nodes match before applying.
  6. The connection count filter is a minimum, not an exact value, with steps at 1, 2, 5 and 10.
  7. Applying a filter never mutates the underlying data, and clearing all filters restores the exact prior node positions for the session.
- **Data:** client side filter state; no storage unless saved as a view.
- **API and events:** filtering is client side on the loaded graph when the graph is under the cap, and a server side `kinds` parameter is used for the first load so a huge graph is not fetched whole.
- **UI:** filter bar above the canvas with kind toggles carrying counts, a relation type multi select, a tag picker, a depth stepper and a reset action.
- **Repo placement:** `apps/web/src/components/graph/Filters.tsx` (new), filter logic in `packages/core/src/knowledge-graph/filters.ts` (new), tests `packages/core/tests/graph-filters.test.ts` (new).
- **Dependencies:** KNW-080.
- **Acceptance:**
  - [ ] Removing a kind removes its edges from the render and the count.
  - [ ] Depth without a focus node is disabled with a hint.
  - [ ] A zero result shows the active filters and a reset.
  - [ ] Clearing filters restores prior positions in the session.
- **Test plan:** unit test for filter composition; UI test for the zero result state; visual check of the filter bar with counts.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (graph filters and search; verified), `../research/anytype-inventory-02-queries-collections-views-graph.md` (graph filters; verified at the claim level).
- **Baseline:** [ ] the graph has a single type filter with no depth, tag or connection filters.
- **Arabic and RTL:** The filter bar follows the interface direction. Tag chips show Arabic tags in their own direction and the match count uses the user's numeral system.

### KNW-082 [ ] Groups and colors

- **Parent / sub-features:** parent KNW-080. Children KNW-082.1 to KNW-082.2.
- **What it does:** A user defines groups by a query (kind, tag, path prefix or property value) and assigns each group a color. Nodes that match a group take its color, and a node in several groups takes the first matching group with a visible overlap marker.
- **Rules and edge cases:**
  1. Group queries are evaluated in list order, and the first match wins. Reordering groups changes colors immediately.
  2. A node matching no group uses its kind's default color, so a graph is never uncolored.
  3. Group colors come from a fixed accessible palette of eight colors, plus a custom color that must pass a contrast check against the graph background.
  4. A group with zero matching nodes stays in the list with a count of zero and a dimmed chip, so a typo in a query is visible.
  5. The legend lists groups with their color, count and a toggle to hide the group's nodes without deleting the group.
  6. Group definitions are per view and saved only when the view is saved (KNW-089).
  7. Colors are never the only carrier of group identity: hovering a node names its group, and the list view shows the group name in a column.
- **Data:** group `{id, name, query: {kinds?, tags?, path_prefix?, prop?}, color, hidden}` stored in the saved view.
- **API and events:** none; groups are a client concern over the loaded graph.
- **UI:** groups panel with add, reorder by drag, color picker and hide toggle, plus a legend under the canvas.
- **Repo placement:** `apps/web/src/components/graph/Groups.tsx` (new), matching in `packages/core/src/knowledge-graph/groups.ts` (new), tests `packages/core/tests/graph-groups.test.ts` (new).
- **Dependencies:** KNW-081.
- **Acceptance:**
  - [ ] First matching group wins and reordering recolors nodes immediately.
  - [ ] An unmatched node keeps its kind color.
  - [ ] A zero match group shows a dimmed chip with count zero.
  - [ ] Hiding a group removes its nodes and their edges.
- **Test plan:** unit test for ordered matching and overlap; UI test for hide and show; contrast check on the custom color path.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (graph groups and colors; verified).
- **Baseline:** [ ] colors are fixed per kind in `KIND_COLOR` and there are no groups.
- **Arabic and RTL:** Group names render in their own direction in the panel and the legend. The legend order follows the interface direction.

### KNW-083 [ ] Display settings

- **Parent / sub-features:** parent KNW-080. Children KNW-083.1 to KNW-083.2.
- **What it does:** A display panel controls arrows, node labels, node size, link thickness, text fade threshold, and whether unresolved or orphan nodes appear. Every control has an immediate effect with no apply button.
- **Rules and edge cases:**
  1. Node size is driven by connection count with a scale factor the user sets between 0.5 and 3, and the minimum rendered radius is 3 pixels so a leaf node is still clickable.
  2. Label text fades out as zoom decreases, with a threshold slider from 0 to 100 percent, and the default hides labels below 60 percent of the fit zoom.
  3. Link thickness scales with relation strength when the relation has a strength value, and is uniform otherwise, so a strong prerequisite looks different from a weak one.
  4. Arrows are drawn only when the user turns them on, because dense graphs become unreadable with arrows, and the setting is remembered per user.
  5. Display settings apply to the current view and persist in the local settings store, not in the saved view file, unless the view is explicitly saved with them.
  6. A setting that would make the graph unreadable (all labels off and nodes at minimum) shows a gentle "graph may be hard to read" hint, never a block.
  7. Reduced motion turns off the simulation animation and settles the layout in one pass.
- **Data:** display settings `{nodeScale, labelFade, linkThickness, arrows, orphans, unresolved}` in the local settings store.
- **API and events:** none.
- **UI:** a display popover with sliders and toggles, with a reset to defaults action.
- **Repo placement:** `apps/web/src/components/graph/Display.tsx` (new), defaults in `packages/core/src/knowledge-graph/display.ts` (new), tests `apps/web/tests/graph-display.test.ts` (new).
- **Dependencies:** KNW-080, PGS-034.
- **Acceptance:**
  - [ ] Node radius never renders below 3 pixels.
  - [ ] Label fade threshold hides labels below the chosen zoom.
  - [ ] Reduced motion settles the layout without animation.
  - [ ] Display settings survive a reload.
- **Test plan:** unit test for radius clamping; UI test for the fade threshold; manual check with reduced motion.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (display options such as arrows, text fade and node size; verified).
- **Baseline:** [ ] no display settings exist.
- **Arabic and RTL:** Labels render in their own direction at any zoom. The settings panel follows the interface direction and slider values use Latin digits for consistency with the rest of the numeric controls.

### KNW-084 [ ] Layout and forces

- **Parent / sub-features:** parent KNW-080. Children KNW-084.1 to KNW-084.2.
- **What it does:** The graph uses a force simulation with controls for repulsion, link distance and centering, plus a freeze action. A user can also pin a node in place so the layout grows around it.
- **Rules and edge cases:**
  1. The simulation stops automatically after it settles (energy below a threshold) and the page then holds the layout without burning frames.
  2. Changing a force control reheats the simulation and the layout settles again in under two seconds on a 500 node graph.
  3. A pinned node keeps its coordinates across a reheat and across a reload only when the view is saved with positions.
  4. The freeze action stops the simulation and is shown as a pressed toggle, and a reheats action is available next to it.
  5. Layout positions are never written to the database for the global graph, so two devices can show different arrangements of the same data.
  6. A graph larger than 1,000 nodes switches to a coarse layout that samples repulsion and shows a notice that precision is reduced.
  7. The initial layout seeds positions deterministically from node ids, so the same graph opens in the same shape on the same device.
- **Data:** pinned node ids and their coordinates live in the saved view; forces are user settings.
- **API and events:** none.
- **UI:** a layout popover with three sliders, freeze, reheat and reset, plus a pin action in the node context menu.
- **Repo placement:** `apps/web/src/components/graph/Layout.tsx` (new), seeding in `packages/core/src/knowledge-graph/layout.ts` (new), tests `packages/core/tests/graph-layout.test.ts` (new).
- **Dependencies:** KNW-083.
- **Acceptance:**
  - [ ] The simulation stops when settled and the page stops requesting frames.
  - [ ] A force change settles in under two seconds at 500 nodes on the reference profile.
  - [ ] A pinned node survives a reheat.
  - [ ] The same graph opens with the same initial shape on the same device.
- **Test plan:** unit test for deterministic seeding; performance test for settle time; UI test for freeze toggle state.
- **Sources:** our design informed by `../research/obsidian-inventory-04-graph.md` (force controls; verified at the claim level). The numeric budgets are `proposal` values.
- **Baseline:** [~] `react-force-graph-2d` runs with default forces and no controls.
- **Arabic and RTL:** No direction specific behavior. Layout is spatial and does not mirror.

### KNW-085 [ ] Local graph

- **Parent / sub-features:** parent KNW-080. Children KNW-085.1 to KNW-085.2.
- **What it does:** Any page can show a local graph of its neighbors at depth one to three, in a side panel or as an embedded block. The open page is the center and is visually distinct.
- **Rules and edge cases:**
  1. Depth one shows direct neighbors, depth two adds neighbors of neighbors, and each depth level is dimmed one step so the center stays readable.
  2. The local graph respects the same filters and groups as the global graph, so a hidden kind stays hidden locally.
  3. A page with no links shows an empty local graph with a hint to create the first link, and the panel does not collapse on its own.
  4. The local graph recomputes when the open page's links change, with a debounce of 500 ms.
  5. Clicking a neighbor navigates in the same tab, and a modifier opens it in a side peek without losing the current page.
  6. A local graph of depth three on a hub page is capped at 300 nodes, and the cap is stated in the panel.
  7. The embedded block version stores only `page_id` and `depth`, so moving the block to another page shows that page's local graph.
- **Data:** block props `{page_id, depth}` for the embedded form; nothing for the panel.
- **API and events:** `GET /api/graph/local?pageId=N&depth=D` returns the neighborhood with the same contract as KNW-080.
- **UI:** side panel with a mini canvas and a depth stepper, plus an embed block variant.
- **Repo placement:** `apps/web/src/components/graph/LocalGraph.tsx` (new), handler `apps/web/src/server/handlers/graph/local/route.ts` (new), tests `apps/web/tests/graph-local.test.ts` (new).
- **Dependencies:** KNW-080, KNW-005.
- **Acceptance:**
  - [ ] Depth stepper changes the neighborhood and dims outer levels.
  - [ ] Hidden kinds stay hidden in the local graph.
  - [ ] The depth three cap is 300 nodes and is stated.
  - [ ] The embedded block follows its host page.
- **Test plan:** handler test for depth expansion; UI test for the empty state; visual check of dimming across three depths.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (local graph; verified).
- **Baseline:** [ ] no local graph exists.
- **Arabic and RTL:** The panel follows the interface direction and node labels render in their own direction.

### KNW-086 [ ] Time-lapse

- **Parent / sub-features:** parent KNW-080. Children KNW-086.1 to KNW-086.2.
- **What it does:** A time-lapse replays the growth of the graph: nodes appear at their creation time and the animation can be scrubbed. It answers "how did this knowledge base grow", not "what did I edit".
- **Rules and edge cases:**
  1. The timeline covers creation timestamps only, and a node without a creation time is placed at the start with an "unknown date" marker in the tooltip.
  2. Scrubbing is frame accurate to the day and the label shows the date in the user's calendar setting, including Hijri when selected.
  3. Playing runs at 1, 2 or 4 weeks per second, and reduced motion forces the scrubber to manual only.
  4. Edges appear when both endpoints exist, never before, so the graph never shows a floating edge.
  5. The animation runs on the existing layout positions and does not re-simulate, so scrubbing is fast and repeatable.
  6. Pausing keeps the current frame and the play control resumes from it.
  7. Exporting a time-lapse is out of scope for the first version, and the UI does not offer it.
- **Data:** node `created_at` timestamps; no new storage.
- **API and events:** the graph response carries `created_at` per node when `timeline=1` is requested.
- **UI:** a scrubber under the canvas with a date label, play and pause, speed control and a reset to now.
- **Repo placement:** `apps/web/src/components/graph/Timeline.tsx` (new), bucketing in `packages/core/src/knowledge-graph/timeline.ts` (new), tests `packages/core/tests/graph-timeline.test.ts` (new).
- **Dependencies:** KNW-080.
- **Acceptance:**
  - [ ] A node without a creation date appears at the start and is marked unknown.
  - [ ] Edges never appear before both endpoints.
  - [ ] Reduced motion disables playback.
  - [ ] Scrubbing is repeatable and does not re-simulate.
- **Test plan:** unit test for bucketing with missing timestamps; UI test for pause and resume; visual check of the date label in Hijri.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (time-lapse; verified at the claim level).
- **Baseline:** [ ] no time-lapse exists.
- **Arabic and RTL:** Date labels follow the calendar and numeral settings, and the scrubber fills from the right in an RTL interface.

### KNW-087 [ ] Orphans and unresolved targets

- **Parent / sub-features:** parent KNW-080. Children KNW-087.1 to KNW-087.2.
- **What it does:** The graph can show two kinds of loose ends: orphans, which are pages with no links at all, and unresolved targets, which are links pointing at a page that does not exist. Both are actionable, so the graph becomes a cleanup tool.
- **Rules and edge cases:**
  1. Orphans are off by default and appear as hollow nodes when enabled, so an orphan is visually distinct from a connected page.
  2. An unresolved target appears as a dashed node labeled with the typed target text, and its action offers "create the page" or "remove the link".
  3. Creating a page from an unresolved node resolves every link with the same target text at once, and the graph updates without a reload.
  4. An unresolved target that matches an existing page by alias is shown as resolved with an "alias" marker, not as broken.
  5. Orphan and unresolved nodes are excluded from the node cap count only when the cap is hit, and the notice says so.
  6. Both toggles are per view and are saved with the view.
  7. The count of orphans and unresolved targets appears in the graph footer and links to a list of them.
- **Data:** unresolved links come from the link index rows with a null resolved target (KNW-001).
- **API and events:** `GET /api/graph` includes `unresolved` nodes when `unresolved=1`; creating a page emits `page.created` which the client listens for.
- **UI:** two toggles in the display panel, hollow and dashed node styles, a footer count, and a node context menu with create or remove.
- **Repo placement:** `apps/web/src/components/graph/LooseEnds.tsx` (new), tests `apps/web/tests/graph-loose-ends.test.ts` (new).
- **Dependencies:** KNW-001, KNW-080.
- **Acceptance:**
  - [ ] Orphans are off by default and render hollow when on.
  - [ ] Creating a page from an unresolved node resolves all links with that text.
  - [ ] An alias match renders resolved with an alias marker.
  - [ ] Footer counts match the visible node counts.
- **Test plan:** unit test for alias resolution; UI test for create and remove actions; test that one create resolves several links.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (unresolved nodes are inferred there and marked `unverified`; this entry specifies our own rule), `../research/obsidian-inventory-01-links.md` (unresolved links as first class records; verified).
- **Baseline:** [ ] neither orphans nor unresolved targets appear in the graph.
- **Arabic and RTL:** Unresolved target labels show the typed text in its own direction, and an Arabic typed target resolves against Arabic titles with the same normalization as search.

### KNW-088 [ ] Node actions and context menu

- **Parent / sub-features:** parent KNW-080. Children KNW-088.1 to KNW-088.2.
- **What it does:** A node opens a context menu with actions that depend on its kind: open, open in side peek, open in a new tab, show local graph, focus here, pin, hide, and for concepts, check prerequisites.
- **Rules and edge cases:**
  1. The menu lists only actions valid for the node kind, and a kind with no extra action still shows open and hide.
  2. Opening a node uses the same routing table as the rest of the app, so a new kind needs one mapping entry and no graph change.
  3. Hiding a node hides it for the session only and offers an undo toast, because a permanent hide needs the filter, not the menu.
  4. A concept node offers the remedial check, and the result appears in a panel that names the weakest prerequisite with its mastery value, or states that no practice data exists.
  5. The menu is keyboard reachable: the context menu key or Shift F10 opens it at the focused node.
  6. Actions that mutate data (create page, check prerequisites) are never triggered by a single Enter without the menu open, to avoid accidental writes.
  7. A node the viewer cannot read is not present in the graph at all, so there is no denied state inside the graph.
- **Data:** none.
- **API and events:** remedial check calls `GET /api/curriculum/graph/remedial?conceptId=...` (exists).
- **UI:** context menu with icons and a shortcut hint per action, and the remedial panel with a clear "no practice data" message.
- **Repo placement:** `apps/web/src/components/graph/NodeMenu.tsx` (new), routing map in `apps/web/src/lib/graph-routes.ts` (new), tests `apps/web/tests/graph-node-menu.test.ts` (new).
- **Dependencies:** KNW-080, PGS-008.
- **Acceptance:**
  - [ ] The menu shows only valid actions for the node kind.
  - [ ] Hide is session only and offers undo.
  - [ ] The remedial panel states when there is no practice data instead of inventing a verdict.
  - [ ] Shift F10 opens the menu at the focused node.
- **Test plan:** unit test for the action map per kind; UI test for hide and undo; test of the remedial no data message.
- **Sources:** repo files listed above (verified), `../research/obsidian-inventory-04-graph.md` (node interaction; verified at the claim level).
- **Baseline:** [~] a node click routes to the owner page and there is no menu.
- **Arabic and RTL:** The menu follows the interface direction. Concept names render in their own direction, and mastery percentages use the user's numeral system.

### KNW-089 [ ] Saved graph views

- **Parent / sub-features:** parent KNW-080. Children KNW-089.1 to KNW-089.2.
- **What it does:** A user saves the current filters, groups, display settings, pinned positions and depth as a named view, and reopens it later from a list or from a link.
- **Rules and edge cases:**
  1. A saved view stores the query and the presentation, never the node data, so a view always shows current data.
  2. A view whose saved focus node was deleted opens with the depth filter disabled and a notice, rather than failing.
  3. Views are per workspace and are excluded from sharing unless the user shares the view explicitly.
  4. The view name is required and unique per user, with a suffix suggested on collision instead of overwriting.
  5. Saving over an existing view asks for confirmation and keeps the previous version in the local history for seven days.
  6. Opening a view never triggers a write to the graph data.
  7. A view can be opened from a link (`lh://graph-view/<id>`) and the link is permission checked against the workspace.
- **Data:** `graph_views(id, user_id, workspace_id, name, config JSON, created_at, updated_at, deleted_at)`. Migration 063.
- **API and events:** `GET/POST /api/graph/views`, `GET/PATCH/DELETE /api/graph/views/[id]`, emitting `graph.view.saved`.
- **UI:** a views list in the graph sidebar with rename, duplicate and delete, and a save action in the filter bar.
- **Repo placement:** handler `apps/web/src/server/handlers/graph/views/route.ts` (new), repo `packages/db/src/repos/graph-views.ts` (new), tests `apps/web/tests/graph-views.test.ts` (new).
- **Dependencies:** KNW-081, KNW-082, KNW-084.
- **Acceptance:**
  - [ ] A view reopens with the same filters and groups on changed data.
  - [ ] A deleted focus node opens the view with a notice and no error.
  - [ ] A name collision suggests a suffix instead of overwriting.
  - [ ] A view link is permission checked.
- **Test plan:** handler test for create and rename collision; UI test for the deleted focus notice; test that a view never writes node data.
- **Sources:** our design; `../research/obsidian-inventory-04-graph.md` does not describe saved views, so this is `unverified` as a competitor claim.
- **Baseline:** [ ] no saved views exist.
- **Arabic and RTL:** View names render in their own direction in the list, and the list order follows the interface direction.

### KNW-090 [ ] Graph list view and accessibility

- **Parent / sub-features:** parent KNW-080. Children KNW-090.1 to KNW-090.2.
- **What it does:** Every graph has an equivalent table: one row per node with kind, label, group, degree and state, sortable and filterable with the same filters as the canvas. This is the accessible and the practical path for large graphs.
- **Rules and edge cases:**
  1. The table and the canvas share one filter state, so switching between them never changes what is shown.
  2. Selecting a row highlights the node in the canvas when the user switches back.
  3. The table exposes sortable columns with `aria-sort` and a caption naming the active filters.
  4. Degree is shown as a number and, on focus, a sentence listing the neighbors by name up to five, then "and N more".
  5. The table paginates at 100 rows with keyboard paging and never virtualizes away the header.
  6. A node with an unknown state shows "unknown" in the state column, never a blank cell.
  7. The canvas itself is marked decorative for assistive technology once the table exists, so a screen reader is not asked to interpret a drawing.
- **Data:** derived from the graph response.
- **API and events:** none.
- **UI:** a toggle between Canvas and Table above the graph, and the table with sticky header and a filters summary.
- **Repo placement:** `apps/web/src/components/graph/GraphTable.tsx` (new), tests `apps/web/tests/graph-table.test.ts` (new).
- **Dependencies:** KNW-081, PGS-012.
- **Acceptance:**
  - [ ] Filter state is shared between canvas and table.
  - [ ] Row selection highlights the node on return to the canvas.
  - [ ] `aria-sort` reflects the active sort column.
  - [ ] The canvas is marked decorative when the table is available.
- **Test plan:** UI test for shared filter state; axe pass on the table; keyboard only navigation script.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (accessible alternatives; verified at the claim level).
- **Baseline:** [ ] there is no list alternative to the canvas.
- **Arabic and RTL:** The table direction follows the interface, while cell text keeps its own direction. Numeric columns use Latin digits for alignment, and the label column aligns to the reading side.

### KNW-091 [ ] Graph export

- **Parent / sub-features:** parent KNW-080. Children KNW-091.1 to KNW-091.2.
- **What it does:** A graph exports as a PNG image of the current view and as a data file (JSON or CSV) of the filtered nodes and edges, so a graph can go into a report or another tool.
- **Rules and edge cases:**
  1. The image export uses the current filters, groups and display settings, and the legend is included when it is visible.
  2. The image is rendered at 2x with a transparent option, and a graph over 2,000 visible nodes is refused with the count stated.
  3. Data export includes only visible nodes and edges, and the file carries a header with the filter summary and the generation time.
  4. CSV export writes nodes with their columns and a second section for edges, or two files in a zip, and the choice is stated in the dialog.
  5. Export never includes labels of nodes the viewer cannot read, because those nodes are absent from the graph.
  6. A graph with no visible nodes exports nothing and the dialog says why.
  7. Export runs client side and leaves no server record.
- **Data:** none.
- **API and events:** none.
- **UI:** export dialog with format, scale, transparency and legend options, plus a summary of what will be included.
- **Repo placement:** `apps/web/src/components/graph/Export.tsx` (new), CSV writer in `packages/core/src/knowledge-graph/export.ts` (new), tests `packages/core/tests/graph-export.test.ts` (new).
- **Dependencies:** KNW-083, KNW-090.
- **Acceptance:**
  - [ ] Image export matches the current filters and legend visibility.
  - [ ] A graph over 2,000 visible nodes is refused with the count.
  - [ ] Data export contains only visible nodes and carries the filter header.
  - [ ] A graph with no visible nodes exports nothing and says why.
- **Test plan:** unit test for CSV shape; UI test for the refusal message; visual check of a 2x export with the legend.
- **Sources:** our design; `../research/obsidian-inventory-04-graph.md` does not describe export, so this is `unverified` as a competitor claim.
- **Baseline:** [ ] no export exists.
- **Arabic and RTL:** Exported images keep label direction. CSV files are UTF-8 with a byte order mark so Arabic labels open correctly in spreadsheet tools.

### KNW-092 [ ] Graph performance and limits

- **Parent / sub-features:** parent KNW-080. Children KNW-092.1 to KNW-092.2.
- **What it does:** This entry fixes the interaction budgets for the graph and the degradation rules, so a heavy graph slows down predictably.
- **Rules and edge cases:**
  1. Budget: 500 nodes and 1,500 edges pan and hover at 50 frames per second on the reference profile, and the canvas renderer may skip label drawing to hold it.
  2. Above 1,000 nodes, labels are drawn only for the focused node and its neighbors until the user zooms past 80 percent.
  3. Above 2,000 nodes the server cap applies (KNW-080) and the client never attempts to render a larger set.
  4. Hover hit testing uses a spatial index rather than a linear scan, so hover stays constant as the graph grows.
  5. The simulation is paused while the tab is hidden and resumes on focus without a jump.
  6. A graph load over two seconds shows a progress state with the node count so far, and the page never appears frozen.
  7. Memory use for a 2,000 node graph stays under 120 MB of renderer heap on the reference profile.
- **Data:** none.
- **API and events:** none.
- **UI:** progress state on load, and a reduced detail notice above 1,000 nodes.
- **Repo placement:** renderer in `apps/web/src/components/graph/Canvas.tsx` (new), budgets asserted in `apps/web/tests/graph-performance.test.ts` (new).
- **Dependencies:** KNW-080.
- **Acceptance:**
  - [ ] 500 nodes hold the frame budget on the reference profile.
  - [ ] Labels above 1,000 nodes are limited to the focused neighborhood.
  - [ ] The simulation pauses in a hidden tab and resumes without a jump.
  - [ ] Renderer heap stays under the stated cap at 2,000 nodes.
- **Test plan:** performance test with synthetic graphs at 500, 1,000 and 2,000 nodes; manual check of tab hiding; heap measurement in the browser profiler.
- **Sources:** our design; all numbers are `proposal` values to be measured.
- **Baseline:** [ ] no budgets or degradation rules exist.
- **Arabic and RTL:** No direction specific behavior.

### KNW-093 [ ] Course mind map mode

- **Parent / sub-features:** parent KNW-080. Children KNW-093.1 to KNW-093.2.
- **What it does:** Opening the graph for a course shows the course structure instead of the knowledge web: course, units, lessons and the course's skills, with prerequisite edges and lesson completion coloring. It is the map a student uses to see where they are.
- **Rules and edge cases:**
  1. The layout is layered by depth (course, unit, lesson, skill) rather than force directed, so the structure reads top to bottom.
  2. A completed lesson is filled, an in progress lesson is half filled, and an untouched lesson is hollow, and the legend states the three states.
  3. A lesson with no skill attached shows without a skill edge and carries a "no skill" marker, so a missing curriculum link is visible.
  4. Clicking a lesson opens the lesson, and clicking a skill opens its practice surface.
  5. A course with zero units shows an empty state that links to the course editor.
  6. The course map respects the course permission check and returns 404 for a course the viewer cannot read, with the same response as a missing course.
  7. Switching from the course map to the global graph keeps the course filter as a tag chip, so the context is not lost.
- **Data:** derived from `courses`, `units`, `lessons`, `skills`, `skill_edges` and `lessonProgress`.
- **API and events:** `GET /api/graph?courseId=N` (exists) extended with completion fields.
- **UI:** layered canvas with a legend for the three lesson states and breadcrumb back to the course.
- **Repo placement:** `apps/web/src/components/graph/CourseMap.tsx` (new), handler branch in `apps/web/src/server/handlers/graph/route.ts` (extend), tests `apps/web/tests/graph-course-map.test.ts` (new).
- **Dependencies:** KNW-080, LRN course entities.
- **Acceptance:**
  - [ ] The layout is layered by depth and does not use force layout.
  - [ ] The three lesson states are visually distinct and legended.
  - [ ] A lesson without a skill carries the marker.
  - [ ] A denied course returns the same response as a missing course.
- **Test plan:** handler test for the denied and missing equivalence; UI test for state legend; visual check of a course with three units.
- **Sources:** repo files listed above (verified), `../research/obsidian-inventory-04-graph.md` (graph modes; verified at the claim level).
- **Baseline:** [~] the handler builds a course mind map with completion state and the page renders it with the force layout.
- **Arabic and RTL:** Unit and lesson titles render in their own direction. The layered layout keeps the same top to bottom order in both directions, and the reading side only changes alignment.

### KNW-094 [ ] Graph empty, error and offline states

- **Parent / sub-features:** parent KNW-080. Children KNW-094.1 to KNW-094.2.
- **What it does:** The graph page always shows a state a user can act on: empty, loading, error, offline, truncated, denied. None of these states is a blank canvas.
- **Rules and edge cases:**
  1. Empty means zero nodes exist at all, and the state offers "create a page" and "import notes" actions.
  2. Filtered to empty is a different state from empty data, and it offers a reset of filters.
  3. Loading shows a skeleton with the expected node count when known, and never a spinner over a stale graph.
  4. Error states the reason and offers retry, and keeps the last successful graph visible and marked stale when one exists.
  5. Offline shows the cached graph with a stale banner and disables actions that need the server, such as creating a page from an unresolved node.
  6. Truncated shows the node cap notice with the counts and a link to the list view sorted by degree.
  7. Denied shows the same generic message as a missing workspace graph and never reveals counts.
- **Data:** last successful graph cached per workspace in local storage with its `generated_at`.
- **API and events:** none.
- **UI:** state components with an action each, and a stale banner that states the age of the data.
- **Repo placement:** `apps/web/src/components/graph/States.tsx` (new), cache in `apps/web/src/lib/graph-cache.ts` (new), tests `apps/web/tests/graph-states.test.ts` (new).
- **Dependencies:** KNW-080, PGS-030.
- **Acceptance:**
  - [ ] Empty data and filtered empty show different states with different actions.
  - [ ] An error keeps the last graph visible and marked stale.
  - [ ] Offline disables server dependent actions.
  - [ ] Denied reveals no counts.
- **Test plan:** UI test per state with a mocked handler; offline Playwright run; check that stale age text updates.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (offline and error states; verified at the claim level).
- **Baseline:** [ ] the page shows a spinner and an empty canvas with no distinct states.
- **Arabic and RTL:** State messages follow the interface direction, and relative ages use the user's language plural rules.
