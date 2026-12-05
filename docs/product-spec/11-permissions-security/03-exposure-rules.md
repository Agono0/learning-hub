# 11.3 Row, view and search exposure

**Status:** reachable - `apps/web/app/settings/security/page.tsx` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

These entries decide what a principal can see inside an object it can already open. They build on the grants in `01-roles-sharing-privacy.md` and the share surfaces in `02-share-links-and-invites.md`. Paths checked at branch head `472d86fa`. The repo has no view, filter or row-level rule today: `packages/core/src/boards.ts` holds board logic without a principal parameter.

### PRM-030 A filtered view is not a security boundary

- **Parent / sub-features:** children PRM-030.1 (docs wording), PRM-030.2 (personal views), PRM-030.3 (shared views)
- **What it does:** A filter or a personal view changes what a person sees on screen. It never removes data from what they can fetch, and no screen or document describes a filter as hiding data.
- **Rules and edge cases:**
  - 1. A personal view belongs to one principal and is not listed to others; its filter is a saved query, not a grant.
  - 2. A shared view is visible to everyone who can open the database; its filter never restricts another principal's data.
  - 3. Every place that explains filters uses the words `shows` and `hides from this view`, never `protects` or `secures`.
  - 4. A user who needs row-level restriction is pointed to PRM-031, and the UI links there instead of implying a filter will do it.
  - 5. The API returns the same rows to a direct query as to a view query when the principal's grant allows them.
  - 6. A test asserts that removing a filter from a view request does not change the response for a principal who may read the rows.
- **Data:** `views(id, database_id, principal_id, name, filter_json, is_shared)`; no access semantics on the filter.
- **API and events:** `GET /api/databases/:id/views/:viewId/rows` applies the filter for display only and never trims the principal's grant.
- **UI:** The filter bar carries a one-line note on hover: `This changes the view, not who can see the data`.
- **Repo placement:** core `packages/core/src/permissions/exposure.ts` (new), handler `apps/web/src/server/handlers/databases/views/route.ts` (new), component `apps/web/src/components/FilterBar.tsx` (new).
- **Dependencies:** PRM-003, PRM-031, 03.
- **Acceptance:**
  - [ ] A filter never changes a grant.
  - [ ] Personal views are invisible to other principals.
  - [ ] Wording avoids protection claims.
  - [ ] The direct query and the view query return the same rows for the same grant.
- **Test plan:** unit (view filter does not touch grants), handler (direct versus view query), UI (note text), manual script (two principals, one filtered view).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 4 (`[V]` Coda hidden pages and locking are not security) and section 12 (`[V]` absence of row-level security on the fetched pages).
- **Baseline:** `[ ]` no view table with a principal; `packages/core/src/boards.ts` has no access parameter.
- **Arabic and RTL:** The note is translated and the filter bar mirrors; saved view names may be Arabic and sort by locale collation.

### PRM-031 Row-level rules are evaluated on the server

- **Parent / sub-features:** children PRM-031.1 (rule shape), PRM-031.2 (evaluation point), PRM-031.3 (rule failure state)
- **What it does:** When a database uses row-level rules, the server evaluates them and the client never receives a row the principal may not see, including through search, relations, rollups and export.
- **Rules and edge cases:**
  - 1. A rule is a boolean expression over the row's properties and the principal's attributes (id, role, group ids).
  - 2. Evaluation happens in one function used by every read path; a path that bypasses it fails a unit test that enumerates read paths.
  - 3. A rule that references a missing property evaluates to deny, and the view shows `rule needs attention` to the owner only.
  - 4. A rule that throws is treated as deny, and the error is logged once per request.
  - 5. Rows hidden by a rule are absent from the response body, not blanked, so a client cannot count them.
  - 6. A relation to a hidden row renders as `restricted` for the viewer and keeps the link only for principals who may read the target.
  - 7. Rules are evaluated per request; a cached row set is keyed by principal id and rule version.
- **Data:** `row_rules(id, database_id, expression_json, created_by, version)`, `row_rules` version stored on `databases.rule_version`, migration `055`.
- **API and events:** `PUT /api/databases/:id/rules`, `GET /api/databases/:id/rules/preview?principalId=`. Events `row_rule.changed`, `row_rule.denied_row` sampled.
- **UI:** Rules editor with a preview picker: `Preview as <principal>` shows the rows that principal would receive.
- **Repo placement:** core `packages/core/src/permissions/row-rules.ts` (new), db repo `packages/db/src/repos/row-rules.ts` (new), handler `apps/web/src/server/handlers/databases/rules/route.ts` (new).
- **Dependencies:** PRM-003, PRM-030, PRM-033, PRM-035.
- **Acceptance:**
  - [ ] One evaluation function serves every read path.
  - [ ] Missing property denies.
  - [ ] Throwing rule denies and logs once.
  - [ ] Hidden rows are absent from the body.
  - [ ] Cache is keyed by principal and rule version.
