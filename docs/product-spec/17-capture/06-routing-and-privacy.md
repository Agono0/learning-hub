# 17.6 Capture routing, deduplication and privacy

**Status:** reachable - `apps/web/src/platform/permissions.ts` exists and the import graph reaches it; `packages/core/tests/capture-provenance.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the paths that connect capture surfaces to storage, and the privacy rules that apply to all of them. Research: `../research/gap5-templates-clipping-capture-v2.md` section 11 (proposed design notes, not behavior) and `../research/obsidian-inventory-14-web-clipper.md` section 11 (troubleshooting notes, docs only).

### CAP-001 One capture pipeline for every surface

- **Parent / sub-features:** CAP-000 routing. Children CAP-002 normalization, CAP-003 dedupe, CAP-004 queue.
- **What it does:** The clipper, the capture box, the share sheet, email-in, OCR and voice all pass through one pipeline: detect, normalize, sanitize, dedupe, store, enrich.
- **Rules and edge cases:**
  1. Each surface produces a `CaptureInput` with kind, payload, source and destination, and nothing writes storage directly.
  2. A stage that fails stops the pipeline with a typed error and leaves no partial item.
  3. Each stage is timed and the timings are logged locally for diagnostics.
  4. A new surface must implement `CaptureInput` and reuse the pipeline; a test fails if a module writes an inbox row directly.
  5. The pipeline is idempotent for a repeated input id, so a retry never creates a second item.
- **Data:** `capture_jobs(id, input_id, kind, state, error_code, created_at)` in migration `040` (placeholder).
- **API and events:** internal only; event `capture.job.completed`.
- **UI:** no new screen; failures surface per surface with a message.
- **Repo placement:** the hud capture route composes the rules (`pipeline.ts` was deleted), tests `packages/core/tests/capture-pipeline.test.ts` (new).
- **Dependencies:** CLP-006, CLP-007, QCP-002.
- **Acceptance:**
  - [ ] Every surface goes through the pipeline.
  - [ ] A failed stage leaves no partial item.
  - [ ] A repeated input id creates one item.
  - [ ] No module writes an inbox row directly.
- **Test plan:** unit on stage ordering, grep test for direct writes, e2e per surface.
- **Sources:** our design; the pipeline stages are our own.
- **Baseline:** `[x]` the `CaptureInput` every surface builds, the stages in order with a typed failure that leaves no partial item, the per stage timings kept with no content, the idempotent input id and the typed refusals are in the hud capture route (`apps/web/src/server/handlers/hud/capture/route.ts`), which is the pipeline: normalize, policy, idempotency, dedupe, merge, store. `capture/pipeline.ts` was deleted: a synchronous stage runner could not host that async route. The surfaces other than the clipper are `[ ]`.
- **Arabic and RTL:** normalization preserves the text exactly; direction is a rendering concern, not a pipeline stage.

### CAP-002 Payload normalization rules per kind

- **Parent / sub-features:** CAP-001.
- **What it does:** Each kind has one normalization rule: links strip tracking parameters, text trims trailing whitespace but keeps internal spacing, images get a content hash, files keep their name and get a hash.
- **Rules and edge cases:**
  1. Text normalization never changes characters other than trailing whitespace and line endings.
  2. A link's fragment is kept only when it is not `#top` and the page is not a single page app root.
  3. Image hashing uses the bytes, so the same image shared twice is detected.
  4. File names keep their extension and are sanitized for path characters.
  5. Normalization is pure and covered by fixtures per kind.
- **Data:** `capture_inputs.normalized_hash` used for dedupe.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/normalize.ts` (new), tests `packages/core/tests/capture-normalize.test.ts` (new).
- **Dependencies:** CAP-001, CLP-007.
- **Acceptance:**
  - [ ] Text normalization changes only trailing whitespace and line endings.
  - [ ] Tracking parameters are stripped from links.
  - [ ] The same image bytes hash equally.
  - [ ] File names are sanitized.
- **Test plan:** fixture tests per kind, hash stability test, manual.
- **Sources:** our design.
- **Baseline:** `[x]` the text trim and line ending rule, the link fragment rule for `#top` and an app root, the image hash over the bytes and the file name sanitizer that keeps its extension are in `packages/core/src/capture/normalize-input.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the per kind fixture files are `[ ]`.
- **Arabic and RTL:** Arabic text is never trimmed inside the string, so a trailing diacritic is preserved.

