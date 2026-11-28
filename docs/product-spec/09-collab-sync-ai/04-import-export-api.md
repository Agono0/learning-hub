# 09.04 Import, export and the API surface

Baseline checked at commit 37105ab: `apps/web/src/server/handlers/{import,export,share,share-channels}`, `apps/mcp/src/tools`, `apps/cli/src/commands`, `apps/extension`, `docs/api-server.md`. Areas 14 and 15 own the deep forms, automations, plans and export work; this file keeps only the collaboration-facing surface: bringing outside content in, taking a page out with comments intact, and the API that collaborators and automations call.

### COL-050 Import from Notion

- **Parent / sub-features:** parent COL-000, children COL-050.1 to COL-050.5
- **What it does:** Imports a Notion export ZIP: pages with hierarchy, databases from CSV with property type guesses, inline images and files, and internal links rewritten to our refs.
- **Rules and edge cases:**
  1. Notion's 32 character id suffixes are stripped from file names and used to resolve links between pages.
  2. A page whose file is missing from the ZIP is created empty with a warning listing the missing path, not silently skipped.
  3. CSV to database type guessing covers text, number, date, select, multi-select, checkbox and URL, and marks every guess as a guess in the report.
  4. Formulas, rollups, synced blocks and relation properties arrive as text with a note, because they cannot be reconstructed faithfully.
  5. Images and files are copied into the asset store and referenced by hash, with a count in the report.
  6. The import runs in a worker, reports progress per page, and can be cancelled; a cancelled import leaves no partial tree, because writes happen in one transaction at the end.
  7. A fixture export of 300 pages and 5 databases must import with a report of lost features and no crash.
  8. The import never overwrites an existing page; a name collision creates a sibling with a suffix.
- **Data:** uses existing page, block and asset tables; `import_reports(id, source, pages, databases, assets, losses_json, created_at)`, migration 054.
- **API and events:** `POST /api/import/notion` (multipart), events `import.started`, `import.progress`, `import.finished`.
- **UI:** import dialog with progress, cancel, and a loss report.
- **Repo placement:** `packages/core/src/import/notion/` (new), handler under `apps/web/src/server/handlers/import/`, worker job in `apps/worker/src/`.
- **Dependencies:** BLK-009, DBS-007, COL-022 (anchors survive import).
- **Acceptance:**
  - [ ] The 300 page fixture imports with a loss report and no crash.
  - [ ] Internal links resolve through stripped ids.
  - [ ] Cancelling leaves no partial tree.
  - [ ] Name collisions create siblings, never overwrites.
- **Test plan:** fixture test in CI; unit tests for CSV guessing; manual import of a small export.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (importer overview only; the other 14 routes are unreviewed and are not requirements), `../research/appflowy-inventory-10-import-export.md` (Notion import described).
- **Baseline:** [~] An import handler exists for other formats. No Notion ZIP importer, no loss report.
- **Arabic and RTL:** Imported Arabic pages keep their direction per block. File names with Arabic characters are stored with their original encoding.

### COL-051 Export: Markdown, JSON, HTML, PDF

- **Parent / sub-features:** parent COL-000, children COL-051.1 to COL-051.4
- **What it does:** Exports a page or subtree in four formats, with a clear statement of what each format keeps and drops.
- **Rules and edge cases:**
  1. Markdown export writes one file per page plus an assets folder, with relative links, and front matter carrying the page id and title.
  2. JSON export uses the documented block format and re-imports to an identical tree, verified by a round-trip test.
  3. HTML export is sanitized and self-contained, with no scripts and no remote resources except links the user wrote.
  4. PDF export uses a print stylesheet honoring page breaks, embeds fonts, and keeps right-to-left pages correct.
  5. Comments, suggestions and history are excluded by default; each can be included by an explicit toggle and the export states what was included.
  6. Export includes only content the user can read, checked per subtree node.
  7. A page over 5,000 blocks (proposal) exports in a worker with progress, and the UI offers the download when ready.
  8. File names are derived from titles with a fixed sanitizer, and collisions get numeric suffixes.
  9. The export report lists dropped features per format (for example, database formulas in Markdown).
- **Data:** no new tables; the export job writes to a temporary file and a download entry.
- **API and events:** `POST /api/export`, `GET /api/export/:id/download`; events `export.ready`, `export.failed`.
- **UI:** export dialog with format choice and include toggles, progress, download.
- **Repo placement:** `packages/core/src/export/` (new), handlers under `apps/web/src/server/handlers/export/`.
- **Dependencies:** BLK-009, HIS-020, COL-025.
- **Acceptance:**
  - [ ] JSON round trip is identical, checked by a fixture test.
  - [ ] HTML contains no scripts, checked by a sanitizer test.
  - [ ] Arabic PDF pages keep direction and embedded fonts.
  - [ ] Excluding comments is the default and including them is stated in the report.
