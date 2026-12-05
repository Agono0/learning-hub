# 06.54 Page designer: editing on a small screen

Repo checked at commit 60380c19. Template: `../00-entry-template.md`. Baseline read from the board code, the block settings panel and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Breakpoints for viewing a page are DSG-900s; this covers editing on a phone.

### DSG-5400 What a phone can do in the designer

- **Parent / sub-features:** child of DSG-1400, children DSG-5400.1 (capabilities), DSG-5400.2 (limits), DSG-5400.3 (message)
- **What it does:** States plainly which editing actions work on a phone, so a user does not discover the gaps by trying.
- **Rules and edge cases:**
  - 1. On a phone width, a user can open pages, edit block text, change block settings, move blocks with the keyboard or a long drag, and share.
  - 2. A user cannot place a block at an arbitrary position or resize to an arbitrary size on a phone, since the grid is not shown at that width.
  - 3. A user can still set a block's position and size by value from its settings on a phone (DSG-4704 rule 2).
  - 4. The designer states its phone limits in one line the first time it opens at a phone width, and never again after dismissal.
  - 5. No action is offered on a phone that then fails; the action is absent instead.
  - 6. Every capability listed above works offline, since editing is local (DSG-402).
  - 7. A test asserts the phone width hides the grid and keeps the value fields.
- **Data:** capability set per width.
- **API and events:** none.
- **UI:** a one line limits notice.
- **Repo placement:** board, block settings.
- **Dependencies:** DSG-1400.
- **Acceptance:**
  - [ ] Listed capabilities work on a phone.
  - [ ] Grid placement absent, value fields present.
  - [ ] Limits stated once.
  - [ ] No action that fails.
- **Test plan:** phone width pass, unit (capability set).
- **Sources:** our design.
- **Baseline:** `[ ]` no phone capability statement.
- **Arabic and RTL:** The notice is translated; the phone layout mirrors.

### DSG-5401 The block settings panel on a phone

- **Parent / sub-features:** child of DSG-5400, children DSG-5401.1 (layout), DSG-5401.2 (keyboard), DSG-5401.3 (limits)
- **What it does:** Keeps the settings panel usable on a phone, where it cannot sit beside the page.
- **Rules and edge cases:**
  - 1. On a phone the panel opens as a full height sheet over the page, with a visible close control and a title naming the block.
  - 2. The sheet does not cover the block it edits when opened from the block, since the block is behind it and the panel states the block's name.
  - 3. Editing a value in the sheet applies on change, and closing the sheet keeps the change as one undoable step (DSG-4302).
  - 4. The keyboard opening never hides the field being edited, and the sheet scrolls the field into view.
  - 5. The sheet is dismissable with a swipe or the close control, and both discard nothing.
  - 6. A test asserts a change made in the sheet survives closing it.
- **Data:** panel layout.
- **API and events:** none.
- **UI:** a full height settings sheet.
- **Repo placement:** block settings, styles.
- **Dependencies:** DSG-5400.
- **Acceptance:**
  - [ ] Full height sheet with a close control.
  - [ ] Block name in the title.
  - [ ] Changes apply and survive closing.
  - [ ] Field never hidden by the keyboard.
- **Test plan:** phone pass, unit (change persistence).
- **Sources:** our design.
- **Baseline:** `[ ]` no phone panel layout.
- **Arabic and RTL:** The sheet mirrors; fields follow their own direction.

### DSG-5402 A page too wide for a phone

- **Parent / sub-features:** child of DSG-5400, children DSG-5402.1 (view), DSG-5402.2 (editing), DSG-5402.3 (limits)
- **What it does:** Decides what a phone shows for a page designed at a desktop width, since squeezing it would misrepresent it.
- **Rules and edge cases:**
  - 1. A page whose blocks are laid out for a wider width shows at that width with horizontal panning, rather than reflowing on a phone.
  - 2. A line states that the page is wider than the screen and can be panned, once per open.
  - 3. Editing on a phone at that width is limited to text and settings, and no drag is offered, since dragging while panning conflicts.
  - 4. The page never reflows silently for editing, since that would change what the user thinks they are editing.
  - 5. Sharing and export are unaffected by the phone's width.
  - 6. No copy says the page is broken or not supported on a phone.
  - 7. A test asserts a wide page pans and does not reflow in the designer.
