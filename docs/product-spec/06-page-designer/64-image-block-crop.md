# 06.64 Page designer: an image block's crop and focal point

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from the image block code, the asset handling and the cover focal point in file 03. Everything below is our design unless a Sources line says otherwise. Page covers are DSG-020 in file 03; this covers an image block on the page.

### DSG-6400 Fitting an image into a block

- **Parent / sub-features:** child of DSG-3000, children DSG-6400.1 (fit), DSG-6400.2 (default), DSG-6400.3 (limits)
- **What it does:** Decides what happens when a picture's shape does not match its block, since stretching a photo is the most common mistake here.
- **Rules and edge cases:**
  - 1. An image block offers two fits: contain, which shows the whole picture with empty space, and cover, which fills the block and crops the overflow.
  - 2. The default fit is contain, so nothing is cropped unless the designer chooses it.
  - 3. The block never stretches a picture to the block's shape, and there is no stretch option.
  - 4. The designer sees the crop on the page as it will appear, not a marker over the full picture.
  - 5. The block states its fit in the settings, in words.
  - 6. A test asserts the default is contain and that no stretch path exists.
  - 7. A test asserts the designer sees the crop as a reader will.
- **Data:** image block fit.
- **API and events:** none.
- **UI:** the image block and its settings.
- **Repo placement:** board, image block.
- **Dependencies:** DSG-3000.
- **Acceptance:**
  - [ ] Contain and cover.
  - [ ] Contain by default.
  - [ ] Never stretched.
  - [ ] Fit stated in words.
- **Test plan:** unit (fit resolution), visual check at three block shapes.
- **Sources:** our design.
- **Baseline:** `[ ]` no fit rule.
- **Arabic and RTL:** Fit is direction neutral; an image is never mirrored.

### DSG-6401 The focal point of a crop

- **Parent / sub-features:** child of DSG-6400, children DSG-6401.1 (set), DSG-6401.2 (stored), DSG-6401.3 (limits)
- **What it does:** Lets a designer keep the important part of a picture in frame when the block crops it.
- **Rules and edge cases:**
  - 1. A cover fit exposes a focal point the designer can drag, and the crop keeps that point inside the block at every block shape.
  - 2. The focal point is stored as two percentages, not as a pixel offset, so it survives a resize and a different screen (DSG-020 rule 2 uses the same approach).
  - 3. The default focal point is the centre of the picture.
  - 4. Dragging the focal point never zooms and never changes the picture's own file.
  - 5. The block settings state the focal point as two percentages, so a designer can see it is not tied to one size.
  - 6. A test asserts the focal point stays inside the block across three block shapes.
  - 7. A test asserts the stored value is a percentage pair.
- **Data:** focal point.
- **API and events:** none.
- **UI:** a drag handle over the image.
- **Repo placement:** board, image block.
- **Dependencies:** DSG-6400.
- **Acceptance:**
  - [ ] Draggable focal point.
  - [ ] Stored as percentages.
  - [ ] Centre by default.
  - [ ] Never alters the file.
- **Test plan:** unit (crop maths), visual check at three shapes.
- **Sources:** our design.
- **Baseline:** `[ ]` focal point exists for covers only.
- **Arabic and RTL:** The handle follows the pointer; the image is not mirrored.

### DSG-6402 An image that cannot fill its block

- **Parent / sub-features:** child of DSG-6400, children DSG-6402.1 (small), DSG-6402.2 (odd shape), DSG-6402.3 (limits)
- **What it does:** Handles a picture too small or too oddly shaped for its block, since a cover fit would blur it.
- **Rules and edge cases:**
  - 1. Where a picture is smaller than its block, cover fit shows it upscaled and the block settings state that it will look soft at this size.
  - 2. The app never refuses a picture for being small, since the designer may intend it.
  - 3. Where a picture is very wide and the block is very tall, cover crops most of it and the settings state the share of the picture that stays visible.
  - 4. The state names the picture's own size and nothing about another page's use of the same asset.
  - 5. The notice is never a blocking warning and never stops a save or a share.
  - 6. A test asserts the softness line appears for a small picture and that saving still works.
  - 7. A test asserts the visible share is stated for a wide picture in a tall block.
- **Data:** image size, block size.
- **API and events:** none.
- **UI:** a line in block settings.
- **Repo placement:** board, image block.
- **Dependencies:** DSG-6400.
- **Acceptance:**
  - [ ] Small pictures allowed with a line.
  - [ ] Visible share stated.
  - [ ] No other page's use shown.
  - [ ] Never blocks save or share.
- **Test plan:** unit (size comparison), visual check with a small image.
- **Sources:** our design.
- **Baseline:** `[ ]` no size notice.
- **Arabic and RTL:** The line is translated.

### DSG-6403 Cropping in a shared or exported page

- **Parent / sub-features:** child of DSG-6400, children DSG-6403.1 (shared), DSG-6403.2 (export), DSG-6403.3 (limits)
- **What it does:** Makes sure a reader sees the same crop the designer set, at the reader's own size.
- **Rules and edge cases:**
  - 1. A shared page and a guest view apply the same fit and focal point, at the size the reader has.
  - 2. A printed or exported page applies the same fit and focal point, and never shows the whole picture because a crop is hard to print.
  - 3. Where a reader's screen makes the block a different shape, the focal point still stays inside the block (DSG-6401 rule 1).
  - 4. The reader cannot change the crop, and no reader side control exists for it.
  - 5. A crop is never applied differently in right to left pages, and the picture is not mirrored to match.
  - 6. A test asserts a shared page and an export show the same crop as the designer.
  - 7. A test asserts no reader side crop control exists.
- **Data:** image block fit and focal point.
- **API and events:** none.
- **UI:** the shared page and export.
- **Repo placement:** board, sharing, print.
- **Dependencies:** DSG-6400, DSG-6401.
- **Acceptance:**
  - [ ] Same crop when shared.
  - [ ] Same crop in an export.
  - [ ] Focal point holds at any shape.
  - [ ] No reader side control.
- **Test plan:** integration (share and export a cropped image), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared crop rule.
- **Arabic and RTL:** Images are never mirrored.

### DSG-6404 What the image block does not do

- **Parent / sub-features:** child of DSG-6400, children DSG-6404.1 (no editing), DSG-6404.2 (wording), DSG-6404.3 (limits)
- **What it does:** States that the designer crops a picture for a block and does not edit the picture itself.
- **Rules and edge cases:**
  - 1. There is no image editor: no rotate, no filter, no brightness, no blur and no text on a picture.
  - 2. The app never rewrites the uploaded file when a crop is set, and the same file can be used with different crops in different blocks.
  - 3. There is no automatic crop from face detection, subject detection or a guess about the picture's subject.
  - 4. No copy says a picture is optimised, enhanced or sharpened.
  - 5. The help states that a crop applies to the block and not to the file, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts the file is unchanged after a crop and that no editor route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6400.
- **Acceptance:**
  - [ ] No image editor.
  - [ ] File unchanged by a crop.
  - [ ] No automatic crop.
  - [ ] Crop is per block, stated.
- **Test plan:** copy review, unit (file hash after crop).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
