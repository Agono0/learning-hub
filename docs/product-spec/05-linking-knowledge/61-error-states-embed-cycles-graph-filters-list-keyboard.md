# 05.61 Error and state detail for embed cycles, graph performance, filters, list view and board keyboard

Per state and per error detail that deepens KNW-122, KNW-092, KNW-081, KNW-090 and KNW-070. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-122, 092, 081, 090 and 070 state the main rules; failure and state detail is not written out.

### KNW-750 [ ] Cycle detection paths

- **Parent / sub-features:** deepens KNW-122. Children .1 rules, .2 states, .3 errors.
- **What it does:** Cycle detection is per render path, not global, per KNW-122 rule 1.
- **Rules and edge cases:**
  1. Cycle detection is per render path, not global, per KNW-122 rule 1.
  2. The path is tracked by page and block, per rule 5.
  3. The same page twice through different paths is not a cycle.
  4. The closing embed shows a notice naming the page that would repeat, per rule 2.
  5. The notice offers Open it instead.
  6. A cycle is reported in link diagnostics, per rule 4.
  7. Removing the closing embed fixes the rest on next open, per rule 7.
  8. Detection runs in linear time in the number of rendered embeds.
- **Data:** none new.
- **API and events:** render path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/embed-cycle.ts` (new).
- **Dependencies:** KNW-122
- **Acceptance:**
  - [ ] Same page twice is allowed.
  - [ ] Anchor cycles are found.
  - [ ] Fix needs no other action.
- **Test plan:** cycle tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-751 [ ] Depth and width caps

- **Parent / sub-features:** deepens KNW-122. Children .1 rules, .2 states, .3 errors.
- **What it does:** Nesting depth is capped at three levels and the fourth renders a link with a notice, per KNW-122 rule 3.
- **Rules and edge cases:**
  1. Nesting depth is capped at three levels and the fourth renders a link with a notice, per KNW-122 rule 3.
  2. A page is capped at 50 rendered embeds with a notice, per rule 6.
  3. Embeds beyond the cap render as link cards in document order.
  4. The notice states the cap and the count skipped.
  5. The caps are constants.
  6. A wide tree of 20 pages each embedding 5 is tested.
  7. Caps count rendered embeds, not stored ones.
  8. Print follows the same caps.
- **Data:** none new.
- **API and events:** render budget.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/embed-caps.ts` (new).
- **Dependencies:** KNW-122
- **Acceptance:**
  - [ ] Fourth level is a link.
  - [ ] 51st embed is a card.
  - [ ] Print has same caps.
- **Test plan:** cap tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-752 [ ] Graph frame budgets

- **Parent / sub-features:** deepens KNW-092. Children .1 rules, .2 states, .3 errors.
- **What it does:** 500 nodes and 1500 edges pan and hover at 50 frames per second, per KNW-092 rule 1.
- **Rules and edge cases:**
  1. 500 nodes and 1500 edges pan and hover at 50 frames per second, per KNW-092 rule 1.
  2. The renderer may skip label drawing to hold it.
  3. Above 1000 nodes labels draw only for the focus and neighbors until zoom passes 80 percent, per rule 2.
  4. Above 2000 nodes the server cap applies and the client never renders more, per rule 3.
  5. Frame time is measured by a test fixture of 500 and 2000 nodes.
  6. A dropped frame count shows in a developer overlay.
  7. Budgets are measured on the reference profile only.
  8. A regression over 10 percent fails the test.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/graph-budget.ts` (new).
- **Dependencies:** KNW-092
- **Acceptance:**
  - [ ] Labels hide above 1000 nodes.
  - [ ] Client never renders over 2000.
  - [ ] Regression fails test.
- **Test plan:** perf fixtures.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-753 [ ] Graph loading and visibility

- **Parent / sub-features:** deepens KNW-092. Children .1 rules, .2 states, .3 errors.
- **What it does:** A load over two seconds shows progress with the node count so far, per KNW-092 rule 6.
- **Rules and edge cases:**
  1. A load over two seconds shows progress with the node count so far, per KNW-092 rule 6.
  2. The page never appears frozen.
  3. The simulation pauses while the tab is hidden and resumes without a jump, per rule 5.
  4. Hover hit testing uses a spatial index, per rule 4.
  5. Heap for 2000 nodes stays under 120 MB, per rule 7.
  6. A cancelled load stops the request.
  7. A failed load shows Retry and keeps filters.
  8. The progress state is announced politely.
- **Data:** none new.
- **API and events:** `GET /api/graph`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/graph-load.ts` (new).
- **Dependencies:** KNW-092
- **Acceptance:**
  - [ ] Progress after 2 seconds.
  - [ ] Resume has no jump.
  - [ ] Heap stays under 120 MB.
