# 06.262 Page designer: a block whose own image the user replaces

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own file is DSG-15000, a block copied to another page is DSG-9400, and images live in `packages/db/src/repos/images.ts`.

### DSG-26200 A block whose own image the user replaces

- **Parent / sub-features:** child of DSG-15000, children DSG-26200.1 (the replace), DSG-26200.2 (the user), DSG-26200.3 (limits)
- **What it does:** Lets a user put a new image in a block in place of the old one, and never leaves the block holding two images.
- **Rules and edge cases:**
  - 1. A replaced image shows in the block in place of the old one, on the rule in DSG-15000.
  - 2. The app never keeps the old image in the block after a replace, on the rule in DSG-26204.
  - 3. A user who replaces an image sees the block's own size follow the new one, on the rule in DSG-26200.
  - 4. The app never changes the block's own kind through a replace, on the rule in DSG-9200.
  - 5. A block whose own image the user replaces keeps its own place in the page, on the rule in DSG-21101.
  - 6. The app never counts a replace as a new block, on the rule in DSG-16104.
  - 7. A user who replaces an image can undo it and get the old one back, on the rule in DSG-26201.
- **Data:** the block's own image.
- **API and events:** none.
- **UI:** the page; states: image replaced.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own image.
- **Dependencies:** DSG-15000.
- **Acceptance:**
  - [ ] New image shown.
  - [ ] Old one gone.
  - [ ] Size follows.
  - [ ] Kind unchanged.
  - [ ] Undo restores.
- **Test plan:** unit (replace path), manual script (replace an image in a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a block's own image at commit 37105ab and no rule covers a replace.
- **Arabic and RTL:** Direction independent.

### DSG-26201 A replace the user undoes

- **Parent / sub-features:** child of DSG-26200, children DSG-26201.1 (the undo), DSG-26201.2 (the user), DSG-26201.3 (limits)
- **What it does:** Puts the earlier image back and never loses it because the new one took its place.
- **Rules and edge cases:**
  - 1. An undone replace shows the earlier image again, on the rule in DSG-26200.
  - 2. The app never loses an image the user replaced, on the rule in DSG-26204.
  - 3. A user who undoes a replace after a while still gets the earlier image, on the rule in DSG-26201.
  - 4. The app never keeps the new image beside the old one after an undo, on the rule in DSG-26200.
  - 5. An undone replace leaves the block's own size as the earlier image had it, on the rule in DSG-15000.
  - 6. The app never counts an undo as a new image, on the rule in DSG-4300.
  - 7. A user who undoes a replace on a page they shared shows guests the earlier image, on the rule in DSG-26202.
- **Data:** the block's own image.
- **API and events:** none.
- **UI:** the page; states: replace undone.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own image.
- **Dependencies:** DSG-26200.
- **Acceptance:**
  - [ ] Earlier image back.
  - [ ] Nothing lost.
  - [ ] New one gone.
  - [ ] Size as before.
  - [ ] Guests see it.
- **Test plan:** unit (undo path), manual script (replace an image and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a replace the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26202 A replaced image in a page a guest reads

- **Parent / sub-features:** child of DSG-26200, children DSG-26202.1 (the guest), DSG-26202.2 (the user), DSG-26202.3 (limits)
- **What it does:** Shows a guest the image the page holds now and never the one it held before.
- **Rules and edge cases:**
  - 1. A guest sees the current image, on the rule in DSG-21503.
  - 2. The app never shows a guest an image the user replaced, on the rule in DSG-26204.
  - 3. A user who shares a page after a replace sees the new image in the preview, on the rule in DSG-21304.
  - 4. The app never leaves a guest's own open page on the old image after a reload, on the rule in DSG-26202.
  - 5. A guest who prints a page after a replace prints the new image, on the rule in DSG-20104.
  - 6. The app never tells a guest that an image was replaced.
  - 7. A guest link that expired shows no image at all, on the rule in DSG-18100.
- **Data:** the block's own image.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own image.
- **Dependencies:** DSG-26200.
- **Acceptance:**
  - [ ] Current image.
  - [ ] Old one never shown.
  - [ ] Preview matches.
  - [ ] Reload is fresh.
  - [ ] Print matches.
- **Test plan:** unit (guest path), manual script (replace an image and open the guest link).
- **Sources:** our design.
- **Baseline:** no rule covers a replaced image a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26203 An image that will not load after a replace

- **Parent / sub-features:** child of DSG-26200, children DSG-26203.1 (the failure), DSG-26203.2 (the user), DSG-26203.3 (limits)
- **What it does:** Tells a user plainly when a new image did not take, and never leaves the block with nothing.
- **Rules and edge cases:**
  - 1. A replace that did not take shows the earlier image still there, on the rule in DSG-26200.
  - 2. The app never leaves a block with no image after a failed replace, on the rule in DSG-26204.
  - 3. A user whose replace failed sees a plain line and can try again, on the rule in DSG-26203.
  - 4. The app never counts a failed replace as a change to the page, on the rule in DSG-4300.
  - 5. A file the app cannot read is refused before the block changes, on the rule in DSG-15000.
  - 6. The app never converts a file on the user's behalf, on the rule in DSG-26204.
  - 7. A failed replace leaves the page's own count of blocks as it was, on the rule in DSG-16104.
- **Data:** the block's own image.
- **API and events:** none.
- **UI:** the page; states: replace failed.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own image.
- **Dependencies:** DSG-26200.
- **Acceptance:**
  - [ ] Earlier image kept.
  - [ ] Block never empty.
  - [ ] Plain line.
  - [ ] Nothing counted.
  - [ ] Bad file refused.
- **Test plan:** unit (failure path), manual script (pick a file the app cannot read).
- **Sources:** our design.
- **Baseline:** no rule covers an image that will not load after a replace at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26204 What a replace never changes

- **Parent / sub-features:** child of DSG-26200, children DSG-26204.1 (the limits), DSG-26204.2 (the user), DSG-26204.3 (limits)
- **What it does:** Keeps a replace a change to one block's own image, and never a change to the page's own words, its order, or another block.
- **Rules and edge cases:**
  - 1. A replace never changes the page's own count of words, on the rule in DSG-16104.
  - 2. A replace never changes a block's own place in the order, on the rule in DSG-21101.
  - 3. A replace never changes another block's own image, on the rule in DSG-26200.
  - 4. A replace never changes the block's own text, on the rule in DSG-9200.
  - 5. A replace never changes a copy of the block on another page, on the rule in DSG-9400.
  - 6. A replace never changes what a guest may read, on the rule in DSG-26202.
  - 7. A replace never changes the page's own history beyond its own entry, on the rule in DSG-4300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any replace.
- **Repo placement:** `packages/db/src/repos/images.ts` for the block's own image.
- **Dependencies:** DSG-26200.
- **Acceptance:**
  - [ ] Count unchanged.
  - [ ] Order kept.
  - [ ] Other images untouched.
  - [ ] Text untouched.
  - [ ] Copies untouched.
- **Test plan:** unit (no stored change beyond the image), manual script (replace an image and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a replace never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
