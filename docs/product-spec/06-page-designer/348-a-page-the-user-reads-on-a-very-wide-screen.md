# 06.348 Page designer: a page the user reads on a very wide screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page on a small screen is DSG-29400, two columns of text are DSG-32800, and the page's own styles live in `apps/web/app/globals.css`.

### DSG-34800 A page the user reads on a very wide screen

- **Parent / sub-features:** child of DSG-29400, children DSG-34800.1 (the width), DSG-34800.2 (the user), DSG-34800.3 (limits)
- **What it does:** Keeps a page's text at a readable width on a very wide screen, and never stretches a line across the whole width.
- **Rules and edge cases:**
  - 1. A page's text keeps a readable width on a wide screen, on the rule in DSG-29400.
  - 2. The app never stretches a line of text across the whole width, on the rule in DSG-34804.
  - 3. A user who opens it sees the same page centred, on the rule in DSG-34800.
  - 4. The app never changes the page's own margins for the width, on the rule in DSG-33300.
  - 5. A reader who looks sees the blocks in the page's own order, on the rule in DSG-34802.
  - 6. The app never counts the extra space as a new column, on the rule in DSG-34804.
  - 7. A user who narrows the window sees the page close to the small screen, on the rule in DSG-34801.
- **Data:** the page's own layout.
- **API and events:** none.
- **UI:** the page; states: wide screen.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Readable width.
  - [ ] No full width lines.
  - [ ] Page centred.
  - [ ] Margins kept.
  - [ ] Narrowing works.
- **Test plan:** unit (width path), manual script (open a page at 2560 wide).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` sets page styles at commit 37105ab and no rule covers a very wide screen.
- **Arabic and RTL:** The text sits at the reader's own starting edge, not the left edge.

### DSG-34801 A table on a very wide screen

- **Parent / sub-features:** child of DSG-34800, children DSG-34801.1 (the table), DSG-34801.2 (the user), DSG-34801.3 (limits)
- **What it does:** Gives a table's own columns the extra width, and never widens one column to fill the screen alone.
- **Rules and edge cases:**
  - 1. A table's columns share the extra width, on the rule in DSG-29400.
  - 2. The app never widens one column to fill the screen, on the rule in DSG-34804.
  - 3. A user who looks sees every column's own heading, on the rule in DSG-34801.
  - 4. The app never changes the column widths the user set, on the rule in DSG-34801.
  - 5. A reader who scrolls sees a heading stay in place, on the rule in DSG-34300.
  - 6. The app never counts the extra width as new columns, on the rule in DSG-34804.
  - 7. A user who narrows the window sees the table fit without a sideways scroll, on the rule in DSG-34800.
- **Data:** the page's own layout.
- **API and events:** none.
- **UI:** the page; states: wide table.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** DSG-34800.
- **Acceptance:**
  - [ ] Width shared.
  - [ ] No single wide column.
  - [ ] Headings shown.
  - [ ] User widths kept.
  - [ ] Fits when narrow.
- **Test plan:** unit (table path), manual script (open a wide table at 2560 wide).
- **Sources:** our design.
- **Baseline:** no rule covers a table on a very wide screen at commit 37105ab.
- **Arabic and RTL:** The first column sits at the reader's own starting edge.

### DSG-34802 A page with a picture that fills the width

- **Parent / sub-features:** child of DSG-34800, children DSG-34802.1 (the picture), DSG-34802.2 (the user), DSG-34802.3 (limits)
- **What it does:** Lets a picture use the whole width when the user says so, and never stretches one past its own sharpness.
- **Rules and edge cases:**
  - 1. A picture fills the width when the user says so, on the rule in DSG-29400.
  - 2. The app never stretches a picture past its own sharpness, on the rule in DSG-34804.
  - 3. A user who sets it sees the picture's own size in plain words, on the rule in DSG-34802.
  - 4. The app never changes the picture's own file for the width, on the rule in DSG-34802.
  - 5. A reader who looks sees a picture that is not blurred, on the rule in DSG-34800.
  - 6. The app never counts a stretched picture as a new one, on the rule in DSG-34804.
  - 7. A user who keeps it inside the text width sees it as any other picture, on the rule in DSG-34802.
- **Data:** the page's own layout.
- **API and events:** none.
- **UI:** the block editor; states: picture full width.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** DSG-34800.
- **Acceptance:**
  - [ ] Full width when asked.
  - [ ] Never past sharpness.
  - [ ] Size shown.
  - [ ] File kept.
  - [ ] Inside width works.
- **Test plan:** unit (picture path), manual script (set a small picture full width).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that fills the width at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-34803 A wide screen with the page printed from it

- **Parent / sub-features:** child of DSG-34800, children DSG-34803.1 (the print), DSG-34803.2 (the user), DSG-34803.3 (limits)
- **What it does:** Prints the page as the reader sees it on a narrow screen, and never prints the wide layout onto a sheet.
- **Rules and edge cases:**
  - 1. A print from a wide screen uses the narrow layout, on the rule in DSG-32700.
  - 2. The app never prints the wide layout onto a sheet, on the rule in DSG-34804.
  - 3. A user who prints sees a preview of the sheet, on the rule in DSG-34803.
  - 4. The app never changes the page's own text for a print, on the rule in DSG-34803.
  - 5. A reader who reads the sheet sees the same words as on screen, on the rule in DSG-34800.
  - 6. The app never counts a print as a page change, on the rule in DSG-34804.
  - 7. A user who prints a wide table sees the columns on the sheet, on the rule in DSG-34803.
- **Data:** the page's own layout.
- **API and events:** none.
- **UI:** the print preview; states: printed from wide.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** DSG-34800.
- **Acceptance:**
  - [ ] Narrow layout printed.
  - [ ] Never the wide one.
  - [ ] Preview shown.
  - [ ] Words kept.
  - [ ] Columns on the sheet.
- **Test plan:** unit (print path), manual script (print a page from a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers printing a page from a wide screen at commit 37105ab.
- **Arabic and RTL:** The sheet follows the reader's own reading direction.

### DSG-34804 What a wide screen never changes

- **Parent / sub-features:** child of DSG-34800, children DSG-34804.1 (the limits), DSG-34804.2 (the user), DSG-34804.3 (limits)
- **What it does:** Keeps a wide screen a change to how a page is drawn, and never a change to its blocks, its order or what a reader's own device shows.
- **Rules and edge cases:**
  - 1. A wide screen never changes the page's own blocks, on the rule in DSG-34804.
  - 2. A wide screen never changes the page's own order, on the rule in DSG-34804.
  - 3. A wide screen never changes the page's own tokens, on the rule in DSG-34804.
  - 4. A wide screen never changes the page's own name or address, on the rule in DSG-34804.
  - 5. A wide screen never changes what a reader's own device shows, on the rule in DSG-34804.
  - 6. A wide screen never changes another page's own layout, on the rule in DSG-34804.
  - 7. A wide screen never changes what a reader's own search finds, on the rule in DSG-34804.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any width.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** DSG-34800.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Order kept.
  - [ ] Tokens kept.
  - [ ] Other pages kept.
  - [ ] Other devices kept.
- **Test plan:** unit (no stored change), manual script (open a page at two widths and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what a wide screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
