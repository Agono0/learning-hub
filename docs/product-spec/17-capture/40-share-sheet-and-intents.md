# 17.40 Share sheet and app intents

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/arena-share.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover receiving shares, share targets, app intents and quick actions on mobile and desktop. Core capture is 17.1 to 17.16.

### SNB-001 Receive from the system share sheet

- **Parent / sub-features:** SNB-000 share intake. Children SNB-002 to SNB-008.
- **What it does:** The app appears in the share sheet for text, links, images, PDFs and audio.
- **Rules and edge cases:**
  1. Types are listed in the manifest.
  2. A confirm screen shows the item and destination.
  3. Large files copy in the background.
  4. Unknown types are refused with a message.
  5. Result is a capture with source share.
  6. Works signed out by queueing.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/receive.ts` (new), tests `packages/core/tests/receive.test.ts` (new)
- **Dependencies:** CHR-002
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-002 Share target choose course and tags

- **Parent / sub-features:** SNB-001.
- **What it does:** The share confirm screen lets the user pick course and tags quickly.
- **Rules and edge cases:**
  1. Last used choice preselected.
  2. One tap to save.
  3. Search to change.
  4. New tag inline.
  5. Inbox is the default.
  6. Keyboard reachable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/choose.ts` (new), tests `packages/core/tests/choose.test.ts` (new)
- **Dependencies:** SNB-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-003 Multiple items in one share

- **Parent / sub-features:** SNB-001.
- **What it does:** Sharing several items makes one capture each and one batch result.
- **Rules and edge cases:**
  1. Per item status.
  2. One undo for the batch.
  3. Failures listed.
  4. Order preserved.
  5. Cap of 50 items (proposal).
  6. Progress shown.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/multi.ts` (new), tests `packages/core/tests/multi.test.ts` (new)
- **Dependencies:** SNB-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-004 Quick actions and app intents

- **Parent / sub-features:** SNB-001.
- **What it does:** Home screen quick actions start a text, photo or voice capture.
- **Rules and edge cases:**
  1. Three actions.
  2. Names localized.
  3. Open directly to the capture.
  4. Works when locked only for voice if allowed.
  5. Disabled when signed out with a note.
  6. Tested on iOS and Android.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/quick.ts` (new), tests `packages/core/tests/quick.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-005 Share out from the app

- **Parent / sub-features:** SNB-001.
- **What it does:** Share out of the app: the only share-out today is the Arena run summary copied to the clipboard as plain text. A note, quote or citation share follows the same pattern first (copy text), then the system sheet where the browser supports it.
- **Rules and edge cases:**
  1. Verified pattern: `formatRunShareText(run)` is pure and local, builds text from the player's numbers only, and says 'Self-reported practice log.' It includes no id, deck name or card text. Share-out of notes uses the same rule: a pure formatter in core, no network.
  2. Verified: `CopyRunSummary` copies with `navigator.clipboard.writeText`, shows 'Copied' or 'Copy failed' and resets the label after 2500 ms. No code in `apps/web` calls `navigator.share`, so the system sheet is new (a grep of `apps/web/src` and `apps/web/app` found none).
  3. Rule: share text order is quote, then note, then citation line (CIT-001 format); plain text first, file export (Markdown) only as a second button.
  4. Rule: private tags (any tag the user marked private) and the source local file path are never in the text; a note with only private tags shows 'Nothing to share' and disables the button.
  5. Rule: a preview of the exact text shows before the action; the text can be edited in the preview and the edit is not saved back.
  6. Rule: use the system sheet only when `navigator.share` exists and `navigator.canShare` is not false; otherwise copy. A user cancel (AbortError) is silent and is not an error.
  7. Rule: maximum shared text is 5000 characters; a longer note is cut at a sentence end with 'Cut for sharing' shown in the preview (proposal).
  8. Rule: the state is text ('Copied', 'Copy failed', 'Shared'), reset after 2500 ms as in the verified button.
- **Data:** Share payload `{title, text, kind: 'note'|'quote'|'citation', truncated: boolean}`; nothing stored.
- **API and events:** Pure `formatShareText(input): ShareText` (new); events `share.out {kind, method: 'copy'|'system'|'file', ok}` with no text.
- **UI:** Share button on note, quote and citation rows; preview sheet with editable text, Copy, Share (when supported), Save as file; one live status line.
- **Repo placement:** `packages/core/src/intake/share-out.ts` (new), tests `packages/core/tests/share-out.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Copy shows 'Copied' then resets after 2500 ms.
  - [ ] Text over 5000 characters is cut at a sentence end and the preview says so.
  - [ ] A note with only private tags cannot be shared.
  - [ ] Cancelling the system sheet shows no error.
  - [ ] The output never contains a private tag or file path.
  - [ ] Copy, preview and send work by keyboard.
