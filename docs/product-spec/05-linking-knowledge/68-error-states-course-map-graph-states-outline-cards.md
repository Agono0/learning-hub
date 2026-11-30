# 05.68 Error and state detail for the course mind map, graph page states, outline mind maps and node to card extraction

Per state and per error detail that deepens KNW-093, KNW-094, KNW-100 and KNW-101. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/capacities-inventory-02-linking-graph-dates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-093, 094, 100 and 101 give the main rules; failure and limit states are not written out.

### KNW-840 [ ] Course map states

- **Parent / sub-features:** deepens KNW-093. Children .1 rules, .2 states, .3 errors.
- **What it does:** The layout is layered by depth: course, unit, lesson, skill, per KNW-093 rule 1.
- **Rules and edge cases:**
  1. The layout is layered by depth: course, unit, lesson, skill, per KNW-093 rule 1.
  2. Completed is filled, in progress is half filled, untouched is hollow and the legend states all three, per rule 2.
  3. A lesson with no skill carries a no skill marker, per rule 3.
  4. A course with zero units shows an empty state linking to the course editor, per rule 5.
  5. State is also shown by a text label, not shape alone.
  6. A lesson with partial progress below 1 percent counts as untouched.
  7. Progress is read at open and refreshed on return to the tab.
  8. A progress read failure shows hollow nodes with a stale notice.
- **Data:** none new.
- **API and events:** derived from course tables.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/CourseMap.tsx` (new).
- **Dependencies:** KNW-093
- **Acceptance:**
  - [ ] Three states in legend.
  - [ ] No skill marker shown.
  - [ ] Empty links to editor.
- **Test plan:** course map tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-841 [ ] Course map access and navigation

- **Parent / sub-features:** deepens KNW-093. Children .1 rules, .2 states, .3 errors.
- **What it does:** A course the viewer cannot read returns 404 with the same response as a missing course, per KNW-093 rule 6.
- **Rules and edge cases:**
  1. A course the viewer cannot read returns 404 with the same response as a missing course, per KNW-093 rule 6.
  2. Clicking a lesson opens it and clicking a skill opens practice, per rule 4.
  3. Switching to the global graph keeps the course filter as a tag chip, per rule 7.
  4. A deleted lesson mid session disappears on refresh with a notice.
  5. A skill with no practice items opens an empty practice state.
  6. The map never lists lessons from other courses.
  7. Layout is stable between visits for the same data.
  8. Large courses over 300 lessons collapse units by default.
- **Data:** none new.
- **API and events:** course map endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/course-map.ts` (new).
- **Dependencies:** KNW-093
- **Acceptance:**
  - [ ] 404 same as missing.
  - [ ] Filter kept as chip.
  - [ ] Large course collapsed.
- **Test plan:** access tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-842 [ ] Graph page state set

- **Parent / sub-features:** deepens KNW-094. Children .1 rules, .2 states, .3 errors.
- **What it does:** Empty means zero nodes exist and offers create a page and import notes, per KNW-094 rule 1.
- **Rules and edge cases:**
  1. Empty means zero nodes exist and offers create a page and import notes, per KNW-094 rule 1.
  2. Filtered to empty is a separate state with a filter reset, per rule 2.
  3. Loading shows a skeleton with the expected count and never a spinner over a stale graph, per rule 3.
  4. Denied shows the generic message of a missing graph and never reveals counts, per rule 7.
  5. Exactly one state shows at a time.
  6. None of the states is a blank canvas.
  7. Each state has a heading read by screen readers.
  8. State changes move focus to the state heading.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/GraphStates.tsx` (new).
- **Dependencies:** KNW-094
- **Acceptance:**
  - [ ] No blank canvas.
  - [ ] Filtered empty differs.
  - [ ] Denied reveals nothing.
- **Test plan:** state tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-843 [ ] Graph error offline and truncated

- **Parent / sub-features:** deepens KNW-094. Children .1 rules, .2 states, .3 errors.
- **What it does:** Error states the reason, offers retry and keeps the last graph marked stale, per KNW-094 rule 4.
- **Rules and edge cases:**
  1. Error states the reason, offers retry and keeps the last graph marked stale, per KNW-094 rule 4.
  2. Offline shows the cached graph with a stale banner and disables server actions, per rule 5.
  3. Truncated shows the cap notice with counts and a link to the list view sorted by degree, per rule 6.
  4. The cache is per workspace with generated_at, per the data note.
  5. A cache older than 7 days shows a strong stale notice.
  6. Retry uses backoff of 1, 2 and 4 seconds then waits for the user.
  7. Coming online refreshes once automatically.
  8. Cached data from another workspace is never shown.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/graph-cache.ts` (new).