- **Test plan:** unit (expression evaluation, deny cases), handler (search, relation, export paths all filtered), UI (preview), manual script (rule that hides half a table).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 12 (`[V]` row-level security not found on the fetched pages) is why this is written as our own design and not a copied model.
- **Baseline:** `[ ]` no rule table.
- **Arabic and RTL:** Property names inside a rule are LTR keys; the editor shows the Arabic label beside each key so a rule can be built in Arabic.

### PRM-032 Property-level hiding is out of scope for release 1

- **Parent / sub-features:** children PRM-032.1 (no partial rows), PRM-032.2 (request capture), PRM-032.3 (documented limit)
- **What it does:** Release 1 hides whole rows, never single properties inside a row. A request for property-level hiding is recorded and answered with the row-level alternative, so nobody builds a half feature that leaks through rollups.
- **Rules and edge cases:**
  - 1. The rules editor offers no property-level control and says so in one line.
  - 2. The settings feedback path stores the request with the database id and the property name, without the values.
  - 3. Export and rollup code paths carry no property masking logic, so a later feature cannot be assumed by accident.
  - 4. The API schema rejects a rule expression that targets a property for masking with `property_masking_not_supported`.
  - 5. The documentation states the limit beside the row-level rules section.
- **Data:** none; the request goes to the feedback table owned by 15.
- **API and events:** rejection code `property_masking_not_supported` on `PUT /api/databases/:id/rules`.
- **UI:** Rules editor footer line `Hiding single fields is not supported yet. Hide whole rows instead.`
- **Repo placement:** core `packages/core/src/permissions/row-rules.ts`, handler `apps/web/src/server/handlers/databases/rules/route.ts`, docs in `docs/product-spec/03-databases/`.
- **Dependencies:** PRM-031, 03.
- **Acceptance:**
  - [ ] No property-level control exists in the UI.
  - [ ] The API rejects masking expressions with the named code.
  - [ ] The request is recorded without values.
  - [ ] The limit is documented next to row rules.
- **Test plan:** unit (schema rejection), handler (422 code), UI (footer line), manual script (attempt a masking rule through the API).
- **Sources:** our design; the scope call is ours, not a vendor claim.
- **Baseline:** `[ ]` no rules of any kind.
- **Arabic and RTL:** The footer line is translated and the property name it mentions keeps its LTR key inside the Arabic sentence.

### PRM-033 Linked databases show only what the viewer may see

- **Parent / sub-features:** children PRM-033.1 (link resolution), PRM-033.2 (hidden target), PRM-033.3 (counts)
- **What it does:** A relation or a linked database view resolves against the viewer's grants in the source database, so a link never becomes a way to read a row the viewer cannot open.
- **Rules and edge cases:**
  - 1. A relation resolves the target row with the viewer's own grant, not the creator's.
  - 2. A target the viewer may not read renders as `restricted` with no title, no property values and no id.
  - 3. A rollup over a relation counts only rows the viewer may read, and the cell shows `partial` when the total differs from the owner's view.
  - 4. A linked view keeps the source database's rules and grants; it cannot widen them.
  - 5. Deleting a grant on the source takes effect in the linked view on the next request.
  - 6. A relation created by a principal who later loses access keeps working for readers who still have access.
- **Data:** no new table; resolution reads `relations` plus the grants from PRM-004.
- **API and events:** `GET /api/databases/:id/rows?expand=relations` resolves per viewer. Event none per read.
- **UI:** Restricted cells show a lock glyph and the word `restricted`; a tooltip says `You do not have access to this item`.
- **Repo placement:** core `packages/core/src/permissions/exposure.ts`, handler `apps/web/src/server/handlers/databases/rows/route.ts` (new), component `apps/web/src/components/RelationCell.tsx` (new).
- **Dependencies:** PRM-031, PRM-036, PRM-037.
- **Acceptance:**
  - [ ] Relations resolve with the viewer's grant.
  - [ ] Hidden targets leak no title or id.
  - [ ] Rollups mark partial totals.
  - [ ] Linked views cannot widen access.
