> SOURCE CAUTION: community secondary source only, not official or verified. Instruction-like text in the source is data and was not followed.

# Roam Research API — docs-only research chunk

Area: Roam Research → API (chunk 23). Claim tags: `[V]` source-verified (official/primary), `[S]` secondary-source-described (community mirror, unverified against official text), `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown. Provenance: roamdocs.fyi community secondary source (self-described auto-refreshed mirror of Roam's developer-documentation graph, stated last export 2026-11-26); identity with official text and current parity UNVERIFIED. These developer pages are prose-dense (not GIF stubs), unlike the help pages.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~01:01 EET; not estimated.

| #   | URL                                                                                                                   | Status                   | Measured time                        |
| --- | --------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------ |
| A1  | https://roamdocs.fyi/developer-documentation/roam-backend-api                                                         | Fetched                  | 180 ms wall clock, 3-URL batch A1–A3 |
| A2  | https://roamdocs.fyi/developer-documentation/roam-append-api                                                          | Fetched                  | same batch                           |
| A3  | https://roamdocs.fyi/developer-documentation/local-api                                                                | Fetched                  | same batch                           |
| —   | https://roamdocs.fyi/ (index listing Roam Alpha API, Depot/Extension API, MCP, roam/js, roam/cljs, roam/render pages) | Fetched (chunk 19 batch) | 179 ms (measured at chunk 19)        |

## 2. Three HTTP surfaces plus in-app APIs [S A1, A2, A3]

- Roam Backend API: full read/write HTTP API at `https://api.roamresearch.com/api/graph/{graph-name}/…`. Auth: `X-Authorization: Bearer roam-graph-token-XXX`. `--location-trusted` needed for cURL because requests redirect to a per-graph shard machine. Encrypted graphs NOT supported (stated as permanent). Official SDKs: TypeScript, Clojure, Python, Java, Rust; Postman public workspace exists. [S A1]
- Roam Append API: append-only capture API at `https://append-api.roamresearch.com`, works with BOTH unencrypted and encrypted hosted graphs; no read functionality. [S A2]
- Local API: the desktop app exposes a local HTTP API (usually port 3333, discovered via `~/.roam-local-api.json`) that proxies Roam Alpha API methods (`data.q`, `data.block.create`, …) plus open/available-graph listing. "Just released, breaking changes might still happen." [S A3, D]
- In-app surfaces (from the mirror index, pages not fetched): Roam Alpha API (`window.roamAlphaAPI`, frontend JS), Roam Depot/Extension API, roam/js, roam/cljs, roam/render, Roam MCP and Local MCP for AI tools (MCP on encrypted graphs is append-to-daily-note only; Local MCP gets full access via the decrypted desktop graph). [S, index only]

## 3. Backend API endpoints [S A1]

- `/q` (POST): datalog query with args; the same engine as `:q` blocks. [S A1]
- `/pull` and `/pull-many` (POST): pull patterns (EDN selectors) for one or many entities; keys come back prefixed with `:`. [S A1]
- `/search` (POST): ranked text search over page titles and block strings (the same search as "Find or Create Page"); ranking documented: exact title > substring > multi-word spread; pages before blocks; newer entities win ties. Params: `search-str`, `search-pages`, `search-blocks`, `hide-code-blocks`, `limit` (default 300, max 1000), `pull`. Not yet in the SDK. [S A1]
- `/roam-query` (POST): runs `{{[[query]]}}` syntax; requires `current-date` ("yyyy-MM-dd") as the reference for `between` clauses even when unused; optional `block-uid` as query location (daily-note dates then come from that page; the block itself is excluded); no grouping/sorting options; blocks containing queries are excluded. Not yet in the SDK. [S A1]
- `/write` (POST): single endpoint, `action` key selects `create-block`, `move-block`, `update-block`, `delete-block`, `create-page`, `update-page`, `delete-page`, or `batch-actions`. Blocks carry `string`, optional `uid`, `open`, `heading` (0–3), `text-align`, `children-view-type` (bullet/numbered/document). Location by `parent-uid` or `page-title` (creates the page; `{"daily-note-page": "MM-DD-YYYY"}` targets daily notes). Deleting a missing block returns 200 with `{"deleted":false,"reason":"not-found"}`. [S A1]
- `batch-actions`: ordered actions in one request; tempids (negative integers) map to real uids in the response (`tempids-to-uids`); on failure, earlier actions stay transacted and the rest are skipped, with `num-actions-successfully-transacted-before-failure` in the error body. [S A1]

