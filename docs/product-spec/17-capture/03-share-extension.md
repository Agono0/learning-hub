# 17.3 Share extension and OS integration

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The mobile share target is not built. Platform behavior for share extensions is `[unverified]` until read in primary docs. Research: `../research/gap5-templates-clipping-capture-v2.md` section 10 (scoped mobile capture notes).

### SHR-001 Receiving shared content from any app

- **Parent / sub-features:** SHR-000 share target. Children SHR-002 one tap save, SHR-003 handoff, SHR-004 unsupported source.
- **What it does:** The app appears in the system share sheet for text, links, images and files and saves the item to the inbox, with the destination optional.
- **Rules and edge cases:**
  1. A shared link saves URL plus title when the source provides a title, and the URL alone otherwise.
  2. A shared image saves the file plus a thumbnail; a shared file saves the file with its original name.
  3. A source that shares only plain text saves a text item and records the source app name when the OS provides it.
  4. The share sheet path asks for a destination only when the user taps "choose".
  5. A share that arrives with no usable payload shows a message and saves nothing.
  6. The extension declares the minimum MIME types and one text type.
- **Data:** `share_inbox(id, kind, payload, source_app, received_at, state)` in migration `040` (placeholder).
- **API and events:** native share intent (new), `POST /api/capture/share`; event `capture.shared`.
- **UI:** minimal share UI with a preview, a save button and a "choose destination" link.
- **Repo placement:** native `apps/native/src-tauri/src/share.rs` (new), handler `apps/web/src/server/handlers/capture/share/route.ts` (new), tests `apps/web/tests/share-receive.test.ts` (new).
- **Dependencies:** MOB-010, QCP-002.
- **Acceptance:**
  - [ ] Four payload kinds save with the right fields.
  - [ ] A title is saved when the source provides one.
  - [ ] An empty share saves nothing and shows a message.
  - [ ] The MIME list is minimal.
- **Test plan:** device test from 4 source apps, handler test with fixtures, manifest assertion.
- **Sources:** our design; share target behavior per platform is `[unverified]`.
- **Baseline:** `[ ]` no share target exists.
- **Arabic and RTL:** shared Arabic text is stored as typed and rendered with its direction; the source app name follows the device language.

### SHR-002 One tap save with an optional destination

- **Parent / sub-features:** SHR-001.
- **What it does:** The share sheet opens on a single screen with a save button. Choosing a destination is a second, optional step.
- **Rules and edge cases:**
  1. The default action saves to the inbox and dismisses the sheet.
  2. "Choose destination" opens the picker from CLP-001 without losing the payload.
  3. A remembered destination for the source app is offered as a chip, not applied automatically.
  4. The sheet shows what will be saved in one line, for example "Link, example.com".
  5. The sheet respects the keyboard and never covers the save button.
- **Data:** `share_memory(source_app, destination)` optional.
- **API and events:** none beyond the share route.
- **UI:** one screen, one primary button, one chip row.
- **Repo placement:** native share UI (new), `apps/web/app/share/page.tsx` (new), tests `apps/web/tests/share-one-tap.test.ts` (new).
- **Dependencies:** SHR-001, CLP-001.
- **Acceptance:**
  - [ ] Save dismisses the sheet and creates the item.
  - [ ] Choose destination keeps the payload.
  - [ ] The summary line is accurate.
  - [ ] The save button is never covered by the keyboard.
- **Test plan:** device test, UI test with the keyboard open, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no share UI exists.
- **Arabic and RTL:** the sheet mirrors and the summary line uses the item type name from the catalog.

### SHR-003 Handoff to the main app with bounded storage

- **Parent / sub-features:** SHR-001.
- **What it does:** The share extension writes the payload into a small shared container and hands off to the main app, so a share works when the app is closed and the extension process is short-lived.
- **Rules and edge cases:**
  1. The shared container holds at most 10 items and 20 MB (proposal); older items are dropped with a count on the next open.
  2. The main app reads and clears the container on launch, in order.
  3. A payload larger than the container limit is saved by reference to a temporary file, and the file is moved into the app's storage on launch.
  4. The handoff never blocks on the main app being installed.
  5. A failed handoff keeps the payload in the container for one more launch.
- **Data:** shared container index with item ids and byte sizes.
- **API and events:** none.
- **UI:** no new screen; the inbox shows the new items.
- **Repo placement:** native `apps/native/src-tauri/src/share.rs` (new), tests `apps/native/src-tauri/tests/share_handoff.rs` (new).
- **Dependencies:** SHR-001, MOB-003.
- **Acceptance:**
  - [ ] A share with the app closed arrives on next launch.
  - [ ] The container cap drops the oldest with a count.
  - [ ] A large payload moves from the temporary file.
  - [ ] A failed handoff retries once.
- **Test plan:** device test with the app killed, unit on the cap, manual with a 15 MB video share.
- **Sources:** our design; container size limits per platform are `[unverified]`.
- **Baseline:** `[ ]` no shared container exists.
- **Arabic and RTL:** no direction-specific behavior in the handoff.