- **Test plan:** round-trip fixture test; sanitizer unit test; visual check of an Arabic PDF page; large page worker test.
- **Sources:** `../research/remnote-inventory-03-import-export.md` (native export excludes media and settings, so it is not disaster recovery; our backup must include both), `../research/logseq-inventory-06-publishing-export.md` (ideas only).
- **Baseline:** [~] Export handlers exist for some formats. No unified report, no include toggles, no PDF direction test.
- **Arabic and RTL:** PDF export embeds an Arabic-capable font and sets direction per block. Markdown keeps the text unchanged; HTML sets `dir` per block, not per document.

### COL-052 Web clipper

- **Parent / sub-features:** parent COL-000, children COL-052.1 to COL-052.3
- **What it does:** Saves a web page, a selection or a bookmark into the app from the browser extension, with source metadata and an offline queue.
- **Rules and edge cases:**
  1. Extraction happens in the browser, and the result is posted to the local app or queued when the app is not reachable.
  2. Three modes: full article, selection, bookmark. Article mode runs readability extraction and keeps the main image.
  3. Every clip carries the source URL, the capture time, the page title and the site name.
  4. A clip that exceeds the size limit (proposal 2 MB of text) is truncated with an explicit notice in the clip, never silently.
  5. The destination chooser offers an inbox page or a chosen database, and remembers the last choice per site.
  6. The queue is capped at 100 pending clips (proposal) and shows a count in the extension badge.
  7. A clip to a page the user cannot write to is refused before posting, with a stated reason.
  8. Paywalled or login-walled content is clipped as the visible text only, and the clip says it may be partial.
- **Data:** `clips(id, url, title, site, mode, content_html, captured_at, destination_page_id)` staged before conversion; converted clips become blocks with a source block (BLK-083).
- **API and events:** `POST /api/clip` from the extension with an auth token; events `clip.received`, `clip.converted`.
- **UI:** extension popup with mode, destination, tags and note; in-app inbox.
- **Repo placement:** `apps/extension` (extend), handler `apps/web/src/server/handlers/ingest` (existing, extend).
- **Dependencies:** BLK-083, COL-053 (token auth), HIS-034 (offline queue).
- **Acceptance:**
  - [ ] A clip made offline is queued and arrives after reconnect.
  - [ ] Truncation is stated in the clip.
  - [ ] A clip to an unwritable page is refused with a reason.
  - [ ] The destination choice persists per site.
- **Test plan:** extension unit tests with a mocked fetch; manual clip from three sites including one paywalled; queue test.
- **Sources:** `../research/obsidian-inventory-14-web-clipper.md` (clipper described; privacy claims attributed to the vendor).
- **Baseline:** [~] `apps/extension` exists with capture support. No queue cap, no destination memory, no truncation notice.
- **Arabic and RTL:** Clipped Arabic content keeps its direction and inline runs. The extension popup is translated.

### COL-053 Public API and webhooks

- **Parent / sub-features:** parent COL-000, children COL-053.1 to COL-053.5
- **What it does:** A versioned API for pages, blocks, databases and rows, with tokens scoped to a workspace and an access level, plus signed webhooks for page and row events.
- **Rules and edge cases:**
  1. Routes are versioned under `/api/v1`, and a breaking change means a new version with an overlap period, never an in-place break.
  2. Tokens are scoped by workspace and by capability from COL-031, and a read token cannot write, tested at the handler.
  3. A write carries an `If-Match` style precondition (last known version or updated time) and is refused with `412` when the entity changed, so an automation cannot silently overwrite a human edit.
  4. Every list endpoint paginates with a cursor, default 50 and maximum 100 items, and states the cap in the response.
  5. Rate limits are per token and stated in headers, with `429` and `retry-after`; the limit is a proposal number and lives in one constant.
  6. Webhook payloads are signed with HMAC over the raw body and a timestamp, and receivers can reject a stale timestamp (proposal window 5 minutes).
  7. Delivery is at least once and unordered, so receivers refetch the entity by id instead of trusting the payload; the docs say this plainly.
  8. Failed deliveries retry with exponential backoff up to 24 hours (proposal) and then move to a dead letter list the owner can inspect.
  9. The API never exposes comments, history or presence unless a later version adds them explicitly.
  10. MCP tools and the CLI call the same core checks, so the three surfaces cannot diverge in permissions.
