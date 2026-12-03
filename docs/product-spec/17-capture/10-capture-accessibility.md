# 17.10 Capture accessibility

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover capturing without a mouse, without sight, and without motion, on the extension, the web inbox and the mobile sheet. Shared accessibility rules live in folder 16; this file covers only what is specific to capture. Research: `research/gap7-platform-accessibility-performance.md` (verified), `research/obsidian-inventory-14-web-clipper.md` (verified).

### CAX-001 Capture with the keyboard only

- **Parent / sub-features:** CAX-000 capture a11y. Children CAX-002 announcement, CAX-003 focus return, CAX-004 preview editor, CAX-005 alt text, CAX-006 contrast and motion, CAX-007 mobile sheet, CAX-008 error wording.
- **What it does:** Capture with the keyboard only. In the extension today the only capture entry is the browser context menu, and the popup holds only pairing settings.
- **Rules and edge cases:**
  1. Verified: the extension has two capture actions, both context menu items ('lh-save-reader' and 'lh-create-card'); there is no capture button in the popup and no keyboard shortcut declared in the manifest (the manifest has no `commands` key), so a keyboard user can reach capture only through the context menu key or Shift plus F10 and arrow keys, in the browser's own menu.
  2. Verified: 'Create flashcard from selection' needs a text selection; a keyboard user can select with Shift plus arrows, then open the context menu; this works but is not documented anywhere in the extension.
  3. Verified in `popup.html`: the pairing form has two labeled fields (`label for` is set), a submit button, a visible focus style for inputs and buttons (`:focus-visible` rules exist) and a reduced motion media query; the tab order is the source order: token, port, save.
  4. Verified: the popup width is fixed at 320 px with 13 px text; at 200 percent browser zoom the popup scales with the browser UI, which is outside the extension's control.
  5. Rule: add manifest `commands` with 2 suggested shortcuts (save page to Reader, create card from selection), each user changeable on the browser's shortcuts page; the suggested keys are proposals and must avoid common browser keys.
  6. Rule: the popup gets a 'Save this page to Reader' button as the first control, so the capture is reachable by Tab; it uses the same builder as the context menu.
  7. Rule: the popup says in one line how to capture from the keyboard ('Select text, press the Menu key, choose Create flashcard').
  8. Rule: after any capture the popup or the worker gives a visible result (see CAX-002), because a context menu action leaves no sign on the page.
  9. Cross-reference: the command set for the first version is specified in 17.11 (CPA-006), which is the later entry and defers the card command; where the two disagree, 17.11 is the truth for v1.
- **Data:** Manifest `commands` entries (proposal); no stored data.
- **API and events:** `chrome.commands.onCommand` handler calling `buildReaderIngest` and `buildCardCreate` (exist as builders).
- **UI:** Popup button, one hint line, two shortcuts.
- **Repo placement:** `apps/extension/src/popup.ts` (extend), `apps/web/src/components/capture/` (extend), tests `apps/web/tests/capture-keyboard.test.ts` (new).
- **Dependencies:** CLP-001, QCP-001, CST-004.
- **Acceptance:**
  - [ ] Both capture actions can be done without a mouse using the context menu key.
  - [ ] The manifest declares 2 commands and they can be rebound.
  - [ ] The popup has a Save page button that is the first Tab stop.
  - [ ] The hint line is in the popup.
  - [ ] Every capture ends in a visible or announced result.
- **Test plan:** Tests (new, `apps/extension/tests/capture-keyboard.test.ts`; `service-worker-wiring.test.ts` exists, not read): `manifest_declares_2_commands`, `command_save_page_builds_ingest_request`, `command_card_builds_card_request`, `command_card_blank_selection_gives_notice`, `popup_save_button_first_tab_stop`, `popup_save_uses_same_builder`, `popup_hint_line_present`, `no_command_uses_ctrl_w_t_n` (reserved keys), `result_shown_after_command`; manual: select with Shift plus arrows, open the menu with the Menu key, run both items on two browsers.
- **Sources:** `apps/extension/src/popup.html` and `apps/extension/src/popup.ts` (all lines read), `apps/extension/src/state.ts` (`normalizePort`, lines 40 to 43), `apps/extension/src/capture.ts` and `apps/extension/src/service-worker.ts` (read).
- **Baseline:** `[~]` two context menu actions and pure request builders exist; the popup has labeled fields and focus styles (verified by reading, not run); `packages/core/src/capture/a11y/manifest-commands.ts` now carries the two command definitions with reserved key checks, the popup control order with the save button first, and the hint line, tested in `packages/core/tests/capture-accessibility.test.ts`; the manifest edit, the popup button itself and the command handler are `[ ]`.
- **Arabic and RTL:** Shortcut names and hint need Arabic; in right to left the popup mirrors (set `dir` from the browser language).

