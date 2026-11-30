# 05.46 Canvas navigation and minimap

Moving around large boards.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No minimap or navigation rules are specified.

### KNW-590 [ ] Zoom and pan

- **Parent / sub-features:** parent KNW-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** Zoom ranges from 10 to 400 percent.
- **Rules and edge cases:**
  1. Zoom ranges from 10 to 400 percent.
  2. Zoom shortcuts step by 10 percent.
  3. Fit to content and fit to selection are actions.
  4. Pan with space drag, middle button or two fingers.
  5. Zoom centers on the pointer.
  6. The zoom level shows and can be typed.
  7. Zoom is saved per board per device.
  8. Pinch zoom works on touch.
- **Data:** none.
- **API and events:** none; viewport state saved per board per device.
- **UI:** Zoom control, fit actions.
- **Repo placement:** `apps/web/src/components/canvas/viewport.ts` (new).
- **Dependencies:** KNW-020
- **Acceptance:**
  - [ ] Zoom clamps at 10 and 400.
  - [ ] Zoom centers on the pointer.
  - [ ] Fit to selection works with one node.
- **Test plan:** zoom tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-591 [ ] Minimap

- **Parent / sub-features:** parent KNW-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** The minimap shows the board in a corner.
- **Rules and edge cases:**
  1. The minimap shows the board in a corner.
  2. It can be hidden.
  3. A drag in it moves the viewport.
  4. It shows the viewport rectangle.
  5. It draws nodes as simple boxes.
  6. It updates within 200 ms of change.
  7. It is hidden under 3 nodes.
  8. It is not read by screen readers, which get a text summary.
- **Data:** none.
- **API and events:** none; client render.
- **UI:** Minimap in a corner with viewport box.
- **Repo placement:** `apps/web/src/components/canvas/Minimap.tsx` (new).
- **Dependencies:** KNW-590
- **Acceptance:**
  - [ ] Hidden under 3 nodes.
  - [ ] Drag moves viewport.
  - [ ] Updates within 200 ms.
- **Test plan:** minimap tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-592 [ ] Jump to node

- **Parent / sub-features:** parent KNW-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** A search box finds nodes by text.
- **Rules and edge cases:**
  1. A search box finds nodes by text.
  2. Selecting a result pans and zooms to it.
  3. Results show up to 10.
  4. Next and previous result keys cycle.
  5. The node flashes once, not with reduced motion.
  6. Hidden nodes are not offered.
  7. Search is case insensitive.
  8. Empty results show a message.
- **Data:** none.
- **API and events:** none; client search over loaded nodes.
- **UI:** Find box with result list and next and previous keys.
- **Repo placement:** `apps/web/src/components/canvas/find.ts` (new).
- **Dependencies:** KNW-590
- **Acceptance:**
  - [ ] Shows at most 10 results.
  - [ ] Hidden nodes are not offered.
  - [ ] Empty result shows a message.
- **Test plan:** find tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-593 [ ] Bookmarked views

- **Parent / sub-features:** parent KNW-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** A view is a saved position and zoom with a name.
- **Rules and edge cases:**
  1. A view is a saved position and zoom with a name.
  2. Up to 20 views per board.
  3. Views are listed and numbered with shortcuts 1 to 9.
  4. Renaming and deleting views are allowed.
  5. Views are shared with the board.
  6. A view of a deleted area still opens.
  7. Names are up to 40 characters.
  8. Presentation mode can use views in order.
- **Data:** `canvas_views`. New migration, number assigned at implementation.
- **API and events:** `/api/canvases/[id]/views`.
- **UI:** Views menu with numbered shortcuts.
- **Repo placement:** `apps/web/src/components/canvas/views.ts` (new).
- **Dependencies:** KNW-590, canvas presentation mode (05.19)
- **Acceptance:**
  - [ ] The 21st view is refused.
  - [ ] Names are at most 40 characters.
  - [ ] A view of a deleted area still opens.
- **Test plan:** view tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-594 [ ] Large board performance

- **Parent / sub-features:** parent KNW-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only nodes in the viewport plus a margin are drawn.
- **Rules and edge cases:**
  1. Only nodes in the viewport plus a margin are drawn.
  2. Boards with over 2000 nodes show a notice and use simple rendering below 40 percent zoom.
  3. Pan stays above 30 frames per second on the reference device.
  4. Images load lazily.
  5. Edges are drawn only when an end is visible.
  6. Reduced motion disables inertia.
  7. A perf test fixture of 5000 nodes exists.
  8. Limits are labeled proposals.
- **Data:** none.
- **API and events:** none; client culling.
- **UI:** Notice banner on boards over 2000 nodes.
- **Repo placement:** `apps/web/src/components/canvas/virtualize.ts` (new).
- **Dependencies:** KNW-590
- **Acceptance:**
  - [ ] Only visible nodes are drawn plus a margin.
  - [ ] Over 2000 nodes uses simple rendering below 40 percent zoom.
  - [ ] The 5000 node fixture keeps 30 fps on the reference device.
- **Test plan:** perf test.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.