- **Data:** `api_tokens(id, workspace_id, token_hash, capabilities_json, created_at, revoked_at)`, `webhook_endpoints(id, workspace_id, url, secret_hash, events_json, created_at)`, `webhook_deliveries(id, endpoint_id, event, status, attempts, last_error, created_at)`, migration 054.
- **API and events:** the routes above; events `page.created`, `page.updated`, `page.deleted`, `row.created`, `row.updated`, `row.deleted`.
- **UI:** token management page with capability checkboxes and last-used time; webhook list with delivery log.
- **Repo placement:** `apps/server/src/routes/` (extend), core checks in `packages/core/src/members/roles.ts`, handlers under `apps/web/src/server/handlers/api/`.
- **Dependencies:** COL-031, PGS-021, HIS-010.
- **Acceptance:**
  - [ ] A read token cannot write, checked by a handler test.
  - [ ] A stale precondition returns `412` and does not write.
  - [ ] Webhook signatures verify against the raw body and a stale timestamp is rejected.
  - [ ] Retries stop at 24 hours and appear in the dead letter list.
  - [ ] MCP and CLI paths call the same capability check.
- **Test plan:** handler tests per capability; signature test with a known vector; retry test with a fake clock; MCP and CLI parity tests.
- **Sources:** `../research/notion-inventory-05-api.md` (API, rate limits and webhooks described; the at-most-once wording is unresolved, so we assume duplicates and reorderings).
- **Baseline:** [~] HTTP handlers, an MCP server and a CLI exist. No public tokens, no preconditions, no webhooks.
- **Arabic and RTL:** API text fields are UTF-8 with no direction assumption. Error messages are English only, as API messages are for machines first.

### COL-070 Token lifecycle and audit

- **Parent / sub-features:** parent COL-053, children COL-070.1
- **What it does:** Creates, rotates, revokes and audits API tokens so a leaked token has a short, visible life.
- **Rules and edge cases:**
  1. A token is shown once at creation and stored only as a hash, with the same constant-time comparison as invites (COL-034).
  2. Tokens carry a label, an optional expiry (default 90 days, proposal), and a capability set.
  3. Last-used time and last-used IP are recorded per token and shown in the list.
  4. Revocation takes effect on the next request, with no cache window longer than 60 s.
  5. Rotating creates a new token and keeps the old one valid for a stated overlap (proposal 24 hours), then expires it automatically.
  6. Every token creation, rotation and revocation is written to the activity log with actor and label.
  7. A token cannot grant more capabilities than its creator currently holds, checked at creation and at each request.
  8. A workspace owner can list all tokens and revoke any, and a member can manage only their own.
- **Data:** `api_tokens` from COL-053 with `label`, `expires_at`, `last_used_at`, `last_used_ip`.
- **API and events:** `POST /api/v1/tokens`, `POST /api/v1/tokens/:id/rotate`, `DELETE /api/v1/tokens/:id`.
- **UI:** token table with label, expiry, last used, revoke and rotate.
- **Dependencies:** COL-053, COL-031, COL-034.
- **Acceptance:**
  - [ ] Revocation applies within 60 s.
  - [ ] Rotation keeps the old token for the overlap then expires it.
  - [ ] A token cannot exceed its creator's capabilities.
  - [ ] All lifecycle actions appear in the activity log.
- **Test plan:** handler tests for each action; fake-clock expiry test; audit log assertion.
- **Sources:** none external.
- **Baseline:** [ ] No token system.
- **Arabic and RTL:** Labels use `dir="auto"`. Times use the user's time zone.

### COL-071 Import error reporting

- **Parent / sub-features:** parent COL-050, children COL-071.1
- **What it does:** Gives every import a report a person can act on: what failed, why, and what to do next, instead of one "import failed" toast.
- **Rules and edge cases:**
  1. Errors are grouped by cause with counts: unreadable file, unsupported block, missing asset, duplicate id, oversized file, invalid encoding.
  2. Each group names up to 10 example paths and offers a download of the full list as CSV.
  3. The report is stored with the import and reopenable from the import history.
  4. A partially successful import states the counts imported and the counts skipped, and never says "done" when anything was skipped.
  5. Encoding errors name the detected encoding and the file, and the import continues with replacement characters marked in the text.
  6. The report never contains file contents, only paths and error codes.
  7. Import history keeps the last 20 reports (proposal) and can be cleared.
