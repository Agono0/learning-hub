# Notion research — Chunk 5: API platform (credentials, OAuth, versioning, errors, webhooks, search, Admin, MCP)

> Corrections apply: `notion-inventory-05b-webhook-correction.md` replaces the webhook delivery passages. At-most-once is a documented aim, not a duplicate-free guarantee; consumers tolerate duplicates and reordering; the source says up to eight retries and the total attempt count is unresolved, so eight total attempts must not be encoded. Where the files disagree, the correction wins.

Docs-only feature research for the Learning Hub feature spec. No repo, branch or PR touched. No Notion source code copied.

**Sources observed:** 2026-11-29. **Primary sources:** Notion developer docs; exact URLs in §16.
**Tags:** **[SV]** source-verified, **[DC]** dated claim (version/date anchor), **[INF]** inferred design idea (proposal only), **[UNK]** unknown (listed in §15).
**Checkboxes** are proposed acceptance tests. None was executed against Notion.

### Overlap notes

- Chunk 1 covers database and view objects; chunk 2 covers block and markdown endpoints and the content-side rate limits; chunk 3 covers template endpoints; chunk 4 covers connection capabilities as they affect sharing. This chunk covers the platform layer: who a caller is, how a call is versioned, how failures look, how events arrive, and the adjacent surfaces (search, Admin, MCP).
- Nothing here describes an implementation. All mechanisms beyond what the docs state are tagged **[INF]**.

---

## 1. Area map

```
API platform
├── Credential models
│   ├── Personal access token (acts as you)
│   ├── Internal connection token (acts as the connection)
│   ├── OAuth integration (scoped workspaces)
│   └── Public integration (any workspace, optional Marketplace listing)
├── Authentication mechanics
│   ├── Authorization: Bearer
│   ├── Notion-Version (required)
│   ├── Notion-Beta flags (opt-in betas, revision-dated)
│   └── Base URLs: api.notion.com, api.notion.com/admin
├── Capabilities
│   ├── Content: read / update / insert
│   ├── Comments: read / insert
│   ├── User information: none / without email / with email
│   └── Agent: view and interact / edit selected
├── OAuth 2.0 flow
│   ├── Installation scope (immutable), redirect URIs
│   ├── Authorization URL + page picker
│   ├── Code exchange (HTTP Basic with client id/secret)
│   ├── Token response (access, refresh, bot_id, workspace, owner, duplicated template)
│   └── Refresh (rotates both tokens)
├── Versioning
│   ├── Date-named versions, required header
│   ├── Breaking vs additive changes
│   ├── What may change without a version bump
│   └── Beta flags and GA grace period
├── Errors, retries, rate limits
├── Webhooks
│   ├── Subscription + verification handshake
│   ├── Event catalog (page, database, data source, comment, file upload)
│   ├── Aggregation windows and ordering caveats
│   └── Retry policy
├── Search API (titles only; index lag)
├── Admin API (Enterprise only; organization bot token)
└── MCP (OAuth 2.0 + PKCE; unversioned tool surface)
```

---

## 2. Credential models

**[SV]** Four ways to authenticate, compared on the docs' own axes:

|                     | Personal access token          | Internal connection                                 | OAuth integration                                               | Public integration                    |
| ------------------- | ------------------------------ | --------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------- |
| Workspace scope     | One workspace                  | One workspace                                       | Workspaces selected at creation                                 | Any workspace                         |
| Whose access        | Yours                          | The connection's own                                | Each user's authorized access                                   | Each user's authorized access         |
| Content access      | Your existing page permissions | Permissions granted to the connection               | Pages chosen in the OAuth page picker                           | Pages chosen in the OAuth page picker |
| Authentication      | A token you create             | An API token for the connection                     | OAuth access tokens                                             | OAuth access tokens                   |
| Managed by          | You                            | Creator, workspace owners, anyone it is shared with | Creator, development-workspace owners, anyone it is shared with | Creator, anyone it is shared with     |
| Marketplace listing | Not eligible                   | Not eligible                                        | Not eligible                                                    | Optional, subject to review           |