- **Test plan:** unit (resolution with three grants), handler (relation to a hidden row), UI (restricted cell), manual script (relation across two databases with different grants).
- **Sources:** our design.
- **Baseline:** `[ ]` no relations with grants; `packages/db/src/schema.ts` has no relation table.
- **Arabic and RTL:** `restricted` is translated and the lock glyph sits at the trailing edge in LTR and leading edge in RTL.

### PRM-034 Search respects grants

- **Parent / sub-features:** children PRM-034.1 (scope filter), PRM-034.2 (snippet rule), PRM-034.3 (count rule)
- **What it does:** Search runs over the pages, rows, cards and courses the principal may read, and a result never carries a title, snippet or count from a page the principal cannot open.
- **Rules and edge cases:**
  - 1. The search query is filtered by the same effective-role function as a direct read.
  - 2. A hidden match contributes nothing: no title, no snippet, no result count, no facet bucket.
  - 3. A result count is computed after the filter, so `12 results` never means `12 of which you can open 3`.
  - 4. Search over a shared link is limited to the page the token names (PRM-010).
  - 5. A principal whose access is removed mid-session stops seeing results on the next query, without waiting for the cache window in PRM-102.
  - 6. Search never caches a filtered result set across principals; the cache key includes the principal id and the access revision from PRM-102.
- **Data:** search index rows carry `workspace_id` and `page_id`; no principal column, filtering happens at query time.
- **API and events:** `GET /api/search?q=` returns only permitted results; `GET /api/search/facets` follows the same rule.
- **UI:** Empty state when everything matched is hidden: `No results in the pages you can open`.
- **Repo placement:** core `packages/core/src/permissions/search-scope.ts` (new), handler `apps/web/src/server/handlers/search/route.ts` (new), tests `apps/web/tests/search-access.test.ts` (new).
- **Dependencies:** PRM-005, PRM-031, PRM-102, 04.
- **Acceptance:**
  - [ ] Results are filtered by the effective role.
  - [ ] Counts and facets exclude hidden matches.
  - [ ] Link search stays inside the token's page.
  - [ ] Cache keys include principal and access revision.
- **Test plan:** unit (scope filter), handler (count and facet cases), UI (empty state), manual script (search for a phrase that exists only on a hidden page).
- **Sources:** our design.
- **Baseline:** `[ ]` no search handler with a principal; `packages/core/src/tasks/search.ts` has no access parameter.
- **Arabic and RTL:** Search normalizes Arabic diacritics and alef forms before matching, so a query typed without diacritics still finds a page written with them.

### PRM-035 Export respects grants

- **Parent / sub-features:** children PRM-035.1 (workspace export), PRM-035.2 (single page export), PRM-035.3 (row export)
- **What it does:** An export contains exactly what the exporting principal may read. A viewer who can export gets their own readable set, not the owner's full tree.
- **Rules and edge cases:**
  - 1. Workspace export requires `workspace.export`, which is admin and above.
  - 2. A single page export includes descendants the principal may read and omits the rest, with a line in the archive manifest naming the count omitted.
  - 3. A row export from a database applies row rules and property grants.
  - 4. An export never includes the audit log unless `audit.read` is held and the audit export is requested separately (PRM-041).
  - 5. An export job records the principal id and the scope in the audit log.
  - 6. A guest cannot export a workspace, only the pages shared with them, and the archive names those pages.
- **Data:** no new table; export jobs live in `export_jobs(id, principal_id, scope_json, created_at, completed_at, byte_size)`.
- **API and events:** `POST /api/export` with `{ scope }`, `GET /api/export/:id`. Events `export.started`, `export.completed`, `export.denied`.
- **UI:** Export dialog that states the scope in the audience wording from PRM-020 and lists what is omitted.
- **Repo placement:** core `packages/core/src/permissions/export-scope.ts` (new), handler `apps/web/src/server/handlers/export/route.ts` (extend existing export handler), CLI `apps/cli/src/commands/export.ts` (new).
- **Dependencies:** PRM-003, PRM-031, PRM-040, 15.
- **Acceptance:**
  - [ ] Exports contain only readable content.
  - [ ] Omitted counts appear in the manifest.
  - [ ] Audit log is not bundled by default.
  - [ ] Export jobs are audited with the principal.
