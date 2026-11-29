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
- **Baseline:** `[~]` two context menu actions and pure request builders exist; the popup has labeled fields and focus styles (verified by reading, not run); shortcuts, the popup capture button and the hint are `[ ]`.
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
- **Baseline:** `[~]` the popup's save message and status badges exist (verified); live regions, the real connection check, last capture line and badge are `[ ]`; the connected claim is false today (by reading).
- **Arabic and RTL:** Texts need Arabic; the time and port numbers use the chosen digits; titles are shown in their own direction.

### CAX-003 Focus returns where the user left it

- **Parent / sub-features:** CAX-001.
- **What it does:** Closing the clip panel or the capture sheet puts focus back on the element that opened it, so the keyboard user is not dropped at the top of the page.
- **Rules and edge cases:**
  1. On close, focus returns to the opener; if the opener is gone, focus goes to the inbox list heading.
  2. On save, focus returns to the opener on a selection clip and to the status line on a full page clip.
  3. A modal preview traps focus while open and releases it on close.
  4. The return happens after the announcement (CAX-002), not before.
  5. A capture that opens a new tab returns focus to the opener when that tab closes, where the platform allows it.
  6. Nothing steals focus while the user is typing elsewhere in the page.
  7. The behaviour is identical in the extension side panel and the web modal.
- **Data:** none.
- **API and events:** none.
- **UI:** focus ring visible on the restored element, with no scroll jump beyond bringing it into view.
- **Repo placement:** `apps/web/src/components/capture/` (extend), tests `apps/web/tests/capture-focus.test.ts` (new).
- **Dependencies:** CAX-001, CAX-002.
- **Acceptance:**
  - [ ] Focus returns to the opener on close.
  - [ ] A missing opener falls back to the list heading.
  - [ ] A preview traps and releases focus.
- **Test plan:** manual keyboard script, unit on the fallback, visual check of the focus ring.
- **Sources:** `packages/core/src/a11y/wcag.ts` (verified roving tabindex and focus helpers).
- **Baseline:** `[ ]` no focus restoration exists.
- **Arabic and RTL:** no direction-specific behavior.

### CAX-004 The clip preview is editable without a pointer

- **Parent / sub-features:** CAX-001.
- **What it does:** In the preview, the title, the destination, the tags and the template can all be changed from the keyboard, with the same validation as the pointer path.
- **Rules and edge cases:**
  1. The title field is a plain input with the document title as its value and selected text as the selection.
  2. Tags are a combobox that accepts a new tag with Enter and removes one with Backspace on an empty field.
  3. The template picker lists templates with their field counts and applies on Enter.
  4. Validation errors are announced and move focus to the first invalid field.
  5. The preview body is read only; editing happens after saving, in the reader.
  6. Reordering tags is possible from the keyboard, not only by drag.
  7. Every control has a visible label, not a placeholder only.
- **Data:** none.
- **API and events:** the preview uses the existing capture route with the edited fields.
- **UI:** preview panel with labelled controls and an inline error summary above the fields.
- **Repo placement:** `apps/web/src/components/capture/ClipPreview.tsx` (extend), tests `apps/web/tests/clip-preview-a11y.test.ts` (new).
- **Dependencies:** CAX-001, CLP-004, TPL-001.
- **Acceptance:**
  - [ ] Title, destination, tags and template are all reachable and editable.
  - [ ] An invalid field is announced and focused.
  - [ ] Tag reorder works without a pointer.
- **Test plan:** manual keyboard and screen reader script, unit on the error summary.
- **Sources:** `research/obsidian-inventory-14-web-clipper.md` (verified), our design.
- **Baseline:** `[~]` a preview exists; keyboard editing is not specified.
- **Arabic and RTL:** the tag field accepts Arabic tags and does not fold them on entry, only on matching.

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
- **Baseline:** `[ ]` alt text is not stored today.
- **Arabic and RTL:** Arabic alt text is stored and read as given; the field follows interface direction.

### CAX-006 Contrast, zoom and reduced motion in capture surfaces

- **Parent / sub-features:** CAX-001.
- **What it does:** The clip panel, the preview and the mobile sheet meet the contrast thresholds, survive 200 percent zoom and respect reduced motion.
- **Rules and edge cases:**
  1. Text contrast meets the AA thresholds already encoded in the contrast helper, 4.5 for body and 3.0 for large text and interface boundaries.
  2. At 200 percent zoom the panel scrolls instead of clipping its save button.
  3. The panel is at most 400 points wide and never forces a horizontal scrollbar at the default zoom.
  4. The slide in animation is replaced by a fade under reduced motion, and the sheet opens without motion.
  5. A high contrast mode removes the translucent background and uses solid surfaces.
  6. Focus rings meet 3.0 against both the surface and the adjacent color.
  7. The success flash is a text and icon state, never a color change alone.
- **Data:** none.
- **API and events:** none.
- **UI:** clip panel, preview, mobile sheet and the inbox row badge.
- **Repo placement:** `apps/web/app/globals.css` (extend, following the existing reduced motion rules), tests `apps/web/tests/capture-contrast.test.ts` (new).
- **Dependencies:** CAX-001, A11-001, A11-005.
- **Acceptance:**
  - [ ] Contrast passes the AA thresholds in both themes.
  - [ ] The save button stays reachable at 200 percent zoom.
  - [ ] Reduced motion removes the slide.
  - [ ] The success state is not color only.
- **Test plan:** automated contrast check on the three surfaces, manual zoom at 200 percent, manual reduced motion toggle.
- **Sources:** `packages/core/src/a11y/wcag.ts` (verified thresholds), `apps/web/app/globals.css` (verified reduced motion rules).
- **Baseline:** `[~]` reduced motion rules exist globally; capture surfaces are not checked.
- **Arabic and RTL:** the panel mirrors in RTL and the contrast pairs are direction independent.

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
- **Baseline:** `[ ]` the sheet has no accessibility specification.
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
- **Baseline:** `[~]` the failure points exist as null returns and silent fallbacks (verified by reading, not run); messages, codes and the local log are `[ ]`.
- **Arabic and RTL:** Each sentence needs Arabic text; ports and sizes use the chosen digits.

