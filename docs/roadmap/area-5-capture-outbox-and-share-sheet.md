**Area 5 of 8 — capture: outbox, queue, share sheet, scanned codes, mail (part 1 of 2).** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

### Part 1 of 2: the outbox and queue, the share sheet, the scanned-code path, the mail receiver

Read on `main` at `8a3e1184` (the merge of #2066). Counts are from `node scripts/module-callers.mjs --json --dir packages/core/src/capture` on that commit: **23 modules in `packages/core/src/capture` have no reader path** — `a11y/alt-text.ts`, `a11y/index.ts`, `a11y/sheet.ts`, `access/audit.ts`, `access/capability-matrix.ts`, `access/grants.ts`, `access/index.ts`, `access/private-context.ts`, `access/prompt.ts`, `access/site-list.ts`, `audio-retention.ts`, `capture-consent.ts`, `capture-notifications.ts`, `extension-settings.ts`, `provenance.ts`, `qr.ts`, `queue-console.ts`, `queue-durability.ts`, `scan-defaults.ts`, `settings-transfer.ts`, `shared-device.ts`, `surface-defaults.ts`, `transaction.ts`. (The "24" in circulation is the count with `packages/core/src/capture` itself as one module, which is how the script counts a directory without `--dir`; the per-module number is 23.)

Every task below is one of three kinds, and the kind is named in the title line: **broken** (something ships and does the wrong thing), **missing** (a rule or a spec with no surface), **gap** (a screen exists and is wrong, incomplete or never rendered). Every file, function and line I cite was read on that commit. Where a spec baseline and the tree disagree, I say which one I checked.

Sizes are one implementer's estimate with tests; "one PR" or "several" is the merge shape.

---

### A. The device outbox, the queue console and storage

#### CAP-1. broken: a held capture is lost on reload, and the share sheet never says how much room it needed (CRL-005)

**Why.** `storage-guard.ts` (spec 17.08 CRL-005) says: free cache first, then refuse *with both numbers*, keep the text, and retry by itself once free space is above a 200 MB floor. Today only the refusal half is wired, and the kept copy lives in a JavaScript `Map`. `createOutboxStore` in `apps/web/src/lib/capture-outbox-store.ts` writes through `writeDeviceStorage`, reads back, and on a failed write parks the item in `held` (lines 63–91) — memory, for the life of the page. The share screen then shows one line, `l6c.share.held` ("The text stays on this screen only, so copy it before you leave"). So a person whose phone is full sees a warning and, one navigation later, has nothing. Of `packages/core/src/capture/storage-guard.ts`, `blockedState()` is wired (imported at `capture-outbox-store.ts:11` and used at line 77); `guardCapture` and `retriesWhenFree` have no caller anywhere outside their test; nothing in the tree calls `navigator.storage.estimate()` for a capture write (the only `estimate()` calls are `QuickCapturePanel.tsx:182` for the quick box's own QCP-010 floor, `StoragePressurePanel.tsx`, `PlatformDevicePanel.tsx`, `SupportPanel.tsx`).

**What to change.**
1. `apps/web/src/lib/capture-outbox-store.ts`: before `backend.write`, call `navigator.storage.estimate()` (guard `?.` and a missing number: unknown free space means proceed, which is CRL-005's own rule), compute `neededBytes` from `JSON.stringify(item).length`, and pass `{neededBytes, availableBytes: quota - usage, cacheBytes: await cacheBytes()}` to `guardCapture` from `@learning-hub/core/capture`. On `outcome === 'refused'`, call the existing `clearOfflineCaches()` (already in this file, line 126) and re-run `guardCapture` once with the new estimate; on `'freed'` write and surface the freed bytes; on `'refused'` after the clear, hold the item as now but attach the guard result to the held record.
2. Extend `HeldCapture` with `{neededBytes, availableBytes, freedBytes}` so the surface can print both numbers, and add a `retryHeld(clientId)` that re-runs the write once free space is above `STORAGE_FLOOR_BYTES` (`retriesWhenFree`). Call it from the same drain effect that already runs on `online`, `focus` and every 30 s.
3. `apps/web/app/capture/share/page.tsx`: replace the single `status` string with a held row rendered from `localOutboxStore.held()` — the item text (truncated), the two numbers, a Copy button and a Retry button — inside the existing outbox panel, so the copy that is "the only copy" is at least visible and actionable. Keep the `l6c.share.held` sentence as the row's explanation.
4. Cache bytes: the worker owns three caches (`apps/web/public/sw.js`: `lh-sw-v2-static`, `-pages`, `-api`). Add a `lh-cache-bytes` message beside `lh-clear-caches` (line 127) that answers `{bytes}` by summing `cache.keys()` response sizes, and have `clearOfflineCaches` return the freed byte count instead of a bare `true`.

**Done looks like.** With the device quota artificially filled (Playwright: override `navigator.storage.estimate` to a fixed small quota and `localStorage.setItem` to throw), a capture on `/capture/share` shows: "Not saved. This capture needs 42 KB and the device has 8 KB free, even after clearing 12 KB of offline cache." The text is on the screen, Copy copies it, and after the quota is raised the item sends by itself without a reload. A capture that fits shows "Saved".

**Verify.** `apps/web/tests/capture-outbox-held.test.ts` already drives the backend seam — extend it: a refused write records both numbers; a `freed` outcome writes and reports freed bytes; `retryHeld` succeeds once the backend accepts. Add a DOM test `apps/web/tests/dom/capture-share-held.test.tsx` mounting the page with a stubbed estimate and asserting the two numbers are in the accessible text and that Copy writes the item text to the clipboard. Shot: `/capture/share` at 390 and 1280, light and dark, with a held row present.

**Depends on.** Nothing. The cache-bytes message needs the worker change in the same PR.

**Size.** M, one PR (store + page + worker message + two tests).

#### CAP-2. missing: a capture made offline on one account drains under the next account (SWK-002, CAP-007)

**Why.** `capture-outbox.ts` tags every item with `accountId`, and `drainOutbox` deliberately skips other accounts (lines 95–99). The web store passes `OUTBOX_ACCOUNT = 'local'` for every item on the device, with the file's own comment: "this app has one local account per device, so the id is the fixed `local` until accounts are scoped per sign-in". That is a correctness assumption that breaks the moment a second person signs in on the same browser: their queued captures send under whoever is signed in when the drain runs.

**Corrected 2026-12-08.** The sign-out half of this is already done, and the earlier text here was wrong about it. `removeAccountCaptures` (`apps/web/src/lib/capture-outbox-store.ts:722-748`) removes exactly `CAPTURE_SIGNOUT_KEYS` (the legacy outbox value plus `lh.clip.queue.v1`, `lh.clip.uploads.v1`, `lh.clip.saved.v1`), the account's scan-history key, and the account's own plus every guest-marked outbox row; `signOutGuest` calls it (`apps/web/src/lib/reading-guest.ts:90-94`) and reports what it removed. `clearOriginStorage()` in `apps/web/src/platform/storage.ts` still has no caller and should keep none: the narrower removal above is the shape to use, because clearing the whole origin takes stores that are not this flow's to take. The per-account scoping this item asked for also appears to have landed (`OUTBOX_ACCOUNT` plus the `scope`/`sessionMark` handling at `apps/web/src/lib/capture-outbox-store.ts:85-124`), so re-check items 1, 2 and 4 against the tree before starting this item.

**What to change.**
1. `apps/web/src/lib/capture-outbox-store.ts`: replace `OUTBOX_ACCOUNT` with the signed-in principal's id (the same id `requirePrincipal` resolves server-side; pass it in from the page rather than reading a global, so a test can drive two accounts), and keep `'local'` only as the anonymous-device fallback.
2. Drain on sign-in for the new account only; do not drain another account's items.
3. Sign-out: already implemented as the narrower option — `removeAccountCaptures` deletes the four capture keys plus the account's own and guest-marked outbox rows, and `signOutGuest` reports them in its `cleared` list. Keep that shape; do not replace it with `clearOriginStorage()`.
4. `shared-device.ts` (`sessionCapture`, `guestDraft`, `sharedDeviceNotice`) is the rule module for this; wire `sessionCapture('guest').marked` into the outbox item so a guest item is marked and `removedOnSignOut` is true.

**Done looks like.** Sign in as A, go offline, queue two captures, sign out, sign in as B: A's two items are gone from the device and B sees an empty outbox; a guest's capture is marked `guest` on the row and disappears on sign-out with a line that names it.

**Verify.** `apps/web/tests/capture-outbox-account.test.ts`: two account ids in one store, drain for A leaves B untouched; sign-out removes exactly the four keys. DOM test on the share page asserting the guest mark.

**Depends on.** CAP-1 for the held record shape.

**Size.** M, one PR.

#### CAP-3. broken: the queue console is a demo that writes to a second queue nothing else uses (CST-007, CRL-007, OFL-008)

**Why.** `CaptureQueuePanel.tsx` is mounted as the "queue" tab of `CaptureTools` on `/capture/share`, and it is a self-driving panel: it has a "Clip address" text field and a "Queue clip" button (line 157 `enqueue(queue, clip)`) so the *user* creates the queue rows. It reads and writes `lh.clip.queue.v1` through `queue.ts`, while every real capture surface (quick box, selection, voice, share) writes `lh.capture.outbox.v1` through `capture-outbox-store.ts`. So the console the spec calls "the queue and failure console" (CST-007) shows a queue no capture ever enters, and the queue that captures do enter has no console at all. `queue-console.ts` — `consoleRow` (kind, size, capture time, attempts, error code in plain words, `content: null`), `retrySelection` (50 cap), `discard` (says nothing was saved), `parkedReason` — has no caller. `docs/product-spec/17-capture/41-offline-first-capture-sync.md` OFL-008 ("one screen lists every capture still on this device with its state, why it is waiting and what the user can do") is marked `[ ]`, which is still true.

**What to change.**
1. Rebuild `CaptureQueuePanel.tsx` over `localOutboxStore.list()` plus `localOutboxStore.held()`; drop the "Clip address"/"Queue clip" form entirely.
2. Map each outbox item to `ConsoleItem` and render `consoleRow(...)`: kind from `item.path`, `byteSize` from the body, `capturedAt` from `queuedAt`, `attempts` from `tries`, `code` from the last send outcome. Never render the body text (`content: null` is the rule; the held row in CAP-1 is the one exception and it is not this panel).
3. Wire `retrySelection` (select rows, cap 50 with the refused count shown), `discard` (call `localOutboxStore.remove`, show `capture.console.discarded`), and `parkedReason` for any item with `tries >= 5` (use `QUEUE_POISON_ATTEMPTS` from `queue-durability.ts`).
4. Add the counts row from `queueCounts` (pending / sending / parked / done) so settings and the console agree.
5. Move the panel's copy into `a16-capture-settings.ts` / `.ar.ts`; it is English literals today ("Clip queue", "At most … clips", the status strings).

**Done looks like.** Queue three captures offline (DevTools offline), open the queue tab: three rows with kind, size, time, attempts and "No error", a Retry all that sends them, a Discard that removes one and says "Nothing was saved", and no way to invent a row by typing a URL.

**Verify.** Extend `apps/web/tests/dom/capture-share-tools.test.tsx` (it already mounts the tools tabs): an outbox of three items renders three rows, the retry control drains, discard removes one. Unit test the mapping in a new `apps/web/tests/capture-queue-console-map.test.ts`.

**Depends on.** CAP-1 (held rows) if the console shows held items; CAP-2 for the account id.

**Size.** M, one PR. Removing `queue.ts` from this panel is a decision: it stays because `CaptureClipStudio.tsx` reads the same list (line 66 comment), so the panel and the studio must not disagree afterwards — check that before deleting the old keys.

#### CAP-4. missing: the queue lives in `localStorage` and dies at 5 MB, not in the local database (CAP-004, CRL-007)

**Why.** `queue-durability.ts` rule 1 is "the queue lives in the local database, not in memory", with `nextItem` (offline-first ordering), `recordDurableFailure` (park at five with a reason), `keptTime` (the capture time, not the processing time) and `queueCounts`. The live queue is a JSON array in `localStorage`: one string, rewritten whole on every state change (`writeQueue`), capped by the browser at roughly 5 MB per origin, and shared with every other key the app writes there. `queueStorage()` answers `{durable: true, inMemory: false}` and nothing asks it. A queue of 200 captures with attachments cannot fit in `localStorage` at all.

**What to change.** Move the outbox to IndexedDB: one store `outbox` keyed by `clientId`, one index on `queuedAt`, and a `state` field. Implement `OutboxStore` (`list/put/remove`) over it in a new `apps/web/src/lib/capture-outbox-idb.ts`, keep `memoryOutboxStore` for tests, and make the localStorage store a fallback used only when `indexedDB` is missing (private windows on older Safari). Use `nextItem` for the drain order and `recordDurableFailure` for the attempt count and park reason, so the two modules have one caller each and the ordering rule stops being duplicated by the array's insertion order. Migrate existing `lh.capture.outbox.v1` items on first read and delete the key afterwards.

**Done looks like.** 300 captures queue without a quota error; the drain sends offline-eligible items before network items; an item that fails five times is parked with a reason and the queue keeps moving; the console (CAP-3) shows the counts from IndexedDB.

**Verify.** `apps/web/tests/capture-outbox-idb.test.ts` against `fake-indexeddb` (already a dev dependency — check `apps/web/package.json` before assuming; if it is not, use the real IndexedDB in the DOM test instead): ordering, park at five, migration from the old key. DOM test: reload the page and the queue is still there.

**Depends on.** CAP-1, CAP-3. This is the largest single item in the section.

**Size.** L, one PR, and it should land before CAP-3's UI is called finished.

#### CAP-5. missing: no storage warning before the device is full (OFL-002, CRL-005 rule 4)

**Why.** `docs/product-spec/17-capture/41-offline-first-capture-sync.md` OFL-002 asks for capture storage tracked with a warning at 80% of quota; its baseline is `[ ]`. The capture settings page has no storage row at all, and the only storage numbers a person can see live on `/settings/platform` (`PlatformIntakePanel`, `StoragePressurePanel`), which is not where a capture is made. Combined with CAP-1 this is the difference between "the write failed and here is why" and "you were told at 80% and had time to act".

**What to change.** Add a `storage` row to the settings home (see CAP-30) reading `navigator.storage.estimate()`, showing used of quota in the app's digit set, with one consequence line, and a warning state at 80% that links to the offline-cache clear already on `/capture/share`. Reuse `assessQuota` in `packages/core/src/platform-storage/quota.ts` rather than a second threshold; if its reserve rule (64 MiB `DISK_RESERVE_BYTES`) does not express "80% of quota", add the percentage beside it in the same module with a test, do not hardcode 0.8 in the component.

**Done looks like.** At 79% the row reads "1.2 GB of 1.5 GB used"; at 81% it turns warning and says what to do, with a button that clears the offline cache and reports the freed bytes.

**Verify.** DOM test with a stubbed estimate at 0.79 and 0.81. Shot at 390 and 1280 in both themes.

**Depends on.** CAP-30 for the row model; CAP-1 for the freed-bytes wording.

**Size.** S, one PR.

#### CAP-6. missing: nothing reconciles after a long offline period (CRL-008)

**Why.** `reconcile.ts` rule 5 is wired — `staleQueuePrompt` holds a clip queued over 90 days and the popup offers "Send them" (`apps/extension/src/capture.ts`, `drainClipQueue`). The rest is not: `reconcile()` (in-order pass, four counts, inbox fallback) and `destinationFallback()` (destination deleted, access lost) have no caller, and CRL-008's baseline records "the reconcile route and the summary sheet are `[ ]`". Practically: a device that was offline for a week drains with no summary, so a person cannot tell whether everything landed.

**What to change.** After a drain that follows a gap of more than an hour (compare `queuedAt` of the oldest item with `now`), call `reconcile()` with the drained results and show its four counts in one line on the outbox panel: sent, still waiting, failed with a reason, dropped as duplicate. When a destination no longer exists, `destinationFallback()` decides whether the item goes to the inbox or is held; wire that decision rather than letting the send 404 and park.

**Done looks like.** Reconnect after a gap: "12 sent, 2 waiting, 1 failed (too large), 0 merged" appears once above the outbox, and an item whose destination was deleted lands in the inbox with a note rather than failing.

**Verify.** Unit test in `apps/web/tests/capture-reconcile.test.ts` over the counts; DOM test on the share page with a seeded gap.

**Depends on.** CAP-4.

**Size.** M, one PR.

#### CAP-7. broken: the capture write path has no transaction, and CRL-002's module must not be wired to fake one (CRL-002)

**Why.** CRL-002 is "a capture produces a complete item or nothing". `handlers/capture/link/route.ts` writes the item row and the attachment rows in sequence with no transaction (no `transaction(` and no `begin(` in the file). `capture/transaction.ts` models the stage boundary with a `failAt` argument production would never pass; the wiring backlog's own disposition says do not wire it as a facade, because that would put a second, fake transaction in front of the real one. What is genuinely missing is the guarantee and its test.

**What to change.** Wrap the link route's insert (item + attachment rows + the conversion loss list added in migration 619) in one database transaction so a failed attachment leaves zero items, and add the fault injection at the route level: a stub that throws between the item insert and the attachment insert must leave `quick_captures` unchanged. Then delete `transaction.ts` and its half of `capture-reliability.test.ts`, or keep it as the named description of the stage boundary with a comment that the database owns the transaction — but pick one; today it is a module with no reader that reads like the guarantee.

**Done looks like.** A forced failure after the item insert leaves no row and no orphan attachment; the route answers the CRL-006 taxonomy code for the failing stage.

**Verify.** `apps/web/tests/capture-reliability-api.test.ts` (exists) gains the injection case; assert row counts before and after.

**Depends on.** Nothing.

**Size.** M, one PR.

#### CAP-8. missing: no queue table and no retry route on the server (CRL-007)

**Why.** CRL-007's rules ("a retried item does not jump the queue, a user retry moves to the front, five failures park the item, at most twenty items a minute") are enforced client-side only, in the extension (`queue-order.ts` wired through `sendOutcome`/`orderedQueue`/`drainBudget`). The web app has no server-side queue: `capture_queue` does not exist in any migration, and the retry route the spec names does not exist. So two browsers draining at once are not ordered against each other, and a parked item is parked only in that browser's storage.

**What to change.** Either (a) add `capture_queue` (id, account, client_id, path, body_ref, attempts, state, parked_reason, queued_at, next_attempt_at) plus `POST /api/capture/queue/retry` and drain the server queue with the same `queue-order.ts` functions, or (b) decide the queue is per device by design, and say so in the spec and in `queue-order.ts`'s header, then delete the parts of the rule the client cannot hold. Do not leave it as it is: a rule that is written for a queue that does not exist reads as done.

**Done looks like.** With (a): a capture parked on the server is visible in the console from any device and a retry moves it to the front. With (b): the spec entry says device-scoped and names the client code that enforces each rule.

**Verify.** With (a): API test for the retry ordering and the 20/minute drain; with (b): no test, but the spec baseline changes in the same PR.

**Depends on.** CAP-4 (client queue first).

**Size.** L with (a), S with (b). One PR either way.

---

### B. The share sheet and the share target

#### CAP-9. broken: the installed app cannot receive a file, and the manifest does not pass the fields the sheet reads (SHR-001, SNB-001)

**Why.** `apps/web/public/manifest.webmanifest` declares `share_target` with `action: /capture/share`, `method: GET`, and params `title`, `text`, `url` only. `ShareStudio.tsx` reads six fields from the address (`readShareFromAddress`, lines 130–156): `text`, `url`, `title`, `mime`, `file`, `bytes`, `app`. The share target passes three of the seven. So sharing a photo, a PDF or a `.docx` from an Android share sheet reaches a sheet that sees no `mime` and no `file`, and `shareToItem` classifies it as text-only or refuses it as empty — the person's file is silently not what was captured. `share-payload.ts` has the four payload kinds and the minimal MIME list already.

**What to change.**
1. Switch the share target to `method: 'POST'`, `enctype: 'multipart/form-data'` with `params: { title, text, url, files: [{ name: 'file', accept: [...] }] }`, and add a route `apps/web/app/capture/share/route.ts` that reads the multipart body, writes the file into the handoff container (`share-handoff.ts`), and redirects to `/capture/share?handoff=<id>`.
2. Keep the GET params path working for browsers with no POST share target, so the existing sheet is not broken.
3. Have `ShareStudio` read a `handoff` id instead of inline `mime`/`file`/`bytes` when the POST path was taken, so the two paths share one payload builder (`shareToItem`).
4. Fix `shortcuts`: `apps/web/public/manifest.webmanifest` lists `/capture/new`, and `apps/web/app/capture/` contains only `share`. Either build `/capture/new` (a capture composer, see CAP-36) or point the shortcut at `/capture/share`; a home-screen shortcut that 404s is worse than no shortcut.

**Done looks like.** On Android Chrome, sharing a PDF from Files offers Learning HUB, and the sheet opens with the file's name and size, a preview refusal if the MIME is outside `share-payload.ts`'s list, and Save producing one inbox item with the file attached. Tapping the "New capture" shortcut opens a page, not a 404.

**Verify.** API test for the POST route (multipart in, handoff id out, oversize refused with the 25 MB limit named). `apps/web/tests/dom/capture-share-sheet.test.tsx` (exists) gains the handoff path. Manual: one real Android share of a photo and of a PDF, recorded in the PR body, because no gate opens a browser.

**Depends on.** Nothing, but coordinate with CAP-10 so the container is written once.

**Size.** M, one PR.

#### CAP-10. missing: the share handoff container is `localStorage`, not the bounded platform container (SHR-003)

**Why.** SHR-003 asks for a small shared container with ten items and 20 MB, an ordered read that clears in one step, a by-reference path for an oversize payload, and a handoff that never blocks on the main app. `share-handoff.ts` implements all of it and `ShareStudio` uses it over `localStorage` keys `lh.share.handoff.v1` and `lh.share.handoff.payloads.v1`. On the web that is the only container there is, and it is fine — but the spec's baseline says "the platform container is `[ ]`", and the same keys are cleared by a cache clear and counted against the same 5 MB origin budget as the outbox. The rule that matters operationally: an oversize payload must be moved by reference and never held twice.

**What to change.** Move the payload bodies into IndexedDB with the outbox (CAP-4) under `share_handoff`, keep the index in `localStorage` only as a pointer list, and enforce the 20 MB total by summing the stored sizes before a push (refuse with the dropped count, which the module already returns). Report the container's own size in the diagnostics row so a person can see it.

**Done looks like.** Ten shares queued while the app is closed open in order on the next launch; the eleventh is refused with a count; a 30 MB payload is stored by reference and does not double the container size.

**Verify.** `apps/web/tests/capture-share-handoff.test.ts` over the IndexedDB store; a DOM test that the sheet drains the container on load.

**Depends on.** CAP-4 (same IndexedDB setup).

**Size.** M, one PR, can ship with CAP-4.

#### CAP-11. gap: a queued or failed share never notifies, and the sheet's own privacy rules are unrendered (SHR-009, CST-008)

**Why.** `share-privacy.ts` decides the neutral waiting line ("3 captures waiting"), the failure line naming only the reason, no lock-screen thumbnail, and the tap that opens the inbox with the item selected. `ShareStudio` computes those values and then shows nothing: there is no `Notification` call, no push, and `capture-notifications.ts` (CST-008) has no reader either. `apps/web/public/sw.js` has `showNotification` (line 250) and a `NOTIFICATION_ROUTES` list that contains no capture route (`/comments`, `/curriculum`, `/exam-prep`, `/focus`, `/forms`, `/ideas`, `/leagues`, `/metrics`, `/review`), so a capture notification could not open the inbox even if one were sent.

**What to change.**
1. Wire `waitingNotification` and `failedNotification` from `share-privacy.ts` into one notification path: `showNotification` via the worker when permission is granted, nothing when it is not (never a permission prompt on load).
2. Add `/inbox` to `NOTIFICATION_ROUTES` **and** to `CHANNEL_DEEP_LINK` in `packages/core/src/notification-center/gate.ts` in the same PR — `tests/sw-notification-click-url.test.ts` asserts the two lists are equal, so a one-sided change fails, which is the point.
3. Carry the item id as the existing `target` query parameter only (the worker drops every other key).
4. Never include the capture text: assert it in a test, because this is the rule most likely to be broken by a helpful refactor.

**Done looks like.** Queue a capture offline with notifications on: one notification saying "1 capture waiting", no text, no thumbnail; tapping it opens `/inbox?target=<id>`. A second capture updates the count instead of stacking.

**Verify.** Extend `apps/web/tests/sw-caches.test.ts` or add `apps/web/tests/sw-notification-capture.test.ts` for the route mapping and the payload shape; unit test that the payload has no `body` containing the capture text.

**Depends on.** The notification permission plumbing in `apps/web/src/platform/permissions.ts`; nothing else.

**Size.** M, one PR.

#### CAP-12. missing: a share that fails is retried three times by rules with no scheduler (SHR-010)

**Why.** `share-retry.ts` holds the budget (2 s, 8 s, 30 s), the failed state with its reason, the seven-day payload keep with one notice, the manual retry that never duplicates, and the size refusal that is not retried. `ShareStudio` imports `nextRetry`, `keepPayload`, `shareManualRetry` and `sizeRefusalRetried` and computes them; nothing schedules the retries. `drainOutbox` runs every 30 seconds while the page is open, which is not the budget, and a page that closes stops everything.

**What to change.** Schedule the retries: the worker's existing alarm or a `setTimeout` chain while the page is open, plus the same budget on the next open (store `nextAttemptAt` on the outbox item — `queue.ts`'s `retry` module already has `nextAt` for the clip queue and should be the one source for the arithmetic). Keep the payload for seven days after the last attempt, then drop it with one notice, using `SHARE_FAILED_KEEP_DAYS`.

**Done looks like.** A share that fails at 0 s retries at 2, 8 and 30 s; closing the tab and reopening after a minute continues from the same budget rather than restarting; after seven days the payload is gone and one line says so.

**Verify.** Unit test with an injected clock over the schedule; DOM test that a failed item shows its reason and a Retry that sends once.

**Depends on.** CAP-1, CAP-4.

**Size.** M, one PR.

#### CAP-13. missing: there is no mobile capture sheet for a screen reader to announce (CAX-007, `a11y/sheet.ts`)

**Why.** `a11y/sheet.ts` is the only implementation of CAX-007: the share target names itself and its item count, the sheet has one heading and a reading order, every control says what it will do. The wiring backlog's disposition says plainly: "There is no mobile capture sheet in this repo to announce from." On the web, `/capture/share` *is* the sheet, and its structure is: `PageHeader`, `ShareStudio`, a status `Callout`, a scan panel, the tools tabs and the outbox — several `h2`s from `Panel` titles, no single heading, and no count announced on arrival. So the rule is real and the surface exists; only the wiring is missing.

**What to change.** Make `/capture/share` satisfy `sheet.ts`: one `h1` (the page header), the panel titles demoted to `h2`, the arriving count in a polite live region at load ("2 items shared"), and each control's accessible name taken from the module's strings. Delete the module's "no surface" note in the wiring backlog in the same PR.

**Done looks like.** With VoiceOver on a phone-sized window: the sheet announces "Shared items, 2 items" once, the heading order is h1 then h2s, and every button reads as an action ("Save to inbox", "Copy the text").

**Verify.** DOM test asserting the heading levels and the live region text; `a11y/contrast-audit.ts` already runs on the settings page, run it here too.

**Depends on.** Nothing.

**Size.** S, one PR.

---

### C. The scanned-code path

#### CAP-14. missing: there is no camera scan of a code, only a paste box (QRS-001, QRS-002, CAP-011)

**Why.** `/capture/share` has a "Check a scanned code" panel whose input is a text area: you paste what another app read. `code-safety.ts` classifies it (`classifyScan`) and builds the item (`scanToCapture`), and that part is good. There is no decode anywhere: no `BarcodeDetector` call in the tree, and `qr.ts` (CAP-011: decoded code shown before saving, non-address payload saved as text with its type noted, a scan marked as coming from a printed page, a code pointing at an unpreviewable file saving the link alone, nothing opening by itself) has no caller. `docs/product-spec/17-capture/34-qr-and-barcode-capture.md` QRS-001 through QRS-008 are all `[ ]` "nothing exists for this yet" — QRS-002 is the exception in practice, because `code-safety.ts` exists and is wired to the paste box.

**What to change.**
1. Add a scan view to `/capture/share` (or `/ingest`, which already hosts the camera panel — pick one and say which in the PR): `getUserMedia({ video: { facingMode: 'environment' } })`, a `BarcodeDetector` loop when `'BarcodeDetector' in window`, and a manual-entry fallback that is the paste box that exists today.
2. On a decode, call `decodeQr` from `qr.ts` and render its answer: the payload shown, the type noted (`email`, `phone`, `text`), `previewShown`, and no action taken. Then `classifyScan` for the link warnings (host in large text, shorteners, punycode, IP host, plain http, credentials in the URL, non-default port).
3. Save through `scanToCapture` → the outbox, with `scanProvenance()` so the item records `surface: 'scan'` and `fromPrintedPage: true`.
4. Torch toggle and manual entry (QRS-001 rules 5 and 6), and scanning must work with no connection: the decode is on-device and the save goes to the outbox.
5. A browser without `BarcodeDetector` says so in one line and offers manual entry; it must not look broken.

**Done looks like.** Point a phone at a printed QR: the payload appears with its type and the host in large text before anything is saved; Save puts one item in the inbox marked as a scan; a `javascript:` payload is refused with `l6c.scan.blocked`'s wording and nothing is saved; with the network off the scan still saves to the outbox.

**Verify.** `packages/core/tests/code-safety.test.ts` exists for classification; add `apps/web/tests/dom/capture-scan-decode.test.tsx` with a stubbed `BarcodeDetector` returning a URL, a `javascript:` payload and a Wi-Fi payload. Shot of the scan view at 390 (camera) and 1280 (desktop, manual entry).

**Depends on.** CAP-1/CAP-4 for the outbox path.

**Size.** L, one PR.

#### CAP-15. missing: no scan history, no QR creation, no barcode note, no contact capture (QRS-003 to QRS-008)

**Why.** QRS-003 (create a QR for sharing), QRS-004 (business card and contact text), QRS-005 (book and product barcode notes: an ISBN offers a source entry without a lookup), QRS-006 (scan history), QRS-007 (accessibility of scanning: announce the decode, a large target, no reliance on colour) and QRS-008 (fixtures) are all `[ ]`. `qr.ts` has `unpreviewableQr` for the file-link case, and nothing uses it.

**What to change.** Four small surfaces, one PR each, all built on what exists: (a) scan history — a list of the last N decoded payloads with their type and time, stored beside the outbox, cleared by a button; (b) QR creation — encode a URL or the current item's link with a client-side encoder (no network), with the size and error-correction level named; (c) barcode notes — an ISBN payload becomes a source entry draft, a product barcode becomes a note with the code as the title, no lookup unless tapped (this needs `REF-001`'s source entry, check it exists before promising it); (d) contact text — a `vCard` payload is shown as text only, never parsed into a contact.

**Done looks like.** Each of the four has a visible entry point on the scan screen or the ingest page, a DOM test, and a shot.

**Verify.** One DOM test per surface; QRS-008's fixtures as a table of payload → expected kind, in `packages/core/tests/code-safety.test.ts`.

**Depends on.** CAP-14.

**Size.** M each; four PRs, or two if history and fixtures ship with CAP-14.

#### CAP-16. broken: the camera scan loses the image, drops the client id and posts one capture per page (OCR-001, CRL-001, OCR-004)

**Why.** `CameraScanPanel.tsx` (on `/ingest`) takes photos through a file input, runs `TextDetector` when the browser has one, and then in `save()` posts `{ text }` per page to `/api/hud/capture` in a loop. Three defects in that loop: the image the rule says is kept (`keepOriginal(page.imageRef, text)` returns it and then it is dropped — the route takes text and a source URL only, and the panel says so nowhere), no `clientId` or `inputId` is sent, so a retry after a partial failure creates duplicates (CRL-001's rule and its route support exist), and a network failure mid-batch shows "failed" with the earlier pages already saved and the rest lost, because the panel never writes to the outbox. The camera-permission text, the framing guide and the denied path in `camera-scan.ts` (`permissionPrompt`, `permissionDenied`, `framingGuide`) have no caller, and there is no live camera at all — no `getUserMedia` for video anywhere in `apps/web` — so a person cannot frame a page, cannot see a crop suggestion, and the "camera" is a photo picker.

**What to change.**
1. Send `inputId` (or the older `clientId`, which the route reads as the same key) per page, derived from the page id and the scan session, so a retried page cannot double.
2. Route the batch through the outbox (CAP-1/CAP-4): queue each page as its own item before sending, then drain, so a failure leaves the remaining pages queued rather than lost.
3. Keep the image: add the upload the route needs (a `POST /api/capture/attachments` or a multipart branch on `/api/hud/capture`) and store the image reference on the item; if that is a bigger change than this task can hold, then OCR-001's rule 2 must be stated as not done in the spec instead of implied by `keepOriginal` having a caller.
4. Live camera: `permissionPrompt(uploadEnabled)` before `getUserMedia({ video: { facingMode: 'environment' } })`, `framingGuide` as the overlay, `permissionDenied()` with the file-import fallback that exists, and the crop suggestion from `camera-scan.ts` as a suggestion only.
5. Multi-page: one batch result line ("4 pages saved, 1 failed") instead of per-page silence.

**Done looks like.** Scan three pages, kill the network after the first: page 1 is saved, pages 2 and 3 sit in the outbox and send when the network returns, and no page exists twice. On a phone the camera opens with a framing guide after our own one-sentence prompt, and the photo is kept with the text.

**Verify.** `apps/web/tests/capture-scan-batch.test.ts`: three pages, a failure at page 2, assert one row and two queued items; a retry of the whole batch leaves three rows. `apps/web/tests/dom/capture-camera-panel.test.tsx` for the permission prompt and the denied path.

**Depends on.** CAP-1, CAP-4, CAP-9 (if attachments reuse the share container).

**Size.** L, one PR for 1, 2, 5; a second for 3 and 4.

#### CAP-17. missing: scan defaults are per-scan toggles that forget (CST-006, `scan-defaults.ts`)

**Why.** `scan-defaults.ts` holds the rules: language order with mixed detection after the listed ones, handwriting off by default with a note that its quality is lower, the image kept and locked on for handwriting, a missing language pack offering an install with its size, and a change applying to new scans only. `CameraScanPanel` has a language `SelectField` (`OCR_LANGUAGES`) and a handwriting `Toggle`, both component state that resets on reload, and no setting behind them. So every scan starts at `mixed`, and a person who reads Arabic handwriting sets the same two controls every time.

**What to change.** Add a "Scanning" section to `/settings/capture` (CAP-30's row model) with: a language order list (add, remove, reorder) using `tryOrder`, a handwriting toggle using `handwritingDefault`, the keep-image toggle with its locked state for handwriting, and the missing-pack row with the size from the pack's own metadata. Persist to the same settings store the other capture preferences use (`useStoredSetting`), and have `CameraScanPanel` read the defaults on mount instead of `useState('mixed')`. Apply `appliesTo` so a change mid-scan does not alter the pages already captured.

**Done looks like.** Set Arabic first, then English, enable handwriting: the next scan opens with Arabic, mixed detection as the fallback, handwriting on with the quality note, the image locked on. Reload: same. A scan started before the change keeps its own settings.

**Verify.** DOM test on the settings section (order persists, locked toggle cannot be turned off in handwriting mode) and on the camera panel (defaults applied on mount). `packages/core/tests/capture-settings.test.ts` already covers the rules.

**Depends on.** CAP-30.

**Size.** M, one PR.

---

### D. The mail receiver and its address settings

#### CAP-18. broken: "Keep it" on held mail keeps nothing (CST-005 rule 3, EML-004)

**Why.** The held list in `CaptureMailPanel.tsx` renders each row with a reason and two buttons, whose copy in `a16-capture-settings.ts` is `capture.mail.release: 'Keep it'` and `capture.mail.delete: 'Delete'`. "Keep it" posts `{action: 'release-held', id}`, and the route (`handlers/capture/mail/settings/route.ts`, the `release-held` branch) calls `captureMailRepo.markHeldReleased(id, now)` and returns `{ok: true}`. It creates no capture. The message body was stored at hold time (`captureMailRepo.hold({... body: inert.stored ...})` in the inbound route), so the text exists and is then simply marked resolved. A person presses "Keep it" and the message is gone from the list and not in the inbox: the exact failure this section is supposed to prevent, in one button.

**What to change.** In the `release-held` branch: read the held row, create the item through the same path the receiver uses on acceptance — `createQuickCaptureOnce` with the stored body, the subject as the source title, the sender recorded, and `clientId: 'mail-release:<heldId>'` so a double press cannot double the item — then mark the row released with the capture id. Answer with that id so the panel can link to the item. If the body is missing (an old row), refuse with a code and leave the row in place rather than marking it resolved.

**Done looks like.** Hold a message (fill the day's message counter in a test), press "Keep it": the message appears in the inbox with its text, the held row disappears from the list, and the held count drops by one. Pressing twice creates one item.

**Verify.** `apps/web/tests/capture-mail-settings-api.test.ts` (exists): hold a row, release it, assert one capture with the body and the row marked released with that capture id; a second release is idempotent. DOM test in `apps/web/tests/dom/capture-mail-panel.test.tsx`: the row's Keep it calls the action and the row leaves the list.

**Depends on.** Nothing. This is the smallest, highest-value fix in the section — take it first.

**Size.** S, one PR.

#### CAP-19. missing: mail-in cannot be reached from the internet, and nothing in the app says so (EML-001, EML-004)

**Why.** The receiver is `POST /api/capture/mail/inbound`, off unless `CAPTURE_MAIL_INBOUND=on`, and it refuses every call when `CAPTURE_MAIL_INBOUND_SECRET` is empty (503). Neither variable appears in `.env.example` (the file exists and lists other variables), nothing in the tree configures the receiving domain, and `MAIL_DOMAIN` is `in.learninghub.app` — a domain that needs an MX record and a provider pointing at this route. Meanwhile the settings panel will happily issue an address (`create-address`) and show it for copying with no indication that mail sent to it will bounce, because the flag is off and the domain has no mail route. That is a trust failure of the worst kind: the person writes the address into a mail rule and loses the mail.

**What to change.**
1. Deployment: decide the receiving provider, add the MX record for `in.learninghub.app`, add `CAPTURE_MAIL_INBOUND=on` and `CAPTURE_MAIL_INBOUND_SECRET=<secret>` to `.env.example` with a comment that the secret is the provider's shared secret and that the route is 404 without the flag.
2. Surface the state: add a `mailLive` boolean to the settings GET (read the same two env checks the receiver reads, in one exported helper so the two cannot drift) and, when false, the panel says in one line that mail-in is not switched on for this deployment and does not offer the address for copying — or offers it with a clear "not receiving yet" label. Do not show a masked address that looks ready when it is not.
3. `docs/product-spec/17-capture/04-templates-and-email-in.md` line 228 still ends "The mail receiving domain and the settings screen are `[ ]`" — the settings screen exists and is wired (verified in `CaptureMailPanel.tsx` and its test). Correct the baseline in the same PR.

**Done looks like.** With the flag off, the panel says mail-in is off and why; with it on and the secret set, a message sent to the address from a real mail client appears in the inbox.

**Verify.** API test that the settings GET reports the flag state; one end-to-end delivery through the route with the headers (the existing `capture-mail-inbound-api.test.ts` already drives this). The real MX test is manual and belongs in the PR body with the address and the timestamp.

**Depends on.** Nothing in code; the provider choice is a decision for the owner.

**Size.** S in code, plus an infrastructure step that is not code. One PR.

#### CAP-20. broken: an alias cannot carry its destination, and the receiver drops the one it has (WFD-007 rule 2)

**Why.** `aliasFiling(address, fallbackDestination)` returns `{destinationId, tags}` and the receiver uses only the tags: `const filing = aliasFiling(address, 'inbox')` then `createQuickCaptureOnce({... tags: filing.tags ...})`. `filing.destinationId` is never read, so even if an alias had a destination the item would land in the inbox. And no alias can have one: the `add-alias` action accepts `label` and `tags` only, the panel sends a label only (there is no tag input either), and `captureMailRepo.insertAddress` is called with `destinationId: null` on both create paths. So "an alias files itself through its destination and tags" is a rule with a tested module and no effect.

**What to change.**
1. Panel: the alias form gets a destination picker (the same `destinationEntries` the settings page already builds) and a tag field (the same tag input the organize page uses), both optional, both sent in `add-alias`.
2. Route: accept and store `destinationId`; validate it against the workspace's destinations.
3. Receiver: pass `filing.destinationId` into the capture (the destination the quick-capture row carries today — check `createQuickCaptureOnce`'s shape and use the same field the deck chips write), falling back to the inbox when the destination no longer exists, and record on the message row which alias filed it.
4. Show the destination and tags on each alias row in the panel, so the setting is visible after it is set.

**Done looks like.** Create an alias labelled "Recipes" with destination Deck A and tag `food`; mail it a recipe; the item lands in Deck A with the tag `food`, and the alias row shows both.

**Verify.** Extend `apps/web/tests/capture-mail-inbound-api.test.ts` (it already asserts the alias's tags) with the destination; `capture-mail-settings-api.test.ts` for storing it; the DOM test for the form.

**Depends on.** Nothing.

**Size.** M, one PR.

#### CAP-21. missing: nobody is told when mail is held (EML-004 rule 4, CST-008)

**Why.** `mail-limits.ts` `allowListNotice(sender, allow, lastNotifiedAt, now)` is the rule "a limit hit by an allow-listed sender notifies the person once a day", and it has no caller — the wiring backlog says so and says why: "the receiver records the event but nothing sends a notice yet". `capture-notifications.ts` `digestNotification` (at most once a day) is the other half and has no caller either. Practical consequence: a person's daily mail captures stop landing and the only trace is a count on a settings page they have no reason to open.

**What to change.** Record `lastNotifiedAt` per address, call `allowListNotice` at the hold path in the receiver, and when it answers `notify: true`, send one notification through the path CAP-11 builds, with the count and the reason and no message content. `digestNotification` gates the once-a-day cadence so two held messages in an hour are one notification. The held count on the panel stays as the record when notifications are off (`notificationsOff()`).

**Done looks like.** An allow-listed sender's 21st message in an hour is held and produces one notification: "1 message held (hourly limit)". A second held message that day produces none; the panel still shows 2.

**Verify.** Unit test over the pair with an injected clock; API test that the hold path records the notification time.

**Depends on.** CAP-11, CAP-23.

**Size.** S, one PR.

#### CAP-22. gap: the address panel never says the thing that matters about the address (EML-001 rule 5, rule 6)

**Why.** `addresses.ts` `addressDisplay(localPart, domain)` returns the full address **and** the warning "Anyone with this address can add items to your library." The panel shows `maskAddress(...).shown` plus `capture.mail.maskedHint` and never the warning. Two more things a person cannot see: the old address during a rotation (the panel rotates and then shows only the new one, while the old one keeps accepting mail for 24 hours — the rule the rotation warning itself promises), and what a domain rule currently covers beyond a count (the count is shown, the senders are not). This is the one screen where a wrong mental model costs the person their library's privacy.

**What to change.** Add the `addressDisplay` warning under the masked address in `CaptureMailPanel.tsx`; during a rotation, list the previous address with its expiry time until the grace period ends (the settings GET already has the rows with `expiresAt`); make a domain rule's count expandable to the sender addresses it covers (the GET already returns `senderCount`, and `domainCount` takes the sender list).

**Done looks like.** The panel reads: masked address, Copy, "Anyone with this address can add items to your library.", and after a rotation a second line "old address …@in.learninghub.app stops accepting mail at 04:12 tomorrow". Clicking a domain rule's count lists the senders.

**Verify.** DOM test in `capture-mail-panel.test.tsx` for the warning and the rotation line; shot at 390 and 1280 in both themes (this panel has no shot today — see CAP-36).

**Depends on.** Nothing.

**Size.** S, one PR.

---


