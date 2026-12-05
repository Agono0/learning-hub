# 17.3 Share extension and OS integration

**Status:** reachable - `apps/web/app/capture/share-target/route.ts` exists and the import graph reaches it; `apps/web/tests/capture-share-target-route.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[x]` the four payload kinds and the field each keeps, the title cut at 300 characters, the source app name, the minimal MIME list and the empty payload refusal are in `packages/core/src/capture/share-payload.ts`, covered by `packages/core/tests/share-extension.test.ts`; the web POST share target is built (`apps/web/app/capture/share-target/route.ts`, multipart with a file, 303 to `/capture/share?handoff=<id>`, 25 MB refusal named; the manifest points at it) and the native share target is `[ ]` because the tauri static target drops `route.ts`.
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
- **Baseline:** `[x]` save dismissing the sheet, choosing a destination keeping the payload, the remembered chip offered and never applied, the keyboard raising the save button and the one line preview are in `packages/core/src/capture/share-sheet.ts`, covered by `packages/core/tests/share-extension.test.ts`; the screen itself is `[ ]`.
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
- **Baseline:** `[x]` the ten item and 20 MB caps with the dropped count, the ordered read that clears in one step, the by reference path for an oversize payload and its move on launch, and the rule that the handoff never blocks on the main app are in `packages/core/src/capture/share-handoff.ts`, covered by `packages/core/tests/share-extension.test.ts`; the platform container is `[ ]`.
- **Arabic and RTL:** no direction-specific behavior in the handoff.

### SHR-004 Unsupported source and empty payload

- **Parent / sub-features:** SHR-001.
- **What it does:** What each real capture path does today with an empty or unusable payload. There is no mobile share sheet in the repo; the extension, the HUD form and the command line each handle bad input differently, and the share sheet must follow one rule across all of them.
- **Rules and edge cases:**
  1. Observed (extension card capture): a selection of only white space (`'   \n\t '`) returns no request, and so does an undefined selection; no card is made and, by reading the sender code, the caller gets `null` with no reason, so the user is shown nothing (the service worker that would show a message was not read, unverified).
  2. Observed (extension card capture): the front is the selection with all white space runs collapsed to one space and cut at 1000 UTF-16 units; 1001 characters give 1000; a selection of 999 letters followed by two emoji gives a front of 1000 units, which ends in half of the first emoji (a lone surrogate, derived from the observed length), so the card front can end in a broken character.
  3. Observed (extension reader save): the builder returns no request for `ftp://`, `chrome://`, `file://`, `javascript:` and an empty address; it accepts `HTTPS://a.com` in upper case; a blank title is left out of the request and a title over 300 characters is cut to 300.
  4. Observed: the deck picker skips ids that are 0 or not numbers (`{id:'3'}` is skipped) and returns null for an empty list or a null payload, so with no deck the card capture does not run and nothing tells the user why (by reading).
  5. Verified (HUD route): the capture schema takes `text` as a string of at least 1 character, so a text made only of spaces passes the route and is stored as an empty looking capture (by reading the schema, not run); the HUD form trims before sending and returns without sending when the trimmed text is blank, so only another client could create such a row.
  6. Verified (HUD form): when the request fails the form shows nothing and keeps the text; it also does not check the address field, and a malformed address makes the route answer a validation error that the form does not show.
  7. Verified (command line): `capture` with only white space prints a usage line and exits with code 1, and otherwise writes an idea (not a quick capture) with the title cut at 120 characters by `slice` (which can split an emoji) and the content as typed, untrimmed.
  8. Verified: the command line writes to the ideas table (stage seed) while the HUD and the extension's capture routes write quick captures; the inbox page on main reads quick captures only and says that captures from the command line show up in New, so a command line capture never appears there (by reading both files, not run). A share sheet must write to the same table as the inbox reads.
  9. Rule: one shared check for every path, in core: trim, then refuse when empty; the share sheet never calls the save when the result is empty.
  10. Rule: an unusable payload shows a message that names the received kind ('This app shared a contact') and what is supported (text, a web address, a note), with a 'save as text' button only when text exists; the HUD, the extension and the command line show their own version of the same message (the command line prints it on stderr with exit code 1).
  11. Rule: cuts for display or storage are made on whole characters (code points), never inside a surrogate pair; the 1000 and 120 limits stay and the cut adds no mark.
  12. Rule: a failed request keeps the payload, shows the reason (no backend, no deck, validation error) and a Retry button; a kept payload is held in memory only and is cleared on close.
  13. Rule: the local log of unsupported shares stores the kind, the app identifier and a time, never the payload, and keeps at most 50 entries.