### SHR-004 Unsupported source and empty payload

- **Parent / sub-features:** SHR-001.
- **What it does:** When a source app shares something the app cannot use, the user sees a clear message naming what was received and what is supported, and nothing is saved.
- **Rules and edge cases:**
  1. The message names the received type in plain words, for example "This app shared a contact".
  2. The sheet offers a "save as text" fallback only when the payload has text.
  3. No empty item is ever created.
  4. The failure is logged locally with the type, never with the payload content.
  5. A repeated unsupported type from the same app is remembered and the message is shorter.
- **Data:** none persisted except the local log.
- **API and events:** none.
- **UI:** message state with a close action.
- **Repo placement:** native share UI (new), tests `apps/web/tests/share-unsupported.test.ts` (new).
- **Dependencies:** SHR-001.
- **Acceptance:**
  - [ ] An unsupported type shows a named message.
  - [ ] No empty item is created.
  - [ ] The log holds no payload content.
  - [ ] A repeat from the same app shows the shorter message.
- **Test plan:** device test with 3 unsupported types, log inspection.
- **Sources:** our design.
- **Baseline:** `[ ]` no share path exists.
- **Arabic and RTL:** the message is translated and names the type in the device language.

### SHR-005 Desktop drop target on the window and the tray

- **Parent / sub-features:** SHR-001, DSK-005.
- **What it does:** Dragging a file or a link onto the desktop window or the tray icon captures it with the same rules as the mobile share sheet.
- **Rules and edge cases:**
  1. A drop on the tray icon opens the capture window with the payload attached.
  2. A drop on the window uses the drop router from DSK-005.
  3. A dropped link becomes a link item; a dropped text selection becomes a text item.
  4. The tray drop works while the main window is hidden.
  5. A drop while the app is starting is queued, not lost.
- **Data:** none beyond the inbox item.
- **API and events:** native drag and tray events, same share route.
- **UI:** tray highlight on drag over, drop overlay on the window.
- **Repo placement:** native `apps/native/src-tauri/src/tray.rs` (new), `apps/native/src-tauri/src/dragdrop.rs` (new), tests `apps/native/src-tauri/tests/tray_drop.rs` (new).
- **Dependencies:** DSK-003, DSK-005.
- **Acceptance:**
  - [ ] A tray drop opens the capture window with the payload.
  - [ ] A window drop uses the drop router.
  - [ ] A drop during start is queued.
  - [ ] The tray highlights on drag over.
- **Test plan:** manual on three desktop platforms, unit on the queue.
- **Sources:** our design.
- **Baseline:** `[ ]` no tray or drop target exists.
- **Arabic and RTL:** the capture window follows the app locale and direction.

### SHR-006 Shared text with mixed Arabic and Latin content

- **Parent / sub-features:** SHR-001, ARB-002.
- **What it does:** Text shared from another app keeps its exact characters, direction runs and diacritics, and is stored as received.
- **Rules and edge cases:**
  1. The payload is stored as a UTF-8 string with no normalization beyond line ending conversion.
  2. Diacritics and tatweel are preserved.
  3. Direction runs are preserved and re-rendered by the bidi rules, not rewritten.
  4. A shared text with a trailing URL keeps the URL as part of the text.
  5. A test compares five shared fixtures byte for byte.
- **Data:** none.
- **API and events:** none.
- **UI:** preview line showing the first 80 characters with correct direction.
- **Repo placement:** native share path (new), `packages/core/src/text/bidi.ts` (new), tests `packages/core/tests/share-text.test.ts` (new).
- **Dependencies:** SHR-001, ARB-002.
- **Acceptance:**
  - [ ] Five fixtures store byte for byte.
  - [ ] Diacritics survive.
  - [ ] The preview shows correct direction.
  - [ ] A trailing URL stays in the text.
- **Test plan:** unit fixture test, manual share from two apps.
- **Sources:** our design.
- **Baseline:** `[ ]` no share path exists.
- **Arabic and RTL:** this entry is the Arabic share rule.

### SHR-007 Share to a specific deck or course

- **Parent / sub-features:** SHR-002, area 10.
- **What it does:** A share can target a deck or a course lesson directly, so a link shared from a browser lands in the right study context in one step.
- **Rules and edge cases:**
  1. The destination chips include the last three decks and courses.
  2. Sharing into a deck creates a note attached to the deck, not a card, unless the user picks "make a card".
  3. A course lesson destination attaches the item as a resource with a title.
  4. A deck the user cannot write to is disabled with the reason.
  5. The choice is remembered per source app when the user picks the same target twice.
