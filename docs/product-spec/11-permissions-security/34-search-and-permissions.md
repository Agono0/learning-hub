# 11.34 Search inside a permission boundary

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/core/tests/search-snippet.test.ts` imports it; not driven in a browser.

Search is where a permission bug becomes visible as a leaked title. These entries set what the search layer may return, count and suggest.

### PRM-380 A result exists only if the actor may read it

- **Parent / sub-features:** children PRM-381 (counts), PRM-383 (workspaces), PRM-389 (limits)
- **What it does:** The search layer applies the same permission check as a direct read, per item, before an item enters the result set.
- **Rules and edge cases:**
  - 1. The filter runs on ids before content is loaded, so a denied item is never fetched and cannot leak through a snippet.
  - 2. A cached allow from the permission cache may be used, and a mutation-free read may serve an answer up to the cache ceiling (PRM-312), which the search response marks as stale.
  - 3. An item the actor could read when the query started and lost access to before the results were assembled is dropped at assembly time.
  - 4. A deny rule beats a share, so an explicitly denied item never appears even when a group grants it (PRM-006).
  - 5. A page whose ancestor collection is denied is denied too, because access inherits down the tree.
  - 6. A test asserts that a denied item's title appears in no field of any response, including an error message.
- **Data:** none new.
- **API and events:** `GET /api/search?q=`; refusal code `search_unavailable` when the permission layer is down, never an unfiltered result.
- **UI:** The result list with no placeholder rows for filtered items.
- **Repo placement:** `packages/core/src/search/index.ts` (new), `packages/core/src/permissions/index.ts` (verified).
- **Dependencies:** PRM-004, PRM-006, PRM-312, PRM-330.
- **Acceptance:**
  - [ ] Filtering happens before fetch.
  - [ ] Stale reads are marked.
  - [ ] Access lost mid query drops the item.
  - [ ] Deny beats share.
  - [ ] Ancestor deny inherits.
  - [ ] The no-leak test exists.
- **Test plan:** handler tests with a mixed fixture, a unit test for the mid-query case.
- **Sources:** our design.
- **Baseline:** `[~]` the permission layer exists; no search layer exists (verified).
- **Arabic and RTL:** The result list is right-aligned and Arabic queries match per ENC-241.

### PRM-381 Counting what the actor cannot see

- **Parent / sub-features:** parent PRM-380; children PRM-382 (snippets)
- **What it does:** The total and the facets count only what the actor may read, and the response says so, because a total that includes hidden items is a leak of their existence.
- **Rules and edge cases:**
  - 1. The total equals the number of readable matches, not the number of matches.
  - 2. Facet counts follow the same rule, so a facet with zero readable items is absent rather than shown as zero.
  - 3. When the query would match items in a workspace the actor is not a member of, those items are not counted and the workspace does not appear as a filter option.
  - 4. The response carries `counted: readable_only` so a client cannot present the number as a global count.
  - 5. A pagination cursor is bound to the actor and the query, and reusing it after a permission change returns an error rather than a shifted page.
  - 6. A test asserts the total and each facet against a fixture with hidden matches.
- **Data:** none new.
- **API and events:** `counted` field on the search response.
- **UI:** The total line with the wording "in items you can see".
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-380, PRM-323.
- **Acceptance:**
  - [ ] The total is readable-only.
  - [ ] Empty facets are absent.
  - [ ] Foreign workspaces are not offered.
  - [ ] The response states the counting rule.
  - [ ] Cursors are actor-bound.
  - [ ] The facet test exists.
- **Test plan:** handler test with hidden matches, unit test for cursor binding.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The wording is Arabic and places the total first, then the qualifier.

### PRM-382 Snippets and highlights

- **Parent / sub-features:** parent PRM-380; children PRM-381 (counts)
- **What it does:** A snippet comes from the same item the permission check passed, and it is never assembled from a neighbouring item or a cached page of another actor.
- **Rules and edge cases:**
  - 1. The snippet is generated after the check, from the fetched content of that item.
  - 2. A snippet is capped at 200 characters and never includes text from a denied block inside the item, if the item supports block-level restrictions.
  - 3. Highlights mark the matched terms and nothing else, so the snippet does not reveal surrounding text that was not matched.
  - 4. A snippet never includes a comment or a mention the actor cannot read, because those are separate permissions.
  - 5. The snippet is not cached across actors; a per-actor cache key includes the actor id.
  - 6. A test asserts that a snippet for a block-restricted item omits the restricted block.
- **Data:** none new.
- **API and events:** the search response field `snippet`.
- **UI:** The result row with highlighted terms.
- **Repo placement:** `packages/core/src/search/snippet.ts` (new).
- **Dependencies:** PRM-380, PRM-104, PRM-150.
- **Acceptance:**
  - [ ] Snippets follow the check.
  - [ ] The cap is 200 characters.
  - [ ] Restricted blocks are omitted.
  - [ ] Only matched terms are highlighted.
  - [ ] Caching is per actor.
  - [ ] The block test exists.
- **Test plan:** unit tests on snippet building, handler test for the per-actor cache.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Highlighting follows the matched byte range, which is direction-neutral; the row itself is right-aligned.

### PRM-383 Searching more than one workspace

- **Parent / sub-features:** parent PRM-380; children PRM-381 (counts)
- **What it does:** A cross-workspace search is allowed only for workspaces the actor is a member of, and each result names its workspace so a person can tell them apart.
- **Rules and edge cases:**
  - 1. The workspace list is the actor's membership list, resolved at query time, not a stored preference.
  - 2. A workspace the actor was removed from disappears from the next query and its results are not returned even from a cached page.
  - 3. Each result row carries the workspace name and the item's own title.
  - 4. A guest sees only the workspace they are a guest in, and no cross-workspace option is offered.
  - 5. The default scope is the current workspace, and widening it is a visible choice in the search bar, not a silent default.
  - 6. A test asserts that a removed workspace is absent from the next query and that guests get no widening option.
- **Data:** none new.
- **API and events:** `scope=all` parameter, validated against membership.
- **UI:** The scope control in the search bar.
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-007, PRM-318, PRM-380.
- **Acceptance:**
  - [ ] The list is resolved at query time.
  - [ ] Removal applies to the next query.
  - [ ] Rows name their workspace.
  - [ ] Guests get one workspace.
  - [ ] Widening is visible.
  - [ ] The removal test exists.
- **Test plan:** handler tests for membership changes, UI test for the scope control.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Workspace names follow their own direction inside the row.

### PRM-384 Trash, archive and hidden states

- **Parent / sub-features:** parent PRM-380; children PRM-389 (limits)
- **What it does:** Search includes trash and archive only when the person asks, and an item in the trash is searchable only by people who could have deleted it.
- **Rules and edge cases:**
  - 1. Trash and archive are excluded by default, and the toggle is per query.
  - 2. A trashed item is visible in search to the person who trashed it and to those who can restore it, and to nobody else.
  - 3. An archived item keeps its normal permissions; archive is a state, not a permission change.
  - 4. A trashed item that is auto-purged (PRM-230) drops out of results at the purge, and a query in flight returns the item only if it was assembled before the purge.
  - 5. Search never returns a held item differently; a hold prevents deletion and does not change visibility (PRM-371).
  - 6. A test asserts the default exclusion and the trashed-item visibility rule.
- **Data:** none new.
- **API and events:** `include_trash`, `include_archive` parameters.
- **UI:** The filter toggles with the count of trashed matches when enabled.
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-230, PRM-371, PRM-380.
- **Acceptance:**
  - [ ] Trash and archive are off by default.
  - [ ] Trashed visibility is limited to restorers.
  - [ ] Archive keeps permissions.
  - [ ] Purge drops items.
  - [ ] Holds do not change visibility.
  - [ ] The default test exists.
- **Test plan:** handler tests per state, unit test for the purge race.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The toggle labels are Arabic and the count appears beside them.

### PRM-385 Denied items and what a query reveals

- **Parent / sub-features:** parent PRM-380; children PRM-389 (limits)
- **What it does:** A query that matches only denied items returns an ordinary empty result, so a person cannot use search to test whether a hidden item exists.
- **Rules and edge cases:**
  - 1. An empty result is identical whether the items do not exist or are denied, including the total, the facets and the timing bucket.
  - 2. The response time is padded to a fixed bucket of 100 ms so a timing difference does not reveal a filtered match.
  - 3. Repeating a denied query does not produce a different answer or a rate limit specific to denials.
  - 4. A person who is denied on a workspace they are not a member of gets the same answer as a query for a nonexistent workspace.
  - 5. The audit log records the query hash and the result count for the actor, never the denied match count.
  - 6. A test asserts identical responses for the two cases and that timing stays inside the bucket.
- **Data:** none new.
- **API and events:** none.
- **UI:** The standard empty state with no hint of a hidden match.
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-380, PRM-381, PRM-160.
- **Acceptance:**
  - [ ] Responses are identical for both cases.
  - [ ] Timing is bucketed at 100 ms.
  - [ ] No denial-specific rate limit.
  - [ ] Non-member answers match nonexistent.
  - [ ] The audit keeps no denied count.
  - [ ] The identical-response test exists.
- **Test plan:** handler test comparing two fixtures, a timing test with tolerance.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The empty state is one Arabic sentence that names the query as typed.

### PRM-386 Suggestions and recent queries

- **Parent / sub-features:** parent PRM-380; children PRM-387 (audit)
- **What it does:** Suggestions come from items the actor can read, and recent queries are stored per actor on the device rather than on the service.
- **Rules and edge cases:**
  - 1. A title suggestion is drawn only from readable items, using the same filter as results.
  - 2. A suggestion never shows a title of an item the actor cannot read, even when the typed prefix matches it exactly.
  - 3. Recent queries are kept on the device for 30 days, stated as a proposal, and are never uploaded.
  - 4. A person can clear recent queries, and the clear action is immediate and complete on that device.
  - 5. Suggestions are not generated from other people's searches, because there is no shared query log.
  - 6. A test asserts that a hidden title never appears in suggestions and that clearing leaves no recent rows.
- **Data:** recent queries device local only.
- **API and events:** `GET /api/search/suggest?prefix=` returns titles only.
- **UI:** The suggestion list and the clear action.
- **Repo placement:** `packages/core/src/search/suggest.ts` (new).
- **Dependencies:** PRM-380, PRM-330, PRM-387.
- **Acceptance:**
  - [ ] Suggestions use the result filter.
  - [ ] Hidden titles never appear.
  - [ ] Recent queries are device local.
  - [ ] The 30 day window is a proposal.
  - [ ] No shared query log exists.
  - [ ] The hidden-title test exists.
- **Test plan:** handler test for the prefix path, unit test for the clear action.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Prefix matching follows the normalization in ENC-241, so an alef variant still suggests.

### PRM-387 What the audit keeps about a search

- **Parent / sub-features:** parent PRM-386; children PRM-385 (denials)
- **What it does:** A search is recorded as a hash of the query, the result count and the duration, and never as the query text.
- **Rules and edge cases:**
  - 1. The row carries actor id, query hash, result count, scope and duration bucket.
  - 2. The hash is a keyed hash with a per-workspace key, so a guessed query cannot be confirmed from the log without the key.
  - 3. The row is written only for searches that returned at least one result, so an empty search leaves no row.
  - 4. The audit view shows counts and never the hash, because a hash list is a query log by another name.
  - 5. The rows are kept for 30 days and then deleted, stated as a proposal, which is shorter than the audit retention for writes.
  - 6. A test asserts that no query text appears in any audit row and that an empty search writes nothing.
- **Data:** `search_events` (new): `actor_id`, `query_hash`, `result_count`, `scope`, `duration_bucket`, `created_at`.
- **API and events:** none public.
- **UI:** None; the row feeds internal metrics only.
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-150, PRM-330, PRM-385.
- **Acceptance:**
  - [ ] Five fields are recorded.
  - [ ] The hash is keyed per workspace.
  - [ ] Empty searches write nothing.
  - [ ] The hash is not shown in the audit view.
  - [ ] Rows last 30 days by proposal.
  - [ ] The no-text test exists.
- **Test plan:** unit test over a fixture search, handler test for the empty case.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-388 Search for guests and visitors

- **Parent / sub-features:** parent PRM-380; children PRM-383 (workspaces)
- **What it does:** A guest searches only the workspace they are a guest in, and an anonymous visitor has no search at all.
- **Rules and edge cases:**
  - 1. A guest's search is scoped to one workspace and one guest grant, with no widening control.
  - 2. A guest result row does not show items shared with the workspace at large but not with the guest.
  - 3. An anonymous visitor on a public page gets no search box, because a public page is one page and not a collection to search.
  - 4. A public collection with a search affordance filters only the items in that collection, on the client, with no server query.
  - 5. A guest whose grant is revoked mid query gets an error rather than a partial page.
  - 6. A test asserts the guest scope, the absence of the box for anonymous visitors, and the revoked-grant error.
- **Data:** none new.
- **API and events:** none.
- **UI:** The guest search bar and the collection filter.
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-007, PRM-200, PRM-380.
- **Acceptance:**
  - [ ] Guest scope is one workspace.
  - [ ] No workspace-wide items leak to a guest.
  - [ ] Anonymous visitors get no box.
  - [ ] Public collection filtering is client side.
  - [ ] Revoked grants error out.
  - [ ] The guest test exists.
- **Test plan:** handler tests for guest paths, UI test for the public page.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The collection filter is right-aligned and matches per ENC-241.

### PRM-389 What search cannot promise

- **Parent / sub-features:** parent PRM-380
- **What it does:** The spec states the residual risks of search, so a filtered result set is not read as a guarantee of no leakage.
- **Rules and edge cases:**
  - 1. A snippet can reveal that a word appears in a document without revealing the surrounding text, and a person with partial access can still learn something.
  - 2. Timing padding reduces a side channel and does not remove it, and a determined observer with many queries may still infer something.
  - 3. Search cannot protect against a person who already had access and remembers what they saw.
  - 4. A shared screen during a search shows the query and the results to anyone watching.
  - 5. The filter is only as correct as the permission layer, so a permission bug becomes a search leak; the two are tested together.
  - 6. A test asserts the limits text lists these five points and that the search help links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the search help.
- **Repo placement:** `packages/core/src/search/index.ts` (new).
- **Dependencies:** PRM-380, PRM-382, PRM-385.
- **Acceptance:**
  - [ ] Snippet inference is stated.
  - [ ] Timing padding is stated as partial.
  - [ ] Memory of past access is stated.
  - [ ] Shared screens are stated.
  - [ ] The permission dependency is stated.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
