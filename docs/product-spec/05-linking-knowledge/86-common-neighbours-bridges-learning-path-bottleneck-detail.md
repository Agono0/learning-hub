# 05.86 State and error detail for common neighbours, bridge pages, learning paths and curriculum bottlenecks

Per state and per error detail that deepens KNW-203, KNW-204, KNW-205 and KNW-206. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/capacities-inventory-02-linking-graph-dates.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-203 to 206 give the main rules; tag matching, bridge definition, cycle handling and unknown mastery are not written out.

### KNW-1020 [ ] Common neighbours listing

- **Parent / sub-features:** deepens KNW-203. Children .1 rules, .2 states, .3 errors.
- **What it does:** Common neighbours list the link type to each side, per KNW-203 rule 1.
- **Rules and edge cases:**
  1. Common neighbours list the link type to each side, per KNW-203 rule 1.
  2. A neighbour with the same type to both sides is marked a strong bridge.
  3. The list is capped at 20 rows with the true count, per rule 4.
  4. Rows sort by shared neighbour count then title.
  5. A pair with no common neighbour shows an empty state naming both pages, per rule 7.
  6. Choosing the same page twice shows a one line message.
  7. A neighbour the viewer cannot read is left out and the count says scoped.
  8. The surface opens from a page pair, a link suggestion and the graph menu, per rule 5.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-203
- **Acceptance:**
  - [ ] Cap with true count.
  - [ ] Strong bridge marked.
  - [ ] Empty state names pages.
- **Test plan:** common neighbour tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1021 [ ] Shared tags and bridge suggestions

- **Parent / sub-features:** deepens KNW-203. Children .1 rules, .2 states, .3 errors.
- **What it does:** Shared tags compare after Arabic normalization, per KNW-203 rule 2.
- **Rules and edge cases:**
  1. Shared tags compare after Arabic normalization, per KNW-203 rule 2.
  2. A tag with diacritics matches the same tag without them.
  3. A suggested bridge is shown only as a suggestion with an accept action, per rule 3.
  4. Accept creates the link and is one undo step, per rule 6.
  5. The created link records that it came from a suggestion.
  6. A suggestion for a link that already exists is not offered.
  7. Dismissing a suggestion hides it for that pair for 30 days, a labeled proposal.
  8. Accept without edit access to the source page is refused with the reason.
- **Data:** none new.
- **API and events:** POST accept suggestion.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-203
- **Acceptance:**
  - [ ] Normalized tags match.
  - [ ] Accept is one undo.
  - [ ] Existing link not suggested.
- **Test plan:** tag match and accept tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1022 [ ] Bridge pages

- **Parent / sub-features:** deepens KNW-204. Children .1 rules, .2 states, .3 errors.
- **What it does:** A bridge page is one whose removal increases the component count over resolved links, per KNW-204 rule 1.
- **Rules and edge cases:**
  1. A bridge page is one whose removal increases the component count over resolved links, per KNW-204 rule 1.
  2. The report states that definition in one line.
  3. Each row states the component count it adds, per rule 3.
  4. The list is capped at 20 with the true count.
  5. A sole page in a folder that is a bridge is still listed, per rule 4.
  6. The row action opens the page or its local graph, per rule 5.
  7. A graph under 10 pages shows an empty state saying a larger graph is needed, per rule 6.
  8. The 10 page minimum is a labeled proposal.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-204
- **Acceptance:**
  - [ ] Definition stated.
  - [ ] Under 10 pages empty.
  - [ ] Local graph action.
- **Test plan:** bridge tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1023 [ ] Bottleneck ranking and wording

- **Parent / sub-features:** deepens KNW-204. Children .1 rules, .2 states, .3 errors.
- **What it does:** Bottleneck pages rank by shortest paths passing through them, per KNW-204 rule 2.
- **Rules and edge cases:**
  1. Bottleneck pages rank by shortest paths passing through them, per KNW-204 rule 2.
  2. The rank shows as a position and a share, not a raw score.
  3. Each row states its path share.
  4. Ties break by title then id.
  5. The report never recommends deleting or merging, per rule 7.
  6. The report says a bridge page is often an important note.
  7. The computation on a graph over the node cap asks before it runs.
  8. A failed computation shows an error line with retry and keeps the last result.
- **Data:** none new.
- **API and events:** none; computed read.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-204
- **Acceptance:**
  - [ ] Share shown.
  - [ ] No delete advice.
  - [ ] Cap asks.