- **Test plan:** load tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-754 [ ] Filter composition

- **Parent / sub-features:** deepens KNW-081. Children .1 rules, .2 states, .3 errors.
- **What it does:** Filters compose with AND across categories and OR inside one, per KNW-081 summary.
- **Rules and edge cases:**
  1. Filters compose with AND across categories and OR inside one, per KNW-081 summary.
  2. Deselecting a kind removes its nodes and attached edges, per rule 1.
  3. The edge count updates at once.
  4. The tag filter matches a tag and descendants, per rule 5.
  5. The chip shows the match count before applying.
  6. Connection count is a minimum with steps 1, 2, 5, 10, per rule 6.
  7. Filters never mutate data, per rule 7.
  8. Clearing restores node positions for the session.
- **Data:** none new.
- **API and events:** filter state.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/filter-compose.ts` (new).
- **Dependencies:** KNW-081
- **Acceptance:**
  - [ ] AND across and OR inside.
  - [ ] Positions restore on clear.
  - [ ] Steps are fixed.
- **Test plan:** filter tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-755 [ ] Filter empty and disabled states

- **Parent / sub-features:** deepens KNW-081. Children .1 rules, .2 states, .3 errors.
- **What it does:** Depth filtering needs a focus node, per KNW-081 rule 2.
- **Rules and edge cases:**
  1. Depth filtering needs a focus node, per KNW-081 rule 2.
  2. Without one the control is disabled with a hint.
  3. A combination with zero nodes shows an empty state listing active filters with a reset, per rule 3.
  4. The reset is one action.
  5. Filters reset on reload unless the view is saved, per rule 4.
  6. A saved view with a removed tag shows that filter as missing and ignores it.
  7. Active filters show as chips with a remove action.
  8. Empty state is announced to screen readers.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/FilterStates.tsx` (new).
- **Dependencies:** KNW-081
- **Acceptance:**
  - [ ] Depth disabled without focus.
  - [ ] Empty state lists filters.
  - [ ] Missing tag is ignored.
- **Test plan:** state tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-756 [ ] List and canvas shared state

- **Parent / sub-features:** deepens KNW-090. Children .1 rules, .2 states, .3 errors.
- **What it does:** The table and canvas share one filter state, per KNW-090 rule 1.
- **Rules and edge cases:**
  1. The table and canvas share one filter state, per KNW-090 rule 1.
  2. Selecting a row highlights the node on switching back, per rule 2.
  3. Switching never changes what is shown.
  4. Selection state is kept across switches in the session.
  5. A selected node removed by a filter clears selection.
  6. The table caption names the active filters, per rule 3.
  7. The same sort is kept per session.
  8. The canvas is marked decorative once the table exists, per rule 7.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/GraphList.tsx` (new).
- **Dependencies:** KNW-090
- **Acceptance:**
  - [ ] One filter state.
  - [ ] Selection survives switch.
  - [ ] Caption names filters.
- **Test plan:** list tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-757 [ ] List accessibility details

- **Parent / sub-features:** deepens KNW-090. Children .1 rules, .2 states, .3 errors.
- **What it does:** Columns expose aria-sort, per KNW-090 rule 3.
- **Rules and edge cases:**
  1. Columns expose aria-sort, per KNW-090 rule 3.
  2. Degree shows a number and on focus a sentence naming up to five neighbors then and N more, per rule 4.
  3. The table paginates at 100 rows with keyboard paging, per rule 5.
  4. The header is never virtualized away.
  5. An unknown state shows unknown, never blank, per rule 6.
  6. Neighbor names respect read access.
  7. Row focus order follows the sort.
  8. Page changes are announced.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/GraphListA11y.tsx` (new).