### CAX-002 Announce the capture result to a screen reader

- **Parent / sub-features:** CAX-001.
- **What it does:** Announcing the capture result. Today the extension has no result message for captures, and the popup's one message is a false claim and not a live region.
- **Rules and edge cases:**
  1. Verified: capture failures in the service worker are silent and success shows nothing (see CLP-005), so a screen reader user gets no result at all.
  2. Verified in `popup.html`: the message 'Saved & connected!' is a plain div (`.msg`) shown for 2000 ms after the pairing form saves; it is not `role=status` or `aria-live`, so it is not announced, and 2000 ms is short for a screen reader user.
  3. Verified defect by reading, not run: the form only writes the token and port into extension storage (`chrome.storage.local.set`); it makes no request, so 'Saved & connected!' says 'connected' without any check. Fix: the text is 'Saved' until a real check (a GET to the backend with the token) succeeds, then 'Connected to port 47615' or 'Saved, but nothing answered on port 47615'.
  4. Verified: the status badge text ('Active Lockdown' or 'Idle') carries the state in words and color, and the friction badge ('active' or 'off') too; both change on load only, so a state change while the popup is open is not shown (the popup reads storage once).
  5. Rule: the popup has one polite live region (`role=status`) that exists in the HTML at load and receives every result text; failures use `role=alert`.
  6. Rule: a capture result from a context menu is shown through a browser notification or the badge text on the extension icon ('OK' or '!') for 4 seconds, and the same text is written to the popup's live region when it is next opened ('Last capture: saved to Reader, 12:04').
  7. Rule: success text is one line with the title and the place; failure text has the reason and one next step; an offline queue says 'Saved for later'.
  8. Rule: the message stays visible at least 6 seconds and until the pointer or focus leaves (WCAG timing), and never takes focus.
  9. Rule: the same wording builder is used by the popup, the badge and the web.
- **Data:** Proposed `lastCapture {at, ok, text}` in extension storage (one entry, overwritten).
- **API and events:** `buildCaptureMessage(result)` (new, pure); `chrome.action.setBadgeText` (browser).
- **UI:** Live region in the popup, badge text on the icon, one last result line.
- **Repo placement:** `apps/web/src/components/capture/CaptureStatus.tsx` (new), `packages/core/src/a11y/` live region helper (extend), tests `apps/web/tests/capture-announce.test.ts` (new).
- **Dependencies:** CAX-001, CLP-001.
- **Acceptance:**
  - [ ] Pairing save shows 'Saved' at once and 'Connected' only after a successful check.
  - [ ] The result region is announced by a screen reader (`role=status`).
  - [ ] A failure uses `role=alert` with reason and next step.
  - [ ] The last capture line shows after reopening the popup.
  - [ ] The message stays at least 6 seconds.
- **Test plan:** Tests (new): `pairing_save_text_is_saved_not_connected` (fails today), `pairing_connected_after_ok_check`, `pairing_failed_check_text`, `result_region_role_status`, `failure_role_alert`, `message_builder_success_has_title_and_place`, `message_builder_failure_has_next_step`, `offline_queue_text_saved_for_later`, `badge_text_ok_then_cleared_after_4s`, `last_capture_line_after_reopen`, `message_min_6s_visible`, `same_text_popup_and_badge`.
- **Sources:** `apps/extension/src/popup.html` and `apps/extension/src/popup.ts` (all lines read), `apps/extension/src/state.ts` (`normalizePort`, lines 40 to 43), `apps/extension/src/capture.ts` and `apps/extension/src/service-worker.ts` (read).
- **Baseline:** `[~]` the popup's save message and status badges exist (verified); `packages/core/src/capture/a11y/announce.ts` now builds the status and alert messages, the Saved then Connected pairing text, the badge plan, the last capture line and the six second minimum, tested in `packages/core/tests/capture-accessibility.test.ts`; the live region in the HTML, the real connection check and the badge call are `[ ]`, so the connected claim is still false today.
- **Arabic and RTL:** Texts need Arabic; the time and port numbers use the chosen digits; titles are shown in their own direction.

