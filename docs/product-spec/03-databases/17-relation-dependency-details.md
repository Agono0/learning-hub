# 03.17 Relation and computed-dependency details (full template entries)

**Status:** reachable - `packages/core/src/databases/filters.ts` exists and the import graph reaches it; `packages/db/tests/databases-repo.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (two-way relations and picker behaviors, verified where cited), `../research/notion-inventory-01-databases.md` (relation and rollup concepts).

These entries expand DBS-020 (relation: two-way pairing, repair job, create-and-link, relation filters, sub-items; value `string[]` of row ids; config `{ targetDatabaseId, twoWay, pairedPropertyId?, limit? }`; cycles allowed but detected for rollups, depth 5) and feed the rollup entries DBS-150 to DBS-164.

### DBS-260 Relation picker details

- **Parent / sub-features:** DBS-020, DBS-020.1. Children: DBS-225 pattern (picker), DBS-223 (cell editor).
- **What it does:** choosing rows to link: search, recency, and create-and-link.
- **Rules and edge cases:**
  1. The picker lists the target database's rows sorted by recently used (AppFlowy research verifies recency sorting as a concept), then by title match against the search text (DBS-100 folding).
  2. Rows the user cannot read (PRM lane) are excluded from results, never shown greyed (proposal; existence of an unreadable row is not leaked).
  3. "Create <title>" appears when the search text has no exact title match; creating links the new row in the same action (DBS-020 acceptance, pinned).
  4. The picker shows each row's title property and its icon; secondary display fields are the target database's first two visible properties (proposal).
  5. With `limit: 'one'`, picking a row replaces the current link after a confirm naming the row being unlinked (proposal).
  6. The picker paginates at 50 rows with search narrowing (proposal; no unbounded lists).
- **Data:** relation cell value per DBS-020.
- **API and events:** search reuses the database query path with the viewer's permissions (proposal).
- **UI:** picker popover; create row; replace confirm.
- **Repo placement:** web `apps/web/src/components/database/RelationPicker.tsx` (new), core query helpers in `packages/core/src/databases/relations.ts` (new), tests (new).
- **Dependencies:** DBS-020, DBS-100, DBS-223, PRM entries.
- **Acceptance:**
  - [ ] Permission exclusion tested.
  - [ ] Create-and-link single action tested.
  - [ ] Limit-one replace confirm tested.
- **Test plan:** UI tests.
- **Sources:** recency and create-new per `appflowy-inventory-02-databases-views.md` (verified as concepts); exclusion and pagination rules proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseRelationSources.tsx` and `apps/web/src/components/databases/useRelationChoices.ts` with `packages/core/src/databases/relation.ts`; covered by `apps/web/tests/database-relations-api.test.ts` and `packages/core/tests/database-relation-write.test.ts`.
- **Arabic and RTL:** picker mirrors; titles `dir="auto"`; Arabic search folds per DBS-100.

### DBS-261 Two-way pairing and the repair job

- **Parent / sub-features:** DBS-020, DBS-020.2. Children: none.
- **What it does:** a two-way relation maintains the paired property on the target database; a repair job fixes drift.
- **Rules and edge cases:**
  1. Adding or removing a link updates both sides in one transaction (DBS-020 acceptance, pinned).
  2. Renaming the paired property is allowed independently; the pairing is by property id, not name (proposal).
  3. The paired property cannot be deleted while the relation exists; deleting the relation property offers "delete both sides" or "keep the other side as a one-way relation" (proposal).
  4. Drift (a link present on one side only, possible after a crash mid-write) is fixed by a repair job that reconciles from the side with the newer edit timestamp, logging every change (DBS-020.2, expanded; proposal details).
  5. The repair job runs on database open and on a daily schedule (proposal); its report lands in the database's activity view.
