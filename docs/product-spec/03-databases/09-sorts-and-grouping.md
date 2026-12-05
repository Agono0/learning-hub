# 03.09 Sorts and grouping reference (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (sorts and groups verified; incremental sort for speed verified), `../research/notion-inventory-01-databases.md` (sort and group concepts).

Every entry refines DBS-032 (sorts) or DBS-033 (groups) and runs inside the query engine (DBS-003). Empty placement for sorts is global in DBS-138; the "no value" group is global in DBS-146. Locale collation details live in DBS-131.

### DBS-130 Sort model, stability and multi-level ordering

- **Parent / sub-features:** DBS-032. Children: DBS-131 through DBS-138, DBS-139.
- **What it does:** a view holds an ordered list of sort clauses; the engine applies them in order and the final order is stable and reproducible.
- **Rules and edge cases:**
  1. Sorting is stable: equal keys keep their previous relative order, with row position (fractional key, BLK-004 analogue for rows) as the final tie-break.
  2. A maximum of 8 sort clauses per view (proposal); the ninth is refused with a hint to combine or remove.
  3. Each clause is `{ propertyId, direction: 'asc' | 'desc' }`; direction defaults to asc.
  4. Sorting by a deleted property leaves the clause as "missing property"; it is ignored at query time and shown with a warning in the editor, mirroring DBS-108 rule 2.
  5. Editing a cell that participates in the first sort key repositions the row incrementally (DBS-003 rule); rows never jump to the end on edit.
  6. Sort direction applies to the compared key only; empty placement follows DBS-138 regardless of direction.
- **Data:** `sorts` array in the view config JSON (DBS-002). No migration.
- **API and events:** part of view config payloads; plan exposes per-clause pushdown flags.
- **UI:** sort rows in the view settings panel (DBS-030) with property picker, direction toggle, drag to reorder, delete.
- **Repo placement:** core `packages/core/src/databases/sort.ts` (new), tests `packages/core/tests/sort.test.ts` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-030, DBS-138.
- **Acceptance:**
  - [ ] Stability and tie-break tested with equal keys.
  - [ ] 8-clause limit and missing-property behavior tested.
  - [ ] Incremental reposition on edit tested (benchmark and behavior).
- **Test plan:** unit; property test on random data asserting a total, stable order; benchmark.
- **Sources:** AppFlowy incremental sort and multi-sort verified in `appflowy-inventory-02-databases-views.md`; limits are proposals.
- **Baseline:** [x] `sort.ts` (`compareRows`, `compareCells`, `defaultSortContext`) applies the view's sort list with row position as the final tie-break, capped at 8 clauses (`DATABASE_LIMITS.sorts`); covered by `packages/core/tests/database-view-sort-cap.test.ts` and `database-query.test.ts`.
- **Arabic and RTL:** sort direction icons mirror in RTL; ordering logic is direction-neutral.

