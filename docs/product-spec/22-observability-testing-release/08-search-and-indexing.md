# 22.8 Search and indexing

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-101..808 and SOC-603. Search in the repo is the Postgres text search used on the observation side and by course and community lists; there is no dedicated search service and no index job for user content. Every entry here states what does not exist. The rule across the file is that search never shows something the viewer could not open directly.

### REL-901 What is searchable, and what never is

- **Parent / sub-features:** area 22 observability. Children REL-902 (freshness), REL-906 (privacy).
- **What it does:** One table in code lists every searchable kind of content and its scope, so a new table cannot become searchable by accident and private content cannot leak through a search box.
- **Rules and edge cases:**
  - 1. The searchable kinds are: courses the user can open, lessons in them, community items that are listed, and the user's own cards, decks and notes.
  - 2. Never searchable: card answers, other users' progress, support reports, access logs, incident records, private guild content and anything under an access grant.
  - 3. The list is one constant with a scope predicate per kind, and every result is filtered through the same predicate the direct page uses.
  - 4. A test asserts that every searchable kind has a predicate and that the predicate is the one used by the direct read, so search cannot be more permissive than the page.
  - 5. A kind not in the list is not searchable even if a developer adds a query, because the search entry point accepts only listed kinds.
  - 6. The list states which kinds are public, which are per user and which are per course, and the scope is applied before ranking.
  - 7. An anonymous question is searchable in its course with no author shown, matching LMS-102.
  - 8. The list is reviewed when a table is added, and the test in point 4 fails when a listed kind's predicate changes without the direct read changing.
- **Data:** none new; reads existing tables.
- **API and events:** `GET /api/search?kind=&q=`. Events: none.
- **UI:** the app's search entry points.
- **Repo placement:** `packages/core/src/search/kinds.ts` (`new`).
- **Dependencies:** SOC-603, LMS-102, REL-101.
- **Acceptance:**
  - [ ] Every searchable kind has a scope predicate.
  - [ ] The predicate is the same one the direct read uses.
  - [ ] An unlisted kind cannot be queried through the search entry point.
  - [ ] Card answers never appear in results.
- **Test plan:** a matrix test of viewer against kind asserting the same visibility as the direct read; a test that an unlisted kind is refused; a fixture test with answers in the store asserting they never surface.
- **Sources:** our design; the allow list approach follows SOC-603 and the observation-side text search shape was read in the repo.
- **Baseline:** `[x]` `SCOPE_PREDICATES`, `SEARCHABLE_KINDS`, `assertSearchableKind` in `packages/core/src/search-policy`. `[ ]` the direct reads do not import these predicates yet and no index exists.
- **Arabic and RTL:** Results read right to left; matched terms are highlighted without changing direction; Arabic matching ignores diacritics.

### REL-902 Index freshness, stated rather than assumed

- **Parent / sub-features:** REL-901. Children REL-903 (rebuild).
- **What it does:** The app states how fresh search results are, and the number in the copy comes from the same constant the job uses, so a stale result is explained instead of looking broken.
- **Rules and edge cases:**
  - 1. User content is indexed within 60 seconds of a write (`proposal`), and the search screen states that a brand new item may not appear yet.
  - 2. The delay is one constant, and a test asserts the copy and the job read the same constant.
  - 3. A write that fails to index is retried up to three times and then recorded as a gap, so a silent hole is visible.
  - 4. Deletions are applied before additions in the same batch, so a replaced item never appears twice.
  - 5. The job records the last successful run time, and the console shows it, so a stalled job is visible without reading logs.
  - 6. A stalled job for more than 15 minutes raises an alert on the same path as REL-501.
  - 7. The index is per kind, so a failure in one kind does not stop the others.
  - 8. The stated delay is measured from the write commit, not from the request start, so the copy matches what a user experiences.
- **Data:** `index_runs` (`new`): kind, started_at, finished_at, indexed_count, failed_count, error.
- **API and events:** none public. Events: `index.stalled` (`new`).
- **UI:** the freshness line on the search screen; the console list.
- **Repo placement:** `packages/core/src/search/freshness.ts` (`new`), job in `apps/worker/src/indexer.ts` (`new`).
- **Dependencies:** REL-901, REL-101, REL-501.
- **Acceptance:**
  - [ ] The copy and the job read one constant.
  - [ ] A failed index write is recorded after three attempts.
  - [ ] Deletions are applied before additions.
  - [ ] A job stalled for 15 minutes raises an alert.
