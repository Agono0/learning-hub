# 06.48 Page designer: seeing a page the way a guest sees it

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the sharing and guest view code plus the board's page menu. Everything below is our design unless a Sources line says otherwise. What a guest link exposes is DSG-2905; this covers the preview a designer uses before sharing.

### DSG-4800 A preview as a guest

- **Parent / sub-features:** child of DSG-2900, children DSG-4800.1 (preview), DSG-4800.2 (fidelity), DSG-4800.3 (limits)
- **What it does:** Shows the designer exactly what a guest would see, before a link goes to anyone.
- **Rules and edge cases:**
  - 1. The page menu has one action that opens the page in guest preview, using the same renderer the guest view uses.
  - 2. The preview shows the page at the guest's width, with the guest's chrome and without any editing controls.
  - 3. Bound values appear frozen, as they would for a guest (DSG-3804 rule 3).
  - 4. The preview is not a link and cannot be opened by anyone else.
  - 5. Leaving the preview returns to the designer at the same scroll position.
  - 6. The preview never writes anything and never changes the page's access state.
  - 7. A test asserts the preview and the real guest view render from the same component.
- **Data:** preview state.
- **API and events:** none.
- **UI:** a guest preview action in the page menu.
- **Repo placement:** sharing, board.
- **Dependencies:** DSG-2900.
- **Acceptance:**
  - [ ] One action, same renderer.
  - [ ] Guest width and chrome.
  - [ ] Frozen values.
  - [ ] No link created.
- **Test plan:** unit (shared component), visual check of the preview.
- **Sources:** our design.
- **Baseline:** `[ ]` no guest preview.
- **Arabic and RTL:** The preview follows the page's direction; chrome is translated.

### DSG-4801 Previewing on a small screen

- **Parent / sub-features:** child of DSG-4800, children DSG-4801.1 (sizes), DSG-4801.2 (reflow), DSG-4801.3 (limits)
- **What it does:** Lets a designer check a page at a phone width, since a link is often opened on a phone.
- **Rules and edge cases:**
  - 1. The preview offers three widths: the current window, a phone width and a tablet width, labelled by name and not by pixels alone.
  - 2. Changing width reflows blocks using the app's breakpoints (DSG-900) and never edits the page.
  - 3. A block that cannot fit the chosen width is shown as it would appear to a guest, including its failure state if it has one.
  - 4. The preview does not simulate a different device's fonts or platform chrome, and says so in one line.
  - 5. Switching width keeps the preview's scroll position where the same block is visible.
  - 6. No copy claims the preview matches every device.
  - 7. A test asserts preview widths use the same breakpoints as the guest view.
- **Data:** preview width.
- **API and events:** none.
- **UI:** three width options in the preview.
- **Repo placement:** sharing, board.
- **Dependencies:** DSG-4800.
- **Acceptance:**
  - [ ] Three widths, named.
  - [ ] Same breakpoints as the guest view.
  - [ ] Never edits the page.
  - [ ] No every device claim.
- **Test plan:** unit (breakpoint parity), visual check at each width.
- **Sources:** our design.
- **Baseline:** `[ ]` no width preview.
- **Arabic and RTL:** Widths apply in both directions; the line is translated.

### DSG-4802 Previewing a page with a source

- **Parent / sub-features:** child of DSG-4800, children DSG-4802.1 (bound), DSG-4802.2 (empty), DSG-4802.3 (limits)
- **What it does:** Shows what a guest sees for a bound page, including the empty states, since that is where a share most often disappoints.
- **Rules and edge cases:**
  - 1. The preview states which share mode the page is in and what the guest will see for bound blocks.
  - 2. If the page is bound and no share mode has been chosen, the preview shows both outcomes: frozen values and bindings removed, one after the other, labelled.
  - 3. The preview's frozen values are read once when the preview opens and do not refresh while it is open.
  - 4. A block with no value shows the empty line a guest would see (DSG-3802), not a zero.
  - 5. The preview never shows the designer's live values changing under them.
  - 6. No copy says the guest sees live data, because a guest never does.
  - 7. A test asserts a bound block in preview does not re-read on a source change.
- **Data:** preview values.
- **API and events:** none.
- **UI:** a mode line and a two outcome view when unset.
- **Repo placement:** sharing, block binding.
- **Dependencies:** DSG-4800, DSG-3804.
- **Acceptance:**
  - [ ] Share mode stated.
  - [ ] Both outcomes shown when unset.
  - [ ] Values read once.
  - [ ] Empty states, never zeros.
- **Test plan:** unit (single read), integration (unset mode preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no bound preview rules.
- **Arabic and RTL:** Labels translated; values use locale formats.

### DSG-4803 The preview and the guest's own settings

- **Parent / sub-features:** child of DSG-4800, children DSG-4803.1 (settings), DSG-4803.2 (honesty), DSG-4803.3 (limits)
- **What it does:** States what the preview cannot reproduce about the guest, so a designer does not over-trust it.
- **Rules and edge cases:**
  - 1. The preview uses the designer's own language, theme and text size, not the guest's.
  - 2. A line in the preview says the guest's own language, theme and text size will apply.
  - 3. The preview cannot show a guest's screen reader behaviour, and does not claim to.
  - 4. The preview does not simulate a guest on a metered connection or a slow device.
  - 5. The preview uses the page's own direction, which the guest also gets.
  - 6. No copy calls the preview an exact copy of what a guest sees.
  - 7. A test asserts the honesty line is present whenever the preview opens.
- **Data:** honesty line text.
- **API and events:** none.
- **UI:** one line in the preview.
- **Repo placement:** sharing, strings.
- **Dependencies:** DSG-4800.
- **Acceptance:**
  - [ ] Designer settings used, stated.
  - [ ] Guest language, theme and text size named.
  - [ ] No screen reader claim.
  - [ ] No exact copy claim.
- **Test plan:** copy review, unit (line presence).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.

### DSG-4804 What the guest preview is not

- **Parent / sub-features:** child of DSG-4800, children DSG-4804.1 (no test link), DSG-4804.2 (wording), DSG-4804.3 (limits)
- **What it does:** Keeps the preview from being used as a way to share early or to check access, since it does neither.
- **Rules and edge cases:**
  - 1. The preview creates no link, no token and no access record.
  - 2. It cannot be opened on another device or sent to anyone.
  - 3. It does not verify that a guest link works, and the app states that checking a link is a separate action (DSG-2903).
  - 4. No copy calls the preview a test link or a share preview link.
  - 5. Closing the preview discards everything it read, including frozen values.
  - 6. The preview is unavailable for a page that has never been saved, with one line saying so.
  - 7. A test asserts no access record is created by opening the preview.
- **Data:** none.
- **API and events:** none.
- **UI:** the preview screen.
- **Repo placement:** sharing.
- **Dependencies:** DSG-4800.
- **Acceptance:**
  - [ ] No link or token.
  - [ ] Cannot be sent.
  - [ ] Does not verify a link.
  - [ ] Discards values on close.
- **Test plan:** unit (no access record), integration (unsaved page).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