- **Data:** page width per layout.
- **API and events:** none.
- **UI:** a panning canvas with one line.
- **Repo placement:** board, styles.
- **Dependencies:** DSG-5400, DSG-900.
- **Acceptance:**
  - [ ] Pans, does not reflow.
  - [ ] Line states the width once.
  - [ ] Text and settings editing only.
  - [ ] Share and export unaffected.
- **Test plan:** phone pass on a wide page, unit (no reflow).
- **Sources:** our design.
- **Baseline:** `[ ]` no wide page rule.
- **Arabic and RTL:** Panning direction follows the page direction.

### DSG-5403 Sharing from a phone

- **Parent / sub-features:** child of DSG-5400, children DSG-5403.1 (share), DSG-5403.2 (preview), DSG-5403.3 (limits)
- **What it does:** Keeps the share flow and the pre-share check usable on a phone, since sharing is often the point of opening the designer there.
- **Rules and edge cases:**
  - 1. The pre-share check panel (DSG-4500) opens as a sheet on a phone, with the same five checks.
  - 2. The guest preview (DSG-4800) opens full screen on a phone, with the width options available.
  - 3. The share action produces a link the user can copy or send through the platform's own share sheet, and the app never sends it itself.
  - 4. A page that fails a blocking check (DSG-4502) shows the same refusal on a phone, with the fixing action.
  - 5. The two share options for a bound page are offered as two labelled choices, not a dropdown.
  - 6. No copy says a link was sent, since the app does not send it.
  - 7. A test asserts the phone share flow has the same checks and options as the desktop one.
- **Data:** share flow state.
- **API and events:** none.
- **UI:** sheets for the check and the preview.
- **Repo placement:** sharing, styles.
- **Dependencies:** DSG-5400, DSG-4500.
- **Acceptance:**
  - [ ] Same five checks on a phone.
  - [ ] Full screen preview with width options.
  - [ ] Link copied or shared by the user.
  - [ ] Two labelled choices for a bound page.
- **Test plan:** phone pass through sharing, unit (parity).
- **Sources:** our design.
- **Baseline:** `[ ]` no phone share flow.
- **Arabic and RTL:** Sheets and choices are translated and mirrored.

### DSG-5404 What the phone designer does not offer

- **Parent / sub-features:** child of DSG-5400, children DSG-5404.1 (omitted), DSG-5404.2 (wording), DSG-5404.3 (limits)
- **What it does:** Lists what is deliberately absent on a phone, so the absence reads as a decision.
- **Rules and edge cases:**
  - 1. Absent on a phone: the grid, drag placement, drag resize, multi-select by marquee, and the board wide check.
  - 2. Each absent action is also absent from the shortcut help at that width (DSG-4703 rule 5).
  - 3. No copy says the designer is fully featured on a phone, or that it is desktop only.
  - 4. The phone designer never offers a simplified mode or a different feature set by another name.
  - 5. Opening the same page on a wider device restores the full set, with no migration or conversion step.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts the five absent actions are not rendered at phone width.
- **Data:** omitted action list.
- **API and events:** none.
- **UI:** none beyond the limits notice.
- **Repo placement:** board, strings.
- **Dependencies:** DSG-5400.
- **Acceptance:**
  - [ ] Five actions named as absent.
  - [ ] Absent from shortcut help too.
  - [ ] No desktop only or fully featured claim.
  - [ ] Full set returns on a wider device.
- **Test plan:** phone pass, unit (render check).
- **Sources:** our design.
- **Baseline:** `[ ]` no omitted list.
- **Arabic and RTL:** The list is translated.
