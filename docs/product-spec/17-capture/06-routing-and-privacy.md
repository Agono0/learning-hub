# 17.6 Capture routing, deduplication and privacy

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
- **Repo placement:** `packages/core/src/capture/pipeline.ts` (new), tests `packages/core/tests/capture-pipeline.test.ts` (new).
- **Dependencies:** CLP-006, CLP-007, QCP-002.
- **Acceptance:**
  - [ ] Every surface goes through the pipeline.
  - [ ] A failed stage leaves no partial item.
  - [ ] A repeated input id creates one item.
  - [ ] No module writes an inbox row directly.
- **Test plan:** unit on stage ordering, grep test for direct writes, e2e per surface.
- **Sources:** our design; the pipeline stages are our own.
- **Baseline:** `[ ]` no shared pipeline exists.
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
- **Baseline:** `[ ]` no normalization exists.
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
- **Baseline:** `[ ]` no dedupe exists.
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
- **Baseline:** `[ ]` no capture queue exists.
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
- **Baseline:** `[ ]` no provenance record exists.
- **Arabic and RTL:** source app names follow the device language; URLs stay LTR.

### CAP-006 Privacy of captured content at rest

- **Parent / sub-features:** CAP-001, area 27.
- **What it does:** Captured content is encrypted at rest like any other document, and the capture cache in the extension holds no content after a successful save.
- **Rules and edge cases:**
  1. Extension storage keeps only queued items and clears an item's body after the server confirms.
  2. The native share container clears after handoff.
  3. Temporary files from OCR and audio are deleted after processing within 60 seconds.
  4. A crash leaves at most one item body in the extension store, and it is cleared on next start after a successful save.
  5. No capture content is written to logs.
- **Data:** none beyond the queues.
- **API and events:** none.
- **UI:** no new screen; the privacy page in settings states the rules.
- **Repo placement:** `apps/extension/src/state.ts` (existing), `packages/core/src/capture/privacy.ts` (new), tests `apps/extension/tests/capture-privacy.test.ts` (new).
- **Dependencies:** area 27, CAP-004.
- **Acceptance:**
  - [ ] A saved item's body is cleared from extension storage.
  - [ ] Temporary OCR files are deleted within 60 seconds.
  - [ ] No content appears in logs.
  - [ ] The settings page states the rules.
- **Test plan:** storage inspection test, log inspection, manual.
- **Sources:** our design; the existing extension state module is verified code.
- **Baseline:** `[~]` `state.ts` exists; the clearing rules are `[ ]`.
- **Arabic and RTL:** the privacy page is translated.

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
- **Baseline:** `[ ]` no shared device handling exists.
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
- **Baseline:** `[~]` the catalog exists; the capture prompts are `[ ]`.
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
- **Baseline:** `[ ]` no abuse protection exists.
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
- **Baseline:** `[ ]` no capture diagnostics exist.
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
- **Baseline:** `[ ]` no QR path exists.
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
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** sizes use locale units and the message is translated.