- **Test plan:** Tests (new, `packages/core/tests/share-out.test.ts` and a component test): `quote_note_citation_order`, `private_tag_excluded`, `only_private_tags_disabled`, `file_path_never_included`, `5001_chars_cut_at_sentence`, `abort_error_silent`, `no_navigator_share_falls_back_to_copy`, `clipboard_reject_shows_copy_failed`, `status_resets_2500ms` (fake timers), `event_has_no_text`. Existing model: the 6 formatter cases in `arena-share.test.ts` (recap, boss and defeat, one crit, optional lines, accuracy clamp, no ids).
- **Sources:** `apps/web/public/manifest.webmanifest`, `apps/web/src/components/arena/CopyRunSummary.tsx`, `packages/core/src/arena/share.ts` and `packages/core/tests/arena-share.test.ts` (read).
- **Baseline:** `[~]` the pure formatter pattern and a clipboard button exist for Arena runs (verified); `navigator.share` is not used anywhere in `apps/web` (grep); note, quote and citation share-out is `[ ]`.
- **Arabic and RTL:** Shared text keeps its own direction; join with a newline, not a middle dot, in Arabic output (the verified Arena text uses a middle dot).

### SNB-006 Shared item errors and recovery

- **Parent / sub-features:** SNB-001.
- **What it does:** Shared items that fail to land must stay visible and recoverable. The share target itself does not exist yet, so this entry sets the failure list the target needs.
- **Rules and edge cases:**
  1. Verified: `manifest.webmanifest` has `start_url` '/', `scope` '/', `display` standalone and 3 icons, and no `share_target` member, so the installed app cannot receive a share today.
  2. Verified in `apps/web/public/sw.js` (read earlier): non GET calls are not cached and there is no outbox, so a share posted while offline is lost unless the app stores it first.
  3. Rule: the receiving page stores the shared payload locally before any network call (OFL rows), so a crash or offline state keeps it.
  4. Rule: each failed item keeps `{reason, at, tries}`; reasons are fixed codes: `too_large`, `unsupported_type`, `offline`, `server_error`, `blocked_url`, each with one plain sentence.
  5. Rule: limits come from the real routes: article text 5242880 bytes, import file 10 MB for txt and json, 50 MB for apkg (verified in the ingest and import routes); a share over the limit gets `too_large` and is not retried automatically.
  6. Rule: `offline` and `server_error` retry with the verified `RETRY_BASE_MS` 800 doubling up to `RETRY_CAP_MS` 15000, at most 2 automatic retries (`RETRY_MAX_ATTEMPTS`), then wait for the user.
  7. Rule: Retry and Delete are per item; Delete asks nothing but offers Undo for 8 seconds (proposal).
  8. Rule: the badge on the inbox shows the failed count, capped at '9+', and the list is in text, never color alone.
  9. Rule: failed items persist across restart and are never deleted by the app itself.