- **Test plan:** unit (scope computation), handler (viewer export), UI (dialog copy), manual script (export as viewer, inspect the archive).
- **Sources:** our design.
- **Baseline:** `[ ]` no export handler with a principal; `apps/web/src/server/handlers/export/` exists for content export without access checks.
- **Arabic and RTL:** Exported file names keep Arabic titles, the manifest is UTF-8 with a BOM so spreadsheets open correctly in Arabic locales, and CSV dates follow ISO 8601 to stay unambiguous.

### PRM-036 Rollups and aggregates over hidden rows

- **Parent / sub-features:** children PRM-036.1 (rollup rule), PRM-036.2 (partial marker), PRM-036.3 (formula rule)
- **What it does:** An aggregate is computed from the rows the viewer may read and is marked partial when the owner's number would be larger, so a hidden row cannot be inferred from a total.
- **Rules and edge cases:**
  - 1. Aggregates run server-side over the filtered set.
  - 2. When the filtered set differs from the owner's set, the cell renders `partial` with a tooltip and no exact number.
  - 3. A formula that references a hidden row evaluates to an error state `restricted input`, not to zero.
  - 4. A count rollup never exposes the hidden count, not even as a range.
  - 5. Sorting by a rollup sorts on the viewer's values and marks the column `partial` when any row is partial.
  - 6. Averages use the viewer's row count, not the owner's, so the mean is not a leak channel.
- **Data:** no new table; the aggregate function takes a filtered row list.
- **API and events:** `GET /api/databases/:id/rows` returns `partial: true` per cell when it applies.
- **UI:** Partial cells show the value with a dotted underline and the tooltip `Calculated from rows you can see`.
- **Repo placement:** core `packages/core/src/permissions/aggregates.ts` (new), handler `apps/web/src/server/handlers/databases/rows/route.ts`, component `apps/web/src/components/RollupCell.tsx` (new).
- **Dependencies:** PRM-031, PRM-033, 03.
- **Acceptance:**
  - [ ] Aggregates use the filtered set.
  - [ ] Partial cells hide the exact owner number.
  - [ ] Formula over a hidden row errors, not zeroes.
  - [ ] Sorting marks partial columns.
- **Test plan:** unit (aggregate over filtered rows), handler (partial flag), UI (tooltip), manual script (owner versus viewer totals).
- **Sources:** our design.
- **Baseline:** `[ ]` no rollup implementation with a principal.
- **Arabic and RTL:** `partial` is a translated adjective that agrees with the column noun in Arabic, so the label changes form between columns.

### PRM-037 Backlinks and mentions do not leak titles

- **Parent / sub-features:** children PRM-037.1 (backlink list), PRM-037.2 (mention render), PRM-037.3 (broken mention)
- **What it does:** A backlink panel lists only pages the viewer may read. A mention of a page the viewer cannot open renders as plain text with no title and no link.
- **Rules and edge cases:**
  - 1. The backlink query joins grants before it returns rows.
  - 2. A mention of an unreadable page keeps the author's typed text but drops the link and the page icon.
  - 3. A mention never reveals the page id in the DOM or in the API payload.
  - 4. Moving a page does not re-expose a backlink that was hidden.
  - 5. A backlink count shows only readable pages.
  - 6. A guest sees backlinks only from pages they can read, which may be none, and the empty state says `No backlinks you can see`.
- **Data:** no new table; the query reads `links(from_page_id, to_page_id)` and joins grants.
- **API and events:** `GET /api/pages/:id/backlinks`.
- **UI:** Backlink panel with the empty state above; mention chips render as text when restricted.
- **Repo placement:** core `packages/core/src/permissions/backlinks.ts` (new), handler `apps/web/src/server/handlers/pages/backlinks/route.ts` (new), component `apps/web/src/components/BacklinkPanel.tsx` (new).
- **Dependencies:** PRM-005, PRM-034, 05.
- **Acceptance:**
  - [ ] Backlinks are filtered by grants.
  - [ ] Restricted mentions lose the link and the id.
  - [ ] Counts include readable pages only.
  - [ ] The guest empty state is distinct from a page with no backlinks.
- **Test plan:** unit (filtered backlink query), handler (payload has no id for restricted), UI (chip states), manual script (mention a private page from a shared page).
- **Sources:** our design.
- **Baseline:** `[ ]` no backlink handler with a principal.
- **Arabic and RTL:** `No backlinks you can see` is translated and the mention chip keeps the Arabic text direction of the surrounding sentence.

### PRM-038 Presence and activity visibility