- **Data:** Local log entry (proposal): `{kind, source_app, at}`, 50 entries at most; nothing is written to the capture table for an unusable payload.
- **API and events:** Proposed pure core function `checkSharePayload(payload)` returning `{ok:true, text, url}` or `{ok:false, receivedKind, canSaveAsText}`; the existing builders keep their null return and the caller maps it to a message.
- **UI:** A message state with the named kind, the supported list, an optional save as text button and a close action; an error state with Retry for failures.
- **Repo placement:** native share UI (new), tests `apps/web/tests/share-unsupported.test.ts` (new).
- **Dependencies:** SHR-001.
- **Acceptance:**
  - [ ] A white space only selection creates no card and the user sees a message.
  - [ ] A text of 3 spaces sent to the capture route is refused (today it is accepted).
  - [ ] A 999 letter plus two emoji selection gives a front with no lone surrogate.
  - [ ] `chrome://settings` is refused with a message naming the unsupported address type.
  - [ ] A command line capture appears in the inbox New tab, or the command's output names the other place it went.
  - [ ] A failed HUD capture shows its reason and keeps the text.
- **Test plan:** Tests (core and extension; the extension has a capture test file whose cases were not read): `blank_selection_returns_null`, `undefined_selection_returns_null`, `front_cut_at_1000_units`, `front_never_ends_in_lone_surrogate` (fails today), `reader_refuses_ftp_chrome_file_javascript_empty`, `reader_accepts_upper_case_scheme`, `reader_title_cut_300_blank_left_out`, `pick_deck_skips_zero_and_string_ids`, `pick_deck_null_when_no_decks`, `hud_route_refuses_whitespace_only_text` (fails today), `hud_form_shows_error_on_failure` (fails today), `cli_blank_text_usage_exit_1`, `cli_title_cut_never_splits_emoji` (fails today), `cli_capture_visible_in_inbox_new_tab` (fails today), `unsupported_message_names_kind`, `save_as_text_only_with_text`, `log_holds_no_payload`, `log_capped_at_50`.
- **Sources:** `apps/extension/src/capture.ts` (115 lines; the builders `buildCardCreate`, `buildReaderIngest`, `pickDeckId`, `sendToFirst`, run as a copy here with Node 22 type stripping, not the repo runner, so the quoted results are observed), `apps/web/src/server/handlers/hud/capture/route.ts` (the capture schema, read), `apps/web/src/components/QuickHudModal.tsx` (the HUD form, read) and `apps/cli/src/commands/capture.ts` (read; on this branch and on main it is the same file); there is no mobile share sheet code in `apps/native` (a Tauri shell folder only).
- **Baseline:** `[~]` the extension builders refuse blank selections and non http addresses (read and run) and the command line refuses blank text; the shared check with a named message, the safe cut at the card front and at the 300 character title, the unsupported scheme list and the size refusal are now in `packages/core/src/capture/share-refusal.ts`, covered by `packages/core/tests/share-extension.test.ts`, and the lone surrogate defect at the card cut is fixed there by cutting before a surrogate pair; the route's whitespace check, the HUD error display, the local log and the command line writing to the inbox table are `[ ]`.
- **Arabic and RTL:** Messages name the received kind in the device language; the cut rule works on code points, and Arabic text without combining marks is unaffected, while a mark after the cut would be separated (needs a grapheme based cut, unverified).

