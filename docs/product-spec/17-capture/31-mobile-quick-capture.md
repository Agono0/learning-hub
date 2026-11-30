# 17.31 Mobile quick capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the keyboard bar, icon actions, reach, share drafts, floating capture, confirmation and templates. Core capture is 17.1 to 17.16.

### QKA-001 Quick add from the keyboard bar

- **Parent / sub-features:** QKA-000 mobile capture speed. Children QKA-002 to QKA-008.
- **What it does:** A bar above the mobile keyboard adds tag, photo, voice and checklist in one tap.
- **Rules and edge cases:**
  1. Bar appears only in the composer.
  2. Four actions, fixed order.
  3. Each has a name for readers.
  4. Bar respects the safe area.
  5. Hardware keyboards hide it.
  6. Hidden when it covers content.
- **Data:** none.
- **API and events:** none.
- **UI:** a keyboard bar.
- **Repo placement:** `packages/core/src/capture/quick-bar.ts` (new), tests `packages/core/tests/quick-bar.test.ts` (new)
- **Dependencies:** HMS-003, DFT-005
- **Acceptance:**
  - [ ] Four actions.
  - [ ] Named.
  - [ ] Hides with hardware keyboard.
  - [ ] Safe area.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** bar order mirrors for RTL.

### QKA-002 Home screen quick actions

- **Parent / sub-features:** QKA-001.
- **What it does:** Home screen quick actions (long press on the app icon). Read from the Android shell: the manifest has one main activity with only the MAIN and LAUNCHER filter, no shortcuts resource and no deep link plugin, so no icon action exists and an action cannot open a screen directly yet. The shell is Tauri 2 (Windows installer and Android APK), not a separate mobile app; there is no iOS target in the config, so the list of platforms below is Android only until one exists.
- **Rules and edge cases:**
  1. Verified (by reading): the Android manifest declares no `android.app.shortcuts` metadata and no static shortcuts file; the only launcher entry is the main activity.
  2. Verified (by reading): the Tauri config bundles only the `nsis` target and lists no deep link or custom URL scheme, so an intent from a shortcut has no route into the web layer today; the web app uses a static export with query-string pages, so a target is a path such as `/capture/?mode=note`.
  3. Verified (by reading): the Windows build has a tray menu (desktop extras in `lib.rs`); the equivalent of the icon long press on Windows is the jump list or the tray menu, which is not specified here.
  4. Rule: v1 is Android only: three static shortcuts with ids `new_note`, `scan`, `voice` (a maximum of 4 are shown by Android launchers, the spec keeps 3 and leaves one free), each with a short label of at most 10 characters and a long label of at most 25, in `res/xml/shortcuts.xml` of the generated project (placeholder, since `gen/` is generated and must be reproduced by a Tauri plugin or a post init script).
  5. Rule: each shortcut sends a view intent with a URL of the form `learninghub://capture?mode=note|scan|voice`; the app opens the capture screen in that mode, and an unknown mode opens plain capture.
  6. Rule: while the app lock is on (LKS-001) the intent waits: the lock screen shows first and the capture opens after unlock; the intent is dropped after 60 seconds (proposal).
  7. Rule: shortcuts work offline because capture is local first; the labels come from the translated strings and are republished when the language changes.
  8. Rule: a dynamic shortcut for the most recent notebook is not part of v1.
- **Data:** No stored data. Static file `shortcuts.xml` with three entries (id, short label, long label, intent URL); setting `capture.iconActions` (boolean, default true) is proposed, local to the device.
- **API and events:** Proposed deep link `learninghub://capture?mode=` handled by the shell and passed to the web layer; no server API.
- **UI:** The launcher's long press menu with three entries; no in app screen except the capture screen opened in the chosen mode.
- **Repo placement:** `packages/core/src/capture/icon-actions.ts` (new), tests `packages/core/tests/icon-actions.test.ts` (new)
- **Dependencies:** SYS-002
- **Acceptance:**
  - [ ] The built APK shows exactly three shortcuts on a device with Android 7.1 or later (API 25 and up; the app minimum is 26).
  - [ ] Each opens capture in its mode within 1 second of the app being in memory.
  - [ ] With the app lock on, no capture opens before unlock, and a shortcut older than 60 seconds is dropped.
  - [ ] Airplane mode: all three open.
  - [ ] The labels are in the app language after a language change and a relaunch.
