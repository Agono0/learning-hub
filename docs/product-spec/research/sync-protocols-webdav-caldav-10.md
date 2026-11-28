> Provisional bro chunk Sync10 (WebDAV, CalDAV, CardDAV; RFC docs). ctag unverified. Cross-lane candidates, dedupe before use.

# Chunk 10 — Sync protocols: WebDAV Sync, WebDAV, CalDAV, CardDAV

Scope: approved free/open topic "sync". Official standards only (IETF Standards Track RFCs). No accounts, installs, purchases, code copying, implementation or testing. Retrieval date 2026-11-29 (EET).

Unit: one raw detailed spec line = one behavior, field, precondition, status code or limit an implementer would have to reproduce, with its source. No padding, no restating earlier chunks. Chunks 08 and 09 covered local discovery; this chunk covers server-side collection sync, which is a different mechanism.

## 1. Coverage by the 13 types

| #   | Type                   | What this chunk holds                                                                                                                        |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Admin / billing        | Nothing.                                                                                                                                     |
| 2   | Accessibility          | Nothing sourced. [U]                                                                                                                         |
| 3   | Offline                | Substantial: the whole model is "client was offline, here is what changed", with token invalidation and full-resync fallback. Sections 3, 5. |
| 4   | Security / privacy     | Moderate: preconditions (If-Match, If-None-Match, If header with sync tokens), 412 failures, lock tokens and 423. Sections 3.6, 4.           |
| 5   | Integrations           | Substantial: this is the contract for talking to calendars, contacts and file stores. Sections 3–6.                                          |
| 6   | Analytics              | Nothing sourced.                                                                                                                             |
| 7   | Gamification           | Nothing.                                                                                                                                     |
| 8   | Social / collaboration | Thin: shared collections and access-control-driven change reporting. Section 3.4.                                                            |
| 9   | Content authoring      | Moderate: calendar object resource constraints, address-data selection. Sections 5, 6.                                                       |
| 10  | Moderation             | Nothing.                                                                                                                                     |
| 11  | Support                | Moderate: the status codes here (207, 403, 404, 412, 423, 507) are the diagnosable surface. Section 8.                                       |
| 12  | Onboarding             | Thin: initial sync semantics decide what a new device shows. Section 3.3.                                                                    |
| 13  | Bilingual / i18n       | Narrow: XML entity/CDATA constraints on embedded iCalendar data. Section 7.                                                                  |

## 2. Sources and licensing

| Source                                                                           | URL                                        | Retrieved | License / access                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------- | ------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RFC 6578 — Collection Synchronization for WebDAV                                 | https://www.rfc-editor.org/rfc/rfc6578.txt | 01:45 EET | Free and open publication. Document notice: "Copyright (c) 2013 IETF Trust and the persons identified as the document authors. All rights reserved. This document is subject to BCP 78 and the IETF Trust's Legal Provisions Relating to IETF Documents" (notice form as carried by RFC 6762; the Legal Provisions page itself was not retrieved in this session). |
| RFC 4918 — HTTP Extensions for Web Distributed Authoring and Versioning (WebDAV) | https://www.rfc-editor.org/rfc/rfc4918.txt | 01:46 EET | Same publisher and notice form.                                                                                                                                                                                                                                                                                                                                    |
| RFC 4791 — Calendaring Extensions to WebDAV (CalDAV)                             | https://www.rfc-editor.org/rfc/rfc4791.txt | 01:45 EET | Same.                                                                                                                                                                                                                                                                                                                                                              |
| RFC 6352 — CardDAV                                                               | https://www.rfc-editor.org/rfc/rfc6352.txt | 01:46 EET | Same.                                                                                                                                                                                                                                                                                                                                                              |

No blanket clearance: RFC text is held only as the per-document copyright notice, because the IETF Trust Legal Provisions page was not retrieved. Nothing here is cleared for wholesale reproduction; the summaries below are short factual statements, not excerpts at length.

Robots for www.rfc-editor.org were checked before the first fetch of that domain in this topic (chunk 08, section 2); no disallowed path was fetched.

## 3. RFC 6578 — WebDAV collection sync

Sourced behavior.

### 3.1 The token model

