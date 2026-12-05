# Scoped library search

The full search page offers every known kind, not only kinds in the current result slice. Selecting a knowledge kind searches that source before applying the page limit. This retrieves later surfaces and additional matches that a capped overview could not show.

## Overview, scopes and limits

Unscoped calls keep their legacy hit/mode envelope. The full page explicitly requests `kind=all`, showing up to 24 knowledge hits plus 8 task hits. Knowledge kinds retain their fixed grouping; FTS relevance values from different tables are not compared as a global ranking. The overview is not an exhaustive search of every matching record.

A knowledge scope such as `kind=quote` requests up to 24 hits at a time. `hasMore` comes from requesting one extra row; `nextOffset` is absent/null when continuation stops. The API accepts 1 to 50 hits and offsets from 0 to 5000. It rejects unknown kinds and invalid bounds. This is bounded exploration, not an unlimited export. Load more de-duplicates returned kind/ID pairs if records shift during browsing. Offset pagination is deterministic for an unchanged index; concurrent inserts or edits can change page membership.

Tasks use the existing task search, capped at eight matches over its existing bounded task input. Done flags and task ranking remain unchanged. Tasks and the mixed overview do not accept continuation offsets. No task state is changed.

FTS results within a kind use BM25 then row ID. The substring fallback orders by source ID and applies its limit/offset in SQL, rather than loading an entire matching table into the application. Both paths use fixed known kind definitions, never caller-provided SQL identifiers. No index, migration or trigger changes are needed.

## UI state and Ask

Query, kind and continuation belong to one request identity. Changing query or kind clears the previous visible results; delayed responses cannot relabel them. A failed request is shown as a failure with a retry, not a fresh result list for the new query. Clearing the query clears continuation. Load more only appends to the matching request identity.

Ask remains an explicit, separate action. It plans keywords through the existing endpoint, never answers from model memory. The page labels those keywords as a plan and searches the first keyword query; it does not imply the visible list is the planner's complete merged result set. Typing or changing kind clears stale plan attribution. No new AI call, provider setup or outbound data field is added.

## Verification

New real-database tests cover scoped retrieval beyond eight hits, deterministic pages, continuation sentinels, later-kind access, control bytes, invalid scope and bounded substring fallback. Handler tests cover legacy envelope/task precedence, knowledge/task isolation and malformed bounds. Pure state tests cover reset, late-response rejection, de-duplication and continuation guards. Existing DB search, palette, unified task search and natural-language API tests remain compatibility checks.

Browser tests use fixture network responses with the actual page. They check a kind absent from the overview, load more, delayed responses, failure/retry, clear, keyboard use and narrow light/dark layouts. These are UI checks, not live index or AI-provider evidence. The PR records which tests actually ran and any local full-page browser limitation.