- **Test plan:** a constant equality test; a job test with an injected failure asserting the gap row; a fake clock test for the stall alert.
- **Sources:** our design; the alert path restates REL-501.
- **Baseline:** `[x]` `freshnessCopy`, `orderBatch`, `nextIndexAttempt`, `indexStalled` in `packages/core/src/search-policy`. `[ ]` no indexing job exists.
- **Arabic and RTL:** The freshness line is translated; the delay is shown as a duration in words, not only as digits.

### REL-903 Rebuilding the index without taking search down

- **Parent / sub-features:** REL-902, REL-608. Children REL-904.
- **What it does:** The index can be rebuilt into a new one and switched over, so a mapping change does not need a maintenance window.
- **Rules and edge cases:**
  - 1. A rebuild writes to a new index and leaves the live one serving until the switch.
  - 2. The switch is one action after the new index passes a comparison: a fixed set of queries returns the same or a stated better result set.
  - 3. The comparison result is recorded with the counts, so a switch is not a matter of opinion.
  - 4. A rollback is a switch back to the previous index, which is kept for 7 days (`proposal`) after a rebuild.
  - 5. Writes during a rebuild go to both indexes, so the new one is not stale at switch time.
  - 6. The rebuild is batched and never runs inside a request, matching the batching rule in REL-608.
  - 7. The console shows the live index, the building index and the comparison counts on one screen.
  - 8. A rebuild that fails leaves the live index untouched and records the failure.
- **Data:** `index_builds` (`new`): id, kind, state, started_at, finished_at, comparison (jsonb).
- **API and events:** `POST /api/admin/search/rebuild`, `POST /api/admin/search/switch`. Events: `index.rebuilt`, `index.switched` (`new`).
- **UI:** internal console search panel.
- **Repo placement:** `packages/core/src/search/rebuild.ts` (`new`).
- **Dependencies:** REL-902, REL-608, REL-202.
- **Acceptance:**
  - [ ] Search keeps serving during a rebuild.
  - [ ] A switch requires a recorded comparison.
  - [ ] Rollback works for 7 days.
  - [ ] A failed rebuild leaves the live index untouched.
- **Test plan:** a rebuild test against a fixture dataset with a mapping change; a test that the comparison blocks a bad switch; a test that writes reach both indexes.
- **Sources:** our design; the batching rule restates REL-608.
- **Baseline:** `[x]` `compareIndexes`, `writeTargets`, `liveAfterRebuild` in `packages/core/src/search-policy`. `[ ]` no rebuild job or console exists.
- **Arabic and RTL:** Internal only, English.

### REL-904 Search quality checked with fixed queries

- **Parent / sub-features:** REL-903. Children REL-905.
- **What it does:** A fixed set of queries with expected top results runs in the pipeline, so a ranking change that breaks a known search fails before release.
- **Rules and edge cases:**
  - 1. The set has at least 30 queries covering each searchable kind, with the expected top three results named.
  - 2. A query passes when its expected result is in the top three, and the test reports the rank it landed at rather than only pass or fail.
  - 3. The set includes Arabic queries, a query with a typo, and a query that should return nothing, and the empty case must stay empty.
  - 4. A change to the set is a reviewed change with the reason for the new expectation.
  - 5. The suite runs in the unit job inside its 30 minute timeout against a fixture dataset, not against a live index.
  - 6. The report lists every query's rank, so a slow drift across many queries is visible before it becomes a failure.
  - 7. A ranking weight change requires the suite to pass and the diff of ranks to be included in the change description.
  - 8. The suite never asserts an exact score, only order, because a score is an implementation detail that changes with the index.