| Element       | Rule                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Purpose       | The server returns a synchronization token with each sync report; the token represents the state of the collection at that point                             |
| Next round    | The client presents the token back later and the server returns only items that are new, changed or deleted since that token was generated, plus a new token |
| Token type    | The token MUST be treated as an opaque string by the client; it MUST be a valid URI so it can be used in an `If` precondition header                         |
| Example shape | A numeric counter of changes, appended to a base URI                                                                                                         |

### 3.2 Report marshalling

| Rule         | Detail                                                                                                                                          |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Request URI  | MUST identify a collection                                                                                                                      |
| Request body | MUST be a `DAV:sync-collection` element containing one `DAV:sync-token`, one `DAV:sync-level` and one `DAV:prop`, and MAY contain a `DAV:limit` |
| Depth        | Only `Depth: 0` is defined; any other value yields `400 (Bad Request)`; absent Depth defaults to 0                                              |
| Response     | MUST be `DAV:multistatus` with one `DAV:sync-token` plus one `DAV:response` per added, changed or deleted member URL                            |
| Duplicates   | A given member URL MUST appear only once in the response; if several member URLs map to the same changed resource, each URL MUST be returned    |
| Advertising  | If implemented, the report MUST be listed in the collection's `DAV:supported-report-set`                                                        |

### 3.3 Change classification in the response

| Member state                                    | Required response content                                                                                                               |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Changed (new or modified)                       | At least one `DAV:propstat`; MUST NOT contain a `DAV:status`                                                                            |
| Removed                                         | One `DAV:status` of `404 Not Found`; MUST NOT contain `DAV:propstat`                                                                    |
| Child collection that cannot support the report | One `DAV:status` of `403 Forbidden`, a `DAV:error` with `DAV:supported-report` or `DAV:sync-traversal-supported`, and no `DAV:propstat` |

### 3.4 What counts as changed, and the level trap

- A member URL MUST be reported as changed if it was newly mapped into the collection since the token (including via COPY, MOVE, BIND, REBIND).
- If a mapping was removed and a new mapping with the same URI created, it MUST be reported as changed and MUST NOT be reported as removed.
- A member URL MUST be reported as changed if its entity tag changed since the token.
- A member URL MAY be reported as changed when access control changes grant the requester access.
- A collection member MUST be reported as changed only if it is mapped to a resource whose entity tag changes. There is no guarantee that changes to members change the collection's entity tag, so a client cannot track a deep tree by running level-1 reports at each level; `DAV:sync-level` must be `infinite` for that.

### 3.5 Sync levels