### CAP-003 Deduplication across surfaces

- **Parent / sub-features:** CAP-001, CLP-007.
- **What it does:** The same content captured from two surfaces within 10 minutes is saved once, with the second capture merged as metadata rather than a second item.
- **Rules and edge cases:**
  1. Dedupe uses the normalized hash and the kind.
  2. A duplicate within 10 minutes merges source and tags into the first item and returns its id.
  3. A duplicate after 10 minutes asks the user, per CLP-007.
  4. A duplicate never merges two items the user edited.
  5. The merged item records both source surfaces in a list.
- **Data:** `capture_inputs.normalized_hash` index and `inbox_items.sources` JSON.
- **API and events:** event `capture.deduplicated`.
- **UI:** a quiet notice "already saved, added your tags".
- **Repo placement:** `packages/core/src/capture/dedupe.ts` (new), tests `packages/core/tests/capture-dedupe.test.ts` (new).
- **Dependencies:** CAP-002, CLP-007.
- **Acceptance:**
  - [ ] Two surfaces within 10 minutes create one item.
  - [ ] Sources are both recorded.
  - [ ] An edited item is never merged.
  - [ ] After 10 minutes the user is asked.
- **Test plan:** unit with a fake clock, e2e clip then share, manual.
- **Sources:** our design.
- **Baseline:** `[x]` the normalized hash with the kind, the ten minute merge that unions source and tags, the question after the window, the rule that an edited item is never merged and the surface list on the merged item are in `packages/core/src/capture/dedupe.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the store that runs it is `[ ]`.
- **Arabic and RTL:** hashing uses the normalized text, so an Arabic item with different shaping still matches.

### CAP-004 Capture queue durability and ordering

- **Parent / sub-features:** CAP-001, QCP-009.
- **What it does:** Captures that cannot complete immediately enter a durable queue that survives restarts and processes in order, with a per item state.
- **Rules and edge cases:**
  1. The queue is written to the local database, not memory.
  2. Ordering is first in first out, except an item that needs no network jumps ahead of one that does.
  3. A queue item keeps its original capture time, not the processing time.
  4. A poison item that fails 5 times is parked with a reason and the queue continues.
  5. The queue is visible in settings with counts by state.
- **Data:** `capture_jobs` with `attempts` and `parked_reason`.
- **API and events:** worker job `process-capture-queue`.
- **UI:** settings line with pending, failed and parked counts.
- **Repo placement:** `packages/core/src/capture/queue.ts` (new), `apps/worker/src/` (existing) new job, tests `packages/core/tests/capture-queue.test.ts` (new).
- **Dependencies:** CAP-001, CLP-010.
- **Acceptance:**
  - [ ] The queue survives a restart.
  - [ ] A local-only item jumps ahead of a network item.
  - [ ] A poison item is parked after 5 attempts.
  - [ ] Counts are visible in settings.
- **Test plan:** unit with a fake clock, restart test, manual poison injection.
- **Sources:** our design.
- **Baseline:** `[x]` the durable queue, the first in first out order with the no network item ahead, the kept capture time, the poison item parked at five attempts and the counts by state are in `packages/core/src/capture/queue-durability.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the database table is `[ ]`.
- **Arabic and RTL:** counts use locale digits and the settings line mirrors.

### CAP-005 Capture source attribution and provenance

- **Parent / sub-features:** CAP-001.
- **What it does:** Every item records where it came from: surface, source app or site, original URL, capture time and the account that captured it.
- **Rules and edge cases:**
  1. The provenance fields are read only after creation.
  2. A shared item from another app records the app name when the OS provides it and "unknown app" otherwise.
  3. An email item records the sender address but never the full raw headers.
  4. Provenance is shown in the item properties, not in the body.
  5. Exporting an item includes provenance in the metadata block.
