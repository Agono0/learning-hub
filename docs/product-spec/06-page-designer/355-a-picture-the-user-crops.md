# 06.355 Page designer: a picture the user crops

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture set as the page's cover is DSG-31000, a picture made black and white is DSG-33800, and picture data lives in `packages/db/src/repos/images.ts`.

### DSG-35500 A picture the user crops

- **Parent / sub-features:** child of DSG-31000, children DSG-35500.1 (the crop), DSG-35500.2 (the user), DSG-35500.3 (limits)
- **What it does:** Lets a user cut a picture down to the part they want, and never changes the picture's own file.
- **Rules and edge cases:**
  - 1. A user crops a picture to the part they want, on the rule in DSG-31000.
  - 2. The app never changes the picture's own file for a crop, on the rule in DSG-35504.
  - 3. A user who crops sees the part they kept in plain words, on the rule in DSG-35500.
  - 4. The app never crops more than the user chose, on the rule in DSG-35500.
  - 5. A reader who looks sees the cropped part, on the rule in DSG-35502.
  - 6. The app never counts a crop as a new picture, on the rule in DSG-35504.
  - 7. A user who takes the crop off sees the whole picture again, on the rule in DSG-35501.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block editor; states: cropped.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-31000.
- **Acceptance:**
  - [ ] Crop applied.
  - [ ] File kept.
  - [ ] Kept part shown.
  - [ ] Reader sees the crop.
  - [ ] Crop removable.
- **Test plan:** unit (crop path), manual script (crop a picture and open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` stores pictures at commit 37105ab and no rule covers cropping one.
- **Arabic and RTL:** Direction independent.

### DSG-35501 A crop that leaves a picture too small

- **Parent / sub-features:** child of DSG-35500, children DSG-35501.1 (the small crop), DSG-35501.2 (the user), DSG-35501.3 (limits)
- **What it does:** Says plainly when a crop leaves too few pixels to look sharp, and never lets it blur on a big screen.
- **Rules and edge cases:**
  - 1. A crop leaving too few pixels says so in plain words, on the rule in DSG-31000.
  - 2. The app never lets a small crop blur on a big screen, on the rule in DSG-35504.
  - 3. A user who sees the line can widen the crop, on the rule in DSG-35501.
  - 4. The app never changes the picture's own file to sharpen it, on the rule in DSG-35501.
  - 5. A reader who looks sees the picture as sharp as it can be, on the rule in DSG-35500.
  - 6. The app never counts the line as a broken picture, on the rule in DSG-35504.
  - 7. A user who keeps the small crop sees it at the size it can hold, on the rule in DSG-35501.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block editor; states: crop too small.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-35500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No blur.
  - [ ] Widening works.
  - [ ] File kept.
  - [ ] Held at its own size.
- **Test plan:** unit (small crop path), manual script (crop to a tiny square and view on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers a crop that leaves a picture too small at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35502 A crop on a picture the user already made black and white

- **Parent / sub-features:** child of DSG-35500, children DSG-35502.1 (the two), DSG-35502.2 (the user), DSG-35502.3 (limits)
- **What it does:** Keeps a crop and a colour change apart, and never undoes one when the user changes the other.
- **Rules and edge cases:**
  - 1. A crop and a colour change sit apart on one picture, on the rule in DSG-33800.
  - 2. The app never undoes one when the user changes the other, on the rule in DSG-35504.
  - 3. A user who changes the colour sees the crop kept, on the rule in DSG-35502.
  - 4. The app never changes the picture's own file for either, on the rule in DSG-35502.
  - 5. A reader who looks sees the cropped part in the colour chosen, on the rule in DSG-35500.
  - 6. The app never counts the pair as two pictures, on the rule in DSG-35504.
  - 7. A user who takes both off sees the picture as it came, on the rule in DSG-35502.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the block editor; states: cropped and black and white.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-35500.
- **Acceptance:**
  - [ ] Both kept apart.
  - [ ] Nothing undone.
  - [ ] Colour change keeps the crop.
  - [ ] File kept.
  - [ ] Both removable.
- **Test plan:** unit (two settings path), manual script (crop a black and white picture).
- **Sources:** our design.
- **Baseline:** no rule covers a crop on a black and white picture at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-35503 A crop the user copies to another page

- **Parent / sub-features:** child of DSG-35500, children DSG-35503.1 (the copy), DSG-35503.2 (the user), DSG-35503.3 (limits)
- **What it does:** Copies a cropped picture to another page with the crop kept, and never crops the other page's own pictures.
- **Rules and edge cases:**
  - 1. A copied picture keeps its own crop, on the rule in DSG-31000.
  - 2. The app never crops the other page's own pictures, on the rule in DSG-35504.
  - 3. A user who copies sees one plain line that the crop came too, on the rule in DSG-35503.
  - 4. The app never changes the picture's own file for the copy, on the rule in DSG-35503.
  - 5. A user who crops it on the second page sees the first page unchanged, on the rule in DSG-35500.
  - 6. The app never counts a copied crop as a new picture, on the rule in DSG-35504.
  - 7. A user who takes the crop off on the second page sees the whole picture there, on the rule in DSG-35503.
- **Data:** the block's own picture.
- **API and events:** none.
- **UI:** the page; states: copied crop.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-35500.
- **Acceptance:**
  - [ ] Crop copied.
  - [ ] Other pictures untouched.
  - [ ] Line shown.
  - [ ] File kept.
  - [ ] Pages independent.
- **Test plan:** unit (copy path), manual script (copy a cropped picture to a second page).
- **Sources:** our design.
- **Baseline:** no rule covers copying a cropped picture at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35504 What a crop never changes

- **Parent / sub-features:** child of DSG-35500, children DSG-35504.1 (the limits), DSG-35504.2 (the user), DSG-35504.3 (limits)
- **What it does:** Keeps a crop a change to the part shown, and never a change to the picture's own file or the page.
- **Rules and edge cases:**
  - 1. A crop never changes the picture's own file, on the rule in DSG-35504.
  - 2. A crop never changes the picture's own colours, on the rule in DSG-33800.
  - 3. A crop never changes the block's own text, on the rule in DSG-35504.
  - 4. A crop never changes the page's own order, on the rule in DSG-35504.
  - 5. A crop never changes another picture's own part, on the rule in DSG-35504.
  - 6. A crop never changes what a reader's own search finds, on the rule in DSG-35504.
  - 7. A crop never changes the page's own tokens, on the rule in DSG-28200.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any crop.
- **Repo placement:** `packages/db/src/repos/images.ts` for pictures.
- **Dependencies:** DSG-35500.
- **Acceptance:**
  - [ ] File kept.
  - [ ] Colours kept.
  - [ ] Text kept.
  - [ ] Order kept.
  - [ ] Other pictures kept.
- **Test plan:** unit (no stored change), manual script (crop a picture and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a crop never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
