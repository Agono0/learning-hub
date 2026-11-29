# 17.67 Quick capture inbox baseline

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record the quick capture table, route, merge behavior and lifecycle that already exist, grounded in `packages/db/src/repos/power-tools.ts`, `apps/web/src/server/handlers/hud/capture/route.ts` and `packages/db/src/sync.ts` (read). Core capture is 17.1 to 17.16.

### QIB-001 Quick capture table and repo functions
- **Parent / sub-features:** QIB-000 quick capture inbox. Children QIB-002 to QIB-004.
- **What it does:** The quick capture inbox already has a table and five repo functions; this entry records exactly what they do so new capture work builds on them and does not duplicate them.
- **Rules and edge cases:**
  1. Verified table `quick_captures` (`packages/db/src/schema.ts`, migration 013): `id` integer primary key autoincrement, `text` not null, `source_url`, `source_title`, `tags` JSON array of strings, `processed` boolean default false, `created_at` ISO text set by default function; index on `processed`.
  2. Verified `createQuickCapture({text, sourceUrl?, sourceTitle?, tags?})`: nulls for missing url and title, `[]` for missing tags, `processed` false, returns the created row.
  3. Verified `listQuickCaptures(limit = 50, includeProcessed = false)`: newest first by `created_at`; by default only unprocessed rows; the limit goes through `rowLimit`, which turns a negative or non number into the fallback 50 and caps at the global maximum.
  4. Verified `markQuickCaptureProcessed(id, processed = true)`: returns true when a row changed, false for an unknown id (tested with id 99999).
  5. Verified `deleteQuickCapture(id)`: records a sync tombstone through `pendingTombstone('quick_captures', id)` and commits it only if a row was deleted; a second delete of the same id returns false.
  6. Gap: `text` has no length limit in the table or schema; the web route only requires at least 1 character (see QIB-002). Proposal: cap at 20000 characters.
  7. Gap: `created_at` has millisecond precision from `toISOString()`, which matters for sync keys (QIB-003).
- **Data:** Table above (verified). No new columns are proposed in this entry.
- **API and events:** Repo functions above (verified); no new events.
- **UI:** Not a screen. The repo is the base for the HUD, extension and inbox views.
- **Repo placement:** `packages/core/src/packages/db/src/repos/power-tools.ts (exists).ts` (new), tests `packages/core/tests/power-tools.ts (exists).test.ts` (new)
- **Dependencies:** QIB-002
- **Acceptance:**
  - [ ] Create with only text stores null url and title and an empty tags array.
  - [ ] The default list hides processed rows and shows them with `includeProcessed` true.
  - [ ] A negative limit falls back to 50.
  - [ ] Mark with an unknown id returns false.
  - [ ] Delete twice returns true then false and leaves one tombstone.
- **Test plan:** Existing test 'quick captures' in `packages/db/tests/power-tools-repo.test.ts` (read) covers create, list, mark, unknown id and double delete. New: `create_defaults_null_url_empty_tags`, `negative_limit_falls_back_50`, `newest_first_order`, `delete_records_one_tombstone`, `text_over_20000_rejected` (after the cap is added).
- **Sources:** `packages/db/src/repos/power-tools.ts`, `packages/db/src/schema.ts` lines 1630 to 1644, `packages/db/src/migrations/013-power-tools.ts`, `packages/db/src/limits.ts` (read).
- **Baseline:** `[x]` table and repo functions exist with a test (`packages/db/src/repos/power-tools.ts`, verified). The text cap is `[ ]`.
- **Arabic and RTL:** Text is stored as given; direction is decided when shown, not stored.

