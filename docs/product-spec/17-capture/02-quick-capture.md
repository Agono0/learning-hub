# 17.2 Quick capture box

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap5-templates-clipping-capture-v2.md` section 10 (scoped notes on mobile capture) and `../research/apple-notes-inventory-05.md` (docs only). Nothing was run against another product.

### QCP-001 Global shortcut and sub-second save

- **Parent / sub-features:** QCP-000 quick capture. Children QCP-002 types, QCP-003 triage, QCP-004 crash safety.
- **What it does:** A global shortcut and a persistent button open a capture box that saves to the inbox in under one second, including while offline.
- **Rules and edge cases:**
  1. The box opens with the text field focused and the caret ready, in under 150 ms on desktop and 300 ms on a phone (proposal).
  2. Save writes to the local database first and shows "saved" immediately; the sync happens after.
  3. The shortcut is configurable and conflicts are reported (see DSK-004).
  4. Escape closes without saving and keeps the text as a draft on the next open.
  5. A save that fails locally keeps the text in the box and shows the reason; it never clears the field.
  6. The box never blocks on network and never shows a spinner before the text is safe.
- **Data:** `inbox_items(id, kind, body, payload, created_at, state)` in migration `040` (placeholder).
- **API and events:** local write then `POST /api/inbox`; event `capture.quick.saved`.
- **UI:** capture box 520 px wide on desktop, full sheet on phone, with a save button, a type line and a character count.
- **Repo placement:** `apps/web/app/capture/page.tsx` (new), core `packages/core/src/capture/quick.ts` (new), native shortcut `apps/native/src-tauri/src/shortcut.rs` (new), tests `packages/core/tests/quick-capture.test.ts` (new).
- **Dependencies:** DSK-004, area 12 offline.
- **Acceptance:**
  - [ ] The box opens focused within the budget.
  - [ ] Save succeeds with the network off.
  - [ ] Escape keeps the text as a draft.
  - [ ] A local failure keeps the text and shows a reason.
- **Test plan:** timing test, offline e2e, manual with the app closed.
- **Sources:** our design; quick capture as a separate surface is discussed in `../research/gap5-templates-clipping-capture-v2.md` section 10 as an idea.
- **Baseline:** `[ ]` no capture box exists.
- **Arabic and RTL:** the field follows content direction, the placeholder is translated, and the count uses locale numerals.

### QCP-002 Type detection across text, link, image, voice and file

- **Parent / sub-features:** QCP-001.
- **What it does:** The box accepts text, a URL, a photo, a voice note or a file, detects the type, shows the detection before saving, and lets the user override it.
- **Rules and edge cases:**
  1. A pasted URL becomes a link item with title fetched later; a pasted image from the clipboard becomes an image item.
  2. A URL that is also valid text stays text unless it is the only content.
  3. The type line is one row with a type chip the user can change.
  4. A file over the size limit is refused with the limit named before it is attached.
  5. A voice note starts recording only on an explicit press, never automatically.
  6. Detection runs locally with no network call.
- **Data:** `inbox_items.kind` enum `text|link|image|voice|file`.
- **API and events:** none new.
- **UI:** type chip row, attach button, record button with a timer.
- **Repo placement:** `packages/core/src/capture/detect.ts` (new), `apps/web/src/ui/CaptureBox.tsx` (new), tests `packages/core/tests/capture-detect.test.ts` (new).
- **Dependencies:** QCP-001, QCP-005.
- **Acceptance:**
  - [ ] A pasted URL becomes a link item.
  - [ ] A pasted image becomes an image item.
  - [ ] The type can be overridden before save.
  - [ ] Detection makes no network call.
- **Test plan:** unit over 15 paste fixtures, e2e paste test, manual on phone and desktop.
- **Sources:** our design.
- **Baseline:** `[ ]` no type detection exists.
- **Arabic and RTL:** an Arabic sentence with a URL keeps the text type; the chip label is translated.

### QCP-003 Inbox triage with a keyboard-only path

- **Parent / sub-features:** QCP-001.
- **What it does:** Inbox items are triaged later: move to a page, convert to a task, convert to a card, archive, or delete. The whole flow works from the keyboard.
- **Rules and edge cases:**
  1. The inbox lists newest first with a count and a filter by kind.
  2. `J` and `K` move between items, `Enter` opens, `E` archives, `Delete` deletes with an undo toast.
  3. Moving to a page uses the same destination picker as CLP-001.
  4. Converting to a task asks for a due date only when the user wants one.
  5. Archive is reversible for 30 days; delete is reversible until the trash is emptied.
  6. A batch selection supports archive and move for up to 100 items.
- **Data:** `inbox_items.state` enum `new|triaged|archived`.
- **API and events:** `PATCH /api/inbox/:id`, `POST /api/inbox/batch`; events `inbox.item.triaged`.
- **UI:** inbox list with a keyboard help bar and a detail pane.
- **Repo placement:** `apps/web/app/inbox/page.tsx` (new), core `packages/core/src/capture/triage.ts` (new), tests `apps/web/tests/inbox-triage.test.ts` (new).
- **Dependencies:** QCP-001, CLP-001.
- **Acceptance:**
  - [ ] The whole triage flow runs from the keyboard.
  - [ ] Delete shows an undo toast.
  - [ ] Batch actions work on 100 items.
  - [ ] Archive is reversible for 30 days.
- **Test plan:** keyboard e2e script, batch handler test, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no inbox exists.
- **Arabic and RTL:** the list mirrors, and shortcut letters stay Latin while labels are translated.

### QCP-004 Crash and reload safety for unsaved text

- **Parent / sub-features:** QCP-001.
- **What it does:** Text typed in the capture box survives a crash, a reload or a navigation, and is restored in the box with a notice.
- **Rules and edge cases:**
  1. The draft is written to local storage at most every 500 ms while typing.
  2. A restored draft is offered, never auto-saved to the inbox.
  3. A draft older than 7 days is dropped with no notice.
  4. Only one draft is kept per device; a new draft replaces the old one after a confirm.
  5. A restore that happens twice in a row keeps the newer text.
- **Data:** draft record in local storage with a timestamp.
- **API and events:** none.
- **UI:** restored draft state with a line "restored from your last session" and a clear action.
- **Repo placement:** `apps/web/src/lib/draft-store.ts` (new), `apps/web/src/ui/CaptureBox.tsx` (new), tests `apps/web/tests/draft-restore.test.ts` (new).
- **Dependencies:** QCP-001.
- **Acceptance:**
  - [ ] Text survives a reload.
  - [ ] A restored draft is not auto-saved.
  - [ ] A 7 day old draft is dropped.
  - [ ] A second restore keeps the newer text.
- **Test plan:** e2e reload test, unit on the expiry rule, manual crash simulation.
- **Sources:** our design.
- **Baseline:** `[ ]` no draft store exists.
- **Arabic and RTL:** the restored text keeps its direction and diacritics.

### QCP-005 Voice note recording and on-device transcription

- **Parent / sub-features:** QCP-002.
- **What it does:** A voice note is recorded locally, transcribed on device where the platform supports it, and saved with the audio. Cloud transcription is opt-in and states that audio leaves the device.
- **Rules and edge cases:**
  1. Recording shows elapsed time and a level meter, and stops at 10 minutes with the limit stated (proposal).
  2. On-device transcription is the default where available; otherwise the note saves audio only and offers transcription.
  3. A cloud transcription toggle names the provider and that audio is uploaded, and it is off by default.
  4. The transcript is editable and marked as machine made.
  5. Audio is stored in the same encrypted store as other attachments.
  6. A failed transcription keeps the audio and shows a retry.
- **Data:** `inbox_items` voice payload with `audio_ref`, `transcript`, `transcript_source`.
- **API and events:** `POST /api/capture/voice/transcribe` for the opt-in path; event `capture.voice.transcribed`.
- **UI:** record sheet, transcript editor, machine-made label.
- **Repo placement:** `packages/core/src/audio/index.ts` (existing), `apps/web/src/ui/VoiceCapture.tsx` (new), tests `packages/core/tests/voice-capture.test.ts` (new).
- **Dependencies:** QCP-002, area 11 privacy.
- **Acceptance:**
  - [ ] On-device transcription is used when available.
  - [ ] Cloud transcription is off by default and names the provider.
  - [ ] A failed transcription keeps the audio.
  - [ ] The transcript is marked machine made.
- **Test plan:** unit on the source decision, manual on Android and iOS, privacy review of the copy.
- **Sources:** our design; `packages/core/src/audio/index.ts` has speech grading and resampling helpers (verified) but no transcription.
- **Baseline:** `[~]` audio helpers exist; capture and transcription are `[ ]`.
- **Arabic and RTL:** Arabic transcription quality is `[unverified]` until tested; the transcript field follows content direction and keeps diacritics.

### QCP-006 Mixed direction input in the capture box

- **Parent / sub-features:** QCP-001, ARS-002.
- **What it does:** The capture box handles Arabic and Latin text in one field, with correct caret behavior and no direction switch when the keyboard changes.
- **Rules and edge cases:**
  1. The field direction comes from the first strong character, not from the keyboard or the interface language.
  2. Pasting a mixed block keeps each run's direction.
  3. The save action reads the text in logical order, so a pasted Arabic paragraph is stored once.
  4. A URL pasted into Arabic text stays an isolated LTR run.
  5. A test pastes five mixed fixtures and compares the stored text byte for byte.
- **Data:** none.
- **API and events:** none.
- **UI:** the capture box with a direction indicator that can be overridden per note.
- **Repo placement:** `apps/web/src/ui/CaptureBox.tsx` (new), `packages/core/src/text/bidi.ts` (new), tests `packages/core/tests/capture-bidi.test.ts` (new).
- **Dependencies:** QCP-001, ARS-002.
- **Acceptance:**
  - [ ] Five mixed fixtures store byte for byte.
  - [ ] The keyboard does not change field direction.
  - [ ] A pasted URL stays isolated.
  - [ ] The direction can be overridden.
- **Test plan:** unit fixture test, e2e paste test, manual on an Arabic keyboard.
- **Sources:** our design.
- **Baseline:** `[ ]` no bidi helper exists.
- **Arabic and RTL:** this entry is the capture side of the mixed direction rule.

### QCP-007 Capture from the lock screen and from a widget

- **Parent / sub-features:** QCP-001, MOB-007.
- **What it does:** A lock screen action and a home screen widget open the capture box with the field focused, so a thought is saved without unlocking into the app.
- **Rules and edge cases:**
  1. The lock screen action opens the box in a limited mode that can save text only, with no browsing of existing content.
  2. A widget tap opens the same box with a text field and a voice button.
  3. Text captured from the lock screen is saved to the inbox and the device returns to the lock screen after save.
  4. No inbox content is visible on the lock screen.
  5. A device without lock screen widget support hides the action, with no error.
- **Data:** none beyond the inbox item.
- **API and events:** native intent (new), same inbox route.
- **UI:** limited capture sheet, widget tap target.
- **Repo placement:** native `apps/native/src-tauri/src/share.rs` (new), `apps/web/app/capture/page.tsx` (new), tests `apps/web/tests/lock-capture.test.ts` (new).
- **Dependencies:** MOB-007, QCP-001.
- **Acceptance:**
  - [ ] The lock screen action saves text and returns to the lock screen.
  - [ ] No inbox content is shown while locked.
  - [ ] Unsupported devices hide the action.
  - [ ] The widget opens the box focused.
- **Test plan:** device test on Android and iOS, manual with the device locked.
- **Sources:** our design; platform support for lock screen actions is `[unverified]`.
- **Baseline:** `[ ]` no lock screen capture exists.
- **Arabic and RTL:** the limited sheet follows the device language and direction.

### QCP-008 Capture from a browser selection and from the address bar

- **Parent / sub-features:** QCP-001, CLP-001.
- **What it does:** Selected text on any page and the browser address bar can both save into the inbox without opening the popup.
- **Rules and edge cases:**
  1. The context menu entry "Save to Learning Hub" saves the selection with the page URL.
  2. An address bar keyword (`lh ` then text) saves text, and `lh ` then a URL saves a link.
  3. A selection over 5,000 characters is trimmed with the limit stated and the full text offered as an attachment (proposal).
  4. The save shows a small toast with an undo action for 5 seconds.
  5. The saved item records the source URL and the selection quote.
- **Data:** inbox item with `source_url` and `source_quote`.
- **API and events:** extension context menu and omnibox handlers (new), same inbox route.
- **UI:** toast with undo, inbox item with a source line.
- **Repo placement:** `apps/extension/src/service-worker.ts` (existing), `apps/extension/src/capture.ts` (existing), tests `apps/extension/tests/selection-capture.test.ts` (new).
- **Dependencies:** CLP-001, QCP-003.
- **Acceptance:**
  - [ ] A context menu save creates an inbox item with the source URL.
  - [ ] The address bar keyword saves text and links.
  - [ ] The toast undo removes the item.
  - [ ] A long selection states the trim.
- **Test plan:** extension test with a stubbed page, manual on three sites, omnibox manual test.
- **Sources:** our design; the existing service worker and capture modules are verified code.
- **Baseline:** `[~]` extension modules exist; these entry points are `[ ]`.
- **Arabic and RTL:** a saved Arabic selection keeps its quote and direction.

### QCP-009 Offline capture and later enrichment

- **Parent / sub-features:** QCP-001, area 12.
- **What it does:** A capture made offline saves immediately with the minimum data and is enriched later (link title, page summary, image thumbnail) when the connection returns.
- **Rules and edge cases:**
  1. The item is marked `enrichment: pending` and shows the raw URL or file name.
  2. Enrichment runs once and updates the item in place without changing its id.
  3. An enrichment failure keeps the raw item and retries at most twice.
  4. A user edit during enrichment wins over the enriched value.
  5. Enrichment never changes the body text the user typed.
- **Data:** `inbox_items.enrichment` enum `none|pending|done|failed`.
- **API and events:** worker job `enrich-inbox-item`; event `inbox.enriched`.
- **UI:** pending line on the item and a quiet update when done.
- **Repo placement:** `apps/worker/src/` (existing) new job, core `packages/core/src/capture/enrich.ts` (new), tests `packages/core/tests/enrich.test.ts` (new).
- **Dependencies:** QCP-001, CLP-005.
- **Acceptance:**
  - [ ] An offline capture shows the raw value first.
  - [ ] Enrichment updates in place.
  - [ ] A user edit wins.
  - [ ] Two failures stop retrying.
- **Test plan:** worker test with fixtures, e2e offline then online, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no enrichment job exists.
- **Arabic and RTL:** a fetched Arabic page title is stored and rendered with its own direction.

### QCP-010 Capture rate limits and storage guards

- **Parent / sub-features:** QCP-001.
- **What it does:** Capture has generous limits that protect the device and the account: a per-minute burst limit, a per-day item limit and a storage floor check.
- **Rules and edge cases:**
  1. Burst limit is 30 items per minute per device (proposal); the 31st shows a wait message and keeps the text.
  2. Daily limit is 2,000 items (proposal) and a warning appears at 80 percent.
  3. When free storage is under 200 MB, capture allows text only and says why.
  4. A limit reached never discards text; it holds it in the box.
  5. Limits are per account, not per device, for the daily count.
- **Data:** counters in the local database and a server-side count per day.
- **API and events:** 429 response with a retry time; event `capture.throttled`.
- **UI:** wait message with the remaining seconds, storage warning banner.
- **Repo placement:** `packages/core/src/capture/limits.ts` (new), tests `packages/core/tests/capture-limits.test.ts` (new).
- **Dependencies:** QCP-001.
- **Acceptance:**
  - [ ] The 31st item in a minute shows a wait message and keeps the text.
  - [ ] A warning appears at 80 percent of the daily limit.
  - [ ] Text-only mode starts under 200 MB free.
  - [ ] The daily count is per account.
- **Test plan:** unit on the limiter, handler test for 429, manual storage test.
- **Sources:** our design; numbers are proposals.
- **Baseline:** `[ ]` no capture limits exist.
- **Arabic and RTL:** the wait message uses locale numerals and the banner is translated.

### QCP-011 Inbox digest and zero state

- **Parent / sub-features:** QCP-003.
- **What it does:** The inbox shows a short digest of untriaged items grouped by kind and age, and a zero state that offers the capture box instead of an empty list.
- **Rules and edge cases:**
  1. The digest shows counts by kind and the oldest item age.
  2. Items older than 14 days are grouped under "older" and are not deleted automatically.
  3. The zero state has one primary action, capture, and a secondary link to the clipper install.
  4. The digest is a summary line, not a chart.
  5. A screen reader reads the digest as one sentence.
- **Data:** none; derived.
- **API and events:** none.
- **UI:** digest header and zero state illustration.
- **Repo placement:** `apps/web/app/inbox/page.tsx` (new), tests `apps/web/tests/inbox-digest.test.ts` (new).
- **Dependencies:** QCP-003, A11-007.
- **Acceptance:**
  - [ ] The digest counts match the list.
  - [ ] Nothing is auto-deleted after 14 days.
  - [ ] The zero state offers capture first.
  - [ ] The digest reads as one sentence.
- **Test plan:** unit on the digest builder, manual with a screen reader, visual check of the zero state.
- **Sources:** our design.
- **Baseline:** `[ ]` no inbox UI exists.
- **Arabic and RTL:** the digest sentence is translated with correct Arabic plural forms from area 13.

### QCP-012 Capture undo and trash interaction

- **Parent / sub-features:** QCP-003, area 12.
- **What it does:** Every destructive capture action is reversible: a delete goes to the trash, an archive can be undone, and a merge into a page can be split back within the undo window.
- **Rules and edge cases:**
  1. The undo toast lasts 5 seconds and stops the action if pressed.
  2. After the toast, a delete lives in the trash for 30 days with the same rules as area 12.
  3. Archiving is undoable from the toast and from the archive view at any time.
  4. Merging an item into a page can be undone for 10 minutes (proposal), restoring the inbox item and removing the appended blocks.
  5. Undo of a merge never removes blocks the user edited after the merge; those stay and the item is restored as a copy with a note.
- **Data:** trash and undo entries through the existing modules in `packages/core/src/tasks/`.
- **API and events:** `POST /api/inbox/:id/undo`; events `inbox.item.restored`.
- **UI:** toast with undo, trash view, archive view.
- **Repo placement:** `packages/core/src/tasks/trash.ts` (existing, verify), `packages/core/src/tasks/undo.ts` (existing, verify), `apps/web/app/inbox/page.tsx` (new), tests `packages/core/tests/inbox-undo.test.ts` (new).
- **Dependencies:** QCP-003, area 12.
- **Acceptance:**
  - [ ] The toast undo stops the action within 5 seconds.
  - [ ] A deleted item is in the trash for 30 days.
  - [ ] A merge undo restores the item.
  - [ ] Edited blocks are not removed by an undo.
- **Test plan:** unit on the undo window, e2e of delete and restore, manual merge undo.
- **Sources:** our design; existing trash and undo modules are verified code.
- **Baseline:** `[~]` trash and undo modules exist; the inbox uses them nowhere yet.
- **Arabic and RTL:** toast text is translated and the undo action sits on the reading side.