| Value             | Behavior                                                                                                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1`               | Only immediate children of the request URI are reported                                                                                                                                                                         |
| `infinite`        | All member URLs at any depth are reported, provided child collections also support the report                                                                                                                                   |
| Token portability | Tokens are not specific to the sync level; a client MAY reuse a token across levels, though the utility is limited                                                                                                              |
| Traversal refusal | A child collection that cannot be reported under `infinite` MUST appear once with `403` and an error naming `DAV:supported-report` or `DAV:sync-traversal-supported`; the client can then run the report directly on that child |

### 3.6 Initial sync, token invalidation, truncation

| Case               | Rule                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Initial sync       | An empty `DAV:sync-token` means "return all member URLs"; the server MUST NOT return removed member URLs, and MUST report collections and non-collections alike                                                                                  |
| Token invalidation | A token MUST be one the server previously returned for that collection; servers MAY invalidate tokens (limited history, re-implementation) but MUST do so only when necessary, and the client then falls back to a full sync with an empty token |
| Truncation         | A server MAY truncate; the response MUST still be `207 (Multi-Status)` with a `507 (Insufficient Storage)` status for the request URI and SHOULD include `DAV:number-of-matches-within-limits`                                                   |
| Truncated token    | The token returned MUST represent the state of the partial set, so the client can page through changes consistently                                                                                                                              |
| Client duty        | Clients MUST handle the 507 status on the request URI                                                                                                                                                                                            |
| Client-set limit   | A client MAY set `DAV:limit`; if the server cannot truncate at or below it, the request MUST fail with the `DAV:number-of-matches-within-limits` postcondition                                                                                   |

Worked example from the RFC: last token `.../sync/10`, 15 changes since, server caps at 10, so it returns 10 responses, token `.../sync/20`, plus a 507 response for the request URI; the client reissues with `.../sync/20` for the remaining 5.

### 3.7 `DAV:sync-token` property and the `If` header

- The property holds the token as a sync report would return it, is MUST-be-protected (server-controlled), and SHOULD NOT be returned by `PROPFIND` with `allprop`.
- COPY/MOVE: the value depends on the destination's final state, not the source's.
- Servers MUST support sync-token values as state tokens in `If` request headers, letting a client make a request conditional on "the collection has not changed since this token".

## 4. RFC 4918 — WebDAV mechanics this depends on

Sourced behavior.

| Element                   | Rule                                                                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `207 (Multi-Status)`      | Used to report per-resource outcomes in one response, e.g. which internal resources could not be deleted and why (a 423 Locked inside the 207 body)                                          |
| Partial vs total failure  | A server MAY return a 4xx instead of 207 when the request failed completely                                                                                                                  |
| Status codes inside 207   | `424 (Failed Dependency)` SHOULD NOT appear in a DELETE 207; `204 (No Content)` SHOULD NOT appear in a 207 because 204 is the default success code                                           |
| ETag vs modification date | HTTP recommends ETags over modification dates for caching; the case is stronger for authoring, where ETags plus locks are what avoid the lost-update problem                                 |
| Lost-update scenario      | A client may fail to renew a lock while offline or mid-upload; without ETags it cannot tell "nothing changed, just relock" from "someone edited", and must ask the user whether to overwrite |
| Conditional writes        | `If-Match` with a modifying request; on failure the request MUST fail with `412 (Precondition Failed)`                                                                                       |
| Create-only writes        | `If-None-Match` avoids the lost-update problem when creating a new resource at an unmapped URL                                                                                               |
| Locking                   | `LOCK` on an unmapped URL reserves the name; a locked resource in a batch reports `423 (Locked)`                                                                                             |
| Depth                     | Methods on resources with internal members use a `Depth` header; 0 means the resource itself                                                                                                 |

## 5. RFC 4791 — CalDAV

Sourced behavior.

| Item                           | Rule                                                                                                                                                                                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Calendar object resource       | MUST NOT contain more than one type of calendar component (VEVENT, VTODO, VJOURNAL, VFREEBUSY and so on), except VTIMEZONE, which MUST be present for each unique TZID used in the object. One VEVENT plus one VTIMEZONE is valid; VEVENT plus VTODO is not |
| Query reports                  | `CALDAV:calendar-query` and `CALDAV:calendar-multiget` allow clients to retrieve only recurrence instances overlapping a given time range                                                                                                                   |
| Time range and floating values | The `time-range` in a calendar-query, and free/busy computation, require time zone information so the server can interpret "date" and "date with local time" values; without the timezone property the server MAY use a timezone of its choice              |
| Timezone property              | `CALDAV:calendar-timezone` holds exactly one VTIMEZONE component as PCDATA                                                                                                                                                                                  |
| XML embedding                  | iCalendar data inside the XML element MUST follow XML character-data rules: entity encoding for `&lt;`, `&gt;`, `&amp;` and so on, or a CDATA section, and inside CDATA the sequence `]]>` cannot appear                                                    |

`getctag` was not located in the examined text of RFC 4791 or RFC 6352, so it is not established here as an IETF-defined property; treat ctag-based change detection as [U] until a source is read.

## 6. RFC 6352 — CardDAV

Sourced behavior.

| Item            | Rule                                                                                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Query report    | `CARDDAV:addressbook-query` searches address object resources matching a filter, returning the WebDAV properties and address data requested                 |
| Response shape  | The report is modeled on PROPFIND and reuses PROPFIND's XML elements, so a request can ask for WebDAV properties and the response follows PROPFIND behavior |
| Field selection | `CARDDAV:address-data` can explicitly name which vCard properties come back in the matched address data                                                     |
| Multiget        | `CARDDAV:addressbook-multiget` fetches a named set of address object resources                                                                              |

## 7. Arabic and RTL in this chunk

| Item                                     | Observation                                                                                                                                                                                            | Status                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| iCalendar data inside XML                | The RFC requires XML escaping or CDATA, and forbids `]]>` inside CDATA; that constraint applies to Arabic text exactly as to any other, since the escaping is byte- and entity-based, not script-based | Sourced (RFC 4791 note).       |
| Character encoding of iCalendar payloads | iCalendar's own text encoding rules were not read in this session (RFC 5545 not retrieved), so any claim about UTF-8 in iCalendar is [U]                                                               | [U]                            |
| Display of names and summaries           | `DAV:displayname`, calendar summaries and contact names are returned as strings; no page read specifies normalization, direction or ordering, so bidi layout is the client's job                       | [U]                            |
| Sync tokens                              | Opaque ASCII URIs; nothing locale-dependent                                                                                                                                                            | Sourced (RFC 6578 token rule). |

## 8. Limits and failure modes

| Source      | Limit or failure                                                                                                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WebDAV Sync | Token history is finite; an old token is rejected and forces a full sync                                                                                                                                |
| WebDAV Sync | Truncation reports 507 on the request URI while still returning 207, so a client that only checks for 200 silently loses changes                                                                        |
| WebDAV Sync | Level-1 reports at each level do not track deep changes, because collection entity tags may not change                                                                                                  |
| WebDAV Sync | A client can see an inconsistent view if the collection changes between the report and the content fetches; the RFC's remedies are ETag comparison, conditional requests, or repeating until no changes |
| WebDAV      | Writes without preconditions can silently overwrite (lost update)                                                                                                                                       |
| WebDAV      | A locked member inside a batch fails with 423 while the rest of the batch may succeed                                                                                                                   |
| CalDAV      | One component type per resource: mixing a VEVENT and a VTODO in one resource is invalid                                                                                                                 |
| CalDAV      | Missing timezone data lets the server pick a timezone, so range queries can be wrong in a way the client cannot see                                                                                     |
| CardDAV     | Query results are PROPFIND-shaped, so property-selection mistakes surface as missing fields, not errors                                                                                                 |

## 9. Gaps

- `getctag` (change tag) is not established from any source read; the widely used ctag mechanism is not in the examined RFC text. [U]
- RFC 5545 (iCalendar) and RFC 5323 (WebDAV SEARCH) were not retrieved, so recurrence, text escaping and `DAV:limit`'s own definition are second-hand from the citing RFCs. [U]
- Apple's CalDAV/CardDAV extensions were not read; no Apple source was fetched for this chunk. [U]
- No server, client or interoperability testing was performed. Every statement is documentation-derived.
- License clearance is partial: RFC text is held only as the per-document notice with the Legal Provisions page unretrieved, so treat reuse as unresolved rather than cleared. [U]

## 10. Proposed place in our app — design only, unexecuted

Proposed sync model for our own backend, following the token-plus-ETag shape the RFCs define:

- `SyncCursor { collection_id, token, issued_at, level }` stored per device.
- `SyncDelta { collection_id, member_url, kind: changed|removed, etag, reported_at }`.
- `SyncRun { id, cursor_in, cursor_out, truncated, response_count, http_status, retries }` so a 507-with-207 is a recorded state, not a silent success.
- Client rule: treat any non-207 as failure, and any 507 member as "more to come", then re-run with the returned token.
- Write rule: every mutation carries `If-Match` with the ETag the client last saw; a 412 surfaces as a conflict screen rather than an overwrite.

Acceptance criteria (unexecuted, no test run):

1. A sync run with 15 pending changes and a server cap of 10 yields 10 deltas, a new cursor and a truncated flag, and the next run returns the remaining 5. Unexecuted.
2. A stale token produces a full-resync path and the UI never shows deletions inferred from an empty delta. Unexecuted.
3. A write with an outdated ETag fails with a conflict state and no data loss. Unexecuted.
4. A level-1 walk of a nested collection is never treated as complete. Unexecuted.

## 11. Counts

- Sources read for this chunk: 4 RFCs (6578, 4918, 4791, 6352).
- Line count of this file: reported in the delivery message from the file's own `wc -l`.
