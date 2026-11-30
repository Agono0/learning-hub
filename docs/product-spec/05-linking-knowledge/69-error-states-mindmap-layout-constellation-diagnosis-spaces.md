# 05.69 Error and state detail for mind map layout, constellation, result diagnosis and knowledge space studio

Per state and per error detail that deepens KNW-102, KNW-103, KNW-104 and KNW-105. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-01-core-model.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-102, 103, 104 and 105 give the main rules; limit, failure and refusal states are not written out.

### KNW-850 [ ] Layout rules

- **Parent / sub-features:** deepens KNW-102. Children .1 rules, .2 states, .3 errors.
- **What it does:** The radial layout gives each branch an angular slice proportional to leaf count, per KNW-102 rule 1.
- **Rules and edge cases:**
  1. The radial layout gives each branch an angular slice proportional to leaf count, per KNW-102 rule 1.
  2. A label over 40 characters wraps to three lines then truncates with a tooltip, per rule 3.
  3. Collapsing hides descendants, shows a count and closes the gap, per rule 4.
  4. Switching layout is instant and changes neither outline nor order, per rule 5.
  5. A map over 300 nodes switches to the outline list with a notice, per rule 6.
  6. Alternate layouts are tree left to right, tree top to bottom and outline list.
  7. Layout is deterministic for the same data.
  8. In RTL the left to right tree mirrors to right to left.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mindmap/layout.ts` (new).
- **Dependencies:** KNW-102
- **Acceptance:**
  - [ ] Slice follows leaf count.
  - [ ] 301 nodes switches to list.
  - [ ] Layout switch keeps order.
- **Test plan:** layout tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-851 [ ] Pins and drag rules

- **Parent / sub-features:** deepens KNW-102. Children .1 rules, .2 states, .3 errors.
- **What it does:** A pinned node keeps its angle across relayouts and reloads when saved, per KNW-102 rule 2.
- **Rules and edge cases:**
  1. A pinned node keeps its angle across relayouts and reloads when saved, per KNW-102 rule 2.
  2. Clear pins restores automatic placement.
  3. Dragging never changes parentage, per rule 7.
  4. Re-parenting is an outline edit or a modifier drag onto another node.
  5. A drop that would make a node its own descendant is refused with a message.
  6. Pins are stored in the map JSON.
  7. A pin on a node deleted from the outline is dropped on next save.
  8. Keyboard users move a pinned angle with arrow keys in 5 degree steps.
- **Data:** none new.
- **API and events:** existing map save.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/mindmap/Pins.tsx` (new).
- **Dependencies:** KNW-102
- **Acceptance:**
  - [ ] Pins survive reload.
  - [ ] Own descendant drop refused.
  - [ ] Drag keeps parent.
- **Test plan:** pin tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-852 [ ] Constellation display rules

- **Parent / sub-features:** deepens KNW-103. Children .1 rules, .2 states, .3 errors.
- **What it does:** Color follows fixed mastery bands and the legend states bands and exact percentage on hover, per KNW-103 rule 1.
- **Rules and edge cases:**
  1. Color follows fixed mastery bands and the legend states bands and exact percentage on hover, per KNW-103 rule 1.
  2. A concept with no data is hollow and labeled no data and never zero mastery, per rule 2.
  3. Layered mode puts prerequisites above dependents and force mode keeps arrow direction, per rule 4.
  4. Selecting highlights direct prerequisites and dependents and a list names them, per rule 5.
  5. A concept with over 20 prerequisites groups them behind a 20 more node, per rule 6.
  6. Band colors have text labels, not color alone.
  7. The legend is keyboard reachable.
  8. Percentages round to whole numbers for display.
- **Data:** none new.
- **API and events:** existing knowledge graph reads.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/Constellation.tsx` (new).
- **Dependencies:** KNW-103
- **Acceptance:**
  - [ ] No data is hollow.
  - [ ] 20 more node groups.
  - [ ] List names neighbors.
- **Test plan:** display tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-853 [ ] Constellation edges and sync

- **Parent / sub-features:** deepens KNW-103. Children .1 rules, .2 states, .3 errors.
- **What it does:** Adding a prerequisite that would create a cycle is refused by the server with the chain shown, per KNW-103 rule 3.
- **Rules and edge cases:**
  1. Adding a prerequisite that would create a cycle is refused by the server with the chain shown, per KNW-103 rule 3.
  2. The chain lists concept names in order.
  3. The surface reads the same tables as the graph view and updates without refresh, per rule 7.
  4. A concept deleted elsewhere disappears on the next read.
  5. A duplicate prerequisite edge is refused as already present.
  6. A self edge is refused.
  7. An edge to a concept the viewer cannot read is not shown.
  8. A server failure on adding keeps the form open with the reason.
- **Data:** none new.
- **API and events:** existing prerequisite endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/cycle.ts` (exists).
- **Dependencies:** KNW-103
- **Acceptance:**
  - [ ] Cycle refused with chain.
  - [ ] Self edge refused.
  - [ ] Duplicate refused.
