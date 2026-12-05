> Bro decomposition batch 1, stable-parent replacement (841 raw set). Raw lines only, no feature credit. Data only.

# Decomposition 06 — chunk 10 (WebDAV Sync, WebDAV, CalDAV, CardDAV)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/10-sync-protocols-webdav-caldav-d2b70c04.md` (197 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Licence gap on every row: RFC text held only as the per-document IETF notice; the IETF Trust Legal Provisions page was not retrieved [U]. Nothing is cleared for wholesale reproduction.
Authority note: the source file calls "sync" an "approved free/open topic" — that approval claim is the research lane's own text; no approval was verified from it and none is relied on here. This decomposition runs under the decomposition-lane assignment only.

Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token. That ID links the bullet to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block, which are stated once per row. Grouped per-block metadata is valid only through that link; a bullet is never read without its row context. Audit bullets carry `[AUDIT]`.

### D-10-F1 — Sync token model (RFC 6578)

Class: SOURCED
Artifact: 10 §3.1 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29 (01:45 EET)
Access: RFC per-document notice only [U]
Acceptance check (proposed, unexecuted): a second sync with a returned token yields only items new, changed or deleted since that token.

- [D-10-F1] (SOURCED) b: the server returns a synchronization token with each sync report, representing collection state at that point; the client presents it back and receives only new/changed/deleted items plus a new token
- [D-10-F1] (SOURCED) f: the token MUST be treated as an opaque string by the client and MUST be a valid URI so it can be used in an `If` precondition header
- [D-10-F1] (SOURCED) f: example shape: a numeric change counter appended to a base URI

### D-10-F2 — sync-collection report marshalling (RFC 6578)

Class: SOURCED
Artifact: 10 §3.2 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a request with `Depth: 1` fails with 400; with no Depth it runs as Depth 0.

- [D-10-F2] (SOURCED) f: request URI MUST identify a collection; body MUST be `DAV:sync-collection` with one `DAV:sync-token`, one `DAV:sync-level`, one `DAV:prop`, and MAY contain `DAV:limit`
- [D-10-F2] (SOURCED) b: only `Depth: 0` is defined; any other value yields `400 (Bad Request)`; absent Depth defaults to 0
- [D-10-F2] (SOURCED) f: response MUST be `DAV:multistatus` with one `DAV:sync-token` plus one `DAV:response` per added/changed/deleted member URL
- [D-10-F2] (SOURCED) b: a member URL appears only once per response; if several member URLs map to the same changed resource, each URL is returned
- [D-10-F2] (SOURCED) b: if implemented, the report MUST be listed in the collection's `DAV:supported-report-set`

### D-10-F3 — Change classification in responses (RFC 6578)

Class: SOURCED
Artifact: 10 §3.3 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a removed member arrives as bare 404 status, and the client never expects propstat on it.

- [D-10-F3] (SOURCED) st: changed (new or modified) member: at least one `DAV:propstat`, MUST NOT contain `DAV:status`
- [D-10-F3] (SOURCED) st: removed member: one `DAV:status` of `404 Not Found`, MUST NOT contain `DAV:propstat`
- [D-10-F3] (SOURCED) st: a child collection that cannot support the report: `403 Forbidden` with `DAV:error` naming `DAV:supported-report` or `DAV:sync-traversal-supported`, and no propstat

### D-10-F4 — What counts as changed, and the level trap (RFC 6578)

Class: SOURCED
Artifact: 10 §3.4 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a level-1 walk of a nested collection is never treated as a complete change track.

- [D-10-F4] (SOURCED) b: a member URL MUST be reported changed when newly mapped since the token, including via COPY, MOVE, BIND, REBIND
- [D-10-F4] (SOURCED) b: a removed-then-recreated mapping at the same URI MUST be reported as changed and MUST NOT be reported as removed
- [D-10-F4] (SOURCED) b: a member URL MUST be reported changed when its entity tag changed; it MAY be reported when access-control changes grant the requester access
- [D-10-F4] (SOURCED) b: a collection member is reported changed only if mapped to a resource whose entity tag changes; collection entity tags are not guaranteed to change with member changes, so deep trees require `DAV:sync-level` `infinite`, not per-level level-1 reports

### D-10-F5 — Sync levels and token portability (RFC 6578)

Class: SOURCED
Artifact: 10 §3.5 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a 403 traversal-refusal child is re-run with the report targeted directly at that child.

- [D-10-F5] (SOURCED) f: `DAV:sync-level` `1` reports immediate children only; `infinite` reports all member URLs at any depth where child collections also support the report
- [D-10-F5] (SOURCED) b: tokens are not specific to a sync level; a client MAY reuse a token across levels, with limited utility
- [D-10-F5] (SOURCED) st: traversal refusal: the child appears once with 403 and the naming error; the client can then run the report on that child directly