- **Data:** `inbox_items.provenance` JSON.
- **API and events:** none.
- **UI:** provenance section in the item properties panel.
- **Repo placement:** `packages/core/src/capture/provenance.ts` (new), tests `packages/core/tests/provenance.test.ts` (new).
- **Dependencies:** CAP-001, EML-002.
- **Acceptance:**
  - [ ] Provenance is read only.
  - [ ] An unknown source app is named as unknown.
  - [ ] Email items keep the sender only.
  - [ ] Export includes the metadata block.
- **Test plan:** unit on the record, e2e per surface, manual.
- **Sources:** our design.
- **Baseline:** `[x]` the fields written once and read after, the app name or the unknown app words, the mail sender kept with no raw headers, provenance shown in properties and carried in the export metadata are in `packages/core/src/capture/provenance.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the properties panel is `[ ]`.
- **Arabic and RTL:** source app names follow the device language; URLs stay LTR.

### CAP-006 Privacy of captured content at rest

- **Parent / sub-features:** CAP-001, area 27.
- **What it does:** What the extension keeps on the device and what it must never keep. Correction from reading: the first rule assumes a queue of captured items in extension storage; none exists. The extension stores exactly three keys (`pairingToken`, `loopbackPort`, `lastKnownLock`) and sends a capture straight to the first host that answers; a capture made while no host answers is lost, not queued, so there is no body to clear. The real privacy surface today is the pairing token kept in plain extension storage, the cached lock, and the broad host permission. The queue rules below apply only once an offline queue (CAP-004) exists.
- **Rules and edge cases:**
  1. Verified: `STATE_KEYS` is `pairingToken`, `loopbackPort` and `lastKnownLock`; nothing else is written by the popup or the worker (the only `chrome.storage` calls are get and set of these keys), and no capture text, title or URL is stored.
  2. Verified: the captured selection (up to 1000 characters after whitespace collapse) and the page title (up to 300) are held in memory for one request and sent to `http://127.0.0.1:<port>` first, then `http://localhost:3000`; a failure on both returns nothing and the content is dropped.
  3. Verified: a search of the extension source finds no `console.` call, so no capture content is logged today; keep it that way with a test.
  4. Verified: the pairing token is stored as a plain string in local extension storage and sent as a bearer header; the local storage area is readable by the extension only, but is not encrypted and is included in a browser profile copy. It must be shown as a secret (never echoed back in full in the popup) and a 'Forget pairing' action should remove it.
  5. Verified: the manifest asks for the `tabs`, `webNavigation` and `contextMenus` permissions and the host permission `<all_urls>`; the capture path needs the context menu and the two local hosts, so `<all_urls>` is wider than capture needs (it serves the focus lock blocking, area 06); the privacy page must list it plainly.
  6. Rule (applies once CAP-004 adds a queue): a queued item holds the body, the kind and a created time; the body is deleted in the same storage write that records the server's confirmation; a failed item is kept up to 24 hours (proposal), then dropped with a visible 'Not saved' note; the queue holds at most 20 items and 256 KB in total (proposal), a further capture shows 'Queue full' and is not stored.
  7. Rule: the native share container and OCR or audio temporary files are deleted after handoff, within 60 seconds (proposal); a crash is cleaned on next start by deleting every file in the temporary folder older than 60 seconds.
  8. Rule: the settings privacy page lists what is kept on the device (the token, the port, the lock, the queue if any) and what leaves it (the selection and title to the local app only), and offers 'Forget pairing' and 'Clear queue'.
- **Data:** Today: three storage keys as above. Proposed (with CAP-004): a `captureQueue` key of at most 20 items, each with `id`, `kind` (`selection` or `page`), `body` (cleared on confirm), `createdAt` and `attempts`.
- **API and events:** No route. Core and extension: a `privacy.ts` helper that purges confirmed and expired queue items; no change to the existing request builders.
- **UI:** A privacy page in settings: a table of kept data, a 'Forget pairing' button that clears the token, and a 'Clear queue' button; the popup shows the token masked after saving.
- **Repo placement:** `apps/extension/src/state.ts` (existing), `packages/core/src/capture/privacy.ts` (new), tests `apps/extension/tests/capture-privacy.test.ts` (new).
- **Dependencies:** area 27, CAP-004.
- **Acceptance:**
  - [ ] After a successful save the extension storage holds no selection or page text.
  - [ ] A failed capture is not logged anywhere (a test over the source finds no `console.` call).
  - [ ] 'Forget pairing' removes the token and the next capture shows 'Not paired'.
  - [ ] The popup shows the saved token masked.
  - [ ] With the queue, the 21st item shows 'Queue full' and is not stored.
  - [ ] An item older than 24 hours is removed on start with a note.
  - [ ] The privacy page names the host permission and why it is wide.