- **Test plan:** Tests (shell and web): `manifest_declares_shortcuts_resource` (fails today), `manifest_has_no_shortcuts_today` (documents, by reading), `shortcuts_xml_has_three_entries_with_ids`, `short_label_max_10_chars_en_ar`, `deep_link_note_opens_capture_note`, `deep_link_unknown_mode_opens_plain_capture`, `locked_app_waits_then_opens_after_unlock`, `stale_intent_dropped_after_60s`, `offline_shortcut_opens` (manual on a device), `tauri_config_has_no_deep_link_today` (documents).
- **Sources:** `apps/native/package.json` (Tauri 2 shell, Windows and Android from the one web codebase), `apps/native/src-tauri/tauri.conf.json` (NSIS target only, Android minSdkVersion 26, no deep link plugin), `apps/native/src-tauri/gen/android/app/src/main/AndroidManifest.xml` (one main activity with a single MAIN and LAUNCHER intent filter; other filters are for device admin, boot completed and the accessibility service), `apps/native/src-tauri/src/lib.rs` (tray menu for desktop only); all by reading, not run. The platform's own shortcut rules (a maximum of 4 per launcher, API 25 start) are recalled and unverified, not fetched.
- **Baseline:** `[ ]` no icon actions exist; `[x]` the Android shell, its single launcher entry and the minimum SDK 26 are real (read); a shortcuts resource, a deep link route, lock handling and translated labels are `[ ]`; this entry is Android only, a Windows jump list is unspecified.
- **Arabic and RTL:** Short labels must fit in Arabic (a label of 10 characters leaves room for the marks); the menu order follows the launcher, which mirrors in right to left on its own.

### QKA-003 Single hand reachability

- **Parent / sub-features:** QKA-001.
- **What it does:** Main actions sit within thumb reach on large phones, with a setting to move them.
- **Rules and edge cases:**
  1. Bottom placement for primary actions.
  2. Setting for top or bottom.
  3. Tests on 6.7 inch layout.
  4. Floating button never covers content (move or hide).
  5. Left handed option.
  6. Persisted per device.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a layout setting.
- **Repo placement:** `packages/core/src/capture/reach.ts` (new), tests `packages/core/tests/reach.test.ts` (new)
- **Dependencies:** TBF-001, PEN-001
- **Acceptance:**
  - [ ] Bottom default.
  - [ ] Setting.
  - [ ] Left handed.
  - [ ] No covering.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-004 Drafts from other apps via share

- **Parent / sub-features:** QKA-001.
- **What it does:** Shared text goes to a draft with the source app name when provided.
- **Rules and edge cases:**
  1. Source app name is text from the share.
  2. Draft until saved.
  3. Edit before saving.
  4. Cancel discards the draft.
  5. Large text is truncated with notice.
  6. No automatic filing.
- **Data:** draft.
- **API and events:** none.
- **UI:** a draft sheet.
- **Repo placement:** `packages/core/src/capture/share-draft.ts` (new), tests `packages/core/tests/share-draft.test.ts` (new)
- **Dependencies:** SYS-001, DFT-001
- **Acceptance:**
  - [ ] Source named.
  - [ ] Edit.
  - [ ] Cancel discards.
  - [ ] Truncation notice.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-005 Capture while another app is open