### DBS-131 Text sort collation and locale

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** text sorts with locale-aware collation, so Arabic, accented Latin and mixed text order the way readers expect.
- **Rules and edge cases:**
  1. Default collation is `Intl.Collator` with the view's locale (workspace language), sensitivity base (case- and accent-insensitive at the primary level), and numeric collation on ("item 2" before "item 10").
  2. A per-clause `locale` override exists for views that mix languages (proposal).
  3. Arabic sorts by Arabic collation rules when the locale is Arabic: alef forms and diacritics affect only tie-breaking levels, not the primary order (proposal; fixture list reviewed with DBS-125's).
  4. Arabic-Indic digits collate with their Western equivalents under numeric collation (١٠ after ٩), tested.
  5. Emoji and symbols sort after letters in the root collation; this is pinned with fixtures because ICU versions differ (proposal).
  6. Collation never pushes down to SQL `ORDER BY` unless the collation matches the database collation exactly; otherwise in-memory, flagged in the plan (proposal).
- **Data:** clause option `{ locale?: string }`; no stored collation results.
- **API and events:** plan flag `pushdown: full | none` per clause.
- **UI:** locale override in the clause's option menu; nothing else visible.
- **Repo placement:** core `packages/core/src/databases/sort-text.ts` (new), tests `packages/core/tests/sort-text.test.ts` (new) with Arabic, French, German and mixed fixtures.
- **Dependencies:** DBS-003, DBS-011, DBS-130, LAN-001, LAN-006.
- **Acceptance:**
  - [ ] Fixture orders asserted per locale, including numeric collation and Arabic-Indic digits.
  - [ ] Pushdown flag test.
  - [ ] Locale override test.
- **Test plan:** unit fixtures; fuzz asserting comparator transitivity (no inconsistent ordering crashes).
- **Sources:** ICU collator behavior is platform knowledge `[unverified]` per platform; fixture-based pinning is our guard (proposal).
- **Baseline:** [x] text collates through `Intl.Collator(locale, {numeric:true, sensitivity:'variant'})` at `packages/core/src/databases/sort.ts:42`; covered by `packages/core/tests/database-query.test.ts`.
- **Arabic and RTL:** this entry owns Arabic ordering; mixed Arabic/Latin titles order by the dominant script of each title under the Arabic collation.

### DBS-132 Number sort

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** sorts numeric properties by stored value.
- **Rules and edge cases:**
  1. Comparison is on stored numbers; formatting (thousands separators, currency symbols, percent display) never affects order.
  2. Percent and currency values compare after unit normalization (DBS-104 rules 2 and 3).
  3. Junk values sort as empty and raise the data issue badge (DBS-124 rule 4, DBS-138).
  4. NaN and Infinity cannot be stored (DBS-104 rule 6), so the comparator never sees them; a test asserts the guard.
  5. Numeric sort pushes down to SQL with the numeric index when present (DBS-105 rule 5).
- **Data:** none beyond DBS-130 clause shape.
- **API and events:** plan flag as DBS-131.
- **UI:** none specific.
- **Repo placement:** core `packages/core/src/databases/sort-number.ts` (new), tests `packages/core/tests/sort-number.test.ts` (new).
- **Dependencies:** DBS-003, DBS-012, DBS-130.
- **Acceptance:**
  - [ ] Format-independent order test.
  - [ ] Unit normalization order test.
  - [ ] Guard test for NaN and Infinity.
- **Test plan:** unit; fuzz for comparator transitivity.
- **Sources:** proposal.
- **Baseline:** [x] numbers compare as stored in `compareCells` (`packages/core/src/databases/sort.ts:82`); covered by `packages/core/tests/database-query.test.ts`.
- **Arabic and RTL:** numeral display choice never changes order.

### DBS-133 Date sort

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** sorts date and datetime properties chronologically.
- **Rules and edge cases:**
  1. Comparison is on the absolute instant; display zone and calendar never affect order.
  2. Date-only values sort at the start of their day in the view's time zone (CAL-004), pinned with a fixture.
  3. Range values sort by their start; rows with equal starts order by end; open-ended ranges last among equal starts (proposal).
  4. Inverted ranges (data issue, DBS-115 rule 3) sort by start and carry the badge.
  5. Empty placement follows DBS-138.
- **Data:** none beyond DBS-130.
- **API and events:** plan flag as DBS-131.
- **UI:** none specific.
- **Repo placement:** core `packages/core/src/databases/sort-date.ts` (new), tests `packages/core/tests/sort-date.test.ts` (new).
- **Dependencies:** DBS-003, DBS-014, DBS-130, CAL-004.
- **Acceptance:**
  - [ ] Instant-not-display order test across zones.
  - [ ] Range tie-break test.
  - [ ] Date-only day-start fixture test.
- **Test plan:** unit fixtures across two zones.
- **Sources:** proposal.
- **Baseline:** [x] dates compare by start in `compareCells` (`packages/core/src/databases/sort.ts`), and created and edited stamps sort through the same path; covered by `packages/core/tests/database-query.test.ts`.
- **Arabic and RTL:** Hijri display never changes chronological order.

### DBS-134 Select and status sort by option order

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** select and status properties sort by the option order defined in the property config, not alphabetically.
- **Rules and edge cases:**
  1. Asc means the property's option order top to bottom; desc reverses it.
  2. Reordering options in the property config re-sorts existing views without touching their configs (test).
  3. Rows with a deleted option sort after all defined options and before empty (proposal), with the data issue badge.
  4. Multi-select sorts by the first option in property order present in the row (proposal; documented because other choices are defensible).
  5. Status groups (to do, doing, done buckets) sort by group order, then option order within the group (proposal).
- **Data:** none beyond DBS-130.
- **API and events:** none specific.
- **UI:** none specific; the option order editor lives in the property settings (DBS-013).
- **Repo placement:** core `packages/core/src/databases/sort-select.ts` (new), tests `packages/core/tests/sort-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-130.
- **Acceptance:**
  - [ ] Option-reorder re-sort test.
  - [ ] Deleted-option placement test.
  - [ ] Multi-select first-option rule test.
- **Test plan:** unit fixtures.
- **Sources:** option order as the natural sort for selects, concept in `appflowy-inventory-02-databases-views.md` (verified options have order; sort semantics ours).
- **Baseline:** [x] a select cell sorts by its option position, and a deleted option sorts after every defined option and before empty (`packages/core/src/databases/sort.ts:60`); covered by `packages/core/tests/database-query.test.ts`.
- **Arabic and RTL:** option labels are irrelevant to order; no direction-specific behavior.

### DBS-135 Checkbox, people, relation, rollup and formula sort

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** the remaining sortable types each get a defined order so the sort menu never silently disables a property.
- **Rules and edge cases:**
  1. Checkbox: unchecked before checked ascending. Descending reverses.
  2. People: by display name with locale collation (DBS-131); former members sort by their stored name snapshot (proposal). Multi-person cells sort by the first person's name in collation order.
  3. Relation: by related row count ascending or descending; ties by first related title in collation order (proposal). Sorting by related titles directly is not offered.
  4. Rollup: by computed value with the result-type comparator (number, date, or text collation); list-valued rollups are not sortable and the menu explains why (proposal).
  5. Formula: by computed value with the declared result-type comparator (DBS-063); error values sort as empty (DBS-138) and keep their error badge.
  6. None of these push down to SQL except checkbox (boolean column); plan tests assert flags per type (proposal).
- **Data:** none beyond DBS-130.
- **API and events:** plan flags as DBS-131.
- **UI:** the sort menu lists every property; unsortable kinds (list rollup) show a reason tooltip instead of vanishing.
- **Repo placement:** core `packages/core/src/databases/sort-misc.ts` (new), tests `packages/core/tests/sort-misc.test.ts` (new).
- **Dependencies:** DBS-003, DBS-015, DBS-017, DBS-020, DBS-021, DBS-022, DBS-063, DBS-130, DBS-131.
- **Acceptance:**
  - [ ] Per-type comparator tests.
  - [ ] Unsortable-kind reason shown (UI test).
  - [ ] Plan flags per type asserted.
- **Test plan:** unit fixtures; UI menu test.
- **Sources:** proposal.
- **Baseline:** [~] checkbox, relation, rollup and formula cells have an order in `compareCells` (`packages/core/src/databases/sort.ts:106-140`), but a people property does not exist, so that part of the entry has nothing to sort.
- **Arabic and RTL:** people name sorting uses the collation of DBS-131, so Arabic names order correctly.

### DBS-136 Sort persistence and per-user overrides

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** view sorts are shared through the view config, while a user can temporarily re-sort a table without changing the shared view.
- **Rules and edge cases:**
  1. Clicking a table column header cycles a temporary sort: asc, desc, back to the view's saved sort.
  2. A temporary sort never syncs and never survives reload; the column header shows a "temporary" marker (proposal).
  3. Choosing "save as view sort" copies the temporary clause into the view config, subject to the 8-clause limit (DBS-130 rule 2).
  4. Temporary sorts compose with grouping: groups keep their order, rows re-sort within each group.
- **Data:** temporary sort lives in memory only; saved sort in the view config (DBS-002).
- **API and events:** none new.
- **UI:** header markers (asc arrow, desc arrow, temporary dot), "save as view sort" menu item.
- **Repo placement:** web `apps/web/src/components/database/useTempSort.ts` (new), tests `apps/web/tests/temp-sort.test.ts` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-040, DBS-130.
- **Acceptance:**
  - [ ] Cycle order and non-persistence tested.
  - [ ] Save-as-view-sort path tested including the limit refusal.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] sorts are stored in the view config and survive a reload (`packages/core/src/databases/views.ts`, `view-config.ts`); there is no per-user override layer, so two readers of one view share its sorts.
- **Arabic and RTL:** header arrows mirror in RTL.

### DBS-137 Sort performance and pushdown rules

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** defines when a sort runs in SQL versus in memory, and the budget both must meet.
- **Rules and edge cases:**
  1. Pushdown is allowed when every clause is on an indexed, simply-typed column with a matching collation; otherwise the whole sort runs in memory on the windowed result (proposal).
  2. Mixed sorts (one pushdown-able, one not) run fully in memory; partial SQL ordering is never trusted (proposal).
  3. Budget: 100,000 rows with 2 sorts resolve the first window in under 150 ms (proposal, matches DBS-003).
  4. The plan object records the decision and reason per clause for tests and debugging.
  5. Incremental edit path: editing one row re-inserts it by binary search in the sorted window; full re-sort only on clause or collation change (proposal).
- **Data:** none.
- **API and events:** plan object with `decision` and `reason` per clause.
- **UI:** none.
- **Repo placement:** core `packages/core/src/databases/sort-plan.ts` (new), db pushdown `packages/db/src/repos/db-rows.ts` (new), tests `packages/core/tests/sort-plan.test.ts` (new).
- **Dependencies:** DBS-003, DBS-006, DBS-130, DBS-131.
- **Acceptance:**
  - [ ] Plan decisions tested for the allow, mixed and collation-mismatch cases.
  - [ ] Budget benchmark test.
  - [ ] Incremental insert position test.
- **Test plan:** unit plan tests; benchmark.
- **Sources:** AppFlowy incremental sort verified in `appflowy-inventory-02-databases-views.md`; budgets proposal.
- **Baseline:** [ ] no pushdown and no sort benchmark: `query.ts:4` states it does not claim SQL pushdown, and nothing in `packages/core/src/databases/sort.ts` uses an index.
- **Arabic and RTL:** collation matching decides pushdown; Arabic collation almost always means in-memory, which the plan must record, not hide.

### DBS-138 Empty placement in sorts (global rule)

- **Parent / sub-features:** DBS-130, DBS-124. Children: none.
- **What it does:** one rule decides where empty and junk-valued rows land in every sort, so per-type entries stay consistent.
- **Rules and edge cases:**
  1. Empty values sort last in both ascending and descending order. This is the single global rule; no per-type exceptions.
  2. Junk values sort with empties (DBS-124 rule 4) and keep the data issue badge.
  3. Formula errors sort with empties (DBS-122 rule 2).
  4. A view option `emptiesFirst` flips placement for that view only (proposal); the option is off by default.
  5. The conformance test suite (DBS-124 acceptance) also asserts empty placement for every sortable type.
- **Data:** view option `emptiesFirst?: boolean` in the view config.
- **API and events:** none specific.
- **UI:** toggle in the view settings panel.
- **Repo placement:** core `packages/core/src/databases/sort.ts` (new), conformance tests as DBS-124.
- **Dependencies:** DBS-003, DBS-124, DBS-130.
- **Acceptance:**
  - [ ] Conformance assertion over every sortable type.
  - [ ] `emptiesFirst` toggle test.
- **Test plan:** conformance suite.
- **Sources:** proposal.
- **Baseline:** [x] empty cells place last by default with a per-view `emptiesFirst` flag (`packages/core/src/databases/sort.ts:34`, `emptyCell` in `filters.ts`); covered by `packages/core/tests/database-query.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-139 Manual order versus automatic sorts

- **Parent / sub-features:** DBS-130. Children: none.
- **What it does:** a view with no sorts is in manual order and rows can be dragged; adding a sort suspends manual ordering.
- **Rules and edge cases:**
  1. Manual order is the row `position` fractional key (DBS-001); new rows in a manual view insert at the top (proposal) with a setting to append at the bottom.
  2. With any sort clause active, drag-to-reorder is disabled with a hint "sorted views order themselves"; removing all clauses restores the last manual order, which is kept while sorted (proposal).
  3. Moving a row in a sorted view is possible only by editing the sorted property; the UI offers "edit value" as the drop action instead of failing silently (proposal).
  4. New rows in a sorted view land at their computed position immediately after the required properties are filled; before that they sit in a drafts strip at the top (proposal).
- **Data:** row `position` (DBS-001); a per-view `manualInsertAt: 'top' | 'bottom'` setting.
- **API and events:** none new.
- **UI:** drag hint, drafts strip, insert position setting.
- **Repo placement:** core position logic in `packages/core/src/databases/rows.ts` (new), web behaviors `apps/web/src/components/database/` (new files), tests `packages/core/tests/rows-order.test.ts` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-003, DBS-130.
- **Acceptance:**
  - [ ] Manual order survives a sort-and-unsort round trip (test).
  - [ ] Drafts strip behavior tested.
  - [ ] Insert position setting tested both ways.
- **Test plan:** unit and UI tests.
- **Sources:** proposal.
- **Baseline:** [~] row `position` is the final tie-break in every sort (`packages/core/src/databases/sort.ts:195`), but there is no manual sort mode that a reader can drag.
- **Arabic and RTL:** drag affordances mirror in RTL.

### DBS-140 Group model and derived group keys

- **Parent / sub-features:** DBS-033. Children: DBS-141 through DBS-148.
- **What it does:** a view can group rows by one property; each distinct key forms a group with its own row list, count and collapse state.
- **Rules and edge cases:**
  1. One grouping level per view in the first implementation; nested grouping is a separate later entry, not assumed anywhere (proposal).
  2. Group keys derive from the property value through a per-type bucketing function (DBS-141 to DBS-145); the bucketing function is pure and tested per type.
  3. Group order follows the type's natural order (option order, chronological, collation) with a view option to reverse.
  4. Rows re-group incrementally on edit, like sorts (DBS-137 rule 5).
  5. A grouping on a deleted property shows the "missing property" warning and falls back to ungrouped (mirrors DBS-130 rule 4).
  6. Group membership never duplicates a row; multi-valued bucketing (people, multi-select, relation) places a row in the single first group by the type's tie rule (proposal, documented per type).
- **Data:** `group: { propertyId, reverse?: boolean, hideEmpty?: boolean }` in the view config.
- **API and events:** part of the view query result: `groups: [{ key, label, count, rows }]` windowed per group.
- **UI:** group headers with count, collapse toggle, per-group "add row" action.
- **Repo placement:** core `packages/core/src/databases/group.ts` (new), tests `packages/core/tests/group.test.ts` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-033.
- **Acceptance:**
  - [ ] Bucketing purity tests per type.
  - [ ] No-duplication rule tested for multi-valued types.
  - [ ] Missing-property fallback tested.
- **Test plan:** unit; property test asserting partition (every row in exactly one group).
- **Sources:** AppFlowy grouping verified in `appflowy-inventory-02-databases-views.md`; tie rules proposal.
- **Baseline:** [x] grouping is derived from the sorted result in `query.ts:178-212` and rendered as headers by `groupId` and `groupedGridRows` in `packages/core/src/databases/grid-groups.ts`; covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** group labels are localized; headers lay out in RTL.

### DBS-141 Grouping by select and status

- **Parent / sub-features:** DBS-140. Children: none.
- **What it does:** groups rows by their chosen option; status properties group by status group buckets first.
- **Rules and edge cases:**
  1. Group order follows the property's option order; the reverse option flips it.
  2. Rows with a deleted option land in a "missing option" group after defined options (proposal).
  3. Multi-select rows join the group of their first option in option order (DBS-134 rule 4, same tie rule, one place documented).
  4. Status properties group by the status group (to do, doing, done) when the view chooses "group by status group", else by option (proposal).
  5. Empty-option groups (defined option, no rows) show by default so the board layout is stable; the view's `hideEmpty` hides them (DBS-140 data).
- **Data:** none beyond DBS-140.
- **API and events:** none specific.
- **UI:** as DBS-140; board view uses these groups as columns (DBS-041).
- **Repo placement:** core `packages/core/src/databases/group-select.ts` (new), tests `packages/core/tests/group-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-140.
- **Acceptance:**
  - [ ] Missing-option group test.
  - [ ] Multi-select tie rule test.
  - [ ] hideEmpty behavior test.
- **Test plan:** unit fixtures.
- **Sources:** AppFlowy board grouping verified in `appflowy-inventory-03-boards.md`; tie rules proposal.
- **Baseline:** [x] select and multi-select group keys are the option ids and the groups order by option position (`query.ts:186-205`); covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** group headers mirror in RTL; option order is direction-neutral.

### DBS-142 Grouping by date buckets

- **Parent / sub-features:** DBS-140. Children: none.
- **What it does:** groups date values into calendar buckets the user chooses: day, week, month, quarter, year, or relative buckets.
- **Rules and edge cases:**
  1. Bucket granularity is a view setting: day, week (week-start setting, CAL-003), month, quarter, year.
  2. Relative mode buckets into: overdue, today, tomorrow, this week, later, no date (proposal); "later" holds everything beyond this week.
  3. Buckets resolve in the view's time zone (CAL-004); a zone change can move a row between day buckets (test as DBS-113 rule 4).
  4. Bucket order is chronological; reverse option flips it; "no date" follows DBS-146.
  5. Range values bucket by their start date (ties with DBS-133 rule 3).
  6. Relative buckets re-evaluate at day rollover while the view is open (DBS-114 rule 5).
- **Data:** `group.dateMode: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'relative'` in the group config.
- **API and events:** none specific.
- **UI:** granularity picker in the group settings; relative bucket labels localized.
- **Repo placement:** core `packages/core/src/databases/group-date.ts` (new), tests `packages/core/tests/group-date.test.ts` (new).
- **Dependencies:** DBS-003, DBS-014, DBS-140, CAL-003, CAL-004.
- **Acceptance:**
  - [ ] Each granularity has boundary fixtures, including week start on Saturday and Sunday.
  - [ ] Zone-change bucket move test.
  - [ ] Rollover re-evaluation test.
- **Test plan:** unit fixtures with injected clock and zone.
- **Sources:** proposal; date grouping as a concept in `notion-inventory-01-databases.md` (not verified in detail).
- **Baseline:** [x] date cells group through `dateGroup` in `packages/core/src/databases/filters.ts` (day, week, month and year buckets) and the groups order as text; covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** month and quarter bucket labels support Hijri display when enabled (CAL-003); bucketing itself is Gregorian.

### DBS-143 Grouping by people

- **Parent / sub-features:** DBS-140. Children: none.
- **What it does:** groups rows by person, for assignment boards and workload views.
- **Rules and edge cases:**
  1. Multi-person rows join the group of the first person in collation order of display names (proposal; one documented tie rule, consistent with DBS-135 rule 2).
  2. Group order is collation order of display names; former members group under their name snapshot (DBS-118 rule 3).
  3. The "me first" option puts the viewer's group first without changing stored order (proposal).
  4. Unassigned rows land in the "no value" group (DBS-146).
- **Data:** `group.peopleMeFirst?: boolean` in the group config.
- **API and events:** none specific.
- **UI:** avatars in group headers; counts per person.
- **Repo placement:** core `packages/core/src/databases/group-people.ts` (new), tests `packages/core/tests/group-people.test.ts` (new).
- **Dependencies:** DBS-003, DBS-017, DBS-140.
- **Acceptance:**
  - [ ] Tie rule, former member and "me first" each tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] no grouping by people: there is no people property type, and `query.ts:196` special-cases only multi_select, relation and date.
- **Arabic and RTL:** Arabic display names collate per DBS-131.

### DBS-144 Grouping by checkbox and formula

- **Parent / sub-features:** DBS-140. Children: none.
- **What it does:** checkbox groups into unchecked and checked; formulas group by their computed value bucketed per result type.
- **Rules and edge cases:**
  1. Checkbox group order ascending is unchecked first; reverse flips.
  2. Formula boolean results group like checkbox; text results group by exact value with collation order; number results group by exact value unless a bucket size is set (proposal: bucket size N groups into ranges [0,N), [N,2N), labels "0 to N-1").
  3. Formula errors land in an "error" group after value groups (proposal), distinct from "no value".
  4. Date formula results group with the date bucketing of DBS-142.
  5. Grouping by a list-valued formula is not offered, with a reason tooltip (as DBS-135 rule 4).
- **Data:** `group.numberBucketSize?: number` for numeric formula grouping.
- **API and events:** none specific.
- **UI:** bucket size field when the source is numeric.
- **Repo placement:** core `packages/core/src/databases/group-formula.ts` (new), tests `packages/core/tests/group-formula.test.ts` (new).
- **Dependencies:** DBS-003, DBS-015, DBS-022, DBS-063, DBS-140, DBS-142.
- **Acceptance:**
  - [ ] Error group versus no-value group distinction tested.
  - [ ] Number bucketing boundaries tested ([0,N) includes 0, excludes N).
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] checkbox and formula cells take the generic branch in `query.ts:201`, which groups on the cell text and orders groups by collation; covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** bucket labels localize numerals (LAN-006).

### DBS-145 Grouping by relation

- **Parent / sub-features:** DBS-140. Children: none.
- **What it does:** groups rows by their related row, for example tasks grouped by project.
- **Rules and edge cases:**
  1. Multi-relation rows join the group of the first related row by the target database's default sort (proposal; documented tie rule).
  2. Group labels are related row titles and update live on rename (test).
  3. Group order follows the target database's default view order; the reverse option flips it.
  4. Dangling references land in a "missing row" group with the data issue badge (proposal).
  5. Unrelated rows land in "no value" (DBS-146).
- **Data:** none beyond DBS-140.
- **API and events:** group labels resolve through the windowed row API (DBS-001).
- **UI:** group headers show the related row's icon and title; clicking a header opens that row.
- **Repo placement:** core `packages/core/src/databases/group-relation.ts` (new), tests `packages/core/tests/group-relation.test.ts` (new).
- **Dependencies:** DBS-003, DBS-020, DBS-140.
- **Acceptance:**
  - [ ] Tie rule, live rename and dangling group each tested.
- **Test plan:** unit with two linked databases.
- **Sources:** proposal.
- **Baseline:** [x] relation cells group per related row id (`query.ts:192`); covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** related row titles render with `dir="auto"`.

### DBS-146 The "no value" group and empty groups

- **Parent / sub-features:** DBS-140, DBS-124. Children: none.
- **What it does:** one rule decides where rows without a groupable value land, and when empty groups show.
- **Rules and edge cases:**
  1. Rows with empty or missing group values land in a "no value" group, placed last in ascending order and first when reversed (proposal, mirrors DBS-138's empties-last default flipped by direction here because reversal is explicit).
  2. The "no value" group can be hidden per view without hiding its rows from other views; hiding it in a board view hides those rows from the board with a count notice (proposal).
  3. Junk values land in "no value" and keep the data issue badge (DBS-124 rule 4).
  4. Groups with zero rows show by default for select and status (DBS-141 rule 5) and never for date, people, relation and formula groups (proposal; enumerated because the two behaviors differ deliberately).
- **Data:** `group.hideNoValue?: boolean` in the group config.
- **API and events:** none specific.
- **UI:** "no value" header style; hidden-count notice on boards.
- **Repo placement:** core `packages/core/src/databases/group.ts` (new), tests in the per-type group test files.
- **Dependencies:** DBS-003, DBS-124, DBS-140.
- **Acceptance:**
  - [ ] Placement both directions tested.
  - [ ] Hidden no-value board notice tested.
  - [ ] Per-type empty-group visibility matrix tested.
- **Test plan:** unit and UI tests.
- **Sources:** proposal.
- **Baseline:** [x] an empty cell groups under the null key labelled `No value`, always ordered last (`query.ts:186`, and `groupId(null)` returns the empty string in `grid-groups.ts`); covered by `packages/core/tests/database-grid-groups.test.ts`.
- **Arabic and RTL:** the "no value" label is translated.

### DBS-147 Group aggregates

- **Parent / sub-features:** DBS-140, DBS-050. Children: none.
- **What it does:** each group header can show per-property aggregates (count, sum, average, and the DBS-050 set) computed over the group's rows.
- **Rules and edge cases:**
  1. Group aggregates reuse the column calculation registry (DBS-050); an aggregation that exists for a column footer exists for group headers with identical semantics.
  2. Aggregates compute over the group's filtered rows (the view's filters apply first), tested with a filter that excludes rows.
  3. Aggregates update incrementally on cell edit (DBS-137 rule 5).
  4. Hidden "no value" group (DBS-146 rule 2) is excluded from its own aggregate display but the board notice shows its count.
  5. Aggregate config is per view: `groupAggregates: { propertyId, aggregation }[]` capped at 6 per view (proposal).
- **Data:** `groupAggregates` in the view config.
- **API and events:** aggregate results return with the group payload.
- **UI:** aggregate chips in group headers; configuration in the group settings.
- **Repo placement:** core `packages/core/src/databases/group-aggregates.ts` (new), tests `packages/core/tests/group-aggregates.test.ts` (new).
- **Dependencies:** DBS-003, DBS-050, DBS-140.
- **Acceptance:**
  - [ ] Registry reuse asserted by a test that iterates the registry.
  - [ ] Filtered-rows-only computation tested.
  - [ ] Cap of 6 enforced and shown.
- **Test plan:** unit; UI chip test.
- **Sources:** proposal.
- **Baseline:** [ ] no group aggregates: `QueryResult.groups` carries `key`, `label` and `rowIds` only (`packages/core/src/databases/types.ts`), and nothing sums a group.
- **Arabic and RTL:** aggregate labels and numbers localize (LAN-006).

### DBS-148 Group collapse state and persistence

- **Parent / sub-features:** DBS-140. Children: none.
- **What it does:** groups can be collapsed; the collapse state is per user and per view and syncs as local view state, not as shared view config.
- **Rules and edge cases:**
  1. Collapse state keys by group key, not position, so re-grouping data does not scramble collapse states (test with reordered groups).
  2. Collapse state is per-user local state (DBS-002 sub-feature 4), never shared; another user opening the view sees default expansion.
  3. A group whose key disappears (value edited away) keeps its collapse entry for 30 days so a transient edit does not lose the user's layout (proposal).
  4. "Collapse all" and "expand all" act on the current view only and are themselves local state.
  5. Collapsed groups show their count and aggregates without loading rows (windowing rule, DBS-140 API).
- **Data:** local view state `collapsedGroups: string[]` (group keys), stored per user per view (DBS-002 sub-feature 4 storage).
- **API and events:** none new.
- **UI:** chevron per group header; collapse all and expand all in the view menu.
- **Repo placement:** web `apps/web/src/components/database/groupCollapse.ts` (new), core key logic in `packages/core/src/databases/group.ts` (new), tests `apps/web/tests/group-collapse.test.ts` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-140.
- **Acceptance:**
  - [ ] Key-not-position stability test.
  - [ ] Per-user isolation test.
  - [ ] Collapsed groups do not load rows (query test).
- **Test plan:** unit and UI tests.
- **Sources:** proposal.
- **Baseline:** [~] collapsed groups are supported as a list of group ids (`groupedGridRows(result, collapsed)` in `packages/core/src/databases/grid-groups.ts`), but nothing persists that list per reader.
- **Arabic and RTL:** chevrons mirror in RTL.