- **Test plan:** Tests (extension): `storage_keys_are_three_today` (documents), `no_capture_text_in_storage_after_save`, `no_console_calls_in_src` (source scan), `selection_1000_chars_cap`, `title_300_chars_cap`, `capture_dropped_when_both_hosts_fail_today` (documents), `capture_queued_when_hosts_fail` (fails today), `queue_cap_20_items`, `queue_body_cleared_on_confirm`, `queue_item_expires_after_24_hours`, `forget_pairing_clears_token` (fails today), `popup_masks_token` (fails today), `temp_files_older_than_60s_removed_on_start`, `manifest_lists_all_urls_on_privacy_page` (manual).
- **Sources:** `apps/extension/src/state.ts` (read in full: three storage keys, `parseStoredState`), `apps/extension/src/capture.ts` (lines 1 to 60 read: the two request builders, the 1000 character front limit, the two candidate hosts), `apps/extension/src/manifest.json` (permissions) and a search of `apps/extension/src` for `console.` and `chrome.storage`; by reading and search, not run.
- **Baseline:** `[~]` `state.ts` validated storage with three keys, the capture request builders with a 1000 and 300 character cap, local host priority and no logging exist (read, searched); the queue caps of twenty items and 256 KB with its full refusal, the body deleted in the confirming write, the twenty four hour failed item with its note, the sixty second temporary file cleanup, the masked token, the privacy page contents and 'Forget pairing' are now in `packages/core/src/capture/privacy-at-rest.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the queue table, the privacy page itself and the extension side of the token masking are `[ ]`.
- **Arabic and RTL:** The privacy page and the notes are translated; masked tokens and ports stay left to right; a captured Arabic selection is stored and sent unchanged.

### CAP-007 Capturing from a shared device

- **Parent / sub-features:** CAP-006, area 27.
- **What it does:** On a shared device with a kiosk or guest session, capture is limited to the current session and nothing is left in the inbox after sign-out.
- **Rules and edge cases:**
  1. A guest session can capture but the items are marked `guest` and are removed on sign-out with a warning.
  2. A kiosk session disables the clipper install and the capture address.
  3. The capture box in a guest session does not offer destinations outside the session.
  4. A signed-out device keeps no draft text from a guest session.
  5. The rules are stated on the sign-in screen for a shared device.
- **Data:** `inbox_items.session_kind` enum `account|guest`.
- **API and events:** `POST /api/session/signout` clears guest items.
- **UI:** guest banner in the capture box.
- **Repo placement:** `packages/core/src/capture/shared-device.ts` (new), tests `packages/core/tests/shared-device-capture.test.ts` (new).
- **Dependencies:** CAP-006, area 27 shared devices.
- **Acceptance:**
  - [ ] Guest items are removed on sign-out with a warning.
  - [ ] A kiosk session has no capture address.
  - [ ] No guest draft text survives.
  - [ ] The sign-in screen states the rule.
- **Test plan:** two session test, manual sign-out, unit on the clearing rule.
- **Sources:** our design.
- **Baseline:** `[x]` the guest marking with removal on sign out and its warning, the kiosk that turns off the clipper and the capture address, the guest destinations limited to the session, the guest draft that does not survive and the sign-in notice lines are in `packages/core/src/capture/shared-device.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the sign-in screen is `[ ]`.
- **Arabic and RTL:** the guest banner is translated and the sign-in note mirrors.

### CAP-008 Capture consent for microphone, camera and clipboard

- **Parent / sub-features:** CAP-006, A11-000.
- **What it does:** Microphone, camera and clipboard access are requested at the moment of use with a plain reason, and each can be revoked without breaking other capture kinds.
- **Rules and edge cases:**
  1. The prompt text names the feature and what is recorded.
  2. A denied permission disables only that capture kind and shows how to re-enable it.
  3. Clipboard read happens only on an explicit paste action, never in the background.
  4. A permission revoked in system settings is detected on next use and the state updates.
  5. The app never records before the user presses record.