- **Data:** `share_memory(source_app, destination)` and deck attachment rows.
- **API and events:** `POST /api/capture/share` with `destination`; event `capture.shared.to_deck`.
- **UI:** chip row with three recent targets and a "more" entry.
- **Repo placement:** `apps/web/app/share/page.tsx` (new), core `packages/core/src/capture/destinations.ts` (new), tests `packages/core/tests/share-destination.test.ts` (new).
- **Dependencies:** SHR-002, CLP-001.
- **Acceptance:**
  - [ ] Three recent targets appear as chips.
  - [ ] A deck share creates a note, not a card, by default.
  - [ ] A read-only deck is disabled with a reason.
  - [ ] A repeated choice becomes the remembered default.
- **Test plan:** unit on the memory, manual from a browser share, handler test.
- **Sources:** our design.
- **Baseline:** `[ ]` no share destination exists.
- **Arabic and RTL:** deck names render with their own direction inside the chips.

### SHR-008 Share sheet performance and cold start

- **Parent / sub-features:** SHR-001, PRF-002.
- **What it does:** The share sheet opens in under a second from a cold process, because it loads a small view and the capture code, not the whole app.
- **Rules and edge cases:**
  1. Target (proposal): the sheet is interactive within 800 ms on a mid-range phone from a cold process.
  2. The sheet does not initialize the database, the sync engine or the theme engine beyond tokens.
  3. A share during app update is handled by the old version and delivered after update.
  4. The sheet loads in the device language without waiting for the account settings.
  5. A slow open over 1.5 s logs a trace id.
- **Data:** none.
- **API and events:** performance marks `share.sheet.begin` and `share.sheet.interactive`.
- **UI:** the sheet with a skeleton for the preview line only.
- **Repo placement:** native share UI (new), `apps/web/src/lib/perf-marks.ts` (new), tests `apps/native/src-tauri/tests/share_start.test.ts` (new).
- **Dependencies:** SHR-001, PRF-002.
- **Acceptance:**
  - [ ] The sheet opens within the budget from a cold process.
  - [ ] No database or sync initialization runs in the sheet.
  - [ ] A share during update is delivered after update.
  - [ ] A slow open logs a trace id.
- **Test plan:** device timing run of 5 cold shares, profiler check of initialization, manual update case.
- **Sources:** our design.
- **Baseline:** `[ ]` no share sheet exists.
- **Arabic and RTL:** the device language is used before account settings load, so an Arabic device shows Arabic immediately.

### SHR-009 Share payload privacy on the lock screen and in notifications

- **Parent / sub-features:** SHR-001, MOB-011.
- **What it does:** A share that is queued or fails never shows its content in a notification or on the lock screen, only a neutral line.
- **Rules and edge cases:**
  1. The notification says "1 item waiting to save" with no title or text.
  2. A failed share notification names the reason only.
  3. The lock screen shows no thumbnails from shared images.
  4. Tapping the notification opens the inbox with the item selected.
  5. The privacy setting for lock screen content applies to share notifications too.
- **Data:** none.
- **API and events:** notification payload builder.
- **UI:** neutral notification, inbox selection state.
- **Repo placement:** `packages/core/src/notification-center/` (existing, verify), tests `packages/core/tests/share-notification.test.ts` (new).
- **Dependencies:** MOB-011, SHR-003.
- **Acceptance:**
  - [ ] The notification contains no content.
  - [ ] No thumbnail appears on the lock screen.
  - [ ] Tapping selects the item.
  - [ ] The lock screen setting applies.
- **Test plan:** unit on the payload builder, manual on a locked device.
- **Sources:** our design.
- **Baseline:** `[ ]` no share notification exists.
- **Arabic and RTL:** the neutral line is translated.

### SHR-010 Share failure recovery and retry budget

- **Parent / sub-features:** SHR-003.
- **What it does:** A share that fails to save is retried on a budget, then surfaced in the inbox with a retry action, and the payload is never silently dropped.
- **Rules and edge cases:**
  1. Three automatic retries with 2, 8 and 30 second delays (proposal).
  2. After three failures the item shows in the inbox with state `failed` and the reason.
  3. A failed item keeps its payload for 7 days, then is deleted with one notice.
  4. Retry is manual after the budget and never duplicates an item that already saved.
  5. A failure caused by the size limit is not retried, only explained.
- **Data:** `share_inbox.state` enum `pending|saved|failed`.
- **API and events:** event `capture.share.failed`.
- **UI:** failed item row with a retry button and the reason.
- **Repo placement:** `apps/web/app/inbox/page.tsx` (new), core `packages/core/src/capture/retry.ts` (new), tests `packages/core/tests/share-retry.test.ts` (new).
- **Dependencies:** SHR-003, QCP-003.
- **Acceptance:**
  - [ ] Three retries run with the stated delays.
  - [ ] A failed item shows with its reason.
  - [ ] A size failure is not retried.
  - [ ] A manual retry never duplicates a saved item.
- **Test plan:** unit with a fake clock, handler test for duplicate protection, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no share retry exists.
- **Arabic and RTL:** the reason text is translated and the retry button sits on the reading side.
