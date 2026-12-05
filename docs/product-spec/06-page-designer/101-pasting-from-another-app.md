# 06.101 Page designer: pasting from another app

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. Formatting inside a block is DSG-8700; a link inside a block is DSG-10000.

### DSG-10200 Words pasted from a document

- **Parent / sub-features:** child of DSG-8700, children DSG-10200.1 (what is kept), DSG-10200.2 (what is dropped), DSG-10200.3 (limits)
- **What it does:** Keeps a pasted paragraph's words, its bold and its lists, and drops the other app's styling.
- **Rules and edge cases:**
  - 1. A paste keeps a paragraph's words, its bold, its italic and its lists, and it drops a font, a colour and a size.
  - 2. A paste of a heading keeps the words and drops the heading level, so the words land in the block the cursor was in.
  - 3. The app never keeps a table from another app's paste and lands its cells as words in one block, one row to a line.
  - 4. A paste of an image puts nothing on the page, since a block carries no image from a clipboard.
  - 5. A paste never adds a block to the page on its own, and the words land in the block the user pasted into.
  - 6. A paste of more than five thousand characters is refused in one line, so a whole document does not land in one block.
  - 7. The app never re-reads the clipboard after a paste and never watches it.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Words, bold, italic and lists kept.
  - [ ] Fonts and colours dropped.
  - [ ] Table lands as words.
  - [ ] Image paste adds nothing.
  - [ ] Five thousand character cap.
- **Test plan:** unit (paste cases from a word processor and a sheet), check the block after each.
- **Sources:** our design.
- **Baseline:** `[ ]` a text block holds plain words and the designer reads no clipboard today.
- **Arabic and RTL:** Pasted Arabic words keep their direction and land in the block's direction.

### DSG-10201 A paste that arrives as an image

- **Parent / sub-features:** child of DSG-10200, children DSG-10201.1 (a picture of words), DSG-10201.2 (the line), DSG-10201.3 (limits)
- **What it does:** Tells a user plainly that a picture of words cannot become words, rather than pasting nothing.
- **Rules and edge cases:**
  - 1. A paste whose clipboard holds only a picture puts nothing on the page and says in one line that a picture cannot become words.
  - 2. The app never reads the words out of a picture and never sends one anywhere to be read.
  - 3. A paste that holds a picture and words together keeps the words and drops the picture, and says nothing.
  - 4. The app never offers to make an image block from a paste, since a block carries no image.
  - 5. The one line appears once and goes, and the app never repeats it for the next paste.
  - 6. The app never stores a pasted picture, at any size, and keeps no copy of it.
  - 7. A paste of a link to a picture lands as a link, on the rule in DSG-10000, and never as the picture.
- **Data:** none.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-10200.
- **Acceptance:**
  - [ ] Picture paste adds nothing.
  - [ ] One line explains it.
  - [ ] No reading of a picture.
  - [ ] Mixed paste keeps the words.
  - [ ] No picture stored.
- **Test plan:** unit (picture paste, mixed paste), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no paste path exists.
- **Arabic and RTL:** The line is translated.

### DSG-10202 A paste of a list

- **Parent / sub-features:** child of DSG-10200, children DSG-10202.1 (lines), DSG-10202.2 (nesting), DSG-10202.3 (limits)
- **What it does:** Keeps a pasted list's lines and its nesting, and drops the other app's marks.
- **Rules and edge cases:**
  - 1. Each line of a pasted list becomes one line in the block, in the order it was copied.
  - 2. A nested line keeps one level of nesting, and the app drops the levels below that rather than drawing a deep tree.
  - 3. A numbered list keeps its numbers as words, since a block's list draws its own marks.
  - 4. A pasted list of boxes becomes a checklist block only where the user chooses that block kind first, and otherwise lands as words.
  - 5. The app never merges two pasted lines into one and never splits one line into two.
  - 6. An empty line in a pasted list stays as an empty line, and the app never removes it.
  - 7. A pasted list of more than two hundred lines is refused in one line, and nothing lands.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-10200.
- **Acceptance:**
  - [ ] One line per pasted line.
  - [ ] One nesting level kept.
  - [ ] Numbers kept as words.
  - [ ] Boxes need the checklist kind first.
  - [ ] Two hundred line cap.
- **Test plan:** unit (list pastes with nesting and empty lines), check a paste at the cap.
- **Sources:** our design.
- **Baseline:** `[ ]` no paste path and no checklist block kind exist.
- **Arabic and RTL:** Lines keep their own direction and the list mirrors.

### DSG-10203 A paste into a block that is full

- **Parent / sub-features:** child of DSG-10200, children DSG-10203.1 (the limit), DSG-10203.2 (the cursor), DSG-10203.3 (limits)
- **What it does:** Decides what a paste does when the block it lands in cannot take it whole.
- **Rules and edge cases:**
  - 1. A paste that would take a block past its character limit lands the part that fits and says in one line that the rest was left out.
  - 2. The app never splits a paste across two blocks and never makes a new block to hold the rest.
  - 3. The paste lands where the cursor stood and pushes the words after it along, as typing does.
  - 4. Where a block is already at its limit, the paste lands nothing and says so in one line.
  - 5. Undo after a paste removes the pasted words and leaves the block's own words as they were.
  - 6. The app never trims a paste's words to fit and never adds a mark where it cut.
  - 7. A paste into a block the user can only read is refused and the block is unchanged.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-10200.
- **Acceptance:**
  - [ ] Part that fits lands.
  - [ ] No split across blocks.
  - [ ] Lands at the cursor.
  - [ ] Nothing lands in a full block.
  - [ ] One undo step.
- **Test plan:** unit (paste at and past the limit), undo check.
- **Sources:** our design.
- **Baseline:** `[ ]` no paste path and no block character limit exist.
- **Arabic and RTL:** Direction independent.

### DSG-10204 What a paste does not bring

- **Parent / sub-features:** child of DSG-10200, children DSG-10204.1 (no styling), DSG-10204.2 (no comments), DSG-10204.3 (limits)
- **What it does:** Keeps another app's hidden parts out of a page.
- **Rules and edge cases:**
  - 1. A paste brings no comment, no tracked change and no note from the other app, and the app never reads those parts.
  - 2. A paste brings no style of its own, so a block's look stays with the app's tokens, as DSG-9201 says.
  - 3. The app never keeps a link to the other app's file and never shows where the words came from.
  - 4. A paste never carries a script, a field or a hidden part of the copied document, and the app drops anything it does not draw.
  - 5. The app never reads a pasted document's properties, its author or its dates.
  - 6. No copy says a paste keeps a document's layout, since a block has one column.
  - 7. The help states in one sentence that a paste keeps words, bold, italic and lists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10200.
- **Acceptance:**
  - [ ] No comments or tracked changes.
  - [ ] No styling.
  - [ ] No link to the other file.
  - [ ] No hidden parts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (paste a document with a comment and a tracked change).
- **Sources:** our design.
- **Baseline:** `[ ]` no paste path exists.
- **Arabic and RTL:** The sentence is translated.