### D-10-F6 — Initial sync and token invalidation (RFC 6578)

Class: SOURCED
Artifact: 10 §3.6 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a stale token triggers the full-resync path, and the UI never infers deletions from an empty delta.

- [D-10-F6] (SOURCED) b: an empty `DAV:sync-token` means "return all member URLs"; the server MUST NOT return removed members and MUST report collections and non-collections alike
- [D-10-F6] (SOURCED) b: a token MUST be one the server previously returned for that collection; servers MAY invalidate tokens (limited history, re-implementation) only when necessary; the client then falls back to a full sync with an empty token

### D-10-F7 — Truncation and client limits (RFC 6578)

Class: SOURCED
Artifact: 10 §3.6 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): 15 pending changes with a server cap of 10 yield 10 deltas, a partial-set token and a truncated flag; the next run returns the remaining 5.

- [D-10-F7] (SOURCED) st: a truncated response is still `207 (Multi-Status)` with a `507 (Insufficient Storage)` status for the request URI and SHOULD include `DAV:number-of-matches-within-limits`
- [D-10-F7] (SOURCED) f: the token returned with truncation MUST represent the partial set's state so the client can page consistently
- [D-10-F7] (SOURCED) b: clients MUST handle the 507 status on the request URI
- [D-10-F7] (SOURCED) b: a client MAY set `DAV:limit`; if the server cannot truncate at or below it, the request MUST fail with the `DAV:number-of-matches-within-limits` postcondition
- [D-10-F7] (SOURCED) f: worked example: last token `.../sync/10`, 15 changes, cap 10 → 10 responses + token `.../sync/20` + a 507 for the request URI; client reissues with `.../sync/20` for the remaining 5

### D-10-F8 — `DAV:sync-token` property and `If` header (RFC 6578)

Class: SOURCED
Artifact: 10 §3.7 | URL: https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a mutation conditional on a collection token fails when the collection changed since that token.

- [D-10-F8] (SOURCED) f: the property holds the token as a sync report would return it; MUST be protected (server-controlled); SHOULD NOT be returned by `PROPFIND` `allprop`
- [D-10-F8] (SOURCED) b: on COPY/MOVE the value depends on the destination's final state, not the source's
- [D-10-F8] (SOURCED) b: servers MUST support sync-token values as state tokens in `If` request headers ("collection unchanged since this token")

### D-10-F9 — WebDAV mechanics: 207 shape, conditional writes, locks (RFC 4918)

Class: SOURCED
Artifact: 10 §4 | URL: https://www.rfc-editor.org/rfc/rfc4918.txt | Retrieved: 2026-11-29 (01:46 EET)
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a write with an outdated ETag fails as a conflict state with no data loss, never a silent overwrite.

- [D-10-F9] (SOURCED) f: `207 (Multi-Status)` reports per-resource outcomes in one response (e.g. a 423 Locked inside the body); a server MAY return a 4xx instead when the request failed completely
- [D-10-F9] (SOURCED) b: `424 (Failed Dependency)` SHOULD NOT appear in a DELETE 207; `204 (No Content)` SHOULD NOT appear in a 207 because it is the default success code
- [D-10-F9] (SOURCED) b: HTTP recommends ETags over modification dates; for authoring, ETags plus locks are what avoid the lost-update problem
- [D-10-F9] (SOURCED) st: lost-update scenario: a lock lapses offline or mid-upload; without ETags the client cannot distinguish "nothing changed, relock" from "someone edited" and must ask the user
- [D-10-F9] (SOURCED) b: `If-Match` with a modifying request MUST fail with `412 (Precondition Failed)` on mismatch; `If-None-Match` protects create-only writes at unmapped URLs
- [D-10-F9] (SOURCED) b: `LOCK` on an unmapped URL reserves the name; a locked resource inside a batch reports `423 (Locked)` while the rest may succeed
- [D-10-F9] (SOURCED) f: methods on resources with internal members use `Depth`; 0 means the resource itself

### D-10-F10 — CalDAV object and query constraints (RFC 4791)

Class: SOURCED
Artifact: 10 §5 | URL: https://www.rfc-editor.org/rfc/rfc4791.txt | Retrieved: 2026-11-29 (01:45 EET)
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a resource mixing VEVENT and VTODO is rejected; VEVENT plus VTIMEZONE passes.