- **Dependencies:** KNW-094
- **Acceptance:**
  - [ ] Stale graph kept.
  - [ ] Offline disables create.
  - [ ] Truncated links list.
- **Test plan:** cache tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-844 [ ] Outline parsing rules

- **Parent / sub-features:** deepens KNW-100. Children .1 rules, .2 states, .3 errors.
- **What it does:** The outline is the stored form and the node graph is derived, per KNW-100 rule 1.
- **Rules and edge cases:**
  1. The outline is the stored form and the node graph is derived, per KNW-100 rule 1.
  2. Heading levels and list depth both map to depth and reading order is sibling order, per rule 2.
  3. Node text keeps inline code and links as plain text plus an optional target, per rule 3.
  4. An empty outline gives one center node with a placeholder and a hint, per rule 4.
  5. Duplicate sibling text makes distinct nodes keyed by position path, per rule 6.
  6. Tabs and four spaces both count as one list level.
  7. A jump of more than one level is clamped to one deeper with a notice.
  8. Parsing is deterministic for the same input.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mindmap/parse-outline.ts` (new).
- **Dependencies:** KNW-100
- **Acceptance:**
  - [ ] Mixed headings and lists keep order.
  - [ ] Empty outline no error.
  - [ ] Level jump clamped.
- **Test plan:** parse tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-845 [ ] Outline edit and size limits

- **Parent / sub-features:** deepens KNW-100. Children .1 rules, .2 states, .3 errors.
- **What it does:** A paste over 500 items asks for confirmation with the count, per KNW-100 rule 5.
- **Rules and edge cases:**
  1. A paste over 500 items asks for confirmation with the count, per KNW-100 rule 5.
  2. A hand edit to either side never discards the other, per rule 1.
  3. Switching a node to a card does not change outline position, per rule 7.
  4. The hard limit is 5,000 items and a larger paste is refused with the count.
  5. A write back failure keeps the map edit in memory and shows retry.
  6. Editing the map writes the outline text for that line only.
  7. Undo applies to both views together.
  8. The outline column is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** existing mind map endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mindmap/write-back.ts` (new).
- **Dependencies:** KNW-100
- **Acceptance:**
  - [ ] 500 asks confirmation.
  - [ ] 5001 refused.
  - [ ] Edit does not discard.
- **Test plan:** edit tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-846 [ ] Extraction rules

- **Parent / sub-features:** deepens KNW-101. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default back is the child list joined by line breaks and a node with no children asks for back text, per KNW-101 rule 1.
- **Rules and edge cases:**
  1. The default back is the child list joined by line breaks and a node with no children asks for back text, per KNW-101 rule 1.
  2. Extraction is idempotent per node and shows a card badge, per rule 2.
  3. A node over the card field limit is refused with the limit and no partial card, per rule 5.
  4. The deck choice is remembered per map, per rule 4.
  5. The card follows the deck settings, per rule 7.
  6. An empty front is refused.
  7. Extraction is one undo entry.
  8. The created card carries a link back to the map node.
- **Data:** none new.
- **API and events:** card create path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mindmap/extract-card.ts` (new).
- **Dependencies:** KNW-101
- **Acceptance:**
  - [ ] Twice updates not duplicates.
  - [ ] Over limit refused.
  - [ ] Deck remembered.
- **Test plan:** extract tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-847 [ ] Subtree extraction and orphan badges

- **Parent / sub-features:** deepens KNW-101. Children .1 rules, .2 states, .3 errors.
- **What it does:** A subtree extraction asks for confirmation with the count and makes one card per leaf, per KNW-101 rule 6.
- **Rules and edge cases:**
  1. A subtree extraction asks for confirmation with the count and makes one card per leaf, per KNW-101 rule 6.
  2. A card deleted elsewhere leaves a card deleted badge with re-extract, per rule 3.
  3. Re-extract creates a new card and updates the link row.
  4. A subtree over 200 leaves is refused with the count.
  5. A failure midway removes the cards created in that action.
  6. The link row is a new migration, number assigned at implementation if not yet created.
  7. A node moved in the outline keeps its card by position path update.
  8. A node renamed updates the card front only after confirmation.
- **Data:** none new.
- **API and events:** card create path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mindmap/extract-subtree.ts` (new).
- **Dependencies:** KNW-101
- **Acceptance:**
  - [ ] One card per leaf.
  - [ ] Midway failure cleans up.
  - [ ] Over 200 refused.
- **Test plan:** subtree tests.
- **Sources:** `../research/capacities-inventory-02-linking-graph-dates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