### QIB-002 The HUD capture route contract
- **Parent / sub-features:** QIB-001.
- **What it does:** The existing web route for quick captures has a precise contract that the extension, native app and web inbox must all share.
- **Rules and edge cases:**
  1. Verified route `/api/hud/capture` (`apps/web/src/server/handlers/hud/capture/route.ts`), wrapped by `withRoute`.
  2. Verified POST body: `text` string of at least 1 character; `sourceUrl` a valid URL or the empty string; `sourceTitle` optional string; `tags` optional string array. Response `{ok:true, capture}`; an invalid body is rejected by `readJson` validation.
  3. Gap: `text` of 1 or more spaces passes validation. Proposal: trim and reject empty after trim with the same message the composer uses (CMP-001).
  4. Verified GET: `limit` default 50, max 100 through `queryLimit`; `includeProcessed=true` includes processed rows; response `{ok:true, captures}`.
  5. Verified PATCH: body `{id: positive integer, processed: boolean}`; response `{ok: success}` where success is false for an unknown id.
  6. Verified DELETE: query `id` must be a valid positive id else status 400 with `{ok:false, error:'Valid id required'}`; otherwise `{ok: deleted}`.
  7. Rule: clients treat `{ok:false}` from PATCH or DELETE as 'item no longer exists' and refresh the list, not as a crash.
- **Data:** Request and response shapes above (verified).
- **API and events:** `GET`, `POST`, `PATCH`, `DELETE` on `/api/hud/capture`.
- **UI:** Clients show: list, empty state 'Inbox is empty', error state with retry.
- **Repo placement:** `packages/core/src/apps/web/src/server/handlers/hud/capture/route.ts (exists).ts` (new), tests `packages/core/tests/route.ts (exists).test.ts` (new)
- **Dependencies:** QIB-001
- **Acceptance:**
  - [ ] POST with text 'x' returns ok true and the stored row.
  - [ ] POST with sourceUrl 'not a url' is rejected.
  - [ ] GET limit=500 is clamped to 100.
  - [ ] DELETE without id returns 400 with the stated error text.
  - [ ] PATCH with an unknown id returns `{ok:false}`.
- **Test plan:** Route tests (new, none found for this route): `post_minimal_body_ok`, `post_bad_url_rejected`, `post_empty_text_rejected`, `post_spaces_only_rejected_after_trim_fix`, `get_limit_500_clamped_100`, `get_hides_processed_by_default`, `patch_unknown_id_ok_false`, `delete_missing_id_400`.
- **Sources:** `apps/web/src/server/handlers/hud/capture/route.ts` and `apps/web/src/lib/query-params.ts` (read).
- **Baseline:** `[x]` the route exists (`apps/web/src/server/handlers/hud/capture/route.ts`, verified); no route test was found. Trim on spaces and tests are `[ ]`.
- **Arabic and RTL:** No direction handling; clients set `dir` from the text.

### QIB-003 Merge keys and duplicate risk for quick captures
- **Parent / sub-features:** QIB-001.
- **What it does:** How quick captures behave when two devices merge, including a real risk in the merge key.
- **Rules and edge cases:**
  1. Verified in `packages/db/src/sync.ts`: the natural key of a `quick_captures` row is `created:<created_at>` and the table is in `EXACT_DEDUPE_TABLES`, so rows identical in every non id column are collapsed.
  2. Consequence 1: two different captures on two devices with the same millisecond `created_at` get the same natural key and are treated as one row; the later `updated_at` rule does not apply because the table has no `updated_at`.
  3. Consequence 2: two captures with the same text, url, title, tags and processed flag made at different times are not collapsed by the key, but exact dedupe collapses rows that are identical in all non id columns including `created_at`, so identical timestamps and content are one capture.
  4. Consequence 3: marking processed changes a row, so a device that processed an item and a device that did not merge by key; which `processed` value wins is not defined by `updated_at` (no such column). Proposal: processed wins (true over false) because un processing is rare.
  5. Consequence 4: delete uses a tombstone with the record key, so a delete on one device removes the capture on the other at the next merge.
  6. Rule: a risk of a lost capture must not be accepted silently; proposal: add a random `client_id` to the key (migration `086` placeholder) so two captures never collide.
  7. Rule: the import preview (IMQ-002) shows a quick capture count so the user sees the number merged.
