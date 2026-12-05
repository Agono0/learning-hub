# 06.117 Page designer: an image wider than its block

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. No image module exists in the app at this commit, so every rule here is new and the block has no code behind it yet.

### DSG-11800 An image that arrives wider than the block

- **Parent / sub-features:** child of DSG-3000, children DSG-11800.1 (the fit), DSG-11800.2 (the file), DSG-11800.3 (limits)
- **What it does:** Fits a wide image inside its block without cropping what the image says.
- **Rules and edge cases:**
  - 1. An image wider than its block is scaled down to the block's width and keeps its own proportions.
  - 2. The app never crops an image to make it fit and never cuts its edges off.
  - 3. A very tall image is scaled to the block's width and the page scrolls past it, and the app never cuts its height to the screen.
  - 4. The app never enlarges a small image past its own pixels and never blurs it to fill the block.
  - 5. A wide image keeps its own direction and is never flipped to match the page.
  - 6. The app never changes the stored file when it scales one for display.
  - 7. The app never shows an image larger than its block and never lets it overlap the next block.
- **Data:** image blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** image block.
- **Dependencies:** DSG-3000.
- **Acceptance:**
  - [ ] Scaled to the block's width.
  - [ ] Proportions kept.
  - [ ] Never cropped.
  - [ ] Never enlarged past its pixels.
  - [ ] Never overlaps.
- **Test plan:** visual check with a wide image, a tall image and a small one.
- **Sources:** our design.
- **Baseline:** `[ ]` no image block exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** The image keeps its own orientation.

### DSG-11801 An image whose file cannot be read

- **Parent / sub-features:** child of DSG-11800, children DSG-11801.1 (the frame), DSG-11801.2 (the words), DSG-11801.3 (limits)
- **What it does:** Keeps a page's shape when an image will not open.
- **Rules and edge cases:**
  - 1. An image that will not open leaves a frame of its own height and one line saying it could not be shown.
  - 2. The app never shows a broken icon in place of the frame and never leaves an empty box.
  - 3. The frame keeps the image's own proportions where the app knows them and a plain frame where it does not.
  - 4. The app never drops the block from the page and never reflows the blocks around it.
  - 5. The line says what happened in the app's own words and never shows a file path or an error code.
  - 6. The app never retries on its own and never asks the user to try again.
  - 7. A page with one unreadable image still opens and still prints, on the rule in DSG-6400.
- **Data:** image blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** image block.
- **Dependencies:** DSG-11800.
- **Acceptance:**
  - [ ] Frame kept.
  - [ ] One line, app's words.
  - [ ] No broken icon.
  - [ ] Block not dropped.
  - [ ] Page still opens.
- **Test plan:** visual check with a missing file, copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no image block exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** The line follows the page's direction.

### DSG-11802 The image's own words

- **Parent / sub-features:** child of DSG-11800, children DSG-11802.1 (the text), DSG-11802.2 (a missing text), DSG-11802.3 (limits)
- **What it does:** Keeps a description with an image so a reader who cannot see it is not left out.
- **Rules and edge cases:**
  - 1. An image carries a description in the app's own words when the user writes none, and the app never leaves it empty.
  - 2. A user's own description is used as written and the app never rewrites it.
  - 3. The description is read by a screen reader with the image and never read twice.
  - 4. The app never shows the description on the page as visible text.
  - 5. A missing description on an old page shows the app's own line and the app says nothing about the gap.
  - 6. The app never uses a file name as a description and never shows a path.
  - 7. The description follows the page's language and direction, on the rule in DSG-11300.
- **Data:** image blocks.
- **API and events:** none.
- **UI:** the page view, screen reader.
- **Repo placement:** image block.
- **Dependencies:** DSG-11800.
- **Acceptance:**
  - [ ] Never empty.
  - [ ] User's words kept.
  - [ ] Read once.
  - [ ] Not visible text.
  - [ ] Follows the page's language.
- **Test plan:** screen reader pass, copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no image block exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** A description in Arabic is read right to left.

### DSG-11803 An image in print

- **Parent / sub-features:** child of DSG-11800, children DSG-11803.1 (the fit), DSG-11803.2 (the break), DSG-11803.3 (limits)
- **What it does:** Keeps a wide image on the printed page instead of across its edge.
- **Rules and edge cases:**
  - 1. A printed image is scaled to the paper's width and keeps its proportions.
  - 2. The app never prints an image across two pages and never splits it at a page break.
  - 3. An image taller than the paper is scaled down to one page and the app never cuts it.
  - 4. A printed image keeps the app's own contrast and the app never darkens or lightens it.
  - 5. The app never prints an image without its description when the description is what the page says about it.
  - 6. A page with no image prints without an empty frame, on the rule in DSG-6400.
  - 7. The app never counts printed images and never warns about ink.
- **Data:** image blocks.
- **API and events:** none.
- **UI:** print.
- **Repo placement:** print.
- **Dependencies:** DSG-11800.
- **Acceptance:**
  - [ ] Fits the paper's width.
  - [ ] Never split.
  - [ ] Tall image scaled to one page.
  - [ ] Contrast kept.
  - [ ] No empty frame.
- **Test plan:** print preview check with three images, one taller than the paper.
- **Sources:** our design.
- **Baseline:** `[ ]` no image block exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** Print direction follows the page.

### DSG-11804 What an image block never does

- **Parent / sub-features:** child of DSG-11800, children DSG-11804.1 (no editing), DSG-11804.2 (no fetch), DSG-11804.3 (limits)
- **What it does:** Keeps an image a picture the user put there, not something the app changes or fetches.
- **Rules and edge cases:**
  - 1. The app never edits an image's pixels and never offers a crop, a filter or a rotation.
  - 2. The app never fetches an image from an address a user pastes and never loads one from another site.
  - 3. The app never sends an image anywhere when a page opens.
  - 4. The app never counts an image's views and never reports one.
  - 5. The app never renames a user's image file.
  - 6. The app never adds an image to a page on the user's behalf and never suggests one.
  - 7. The help states in one sentence that an image is shown as it is and is never changed by the app.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11800.
- **Acceptance:**
  - [ ] No editing.
  - [ ] No fetching.
  - [ ] Nothing sent on open.
  - [ ] No view counts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no network call on page open.
- **Sources:** our design.
- **Baseline:** `[ ]` no image block exists in the page view at commit 37105ab; the rule is new.
- **Arabic and RTL:** The sentence is translated.
