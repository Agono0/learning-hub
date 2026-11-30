# 07.152 Design marketplace: an item whose screenshots show another direction

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a screenshot may show is MKT-12500 and the screenshot viewer is MKT-8400. Screenshots are listed through `packages/db/src/repos/online.ts`.

### MKT-15200 An item whose screenshots show another direction

- **Parent / sub-features:** child of MKT-12500, children MKT-15200.1 (the screenshots), MKT-15200.2 (the viewer), MKT-15200.3 (limits)
- **What it does:** Shows screenshots in the direction they were taken, in a page of another direction.
- **Rules and edge cases:**
  - 1. A screenshot keeps the direction it was taken in and the app never flips it to match the page.
  - 2. The app never crops a right to left screenshot at the other side.
  - 3. The app shows the item's own text direction beside the screenshots and the app never claims the item matches the reader's language.
  - 4. The app never reorders a set of screenshots because of their direction.
  - 5. The app keeps each screenshot's own words readable and never mirrors its text.
  - 6. The app never shows a line about a screenshot's direction.
  - 7. The app never marks a listing as right to left or left to right from its screenshots alone, on the rule in MKT-9200.
- **Data:** item screenshots with their own width and height.
- **API and events:** none.
- **UI:** the screenshot viewer; states: left to right shot, right to left shot.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-12500, MKT-8400, MKT-9200.
- **Acceptance:**
  - [ ] Screenshot direction kept.
  - [ ] No crop at the wrong side.
  - [ ] Order kept.
  - [ ] Text not mirrored.
  - [ ] No line shown.
- **Test plan:** UI (a right to left screenshot on a left to right page), manual script (open an item with mixed shots).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds item screenshots at commit 37105ab with no rule about their direction.
- **Arabic and RTL:** The screenshot is never mirrored and the page's own direction does not reach it.

### MKT-15201 A screenshot whose words the reader cannot read

- **Parent / sub-features:** child of MKT-15200, children MKT-15201.1 (the words), MKT-15201.2 (the reader), MKT-15201.3 (limits)
- **What it does:** Keeps a reader from judging a design by text they cannot read in its screenshots.
- **Rules and edge cases:**
  - 1. A screenshot in another language stays as it is and the app never overlays translated text on it.
  - 2. The app shows the listing's own language beside the screenshots and the app never guesses the reader's.
  - 3. The app never marks an item as not for the reader's language.
  - 4. The app never hides a screenshot because of its language.
  - 5. The app keeps the item's description in the reader's language when the publisher wrote one, on the rule in MKT-9200.
  - 6. The app never shows a line asking the reader to translate a screenshot.
  - 7. The app never shows a machine translation of a screenshot's words.
- **Data:** item language as the publisher set it.
- **API and events:** none.
- **UI:** the screenshot viewer; states: same language, other language.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15200, MKT-9200.
- **Acceptance:**
  - [ ] No overlay.
  - [ ] Language shown.
  - [ ] Nothing hidden.
  - [ ] No translation offered.
  - [ ] Description used instead.
- **Test plan:** copy review, manual script (open a listing in another language).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a screenshot's language at commit 37105ab.
- **Arabic and RTL:** The listing's language name is written in the page's direction.

### MKT-15202 A screenshot taken on a screen of another shape

- **Parent / sub-features:** child of MKT-15200, children MKT-15202.1 (the shape), MKT-15202.2 (the viewer), MKT-15202.3 (limits)
- **What it does:** Keeps a tall phone screenshot readable in a wide viewer and the other way round.
- **Rules and edge cases:**
  - 1. A tall screenshot fits the viewer's height and the app never cuts its bottom off.
  - 2. The app never stretches a screenshot to fill the viewer and never changes its shape.
  - 3. The app shows a wide screenshot whole and the app never crops its sides.
  - 4. The app keeps the screenshot's own words sharp and never blurs them to fit.
  - 5. The app never shows one screenshot's shape in another's frame.
  - 6. The app never shows a line about a screenshot's shape.
  - 7. The app keeps the same fit on every screen size and never changes it with the window, on the rule in MKT-12400.
- **Data:** screenshot width and height.
- **API and events:** none.
- **UI:** the screenshot viewer; states: tall shot, wide shot.
- **Repo placement:** core marketplace module, web viewer (path unknown at 37105ab).
- **Dependencies:** MKT-15200, MKT-8400, MKT-12400.
- **Acceptance:**
  - [ ] Tall shot whole.
  - [ ] No stretch.
  - [ ] Wide shot whole.
  - [ ] Words sharp.
  - [ ] No line shown.
- **Test plan:** UI (tall and wide shots at three widths), manual script (open an item on a tablet).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a screenshot's shape at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15203 A screenshot the publisher replaces later

- **Parent / sub-features:** child of MKT-15200, children MKT-15203.1 (the replace), MKT-15203.2 (the reader), MKT-15203.3 (limits)
- **What it does:** Shows the current screenshots to a reader whose page still holds an old one.
- **Rules and edge cases:**
  - 1. A replaced screenshot shows in its new form on the reader's next load and the app never keeps the old image cached.
  - 2. The app keeps the reader's place in the viewer when one screenshot is replaced and never resets it.
  - 3. The app never reorders the screenshots for a replacement, on the rule in MKT-8700.
  - 4. The app never shows both the old and the new image.
  - 5. The app never tells the reader that a screenshot changed.
  - 6. The app keeps the reader's saved item untouched, on the rule in MKT-9500.
  - 7. The app never counts a replacement as a new screenshot in the item's count.
- **Data:** item screenshots by position.
- **API and events:** the publisher's screenshot write replaces one position.
- **UI:** the screenshot viewer; states: old image, new image.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15200, MKT-8700, MKT-9500.
- **Acceptance:**
  - [ ] New image shown.
  - [ ] Place kept.
  - [ ] Order kept.
  - [ ] Not both.
  - [ ] Not counted as new.
- **Test plan:** unit (replace a screenshot), manual script (replace a shot while a reader has the page open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers replacing a screenshot at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15204 What a screenshot never does

- **Parent / sub-features:** child of MKT-15200, children MKT-15204.1 (no claim), MKT-15204.2 (no report), MKT-15204.3 (limits)
- **What it does:** Keeps screenshots from standing in for the design, a licence or a promise.
- **Rules and edge cases:**
  - 1. A screenshot never stands in for the design itself and the app never installs from an image.
  - 2. The app never reads text out of a screenshot to fill a listing's name or description.
  - 3. The app never shows a screenshot as proof of an item's rating, on the rule in MKT-6100.
  - 4. The app never reports how long a reader looked at a screenshot.
  - 5. The app never tells a publisher which screenshot a reader opened.
  - 6. The app never shows a screenshot from a withdrawn item, on the rule in MKT-9900.
  - 7. The help states in one sentence that screenshots show a design as its publisher captured it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15200, MKT-6100, MKT-9900.
- **Acceptance:**
  - [ ] Nothing installed from an image.
  - [ ] No text read out.
  - [ ] No proof shown.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an item with many screenshots).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a screenshot may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