- **Data:** `import_reports` from COL-050 with `errors_json` and `error_groups_json`.
- **API and events:** `GET /api/import/reports`, `GET /api/import/reports/:id/errors.csv`.
- **UI:** report page with groups, examples and CSV download.
- **Dependencies:** COL-050.
- **Acceptance:**
  - [ ] Each error group shows a count and up to 10 examples.
  - [ ] A partial import never reports plain success.
  - [ ] The CSV download contains paths and codes only.
- **Test plan:** fixture import with seeded errors; handler tests; CSV content test.
- **Sources:** none external.
- **Baseline:** [ ] No import report model.
- **Arabic and RTL:** Paths with Arabic names render with `dir="auto"` in the report and stay intact in the CSV.

### COL-072 Scheduled exports

- **Parent / sub-features:** parent COL-051, children COL-072.1
- **What it does:** Runs an export on a schedule to a local folder or a user-chosen destination, so a copy exists without remembering to make one.
- **Rules and edge cases:**
  1. A schedule names scope, format, frequency (daily or weekly) and destination (local folder, or a provider the user already configured for sync).
  2. The job runs only when the app or the desktop build is running; a missed run is recorded as missed, never silently caught up in a burst.
  3. Each run writes a new file with a timestamped name, and rotation keeps the last 7 (proposal).
  4. A failed run notifies once per failure after 3 consecutive failures (proposal), not on the first transient error.
  5. The export is encrypted when the destination is a cloud provider and the user has sync encryption on.
  6. The schedule states plainly that it is not a backup of settings, keys or device-local data, and points to HIS-050 for that.
  7. A scheduled export never includes comments or history unless the schedule says so.
- **Data:** `export_schedules(id, scope_json, format, frequency, destination_json, last_run_at, last_status, created_at)`, migration 055.
- **API and events:** `POST /api/export/schedules`, job in `apps/worker` or the desktop scheduler; events `export.run.succeeded`, `export.run.failed`.
- **UI:** schedule list with last status and a run now action.
- **Dependencies:** COL-051, HIS-050, area 15 backup rules.
- **Acceptance:**
  - [ ] A missed run is recorded as missed.
  - [ ] Rotation keeps 7 files.
  - [ ] Notification fires after 3 consecutive failures only.
  - [ ] The schedule states what it does not back up.
- **Test plan:** fake-clock scheduler test; rotation test; notification threshold test.
- **Sources:** none external.
- **Baseline:** [ ] No scheduled export.
- **Arabic and RTL:** File names use Latin timestamps. Content direction follows the exported content.

### COL-073 Shared material update notifications

- **Parent / sub-features:** parent COL-053, children COL-073.1
- **What it does:** Tells people who downloaded shared study material when the creator publishes a new version, with what changed and a one-step update.
- **Rules and edge cases:**
  1. A channel item carries a version number and a manifest hash; a new publish increments the version and changes the hash.
  2. Subscribers get one in-app notice per version, not per changed card, with the count of added, changed and removed items.
  3. Learner state on downloaded items is never overwritten by an update; the update merges content only (existing `share_channel_items.learner_state` rule).
  4. An item removed upstream is marked "removed upstream" and kept until the learner deletes it.
  5. Notifications respect the subscriber's channel settings and are batched per hour when several channels update.
  6. An update that requires a schema change (new field type) is refused with a stated reason instead of partially applying.
  7. Unsubscribing stops future notices and keeps downloaded content.
- **Data:** existing `share_channel_manifests`, `share_channel_subscriptions`, `share_channel_items`, `share_channel_sync_records`; add `update_notice_state(subscription_id, version, notified_at)`, migration 055.
- **API and events:** `GET /api/share-channels/:id/updates`, `POST /api/share-channels/:id/apply`; events `channel.published`, `channel.update.notified`.
- **UI:** update notice in the channel page, diff summary, update button.
- **Dependencies:** COL-021, share channel rules in area 15.
- **Acceptance:**
  - [ ] One notice per version with correct counts.
  - [ ] Learner state survives an update, checked by a fixture.
  - [ ] Upstream removal is marked and kept.
  - [ ] A schema-incompatible update is refused with a reason.
- **Test plan:** unit tests for counting and merge; integration test with two accounts; notification batching test.
- **Sources:** repo `packages/core/src/share-channels/` and `packages/db/src/share-channel-sync.ts` for the existing model.
- **Baseline:** [~] Share channels, manifests and subscriptions exist. No update notice with counts, no removal marker.
- **Arabic and RTL:** Channel titles use `dir="auto"`. Counts use locale numerals.