- **Data:** pairing metadata on both property configs (`pairedPropertyId` both directions).
- **API and events:** `relation.repaired` event with counts.
- **UI:** repair report in the activity view.
- **Repo placement:** core `packages/core/src/databases/relations.ts` (new), repair in `packages/db/src/repos/relations.ts` (new), tests `packages/core/tests/relations.test.ts` (new) with a drift fixture.
- **Dependencies:** DBS-001, DBS-020, DBS-247 (activity view pattern).
- **Acceptance:**
  - [ ] Same-transaction pairing tested with a failure injection.
  - [ ] Repair job reconciles the drift fixture with the expected log.
  - [ ] Delete-side choices tested.
- **Test plan:** unit; integration.
- **Sources:** two-way sync per `appflowy-inventory-02-databases-views.md` (verified as a concept); repair design proposal.
- **Baseline:** [x] pairing and repair: `packages/db/src/repos/database-relations.ts` and `apps/web/src/components/databases/DatabaseDanglingRepair.tsx`; covered by `packages/core/tests/database-relation-dangling.test.ts`.
- **Arabic and RTL:** activity entries localize.

### DBS-262 Relation limits and cardinality

- **Parent / sub-features:** DBS-020. Children: DBS-260 rule 5.
- **What it does:** the `limit: 'one' | 'many'` config and what changes when it changes.
- **Rules and edge cases:**
  1. Default is `many`; `one` stores at most one row id (DBS-020 config, pinned).
  2. Changing `many` to `one` with existing multi-link cells keeps the first link (by insertion order) and marks the cell with a data-issue chip listing what was unlinked; the removed ids are recorded in history (proposal; no silent loss).
  3. Changing `one` to `many` is lossless.
  4. Two-way relations enforce the stricter side's limit on both directions (proposal; a one-to-many relation refuses a second link on the "one" side with a reason).
  5. Rollups over a `one` relation skip array semantics and treat the value as scalar (DBS-150 family rule, proposal).
- **Data:** config per DBS-020.
- **API and events:** none.
- **UI:** limit picker in property settings; data-issue chips.
- **Repo placement:** as DBS-261; tests in the same suite.
- **Dependencies:** DBS-020, DBS-150, DBS-260, DBS-261.
- **Acceptance:**
  - [ ] Narrowing with unlink record tested.
  - [ ] Cross-side enforcement tested.
  - [ ] Scalar rollup treatment tested.
- **Test plan:** unit.
- **Sources:** proposal; grounded on the DBS-020 config.
- **Baseline:** [x] `DATABASE_LIMITS.relations` (1000) and `validateRelationConfig` in `packages/core/src/databases/relation.ts`; covered by `packages/core/tests/database-relation-caps.test.ts`.
- **Arabic and RTL:** chips and settings localize.

### DBS-263 Sub-items and parent property

