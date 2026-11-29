# 06.78 Page designer: a page opened on a small screen

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from the designer shell and the grid code. Everything below is our design unless a Sources line says otherwise. The grid is DSG-200 and blocks are DSG-1100s; this covers a phone width.

### DSG-7800 The grid on a narrow screen

- **Parent / sub-features:** child of DSG-200, children DSG-7800.1 (columns), DSG-7800.2 (stacking), DSG-7800.3 (limits)
- **What it does:** Keeps a page readable on a phone without changing what the user built.
- **Rules and edge cases:**
  - 1. On a narrow screen the grid shows fewer columns, and a block wider than the screen fills the width.
  - 2. Blocks are drawn in reading order and never overlap when the columns are fewer than the page was built for.
  - 3. The stored layout is not changed by opening the page narrow.
  - 4. The page never shows a message telling the user to use a computer.
  - 5. A test asserts no overlap on a narrow screen.
  - 6. A test asserts the stored layout is unchanged.
  - 7. A test asserts no use a computer message exists.
- **Data:** block position, size.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-200.
- **Acceptance:**
  - [ ] Fewer columns.
  - [ ] No overlap.
  - [ ] Layout unchanged.
  - [ ] No desktop message.
- **Test plan:** unit (narrow draw), integration (open narrow).
- **Sources:** our design.
- **Baseline:** `[ ]` narrow behaviour unstated.
- **Arabic and RTL:** The narrow grid mirrors.

### DSG-7801 Editing a block on a narrow screen

- **Parent / sub-features:** child of DSG-7800, children DSG-7801.1 (settings), DSG-7801.2 (drag), DSG-7801.3 (limits)
- **What it does:** Keeps editing possible with a thumb, since a phone is where a page often gets read.
- **Rules and edge cases:**
  - 1. A block's settings open full width on a narrow screen and close back to the page.
  - 2. Moving a block on a narrow screen uses the same drag and snaps to the narrow columns, and the stored position stays in the wide grid's terms.
  - 3. A drag that would land outside the wide grid is clamped to the last valid position (DSG-7700 rule 1).
  - 4. The app never disables moving on a narrow screen.
  - 5. A test asserts settings open full width.
  - 6. A test asserts a narrow drag stores a valid wide position.
  - 7. A test asserts moving stays available.
- **Data:** block position, settings.
- **API and events:** none.
- **UI:** the block settings and grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7800.
- **Acceptance:**
  - [ ] Settings full width.
  - [ ] Drag works.
  - [ ] Clamped.
  - [ ] Never disabled.
- **Test plan:** unit (drag mapping), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` narrow editing unstated.
- **Arabic and RTL:** Settings mirror.

### DSG-7802 A page built on a phone, opened on a wide screen

- **Parent / sub-features:** child of DSG-7800, children DSG-7802.1 (spread), DSG-7802.2 (gaps), DSG-7802.3 (limits)
- **What it does:** Keeps a page built narrow from looking stretched or broken when it is opened wide.
- **Rules and edge cases:**
  - 1. A page built on a narrow screen keeps the positions it was saved with, and blocks do not stretch to fill a wide screen.
  - 2. Gaps to the right of a narrow layout are empty, and the app does not fill them.
  - 3. The page's content stays left aligned in a left to right layout and right aligned in a mirrored one.
  - 4. The app never re-flows a page to fill a wide screen.
  - 5. A test asserts block widths are unchanged on a wide screen.
  - 6. A test asserts gaps stay empty.
  - 7. A test asserts alignment follows the direction.
- **Data:** block position, size.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7800.
- **Acceptance:**
  - [ ] No stretching.
  - [ ] Gaps empty.
  - [ ] Alignment follows direction.
  - [ ] No re-flow.
- **Test plan:** unit (widths), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` wide open unstated.
- **Arabic and RTL:** Alignment mirrors.

### DSG-7803 Zoom on a narrow screen

- **Parent / sub-features:** child of DSG-7800, children DSG-7803.1 (zoom), DSG-7803.2 (text), DSG-7803.3 (limits)
- **What it does:** Lets a user enlarge a page without breaking the layout.
- **Rules and edge cases:**
  - 1. The page can be zoomed with the device's own gesture, and blocks scale together.
  - 2. Text inside a block grows with the zoom and is never cut off, and a block grows in height to hold it.
  - 3. Zoom is not saved with the page, and a fresh open starts at the default.
  - 4. The app has no zoom control of its own, since the device provides one.
  - 5. A test asserts text is not cut at the largest zoom.
  - 6. A test asserts a block grows in height.
  - 7. A test asserts zoom is not stored.
- **Data:** none.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7800.
- **Acceptance:**
  - [ ] Device zoom works.
  - [ ] Text not cut.
  - [ ] Blocks grow.
  - [ ] Zoom not saved.
- **Test plan:** visual check (largest zoom), unit (no stored zoom).
- **Sources:** our design.
- **Baseline:** `[ ]` zoom behaviour unstated.
- **Arabic and RTL:** Zoom keeps the mirrored layout.

### DSG-7804 What a small screen does not promise

- **Parent / sub-features:** child of DSG-7800, children DSG-7804.1 (no separate layout), DSG-7804.2 (wording), DSG-7804.3 (limits)
- **What it does:** Keeps the app from promising a phone layout that it does not build.
- **Rules and edge cases:**
  - 1. There is no separate phone layout to edit, and no mobile view to switch to.
  - 2. No copy calls the narrow view a preview, a mobile version or a responsive mode.
  - 3. The app never asks the user to build a page twice for two screen sizes.
  - 4. The help states that a page keeps its layout and narrow screens draw it narrower, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no separate layout path exists.
  - 7. A test asserts no preview mode exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7800.
- **Acceptance:**
  - [ ] One layout.
  - [ ] No mobile view.
  - [ ] Not called a preview.
  - [ ] Help states it.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