- **Data:** permission state from the platform catalog.
- **API and events:** none.
- **UI:** permission states in the capture box and in settings.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (existing), tests `apps/web/tests/capture-permissions.test.ts` (new).
- **Dependencies:** A11-001, QCP-002.
- **Acceptance:**
  - [ ] Each permission is requested at use with a reason.
  - [ ] A denial disables only its kind.
  - [ ] Clipboard reads only on paste.
  - [ ] A revoked permission updates the state.
- **Test plan:** device test with grant and deny per permission, manual.
- **Sources:** our design; the permission catalog is verified code.
- **Baseline:** `[~]` the catalog exists; the prompt text per feature with what it records, the denial that disables one kind with its re-enable line, the clipboard read on paste only, the revocation noticed on next use and the rule that nothing records before the press are now in `packages/core/src/capture/capture-consent.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the OS permission dialogs themselves are `[ ]`.
- **Arabic and RTL:** prompt text is translated and names the kind in the device language.

### CAP-009 Capture abuse limits and spam protection

- **Parent / sub-features:** CAP-004, EML-004.
- **What it does:** The capture address and the share paths are protected against abuse with per sender and per account limits, and a blocked sender gets a clear state rather than silence.
- **Rules and edge cases:**
  1. Mail from a blocked sender is rejected at the server with a bounce and not stored.
  2. A share path from an unauthenticated extension is refused with 401 and no detail.
  3. A burst of captures over the QCP-010 limit returns a retry time.
  4. Repeated abuse from one account is reported in the account security view.
  5. A block list entry can be removed by the user at any time.
- **Data:** sender block list and counters.
- **API and events:** 401 and 429 responses; event `capture.abuse.detected`.
- **UI:** block list in settings with add and remove.
- **Repo placement:** `packages/core/src/capture/abuse.ts` (new), tests `packages/core/tests/capture-abuse.test.ts` (new).
- **Dependencies:** CAP-004, EML-004.
- **Acceptance:**
  - [ ] A blocked sender is rejected with a bounce.
  - [ ] An unauthenticated share is refused with 401.
  - [ ] A burst returns a retry time.
  - [ ] Block list entries can be removed.
- **Test plan:** handler tests for 401 and 429, manual block list, unit on counters.
- **Sources:** our design.
- **Baseline:** `[x]` rule 2 is `requirePrincipal` (401 with no detail) on the capture route; rule 3 is the QCP-010 `captureLimit` enforced in `apps/web/src/server/handlers/hud/capture/route.ts`: 30 captures a minute answers 429 with `Retry-After` and stores nothing, covered by `apps/web/tests/capture-limits-api.test.ts`. The blocked sender bounce, the repeated abuse report and the removable block entry are in `packages/core/src/capture/abuse.ts`; they need the inbound mail path and the settings block list, which are `[ ]`.
- **Arabic and RTL:** the block list renders sender addresses LTR inside a mirrored list.

### CAP-010 Capture diagnostics and a self test

- **Parent / sub-features:** CAP-001.
- **What it does:** A diagnostics page shows the last 20 capture attempts with stage timings and error codes, and a self test runs one capture of each kind against a local fixture.
- **Rules and edge cases:**
  1. Diagnostics never show content, only kind, size, timing and error code.
  2. The self test creates items in a hidden test destination and deletes them at the end.
  3. A failing stage names the stage and the error code, not a stack trace.
  4. The page exports a text report the user can copy.
  5. Nothing is uploaded automatically.
- **Data:** local capture job log.
- **API and events:** none.
- **UI:** diagnostics page with a list and a self test button.
- **Repo placement:** `apps/web/app/settings/diagnostics/capture/page.tsx` (new), tests `packages/core/tests/capture-diagnostics.test.ts` (new).
- **Dependencies:** CAP-001.
- **Acceptance:**
  - [ ] Diagnostics show no content.
  - [ ] The self test cleans up after itself.
  - [ ] A failure names the stage and code.
  - [ ] The report is copyable text.
- **Test plan:** unit on the log writer, manual self test, review of the report format.
- **Sources:** our design.
- **Baseline:** `[~]` the diagnostics section on `/settings/capture` lists the share outbox as attempts (kind, size, result, never content) and copies the report as text that nothing uploads, using `diagnosticRow`, `recentAttempts` and `reportText` from `packages/core/src/capture/diagnostics.ts`, covered by `apps/web/tests/dom/capture-settings-panel.test.tsx`. Stage timings come with the first writer that records them, and the self test (`selfTestPlan`) needs a hidden test destination on the server; both are `[ ]`.
- **Arabic and RTL:** error codes stay Latin and the labels are translated.

### CAP-011 Capture from a QR code or a printed page

- **Parent / sub-features:** CAP-001, OCR-001.
- **What it does:** A QR code in a book or on a screen captures the link it encodes, and a printed page without a code captures as an OCR item with the source noted as "scan".
- **Rules and edge cases:**
  1. QR detection runs in the camera preview and shows the decoded URL before saving.
  2. A QR code with a non-URL payload saves as text with the payload type noted.
  3. A scan item records that it came from a printed page, not from a browser.
  4. A QR code pointing at a file type we cannot preview saves the link only.
  5. Detection never opens a URL automatically.
- **Data:** provenance with `surface: qr|scan`.
- **API and events:** none beyond the capture pipeline.
- **UI:** camera preview with a decoded banner and a save action.
- **Repo placement:** `packages/core/src/capture/qr.ts` (new), `apps/web/src/ui/ScanCapture.tsx` (new), tests `packages/core/tests/qr-capture.test.ts` (new).
- **Dependencies:** OCR-001, CAP-005.
- **Acceptance:**
  - [ ] The decoded URL is shown before saving.
  - [ ] A non-URL payload saves as text with its type.
  - [ ] No URL opens automatically.
  - [ ] The surface is recorded.
- **Test plan:** device test with printed and on screen codes, unit on payload typing, manual.
- **Sources:** our design.
- **Baseline:** `[x]` the decoded payload shown before saving and never opened, the non url payload saved as text with its type, the scan provenance naming a printed page and the link only save for an unpreviewable file are in `packages/core/src/capture/qr.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the camera preview and its banner are `[ ]`.
- **Arabic and RTL:** the decoded banner keeps the URL LTR and the surrounding copy mirrors.