- **Data:** Key `created:<ISO ms>` (verified); proposal column `client_id` TEXT.
- **API and events:** No new API; merge via `mergeBackup` and the sync path.
- **UI:** No UI change except the count in the import result.
- **Repo placement:** `packages/core/src/packages/db/src/sync.ts (exists).ts` (new), tests `packages/core/tests/sync.ts (exists).test.ts` (new)
- **Dependencies:** QIB-001, IMQ-001
- **Acceptance:**
  - [ ] Two captures at the same millisecond from two devices both survive after the change.
  - [ ] A deletion on one device removes the item on the other after merge.
  - [ ] Processed true wins over false in a merge.
  - [ ] Identical rows including created_at collapse to one.
- **Test plan:** Existing coverage: `packages/db/tests/sync-no-natural-key-tables.test.ts`, `packages/db/tests/sync-rename-stability.test.ts` mention the table (names read by grep). New: `same_ms_two_devices_collision_documented` (expected failure now), `same_ms_survive_with_client_id`, `delete_propagates_via_tombstone`, `processed_true_wins`, `exact_duplicate_collapses`.
- **Sources:** `packages/db/src/sync.ts` lines 92 to 100 and 285 to 292 (read).
- **Baseline:** `[~]` key and exact dedupe exist (`packages/db/src/sync.ts`, verified). The collision fix and processed rule are `[ ]`.
- **Arabic and RTL:** No direction handling.

### QIB-004 Inbox lifecycle: new, processed, deleted
- **Parent / sub-features:** QIB-001, QIB-002.
- **What it does:** One lifecycle with three states ties the existing fields to what the user sees, so triage (TGS) and the inbox list agree.
- **Rules and edge cases:**
  1. States: new (`processed` false), processed (`processed` true), deleted (row gone plus tombstone); no fourth state is added.
  2. Rule: filing a capture into a course, tag or task (TGS-001) marks it processed in the same call that creates the destination item; if the destination write fails the capture stays new.
  3. Rule: the inbox list shows new items only by default, newest first, 50 at a time (`listQuickCaptures` default) with a 'Show processed' toggle that uses `includeProcessed`.
  4. Rule: marking an item processed offers Undo for 10 seconds (proposal) by PATCH `processed:false`; undo restores the exact earlier list position by `created_at` sort.
  5. Rule: the count of new items is shown in text on the inbox entry point ('12 to sort') and capped at '99+'.
  6. Rule: delete is permanent apart from the tombstone, so it asks the permanent class pattern (CNF-001) unless done from the processed list where it is recoverable by re adding is not possible; therefore delete always confirms.
  7. Rule: the empty inbox shows 'Inbox is empty' and a link to the composer.
- **Data:** Fields `processed`, `created_at` (verified).
- **API and events:** `PATCH /api/hud/capture`, `DELETE /api/hud/capture`; events `inbox.processed`, `inbox.deleted`.
- **UI:** Inbox list, Show processed toggle, count text, Undo toast, delete confirm dialog.
- **Repo placement:** `packages/core/src/packages/db/src/repos/power-tools.ts, apps/web inbox view (new).ts` (new), tests `packages/core/tests/web inbox view (new).test.ts` (new)
- **Dependencies:** QIB-002, TGS-001, CNF-001
- **Acceptance:**
  - [ ] Filing an item marks it processed and creates the destination in one step; a failed destination write leaves it new.
  - [ ] The default list has only new items.
  - [ ] Undo within 10 seconds restores the item to the same position.
  - [ ] 101 new items show '99+'.
  - [ ] Delete always asks for confirmation.
- **Test plan:** Tests: `file_marks_processed_with_destination`, `failed_destination_keeps_new`, `default_list_new_only`, `undo_restores_position`, `count_caps_99_plus`, `delete_confirms`. Repo level cases reuse the existing 'quick captures' test.
- **Sources:** `packages/db/src/repos/power-tools.ts` and `apps/web/src/server/handlers/hud/capture/route.ts` (read).
- **Baseline:** `[~]` states, list and PATCH exist (`packages/db/src/repos/power-tools.ts`, verified). Atomic filing, undo, count and confirm are `[ ]`.
- **Arabic and RTL:** Count text and toggle exist in both languages.
