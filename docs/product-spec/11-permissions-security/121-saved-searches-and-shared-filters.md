# 11.121 Saved searches and shared filters

A saved search can be shared, and each reader still sees only what they may read. These entries say how.

### PRM-1218 A shared search runs as the reader

- **Parent / sub-features:** children PRM-1219, PRM-1220, PRM-1221, PRM-1225
- **What it does:** A shared saved search stores a query and runs it with the reader's own access, never the sharer's.
- **Rules and edge cases:**
  - 1. The stored object holds the query text and settings and no results.
  - 2. A reader sees only items they may read.
  - 3. A test asserts that the results for two readers differ when their access differs.
  - 4. The count shown to a reader is the count of items the reader can see.
  - 5. A reader cannot learn the sharer's access from the search.
  - 6. Editing the query is a right of the sharer and owners.
  - 7. The limits say that a query can hint at hidden content through its wording.
- **Data:** a saved search row.
- **API and events:** saved search run event.
- **UI:** The saved search list.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1219, PRM-1220, PRM-1221, PRM-1225
- **Acceptance:**
  - [ ] The object stores a query.
  - [ ] Readers see their own results.
  - [ ] The two reader test exists.
  - [ ] Counts are per reader.
  - [ ] The sharer's access is hidden.
  - [ ] Editing is limited.
  - [ ] The wording limit is stated.
- **Test plan:** a result test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved search module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1219 Filters that name people or labels

- **Parent / sub-features:** parent PRM-1218
- **What it does:** A filter that names a person or label is shown with those names only if the reader may see them.
- **Rules and edge cases:**
  - 1. A hidden label is shown as a hidden label.
  - 2. A hidden person is shown as a person.
  - 3. A test asserts that a hidden label name is not in the payload.
  - 4. The filter still runs but matches nothing for that part.
  - 5. The reader sees a note that part of the filter is hidden.
  - 6. The limits say that a filter's shape can reveal a hidden category.
- **Data:** none new.
- **API and events:** none.
- **UI:** The filter chips.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218
- **Acceptance:**
  - [ ] Hidden labels are masked.
  - [ ] Hidden people are masked.
  - [ ] The payload test exists.
  - [ ] The filter runs.
  - [ ] A note is shown.
  - [ ] The shape limit is stated.
- **Test plan:** a mask test, a note test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1220 Alerts from a saved search

- **Parent / sub-features:** parent PRM-1218
- **What it does:** An alert on a saved search tells a person about new matches they may read.
- **Rules and edge cases:**
  - 1. An alert is created by a person for themselves.
  - 2. An alert never includes an item the person cannot read.
  - 3. A test asserts that an alert lists no title the person cannot read.
  - 4. The alert runs with the person's access at the time.
  - 5. A lost access stops the alert at once.
  - 6. The limits say that an alert follows the event and can be late.
- **Data:** an alert row.
- **API and events:** search alert sent event.
- **UI:** The alert setting.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218
- **Acceptance:**
  - [ ] Alerts are personal.
  - [ ] They hold readable items.
  - [ ] The title test exists.
  - [ ] Access is checked at run.
  - [ ] Lost access stops alerts.
  - [ ] The late limit is stated.
- **Test plan:** an alert test, an access test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1221 A search that moves between workspaces

- **Parent / sub-features:** parent PRM-1218
- **What it does:** A saved search copied to another workspace keeps its text and drops names that do not exist there.
- **Rules and edge cases:**
  - 1. A copy keeps the query.
  - 2. A name with no match in the new workspace is dropped with a note.
  - 3. A test asserts that no id from the old workspace remains.
  - 4. The copy starts private to the copier.
  - 5. The copy never runs against the old workspace.
  - 6. The limits say that a query text can describe the old workspace.
- **Data:** none.
- **API and events:** search copied event.
- **UI:** The copy note.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218
- **Acceptance:**
  - [ ] The query is kept.
  - [ ] Unknown names drop.
  - [ ] The id test exists.
  - [ ] The copy is private.
  - [ ] It does not touch the old workspace.
  - [ ] The text limit is stated.
- **Test plan:** a copy test, an id test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1222 Sharing with a group

- **Parent / sub-features:** parent PRM-1218
- **What it does:** A search shared with a group runs once per reader and is not cached across readers.
- **Rules and edge cases:**
  - 1. Results are cached per reader at most.
  - 2. A cache entry is dropped when access changes.
  - 3. A test asserts that a cached result is not reused for another person.
  - 4. The cache life is 60 seconds, our number.
  - 5. A search shared with a group lists the group name and not its members.
  - 6. The limits say that the number of readers can hint at the group size.
- **Data:** a per reader cache.
- **API and events:** none.
- **UI:** The share dialog.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218, PRM-1219
- **Acceptance:**
  - [ ] Caches are per reader.
  - [ ] They drop on access change.
  - [ ] The test exists.
  - [ ] The life is 60 seconds.
  - [ ] Members are not listed.
  - [ ] The size limit is stated.
- **Test plan:** a cache test, a group test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1223 Defaults in a saved search

- **Parent / sub-features:** parent PRM-1218
- **What it does:** A saved search never shows archived or trashed items unless the person asks.
- **Rules and edge cases:**
  - 1. The default hides archived and trashed items.
  - 2. A person with the right can add them to the filter.
  - 3. A test asserts that trashed items are absent by default.
  - 4. Items under a hold appear only to those with the hold right.
  - 5. A result says how many were hidden by a default.
  - 6. The limits say that a count of hidden items is a hint.
- **Data:** none.
- **API and events:** none.
- **UI:** The default chips.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218
- **Acceptance:**
  - [ ] Defaults hide archives.
  - [ ] Persons with rights can add them.
  - [ ] The test exists.
  - [ ] Holds follow the right.
  - [ ] A hidden count is stated.
  - [ ] The hint limit is stated.
- **Test plan:** a default test, a hold test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1224 Exporting results

- **Parent / sub-features:** parent PRM-1218
- **What it does:** Exporting the results of a saved search follows the export grant and lists a count of omitted items.
- **Rules and edge cases:**
  - 1. An export needs the export grant (PRM-1122).
  - 2. Omitted items are counted and not named.
  - 3. A test asserts that an export has no omitted title.
  - 4. An export is logged with the query text length and not the text.
  - 5. A very large export over 10,000 items, our number, is made as a file.
  - 6. The limits say that an export is a copy.
- **Data:** none.
- **API and events:** results exported event.
- **UI:** The export button.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218, PRM-1122
- **Acceptance:**
  - [ ] Exports need the grant.
  - [ ] Omissions are counted.
  - [ ] The title test exists.
  - [ ] The log has a length.
  - [ ] Large exports are files.
  - [ ] The copy limit is stated.
- **Test plan:** an export test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1225 What this cannot promise

- **Parent / sub-features:** parent PRM-1218
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A saved search cannot hide that a query exists.
  - 2. A saved search cannot protect the wording of a query.
  - 3. A saved search cannot hide a count of hidden items fully.
  - 4. A saved search cannot recall an alert.
  - 5. A saved search cannot stop an export copy.
  - 6. A saved search cannot show what a reader may not read.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/saved.ts` (new).
- **Dependencies:** PRM-1218
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