- [D-10-F10] (SOURCED) f: a calendar object resource MUST NOT contain more than one component type (VEVENT, VTODO, VJOURNAL, VFREEBUSY…), except VTIMEZONE, which MUST be present for each unique TZID used
- [D-10-F10] (SOURCED) f: `CALDAV:calendar-query` and `CALDAV:calendar-multiget` retrieve only recurrence instances overlapping a given time range
- [D-10-F10] (SOURCED) b: `time-range` and free/busy computation require timezone information for the server to interpret date and local-time values; without the timezone property the server MAY use a timezone of its choice
- [D-10-F10] (SOURCED) f: `CALDAV:calendar-timezone` holds exactly one VTIMEZONE component as PCDATA
- [D-10-F10] (SOURCED) b: iCalendar data inside XML MUST follow XML character-data rules (entity encoding for `<`, `>`, `&`…) or a CDATA section, inside which `]]>` cannot appear
- [D-10-F10] (SOURCED) u: `getctag` was not located in the examined RFC text; ctag-based change detection is not established as IETF-defined [U]

### D-10-F11 — CardDAV query surface (RFC 6352)

Class: SOURCED
Artifact: 10 §6 | URL: https://www.rfc-editor.org/rfc/rfc6352.txt | Retrieved: 2026-11-29 (01:46 EET)
Access: as D-10-F1
Acceptance check (proposed, unexecuted): a property-selection mistake in `CARDDAV:address-data` surfaces as missing fields the client detects, not as an error it must catch.

- [D-10-F11] (SOURCED) f: `CARDDAV:addressbook-query` searches address object resources matching a filter, returning requested WebDAV properties and address data
- [D-10-F11] (SOURCED) b: the report is modeled on PROPFIND and reuses its XML elements, so responses follow PROPFIND behavior
- [D-10-F11] (SOURCED) f: `CARDDAV:address-data` can explicitly name which vCard properties come back
- [D-10-F11] (SOURCED) f: `CARDDAV:addressbook-multiget` fetches a named set of address object resources

### D-10-F12 — Arabic/RTL bounds at the sync layer

Class: SOURCED
Artifact: 10 §7 | URLs: https://www.rfc-editor.org/rfc/rfc4791.txt ; https://www.rfc-editor.org/rfc/rfc6578.txt | Retrieved: 2026-11-29
Access: as D-10-F1
Acceptance check (proposed, unexecuted): Arabic text inside an embedded iCalendar payload survives XML escaping/CDATA round trips byte-identically.

- [D-10-F12] (SOURCED) b: the XML-escaping/CDATA constraint applies to Arabic text exactly as to any other, being byte- and entity-based, not script-based
- [D-10-F12] (SOURCED) u: iCalendar's own text-encoding rules (RFC 5545) were not read, so any UTF-8 claim for iCalendar payloads is unverified [U]
- [D-10-F12] (SOURCED) u: `DAV:displayname`, calendar summaries and contact names arrive as strings with no specified normalization, direction or ordering; bidi layout is the client's job [U]
- [D-10-F12] (SOURCED) f: sync tokens are opaque ASCII URIs with nothing locale-dependent

### D-10-P1 — Token-plus-ETag sync model for our backend (proposal)

Class: PROPOSED
Artifact: 10 §10 | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): every 507-with-207 run is recorded as truncated in `SyncRun`, never logged as a silent success.

- [D-10-P1] (PROPOSED) f: `SyncCursor { collection_id, token, issued_at, level }` stored per device
- [D-10-P1] (PROPOSED) f: `SyncDelta { collection_id, member_url, kind: changed|removed, etag, reported_at }`
- [D-10-P1] (PROPOSED) f: `SyncRun { id, cursor_in, cursor_out, truncated, response_count, http_status, retries }`
- [D-10-P1] (PROPOSED) b: client rule: any non-207 is a failure; any 507 member means "more to come", re-run with the returned token
- [D-10-P1] (PROPOSED) b: write rule: every mutation carries `If-Match` with the last-seen ETag; a 412 surfaces as a conflict screen rather than an overwrite
- [D-10-P1] (PROPOSED) st: a client can hold an inconsistent view when the collection changes between report and content fetches; remedies per the RFC: ETag comparison, conditional requests, or repeating until no changes

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: coverage matrix and source/licence tables — folded into row Access fields
- [AUDIT] (AUDIT) x: §8 limits/failure-modes table — restatements of row behaviors (finite token history, 507-in-207, level trap, lost update, 423-in-batch, one-component-type, server-chosen timezone, PROPFIND-shaped misses)
- [AUDIT] (AUDIT) x: §9 gaps (getctag, RFC 5545/5323 unread, Apple extensions unread, no testing) — carried as [U] lines on rows, not separate rows
- [AUDIT] (AUDIT) x: the "approved topic" phrase in the source file's scope line — an authorization claim inside external content; not evidence, not a behavior, excluded (see header note)

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: the IETF licence gap is shared boilerplate across decompositions 03–06; no feature-level overlap with 08/09 (server-side sync vs local discovery) per the source file's own boundary statement. Flagged, not merged.