- **Parent / sub-features:** DBS-020.5. Children: DBS-264.
- **What it does:** a self relation that models row hierarchy: parent property, sub-items display, and cycle handling.
- **Rules and edge cases:**
  1. Sub-items are a self relation marked as the database's hierarchy relation (one per database, proposal); the reverse side displays as "Sub-items".
  2. Views can nest rows by the hierarchy with expand/collapse state per user (local state); depth renders to 3 levels, deeper reachable through the row page (proposal; matches the page-tree cap philosophy in BLK-002 rule 8).
  3. Setting a parent that would create a cycle is refused with the cycle path shown (proposal; unlike rollup cycles which are allowed-but-detected per DBS-020, hierarchy cycles break the tree UI, so they refuse).
  4. Filters apply to all rows regardless of nesting; a matching child of a non-matching parent shows with a "parent hidden by filter" indicator (proposal; Coda's ghost-row concept in `coda-inventory-02-automations-packs-pricing.md` section 3, verified as a concept, adapted).
  5. Moving a row under a new parent is one relation edit; sub-item counts aggregate live.
- **Data:** `hierarchy: true` marker on the relation property config (proposal).
- **API and events:** none new.
- **UI:** nested rows, expand state, cycle error, hidden-parent indicator.
- **Repo placement:** core in `packages/core/src/databases/relations.ts` (new), web nested rendering (new), tests (new).
- **Dependencies:** DBS-020, DBS-040, DBS-100, BLK-002.
- **Acceptance:**
  - [ ] Cycle refusal with path display tested.
  - [ ] Hidden-parent indicator tested.
  - [ ] Depth cap and row-page escape tested.
- **Test plan:** unit; UI.
- **Sources:** sub-items per DBS-020.5 (short entry, authority LANES and parent); ghost-row concept per `coda-inventory-02-automations-packs-pricing.md` section 3 (verified as a concept); cycle policy proposal.
- **Baseline:** [ ] no sub-items or parent property: `packages/core/src/databases/relation.ts` is one generic relation and nothing names a parent, sub-item or child.
- **Arabic and RTL:** nesting indents flip in RTL; indicators localize.

### DBS-264 Relation filters

- **Parent / sub-features:** DBS-020.4, DBS-031 (filters). Children: DBS-263.
- **What it does:** filtering rows by their relations: linked to chosen rows, linked to anything, not linked.
- **Rules and edge cases:**
  1. Operators: `contains` (any of the chosen rows is linked), `does not contain`, `is empty`, `is not empty` (proposal set; membership semantics per DBS-111, emptiness per DBS-124).
  2. Chained filtering ("rows whose related row's Status is Done") composes a relation filter with a condition on the target database, one hop only in v1 (proposal; deeper chains are v2).
  3. The chosen-row picker in the filter bar reuses DBS-260's picker (search, recency, permission exclusion).
  4. Filtering on a relation to a database the viewer cannot read shows the filter but matches nothing (proposal; no permission error on a saved view others can read).
- **Data:** filter group clauses per DBS-101 with a `relation` clause type.
- **API and events:** none.
- **UI:** filter bar relation clause with the row picker.
- **Repo placement:** core `packages/core/src/databases/filters.ts` (new), tests (new).
- **Dependencies:** DBS-020, DBS-031, DBS-101, DBS-111, DBS-124, DBS-260, PRM entries.
- **Acceptance:**
  - [ ] Each operator tested.
  - [ ] One-hop chain tested; deeper chain refused with a reason.
  - [ ] Unreadable-target rule tested.
- **Test plan:** unit.
- **Sources:** relation filtering per `appflowy-inventory-02-databases-views.md` (verified as a concept); operator set and chain depth proposal.
- **Baseline:** [x] relations filter through `relation.contains`, `relation.does_not_contain` and the count operators in `packages/core/src/databases/operators.ts`; covered by `packages/core/tests/database-filters.test.ts`.
- **Arabic and RTL:** filter bar mirrors; operator labels localize.

### DBS-265 Dependency graph for computed properties

- **Parent / sub-features:** DBS-021, DBS-022. Children: DBS-150 to DBS-164.
- **What it does:** formula and rollup values recompute when their inputs change; the dependency graph decides what recomputes and detects cycles.
- **Rules and edge cases:**
  1. The graph's nodes are computed properties; edges come from property references in formulas and from rollup source relations (proposal).
  2. A write invalidates exactly the reachable downstream nodes; recompute is lazy (on read) with a write-through cache (proposal; the cache invalidates, it does not precompute).
  3. Cycles are detected at config save time and refused with the cycle path (formula A references B references A); rollup traversal cycles at read time stop at depth 5 per DBS-020 (the two cycle kinds are different: config cycles refuse, data cycles truncate, pinned).
  4. A recomputed value equal to the previous one does not bump the row's last-edited time (DBS-019 semantics; edits are user actions, not recomputation, proposal).
  5. Graph state is derived from property configs at load, not persisted (proposal; no drift source).
- **Data:** in-memory graph; cached computed values on row records (cache fields per the formula entries, `unknown` storage detail until implementation).
- **API and events:** none new.
- **UI:** save-time cycle error with the path.
- **Repo placement:** core `packages/core/src/databases/dependency-graph.ts` (new), tests `packages/core/tests/dependency-graph.test.ts` (new).
- **Dependencies:** DBS-019, DBS-020, DBS-021, DBS-022.
- **Acceptance:**
  - [ ] Invalidation reaches exactly the downstream set (fixture graph).
  - [ ] Save-time cycle refusal and read-time depth cutoff both tested.
  - [ ] No last-edited bump on equal recompute, tested.
- **Test plan:** unit with fixture graphs.
- **Sources:** proposal; depth-5 rule pinned from DBS-020 (short entry, authority LANES and parent).
- **Baseline:** [x] the computed-property dependency graph is `packages/core/src/databases/formula/deps.ts` (`detectCycles`, `formulaOrder` in `formula/recompute.ts`); covered by `packages/core/tests/database-formula-recompute.test.ts`.
- **Arabic and RTL:** error text localizes.

### DBS-266 Chained rollups over relation paths

- **Parent / sub-features:** DBS-021, DBS-150 family. Children: DBS-265.
- **What it does:** a rollup can source from a rollup on the target database (rollup of a rollup), bounded by the depth rule.
- **Rules and edge cases:**
  1. Chaining is allowed; each hop consumes one depth level of the DBS-020 depth-5 budget (proposal).
  2. A chain touching a data cycle returns the partial aggregation up to the cutoff and marks the cell "partial (cycle)" with the cutoff depth (proposal; per DBS-020's detect-not-block policy).
  3. Aggregation over an empty relation follows the DBS-150 family empty-set rules (count is 0, sum is 0, average and min/max are empty, per the aggregation entries).
  4. Percent-style rollups (fraction of checked, fraction of values matching) compute over the linked set only; a linked set of zero shows empty, never NaN (proposal).
- **Data:** rollup config `{ relationPropertyId, targetPropertyId, aggregation }` per DBS-021.
- **API and events:** none.
- **UI:** the partial marker tooltip.
- **Repo placement:** core in `packages/core/src/databases/rollups.ts` (new), tests with chain fixtures (new).
- **Dependencies:** DBS-020, DBS-021, DBS-150, DBS-265.
- **Acceptance:**
  - [ ] Depth budget across a 6-hop chain tested (cutoff at 5, partial marker).
  - [ ] Empty-set behaviors per aggregation tested.
- **Test plan:** unit fixtures.
- **Sources:** rollup chaining exists as a concept in `notion-inventory-01-databases.md` (verified); depth and partial rules proposal.
- **Baseline:** [~] a rollup over a relation path works (`computeRollupTable` in `packages/core/src/databases/rollup.ts`), but a rollup of a rollup has no depth limit or cycle guard (DBS-163).
- **Arabic and RTL:** marker text localizes; numbers per DBS-182.

### DBS-267 Deleting databases and rows with incoming relations

- **Parent / sub-features:** DBS-020, DBS-070 (trash). Children: DBS-261.
- **What it does:** what happens to links when the target goes away.
- **Rules and edge cases:**
  1. Deleting a row removes its id from referencing cells (DBS-020 acceptance, pinned); the removal records in history for undo.
  2. Restoring the row from trash restores its ids into referencing cells (the tombstone keeps the inbound list, proposal; restore is exact).
  3. Deleting a database warns with the count of incoming relation properties from other databases; confirming removes those properties' values and marks the properties "target deleted" rather than deleting them (proposal; the schema survives a restore).
  4. Restoring the database re-links values from the tombstone (proposal).
  5. Permanent delete (empty trash) finalizes: "target deleted" properties become plain text snapshots of the titles they last showed (proposal; nothing dangles forever).
- **Data:** tombstone records with inbound-link lists (new migration, number assigned at implementation).
- **API and events:** trash and restore events per DBS-070.
- **UI:** delete warning with counts; target-deleted property state.
- **Repo placement:** db repo trash handling `packages/db/src/repos/databases.ts` (new), core helpers (new), tests (new).
- **Dependencies:** DBS-020, DBS-070, DBS-261.
- **Acceptance:**
  - [ ] Delete-restore exactness tested (ids back in cells).
  - [ ] Database delete warning count tested.
  - [ ] Permanent-delete snapshot tested.
- **Test plan:** integration.
- **Sources:** target-row deletion per DBS-020 acceptance (short entry, authority LANES and parent); tombstone design proposal.
- **Baseline:** [x] deleting a row or database with incoming relations leaves dangling links that `apps/web/src/components/databases/DatabaseDanglingRepair.tsx` repairs, tested by `packages/core/tests/database-relation-dangling.test.ts`.
- **Arabic and RTL:** warnings and states localize.

### DBS-268 Relation display modes

- **Parent / sub-features:** DBS-020. Children: DBS-200 (grid), DBS-205 (gallery), DBS-204 (board).
- **What it does:** how a relation cell renders in each view: chips, counts, or a preview field.
- **Rules and edge cases:**
  1. Grid cells show up to 3 chips then "+N"; the chip shows the related row's title and icon (proposal).
  2. An optional display mode shows one chosen property of the first linked row inline ("show Status of the linked project") instead of chips (proposal; one hop, read-only).
  3. Board and gallery cards show the count plus the first chip; the full list is one click to the row panel (DBS-230).
  4. Chip click navigates to the related row's panel; chip hover shows the preview card (DBS-210 rule pattern, proposal).
  5. Export renders relation cells as comma-separated titles (DBS-176 family rule; ids are meaningless outside).
- **Data:** display mode on the property config (proposal).
- **API and events:** none.
- **UI:** chips, count, inline display field, hover card.
- **Repo placement:** web cell renderers (new), tests (new).
- **Dependencies:** DBS-020, DBS-176, DBS-200, DBS-204, DBS-205, DBS-230.
- **Acceptance:**
  - [ ] Each display mode rendered and tested per view.
  - [ ] Export title rendering tested.
- **Test plan:** UI; unit.
- **Sources:** proposal.
- **Baseline:** [ ] no relation display modes: `packages/core/src/databases/relation.ts` has no display setting and `apps/web/src/components/databases/DatabaseRelationSources.tsx` renders one list.
- **Arabic and RTL:** chips `dir="auto"`; the "+N" pattern localizes (Arabic numerals per LAN-006).

### DBS-269 Relation performance and fan-out limits

- **Parent / sub-features:** DBS-020. Children: DBS-265.
- **What it does:** relations can fan out wide; the system stays fast and honest about truncation.
- **Rules and edge cases:**
  1. A relation cell holds at most 1,000 links; adding past the cap refuses with a reason (proposal; cells are not lists of record).
  2. Rollups over more than 10,000 linked rows aggregate over the first 10,000 in relation order and mark the result "partial (limit)" (proposal; same honesty rule as DBS-266 rule 2).
  3. The picker (DBS-260) paginates at 50; bulk link operations (DBS-072) confirm over 100 links (proposal).
  4. Nested hierarchy rendering (DBS-263) caps expanded subtrees at 500 rows per view with a "show more" pager (proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** partial markers, pagers, confirms.
- **Repo placement:** as DBS-261; tests in the same suite.
- **Dependencies:** DBS-020, DBS-072, DBS-150, DBS-260, DBS-263, DBS-266.
- **Acceptance:**
  - [ ] Link cap refusal tested.
  - [ ] Rollup partial marker tested with a generated 10,001-row fixture.
  - [ ] Subtree pager tested.
- **Test plan:** unit; generated-fixture performance test.
- **Sources:** proposal.
- **Baseline:** [~] fan-out is capped at 1000 related rows per property (`DATABASE_LIMITS.relations`), tested by `packages/core/tests/database-relation-caps.test.ts`.
- **Arabic and RTL:** markers and pagers localize.
