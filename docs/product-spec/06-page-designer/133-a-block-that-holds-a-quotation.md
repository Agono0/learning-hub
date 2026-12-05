# 06.133 Page designer: a block that holds a quotation

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/design-tokens/index.ts` carries the app's own type tokens. Text contrast is DSG-1200, a long block is DSG-12900 and the page's accent is DSG-13200.

### DSG-13400 A quotation in its own block

- **Parent / sub-features:** child of DSG-2000, children DSG-13400.1 (the text), DSG-13400.2 (the mark), DSG-13400.3 (limits)
- **What it does:** Sets a quotation apart from the page's own words without a second font.
- **Rules and edge cases:**
  - 1. A quotation keeps the page's own type and takes the app's own quotation step for size, and the app never loads another font for it.
  - 2. A mark sits beside the quotation's text and the app never draws a picture in its place.
  - 3. The app never italicises a quotation the user did not italicise.
  - 4. A quotation's text is shown as the user typed it and the app never adds quotation marks of its own.
  - 5. The app never shortens a quotation and never shows part of one, on the rule in DSG-12900.
  - 6. A quotation in Arabic keeps its own direction and its mark sits on the direction's own side.
  - 7. The app never shows a quotation's author line unless the user wrote one.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] App's own type.
  - [ ] Mark, not a picture.
  - [ ] Text as typed.
  - [ ] Direction kept.
  - [ ] No author line added.
- **Test plan:** visual check of a quotation in both languages.
- **Sources:** our design.
- **Baseline:** `[ ]` no quotation block exists in the page view at commit 37105ab; `packages/core/src/design-tokens/index.ts` carries the app's type tokens only.
- **Arabic and RTL:** This entry covers the direction case.

### DSG-13401 A quotation longer than the page

- **Parent / sub-features:** child of DSG-13400, children DSG-13401.1 (the text), DSG-13401.2 (the page), DSG-13401.3 (limits)
- **What it does:** Keeps a long quotation whole and readable across a screen and a sheet.
- **Rules and edge cases:**
  - 1. A long quotation shows whole and the app never folds it behind an action.
  - 2. The page scrolls through it and the app never scrolls inside the quotation, on the rule in DSG-12900.
  - 3. The mark sits beside the first line only and the app never repeats it on each screen.
  - 4. A printed quotation keeps its own spacing and the app never prints the mark on every page.
  - 5. The app never cuts a quotation at a screen and never adds a more action.
  - 6. The app never counts a quotation's lines.
  - 7. A quotation that crosses a printed page break keeps its own text and the app never repeats a line.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, print.
- **Repo placement:** page view.
- **Dependencies:** DSG-13400.
- **Acceptance:**
  - [ ] Whole text shown.
  - [ ] No folding.
  - [ ] Mark on the first line only.
  - [ ] No repeat in print.
  - [ ] No counts.
- **Test plan:** visual check of a long quotation, print preview check.
- **Sources:** our design.
- **Baseline:** `[ ]` no quotation block exists in the page view at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13402 A quotation in a narrow window

- **Parent / sub-features:** child of DSG-13400, children DSG-13402.1 (the mark), DSG-13402.2 (the text), DSG-13402.3 (limits)
- **What it does:** Keeps the mark from eating a narrow line's own space.
- **Rules and edge cases:**
  - 1. A quotation's text narrows with the window and the app never lets the mark push it off the edge, on the rule in DSG-12200.
  - 2. The mark keeps its own small size and the app never grows it with the text.
  - 3. The app never drops the mark on a narrow screen.
  - 4. A quotation's own indentation stays and the app never removes it to save width.
  - 5. The text keeps a readable line length and the app never sets it one word to a line.
  - 6. The app never puts the mark above the text on a narrow screen.
  - 7. A quotation at the largest text setting keeps the mark beside the first line.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-13400.
- **Acceptance:**
  - [ ] Text narrows.
  - [ ] Mark keeps its size.
  - [ ] Mark never dropped.
  - [ ] Indentation kept.
  - [ ] Mark beside the text.
- **Test plan:** visual check on a narrow screen at two text settings.
- **Sources:** our design.
- **Baseline:** `[ ]` no quotation block exists in the page view at commit 37105ab.
- **Arabic and RTL:** The mark follows the text's own side.

### DSG-13403 A quotation with a link inside it

- **Parent / sub-features:** child of DSG-13400, children DSG-13403.1 (the link), DSG-13403.2 (the colour), DSG-13403.3 (limits)
- **What it does:** Keeps a link in a quotation readable and inside the app's own rules.
- **Rules and edge cases:**
  - 1. A link in a quotation draws as a link and the app never shows it as plain text.
  - 2. The link takes the page's accent where the page has one, on the rule in DSG-13200.
  - 3. The app never opens another site from a link in a quotation.
  - 4. A link keeps its own text and the app never shortens it.
  - 5. The app never adds a link to a quotation the user did not write.
  - 6. A link that fails the contrast rule shows the app's own pair, on the rule in DSG-1200.
  - 7. The app never counts a link's taps.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-13400.
- **Acceptance:**
  - [ ] Drawn as a link.
  - [ ] Page accent used.
  - [ ] No site opened.
  - [ ] Text not shortened.
  - [ ] No tap counts.
- **Test plan:** unit (link inside a quotation), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no quotation block exists in the page view at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13404 What a quotation block never does

- **Parent / sub-features:** child of DSG-13400, children DSG-13404.1 (no source), DSG-13404.2 (no counts), DSG-13404.3 (limits)
- **What it does:** Keeps a quotation a piece of a user's own page and not something the app attributes.
- **Rules and edge cases:**
  - 1. The app never fills in a source, a date or an author for a quotation.
  - 2. The app never checks a quotation against another page and never fetches one.
  - 3. The app never counts quotation blocks and never shows how many a page holds.
  - 4. The app never marks a quotation as long or as short.
  - 5. The app never turns a quotation into a shareable picture.
  - 6. The app never shows a quotation outside its page, on the rule in DSG-11000.
  - 7. The help states in one sentence that a quotation block holds text a user wrote.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-13400.
- **Acceptance:**
  - [ ] Nothing filled in.
  - [ ] Nothing fetched.
  - [ ] No counts.
  - [ ] Not a picture.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no request on a page open.
- **Sources:** our design.
- **Baseline:** `[ ]` no quotation block exists in the page view at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