- **Data:** the query set as data in the repository.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/search/quality.test.ts` (`new`) with the query set beside it.
- **Dependencies:** REL-901, REL-202, REL-707.
- **Acceptance:**
  - [ ] At least 30 queries with expected top three results exist.
  - [ ] The report shows the rank achieved, not only pass or fail.
  - [ ] The empty query case stays empty.
  - [ ] Arabic queries are included.
- **Test plan:** the suite itself; a fixture change that moves a result out of the top three asserting the failure message; a test that the empty case is asserted.
- **Sources:** our design; the job names and timeouts are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `evaluateQuality` and `reviewQuerySet` in `packages/core/src/search-policy`. `[ ]` the 30 query set and fixture dataset are not written.
- **Arabic and RTL:** Arabic queries are part of the set, and the empty and typo cases are checked in Arabic as well as English.

### REL-905 Deleted content leaves the index

- **Parent / sub-features:** REL-904, REL-601. Children REL-906.
- **What it does:** A deletion removes the item from search within the stated delay, and a test proves it, because a search result that opens a deleted item is worse than no result.
- **Rules and edge cases:**
  - 1. Every delete path in the app publishes a delete event to the indexer, and the list of paths is data with a test.
  - 2. The indexer applies deletions before additions in a batch (REL-902) and the delay is the same stated delay.
  - 3. A search result whose item was deleted between index and click shows a not found message that says the item was removed, rather than a generic error.
  - 4. A deleted account's content leaves the index in the same run as the account deletion job, matching REL-604.
  - 5. A removed community item (SOC-701) leaves the index even though copies elsewhere stay.
  - 6. The test set includes: delete a card, delete a deck, archive a course, remove a question, unshare a community item and delete an account, each asserting absence from results.
  - 7. A delete that the indexer misses is recorded as a gap and retried, and a gap older than an hour raises the REL-501 alert.
  - 8. The index keeps no copy of deleted content beyond the batch that removes it, so a deleted item is not recoverable from the index.
- **Data:** none new; gaps reuse `index_runs.failed_count`.
- **API and events:** existing delete events plus the indexer's delete handler.
- **UI:** the not found message on a search result click.
- **Repo placement:** `packages/core/src/search/deletes.ts` (`new`).
- **Dependencies:** REL-902, REL-601, SOC-701, REL-604.
- **Acceptance:**
  - [ ] Each listed delete path is covered by a test asserting absence.
  - [ ] A stale result shows a removal message.
  - [ ] A missed delete is retried and alerts after an hour.
  - [ ] The index keeps no copy of deleted content.
- **Test plan:** the six delete tests above against a fixture index; a test for the removal message; a fake clock test for the one hour alert.
- **Sources:** our design; the delete paths restate SOC-701 and REL-604.
- **Baseline:** `[x]` `DELETE_PATHS`, `uncoveredDeletePaths`, `deleteGapAlert` in `packages/core/src/search-policy`. `[ ]` no delete path publishes an event yet.
- **Arabic and RTL:** The removal message is translated; a result that vanishes does not change the layout direction.

### REL-906 Search results respect who is looking

- **Parent / sub-features:** REL-905, SOC-603. Children REL-907.
- **What it does:** Every result is filtered by the viewer's own access before ranking, and a test matrix proves that a viewer sees exactly what they could open directly.
- **Rules and edge cases:**
  - 1. The filter runs before ranking, so a private item never influences the order of what the viewer can see.
  - 2. The matrix covers: enrolled learner, unenrolled learner, course teacher, course publisher, guild member, non member, and an admin without a support grant.
  - 3. An admin without a grant sees only public results, matching the rule in REL-508 that support access needs a grant.
  - 4. A guild's private content is searchable only by its members, and a dormant guild's content is not searchable at all (SOC-905).
  - 5. A result's snippet never includes text from a field the viewer cannot open, even when the match was on that field.
  - 6. The filter is the same predicate the direct read uses (REL-901), and the matrix test fails if the two diverge.
  - 7. Caching, if added later, keys on the viewer's access set and not only on the user id, and this entry states that requirement before any cache exists.
  - 8. The matrix runs in the unit job against a fixture dataset with one item per access case.
- **Data:** none new.
- **API and events:** none.
- **UI:** search results.
- **Repo placement:** `packages/core/tests/search/access.test.ts` (`new`).
- **Dependencies:** REL-901, SOC-603, REL-508, SOC-905.
- **Acceptance:**
  - [ ] Filtering happens before ranking.
  - [ ] Every listed viewer case is covered by the matrix.
  - [ ] An admin without a grant sees only public results.
  - [ ] A snippet never quotes an inaccessible field.
- **Test plan:** the matrix test; a test with a private item that would rank first asserting it is absent; a snippet test with a match in a private field.
- **Sources:** our design; the grant rule restates REL-508 and the visibility rule restates SOC-603.
- **Baseline:** `[x]` `visibleTo`, `snippetFor`, `cacheKey` in `packages/core/src/search-policy`, with a viewer matrix test. `[ ]` no search entry point applies them yet.
- **Arabic and RTL:** The matrix includes Arabic fixture content so a direction bug is caught alongside an access bug.

### REL-907 A search time budget

- **Parent / sub-features:** REL-906, REL-202. Children REL-908.
- **What it does:** Search answers inside a stated time budget, and a query over the budget is logged and simplified rather than left to time out in front of the user.
- **Rules and edge cases:**
  - 1. The budget is 300 milliseconds at the 95th percentile (`proposal`) for a query returning the first page.
  - 2. The budget is measured in the perf suite against a fixture dataset of a stated size, and the size is recorded with the result.
  - 3. A query that would exceed a hard limit is simplified by dropping the least selective term, and the simplification is stated in the response so the user knows.
  - 4. A slow query is logged with its duration and kind, and never with the user's query text, so a search log is not a record of what people looked for.
  - 5. The first page is capped at 20 results and paging beyond 5 pages is refused with a message, because deep paging is where the budget breaks.
  - 6. The suite fails when the 95th percentile exceeds the budget, and the failure names the slowest query in the set.
  - 7. The budget applies per kind and the console shows a figure per kind, so one slow kind does not hide behind an average.
  - 8. A kind that cannot meet the budget is listed as over budget rather than quietly removed from search.
- **Data:** none new; slow query logs carry duration and kind only.
- **API and events:** none.
- **UI:** none beyond the simplification line.
- **Repo placement:** `packages/core/tests/search/perf.test.ts` (`new`) and the budget in `packages/core/src/search/budget.ts` (`new`).
- **Dependencies:** REL-202, REL-904, REL-101.
- **Acceptance:**
  - [ ] The perf suite asserts the 95th percentile against the budget.
  - [ ] A simplification is stated in the response.
  - [ ] The slow query log carries no query text.
  - [ ] Deep paging beyond 5 pages is refused.
- **Test plan:** the perf suite on a fixture dataset with the size recorded; a test that a forced slow query returns a simplification line; a test that the log row has no text field.
- **Sources:** our design; the perf suite shape follows REL-202.
- **Baseline:** `[x]` `budgetReport`, `pageAllowed`, `simplifyQuery`, `slowQueryLog` in `packages/core/src/search-policy`. `[ ]` no perf suite measures a real index.
- **Arabic and RTL:** The simplification line is translated; the result count uses locale digits.

### REL-908 When search is unavailable

- **Parent / sub-features:** REL-907, REL-502. Children none.
- **What it does:** If search is down, the app says so in one line and every direct navigation still works, so an outage is a missing feature rather than a broken app.
- **Rules and edge cases:**
  - 1. The search entry point returns a stated unavailable message rather than an empty result list, because empty and broken are different.
  - 2. Direct navigation to a course, lesson, deck or question does not depend on the index, and a test asserts the pages render with the index disabled.
  - 3. The unavailable state is part of the incident surface in REL-502, and the affected feature list includes search while it is down.
  - 4. A timeout is reported as unavailable after the budget plus a grace of 200 milliseconds (`proposal`), so the user is not left waiting.
  - 5. The app does not retry automatically more than once, so a struggling index is not hammered by every client.
  - 6. The console shows the last successful query time, so the state is visible without a log dive.
  - 7. Search coming back does not need a client reload; the next query works and the message disappears.
  - 8. A search outage never blocks a study session, a submission or a grade, and a test asserts each of those flows with the index disabled.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the unavailable line and the incident banner.
- **Repo placement:** `packages/core/src/search/availability.ts` (`new`).
- **Dependencies:** REL-907, REL-502, REL-202.
- **Acceptance:**
  - [ ] An unavailable search returns a message, not an empty list.
  - [ ] Direct navigation works with the index disabled.
  - [ ] Study, submission and grading flows work with the index disabled.
  - [ ] Search is listed as an affected feature during an incident.
- **Test plan:** flow tests with the index disabled for each listed flow; a test that the message differs from an empty result; a test that only one retry happens.
- **Sources:** our design; the incident surface restates REL-502.
- **Baseline:** `[x]` `searchOutcome`, `timedOut`, `mayRetry` in `packages/core/src/search-policy`. `[ ]` no search entry point or console exists.
- **Arabic and RTL:** The unavailable line is translated and reads right to left; the incident banner follows REL-502.
