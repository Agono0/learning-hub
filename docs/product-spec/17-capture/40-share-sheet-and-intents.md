# 17.40 Share sheet and app intents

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
- **What it does:** Sharing a note, quote or citation uses the system sheet with plain text and a file option.
- **Rules and edge cases:**
  1. Plain text first.
  2. File export optional.
  3. Citation formatting from CIT-001.
  4. No private tags included.
  5. Preview before sharing.
  6. Cancel safe.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/share-out.ts` (new), tests `packages/core/tests/share-out.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-006 Shared item errors and recovery
- **Parent / sub-features:** SNB-001.
- **What it does:** Failed shares stay in a retry list.
- **Rules and edge cases:**
  1. Reason in text.
  2. Retry and delete.
  3. Persist across restarts.
  4. Size and type reasons.
  5. No silent loss.
  6. Count in badge.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** FDV-006
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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