### SHR-005 Desktop drop target on the window and the tray

- **Parent / sub-features:** SHR-001, DSK-005.
- **What it does:** Desktop drop target on the window and the tray. Correction from reading `lib.rs`: a tray icon does exist (the old baseline line said none). It has a menu of five items and a left click that shows the main window, but no drop handling. A drop onto the tray icon is not something the tray API in use reports, so the tray drop is a stretch goal; the window drop is the real path.
- **Rules and edge cases:**
  1. Verified: the tray menu items are `open` (Open Learning HUB), `hud` (Quick-HUD with the shortcut Ctrl+Shift+Space in its label), `reviews` (Today's Reviews), `focus` (Quick Focus) and `quit`; each of the first four shows, unminimizes and focuses the window `main` first, then `hud` sends a `toggle-quick-hud` browser event and `reviews` and `focus` set the address to `/review` or `/focus` through script.
  2. Verified: the left click (button up) on the icon shows and focuses the window; the menu opens on right click only (`show_menu_on_left_click(false)`).
  3. Verified: closing the window is cancelled and the window is hidden instead (close to tray), so the app keeps running; `quit` calls `exit(0)`; this means the tray is the only way back to a hidden window, and a drop while hidden has nothing to land on except through the tray.
  4. Verified: the menu label strings are plain English literals in Rust, not translated (relevant to Arabic below); the `reviews` and `focus` routes are set without a trailing slash although the web build uses trailing slashes, so a redirect may happen (unverified, not run).
  5. Rule v1: add a fifth menu item `capture_clipboard` ('Capture from clipboard') that shows the window and creates an inbox item from the clipboard text or file path list; this is the tray route that works on all desktops and needs no drop support.
  6. Rule v1: the window drop is enabled in the Tauri window config and the web layer routes it by the drop router of DSK-005: a link text becomes a link item, a plain text becomes a text item, files go through the import limits of the reading folder (18/27), at most 20 files per drop, anything else is refused with a named reason.
  7. Rule v1: a drop that arrives before the web layer has loaded is held in a queue of at most 20 payloads in the shell and sent after the page signals ready; a queue older than 60 seconds is dropped with a notice.
  8. Rule v2 (only if the platform tray reports drops, verify first): the tray icon highlights on drag over and a drop shows the window with the payload attached; this is not promised.
- **Data:** Inbox item fields as in SHR-001; a shell side queue of payloads `{ kind, text?, paths?, at }` in memory only (not persisted, lost on quit; stated to the learner).
- **API and events:** Native events: `drag-drop` on the window (to verify against the Tauri version in `Cargo.lock`), tray menu event `capture_clipboard`; the same share route as SHR-001.
- **UI:** A drop overlay on the window ('Drop to save'), a fifth tray menu item, and a notice when a queued drop expired or a file was refused.
- **Repo placement:** native `apps/native/src-tauri/src/tray.rs` (new), `apps/native/src-tauri/src/dragdrop.rs` (new), tests `apps/native/src-tauri/tests/tray_drop.rs` (new).
- **Dependencies:** DSK-003, DSK-005.
- **Acceptance:**
  - [ ] The tray menu has five items plus Quit, the new one in the second position after Open.
  - [ ] A text link dropped on the window creates a link item.
  - [ ] Twenty one files in one drop import 20 and name the refused one.
  - [ ] A drop sent 2 seconds before the page is ready is kept and imported once the page is ready.
  - [ ] The 'Capture from clipboard' item creates an inbox item from clipboard text.
  - [ ] The tray labels are shown in the app language.
- **Test plan:** Tests (shell and web): `tray_menu_has_four_items_plus_quit_today` (documents, by reading), `tray_menu_has_capture_clipboard` (fails today), `left_click_shows_window`, `close_hides_window_not_quit`, `link_drop_becomes_link_item`, `text_drop_becomes_text_item`, `drop_21_files_imports_20_and_names_one`, `drop_before_ready_is_queued_and_delivered_once`, `queue_expires_after_60s_with_notice`, `clipboard_item_creates_inbox_text` (manual on Windows), `tray_labels_translated` (fails today), `reviews_route_trailing_slash_redirect` (manual check; unverified).
- **Sources:** `apps/native/src-tauri/src/lib.rs` (lines 266 to 345: `setup_desktop_shell`, desktop only: five tray menu items, left click shows the window, close hides the window), `apps/native/src-tauri/tauri.conf.json` (one window labelled `main`, no drag drop setting, no deep link plugin) and `apps/web/public/manifest.webmanifest` (no `share_target` and no `shortcuts` member); all by reading, not run. The existing tray is not a drop target: Tauri's tray events used here are click events only, and whether the platform tray can receive a drop at all is unverified and not checked (on some desktops it cannot).
- **Baseline:** `[~]` a tray with a menu, a left click and close to tray exist (read); the clipboard capture item, the drop routing by payload kind, the twenty file limit and the twenty payload queue with the sixty second expiry are in `packages/core/src/capture/drop-target.ts`, covered by `packages/core/tests/share-extension.test.ts`; the tray menu item, the Tauri window drop configuration and the translated tray labels are `[ ]`; a tray drop stays unverified and is not promised.
- **Arabic and RTL:** The tray labels are literals in English today, so an Arabic user sees English labels; they move to translated strings read from the app language at start. The overlay and notices follow the app direction.

### SHR-006 Shared text with mixed Arabic and Latin content

- **Parent / sub-features:** SHR-001, ARS-002.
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
- **Dependencies:** SHR-001, ARS-002.
- **Acceptance:**
  - [ ] Five fixtures store byte for byte.
  - [ ] Diacritics survive.
  - [ ] The preview shows correct direction.
  - [ ] A trailing URL stays in the text.
- **Test plan:** unit fixture test, manual share from two apps.
- **Sources:** our design.
- **Baseline:** `[x]` line ending conversion only, diacritics and tatweel preserved, direction runs left for the bidi rules, a trailing url kept inside the text and the byte for byte comparison are in `packages/core/src/capture/share-text.ts`, covered by `packages/core/tests/share-extension.test.ts`; the five shared fixtures are `[ ]`.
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
- **Baseline:** `[x]` the last three decks and courses as chips, a deck getting a note unless a card was asked for, a course getting a resource, a read only deck disabled with its reason and a target remembered only after the second pick are in `packages/core/src/capture/share-destination.ts`, covered by `packages/core/tests/share-extension.test.ts`; the chip row itself is `[ ]`.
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
- **Baseline:** `[x]` the 800 ms interactive target, the no database and no sync rule with tokens only, the trace id past 1.5 seconds, the device language before the account settings and the payload delivered after an update are in `packages/core/src/capture/share-performance.ts`, covered by `packages/core/tests/share-extension.test.ts`; the sheet that has to meet the budget is `[ ]`.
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
- **Baseline:** `[x]` the count only waiting notification, the failure naming only its reason, no lock screen thumbnail, the tap that opens the inbox with the item selected and the privacy setting covering share notifications are in `packages/core/src/capture/share-privacy.ts`, covered by `packages/core/tests/share-extension.test.ts`; the notification itself is `[ ]`.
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
- **Baseline:** `[x]` the three retries at 2, 8 and 30 seconds, the failed state with its reason, the seven day payload keep with one notice, the manual retry that never duplicates and the size refusal that is not retried are in `packages/core/src/capture/share-retry.ts`, covered by `packages/core/tests/share-extension.test.ts`; the queue that schedules them is `[ ]`.
- **Arabic and RTL:** the reason text is translated and the retry button sits on the reading side.
