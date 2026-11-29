# 17.10 Capture accessibility

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover capturing without a mouse, without sight, and without motion, on the extension, the web inbox and the mobile sheet. Shared accessibility rules live in folder 16; this file covers only what is specific to capture. Research: `research/gap7-platform-accessibility-performance.md` (verified), `research/obsidian-inventory-14-web-clipper.md` (verified).

### CAX-001 Capture with the keyboard only

- **Parent / sub-features:** CAX-000 capture a11y. Children CAX-002 announcement, CAX-003 focus return, CAX-004 preview editor, CAX-005 alt text, CAX-006 contrast and motion, CAX-007 mobile sheet, CAX-008 error wording.
- **What it does:** A page, a selection, a template or a quick note can be captured with the keyboard alone, including the choice of destination.
- **Rules and edge cases:**
  1. The extension shortcut opens the clip panel with focus in the title field.
  2. Tab order is title, destination, tags, template, save, cancel, and the order does not change when a template adds fields.
  3. Enter saves and Shift Enter adds a line break in a multi line field.
  4. Escape closes the panel and keeps the draft per CST-004.
  5. The destination picker is a listbox with type-ahead, so a folder can be chosen without arrow crawling.
  6. A selection clip uses the selection without asking, and the panel states which mode it is in.
  7. Every action has a keyboard path; no action exists only on hover.
- **Data:** none.
- **API and events:** none new; the panel calls the existing capture route.
- **UI:** clip panel and quick capture box with a visible focus ring and a stated mode line.
- **Repo placement:** `apps/extension/src/popup.ts` (extend), `apps/web/src/components/capture/` (extend), tests `apps/web/tests/capture-keyboard.test.ts` (new).
- **Dependencies:** CLP-001, QCP-001, CST-004.
- **Acceptance:**
  - [ ] A clip is saved with no pointer use.
  - [ ] Focus starts in the title field.
  - [ ] The destination picker accepts type-ahead.
  - [ ] Escape keeps the draft.
- **Test plan:** manual keyboard script on extension and web, unit on the tab order list.
- **Sources:** `apps/extension/src/popup.ts` (verified), `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[~]` the panel exists; keyboard paths are not specified.
- **Arabic and RTL:** the tab order follows the visual order in RTL, and type-ahead matches Arabic names without folding.

### CAX-002 Announce the capture result to a screen reader

- **Parent / sub-features:** CAX-001.
- **What it does:** After a capture the screen reader says what happened and where the item went, once, without stealing focus.
- **Rules and edge cases:**
  1. Success is announced as one line with the title and the destination.
  2. Failure is announced with the reason and the retry hint, as an assertive message.
  3. The announcement is a live region that already exists on the page; no new region is created per capture.
  4. A queued offline capture is announced as saved for later, not as failed.
  5. The announcement fires once even if the panel closes immediately.
  6. Announcements are suppressed while the user is typing in the panel until the save completes.
  7. The same wording is used on the web, the extension and the mobile sheet.
- **Data:** none.
- **API and events:** capture responses return the item title and destination for the announcement.
- **UI:** a polite live region for success, an assertive one for failure.
- **Repo placement:** `apps/web/src/components/capture/CaptureStatus.tsx` (new), `packages/core/src/a11y/` live region helper (extend), tests `apps/web/tests/capture-announce.test.ts` (new).
- **Dependencies:** CAX-001, CLP-001.
- **Acceptance:**
  - [ ] Success and failure announce once each.
  - [ ] An offline queue says saved for later.
  - [ ] Wording matches across the three surfaces.
- **Test plan:** manual screen reader script on two readers, unit on the message builder.
- **Sources:** `packages/core/src/a11y/wcag.ts` (verified live region helper), `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[ ]` no announcement exists.
- **Arabic and RTL:** the announcement text follows interface language and reads item titles as given.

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
- **What it does:** Every capture failure shows one plain sentence naming the cause and the next action, with the technical code behind a details toggle.
- **Rules and edge cases:**
  1. The message names the cause in user words: the page is too large, the connection dropped, the folder was removed, the file type is not supported.
  2. The message names one next action, and the action is a button, not only words.
  3. The technical code and the time are behind a details toggle, never in the main line.
  4. A failure keeps the draft, and the retry uses the same input id per CRL-001.
  5. The same cause uses the same wording on every surface.
  6. A failure that will not succeed on retry, such as an unsupported file type, has no retry button.
  7. The message is announced assertively (CAX-002) and stays on screen until dismissed or fixed.
- **Data:** none beyond the error code already stored.
- **API and events:** capture errors return a code and a suggested action key.
- **UI:** an inline error block above the save button with one line, one action and a details toggle.
- **Repo placement:** `packages/core/src/capture/errors.ts` (new), tests `packages/core/tests/capture-errors.test.ts` (new).
- **Dependencies:** CAX-002, CRL-005, CRL-006.
- **Acceptance:**
  - [ ] Each failure cause maps to one sentence and one action.
  - [ ] An unsupported type has no retry button.
  - [ ] The draft survives every failure.
- **Test plan:** unit on the error table, manual run of four failure cases, check of the details toggle.
- **Sources:** `packages/core/src/errors.ts` (verified error helper), our design.
- **Baseline:** `[ ]` capture errors are not mapped to user wording.
- **Arabic and RTL:** messages follow interface language; codes stay Latin.