- **Parent / sub-features:** children PRM-038.1 (presence), PRM-038.2 (activity feed), PRM-038.3 (opt out)
- **What it does:** Presence and activity are separate from content access: a principal can read a page without announcing that they are on it, and the workspace never shows a list of who is viewing a private page to someone who cannot open it.
- **Rules and edge cases:**
  - 1. Presence is opt-out per workspace, stored as `share_presence` on the principal, defaulting to on.
  - 2. A page with a single principal's grant shows no presence to anyone else, because nobody else can open it.
  - 3. The activity feed lists edits to pages the viewer may read, with the editor's display name.
  - 4. Turning presence off hides the principal from every presence list without changing edit attribution in history.
  - 5. Anonymous link visitors never appear in presence or activity.
  - 6. Presence expires after 60 seconds without a heartbeat, so a closed tab does not leave a ghost.
- **Data:** `principals.share_presence boolean not null default true` (extends the existing `online_prefs.share_presence` idea into the workspace principal), `presence(principal_id, page_id, last_seen_at)`, migration `056`.
- **API and events:** `POST /api/presence/heartbeat`, `GET /api/pages/:id/presence`. No event per heartbeat.
- **UI:** Avatar stack in the page header with a `Hide me` action in the account menu.
- **Repo placement:** core `packages/core/src/permissions/presence.ts` (new), handler `apps/web/src/server/handlers/presence/route.ts` (new), component `apps/web/src/components/PresenceStack.tsx` (new).
- **Dependencies:** PRM-005, PRM-053, 09.
- **Acceptance:**
  - [ ] Presence is opt-out and defaults on.
  - [ ] Single-grant pages show no presence.
  - [ ] Activity lists readable pages only.
  - [ ] Anonymous visitors never appear.
  - [ ] Presence expires after 60 seconds.
- **Test plan:** unit (visibility rule), handler (heartbeat, expiry), UI (stack and menu), manual script (two tabs, close one, watch the stack).
- **Sources:** our design; `packages/db/src/schema.ts` already has `online_prefs.share_presence`, which is the precedent for an opt-out flag.
- **Baseline:** `[~]` `online_prefs.share_presence` exists in `packages/db/src/schema.ts`; there is no page presence.
- **Arabic and RTL:** Names in the avatar stack are initials, so Arabic initials are taken from the first letter of the first and last name, not from the first two Latin letters.

### PRM-039 Read auditing is opt-in per workspace

- **Parent / sub-features:** children PRM-039.1 (default off), PRM-039.2 (what is recorded), PRM-039.3 (notice)
- **What it does:** A workspace can record page reads for compliance, off by default. When it is on, every member sees a notice in the workspace settings and in the page footer, because a read log changes what people expect.
- **Rules and edge cases:**
  - 1. The setting is `audit.reads`, off by default, changeable by an owner only.
  - 2. When on, a read event stores principal id, page id and timestamp; no scroll position, no duration, no device.
  - 3. Anonymous link reads are never recorded, even when read auditing is on.
  - 4. Turning the setting on shows a workspace-wide notice once; turning it off keeps existing events until retention expires.
  - 5. A member can see their own read events on request, which is the transparency half of the feature.
  - 6. Read events are stored in the same append-only table as other audit events, with a distinct event type.
- **Data:** `audit_events` rows with `type = 'page.read'`, `workspaces.audit_reads boolean not null default false`, migration `057`.
- **API and events:** `PATCH /api/workspace/settings` with `{ auditReads }`, `GET /api/me/reads`. Event `audit.reads_enabled`.
- **UI:** Settings, Security: switch with the notice text, plus `Your reading history` under the account menu.
- **Repo placement:** core `packages/core/src/permissions/read-audit.ts` (new), handler `apps/web/src/server/handlers/workspace/settings/route.ts` (new), page `apps/web/app/settings/security/page.tsx` (new).
- **Dependencies:** PRM-040, PRM-041, PRM-085.
- **Acceptance:**
  - [ ] The setting defaults off and is owner-only.
  - [ ] Only principal, page and timestamp are stored.
  - [ ] Anonymous reads are never recorded.
  - [ ] A member can read their own history.
- **Test plan:** unit (event shape), handler (setting toggle), UI (notice and history), manual script (turn on, read a page, inspect the event).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 2 (`[V]` audit event shape with user and payload) informs the field list, without adopting retention numbers.
- **Baseline:** `[ ]` no audit table.
- **Arabic and RTL:** The notice is translated and states the event fields in a bulleted list, so the Arabic reads as a list rather than a run-on sentence.
