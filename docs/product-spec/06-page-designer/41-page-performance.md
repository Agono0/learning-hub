# 06.41 Page designer: large pages and performance

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css` and the board rendering code. Everything below is our design unless a Sources line says otherwise.

### DSG-4100 How many blocks a page can hold

- **Parent / sub-features:** child of DSG-1400, children DSG-4100.1 (limit), DSG-4100.2 (message), DSG-4100.3 (limits)
- **What it does:** Sets a hard block limit per page, so one page cannot be built that the app cannot draw.
- **Rules and edge cases:**
  - 1. A page holds at most 200 blocks, and the limit is stated in page settings.
  - 2. Adding block 201 is refused with one line naming the limit and the current count, and the add action stays visible so the reason is discoverable.
  - 3. The limit counts nested blocks inside a container, since they cost the same to draw.
  - 4. Duplicating a page or a block that would cross the limit is refused, and the partial copy is not created.
  - 5. The limit applies per page and never to the board's page count.
  - 6. A page already over the limit, if one is ever imported, opens read only until blocks are removed.
  - 7. A test asserts a 201 block page cannot be created through any path.
- **Data:** block count per page.
- **API and events:** none.
- **UI:** a count line in page settings.
- **Repo placement:** board, page settings.
- **Dependencies:** DSG-1400, DSG-1401.
- **Acceptance:**
  - [ ] 200 block limit, stated.
  - [ ] Refusal names limit and count.
  - [ ] Nested blocks counted.
  - [ ] No partial copy over the limit.
- **Test plan:** unit (limit paths), integration (duplicate near the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no block limit.
- **Arabic and RTL:** Counts use locale digits; the message mirrors.

### DSG-4101 Opening a heavy page

- **Parent / sub-features:** child of DSG-4100, children DSG-4101.1 (order), DSG-4101.2 (placeholder), DSG-4101.3 (limits)
- **What it does:** Draws a heavy page in a fixed order so the parts the designer needs first appear first.
- **Rules and edge cases:**
  - 1. Blocks draw in reading order, top to bottom, and a block outside the viewport is not drawn until it is scrolled into view.
  - 2. A block that needs a source read draws a fixed size placeholder first, so the layout does not jump when the value arrives.
  - 3. Placeholders are the block's own size, never a spinner that changes height.
  - 4. The page's first screen draws before any source read is started, so editing is possible immediately.
  - 5. Scrolling never waits for a source read.
  - 6. No copy shows a loading percentage or an estimated time.
  - 7. A test asserts no layout shift on a page with five bound blocks.
- **Data:** render order, block sizes.
- **API and events:** none.
- **UI:** fixed size placeholders.
- **Repo placement:** board rendering.
- **Dependencies:** DSG-4100.
- **Acceptance:**
  - [ ] Reading order, viewport only.
  - [ ] Fixed size placeholders.
  - [ ] First screen before any source read.
  - [ ] No loading percentage.
- **Test plan:** unit (no shift measurement), integration (heavy page open).
- **Sources:** our design.
- **Baseline:** `[ ]` no render order rules.
- **Arabic and RTL:** Reading order follows the page direction.

### DSG-4102 Editing while values are still loading

- **Parent / sub-features:** child of DSG-4100, children DSG-4102.1 (editing), DSG-4102.2 (state), DSG-4102.3 (limits)
- **What it does:** Lets a designer work on a page before its bound values have arrived, without blocking on data.
- **Rules and edge cases:**
  - 1. Every editing action works while values load: moving, resizing, adding, removing and changing settings.
  - 2. A block whose value is loading shows its placeholder and cannot be bound to a new field until the current read finishes or is cancelled.
  - 3. The designer can cancel a pending read for one block from its settings, and the block shows the empty state (DSG-3802).
  - 4. A value that arrives for a block the designer has since deleted is discarded silently.
  - 5. Editing never blocks on a read and never queues edits behind one.
  - 6. The page header shows one small indicator while any read is pending, and nothing when all reads are done.
  - 7. A test asserts edits made during a pending read are all present after it completes.
- **Data:** pending read state.
- **API and events:** none.
- **UI:** a small pending indicator.
- **Repo placement:** block binding, board.
- **Dependencies:** DSG-4101.
- **Acceptance:**
  - [ ] All edits work during a read.
  - [ ] Cancel a pending read per block.
  - [ ] Values for deleted blocks discarded.
  - [ ] Edits survive the read completing.
- **Test plan:** integration (edit during a slow read), unit (discard path).
- **Sources:** our design.
- **Baseline:** `[ ]` editing blocks on reads.
- **Arabic and RTL:** The indicator is a neutral mark with a translated label.

### DSG-4103 A page with many images

- **Parent / sub-features:** child of DSG-4100, children DSG-4103.1 (images), DSG-4103.2 (sizes), DSG-4103.3 (limits)
- **What it does:** Keeps image heavy pages usable without shipping full size images into a page that shows them small.
- **Rules and edge cases:**
  - 1. An image block stores one uploaded file and the app serves a size that matches the block's drawn width.
  - 2. The block stores at most one image per block, and a page holds at most 20 image blocks.
  - 3. An uploaded image is capped at 5 MB, and a larger file is refused with the limit named.
  - 4. Images are not loaded until their block is in view (DSG-4101 rule 1).
  - 5. An image that fails to load shows a fixed size empty frame with the file name, not a broken icon.
  - 6. Removing an image block deletes its stored file when no other block uses it.
  - 7. A test asserts a 300 pixel wide image block is not served a 3000 pixel file.
- **Data:** image references, stored files.
- **API and events:** none.
- **UI:** an image block with a fixed frame.
- **Repo placement:** block rendering, storage.
- **Dependencies:** DSG-4101.
- **Acceptance:**
  - [ ] Served size matches drawn width.
  - [ ] One image per block, 20 per page.
  - [ ] 5 MB upload cap.
  - [ ] Fixed frame on failure.
- **Test plan:** unit (served size), integration (delete and file cleanup).
- **Sources:** our design.
- **Baseline:** `[ ]` no image sizing rules.
- **Arabic and RTL:** Frames mirror; file names keep their own script.

### DSG-4104 Measuring a page's weight

- **Parent / sub-features:** child of DSG-4100, children DSG-4104.1 (report), DSG-4104.2 (thresholds), DSG-4104.3 (limits)
- **What it does:** Tells a designer when a page has grown heavy, with the facts that made it heavy rather than a score.
- **Rules and edge cases:**
  - 1. The page settings show three facts: block count, image storage and the number of bound blocks.
  - 2. A page is marked heavy when it holds more than 120 blocks, more than 10 MB of images, or more than 30 bound blocks.
  - 3. A heavy mark is one line with the three facts, and it never blocks saving or sharing.
  - 4. There is no score, no grade and no comparison to other pages.
  - 5. The facts are measured on the device, not estimated.
  - 6. The mark is not shown in a shared or exported page.
  - 7. A test asserts the heavy mark appears at the thresholds and not before.
- **Data:** page measurements.
- **API and events:** none.
- **UI:** a facts line in page settings.
- **Repo placement:** page settings.
- **Dependencies:** DSG-4100, DSG-4103.
- **Acceptance:**
  - [ ] Three facts shown.
  - [ ] Three thresholds.
  - [ ] Never blocks saving or sharing.
  - [ ] No score or comparison.
- **Test plan:** unit (threshold boundaries), visual check of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no page measurements.
- **Arabic and RTL:** Numbers use locale digits; the line mirrors.

### DSG-4105 What performance here does not promise

- **Parent / sub-features:** child of DSG-4100, children DSG-4105.1 (no speed claim), DSG-4105.2 (wording), DSG-4105.3 (limits)
- **What it does:** Keeps the product from claiming speed it has not measured, while still telling the truth about the limits.
- **Rules and edge cases:**
  - 1. No copy promises a load time, a frame rate or a block count the app can handle smoothly.
  - 2. No copy calls the designer fast, instant, lightweight or optimised.
  - 3. The limits that do exist (200 blocks, 20 images, 5 MB per image) are stated as limits, not as performance claims.
  - 4. No copy compares the designer to another product's speed.
  - 5. The help panel states that a very large page may take longer to open, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string contains a load time or a frame rate.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the help panel.
- **Repo placement:** strings.
- **Dependencies:** DSG-4100.
- **Acceptance:**
  - [ ] No load time or frame rate claim.
  - [ ] No fast or lightweight wording.
  - [ ] Limits stated as limits.
  - [ ] No competitor comparison.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
