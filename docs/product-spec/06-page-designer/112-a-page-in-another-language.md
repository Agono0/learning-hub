# 06.112 Page designer: a page written in another language

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes and `docs/product-spec/research/cldr-arabic-numbers-dates-bidi-04.md`. Text pairs per surface are DSG-9300; a page's name is DSG-10600.

### DSG-11300 A page whose words are not the device's language

- **Parent / sub-features:** child of DSG-6000, children DSG-11300.1 (direction), DSG-11300.2 (the app's own words), DSG-11300.3 (limits)
- **What it does:** Draws a page's own words in the direction they were written, whatever language the device uses.
- **Rules and edge cases:**
  - 1. A block's words take their direction from the first strong letter in the block, so an Arabic block draws right to left on an English device.
  - 2. The app's own words around the page, such as the block handles and the page's actions, follow the device's language and direction.
  - 3. A block mixing two languages keeps each run as the user wrote it, and the app never reorders the runs.
  - 4. A block's alignment follows its own direction, so a right to left block starts at the right of the page's column.
  - 5. The app never adds a direction mark to a user's words, so a copy of them reads the same elsewhere.
  - 6. A page's name follows its own words, on the rule in DSG-10600, and the app never forces it to the device's direction.
  - 7. A block whose words are only digits or punctuation draws in the page's own direction, since no letter decides it.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Direction from the words.
  - [ ] App's words follow the device.
  - [ ] Mixed runs kept.
  - [ ] Alignment follows the block.
  - [ ] No direction marks added.
- **Test plan:** visual check of an Arabic block on an English device and the reverse; unit (direction from the first strong letter).
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` a block draws its words in the page's direction and nothing reads the words for their own direction.
- **Arabic and RTL:** This entry is the direction case itself.

### DSG-11301 Numbers and dates in a page

- **Parent / sub-features:** child of DSG-11300, children DSG-11301.1 (digits), DSG-11301.2 (dates), DSG-11301.3 (limits)
- **What it does:** Keeps figures in a user's words as they typed them, and dates in the reader's own form.
- **Rules and edge cases:**
  - 1. Digits a user typed are drawn as typed, and the app never converts Arabic digits to Western ones or the reverse.
  - 2. A number inside Arabic words sits where the user put it, and the app never moves it to the other end of the line.
  - 3. A date the app writes, such as a printed sheet's day, follows the device's own form and language, on the rule in DSG-9500.
  - 4. The app never reformats a date a user typed, since that is the user's text and not the app's.
  - 5. A list's numbers follow the list's own direction, and the app never draws them on the wrong side.
  - 6. A table's figures follow their cell's direction, on the rule in DSG-10400.
  - 7. The app never shows a figure in one form on screen and another in a print.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-11300.
- **Acceptance:**
  - [ ] Digits as typed.
  - [ ] Numbers stay where the user put them.
  - [ ] App's dates follow the device.
  - [ ] User's dates never reformatted.
  - [ ] Same form on screen and paper.
- **Test plan:** unit (digits and dates across both languages), visual check of a printed sheet.
- **Sources:** our design, with the digit forms recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no page draws figures of its own today.
- **Arabic and RTL:** Figures sit on the start side of the line in each direction.

### DSG-11302 A shared page in the reader's language

- **Parent / sub-features:** child of DSG-11300, children DSG-11302.1 (the page's words), DSG-11302.2 (the app's words), DSG-11302.3 (limits)
- **What it does:** Keeps an owner's words as written for a reader whose device is in another language.
- **Rules and edge cases:**
  - 1. A reader sees the page's words as the owner wrote them, in their own direction, and the app never translates them.
  - 2. The app's own words on the reader's screen follow the reader's device language.
  - 3. A reader whose device runs right to left sees an English page's words left to right inside a right to left frame.
  - 4. The app never offers a reader a translation control and never shows a machine translation, on the rule in MKT-9204.
  - 5. The page's name keeps its own direction, and the app never reorders it into the reader's.
  - 6. A printed sheet follows the page's direction rather than the printing device's, on the rule in DSG-9500.
  - 7. The app never tells the owner which language a reader's device uses.
- **Data:** page.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-11300.
- **Acceptance:**
  - [ ] Words as written.
  - [ ] App's words in the reader's language.
  - [ ] No translation control.
  - [ ] Name keeps its direction.
  - [ ] No reader language told to the owner.
- **Test plan:** visual check of an English page on an Arabic device and the reverse.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** This entry is the direction case.

### DSG-11303 Typing in a block in the other direction

- **Parent / sub-features:** child of DSG-11300, children DSG-11303.1 (the cursor), DSG-11303.2 (mixing), DSG-11303.3 (limits)
- **What it does:** Keeps the cursor and the keyboard sensible when a user types in the other direction mid sentence.
- **Rules and edge cases:**
  - 1. The cursor follows the direction of the letters around it, and the app never jumps it to the other end of the line.
  - 2. A user typing Arabic inside an English sentence sees the new letters appear where the cursor stands.
  - 3. The block's own direction follows its first strong letter as the user types, and the app never flips the block on every keystroke.
  - 4. Deleting a letter at the boundary between two directions removes the letter before the cursor, whatever its direction.
  - 5. The app never moves a user's punctuation to the other end of a run.
  - 6. A block that starts with a number draws in the page's direction until a letter is typed, on the rule in DSG-11300.
  - 7. The app never converts a letter typed in one script into the other.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-11300.
- **Acceptance:**
  - [ ] Cursor follows the letters around it.
  - [ ] New letters land at the cursor.
  - [ ] Block direction steady while typing.
  - [ ] Deletion removes the letter before the cursor.
  - [ ] No script conversion.
- **Test plan:** device check typing a mixed sentence, unit (deletion at a boundary).
- **Sources:** our design.
- **Baseline:** `[ ]` no block reads its words for direction.
- **Arabic and RTL:** This entry is the direction case.

### DSG-11304 What the page's language does not change

- **Parent / sub-features:** child of DSG-11300, children DSG-11304.1 (no page language), DSG-11304.2 (no per block setting), DSG-11304.3 (limits)
- **What it does:** Keeps the app from adding a language setting to a page or a block, since the words already say it.
- **Rules and edge cases:**
  - 1. A page carries no language setting and a block carries none, and the app never offers one.
  - 2. The app never infers a page's language into a setting and never stores one.
  - 3. A page's language never changes its text pairs, its surfaces or its spacing, on the rule in DSG-9300.
  - 4. The app never marks a page as needing translation and never counts a page's languages.
  - 5. The app never changes a page's name to match the device's language.
  - 6. No copy says a page is in a particular language.
  - 7. The help states in one sentence that a page's words keep the direction they were written in.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11300.
- **Acceptance:**
  - [ ] No page or block language setting.
  - [ ] No stored language.
  - [ ] Nothing else changed by language.
  - [ ] No translation mark.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no language field on a page or block.
- **Sources:** our design.
- **Baseline:** `[ ]` no language setting exists.
- **Arabic and RTL:** The sentence is translated.