### CAP-012 Capture size and type policy in one table

- **Parent / sub-features:** CAP-001, CLP-005.
- **What it does:** One table states the accepted types and size caps for each capture kind, and every surface reads it instead of hardcoding a number.
- **Rules and edge cases:**
  1. The table lists kind, MIME types, per item cap, per day cap and whether preview is supported.
  2. A surface that cannot accept a type does not list it in its picker.
  3. A rejection message names the cap from the table, so the message and the rule cannot drift.
  4. Changing the table changes all surfaces in one place.
  5. A test asserts that no capture module contains a hardcoded byte cap.
- **Data:** typed constant in code plus the same table in docs.
- **API and events:** none.
- **UI:** rejection messages built from the table.
- **Repo placement:** `packages/core/src/capture/policy.ts` (new), `docs/capture-policy.md` (new), tests `packages/core/tests/capture-policy.test.ts` (new).
- **Dependencies:** CLP-005, EML-002, OCR-001.
- **Acceptance:**
  - [ ] Every surface reads the table.
  - [ ] Picker lists match the table.
  - [ ] Rejection messages name the table cap.
  - [ ] No hardcoded byte cap remains in a capture module.
- **Test plan:** grep test for byte literals, unit on message building, manual rejection per kind.
- **Sources:** our design; existing limits in `packages/core/src/html-scan.ts` are migrated into the table.
- **Baseline:** `[x]` the table with kind, MIME types, per item cap, per day cap and the preview flag, the picker types read from it, the rejection message built from its cap and the rule that the caps live only there are in `packages/core/src/capture/policy.ts`, covered by `packages/core/tests/capture-routing-privacy.test.ts`; the other capture modules still hold their own caps from earlier specs (the OCR, mail and clip limits are constants in their own modules), so the migration into this table is `[ ]` and this entry stays partial until it happens.
- **Arabic and RTL:** sizes use locale units and the message is translated.
