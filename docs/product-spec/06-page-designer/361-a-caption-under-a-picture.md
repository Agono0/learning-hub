# 06.361 Page designer: a caption under a picture

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture beside the text is DSG-32000, a quote with a name is DSG-35100, and picture data lives in `packages/db/src/repos/images.ts`.

### DSG-36100 A caption under a picture

- **Parent / sub-features:** child of DSG-32000, children DSG-36100.1 (the caption), DSG-36100.2 (the user), DSG-36100.3 (limits)
- **What it does:** Lets a user write words under a picture that stay with it, and never lets the caption drift away when the picture moves.
- **Rules and edge cases:**
  - 1. A caption stays under its own picture, on the rule in DSG-32000.
  - 2. The app never lets a caption drift to another picture, on the rule in DSG-36104.
  - 3. A user who writes one sees where it will sit, on the rule in DSG-36100.
  - 4. The app never changes the caption's own words, on the rule in DSG-36100.
  - 5. A reader who looks sees the caption under the picture, on the rule in DSG-36102.
  - 6. The app never counts a caption as a block of its own, on the rule in DSG-36104.
  - 7. A user who takes it off sees the picture alone, on the rule in DSG-36101.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block editor; states: caption set.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-32000.
- **Acceptance:**
  - [ ] Caption under the picture.
  - [ ] Nothing drifts.
  - [ ] Place shown.
  - [ ] Words kept.
  - [ ] Caption removable.
- **Test plan:** unit (caption path), manual script (write a caption and move the picture).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` stores pictures at commit 37105ab and no rule covers a caption under one.
- **Arabic and RTL:** The caption follows the page's own reading direction.

### DSG-36101 A caption longer than the picture

- **Parent / sub-features:** child of DSG-36100, children DSG-36101.1 (the length), DSG-36101.2 (the user), DSG-36101.3 (limits)
- **What it does:** Says plainly when a caption runs wider than its picture, and never wraps it under the next block.
- **Rules and edge cases:**
  - 1. A caption wider than its picture says so in plain words, on the rule in DSG-32000.
  - 2. The app never wraps a caption under the next block, on the rule in DSG-36104.
  - 3. A user who sees it can shorten the words or widen the picture, on the rule in DSG-36101.
  - 4. The app never changes the caption's own words to fit, on the rule in DSG-36101.
  - 5. A reader who looks sees the caption under its own picture, on the rule in DSG-36100.
  - 6. The app never counts a long caption as a text block, on the rule in DSG-36104.
  - 7. A user who shortens it sees it sit as one line, on the rule in DSG-36101.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block editor; states: caption too long.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-36100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No wrapping under.
  - [ ] Two choices offered.
  - [ ] Words kept.
  - [ ] Shortening works.
- **Test plan:** unit (length path), manual script (write a long caption under a small picture).
- **Sources:** our design.
- **Baseline:** no rule covers a caption longer than its picture at commit 37105ab.
- **Arabic and RTL:** The caption wraps in the page's own reading direction.

### DSG-36102 A caption a reader who cannot see the picture hears

- **Parent / sub-features:** child of DSG-36100, children DSG-36102.1 (the reader), DSG-36102.2 (the reader), DSG-36102.3 (limits)
- **What it does:** Reads a caption to a reader who cannot see the picture, and never reads the same words twice.
- **Rules and edge cases:**
  - 1. A caption is read where the picture sits, on the rule in DSG-32000.
  - 2. The app never reads the caption and a description as two things, on the rule in DSG-36104.
  - 3. A reader who hears it hears the caption once, on the rule in DSG-36102.
  - 4. The app never changes the caption's own words for the reading, on the rule in DSG-36102.
  - 5. A user who writes a description sees how the two are read, on the rule in DSG-36100.
  - 6. The app never counts a caption as a description, on the rule in DSG-36104.
  - 7. A reader who hears it twice sees one plain line about which stands, on the rule in DSG-36102.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block editor; states: caption read.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-36100.
- **Acceptance:**
  - [ ] Caption read once.
  - [ ] Nothing doubled.
  - [ ] Read where it sits.
  - [ ] Words kept.
  - [ ] Which stands stated.
- **Test plan:** unit (reader path), manual script (hear a page with a captioned picture).
- **Sources:** our design.
- **Baseline:** no rule covers a caption heard by a reader at commit 37105ab.
- **Arabic and RTL:** The caption is read in its own language and direction.

### DSG-36103 A caption the user copies with the picture

- **Parent / sub-features:** child of DSG-36100, children DSG-36103.1 (the copy), DSG-36103.2 (the user), DSG-36103.3 (limits)
- **What it does:** Copies a picture with its caption kept, and never leaves the caption on the first page.
- **Rules and edge cases:**
  - 1. A copied picture takes its caption along, on the rule in DSG-32000.
  - 2. The app never leaves a caption on the page it came from, on the rule in DSG-36104.
  - 3. A user who copies sees one plain line that the caption came too, on the rule in DSG-36103.
  - 4. The app never changes the caption's own words for the copy, on the rule in DSG-36103.
  - 5. A user who edits the copy sees the first page's caption unchanged, on the rule in DSG-36100.
  - 6. The app never counts a copied caption as a new one, on the rule in DSG-36104.
  - 7. A user who copies the picture alone sees the way to do that, on the rule in DSG-36103.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the page; states: caption copied.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-36100.
- **Acceptance:**
  - [ ] Caption copied.
  - [ ] First page unchanged.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Picture alone possible.
- **Test plan:** unit (copy path), manual script (copy a captioned picture to another page).
- **Sources:** our design.
- **Baseline:** no rule covers copying a caption with its picture at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own reading direction.

### DSG-36104 What a caption never changes

- **Parent / sub-features:** child of DSG-36100, children DSG-36104.1 (the limits), DSG-36104.2 (the user), DSG-36104.3 (limits)
- **What it does:** Keeps a caption words about one picture, and never a change to the picture's own file or the page.
- **Rules and edge cases:**
  - 1. A caption never changes the picture's own file, on the rule in DSG-36104.
  - 2. A caption never changes the picture's own crop, on the rule in DSG-35500.
  - 3. A caption never changes the page's own order, on the rule in DSG-36104.
  - 4. A caption never changes another picture's own words, on the rule in DSG-36104.
  - 5. A caption never changes what a reader's own search finds, on the rule in DSG-36104.
  - 6. A caption never changes the page's own tokens, on the rule in DSG-28200.
  - 7. A caption never changes the block's own kind, on the rule in DSG-36104.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any caption.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-36100.
- **Acceptance:**
  - [ ] File kept.
  - [ ] Crop kept.
  - [ ] Order kept.
  - [ ] Other pictures kept.
  - [ ] Kind kept.
- **Test plan:** unit (no stored change), manual script (add a caption and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a caption never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
