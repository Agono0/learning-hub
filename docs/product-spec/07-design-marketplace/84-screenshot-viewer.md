# 07.84 Design marketplace: looking at an item's screenshots

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page. Everything below is our design unless a Sources line says otherwise. Screenshots are MKT-7200s and the item page is MKT-3500; this covers opening one.

### MKT-8400 Opening a screenshot

- **Parent / sub-features:** child of MKT-7203, children MKT-8400.1 (open), MKT-8400.2 (viewer), MKT-8400.3 (limits)
- **What it does:** Lets a reader see a screenshot larger, since a thumbnail on a page answers very little.
- **Rules and edge cases:**
  - 1. Tapping or clicking a screenshot opens it in a viewer over the page.
  - 2. The viewer holds one screenshot at a time and offers the next and previous ones.
  - 3. The viewer closes with one action and returns to the page where the reader left it.
  - 4. The viewer never opens on its own, and the page shows no carousel that moves by itself.
  - 5. A test asserts the viewer opens.
  - 6. A test asserts next and previous.
  - 7. A test asserts no automatic carousel.
- **Data:** screenshots.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-7203.
- **Acceptance:**
  - [ ] Viewer opens.
  - [ ] Next and previous.
  - [ ] Closes back to the page.
  - [ ] No auto carousel.
- **Test plan:** unit (viewer), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no viewer.
- **Arabic and RTL:** The viewer mirrors; its actions are translated.

### MKT-8401 Moving between screenshots

- **Parent / sub-features:** child of MKT-8400, children MKT-8401.1 (order), MKT-8401.2 (ends), MKT-8401.3 (limits)
- **What it does:** Keeps the order the publisher set and states where a reader is in it.
- **Rules and edge cases:**
  - 1. Screenshots appear in the order the publisher set, and the viewer never reorders them.
  - 2. The viewer states which screenshot is shown and how many there are, in the reader's digits.
  - 3. At the last screenshot the next action is absent, and at the first the previous one is absent.
  - 4. The viewer never wraps from the last screenshot to the first.
  - 5. A test asserts the publisher's order.
  - 6. A test asserts the position and count.
  - 7. A test asserts no wrap.
- **Data:** screenshots.
- **API and events:** none.
- **UI:** the viewer.
- **Repo placement:** item page.
- **Dependencies:** MKT-8400.
- **Acceptance:**
  - [ ] Publisher order.
  - [ ] Position and count.
  - [ ] Ends stop.
  - [ ] No wrap.
- **Test plan:** unit (order), integration (viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` order unstated.
- **Arabic and RTL:** Count uses locale digits.

### MKT-8402 A screenshot that will not load

- **Parent / sub-features:** child of MKT-8400, children MKT-8402.1 (message), MKT-8402.2 (others), MKT-8402.3 (limits)
- **What it does:** Keeps one missing image from breaking the page or the viewer.
- **Rules and edge cases:**
  - 1. A screenshot that will not load shows one line in its space saying it could not be shown.
  - 2. The other screenshots still load and the viewer still moves between them.
  - 3. The page never shows a broken image mark, a filler picture or a spinner that never stops.
  - 4. The app never retries a failed screenshot on its own.
  - 5. A test asserts the line in place.
  - 6. A test asserts the others load.
  - 7. A test asserts no broken image mark.
- **Data:** screenshots.
- **API and events:** none.
- **UI:** the item page and viewer.
- **Repo placement:** item page.
- **Dependencies:** MKT-8400.
- **Acceptance:**
  - [ ] Line in place.
  - [ ] Others load.
  - [ ] No broken mark.
  - [ ] No automatic retry.
- **Test plan:** unit (failure), integration (viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure rule.
- **Arabic and RTL:** The line is translated.

### MKT-8403 A screenshot on a small screen

- **Parent / sub-features:** child of MKT-8400, children MKT-8403.1 (fit), MKT-8403.2 (zoom), MKT-8403.3 (limits)
- **What it does:** Keeps a screenshot viewable on a phone without cutting it in half.
- **Rules and edge cases:**
  - 1. A screenshot fits the width of a narrow screen, and its full height is reachable by scrolling inside the viewer.
  - 2. The device's own zoom works in the viewer, and the app adds no zoom of its own.
  - 3. The viewer never crops a screenshot and never scales one up past its own size.
  - 4. Closing the viewer returns the page to the scroll position it had.
  - 5. A test asserts the fit and the scroll.
  - 6. A test asserts no upscaling.
  - 7. A test asserts the page position is kept.
- **Data:** screenshots.
- **API and events:** none.
- **UI:** the viewer.
- **Repo placement:** item page.
- **Dependencies:** MKT-8400.
- **Acceptance:**
  - [ ] Fits the width.
  - [ ] Full height reachable.
  - [ ] No crop or upscale.
  - [ ] Page position kept.
- **Test plan:** visual check on a narrow screen, unit (no upscale).
- **Sources:** our design.
- **Baseline:** `[ ]` narrow behaviour unstated.
- **Arabic and RTL:** The viewer mirrors.

### MKT-8404 What the viewer does not do

- **Parent / sub-features:** child of MKT-8400, children MKT-8404.1 (no save), MKT-8404.2 (wording), MKT-8404.3 (limits)
- **What it does:** Keeps the viewer from becoming a gallery or a place to collect images.
- **Rules and edge cases:**
  - 1. The viewer offers no download, no save, no share and no copy of an image.
  - 2. The viewer records nothing about which screenshots a reader opened.
  - 3. No copy calls the screenshots a gallery, a preview or a demo.
  - 4. The help states that a screenshot opens in a viewer and closes back to the page, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no download or share action exists.
  - 7. A test asserts no view record exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8400.
- **Acceptance:**
  - [ ] No save or share.
  - [ ] Nothing recorded.
  - [ ] No gallery wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no action).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
