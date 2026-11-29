# 05.45 Canvas alignment, snapping and layers

Layout aids on canvas boards. Nodes and tools are 05.02; this file owns alignment, snapping and stacking.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No alignment tools are specified.

### KNW-580 [ ] Snapping

- **Parent / sub-features:** parent KNW-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** Snap to grid is on or off with grid sizes 8, 16 and 32.
- **Rules and edge cases:**
  1. Snap to grid is on or off with grid sizes 8, 16 and 32.
  2. Nodes snap to other nodes within 6 screen pixels.
  3. Holding a modifier turns snapping off temporarily.
  4. Snap guides are lines that are not color only.
  5. Snapping applies to move and resize.
  6. Rotation snaps at 15 degrees when on.
  7. Settings are per board.
  8. Defaults are grid on at 16.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/snap.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Snap to grid is on or off with grid sizes 8, 16 and 32 is tested.
  - [ ] Nodes snap to other nodes within 6 screen pixels is tested.
  - [ ] Limits are constants.
- **Test plan:** snap tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-581 [ ] Align and distribute

- **Parent / sub-features:** parent KNW-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** Align left, center, right, top, middle and bottom act on 2 or more nodes.
- **Rules and edge cases:**
  1. Align left, center, right, top, middle and bottom act on 2 or more nodes.
  2. Distribute horizontally or vertically needs 3 or more nodes.
  3. Align uses the selection bounds.
  4. Locked nodes are skipped and counted.
  5. One undo step reverses the action.
  6. Results keep node order.
  7. Action names are in the context menu.
  8. Keyboard shortcuts exist for each.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/align.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Align left, center, right, top, middle and bottom act on 2 or more nodes is tested.
  - [ ] Distribute horizontally or vertically needs 3 or more nodes is tested.
  - [ ] Limits are constants.
- **Test plan:** align tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-582 [ ] Layers and stacking

- **Parent / sub-features:** parent KNW-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** Nodes have a z order.
- **Rules and edge cases:**
  1. Nodes have a z order.
  2. Bring forward, send backward, to front and to back are actions.
  3. New nodes go on top.
  4. Z order is stored per node.
  5. Groups keep internal order.
  6. Locked nodes stay in order.
  7. Order changes are one undo step.
  8. A layer panel lists nodes top first.
- **Data:** `canvas_nodes.z`. New migration, number assigned at implementation.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/layers.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Nodes have a z order is tested.
  - [ ] Bring forward, send backward, to front and to back are actions is tested.
  - [ ] Limits are constants.
- **Test plan:** layer tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-583 [ ] Locking and hiding

- **Parent / sub-features:** parent KNW-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** A node can be locked against move and edit.
- **Rules and edge cases:**
  1. A node can be locked against move and edit.
  2. A hidden node is not drawn but stays in the file.
  3. A count shows hidden nodes.
  4. Show all restores them.
  5. Locked nodes show a small icon.
  6. Locked nodes can still be selected.
  7. Export skips hidden nodes by default.
  8. Lock state is shared with collaborators.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/lock.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] A node can be locked against move and edit is tested.
  - [ ] A hidden node is not drawn but stays in the file is tested.
  - [ ] Limits are constants.
- **Test plan:** lock tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### KNW-584 [ ] Guides and rulers

- **Parent / sub-features:** parent KNW-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rulers can be shown or hidden.
- **Rules and edge cases:**
  1. Rulers can be shown or hidden.
  2. Guides are drawn from rulers and stored per board.
  3. Up to 50 guides per board.
  4. Nodes snap to guides.
  5. Guides are not exported.
  6. A guide is removed by drag out.
  7. Units are pixels.
  8. Rulers mirror in right to left layout.
- **Data:** none.
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/guides.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Rulers can be shown or hidden is tested.
  - [ ] Guides are drawn from rulers and stored per board is tested.
  - [ ] Limits are constants.
- **Test plan:** guide tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.
