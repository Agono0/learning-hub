# 05.62 Error and state detail for canvas format, outline, graph layout and curriculum bridge

Per state and per error detail that deepens KNW-020, KNW-072, KNW-084 and KNW-110. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-020, 072, 084 and 110 state the main rules; failure and state detail is not written out.

### KNW-760 [ ] Canvas import refusals

- **Parent / sub-features:** deepens KNW-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** A file with an unknown major version is refused with the version stated, per KNW-020 rule 3.
- **Rules and edge cases:**
  1. A file with an unknown major version is refused with the version stated, per KNW-020 rule 3.
  2. A file over 20 MB or over 5000 nodes is refused with the measured size, per rule 7.
  3. A file that is not valid JSON is refused with the byte position of the error.
  4. A file with no nodes array is refused with the missing field named.
  5. Nothing is written for a refused file.
  6. The refusal is shown in the import report.
  7. Refusal text names limits as constants.
  8. A refused file leaves the board list unchanged.
- **Data:** none new.
- **API and events:** `POST /api/canvases/import`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/import-validate.ts` (new).
- **Dependencies:** KNW-020
- **Acceptance:**
  - [ ] Unknown major version refused.
  - [ ] Over 20 MB refused with size.
  - [ ] Nothing written on refusal.
- **Test plan:** import tests with fixtures.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-761 [ ] Canvas id and unit mapping

- **Parent / sub-features:** deepens KNW-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** Node ids from the file are kept when they do not collide, per KNW-020 rule 4.
- **Rules and edge cases:**
  1. Node ids from the file are kept when they do not collide, per KNW-020 rule 4.
  2. A colliding id gets a suffix and a report entry.
  3. The suffix is a number that keeps ids unique within the board.
  4. Coordinates convert from the file units to world units, with the factor in the report, per rule 5.
  5. An edge referencing a missing node is dropped with a report entry, per rule 6.
  6. Dropped counts are exact.
  7. Conversion never changes relative positions.
  8. Ids from two imports into one board never collide.
- **Data:** none new.
- **API and events:** import path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/import-map.ts` (new).
- **Dependencies:** KNW-020
- **Acceptance:**
  - [ ] Suffix keeps ids unique.
  - [ ] Factor is reported.
  - [ ] Dropped edges listed.
- **Test plan:** mapping tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-762 [ ] Round trip and unknown fields

- **Parent / sub-features:** deepens KNW-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export then import is lossless for supported fields, per KNW-020 rule 2.
- **Rules and edge cases:**
  1. Export then import is lossless for supported fields, per KNW-020 rule 2.
  2. Unknown fields are kept verbatim.
  3. Unknown fields on nodes, edges and the root are all kept.
  4. Key order of known fields follows the format order on export.
  5. A file exported elsewhere imports with the same layout, per rule 1.
  6. Fixtures from other tools are committed to the tests.
  7. Colors keep their preset or hex form.
  8. The format version is recorded on import, per rule 3.
- **Data:** none new.
- **API and events:** export route.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/export-json.ts` (new).
- **Dependencies:** KNW-020
- **Acceptance:**
  - [ ] Unknown fields survive.
  - [ ] Fixtures import same layout.
  - [ ] Version recorded.
- **Test plan:** round trip tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-763 [ ] Outline structure

- **Parent / sub-features:** deepens KNW-072. Children .1 rules, .2 states, .3 errors.
- **What it does:** The outline groups by top level frame then reading order, with ungrouped last, per KNW-072 rule 1.
- **Rules and edge cases:**
  1. The outline groups by top level frame then reading order, with ungrouped last, per KNW-072 rule 1.
  2. Clicking a row centers the node at 100 percent zoom and selects it, per rule 2.
  3. Collapsed groups show a member count and expand in the outline without changing the board, per rule 7.
  4. The outline updates with a 300 ms debounce, per rule 6.
  5. Outline rows are keyboard focusable.
  6. An empty board shows No nodes.
  7. Rows show node text cut at 80 characters.
  8. Rows for hidden nodes are not shown.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/Outline.tsx` (new).
- **Dependencies:** KNW-072
- **Acceptance:**
  - [ ] 300 ms debounce.
  - [ ] Collapsed count shows.
  - [ ] Ungrouped last.
- **Test plan:** outline tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-764 [ ] Board search states