- **Parent / sub-features:** QKA-001.
- **What it does:** A floating capture panel on tablets and desktop opens over another app where the OS allows.
- **Rules and edge cases:**
  1. Panel size is small.
  2. Closes with a tap outside or Escape.
  3. No content read from the other app.
  4. Clipboard only on tap.
  5. Support list stated.
  6. Off by default.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a floating panel.
- **Repo placement:** `packages/core/src/capture/floating.ts` (new), tests `packages/core/tests/floating.test.ts` (new)
- **Dependencies:** WNM-005
- **Acceptance:**
  - [ ] Small panel.
  - [ ] No other app content.
  - [ ] Support stated.
  - [ ] Off default.
- **Test plan:** manual.
- **Sources:** platform overlay rules (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-006 Undo send and capture confirmation

- **Parent / sub-features:** QKA-001.
- **What it does:** The confirmation after a quick capture and an undo. The HUD on main shows 'Saved to Learning HUB inbox!' for 2 seconds with no undo and no error branch; the server already returns the new capture and has a delete route, so an undo needs no new endpoint.
- **Rules and edge cases:**
  1. Verified (main): submitting the capture form posts the trimmed text and the URL (or nothing) to `/api/hud/capture`; when the answer has `ok` true the two fields are cleared, `captureSuccess` becomes true and a timer clears it after 2000 ms; the message is a plain line with a check icon, not a live region, so a screen reader is not told.
  2. Verified (main): the call is awaited with no `try` and no `catch` and no branch for `ok` false: a network failure or a 400 leaves the text in the field and shows nothing, and an exception inside the submit handler is unhandled; the text is not lost (it is only cleared on success), which is the one safe behavior.
  3. Verified (main): the server's answer to a create carries the stored capture (with its id) and the delete route takes the id from the query string and answers `ok` true or false, so the id needed for an undo is already in the create answer and the undo is one delete call.
  4. Verified (main): the submit button is disabled while the trimmed text is empty, but nothing prevents a second press while the first request is in flight (there is no pending state), so a double press creates two captures (by reading, not run).
  5. Verified (main): the server rule is a text of at least 1 character (not trimmed there) and no maximum, and a URL that is a valid URL or an empty text; the body cap of 1 MiB applies.
  6. Rule: after a successful save the HUD shows 'Saved. Undo' for 10 seconds (proposal), with a timer bar that stops while the pointer is over it or the Undo button has focus.
  7. Rule: Undo calls the delete route with the id from the create answer; on `ok` true the text is put back into the field so nothing is lost, the message becomes 'Undone', and the capture is gone from the inbox list; on `ok` false or an error the message says 'Could not undo. It is in your inbox.' and stays for 10 seconds.
  8. Rule: a keyboard path: pressing `Ctrl+Z` (`Cmd+Z` on macOS) inside the capture tab within the 10 seconds undoes the last capture only when the text field is empty (so normal text undo in the field is not taken over).
  9. Rule: the message is announced once, politely, as a live region (`role=status`, polite) with the words 'Saved to inbox' and, when undo is available, 'Undo is available for 10 seconds'; no sound by default.
  10. Rule: a failed save shows an error line under the field ('Could not save. Your text is still here.') in a live region with the assertive level, with a Retry button; the text and the URL stay.
  11. Rule: while a save is in flight the button shows a pending state and ignores further presses, so one press makes one capture.
  12. Rule: when the device is offline the capture is kept in a local queue (`pending`) and shown as 'Waiting to send (1)'; undo on a pending item removes it from the queue instead of calling the server; sending later is the sync entry's work.
  13. Rule: the undo only deletes the capture it was shown for (its id), never a later one; a second capture within the 10 seconds replaces the message and the first one is no longer undoable from the HUD (it stays in the inbox).
- **Data:** No stored field. In memory: `lastCapture { id, text, url, savedAt }` for the 10 second window.
- **API and events:** Existing `POST /api/hud/capture` (returns `capture.id`) and `DELETE /api/hud/capture?id=` (answers `{ ok }`); no change.
- **UI:** A status line under the capture form with the saved text, an Undo button and a thin countdown bar; an error line with Retry; a pending note for the offline queue.
- **Repo placement:** `packages/core/src/capture/confirm.ts` (new), tests `packages/core/tests/confirm.test.ts` (new)
- **Dependencies:** HFB-005, VCT-005
- **Acceptance:**
  - [ ] Saving shows 'Saved. Undo' for 10 seconds and the field is empty.
  - [ ] Undo within 10 seconds deletes the capture and restores the text and the URL.
  - [ ] Pressing `Ctrl+Z` with an empty field undoes; with text in the field it does a normal text undo.
  - [ ] A server failure shows 'Could not save. Your text is still here.' and the text stays.
  - [ ] Pressing Capture twice quickly creates one capture.
  - [ ] A screen reader announces the saved message once.
- **Test plan:** Tests (web, component with a mocked transport; the repo has no HUD capture test that was read): `save_shows_message_2s_today` (documents), `save_message_10s_with_undo` (fails today), `failed_save_shows_nothing_today` (documents), `failed_save_error_line_text_kept` (fails today), `double_press_two_creates_today` (documents), `double_press_one_create` (fails today), `undo_calls_delete_with_returned_id`, `undo_restores_text_and_url`, `undo_failure_message_keeps_inbox_note`, `ctrl_z_empty_field_undoes`, `ctrl_z_with_text_is_normal_undo`, `second_capture_replaces_undo_target`, `timer_pauses_on_hover_and_focus`, `status_is_polite_live_region_once`, `offline_pending_note_and_local_undo`, `server_delete_unknown_id_returns_ok_false`, `server_delete_missing_id_400` (route case read on main).
- **Sources:** `origin/main:apps/web/src/components/QuickHudModal.tsx` (the capture tab: `handleCaptureSubmit`, the `captureSuccess` flag and its 2000 ms timer, the form from line 365) and `origin/main:apps/web/src/server/handlers/hud/capture/route.ts` (`POST` returns `{ ok, capture }`, `DELETE ?id=` removes one capture and answers `{ ok }`, `PATCH` marks processed, `captureSchema`: `text` at least 1 character, `sourceUrl` a URL or an empty text); main is ahead of this checkout for these files; none run.
- **Baseline:** `[~]` the capture form, trimmed save, field clearing and a 2 second confirmation exist on main (read); undo, the 10 second window, the live region, the error branch, in flight protection, the keyboard path and the offline queue are `[ ]`; the delete route and the returned id that undo needs exist (read); observed defects by reading: no error branch, a double press makes two captures.
- **Arabic and RTL:** The status line and Undo button follow the page direction; the saved text in the message is cut at 40 characters with an ellipsis using the text's own direction (bidi isolation) so Arabic text next to the Undo label does not reorder.

### QKA-007 Templates in quick add

- **Parent / sub-features:** QKA-001.
- **What it does:** Quick add can start from a template with a long press.
- **Rules and edge cases:**
  1. Three templates shown.
  2. Long press picks.
  3. Template choice remembered.
  4. No overwrite of text.
  5. Keyboard path exists.
  6. Built in templates are read only.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a template menu.
- **Repo placement:** `packages/core/src/capture/quick-template.ts` (new), tests `packages/core/tests/quick-template.test.ts` (new)
- **Dependencies:** CXS-008
- **Acceptance:**
  - [ ] Three shown.
  - [ ] Remembered.
  - [ ] No overwrite.
  - [ ] Keyboard path.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### QKA-008 Quick capture evidence

- **Parent / sub-features:** QKA-001.
- **What it does:** A table lists quick capture features by platform with state.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Platform columns.
  3. Default untested.
  4. Updated per batch.
  5. No state without a run.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/quick-evidence.ts` (new), tests `packages/core/tests/quick-evidence.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Platforms.
  - [ ] Default untested.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