**Shared concepts**

- Capabilities gate operations; content access gates pages. "Permission to update pages does not grant access to every page."
- Sharing content differs by model: internal connections get pages added in the Developer portal's Content access tab or via `Add connections` in Notion; OAuth users select pages in the page picker, and selecting a parent grants its children; personal access tokens need no sharing step and inherit the creator's permissions.
- Connection owners can change settings, refresh credentials and delete the connection; internal, OAuth and public integrations can have multiple owners.
- Internal connections, OAuth integrations and public integrations can subscribe to webhooks. Personal access tokens cannot (they are not connections).

**Creating an internal connection [SV]** requires being a workspace owner. The token is shown in the connection's Configuration tab and is sent on every request.

**Acceptance checks (proposed tests)**

- [ ] A personal access token can read exactly what its creator can read, filtered by its capabilities, with no separate sharing step.
- [ ] An internal connection sees nothing until a page is added to it, then sees that page and its children.
- [ ] An OAuth-authorized app sees only pages selected in the page picker plus their children.
- [ ] A personal access token cannot register a webhook subscription.
- [ ] Any connection owner can rotate credentials and delete the connection; non-owners cannot.

---

## 3. Authentication mechanics

**[SV]**

- HTTPS only; base URL `https://api.notion.com` (Admin API: `https://api.notion.com/admin`).
- Every request carries `Authorization: Bearer {token}` and a `Notion-Version` header. Missing version returns `400 missing_version`.
- JSON bodies; `Content-Type: application/json`; file uploads use multipart.
- IDs may be sent with or without dashes; property names are snake_case; dates are ISO 8601; `null` clears a URL property.
- Pagination is cursor-based: pass `next_cursor` back as `start_cursor`.

**Cursors are opaque [SV]** — they may embed session metadata and may change in format at any time; do not parse, validate or store them beyond passing them back.

**Beta flags [SV]** — `Notion-Beta: name-YYYY-MM-DD` alongside `Notion-Version`. Multiple betas are comma-separated. Beta revisions can include breaking changes; using an older revision, an unknown name, a malformed flag, a duplicate name or an unsupported revision returns an error naming the current flag. When a beta goes GA, the header is ignored for a grace period.

**Acceptance checks (proposed tests)**

- [ ] A request without `Notion-Version` returns `400 missing_version`.
- [ ] A malformed beta flag returns an error naming the current supported flag.
- [ ] A cursor is accepted only as returned; a modified cursor fails rather than silently returning different data.
- [ ] IDs with and without dashes resolve to the same resource.

---

## 4. Capabilities in depth

**[SV]**

| Group    | Capability                 | Grants                                                                                | Notable limits                                                                                                        |
| -------- | -------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Content  | Read content               | Read existing pages, databases, blocks; response fields gated by this capability      | Cannot update                                                                                                         |
| Content  | Update content             | Update existing content                                                               | Cannot create                                                                                                         |
| Content  | Insert content             | Create content                                                                        | Does not grant reading full objects                                                                                   |
| Comments | Read comments              | Read comments on pages/blocks                                                         | —                                                                                                                     |
| Comments | Insert comments            | Add comments or reply in a discussion                                                 | A comment-only connection can still read its own bot user                                                             |
| User     | No user information        | User objects omit name, photo, email                                                  | —                                                                                                                     |
| User     | Without email              | Includes name and photo, omits email                                                  | —                                                                                                                     |
| User     | With email                 | Full user object                                                                      | —                                                                                                                     |
| Agent    | View sessions and interact | Query/retrieve agents, start/continue/read sessions; assign or mention a shared agent | Reaches only Custom Agents selected in the Agent access tab                                                           |
| Agent    | Edit selected agents       | Update a selected agent, including status                                             | Alone, does not permit reading agents or sessions; deletion and credit limits are restricted to PATs or the Admin API |