- **Parent / sub-features:** deepens KNW-072. Children .1 rules, .2 states, .3 errors.
- **What it does:** Search matches node text, page titles, edge labels and group labels, per KNW-072 rule 3.
- **Rules and edge cases:**
  1. Search matches node text, page titles, edge labels and group labels, per KNW-072 rule 3.
  2. Each hit is a row with its containing frame.
  3. No hits shows No nodes match, keeps the query and does not move the board, per rule 4.
  4. Search is local to the board, per rule 5.
  5. Next and previous keys step through hits and wrap.
  6. The hit count shows as n of m.
  7. Hits in collapsed groups expand the group view only while stepping.
  8. Search state clears on board close.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/BoardSearch.tsx` (new).
- **Dependencies:** KNW-072
- **Acceptance:**
  - [ ] Never queries workspace index.
  - [ ] No hits does not move board.
  - [ ] Stepping wraps.
- **Test plan:** search tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-765 [ ] Simulation lifecycle

- **Parent / sub-features:** deepens KNW-084. Children .1 rules, .2 states, .3 errors.
- **What it does:** The simulation stops after it settles, per KNW-084 rule 1.
- **Rules and edge cases:**
  1. The simulation stops after it settles, per KNW-084 rule 1.
  2. Changing a force control reheats and settles in under two seconds on 500 nodes, per rule 2.
  3. Freeze is a pressed toggle with a reheat action next to it, per rule 4.
  4. Initial positions seed deterministically from node ids, per rule 7.
  5. The same graph opens in the same shape on the same device.
  6. Hidden tab pauses the simulation.
  7. Force values are clamped to their ranges with the field shown in error.
  8. Reset restores default forces.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/graph-sim.ts` (new).
- **Dependencies:** KNW-084
- **Acceptance:**
  - [ ] Settles under two seconds on 500 nodes.
  - [ ] Deterministic seed.
  - [ ] Values clamp.
- **Test plan:** simulation tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-766 [ ] Pinned nodes and layout storage

- **Parent / sub-features:** deepens KNW-084. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pinned node keeps its coordinates across reheat, per KNW-084 rule 3.
- **Rules and edge cases:**
  1. A pinned node keeps its coordinates across reheat, per KNW-084 rule 3.
  2. Pins persist across reload only when the view is saved with positions.
  3. Layout positions are never written to the database for the global graph, per rule 5.
  4. A graph over 1000 nodes uses a coarse layout with a notice, per rule 6.
  5. Unpin restores the node to the simulation.
  6. Pins are listed in the panel with unpin all.
  7. The limit is 200 pins per view.
  8. The 201st is refused with the limit.
- **Data:** none new.
- **API and events:** saved view route.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/pins.ts` (new).
- **Dependencies:** KNW-084
- **Acceptance:**
  - [ ] Positions not stored for global graph.
  - [ ] Coarse notice above 1000.
  - [ ] 201st pin refused.
- **Test plan:** pin tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-767 [ ] Curriculum mapping states

- **Parent / sub-features:** deepens KNW-110. Children .1 rules, .2 states, .3 errors.
- **What it does:** Mapping is explicit per item with a suggested mapping the user confirms, per KNW-110 rule 1.
- **Rules and edge cases:**
  1. Mapping is explicit per item with a suggested mapping the user confirms, per KNW-110 rule 1.
  2. An unmapped item blocks a full projection until mapped or marked not taught in this course, per rule 2.
  3. A lesson no item maps to is reported as uncovered, per rule 3.
  4. The report counts mapped, unmapped, not taught and uncovered.
  5. Suggestions are labeled suggestions and never applied silently.
  6. A course over 500 lessons is refused with the count, per rule 7.
  7. Marks are stored per course.
  8. Mapping changes are history entries.
- **Data:** none new.
- **API and events:** `/api/knowledge/curriculum/map`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/curriculum-map.ts` (new).
- **Dependencies:** KNW-110
- **Acceptance:**
  - [ ] No silent mapping.
  - [ ] Unmapped blocks projection.
  - [ ] 501 lessons refused.
- **Test plan:** mapping tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-768 [ ] Prerequisite disagreement

- **Parent / sub-features:** deepens KNW-110. Children .1 rules, .2 states, .3 errors.
- **What it does:** A course prerequisite that contradicts the surmise relation is reported with both directions shown, per KNW-110 rule 4.
- **Rules and edge cases:**
  1. A course prerequisite that contradicts the surmise relation is reported with both directions shown, per KNW-110 rule 4.
  2. The report names the lesson and item pairs.
  3. The projection is read only and never edits lessons or order, per rule 5.
  4. Re-running after a course edit shows a diff of mapping changes, per rule 6.
  5. Disagreements can be dismissed per pair with a reason up to 200 characters.
  6. Dismissals are listed and can be restored.
  7. A cycle in the surmise relation is reported first and blocks the projection.
  8. Reports export as a markdown file.
- **Data:** none new.
- **API and events:** `GET /api/knowledge/curriculum/report`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/curriculum-report.ts` (new).
- **Dependencies:** KNW-110
- **Acceptance:**
  - [ ] Both directions shown.
  - [ ] Course never edited.
  - [ ] Cycle blocks projection.
- **Test plan:** report tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
