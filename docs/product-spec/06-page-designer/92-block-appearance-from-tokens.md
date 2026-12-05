# 06.92 Page designer: a block's appearance drawn from tokens

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` and `apps/web/app/globals.css`. Text contrast on those surfaces is DSG-9300. This covers padding, surface and spacing on a block, and nothing about its words.

### DSG-9200 Padding a block from the spacing scale

- **Parent / sub-features:** child of DSG-8000, children DSG-9200.1 (the scale), DSG-9200.2 (sides), DSG-9200.3 (limits)
- **What it does:** Lets a block take its padding from the app's spacing scale instead of a free number, so blocks on one page line up.
- **Rules and edge cases:**
  - 1. A block's padding is one value from the spacing scale the app already ships, and the settings show the scale's names rather than pixel numbers.
  - 2. Padding applies to all four sides at once, so a block never holds a different padding on one side and the app never offers a per side control.
  - 3. The scale has a smallest and a largest step, and the settings offer those two as the ends of one control rather than a text field.
  - 4. A block with no padding set draws the scale's middle step, which is the step the page's own sections use.
  - 5. Changing padding is one undo step and never changes a block's words, its surface or its order on the page.
  - 6. A block nested inside another block takes its padding from the same scale and never inherits the outer block's padding.
  - 7. Where a page is drawn narrow, the padding steps scale down together, so a block never holds a wide padding in a narrow column and squeeze its text.
- **Data:** block settings, spacing tokens.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** design tokens, block settings.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] One scale value per block.
  - [ ] All four sides together.
  - [ ] Ends of the scale, no free number.
  - [ ] Middle step when unset.
  - [ ] Undo covers padding alone.
- **Test plan:** unit (default resolution), visual check of a nested block at two widths.
- **Sources:** our design.
- **Baseline:** `[ ]` no padding setting on a block. `packages/core/src/design-tokens/index.ts` holds the app's tokens, including mode scoped text tokens checked against their real surfaces in both modes (comment at line 22), so a scale exists to draw from but no block reads it.
- **Arabic and RTL:** Padding is symmetric, so direction changes nothing.

### DSG-9201 Choosing one of three block surfaces

- **Parent / sub-features:** child of DSG-9200, children DSG-9201.1 (three), DSG-9201.2 (drawing), DSG-9201.3 (limits)
- **What it does:** Gives a block one of three surfaces, so a page can group blocks without the user picking colours.
- **Rules and edge cases:**
  - 1. A block's surface is one of three: the page surface, which draws no edge, a raised surface with a hairline edge and the page's shadow, and a quiet surface that sits a step back from the page.
  - 2. The three surfaces resolve their paint from tokens per mode, and a block never carries a colour value of its own.
  - 3. The page surface is the default, and a block that never had a surface set draws as if it had the page surface.
  - 4. The settings show the three surfaces as named choices in that order, with the page surface first, and never as a colour swatch.
  - 5. Two raised blocks next to each other draw the same edge weight, and the app never stacks shadows so that one raised block looks higher than another.
  - 6. A quiet block inside a raised block draws the quiet paint against the raised paint rather than against the page, so the step back reads at any depth.
  - 7. Where a page holds more than one raised block in a row, each draws its own edge and the app never merges them into one shape.
- **Data:** block settings, surface tokens.
- **API and events:** none.
- **UI:** the block settings panel, the page grid.
- **Repo placement:** design tokens, block rendering.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Exactly three surfaces.
  - [ ] Painted from tokens.
  - [ ] Page surface by default.
  - [ ] Named choices, no swatches.
  - [ ] Quiet draws against its parent paint.
- **Test plan:** visual check of the three surfaces in both modes and one nested case.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` carries the app's surface paints for its own chrome and no block surface choice exists.
- **Arabic and RTL:** Named choices are translated; the edge is symmetric.

### DSG-9202 Spacing between blocks on a page