### CAX-003 Focus returns where the user left it

- **Parent / sub-features:** CAX-001.
- **What it does:** Focus handling in the extension, corrected: the extension has no clip panel, capture sheet or preview. Capture is two context menu items that run in the service worker, and the only page is the pairing popup.
- **Rules and edge cases:**
  1. Verified: the extension has `popup.html` (a pairing form and status rows) and `blocked.html`; capture runs from context menu items in the service worker and builds a request without showing any panel (`capture.ts` builders return a request or null); so the 'clip panel', 'modal preview' and 'opener' in the old rules do not exist in the extension.
  2. Verified: the browser owns focus for the popup: it opens with the browser's own default focus (here no element has `autofocus`, so the first tab stop is the token field, by reading) and closing it returns focus to the toolbar button; the extension cannot and should not move focus back.
  3. Verified: after a context menu capture there is no visible result in the files read: no notification, action badge or page message was found by grep over all extension source files; a keyboard or screen reader user gets no sign that the save worked (the service worker's own feedback was not re-read here, unverified).
  4. Rule: add a result the user can perceive without a pointer: a browser notification or badge text 'Saved' or 'Failed' with a title; the notification text is the only announcement, because focus does not move.
  5. Rule: the popup puts focus on the first field when it opens (the token field when no token is saved, else the save button), and the 'Saved & connected' message is a status region (see CAX-004).
  6. Rule: for the web app's own capture sheet (a different surface, area 17 web), focus returns to the opener on close and to the status line after save, with a focus trap while a modal preview is open (the shared `Modal` already does this, see 16/76).
- **Data:** No stored data; badge or notification text only.
- **API and events:** `chrome.notifications` or `chrome.action.setBadgeText` (needs a permission check: the manifest lists no `notifications` permission, verified; the badge needs none).
- **UI:** Popup first focus, badge text, a notification title.
- **Repo placement:** `apps/web/src/components/capture/` (extend), tests `apps/web/tests/capture-focus.test.ts` (new).
- **Dependencies:** CAX-001, CAX-002.
- **Acceptance:**
  - [ ] The popup opens with focus on the token field when there is no token.
  - [ ] A successful context menu capture sets the badge to a check text and clears it after 4 seconds.
  - [ ] A failed capture sets a different badge text and a notification or popup line.
  - [ ] No code tries to move page focus from the extension.
- **Test plan:** Tests (extension, new `apps/extension/tests/focus.test.ts`; unit tests of the builders live elsewhere): `popup_first_focus_token_when_empty`, `popup_first_focus_save_when_token_saved`, `badge_set_on_success`, `badge_cleared_after_4s`, `badge_failure_text_differs`, `no_focus_call_in_service_worker` (grep style test); `buildReaderIngest_null_for_chrome_url` (builder, exists in behavior).
- **Sources:** `apps/extension/src/popup.html` (all lines), `popup.ts` (all 50 lines), `capture.ts` (all 115 lines) and `blocked.html` (greps); contrast ratios computed here from the hex colors in those files with the WCAG relative luminance formula (not measured in a browser), read.
- **Baseline:** `[~]` the popup and builders exist (verified by reading, not run); `packages/core/src/capture/a11y/focus.ts` decides the popup's first focus, states that the extension never moves page focus, and carries the web sheet's trap and return rules, tested in `packages/core/tests/capture-accessibility.test.ts`; the badge call, the notification and the popup's first focus attribute are `[ ]`.
- **Arabic and RTL:** Popup language is fixed to `lang=en` (verified); the badge and notification texts need Arabic and the popup needs `dir` handling.

### CAX-004 The clip preview is editable without a pointer

- **Parent / sub-features:** CAX-001.
- **What it does:** Editing what is captured, corrected: the extension has no preview. What the user can set today is a pairing token and a port; the title, deck and tags are chosen by code.
- **Rules and edge cases:**
  1. Verified in `capture.ts`: the reader request sends the page URL and the tab title, trimmed and cut to 300 characters; if the title is empty it is left out; a non-http(s) address returns null and nothing is sent.
  2. Verified: the card request uses the selection with whitespace collapsed and cut to 1000 characters (`MAX_CARD_FRONT`), a back text 'Source: <url>' or 'Captured from the web', the fixed tag 'browser-captured', and the deck is the first deck the backend lists (`pickDeckId`: the first numeric id above 0); the user cannot choose a deck, tags or a template.
  3. Verified: a selection over 1000 characters is cut with no notice, so a long quote loses its end without a sign.
  4. Verified in `popup.html`: the form has a text field for the token with a `label for`, a number field for the port (default 47615) with a `label for`, and a submit button; every control is a native element, so Tab, Shift Tab, Enter and the number spin keys work (by reading, not run).
  5. Verified in `popup.ts`: the port is normalized by `normalizePort` and the field is rewritten; the token is trimmed; there is no validation message, no empty-token check and no connection test, and the success line appears after a plain storage write (see the earlier defect in CPA entries).
  6. Rule: the popup shows an error line for an empty token and for a port outside 1024 to 65535 (proposal), marks the field `aria-invalid`, links it with `aria-describedby` and focuses the first invalid field.
  7. Rule: a capture with a cut selection says 'Cut to 1000 characters' in the notification text.
  8. Rule: a deck choice (default: the first deck, shown by name) is an option in the popup; tags and templates are set in the web app after saving, since the extension has no place to edit them.
- **Data:** Stored: `pairingToken`, `loopbackPort`; proposed `captureDeckId`.
- **API and events:** `POST /api/reading/ingest` body `{mode:'url', url, title?}`, `POST /api/cards` body `{deckId, type:'basic', content:{basic:{front, back}}, tags:['browser-captured'], source}`, `GET /api/decks` (all verified in `capture.ts`).
- **UI:** Pairing form fields with error lines, a deck select (proposal).
- **Repo placement:** `apps/web/src/components/capture/ClipPreview.tsx` (extend), tests `apps/web/tests/clip-preview-a11y.test.ts` (new).
- **Dependencies:** CAX-001, CLP-004, TPL-001.
- **Acceptance:**
  - [ ] A 1500 character selection is saved cut to 1000 and the notice says so.
  - [ ] An empty token shows an error and focus moves to the token field.
  - [ ] A port of 80 shows an error.
  - [ ] The deck name is shown and can be changed in the popup.
- **Test plan:** Tests (extension; `capture.ts` builders are pure and testable in Node; new names): `reader_title_cut_300`, `reader_empty_title_omitted`, `reader_chrome_url_null`, `card_front_whitespace_collapsed`, `card_front_cut_1000`, `card_back_source_line`, `card_back_default_text`, `card_blank_selection_null`, `pickDeckId_first_positive_number`, `pickDeckId_skips_zero_and_strings`; popup: `empty_token_error_focus` (fails today), `port_80_error` (fails today), `aria_invalid_set`, `deck_select_persists`.
- **Sources:** `apps/extension/src/popup.html` (all lines), `popup.ts` (all 50 lines), `capture.ts` (all 115 lines) and `blocked.html` (greps); contrast ratios computed here from the hex colors in those files with the WCAG relative luminance formula (not measured in a browser), read.
- **Baseline:** `[~]` the builders, limits and the pairing form exist (verified by reading, not run); `packages/core/src/capture/a11y/preview-limits.ts` carries the 300 and 1000 limits with the cut notice, the pairing validation with `aria-invalid`, `aria-describedby` and the first bad field, and the deck choice, tested in `packages/core/tests/capture-accessibility.test.ts`; the popup fields, error lines and deck select are `[ ]`.
- **Arabic and RTL:** The popup is English only; labels and error lines need Arabic; tokens and ports stay left to right.

### CAX-005 Alt text for captured images

- **Parent / sub-features:** CAX-001.
- **What it does:** A captured image keeps the source alt text, and when the source had none the item shows that it is missing and offers a field to write it.
- **Rules and edge cases:**
  1. Source alt text is stored verbatim and shown in the reader.
  2. A missing alt is marked as missing, not filled with the filename.
  3. The item detail offers one field per image, and saving updates the attachment description.
  4. An image the user marked as decorative is stored as decorative, and screen readers skip it.
  5. Alt text is never generated automatically without the user accepting it; a suggestion is labelled as a suggestion.
  6. A camera scan without text recognition has no alt and says so.
  7. Alt text is included in export and in the reading view.
- **Data:** `attachments.alt_text`, `attachments.decorative` boolean, migration `044` (placeholder).
- **API and events:** `PATCH /api/capture/attachments/:id` with alt text; event `capture.alt_text_set`.
- **UI:** an images section in the item detail listing each image with its alt state and a field.
- **Repo placement:** `apps/web/src/components/capture/ImageAltEditor.tsx` (new), tests `apps/web/tests/image-alt.test.ts` (new).
- **Dependencies:** CAX-004, CNV-003.
- **Acceptance:**
  - [ ] Source alt text survives.
  - [ ] A missing alt is marked and editable.
  - [ ] A decorative image is skipped by a screen reader.
  - [ ] No alt is invented without acceptance.
- **Test plan:** unit on the four alt states, manual screen reader read of a captured page with two images.
- **Sources:** `research/gap7-platform-accessibility-performance.md` (verified), our design.
- **Baseline:** `[~]` no alt text is stored; `packages/core/src/capture/a11y/alt-text.ts` carries the four alt states, the decorative skip, the suggestion that needs acceptance and the export rule, tested in `packages/core/tests/capture-accessibility.test.ts`; the columns, the editor component and the patch route are `[ ]`.
- **Arabic and RTL:** Arabic alt text is stored and read as given; the field follows interface direction.

### CAX-006 Contrast, zoom and reduced motion in capture surfaces

- **Parent / sub-features:** CAX-001.
- **What it does:** Contrast, zoom and motion in the extension pages, with real numbers. The only surfaces are the popup and the blocked page; there is no clip panel or mobile sheet in the extension.
- **Rules and edge cases:**
  1. Computed here from the hex values in `popup.html` (WCAG formula, not measured in a browser): muted text #b0b0c4 on the page background #09090f is 9.32 and on a card #12121c is 8.73; the placeholder #8a8aa3 on the background is 5.90; the green status text #34d399 on a card is 9.68; the focus ring #a5b4fc on the form card is 8.80; all pass 4.5 or 3.0.
  2. Computed: the button text white on the gradient start #6366f1 is 4.47, below 4.5 by 0.03, and on the end #4f46e5 is 6.29; at 13 px bold it is not large text, so the top of the button fails AA body text (by calculation).
  3. Computed defect: the input and card borders (#2a2a40) are 1.42 against the page background and 1.33 against a card, below the 3.0 required for interface component boundaries (WCAG 1.4.11); the input has no other visible boundary, so an empty field is hard to find for low vision users; focus does show a 2 px ring (verified in the CSS).
  4. Verified: the popup body is fixed at 320 px wide with 14 px padding and fixed 13 px and 12 px text; it is a browser popup that the browser sizes, so a 200 percent zoom is the browser's zoom of the popup, and the form stays a single column (no horizontal overflow expected, by reading, not run).
  5. Verified: the reduced motion rule removes only the button's 120 ms filter transition; `blocked.html` has a 0.15 s background transition on its button (line 76) with no reduced motion rule found by grep; the popup has no other animation.
  6. Verified: `blocked.html` footnote color #71717a (see CPA entries for its measured 3.80) fails 4.5 at 12 px.
  7. Verified: the page is dark only (`color-scheme: dark`); a forced colors mode (Windows high contrast) is not styled, and the status badge relies on color plus its text, so it stays readable.
  8. Rule: the button gradient starts at #5558e8 or darker so white text reaches 4.5; borders for inputs become #6b6b8f or lighter than 3.0 against the card (proposal values, to be checked by the contrast helper in a test).
  9. Rule: add `@media (prefers-reduced-motion: reduce)` to `blocked.html` and a `forced-colors` rule that keeps borders visible.
  10. Rule: for the web capture sheet and clip UI, the same thresholds apply and the width cap of 400 points stays a proposal there.
- **Data:** No data; color constants.
- **API and events:** Contrast helper in the repo (`packages/core` accessibility helper named by the old text; not re-read here, unverified).
- **UI:** Popup form, status badge, blocked page button and footnote.
- **Repo placement:** `apps/web/app/globals.css` (extend, following the existing reduced motion rules), tests `apps/web/tests/capture-contrast.test.ts` (new).
- **Dependencies:** CAX-001, A11-001, A11-005.
- **Acceptance:**
  - [ ] Every text and boundary color in the popup and blocked page passes the helper: text 4.5, boundaries 3.0.
  - [ ] The button gradient start passes 4.5 with white text.
  - [ ] Input borders pass 3.0 against their background.
  - [ ] The blocked page button has no transition under reduced motion.
  - [ ] Forced colors mode keeps field borders visible.
- **Test plan:** Tests (extension, new `apps/extension/tests/contrast.test.ts` that parses the css variables and computes ratios): `muted_on_bg_9_32`, `placeholder_on_bg_5_9`, `white_on_primary_start_fails_4_47_documented`, `white_on_primary_end_6_29`, `input_border_on_bg_1_42_fails_3_0_documented`, `footnote_3_80_fails_documented`, `focus_ring_on_card_8_8`; after fixes: `all_text_pairs_pass_4_5`, `all_boundary_pairs_pass_3_0`; `blocked_reduced_motion_rule_exists`, `forced_colors_rule_exists`.
- **Sources:** `apps/extension/src/popup.html` (all lines), `popup.ts` (all 50 lines), `capture.ts` (all 115 lines) and `blocked.html` (greps); contrast ratios computed here from the hex colors in those files with the WCAG relative luminance formula (not measured in a browser), read.
- **Baseline:** `[~]` focus ring, a reduced motion rule for the popup button and most contrast pairs exist (verified by reading and calculation); `packages/core/src/capture/a11y/contrast-audit.ts` computes every pair with the shared WCAG helper and names the four that fail today, plus the three proposed colors that pass, tested in `packages/core/tests/capture-accessibility.test.ts`; the CSS edits, the blocked page motion rule and the forced colors rule are `[ ]`.
- **Arabic and RTL:** Both pages are `lang=en` and left to right; mirroring and Arabic text size (Arabic needs more line height) are not handled.

### CAX-007 The mobile capture sheet is usable with a screen reader

- **Parent / sub-features:** CAX-001.
- **What it does:** The share sheet handoff, the quick capture sheet and the camera capture are all reachable and understandable with VoiceOver and TalkBack.
- **Rules and edge cases:**
  1. The share target is announced with its name and the number of items being shared.
  2. The sheet has one heading, and its controls are in reading order.
  3. The destination picker announces the current folder and the count of folders inside.
  4. The camera button announces what it will do and asks for permission with a plain reason line.
  5. A voice note capture announces that recording started and stopped, with the duration.
  6. Saving announces the result and closes the sheet without moving focus behind it.
  7. A sheet opened from another app returns to that app on cancel.
- **Data:** none.
- **API and events:** none new.
- **UI:** native sheet with grouped controls and one heading.
- **Repo placement:** `apps/native/src-tauri/` (extend the sheet), `apps/extension/src/` share target handling for the web case, manual scripts in `apps/native/tests/` (new).
- **Dependencies:** CAX-001, SHR-001, QCP-001, MOB-002.
- **Acceptance:**
  - [ ] The share target announces its name and item count.
  - [ ] The sheet has one heading and a reading order.
  - [ ] Cancel returns to the source app.
- **Test plan:** manual VoiceOver and TalkBack script on two devices, check of the permission reason line.
- **Sources:** `research/obsidian-inventory-17-mobile.md` (verified), `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[~]` no accessibility specification for the sheet; `packages/core/src/capture/a11y/sheet.ts` now carries the share target announcement, the one heading and reading order, the destination, camera and voice announcements and the cancel rule, tested in `packages/core/tests/capture-accessibility.test.ts`; the native sheet itself and the device scripts are `[ ]`.
- **Arabic and RTL:** the sheet follows the device language and direction; Arabic folder names are read as given.

### CAX-008 Capture errors say what to do next

- **Parent / sub-features:** CAX-001.
- **What it does:** Capture error wording and the next step, using the real failure points in the extension.
- **Rules and edge cases:**
  1. Verified failure points: no http(s) URL (the builder returns null), blank selection (null), no deck found (`pickDeckId` returns null for no decks or an invalid list), no backend answering 2xx on `127.0.0.1:<port>` or `localhost:3000`, and a server rejection (4xx or 5xx); today all five end silently.
  2. Verified: `normalizePort` replaces an invalid port (non integer, below 1 or above 65535) with the default silently, and the popup rewrites the field with the replaced value; so 'abc' becomes 47615 with no message. Rule: say 'Port must be a number from 1 to 65535, using 47615'.
  3. Rule: one sentence per failure, each with a next step: 'This page type cannot be saved (chrome pages and files). Open a normal web page.', 'Select some text first.', 'Create a deck in Learning HUB first, then try again.', 'Learning HUB is not running. Open the app and try again.', 'The page was too large (over 5 MB).', 'The page could not be read. Saved as a bookmark.'.
  4. Rule: the message names what was NOT saved ('Nothing was saved') so a user never assumes success.
  5. Rule: an error never shows a stack trace, a status number alone or the pairing token.
  6. Rule: errors use `role=alert` and a text icon pair, not color alone.
  7. Rule: errors are logged locally (last 20, no page text, no token) so a user can show them to support.
- **Data:** Proposed local `captureErrors` ring of 20 `{at, code}`; codes: bad_url, blank_selection, no_deck, no_backend, too_large, unreadable, rejected.
- **API and events:** `buildCaptureMessage` (see CAX-002) with the 7 codes.
- **UI:** Notification or popup alert with the sentence.
- **Repo placement:** `packages/core/src/capture/errors.ts` (new), tests `packages/core/tests/capture-errors.test.ts` (new).
- **Dependencies:** CAX-002, CRL-005, CRL-006.
- **Acceptance:**
  - [ ] Each of the 7 codes has one sentence with a next step.
  - [ ] 'Nothing was saved' appears when nothing was saved.
  - [ ] An invalid port shows the explanation.
  - [ ] No message contains the token or a stack trace.
  - [ ] The last 20 error codes are kept.
- **Test plan:** Tests (new): `code_bad_url_for_chrome_page`, `code_blank_selection`, `code_no_deck_when_decks_empty`, `code_no_backend_when_both_bases_fail`, `code_too_large_from_413`, `code_unreadable_from_422`, `code_rejected_other_4xx`, `message_has_next_step_each_code`, `message_says_nothing_saved`, `port_abc_shows_explanation_and_default`, `port_70000_shows_explanation`, `no_token_in_any_message`, `ring_keeps_last_20`.
- **Sources:** `apps/extension/src/popup.html` and `apps/extension/src/popup.ts` (all lines read), `apps/extension/src/state.ts` (`normalizePort`, lines 40 to 43), `apps/extension/src/capture.ts` and `apps/extension/src/service-worker.ts` (read).
- **Baseline:** `[~]` the failure points exist as null returns and silent fallbacks (verified by reading, not run); `packages/core/src/capture/a11y/capture-errors.ts` carries the seven codes with a sentence and a next step each, the nothing-was-saved rule, the port explanation, the twenty entry ring and the token redaction, tested in `packages/core/tests/capture-accessibility.test.ts`; wiring the messages into the worker and the popup is `[ ]`.
- **Arabic and RTL:** Each sentence needs Arabic text; ports and sizes use the chosen digits.
