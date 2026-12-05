# 17.8 Capture reliability and conflict handling

**Status:** reachable - `apps/web/src/server/handlers/capture/queue/retry/route.ts` exists and the import graph reaches it; `packages/core/tests/capture-merge.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what happens when two surfaces, two devices or two versions of the extension touch the same item, and how a partial write is avoided. Research: none specific; the mechanics follow the existing sync and merge model in `packages/db/src/sync.ts` and `packages/db/src/backup.ts`.

### CRL-001 Idempotency of every capture request

- **Parent / sub-features:** CRL-000 reliability. Children CRL-002 partial writes, CRL-003 version skew.
- **What it does:** Every capture request carries a client generated input id, and repeating the request returns the same item instead of creating a second one.
- **Rules and edge cases:**
  1. The input id is a ULID generated at capture time and stored with the request.
  2. The server stores the id with the item and returns the existing item on a repeat.
  3. A repeat with different content under the same id is refused with 409 and the client generates a new id.
  4. Idempotency records expire after 30 days.
  5. A retry after a timeout reuses the id, never a fresh one.
- **Data:** `capture_inputs.id` unique index and an expiry column in migration `040` (placeholder).
- **API and events:** all capture routes accept `inputId`; event `capture.repeated` for diagnostics.
- **UI:** none; the retry action in the queue reuses the id silently.
- **Repo placement:** `packages/core/src/capture/idempotency.ts` (new), tests `packages/core/tests/capture-idempotency.test.ts` (new).
- **Dependencies:** CAP-001, CAP-004.
- **Acceptance:**
  - [ ] A repeated request returns the same item.
  - [ ] A different payload under the same id is refused with 409.
  - [ ] Records expire at 30 days.
  - [ ] A retry after a timeout reuses the id.
- **Test plan:** handler test with a duplicated request, unit on expiry, manual retry.
- **Sources:** our design; the existing sync model uses natural keys, which this entry follows.
- **Baseline:** `[x]` the record lives in `capture_inputs` (migration 614, `packages/db/src/repos/capture-intake.ts`), `POST /api/hud/capture` accepts `inputId` and reads an older client's `clientId` as the same key, a repeat returns the stored item with 200, different content under that id is 409, and a record expires at 30 days and is pruned on the next write. Tests: `apps/web/tests/capture-reliability-api.test.ts`, `packages/db/tests/capture-intake.test.ts`. Still `[ ]`: the `capture.repeated` diagnostics event, and a client that generates the 26 character id itself (the extension and the outbox still send `clientId`).
- **Arabic and RTL:** no direction-specific behavior.

### CRL-002 No partial writes when a stage fails

- **Parent / sub-features:** CRL-001, CAP-001.
- **What it does:** A capture either produces a complete item or nothing. A failure in sanitization, storage or enrichment leaves no half item in the inbox.
- **Rules and edge cases:**
  1. Item creation and its first body write happen in one transaction.
  2. An enrichment failure marks the item pending and never creates a second item.
  3. An attachment that fails to store removes its item in the same transaction.
  4. A crash between the transaction and the response is handled by the idempotency record.
  5. A test injects a failure at each stage and asserts the item count.
- **Data:** none beyond the transaction.
- **API and events:** 500 with a stage code; event `capture.failed`.
- **UI:** a failure message with the stage in plain words.
- **Repo placement:** `packages/core/src/capture/transaction.ts` (the stage boundary and its stage-to-code mapping), `packages/db/src/repos/capture-intake.ts` and `power-tools.ts` (the transactions), tests `packages/core/tests/capture-reliability.test.ts` and `apps/web/tests/capture-reliability-api.test.ts`.
- **Dependencies:** CRL-001.
- **Acceptance:**
  - [ ] A failure at any stage leaves zero items.
  - [ ] Attachment failure removes the item.
  - [ ] Enrichment failure keeps one item.
  - [ ] The failure message names the stage.
- **Test plan:** fault injection per stage, item count assertions, manual.
- **Sources:** our design.
- **Baseline:** `[x]` the write path is transactional: `createCaptureWithRecord` and `mergeCaptureWithRecord` in `packages/db/src/repos/capture-intake.ts` run inside `withTransaction`, `createQuickCaptureOnce` accepts a db handle so the mail release path joins the same transaction, the three write sites in `handlers/hud/capture/route.ts` answer 500 with the CRL-006 storage code and stage `store`, and `apps/web/tests/capture-reliability-api.test.ts` injects a SQLite trigger failure to assert zero new items and zero input records, then a retry that makes exactly one. `transaction.ts` stays as the stage-to-code mapping (`failureForStage`). Enrichment-stage injection is `[ ]`.
- **Arabic and RTL:** stage names are translated in the message.

### CRL-003 Extension and server version skew

- **Parent / sub-features:** CRL-001.
- **What it does:** An older extension talking to a newer server, or the reverse, degrades predictably: the capture either works with fewer fields or is refused with an update prompt, never silently loses data.
- **Rules and edge cases:**
  1. The extension sends its version with each request.
  2. The server accepts the previous two extension minor versions.
  3. An older extension that omits a new field gets the field default, and the item records that a default was used.
  4. An extension older than the supported window receives 426 with a minimum version and shows an update message.
  5. A queued item from an unsupported version stays queued until the extension updates.
- **Data:** `capture_inputs.client_version`.
- **API and events:** 426 response with the minimum version.
- **UI:** update banner in the popup and a queue line explaining the hold.
- **Repo placement:** `apps/extension/src/capture.ts` (existing), `packages/core/src/capture/version.ts` (new), tests `packages/core/tests/capture-version.test.ts` (new).
- **Dependencies:** CRL-001, UPD-004.
- **Acceptance:**
  - [ ] The previous two minor versions are accepted.
  - [ ] A defaulted field is recorded on the item.
  - [ ] An unsupported version gets 426 with a minimum.
  - [ ] A held item stays queued until update.
- **Test plan:** handler tests with three version headers, manual with an old build.
- **Sources:** our design.
- **Baseline:** `[~]` the server gate is live: `POST /api/hud/capture` reads `x-extension-version` (or a body `clientVersion`), accepts the previous two minor versions and answers 426 with the minimum, and every extension request now carries that header (`versionHeaders` in `apps/extension/src/capture.ts`). The rules stay in `packages/core/src/capture/version.ts`; tests in `apps/web/tests/capture-reliability-api.test.ts` and `packages/core/tests/capture-reliability.test.ts`. Still `[ ]`: the popup's update banner, the defaulted-field record on the item, and the held queue line in the UI.
- **Arabic and RTL:** the update message is translated.

### CRL-004 Conflict between two devices capturing the same page

- **Parent / sub-features:** CRL-001, CLP-007.
- **What it does:** Two devices clipping the same URL within a short window create one item, and the second device's tags and note are merged with a record of both sources.
- **Rules and edge cases:**
  1. The window is 10 minutes and uses the server clock.
  2. Merging adds tags, keeps the first body and appends the second body as a quoted block when they differ.
  3. A note from the second device becomes a comment on the item, not a replacement.
  4. Both devices see the merged item after their next sync.
  5. A merge is reversible for 24 hours from the item menu (proposal).
- **Data:** `inbox_items.sources` and `merge_log` entry.
- **API and events:** event `capture.merged`.
- **UI:** a quiet line "merged with a clip from another device" and a merge undo.
- **Repo placement:** `packages/core/src/capture/merge.ts` (new), tests `packages/core/tests/capture-merge.test.ts` (new).
- **Dependencies:** CAP-003, area 12.
- **Acceptance:**
  - [ ] Two devices within 10 minutes create one item.
  - [ ] Differing bodies are both kept.
  - [ ] The second note becomes a comment.
  - [ ] Merge is reversible for 24 hours.
- **Test plan:** two device simulation, unit on the merge rule, manual.
- **Sources:** our design.
- **Baseline:** `[x]` the write path merges: `POST /api/hud/capture` normalizes the URL, asks `dedupe` (CAP-003) whether it is new, a merge or a question, confirms the ten minute window against the server clock with `canMerge`, and merges with `mergeCaptures` - the kept first body with the second appended as a quoted block, the tag union, and the quiet `capture.reliability.mergedFromOtherDevice` notice instead of a second row. The merge is logged in `capture_merge_log` (migration 614) and undone for 24 hours through `POST /api/capture/merge-log/undo`. Tests: `apps/web/tests/capture-reliability-api.test.ts`, `packages/db/tests/capture-intake.test.ts`. Still `[ ]`: the second device's note as a comment (captures have no comment store yet) and the item-menu entry that calls the undo route.
- **Arabic and RTL:** both bodies keep their own direction when appended.

### CRL-005 Storage full during a capture

- **Parent / sub-features:** CRL-002.
- **What it does:** When local storage is full mid capture, the item is not half written: the capture either completes after freeing cache or is refused with the numbers.
- **Rules and edge cases:**
  1. The app tries to free cache before refusing, and reports how much it freed.
  2. A refusal states needed and available bytes.
  3. The capture text stays in the box or the queue with state `blocked_storage`.
  4. A blocked item retries automatically when free space rises above the floor.
  5. The storage floor is 200 MB, matching QCP-010.
- **Data:** queue state enum includes `blocked_storage`.
- **API and events:** none.
- **UI:** message with the two numbers and a "free space" action.
- **Repo placement:** `packages/core/src/capture/storage-guard.ts` (new), tests `packages/core/tests/capture-storage.test.ts` (new).
- **Dependencies:** CRL-002, UPD-003.
- **Acceptance:**
  - [ ] Cache is freed before a refusal.
  - [ ] The refusal states both numbers.
  - [ ] The text is kept.
  - [ ] A blocked item retries when space returns.
- **Test plan:** unit with a mocked storage, manual on a full device profile.
- **Sources:** our design.
- **Baseline:** `[~]` no storage guard; the free-cache-first order, the refusal with both numbers, the blocked storage state and the retry above the 200 MB floor are in `packages/core/src/capture/storage-guard.ts` with tests in `packages/core/tests/capture-reliability.test.ts`; the real storage probe and the free space action are `[ ]`.
- **Arabic and RTL:** sizes use locale units and the message mirrors.

### CRL-006 Capture error taxonomy in plain words

- **Parent / sub-features:** CRL-002.
- **What it does:** Every capture failure maps to one of nine codes, and each code has one plain sentence the user sees and one action they can take.
- **Rules and edge cases:**
  1. Codes: network, auth, size, type, permission, storage, parse, rate limit, server.
  2. Each code has a retryable flag and a suggested action.
  3. The code is logged; the sentence is shown.
  4. A code without a sentence fails a test, so a new code cannot ship silently.
  5. Two codes never share a sentence.
- **Data:** a typed table in code.
- **API and events:** responses carry the code.
- **UI:** message with the sentence and the action.
- **Repo placement:** `packages/core/src/capture/errors.ts` (new), tests `packages/core/tests/capture-errors.test.ts` (new).
- **Dependencies:** CRL-002.
- **Acceptance:**
  - [ ] Nine codes exist with sentences and actions.
  - [ ] Each code has a retryable flag.
  - [ ] A missing sentence fails a test.
  - [ ] No two codes share a sentence.
- **Test plan:** unit over the table, manual per code with injected failures.
- **Sources:** our design.
- **Baseline:** `[~]` the capture write path answers in the taxonomy: `POST /api/hud/capture` returns `code`, `sentence`, `action` and `retryable` for a size (413), type (415), version (426), parse/conflict (400/409) and server (500) refusal, built from `packages/core/src/capture/failure-taxonomy.ts`, with tests in `apps/web/tests/capture-reliability-api.test.ts`. Still `[ ]`: the other capture routes (organize, sources, usage) still answer in their own shapes, and nothing maps an `AppErrorCode` onto these nine automatically.
- **Arabic and RTL:** sentences are translated with correct Arabic plural forms.

### CRL-007 Queue ordering under retry and priority

- **Parent / sub-features:** CRL-001, CAP-004.
- **What it does:** A retried item does not jump the queue, a user initiated retry moves to the front, and an item that has failed repeatedly is parked.
- **Rules and edge cases:**
  1. Automatic retry keeps the original position.
  2. A manual retry moves the item to the front with a note.
  3. Five failures park the item with the last error code.
  4. Parked items are skipped by the worker until the user acts.
  5. The queue drains at most 20 items per minute to protect the server.
- **Data:** `capture_jobs.position`, `attempts`, `parked_reason`.
- **API and events:** `POST /api/capture/queue/:id/retry`.
- **UI:** queue console showing the order and the parked group.
- **Repo placement:** `packages/core/src/capture/queue-order.ts` (new), tests `packages/core/tests/capture-queue-order.test.ts` (new).
- **Dependencies:** CAP-004, CST-007.
- **Acceptance:**
  - [ ] Automatic retry keeps position.
  - [ ] Manual retry moves to the front.
  - [ ] Five failures park the item.
  - [ ] The drain rate is capped.
- **Test plan:** unit on ordering, manual retry, rate test.
- **Sources:** our design.
- **Baseline:** `[x]` the queue table and the retry route exist: `capture_queue` (migration 629) with `packages/db/src/repos/capture-queue.ts`, `POST /api/capture/queue/retry` (`apps/web/src/server/handlers/capture/queue/retry/route.ts`), and the ordering rules in `packages/core/src/capture/queue-order.ts` (`serverEntry`, `retryDelayMs`, `drainPlan`) tested in `packages/core/tests/capture-queue-order-server.test.ts`. Not yet wired: nothing enqueues or drains the server queue from a capture surface, so the table is dormant until the queue console (CAP-3) reads it.
- **Arabic and RTL:** the console mirrors and the counts use locale digits.

### CRL-008 Capture after a long offline period

- **Parent / sub-features:** CRL-004, CLP-010.
- **What it does:** After 30 days offline with a full queue, the app reconciles on reconnect: it sends the queue in order, merges duplicates, and reports what changed while offline.
- **Rules and edge cases:**
  1. The reconnect summary lists sent, merged, parked and skipped counts.
  2. An item whose destination was deleted while offline goes to the inbox with a note.
  3. An item whose account lost access to the destination is parked with the reason.
  4. Reconciliation runs before any new capture is sent, so order is preserved.
  5. A queue older than 90 days prompts before sending (proposal).
- **Data:** queue rows with timestamps.
- **API and events:** `POST /api/capture/reconcile`.
- **UI:** reconnect summary sheet with the four counts.
- **Repo placement:** `packages/core/src/capture/reconcile.ts` (new), tests `packages/core/tests/capture-reconcile.test.ts` (new).
- **Dependencies:** CLP-010, CAP-004.
- **Acceptance:**
  - [ ] Four counts are reported.
  - [ ] A deleted destination falls back to the inbox.
  - [ ] A lost access item is parked with a reason.
  - [ ] Reconciliation runs before new captures.
- **Test plan:** unit with a fake clock, two device test, manual.
- **Sources:** our design.
- **Baseline:** `[~]` no reconciliation; the in-order pass, the four counts, the inbox fallback, the lost access park and the 90 day prompt are in `packages/core/src/capture/reconcile.ts` with tests in `packages/core/tests/capture-reliability.test.ts`; the reconcile route and the summary sheet are `[ ]`.
- **Arabic and RTL:** the summary sheet is translated and mirrors.