**Rules worth copying**

- User capabilities gate `List all users` and `Retrieve a user` as well as field content.
- Changing capabilities on a public connection forces users to re-authenticate.
- Requesting the minimum capability set improves installability with workspace admins; the docs give the mapping (data-in → insert; export → read; property/block updates → update).

**Acceptance checks (proposed tests)**

- [ ] `Read content` alone cannot update or create.
- [ ] `Insert content` alone can create but cannot read the object back.
- [ ] `No user information` yields user objects with no name, photo or email, and blocks user listing endpoints.
- [ ] A capability change on a public connection invalidates prior authorization.
- [ ] An agent capability reaches only the agents explicitly selected.

---

## 5. OAuth 2.0 flow

**[SV]** Scoped OAuth integrations and public integrations use the same flow; Marketplace review is not required to start authorizing.

1. **Create the integration** in the Developer portal with redirect URI(s) and an installation scope: `Any workspace` or `Or select 1 or more workspaces`. **The scope cannot be changed after creation.**
2. **Send the user to the authorization URL** from the Developer portal.
3. **User selects pages** in the page picker; selecting a parent grants its children.
4. **Redirect** to the configured redirect URI with a `code` query parameter.
5. **Exchange the code**: `POST https://api.notion.com/v1/oauth/token` with HTTP Basic auth of `CLIENT_ID:CLIENT_SECRET` (base64) and a JSON body of `grant_type: "authorization_code"`, `code`, and `redirect_uri` (required when it was supplied as a query param or when multiple redirect URIs exist; otherwise not allowed).
6. **Token response** includes `access_token`, `refresh_token`, `bot_id`, `duplicated_template_id` (the new page created from the connection's template, or null), `owner` (the authorizing user), `workspace_icon`, `workspace_id`, `workspace_name`.
7. **Refresh**: `POST` the same endpoint with the `refresh_token`; the response contains a **new access token and a new refresh token**, so both must be stored.
8. **Storage guidance**: relate tokens to the resources they were granted for, store everything returned (re-running authorization is hard or impossible), and store the pair from every successful authorization, including re-authorizations.

**Error handling [SV]** — token request failures return a JSON body with an `error` field using standard OAuth error codes; `invalid_grant` (400) covers an invalid, expired, revoked or mismatched code or refresh token.

**Data-model hint (proposal) [INF]**

```
credential { id, kind: pat|internal|oauth, workspace_id, bot_id,
             access_token_hash, refresh_token_hash, expires_at,
             capabilities{...}, granted_page_ids[], owner_user_id }
```

Store hashes, never plaintext, and treat each authorization as a new credential record rather than mutating the old one, so a re-authorization cannot silently inherit stale grants.

**Acceptance checks (proposed tests)**

- [ ] The installation scope cannot be widened after creation.
- [ ] A code exchanged twice fails with `invalid_grant`.
- [ ] Refresh returns a new refresh token and the old one stops working.
- [ ] The token response's `owner`, `workspace_id` and `workspace_name` are persisted for display.
- [ ] `duplicated_template_id` is null when the connection has no template.
- [ ] A missing `redirect_uri` where required is rejected.

---

## 6. Versioning

**[SV]** Versions are named for their release date; `Notion-Version` is mandatory. A new version ships only for backwards-incompatible changes.

**Changes that ship without a version bump (clients must tolerate):**

- Additive changes: new endpoints, optional request parameters, new response fields. These apply to **every** version at once, including older pinned ones.
- Link format changes: `url` on pages/databases/data sources and `href` on mentions are for humans, not identifiers; they moved from `https://www.notion.so/{page-id}` to `https://app.notion.com/p/{page-id}` in June 2026 **[DC]**. Use `id` fields.
- Opaque identifier changes: pagination cursors and request IDs may change format or length.
- Error message text may be reworded; `code` values are stable.
- Rate limits may change; always honor `Retry-After`.
- Result ordering and pagination behavior may change where no order is guaranteed.

**Practical rules the docs state**

- Deserialize with a parser that ignores unknown fields; strict parsing will eventually break, especially for slow-updating clients.
- Treat cursors as opaque.
- The `v1` in URLs is unrelated to versioning and will not change.

**SDK versioning [SV]** — the JavaScript SDK versions independently; major releases may drop support for older API versions and change the default version. `v5.0.0` dropped `2022-06-28` and earlier; `v5.12.0` added `2026-03-11`.

**Retirement [SV]** — no current plans to stop supporting older API versions; any change would come with notice and migration guidance.

**Acceptance checks (proposed tests)**

- [ ] A pinned older version still receives newly added response fields.
- [ ] Parsing that rejects unknown fields breaks when a field is added; the shipped client does not.
- [ ] A cursor round-trips without inspection.
- [ ] An SDK major upgrade that drops a version fails loudly at request time rather than silently using a different version.

---

## 7. Errors, retries, rate limits

**[SV]** Error body: `code` identifies the class, `message` explains this request, `request_id` is included when available, `additional_data` may carry retry guidance.

| HTTP | `code`                            | Meaning                                                                       |
| ---- | --------------------------------- | ----------------------------------------------------------------------------- |
| 400  | `invalid_json`                    | Body not decodable                                                            |
| 400  | `invalid_request_url`             | Bad URL                                                                       |
| 400  | `invalid_request`                 | Unsupported request                                                           |
| 400  | `invalid_grant`                   | OAuth grant invalid/expired/revoked/mismatched                                |
| 400  | `validation_error`                | Body does not match schema                                                    |
| 400  | `missing_version`                 | `Notion-Version` absent                                                       |
| 400  | `invalid_beta`                    | Beta flag malformed, unknown, or wrong revision                               |
| 401  | `unauthorized`                    | Bad bearer token                                                              |
| 403  | `restricted_resource`             | Lacks permission **or** workspace block limit; message explains               |
| 404  | `object_not_found`                | Not found **or** not shared with this token; message may name the connection  |
| 409  | `conflict_error`                  | Transaction/data collision; retry with current parameters                     |
| 429  | `rate_limited`                    | Over a limit                                                                  |
| 500  | `internal_server_error`           | Unexpected                                                                    |
| 502  | `bad_gateway`                     | Upstream failure                                                              |
| 503  | `service_unavailable`             | Unavailable or response could not be built in 60s; **a write may have saved** |
| 503  | `database_connection_unavailable` | Database not queryable                                                        |
| 504  | `gateway_timeout`                 | Timed out                                                                     |
| 529  | `service_overload`                | Temporarily overloaded                                                        |

**Retry policy [SV]** — retry 429 and 529 (except 429 with `public_api_request_blocked`); retry 500/502/503/504 only for idempotent methods unless the client has its own idempotency protection; a 503 on a write needs `additional_data.retry_guidance` checked first; 400s usually need fixing, not retrying; 401 means authentication failed; 403 may be permissions or a block limit.

**Rate limits [SV]** — per connection: 600/min (Business, Enterprise), 180/min (other plans); data source queries about 3/s per connection; a shared per-workspace limit; `Retry-After` in seconds, up to 60 for the connection limit and longer for the workspace limit; `additional_data.rate_limit_reason` names the limit; `public_api_request_blocked` is terminal.

**Acceptance checks (proposed tests)**

- [ ] A 404 for an unshared page is distinguishable from a 404 for a nonexistent ID by the message and by the caller's own records.
- [ ] A 503 on a write triggers a read-back before any retry.
- [ ] A 429 with `public_api_request_blocked` stops the client instead of retrying.
- [ ] `Retry-After` is honored exactly, including values above 60 seconds.
- [ ] Error handling keys off `code`, not `message` text.

---

## 8. Webhooks

### 8.1 Subscription and verification

**[SV]**

1. Create a subscription in the connection's Webhooks tab with a **public HTTPS** URL (localhost is unreachable).
2. Choose event types (changeable later).
3. Notion sends a one-time POST containing `verification_token`.
4. Paste the token into the Verify dialog (a `Resend token` option exists) to activate.
5. **The URL cannot be changed after verification**; changing it requires deleting and recreating the subscription. Event subscriptions can change at any time.

**Acceptance checks (proposed tests)**

- [ ] An unverified subscription receives no events.
- [ ] A non-HTTPS or localhost URL is refused.
- [ ] After verification, the URL field is locked and the only path is delete-and-recreate.
- [ ] Event selection can be changed without recreating the subscription.

### 8.2 Event catalog

**[SV]** Documented types, each with a sample payload:

- Page: `page.created`, `page.properties_updated`, `page.content_updated`, `page.moved`, `page.deleted`, `page.undeleted`, `page.locked`, `page.unlocked`, `page.permissions_updated`, `page.transcription_block_transcript_deleted`.
- Database: `database.created`, `database.content_updated`, `database.schema_updated`, `database.moved`, `database.deleted`, `database.undeleted`.
- Data source: `data_source.created`, `data_source.content_updated`, `data_source.schema_updated`, `data_source.moved`, `data_source.deleted`, `data_source.undeleted`.
- Comment: `comment.created`, `comment.updated`, `comment.deleted`.
- File upload: `file_upload.created`, `file_upload.completed`, `file_upload.expired`, `file_upload.failed`.
- View: `view.created`, `view.updated`, `view.deleted`.

### 8.3 Delivery behavior

**[SV]**

- Target: within 5 minutes; most within a minute.
- **Aggregation:** frequently occurring events (notably `page.content_updated`) are combined per entity in a window of about one minute, so the first occurrence can be delayed about a minute. `page.created` is not aggregated and usually arrives within seconds; changes right after creation arrive as their own events. The first `page.properties_updated` for a page is sent right away and opens a one-minute window that absorbs later property edits.
- **Ordering:** events may arrive out of order; use the timestamp to reorder; events may not reflect current state, so fetch the latest data.
- **Retries (assembly note: the at-most-once wording is unresolved; a retry policy implies the same event may be delivered more than once, so no duplicate-free delivery is claimed and receivers must tolerate duplicates):** at-most-once is the aim; a failed acknowledgement is retried up to 8 times with exponential backoff, with the final attempt about 24 hours after the trigger.

**Data-model hint (proposal) [INF]**
Persist an event log keyed by `(entity_id, event_type, timestamp)` with a processed marker, and reconcile by refetching the entity on a schedule. Treat webhooks as a hint to refetch, not as the source of truth; that is exactly what the docs recommend.

**Acceptance checks (proposed tests)**

- [ ] Two edits within a minute produce one aggregated `page.content_updated`, not two.
- [ ] `page.created` arrives before any aggregated content event for the same page.
- [ ] Out-of-order delivery is handled by timestamp, not arrival order.
- [ ] An endpoint returning a failure is retried up to 8 times and then stops.
- [ ] A receiver that only applies the payload (without refetching) can end up stale, and the implementation documents that.

---

## 9. Search API

**[SV]** Search matches **page and data source titles** only. `filter.property = "object"` with `filter.value` `page` or `data_source` narrows results; a smaller `page_size` and requesting fewer properties reduce payload.

**Limitations, stated plainly**

- Results can change while paginating.
- The index lags changes, including pages shared after authorization and pages moved to trash.
- Search cannot provide a complete inventory of accessible content.
- Apps that rely on search to surface newly shared pages must offer a refresh.
- To find rows in a data source, query the data source with its ID instead.

**Acceptance checks (proposed tests)**

- [ ] A body-text match does not appear in search results.
- [ ] `filter.value = "page"` returns no data sources and vice versa.
- [ ] A page shared a moment ago may be missing from search, and the client's UI offers refresh.
- [ ] Row-level lookup uses a data source query, not search.

---

## 10. Admin API

**[SV]** Enterprise-only, for managing organization resources.

- Base URL `https://api.notion.com/admin`; HTTPS; JSON; cursor pagination with `next_cursor`/`start_cursor`, some endpoints fixed-size and others documenting `page_size`.
- Authenticated with an **organization bot token** tied to the Notion organization; organization owners create, edit and revoke tokens in the organization console.
- Documented scope areas (from the documentation index): analytics reports (user activity, content pages, AI usage, skills), legal holds (create/retrieve/export/release, list pages/users/workspaces), permission groups (create, rename, delete, manage members and roles), users (list, revoke sessions), agent management (status, ownership, credit limits, sharing permissions, creation policy), credit access policies and assignments, MCP client connections (list, revoke, deny enterprise-managed access), personal access tokens (list, revoke), workspaces (list, enqueue and check exports), SIEM and audit-log event catalogs.

**Acceptance checks (proposed tests)**

- [ ] A non-Enterprise organization's admin token cannot call the Admin API.
- [ ] Organization owners can revoke a token and subsequent calls fail.
- [ ] Group membership changes made through the Admin API are reflected in page access on the next request.
- [ ] A legal hold prevents deletion of held content (behavior to verify against the legal-hold docs before implementing).

---

## 11. MCP

**[SV]** Notion MCP connects AI assistants to a workspace; clients include Claude, ChatGPT and Gemini. It supports searching the workspace, creating and editing pages, managing databases, working with files, comments and suggested edits, calendars, Skills and Custom Agents, and template application (`template_id` on create, `apply_template` on update).

- Authorization for a custom MCP client uses **OAuth 2.0 with PKCE** **[DC: as described in the documentation index]**.
- MCP OAuth and tool responses are **not versioned** with `Notion-Version`, so unknown-field tolerance matters even more there.
- Rate limits for MCP have their own reason codes (`mcp_tool_rate_limit`, usually under 10 seconds).

**Acceptance checks (proposed tests)**

- [ ] An MCP client authorizes via OAuth 2.0 + PKCE and receives only the scopes it requested.
- [ ] MCP responses with unknown fields do not break the client.
- [ ] MCP tool rate limiting is surfaced as a retryable error with the stated wait.

---

## 12. Adjacent platform surfaces (noted, not researched here)

**[SV]** The documentation index also lists: a Notion CLI (`ntn`) for authentication, API requests, data sources and file uploads; Notion Workers with syncs, agent tools, webhooks, OAuth, secrets and an SDK; an Agent Skills API (list/get plugins and skills, upload a skill); and Notion Agent APIs (query agents, sessions, events, cancel a session). These are listed here so the peer knows they exist; none was read for this chunk.

---

## 13. Limits and behaviors summary

| Behavior                   | Value                                           | Source             |
| -------------------------- | ----------------------------------------------- | ------------------ |
| Required header            | `Notion-Version` on every request               | versioning         |
| Per-connection rate        | 600/min (Business, Enterprise), 180/min (other) | request limits     |
| Data source query rate     | ~3/s per connection                             | request limits     |
| Webhook delivery target    | within 5 min, most within 1 min                 | events delivery    |
| Webhook aggregation window | ~1 min per entity                               | events delivery    |
| Webhook retries            | up to 8, final ~24h after trigger               | events delivery    |
| Webhook URL changes        | only before verification                        | webhooks           |
| OAuth installation scope   | immutable after creation                        | authorization      |
| Token refresh              | rotates access and refresh tokens               | authorization      |
| Search scope               | titles only                                     | search limitations |
| Admin API availability     | Enterprise only                                 | admin intro        |
| Max request timeout        | 60s (503 if exceeded)                           | status codes       |

---

## 14. Inferred design ideas (proposal, not Notion behavior)

All **[INF]**.

1. **Separate identity from permission.** A credential identifies a caller; capabilities and grants decide what it can touch. Conflating them produces tokens that silently widen when a page moves.
2. **Version the contract, not the URL.** A required version header plus a strict rule that additive changes ship everywhere keeps one codebase serving many pinned clients, at the cost of demanding tolerant parsers. Adopt it only with unknown-field tolerance enforced by tests.
3. **Treat identifiers as opaque except record IDs.** Cursors, request IDs and human links change; page and block IDs do not. Any code that parses a URL or a cursor will break.
4. **Failures must be classifiable without reading prose.** Stable `code` values, a `request_id`, and `additional_data` for retry guidance make automated handling possible; message text is for humans.
5. **A write that returns 503 may have succeeded.** Any sync engine needs read-back-before-retry, and ideally its own idempotency key. The idempotency key is a proposal; the read-back is documented advice.
6. **Webhooks are hints, not state.** Aggregation and reordering point the same way, and the at-most-once wording is unresolved (do not assume duplicate-free delivery): refetch on receipt, reconcile on a schedule.
7. **Verification handshake before trust.** A one-time token echoed back to the console proves endpoint ownership; without it, anyone can point events at someone else's URL.
8. **Immutable setup choices should be few and loud.** Notion makes installation scope and webhook URL immutable after setup. If a reimplementation needs that, the UI must say so at creation time, not in an error later.
9. **Search is discovery, not inventory.** Title-only matching with index lag cannot back a "show me everything I have access to" screen. Query the data source for rows.
10. **Two API tiers, two audiences.** The workspace API serves apps; the Admin API serves organizations with an org-level token. Keeping them separate keeps org-wide powers out of app tokens.

---

## 15. Unknowns

- **[UNK-36]** Whether access tokens from OAuth expire on a fixed schedule or only rotate on refresh.
- **[UNK-37]** The exact retry/backoff schedule used by webhook delivery (only "up to 8 attempts, final ~24h" is documented).
- **[UNK-38]** Whether webhook events are scoped to the pages a connection can access, and what happens to a subscription when access is revoked.
- **[UNK-39]** Whether `page.transcription_block_transcript_deleted` is the only transcript-related event or one of several.
- **[UNK-40]** Whether Admin API legal holds block user-initiated deletion in the UI as well as API deletion.
- **[UNK-41]** Whether personal access tokens can be scoped to fewer than all of their creator's pages.
- **[UNK-42]** Whether MCP tool responses follow the same capability model as REST connections.
- **[UNK-43]** Whether the CLI and Workers surfaces share the REST rate limits or have their own.

---

## 16. Sources (observed 2026-11-29)

Notion developer docs:

- `https://developers.notion.com/llms.txt` (documentation index)
- `https://developers.notion.com/guides/connections-and-tokens/overview`
- `https://developers.notion.com/guides/authorization/overview`
- `https://developers.notion.com/reference/capabilities`
- `https://developers.notion.com/reference/versioning`
- `https://developers.notion.com/reference/status-codes`
- `https://developers.notion.com/reference/request-limits`
- `https://developers.notion.com/reference/workspace-block-limits`
- `https://developers.notion.com/reference/webhooks`
- `https://developers.notion.com/reference/webhooks-events-delivery`
- `https://developers.notion.com/reference/search-optimizations-and-limitations`
- `https://developers.notion.com/reference/post-search`
- `https://developers.notion.com/reference/admin/intro`
- `https://developers.notion.com/guides/mcp/overview`
- `https://developers.notion.com/reference/intro`

Not read for this chunk (deferred, not blocked, and not cited as evidence above): the OAuth credential-security guide, the individual Admin API endpoint pages, the Workers and CLI guides, the Agent Skills API pages, the Notion Agent API pages, the pagination reference, and the beta `notion-as-code` guide.
