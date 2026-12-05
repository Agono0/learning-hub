# 06.56 Page designer: emoji and special characters in page text

Repo checked at commit c42c699b. Template: `../00-entry-template.md`. Baseline read from the text block code and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Keyboard entry and selection are DSG-4700s; this covers characters that are not ordinary letters.

### DSG-5600 Typing an emoji into page text

- **Parent / sub-features:** child of DSG-4700, children DSG-5600.1 (entry), DSG-5600.2 (storage), DSG-5600.3 (limits)
- **What it does:** Lets a designer put an emoji in text without it breaking the block's layout or its direction.
- **Rules and edge cases:**
  - 1. An emoji can be typed from the device keyboard or picked from the system emoji panel, and there is no in-app emoji picker.
  - 2. An emoji is stored as characters in the text, never as an image, so it scales with the text size and can be edited like any other character.
  - 3. An emoji counts as one character for the text limit but takes two or more code units, and the limit is measured in characters so the count shown matches what the designer typed.
  - 4. Deleting an emoji deletes the whole emoji, never half of it, since a half leaves invalid text.
  - 5. An emoji at the start of a line in right-to-left text keeps the line's direction rather than forcing it to left to right.
  - 6. A test asserts an emoji is deleted whole and that the character count matches the visible characters.
  - 7. A test asserts an emoji does not flip a right-to-left line's direction.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block editor.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-4700.
- **Acceptance:**
  - [ ] Stored as characters.
  - [ ] Counted as one character.
  - [ ] Deleted whole.
  - [ ] Never flips a right-to-left line.
- **Test plan:** unit (counting and deletion), visual check in both directions.
- **Sources:** our design.
- **Baseline:** `[ ]` no emoji rules.
- **Arabic and RTL:** Covered by rule 5.

### DSG-5601 A character the page font cannot draw

- **Parent / sub-features:** child of DSG-5600, children DSG-5601.1 (fallback), DSG-5601.2 (notice), DSG-5601.3 (limits)
- **What it does:** Handles a character outside the chosen font's coverage, such as a symbol or a script the font lacks.
- **Rules and edge cases:**
  - 1. A character the page font lacks is drawn with the next font in the fallback list, and the designer sees it drawn, not as an empty box.
  - 2. The block settings state that some characters come from a fallback font, in one line, naming how many.
  - 3. The designer cannot change the fallback list, and there is no font upload.
  - 4. Where no installed font can draw the character, the designer sees a placeholder box and the block settings state that one character cannot be drawn.
  - 5. A page is never blocked from saving or sharing because a character cannot be drawn.
  - 6. The notice names the character's position in the block so the designer can find it.
  - 7. A test asserts an uncovered character produces the notice and the placeholder.
- **Data:** font coverage per block.
- **API and events:** none.
- **UI:** a line in block settings.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-5600.
- **Acceptance:**
  - [ ] Fallback font drawn.
  - [ ] Count stated.
  - [ ] Undrawable character marked with its position.
  - [ ] Never blocks save or share.
- **Test plan:** unit (coverage fixtures), visual check with a symbol font.
- **Sources:** our design.
- **Baseline:** `[ ]` no coverage notice.
- **Arabic and RTL:** Not applicable beyond the fallback order.

### DSG-5602 Characters that change how text is read

- **Parent / sub-features:** child of DSG-5600, children DSG-5602.1 (invisible), DSG-5602.2 (bidi), DSG-5602.3 (limits)
- **What it does:** Handles the characters that are invisible or that reorder text, since a page can look different from what its characters say.
- **Rules and edge cases:**
  - 1. Zero width and other invisible characters are kept as typed and never stripped, since a designer may paste them deliberately.
  - 2. The designer can turn on a display of invisible characters in the block settings, which shows each one as a small mark.
  - 3. Direction override characters are drawn as marks when the display is on, and the block settings state that the block contains one.
  - 4. The designer cannot remove direction override characters in bulk, since removing them changes what the text says.
  - 5. A pasted string containing a direction override shows the notice before the block is placed, so the designer knows.
  - 6. A test asserts the notice appears for a pasted override and that the characters are kept.
  - 7. A test asserts the invisible character display can be turned off again.
- **Data:** block text, display setting.
- **API and events:** none.
- **UI:** a display toggle and a notice.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-5600.
- **Acceptance:**
  - [ ] Invisible characters kept.
  - [ ] Display toggle.
  - [ ] Override characters noticed.
  - [ ] No bulk removal.
- **Test plan:** unit (paste fixture), visual check with the display on.
- **Sources:** our design.
- **Baseline:** `[ ]` no invisible character handling.
- **Arabic and RTL:** This entry is mostly about direction characters.

### DSG-5603 Special characters in a block's name

- **Parent / sub-features:** child of DSG-5600, children DSG-5603.1 (allowed), DSG-5603.2 (search), DSG-5603.3 (limits)
- **What it does:** Keeps block names usable in the page tree when they contain emoji or symbols.
- **Rules and edge cases:**
  - 1. A block name accepts emoji and symbols, since a name is a label for the designer only.
  - 2. Search over block names matches emoji by the character typed and by nothing else, and there is no emoji name search.
  - 3. A name made only of emoji is allowed, and the page tree shows it as typed.
  - 4. An emoji in a name never changes the block's kind or its icon.
  - 5. A name with only invisible characters is refused, since the block would be unfindable, with the reason stated.
  - 6. A test asserts an emoji name is searchable by that emoji and that an invisible-only name is refused.
  - 7. A test asserts an emoji in a name does not change the block's kind.
- **Data:** block names.
- **API and events:** none.
- **UI:** the page tree.
- **Repo placement:** board, page tree.
- **Dependencies:** DSG-5600, DSG-4900.
- **Acceptance:**
  - [ ] Emoji allowed in names.
  - [ ] Matched by the character only.
  - [ ] Invisible-only names refused with a reason.
  - [ ] Kind unchanged.
- **Test plan:** unit (name validation), integration (search a name).
- **Sources:** our design.
- **Baseline:** `[ ]` no name rules for emoji.
- **Arabic and RTL:** Names keep their own direction.

### DSG-5604 What emoji support does not include

- **Parent / sub-features:** child of DSG-5600, children DSG-5604.1 (no picker), DSG-5604.2 (no stickers), DSG-5604.3 (limits)
- **What it does:** Keeps the boundary clear between typing a character and adding a picture or an animation.
- **Rules and edge cases:**
  - 1. There is no in-app emoji picker, no sticker set and no reaction picker in the designer.
  - 2. Emoji are never animated by the app, and no copy offers animated emoji.
  - 3. There is no emoji set to install, since emoji come from the device.
  - 4. How an emoji looks depends on the device's own emoji font, and the help states that in one line.
  - 5. No copy promises that an emoji looks the same on every device.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no picker route exists and no string promises identical rendering.
- **Data:** help text.
- **API and events:** none.
- **UI:** one line in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-5600.
- **Acceptance:**
  - [ ] No picker or stickers.
  - [ ] No animation.
  - [ ] Device font dependency stated.
  - [ ] No identical rendering promise.
- **Test plan:** copy review, unit (no picker route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