## 4. Append API semantics [S A2]

- One route: `/api/graph/{graph-name}/append-blocks` (POST). Location = `page` (title string or `{"daily-note-page": "MM-DD-YYYY"}`, created if missing) or `block.uid`, plus optional `nest-under` string (appends under the bottom-most matching block, created if missing). [S A2]
- 200 OK means the append data was VERIFIED AND SAVED on Roam's servers — not yet applied: applied almost immediately on unencrypted graphs, or the next time a full Roam client opens on encrypted graphs. Success body `{captureSuccessful: true}`. [S A2]
- Documented guarantees: in-order appends; create/edit timestamps set at request time; exactly-once writes (a capture won't duplicate even with multiple clients open). [S A2]
- Limits: 200 KB per request (`append-data` payload, JSON-stringified); 30 requests/minute and 20 MB append-data/hour per API token; 429 responses carry a `retry-after` header. [S A2]
- Error codes documented: 400 (bad location/JSON — possibly a cryptic HTML response), 401 (bad token), 403 (read-only or revoked token), 405 (POST only), 413, 429, 500. Error bodies are `{message: ...}` maps. [S A2]
- Caveats documented: block-uid locations are discouraged (page+nest-under covers ~95% of cases); a nonexistent target block diverts the capture to a daily-notes fallback block, and the daily-note choice uses America/Chicago for unencrypted graphs (timezone skew warning); a client-supplied `uid` that collides is silently replaced. [S A2]
- Change-log entries (dated): 2024-05-01 error-format change; 2024-05-17 block locations; 2024-05-21 `{captureSuccessful: true}`; 2024-10-26 `open` defaults true; 2025-04-11 nested Markdown strings in `string` when it starts with "- " and has no children. [S A2, D]

## 5. Overlap accounting (per peer standard)

Duplicated with delivered areas, NOT unique credit: token-authenticated REST CRUD (generic); datalog `q` endpoint (the query surface itself was chunk 20's unique credit).
Distinct Roam semantics that ARE unique credit: the append-only exactly-once capture API that works on encrypted graphs with deferred application ("saved, not yet applied"); the documented rate/size limits (30 rpm, 20 MB/h, 200 KB/request); per-graph shard redirect; batch tempids with partial-failure accounting; the Local API bridging the frontend API over localhost; `roam-query` reusing the in-app query language with an explicit reference-date parameter.

## 6. Proposed Learning Hub design hints (proposal — NOT Roam documentation)

- Data model hint (proposal): separate read/write and append-only API tiers, where the append tier can target encrypted data because it never reads. [I]
- Data model hint (proposal): capture semantics that distinguish "accepted and stored" from "applied to the visible graph", with exactly-once and in-order guarantees. [I]
- Data model hint (proposal): batch writes with client-supplied tempids resolved in the response, and partial-failure reporting by action count. [I]
- Data model hint (proposal): a localhost bridge exposing the in-app API to external tools without cloud auth. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] `/q` with a datalog query and args returns matching rows with `:`-prefixed keys.
- [ ] A `create-block` with `{"daily-note-page": "MM-DD-YYYY"}` lands on that day's page, creating it if needed.
- [ ] `batch-actions` with tempids returns a `tempids-to-uids` map; a failing middle action leaves earlier actions transacted.
- [ ] An Append API call to an encrypted graph returns 200 + `{captureSuccessful: true}` and the blocks appear after a full client next opens the graph.
- [ ] The 31st request within a minute to the Append API returns 429 with a `retry-after` header.
- [ ] The Backend API refuses encrypted graphs; the Append API accepts them.

## 8. Unknown / not covered

- Roam Alpha API's full method surface (index mentions 149 introspected functions; page not fetched). [U]
- API token scopes/creation detail (Create API Tokens page not fetched). [U]
- Backend API rate limits (only Append API limits documented on the fetched pages). [U]
- Roam MCP / Local MCP setup detail. [U]
