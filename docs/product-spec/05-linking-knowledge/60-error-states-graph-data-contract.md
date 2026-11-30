# 05.60 Error and state detail for the graph data contract

Per state and per error detail that deepens KNW-080. Where this file and the parent differ, this file governs and the parent is the summary. KNW-005, KNW-010 and KNW-030 are merged entries that forward to other ids and are not counted as features.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-080 states the response shape; error, truncation and staleness detail is not written out.

### KNW-740 [ ] Node id namespacing

- **Parent / sub-features:** deepens KNW-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** Node ids are namespaced by kind such as note:12 and skill:4, per KNW-080 rule 1.
- **Rules and edge cases:**
  1. Node ids are namespaced by kind such as note:12 and skill:4, per KNW-080 rule 1.
  2. The kind prefix is a closed list.
  3. An id without a known prefix is dropped and counted.
  4. Ids are compared as exact strings.
  5. The client never parses the row id out of the id except through one helper.
  6. A note and a skill with the same row id never collide.
  7. The prefix list is a constant with a test per kind.
  8. A new kind needs an entry and a test.
- **Data:** none new.
- **API and events:** `GET /api/graph`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/node-ids.ts` (new).
- **Dependencies:** KNW-080
- **Acceptance:**
  - [ ] Unknown prefix is dropped and counted.
  - [ ] Same row id in two kinds does not collide.
  - [ ] Helper is the only parser.
- **Test plan:** id tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-741 [ ] Dangling edges

- **Parent / sub-features:** deepens KNW-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** An edge that references a missing node is dropped, per KNW-080 rule 2.
- **Rules and edge cases:**
  1. An edge that references a missing node is dropped, per KNW-080 rule 2.
  2. The count shows in dropped_edges.
  3. The client shows the count in the footer when above 0.
  4. Dropped edges are logged with kinds only, not titles.
  5. A nonzero count in a nightly check opens an integrity marker.
  6. Edges to nodes cut by the cap are counted separately from dangling ones.
  7. The renderer never throws on a dropped edge.
  8. Self edges are dropped and counted as such.
- **Data:** none new.
- **API and events:** `GET /api/graph`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/edge-validate.ts` (new).
- **Dependencies:** KNW-080
- **Acceptance:**
  - [ ] Renderer never throws.
  - [ ] Cap cuts counted separately.
  - [ ] Self edges dropped.
- **Test plan:** edge validation tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-742 [ ] Cap and truncation

- **Parent / sub-features:** deepens KNW-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** The response is capped at 2000 nodes and 8000 edges, per KNW-080 rule 3.
- **Rules and edge cases:**
  1. The response is capped at 2000 nodes and 8000 edges, per KNW-080 rule 3.
  2. The highest degree nodes are kept first.
  3. Ties are broken by most recent update, then by id.
  4. truncated is true with the counts of cut nodes and edges.
  5. The client shows a notice with the counts and a way to narrow filters.
  6. A request that fits the cap never sets truncated.
  7. The cap order is deterministic, per rule 5.
  8. Caps are constants labeled proposals where not stated by the parent.
- **Data:** none new.
- **API and events:** `GET /api/graph`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/cap.ts` (new).
- **Dependencies:** KNW-080
- **Acceptance:**
  - [ ] Tie order is stable.
  - [ ] Truncated flag is exact.
  - [ ] Notice shows counts.
- **Test plan:** cap tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-743 [ ] Optional state fields

- **Parent / sub-features:** deepens KNW-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** stage and completed are carried only for kinds that have them, per KNW-080 rule 4.
- **Rules and edge cases:**
  1. stage and completed are carried only for kinds that have them, per KNW-080 rule 4.
  2. An absent field renders as unknown state, not as incomplete.
  3. A field present on the wrong kind is dropped and counted.
  4. Values outside the allowed set render as unknown state.
  5. The legend explains unknown state.
  6. Unknown state is not color only.
  7. Filters on stage exclude unknown by default with a toggle.
  8. Screen readers hear unknown state.
- **Data:** none new.
- **API and events:** `GET /api/graph`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/state-fields.ts` (new).
- **Dependencies:** KNW-080
- **Acceptance:**
  - [ ] Absent is not incomplete.
  - [ ] Wrong kind field dropped.
  - [ ] Unknown is not color only.
- **Test plan:** field tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-744 [ ] Course scoped requests

- **Parent / sub-features:** deepens KNW-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** A course scoped request returns only course, unit, lesson and skill nodes, per KNW-080 rule 6.
- **Rules and edge cases:**
  1. A course scoped request returns only course, unit, lesson and skill nodes, per KNW-080 rule 6.
  2. Note and card nodes are never returned for it.
  3. A scope with no nodes returns an empty list and no error.
  4. A scope the person cannot read returns the same as an empty one.
  5. The scope id is validated and an unknown id returns the same as empty.
  6. Scope filtering happens before the cap.
  7. The response states the scope kind.
  8. Behavior is tested with mixed data.
- **Data:** none new.
- **API and events:** `GET /api/graph?scope=course:ID`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/scope.ts` (new).
- **Dependencies:** KNW-080
- **Acceptance:**
  - [ ] No note nodes in course scope.
  - [ ] Unknown scope equals empty.
  - [ ] Filter runs before cap.
- **Test plan:** scope tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-745 [ ] Freshness and staleness

- **Parent / sub-features:** deepens KNW-080. Children .1 rules, .2 states, .3 errors.
- **What it does:** The response carries generated_at, per KNW-080 rule 7.
- **Rules and edge cases:**
  1. The response carries generated_at, per KNW-080 rule 7.
  2. The client shows a stale label after 15 minutes in an open session.
  3. A refresh action reloads with the same filters.
  4. A response older than 24 hours in the cache is not shown.
  5. Offline shows the cached response with a stale label.
  6. generated_at is in UTC and shown in the user zone.
  7. The same request twice returns the same node set unless data changed, per rule 5.
  8. A data change within the session shows a refresh hint and does not move nodes by itself.
- **Data:** none new.
- **API and events:** `GET /api/graph`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/graph-fresh.ts` (new).
- **Dependencies:** KNW-080
- **Acceptance:**
  - [ ] Stale after 15 minutes.
  - [ ] Cache over 24 hours is not shown.
  - [ ] Refresh keeps filters.
- **Test plan:** freshness tests with a fake clock.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