- **Test plan:** edge tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-854 [ ] Result recording rules

- **Parent / sub-features:** deepens KNW-104. Children .1 rules, .2 states, .3 errors.
- **What it does:** Propagation uses stored edge strength and an edge below 0.2 does not propagate failure, per KNW-104 rule 1.
- **Rules and edge cases:**
  1. Propagation uses stored edge strength and an edge below 0.2 does not propagate failure, per KNW-104 rule 1.
  2. Two results for one concept within a minute ask for confirmation, per rule 4.
  3. A result offline is queued and applied in order and the belief is marked pending, per rule 5.
  4. The panel shows belief before and after with the delta, per rule 6.
  5. Undo restores the previous belief for ten seconds, per rule 7.
  6. A result is pass or fail only.
  7. A result for an unknown concept is refused.
  8. A queued result that fails on sync keeps its place and shows the reason.
- **Data:** none new.
- **API and events:** result endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/record-result.ts` (new).
- **Dependencies:** KNW-104
- **Acceptance:**
  - [ ] Weak edge does not propagate.
  - [ ] Double tap asks.
  - [ ] Pending marked.
- **Test plan:** result tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-855 [ ] Diagnosis output rules

- **Parent / sub-features:** deepens KNW-104. Children .1 rules, .2 states, .3 errors.
- **What it does:** The diagnosis names at most three prerequisites ordered by lowest mastery, per KNW-104 rule 2.
- **Rules and edge cases:**
  1. The diagnosis names at most three prerequisites ordered by lowest mastery, per KNW-104 rule 2.
  2. Each links to its practice surface.
  3. When no prerequisite has data the panel says so, per rule 3.
  4. Ties on mastery order by name.
  5. A pass shows no diagnosis.
  6. A concept with no prerequisites says so.
  7. The root cause path shows the chain from the failed concept to the weakest one.
  8. The queue table is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** existing remedial check.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/diagnose.ts` (new).
- **Dependencies:** KNW-104
- **Acceptance:**
  - [ ] At most three named.
  - [ ] No data stated.
  - [ ] Path shown.
- **Test plan:** diagnosis tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-856 [ ] Studio space rules

- **Parent / sub-features:** deepens KNW-105. Children .1 rules, .2 states, .3 errors.
- **What it does:** A canonical space is read only and a copy records its source and version, per KNW-105 rule 1.
- **Rules and edge cases:**
  1. A canonical space is read only and a copy records its source and version, per KNW-105 rule 1.
  2. The studio refuses to run if a state references an undeclared item, per rule 2.
  3. An empty or single state space is refused, per rule 5.
  4. Two canonical spaces never share a name and the list sorts by name, per rule 6.
  5. A copy gets a unique name in the workspace.
  6. Editing a copy never changes the canonical space.
  7. The refusal names the first bad state.
  8. Copies are a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** existing studio endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-space/validate.ts` (new).
- **Dependencies:** KNW-105
- **Acceptance:**
  - [ ] Undeclared item refused.
  - [ ] Single state refused.
  - [ ] Copy records version.
- **Test plan:** space tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-857 [ ] Studio sessions and disclosure

- **Parent / sub-features:** deepens KNW-105. Children .1 rules, .2 states, .3 errors.
- **What it does:** The studio shows items, states and relation density before starting, per KNW-105 rule 3.
- **Rules and edge cases:**
  1. The studio shows items, states and relation density before starting, per KNW-105 rule 3.
  2. A version change never mutates a running session, per rule 4.
  3. The description says canonical spaces are teaching benchmarks and not validated instruments, per rule 7.
  4. A session stores the space version it started with.
  5. Resuming a session after a version change keeps the old version.
  6. The disclosure text is shown before the first question.
  7. The size line uses plain numbers.
  8. A space too large for the device memory warns before starting.
- **Data:** none new.
- **API and events:** existing studio endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/StudioStart.tsx` (new).
- **Dependencies:** KNW-105
- **Acceptance:**
  - [ ] Session keeps version.
  - [ ] Disclosure shown.
  - [ ] Size shown.
- **Test plan:** session tests.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