- **Test plan:** ranking and wording tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1024 [ ] Path computation and skipped steps

- **Parent / sub-features:** deepens KNW-205. Children .1 rules, .2 states, .3 errors.
- **What it does:** The path uses computeOptimalLearningPath and prereq links only, per KNW-205 rule 1.
- **Rules and edge cases:**
  1. The path uses computeOptimalLearningPath and prereq links only, per KNW-205 rule 1.
  2. A related link never orders a step.
  3. Each step lists page, position, prerequisites satisfied and effort when a mastery record exists, per rule 2.
  4. A step at or above MASTERY_THRESHOLD is skipped and shown in a collapsed already known group, per rule 3.
  5. A target with no prerequisites returns one step and says none recorded, per rule 5.
  6. The count of pages considered is stated, per rule 7.
  7. A missing effort estimate shows as unknown, not zero.
  8. A target page the viewer cannot read returns forbidden.
- **Data:** none new.
- **API and events:** GET learning path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-205
- **Acceptance:**
  - [ ] Prereq only.
  - [ ] Mastered skipped.
  - [ ] Considered count shown.
- **Test plan:** path computation tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1025 [ ] Cycles and accepting the path

- **Parent / sub-features:** deepens KNW-205. Children .1 rules, .2 states, .3 errors.
- **What it does:** A prerequisite cycle is detected before ordering, per KNW-205 rule 4.
- **Rules and edge cases:**
  1. A prerequisite cycle is detected before ordering, per KNW-205 rule 4.
  2. The report lists the pages in the cycle and produces no path.
  3. Each cycle page has an action to open its prerequisite links.
  4. The path is a proposal and is not written to the plan until accepted, per rule 6.
  5. Accept creates ordinary plan items in path order.
  6. Accepting twice creates no duplicate items.
  7. Items for skipped steps are not created.
  8. Accept with the plan locked fails with the lock reason and creates nothing.
- **Data:** none new.
- **API and events:** POST accept path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-205
- **Acceptance:**
  - [ ] Cycle blocks path.
  - [ ] Accept creates items.
  - [ ] No duplicates.
- **Test plan:** cycle and accept tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1026 [ ] Bottleneck thresholds and rows

- **Parent / sub-features:** deepens KNW-206. Children .1 rules, .2 states, .3 errors.
- **What it does:** A bottleneck blocks more downstream concepts than a named threshold, per KNW-206 rule 1.
- **Rules and edge cases:**
  1. A bottleneck blocks more downstream concepts than a named threshold, per KNW-206 rule 1.
  2. The threshold is named in the report and is a labeled proposal.
  3. Each row shows blocked count, mastered and unmastered prerequisites and the shortest chain to the target, per rule 2.
  4. Ties order by the shorter chain, per rule 7.
  5. A concept with no mastery record is unknown, not unmastered, per rule 3.
  6. The report says so in one line.
  7. A curriculum with no mastery shows structural bottlenecks with an unknown mastery note, per rule 5.
  8. A cycle in the curriculum is reported and those concepts are left out of counts.
- **Data:** none new.
- **API and events:** GET curriculum bottlenecks.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/traversal.ts` (existing).
- **Dependencies:** KNW-206
- **Acceptance:**
  - [ ] Unknown not unmastered.
  - [ ] Tie by chain.
  - [ ] No mastery note.
- **Test plan:** bottleneck tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1027 [ ] Row actions and access

- **Parent / sub-features:** deepens KNW-206. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each row offers open concept, start review deck or add to plan, per KNW-206 rule 4.
- **Rules and edge cases:**
  1. Each row offers open concept, start review deck or add to plan, per KNW-206 rule 4.
  2. Each action states what it will create before it runs.
  3. Start review deck with no cards for the concept says none exist and offers to create cards.
  4. Add to plan twice creates one item.
  5. A viewer without access to mastery records sees a read only report, per rule 6.
  6. The structural part is still shown to that viewer.
  7. Mastery columns for that viewer show a not available note.
  8. Actions that need write access are hidden for a viewer role.
- **Data:** none new.
- **API and events:** POST row actions.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-206
- **Acceptance:**
  - [ ] Action states creation.
  - [ ] Read only viewer.
  - [ ] Add to plan once.
- **Test plan:** action and access tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` and `../research/obsidian-inventory-04-graph.md` (behavior only); `packages/core/src/knowledge-graph/traversal.ts`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
