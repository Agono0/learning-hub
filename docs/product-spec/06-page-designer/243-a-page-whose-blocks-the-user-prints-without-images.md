# 06.243 Page designer: a page whose blocks the user prints without images

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Printing a page is DSG-9500, an image in a block is DSG-11803, and the page's own images live in `packages/db/src/repos/images.ts`.

### DSG-24300 A page whose blocks the user prints without images

- **Parent / sub-features:** child of DSG-9500, children DSG-24300.1 (the printout), DSG-24300.2 (the reader), DSG-24300.3 (limits)
- **What it does:** Lets a user print a page's words without its images, and never leaves a reader guessing where an image was.
- **Rules and edge cases:**
  - 1. A printout without images shows each image's own caption in its place and the app never leaves a gap, on the rule in DSG-11803.
  - 2. The app never prints an image's own file name in place of its caption.
  - 3. A reader who reads a printout without images sees the page's own blocks in order, on the rule in DSG-21101.
  - 4. The app never drops a block because it holds an image.
  - 5. A page printed without images keeps its own page count as low as the words allow, on the rule in DSG-17700.
  - 6. The app never prints an image's own alt text twice, on the rule in DSG-24301.
  - 7. The app never keeps the choice for the next printout, on the rule in DSG-24303.
- **Data:** the page's own images and their captions.
- **API and events:** none.
- **UI:** the page; states: printed without images.
- **Repo placement:** `packages/db/src/repos/images.ts` for the images; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-9500.
- **Acceptance:**
  - [ ] Caption in place.
  - [ ] No gap.
  - [ ] Order kept.
  - [ ] Nothing dropped.
  - [ ] Choice not kept.
- **Test plan:** unit (print payload), manual script (print a page with images and no images).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a page's images at commit 37105ab and no rule covers printing without them.
- **Arabic and RTL:** The captions follow the page's own direction.

### DSG-24301 An image block in a printout without images

- **Parent / sub-features:** child of DSG-24300, children DSG-24301.1 (the block), DSG-24301.2 (the reader), DSG-24301.3 (limits)
- **What it does:** Keeps an image block's own place and words in a printout without images, and never shows a broken frame.
- **Rules and edge cases:**
  - 1. An image block prints its own caption and the app never prints a frame, on the rule in DSG-24300.
  - 2. The app never prints an image block's own alt text in place of its caption, on the rule in DSG-11803.
  - 3. A block that holds an image and words prints the words, on the rule in DSG-24300.
  - 4. The app never prints an image's own size in place of the image.
  - 5. A page whose only image is a cover prints the cover's own caption, on the rule in DSG-11900.
  - 6. The app never merges two image blocks into one caption.
  - 7. An image block with no caption prints its own block title if it has one, on the rule in DSG-23900.
- **Data:** the page's own images and their captions.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/images.ts` for the images.
- **Dependencies:** DSG-24300.
- **Acceptance:**
  - [ ] Caption printed.
  - [ ] No frame.
  - [ ] Words kept.
  - [ ] No size printed.
  - [ ] Titles used when no caption.
- **Test plan:** unit (image block print), manual script (print a page of image blocks without images).
- **Sources:** our design.
- **Baseline:** no rule covers an image block in a printout without images at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24302 A page printed without images that a reader needs

- **Parent / sub-features:** child of DSG-24300, children DSG-24302.1 (the need), DSG-24302.2 (the reader), DSG-24302.3 (limits)
- **What it does:** Keeps a page whose images carry meaning from printing as words alone without a word about it.
- **Rules and edge cases:**
  - 1. A page whose images carry meaning prints a plain line at its top saying images were left out, on the rule in DSG-24300.
  - 2. The app never decides on its own that an image does not matter, on the rule in DSG-24300.
  - 3. A reader who needs an image finds its own link in the printout, on the rule in DSG-10103.
  - 4. The app never prints a link a reader cannot follow on paper, on the rule in DSG-24301.
  - 5. A page printed with images after one without them shows them, on the rule in DSG-24303.
  - 6. The app never hides the line from the page's own owner, on the rule in DSG-24300.
  - 7. A guest who prints without images sees the same line, on the rule in DSG-21503.
- **Data:** the page's own images and their captions.
- **API and events:** none.
- **UI:** the page; states: printed without images.
- **Repo placement:** `packages/db/src/repos/images.ts` for the images.
- **Dependencies:** DSG-24300.
- **Acceptance:**
  - [ ] Line at the top.
  - [ ] Nothing judged.
  - [ ] Links present.
  - [ ] Same for guest.
  - [ ] Images back when asked.
- **Test plan:** unit (line present), manual script (print a page of screenshots without images).
- **Sources:** our design.
- **Baseline:** no rule covers a page printed without images a reader needs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24303 A printout without images and the page's own count

- **Parent / sub-features:** child of DSG-24300, children DSG-24303.1 (the count), DSG-24303.2 (the reader), DSG-24303.3 (limits)
- **What it does:** Keeps the printout's own page count honest when images are left out, and never counts pages that hold nothing.
- **Rules and edge cases:**
  - 1. A printout without images uses fewer pages and the app never leaves a page holding only a caption, on the rule in DSG-17700.
  - 2. The app never counts a blank page in the printout's own page numbers.
  - 3. A reader who reads the page numbers sees them run in order, on the rule in DSG-17700.
  - 4. The app never numbers a page that holds one line of a block that moved, on the rule in DSG-24400.
  - 5. A page printed with images after one without them numbers its pages from the start, on the rule in DSG-24300.
  - 6. The app never shows the reader a page count before they print.
  - 7. A guest's own printout numbers its pages the same way, on the rule in DSG-21503.
- **Data:** the page's own images and its own words.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/images.ts` for the images; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-24300.
- **Acceptance:**
  - [ ] Fewer pages.
  - [ ] No blank page.
  - [ ] Numbers in order.
  - [ ] Nothing counted early.
  - [ ] Same for guest.
- **Test plan:** unit (page count), manual script (print the same page with and without images).
- **Sources:** our design.
- **Baseline:** no rule covers a printout's page count without images at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24304 What a printout without images never changes

- **Parent / sub-features:** child of DSG-24300, children DSG-24304.1 (the limits), DSG-24304.2 (the reader), DSG-24304.3 (limits)
- **What it does:** Keeps a printout a copy of the page, and never a change to the page's own blocks or to what a reader sees on screen.
- **Rules and edge cases:**
  - 1. A printout without images never changes the page's own blocks or their order, on the rule in DSG-21101.
  - 2. A printout without images never removes an image from the page itself, on the rule in DSG-11803.
  - 3. A printout without images never changes the page's own history, on the rule in DSG-4300.
  - 4. A printout without images never changes the page's own count of words, on the rule in DSG-16104.
  - 5. A printout without images never changes what another reader sees on screen, on the rule in DSG-21503.
  - 6. A printout without images never changes the page's own outline, on the rule in DSG-14500.
  - 7. A printout without images never changes what a search inside the page finds, on the rule in DSG-21101.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any printout.
- **Repo placement:** `packages/db/src/repos/images.ts` for the images.
- **Dependencies:** DSG-24300.
- **Acceptance:**
  - [ ] Blocks untouched.
  - [ ] Images still on the page.
  - [ ] History clean.
  - [ ] Count unchanged.
  - [ ] Screen unchanged.
- **Test plan:** unit (no stored change), manual script (print without images and read the page on screen).
- **Sources:** our design.
- **Baseline:** no rule covers what a printout without images never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
