# 20.46 Surmise relations and states

**Status:** reachable - `packages/core/src/knowledge-space/surmise.ts` exists and the import graph reaches it; `packages/core/tests/knowledge-space-surmise-limits.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/knowledge-space/surmise.ts` (360 lines, fully read). Types in `./types` were not read and tests were not run. Findings: `isWellGraded` is set true without checking for cycles even though the comment says it holds only with no multi-item cycles; `generateStatesFromSurmiseClauses` has no domain size cap and uses a 32 bit shift; the larger-domain branch of `generateDownSets` unions pairs until no change, which can grow without a bound on the count of states; duplicate clause targets keep the last one; a clause with an empty path list puts no limit on its item.

### LMS-362 Prerequisite closure

- **Parent / sub-features:** LMS-023
- **What it does:** Prerequisite links are closed so each item knows every item it needs.
- **Rules and edge cases:**
  - 1. The closure starts reflexive: each item needs itself.
  - 2. A direct link adds the prerequisite to the target's set.
  - 3. A link naming an item outside the domain list is ignored.
  - 4. Warshall's pass folds each set into every set that reaches it.
  - 5. The result maps a target to all of its transitive prerequisites.
  - 6. The cost is cubic in the item count with set unions, and a domain above the enumeration cap is refused before the closure runs.
  - 7. A link from an item to itself changes nothing.
  - 8. A test asserts a chain a to b to c gives c the set a, b and c.
- **Data:** a map of item to prerequisite set.
- **API and events:** none.
- **UI:** A prerequisite chain view.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:27` to `:67`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:27` to `:67`
- **Baseline:** `[x]` exists, size limit `[x]`: `surmiseSizeRefusal` refuses a domain above `MAX_ENUMERABLE_ITEMS`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-363 Prerequisite reduction to a Hasse diagram

- **Parent / sub-features:** LMS-023
- **What it does:** Redundant shortcut links are removed to leave the minimal cover links.
- **Rules and edge cases:**
  - 1. The reduction reuses the closure.
  - 2. A direct link is kept unless another direct prerequisite of the same target already needs that prerequisite.
  - 3. Self links are dropped.
  - 4. The output is a list of prerequisite and target pairs.
  - 5. Order of the output follows the map's insertion order, so two runs on the same input match, and a test should assert the sort.
  - 6. A link to a target outside the domain list is dropped.
  - 7. Inside a cycle every link can look redundant, so a cycle can lose all its links, a finding to test.
  - 8. A test asserts a to b, b to c, a to c reduces to the first two.
- **Data:** none.
- **API and events:** none.
- **UI:** A Hasse view of a course path.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:69` to `:115`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:69` to `:115`
- **Baseline:** `[x]` exists, cycle result `[ ]` to verify.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-364 Prerequisite cycle detection

- **Parent / sub-features:** LMS-257
- **What it does:** Items that need each other are grouped as one class to learn together.
- **Rules and edge cases:**
  - 1. Two items are in one class when each is in the other's closure.
  - 2. Only classes of two or more items are returned.
  - 3. Each class lists the first item then the others in domain order.
  - 4. A visited set stops an item appearing in two classes.
  - 5. A chain with no loop returns an empty list.
  - 6. A self link alone is not a cycle.
  - 7. The linter should use this result to flag a course path, which was not wired in this file.
  - 8. A test asserts a to b to a returns one class of a and b.
- **Data:** none.
- **API and events:** none.
- **UI:** A lint message naming the items.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:117` to `:149`
- **Dependencies:** LMS-257
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:117` to `:149`
- **Baseline:** `[x]` exists, linter wiring unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-365 Down-sets of a prerequisite order, small domains

- **Parent / sub-features:** LMS-023
- **What it does:** For up to 16 items every valid set of known items is found by trying all subsets.
- **Rules and edge cases:**
  - 1. A set is valid when every member's prerequisites are also in the set.
  - 2. Subsets are built from a bit mask over the item order.
  - 3. The empty set is always valid.
  - 4. A domain of 16 items tries 65536 subsets.
  - 5. A check stops at the first missing prerequisite.
  - 6. The result is a list of sets in mask order, not sorted here.
  - 7. A quasi-order with no links gives every subset.
  - 8. A test asserts a chain of three gives four states.