- **Parent / sub-features:** child of DSG-9200, children DSG-9202.1 (rhythm), DSG-9202.2 (empty space), DSG-9202.3 (limits)
- **What it does:** Keeps the gaps between blocks on one page from the same scale, so a page does not drift apart as it grows.
- **Rules and edge cases:**
  - 1. The gap between two blocks comes from the spacing scale and is set once for the page, not per block.
  - 2. A block never carries its own outer margin, and the app never offers one, so two blocks cannot argue about the gap between them.
  - 3. The page's gap applies between blocks of the same kind and between blocks of different kinds alike, so a heading above a paragraph takes the same gap as two paragraphs.
  - 4. A user's empty line inside a block stays inside the block and does not change the page's gap.
  - 5. Where a block is hidden, the gap it left closes, and the page does not keep an empty slot where it stood.
  - 6. A page with one block draws no gap, since there is nothing to separate.
  - 7. Changing the page gap is one undo step and does not touch the blocks' own padding.
- **Data:** page settings, spacing tokens.
- **API and events:** none.
- **UI:** the page settings.
- **Repo placement:** design tokens, page rendering.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] One gap per page.
  - [ ] No per block margin.
  - [ ] Same gap across kinds.
  - [ ] Hidden block closes its gap.
  - [ ] One undo step.
- **Test plan:** unit (gap resolution with a hidden block), visual check of a mixed page.
- **Sources:** our design.
- **Baseline:** `[ ]` no page gap setting exists.
- **Arabic and RTL:** The gap is vertical, so direction changes nothing.

### DSG-9203 A block on a page with its own background

- **Parent / sub-features:** child of DSG-9200, children DSG-9203.1 (page paint), DSG-9203.2 (raised on paint), DSG-9203.3 (limits)
- **What it does:** Draws blocks correctly when the page itself has a background, without the app inventing a fourth surface.
- **Rules and edge cases:**
  - 1. A page's background is the page surface token, and the app offers no other page paint and no image behind a page.
  - 2. A raised block on the page draws its hairline edge and shadow against the page paint, and a quiet block draws one step back from it.
  - 3. The app never computes a fourth surface for a page, and it never tints a block to match a page's own paint.
  - 4. A page's background follows the mode, so a page opened in dark draws the dark page paint and its blocks follow.
  - 5. Where a block's surface is the page surface, the block has no visible edge against the page, which is the intended look rather than a bug.
  - 6. A block never draws a border of its own beyond the raised surface's hairline.
  - 7. The page's paint is not a setting a user can change, so a page cannot be made to sit on a colour the tokens do not cover.
- **Data:** design tokens.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** design tokens, page rendering.
- **Dependencies:** DSG-9201.
- **Acceptance:**
  - [ ] Page paint from tokens.
  - [ ] No fourth surface.
  - [ ] Mode follows the device.
  - [ ] Page surface block shows no edge.
  - [ ] Page paint not settable.
- **Test plan:** visual check of the three surfaces over the page paint in both modes.
- **Sources:** our design.
- **Baseline:** `[ ]` the app's page paint lives in `apps/web/app/globals.css` for its own screens; a designer page has no background of its own.
- **Arabic and RTL:** Direction independent.

### DSG-9204 What block appearance does not offer

- **Parent / sub-features:** child of DSG-9200, children DSG-9204.1 (no colours), DSG-9204.2 (no radius or shadow), DSG-9204.3 (limits)
- **What it does:** Holds the settings to padding, surface and the page gap, and keeps everything else about a block's look out of the user's hands.
- **Rules and edge cases:**
  - 1. A block offers no colour picker, no opacity control, no gradient and no image background.
  - 2. A block offers no corner radius, no border width and no shadow of its own, since the raised surface already carries the app's one shadow.
  - 3. A block offers no font family, no font size and no line height; text size comes from the block kind, as DSG-8700 sets it.
  - 4. The app never reads a raw style value from a page, so a page imported or shared cannot carry a colour or a radius past these rules.
  - 5. No copy promises a design that matches another app's look, since the three surfaces and the scale are what the app draws.
  - 6. The settings panel holds one section for appearance with three controls, and no control is added to it without a new entry here.
  - 7. The help states in one sentence that a block's look comes from the app's spacing and surfaces.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] No colours or images.
  - [ ] No radius, border or shadow control.
  - [ ] No type controls.
  - [ ] No raw style values read.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit check that a page record with a raw style value is refused.
- **Sources:** our design.
- **Baseline:** `[ ]` no appearance settings exist to refuse anything.
- **Arabic and RTL:** The sentence is translated.