- **Dependencies:** KNW-090
- **Acceptance:**
  - [ ] Never blank cell.
  - [ ] Neighbors cap at five.
  - [ ] Header stays.
- **Test plan:** a11y tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-758 [ ] Board focus order

- **Parent / sub-features:** deepens KNW-070. Children .1 rules, .2 states, .3 errors.
- **What it does:** Tab order is top to bottom by row band then left to right, per KNW-070 rule 1.
- **Rules and edge cases:**
  1. Tab order is top to bottom by row band then left to right, per KNW-070 rule 1.
  2. The order recomputes when nodes move but stays stable while focus is in a node.
  3. Focus is never lost on delete, per rule 5.
  4. Focus moves to the next node or to the board container.
  5. Row band height is a constant labeled a proposal.
  6. Hidden nodes are skipped.
  7. Locked nodes remain focusable.
  8. Focus order is tested on a fixture with overlapping rows.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/focus-order.ts` (new).
- **Dependencies:** KNW-070
- **Acceptance:**
  - [ ] Order is stable inside a node.
  - [ ] Delete never loses focus.
  - [ ] Hidden skipped.
- **Test plan:** focus tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-759 [ ] Keyboard nudge and connect mode

- **Parent / sub-features:** deepens KNW-070. Children .1 rules, .2 states, .3 errors.
- **What it does:** Nudge moves 1 pixel, Shift 10, and Ctrl or Cmd the grid size when a grid is on, per KNW-070 rule 2.
- **Rules and edge cases:**
  1. Nudge moves 1 pixel, Shift 10, and Ctrl or Cmd the grid size when a grid is on, per KNW-070 rule 2.
  2. Connect mode: C, Tab to a source, Enter, Tab to a target, Enter, per rule 3.
  3. Escape cancels at any step.
  4. Connecting a node to itself is refused with a message.
  5. Every pointer only action has a command palette entry, per rule 4.
  6. Nudge of a locked node is refused with the notice.
  7. Each nudge key press is coalesced into one undo step per 800 ms.
  8. Steps are announced to screen readers.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/keyboard.ts` (new).
- **Dependencies:** KNW-070
- **Acceptance:**
  - [ ] Escape cancels at any step.
  - [ ] Locked nudge refused.
  - [ ] Palette covers pointer actions.
- **Test plan:** keyboard tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-760 [ ] Shortcuts and text editing

- **Parent / sub-features:** deepens KNW-070. Children .1 rules, .2 states, .3 errors.
- **What it does:** Shortcuts never fire while a text node is in edit mode except Escape, per KNW-070 rule 6.
- **Rules and edge cases:**
  1. Shortcuts never fire while a text node is in edit mode except Escape, per KNW-070 rule 6.
  2. Escape leaves editing and keeps the text.
  3. The shortcut map is editable in workspace shortcut settings, per rule 7.
  4. Conflicts are reported and not silently overridden.
  5. A reset restores defaults.
  6. A shortcut that collides with the browser is flagged.
  7. Edits take effect without reload.
  8. The map lists every command with its keys.
- **Data:** none new.
- **API and events:** settings routes.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/canvas-shortcuts.ts` (new).
- **Dependencies:** KNW-070
- **Acceptance:**
  - [ ] Conflicts are reported.
  - [ ] Edit mode blocks shortcuts.
  - [ ] Reset works.
- **Test plan:** shortcut tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