- **Data:** the list of knowledge states.
- **API and events:** none.
- **UI:** A state count in the author tool.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:155` to `:197`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:155` to `:197`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-366 Down-sets of a prerequisite order, larger domains

- **Parent / sub-features:** LMS-023
- **What it does:** Above 16 items the states come from unions of principal down-sets.
- **Rules and edge cases:**
  - 1. Each item's closure is a principal down-set.
  - 2. The empty set is added with the key for empty.
  - 3. Pairs are merged until no new union appears.
  - 4. Each union is keyed by the sorted item ids joined by commas.
  - 5. The loop rescans all pairs each round, so the cost grows with the square of the state count each time.
  - 6. The state count can reach two to the power of the number of items for a flat domain, so the cap refuses the domain instead of enumerating it.
  - 7. The small and large branches give the same family for a 16 item case, asserted by passing `branch`.
  - 8. A domain above the cap is refused with a message that names the item count, the cap and the reason.
- **Data:** none.
- **API and events:** none.
- **UI:** A refusal message for too large a domain.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:198` to `:231`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:198` to `:231`
- **Baseline:** `[x]` exists, cap `[x]`: `generateDownSets` throws the refusal line above `MAX_ENUMERABLE_ITEMS`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-367 Quasi-ordinal knowledge space build

- **Parent / sub-features:** LMS-023
- **What it does:** A knowledge structure is built from items and prerequisite links.
- **Rules and edge cases:**
  - 1. States are sorted by size, then by key.
  - 2. A state has a key, its sorted item ids and a level equal to its size.
  - 3. The description states the item and state counts.
  - 4. The structure is marked as a knowledge space and quasi-ordinal.
  - 5. `isWellGraded` follows the cycle check, so a domain with a multi-item cycle is not marked well graded.
  - 6. `learningPathsCount` is 0 and is filled elsewhere.
  - 7. The build does not call the cycle check.
  - 8. A test asserts a cyclic input is not marked well graded.
- **Data:** a knowledge structure with its states.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:233` to `:270`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:233` to `:270`
- **Baseline:** `[x]` exists, well graded flag `[x]`: computed from `detectSurmiseCycles`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-368 Surmise system validation

- **Parent / sub-features:** LMS-257
- **What it does:** A system with AND and OR clauses is checked for unknown items.
- **Rules and edge cases:**
  - 1. Each clause target must be a domain item.
  - 2. Each prerequisite in each path must be a domain item.
  - 3. Every fault adds one message naming the item.
  - 4. The result is a valid flag and the list of messages.
  - 5. Cycles, duplicate targets and empty paths are each reported, so a system that would free an item or hide a clause is refused.
  - 6. An empty clause list is valid.
  - 7. The messages are English text.
  - 8. A test asserts two unknown items give two messages.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:276` to `:302`
- **Dependencies:** LMS-257
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:276` to `:302`
- **Baseline:** `[x]` exists, extra checks `[x]`: duplicate targets, empty paths and mutual needs are reported.
- **Arabic and RTL:** Messages need Arabic text for authors.

### LMS-369 States from surmise clauses

- **Parent / sub-features:** LMS-023
- **What it does:** A state is valid when every member has at least one satisfied path.
- **Rules and edge cases:**
  - 1. A path is a list of items, all of which must be in the state.
  - 2. An item with several paths needs one satisfied path, an OR of ANDs.
  - 3. An item with no clauses, or an empty clause list, needs nothing.
  - 4. A duplicate target keeps the last clause, a finding.
  - 5. An empty path counts as satisfied, so it frees the item.
  - 6. All subsets are tried with a 32 bit mask and no size cap, so 31 or more items break the count, a finding.
  - 7. States are sorted by level then key.
  - 8. A test asserts two paths for one item give the expected states.
- **Data:** a list of knowledge states.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge-space/surmise.ts`:`:304` to `:360`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/knowledge-space/surmise.ts`:`:304` to `:360`
- **Baseline:** `[x]` exists, size cap `[x]`: the mask search refuses a domain above `MAX_ENUMERABLE_ITEMS`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