- **Data:** Failed item `{id, kind, payloadRef, reason, tries, firstFailedAt, lastTriedAt}` in local storage; reasons enumerated above.
- **API and events:** Pure `classifyShareFailure(err|status): reason` (new, reuses the 8 core error codes); events `share.failed {reason}`, `share.retry`, `share.deleted`.
- **UI:** Inbox section 'Could not save (3)' with the reason sentence, Retry, Delete, and an Undo toast.
- **Repo placement:** `packages/core/src/intake/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** FDV-006
- **Acceptance:**
  - [ ] A 5242881 byte article is `too_large` with no auto retry.
  - [ ] An offline share is kept and retried after reconnect.
  - [ ] After 2 failed automatic retries the item waits for the user.
  - [ ] The badge shows '9+' for 12 failures.
  - [ ] A restart keeps every failed item.
  - [ ] Delete can be undone for 8 seconds.
- **Test plan:** Tests (new): `size_5242881_too_large`, `offline_kept_and_retried`, `two_auto_retries_then_wait` (fake timers, delays 800 and 1600), `badge_caps_9_plus`, `restart_keeps_items`, `delete_undo_8s`, `blocked_url_code`, `reason_has_text_not_color`, `status_413_maps_too_large`, `status_502_maps_server_error`.
- **Sources:** `apps/web/public/manifest.webmanifest`, `apps/web/public/sw.js`, `packages/core/src/errors/index.ts` and the ingest and import routes (read).
- **Baseline:** `[ ]` no share target, failure list or outbox exists (manifest and `sw.js` read); the error codes, retry constants and size limits it reuses exist.
- **Arabic and RTL:** Reason sentences exist in Arabic; the badge uses Arabic-Indic digits when that setting is on.

### SNB-007 Desktop drag and drop and protocol links

- **Parent / sub-features:** SNB-001.
- **What it does:** Desktop accepts dropped files and links using a custom protocol for capture.
- **Rules and edge cases:**
  1. Protocol name proposal only.
  2. Links confirm before acting.
  3. No action without a prompt.
  4. Dropped files go through the same checks.
  5. Logged as capture events.
  6. Disabled option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/desktop.ts` (new), tests `packages/core/tests/desktop.test.ts` (new)
- **Dependencies:** DSK-004
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-008 Share intake tests

- **Parent / sub-features:** SNB-001.
- **What it does:** Named tests for share intake of six content types, batches, error paths and the signed out queue, with fixtures and expected captures.
- **Rules and edge cases:**
  1. Six fixtures: plain text 'hello', a link 'https://example.org/a', a JPEG of 2 MB, a PDF of 5 MB, an M4A audio of 3 MB, and a share of text plus link together.
  2. Case: each fixture produces exactly one capture with `source: 'share'` and the right type (`text`, `link`, `image`, `pdf`, `audio`, `text+link`); the text plus link capture keeps both fields.
  3. Batch case: sharing 5 images at once produces 5 captures in the order received and one summary 'Saved 5 items'; if image 3 fails the other 4 still save and the summary says 'Saved 4 of 5, 1 failed'.
  4. Error cases: an unknown type (`application/x-msdownload`) is refused with 'This type is not supported' and no capture is created; a 0 byte file is refused with 'The file is empty'; a file over 50 MB (proposal limit) is refused with the size in the message.
  5. Large file case: a 40 MB video copy runs in the background; closing the share screen does not cancel it; the capture shows 'Copying' until done.
  6. Signed out case: with no session, the capture is queued with a `client_id` and sent after sign in; the queue holds 200 items (proposal) and refuses the 201st with a message.
  7. Idempotency: the same share delivered twice by the system within 2 seconds creates one capture (same `client_id`).
  8. Manual device checks: one Android phone and one iPhone share one item of each type from the system gallery, files app and a browser.
- **Data:** Fixtures directory with 6 sample files and 3 bad files (unknown type, empty, 51 MB generated on the fly).
- **API and events:** Functions under test: `classifyShare(items)`, `ingestShare(items, session, queue)`.
- **UI:** Render tests: the confirm screen shows type, name and size, and the summary text; error messages are in a polite live region.
- **Repo placement:** `packages/core/src/intake/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SNB-001
- **Acceptance:**
  - [ ] Six fixtures give six correct captures.
  - [ ] A failure on item 3 of 5 saves 4 and reports 1 failed.
  - [ ] The three bad files are refused with their messages.
  - [ ] Closing the screen does not cancel a background copy.
  - [ ] The same share twice in 2 seconds gives one capture.
  - [ ] The 201st queued item is refused.
- **Test plan:** Vitest `packages/core/tests/share-intake.test.ts`: `text_fixture_one_capture`, `link_fixture`, `text_plus_link_keeps_both`, `image_pdf_audio_fixtures`, `batch_of_5_order_and_summary`, `batch_item3_fails_4_saved`, `unknown_type_refused`, `empty_file_refused`, `over_50mb_refused`, `signed_out_queued_then_sent`, `queue_201_refused`, `duplicate_delivery_one_capture`.
- **Sources:** our design
- **Baseline:** `[ ]` share intake does not exist; the capture payload builders it feeds are in `apps/extension/src/capture.ts` (read) and the quick capture table in `packages/db/src/repos/power-tools.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
