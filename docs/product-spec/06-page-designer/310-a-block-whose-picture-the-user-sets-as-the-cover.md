# 06.310 Page designer: a block whose picture the user sets as the cover

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block whose picture the user replaces is DSG-26200, a block whose picture opens larger is DSG-29400, and image data lives in `packages/db/src/repos/images.ts`.

### DSG-31000 A block whose picture the user sets as the cover

- **Parent / sub-features:** child of DSG-29400, children DSG-31000.1 (the cover), DSG-31000.2 (the reader), DSG-31000.3 (limits)
- **What it does:** Uses one picture from the page as its cover where the page is listed or shared, and never uses a picture the user did not pick.
- **Rules and edge cases:**
  - 1. A picture the user marked as the cover appears where the page is listed or shared, on the rule in DSG-29400.
  - 2. The app never uses a picture the user did not pick as the cover, on the rule in DSG-31004.
  - 3. A user who marks a picture sees it marked in the editor, on the rule in DSG-31000.
  - 4. The app never crops a cover to fit without the user's own frame, on the rule in DSG-30300.
  - 5. A reader who opens a shared link sees the same cover, on the rule in DSG-31002.
  - 6. The app never counts a cover as a new block, on the rule in DSG-31004.
  - 7. A user who marks another picture sees only one cover at a time, on the rule in DSG-31001.
- **Data:** the page's own cover picture.
- **API and events:** none.
- **UI:** the block editor; states: cover marked.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Cover used where listed.
  - [ ] Nothing else used.
  - [ ] Mark shown.
  - [ ] Frame kept.
  - [ ] One cover only.
- **Test plan:** unit (cover path), manual script (mark a cover and open a shared link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds image bytes at commit 37105ab and no rule covers a picture set as the page's cover.
- **Arabic and RTL:** The cover keeps its own framing whatever the page's direction is.

### DSG-31001 A page with no picture to use as a cover

- **Parent / sub-features:** child of DSG-31000, children DSG-31001.1 (no picture), DSG-31001.2 (the reader), DSG-31001.3 (limits)
- **What it does:** Shows a plain card when a page has no picture for a cover, and never borrows one from another page.
- **Rules and edge cases:**
  - 1. A page with no picture shows a plain card where it is listed, on the rule in DSG-31000.
  - 2. The app never borrows a picture from another page for a cover, on the rule in DSG-31004.
  - 3. A user who sees the card can mark a picture later, on the rule in DSG-31001.
  - 4. The app never generates a picture for a cover, on the rule in DSG-31001.
  - 5. A reader who opens the page sees the page's own words first, on the rule in DSG-31000.
  - 6. The app never counts a plain card as a broken page, on the rule in DSG-31004.
  - 7. A user who marks a picture sees the card replaced at once, on the rule in DSG-31001.
- **Data:** the page's own cover picture.
- **API and events:** none.
- **UI:** the page's own list; states: no cover.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-31000.
- **Acceptance:**
  - [ ] Plain card shown.
  - [ ] Nothing borrowed.
  - [ ] Mark later possible.
  - [ ] Nothing generated.
  - [ ] Card replaced at once.
- **Test plan:** unit (no-cover path), manual script (open a page with no picture in a list).
- **Sources:** our design.
- **Baseline:** no rule covers a page with no picture to use as a cover at commit 37105ab.
- **Arabic and RTL:** The card's own words read in the reader's direction.

### DSG-31002 A cover on a shared link

- **Parent / sub-features:** child of DSG-31000, children DSG-31002.1 (the link), DSG-31002.2 (the reader), DSG-31002.3 (limits)
- **What it does:** Shows the page's own cover in the preview of a shared link, and never shows a reader anything from the page's own text.
- **Rules and edge cases:**
  - 1. A shared link shows the page's own cover in its preview, on the rule in DSG-31000.
  - 2. The app never shows a reader the page's own text in a link preview, on the rule in DSG-31004.
  - 3. A user who copies the guest link sees the same preview, on the rule in DSG-26800.
  - 4. The app never changes a cover the user set for a preview, on the rule in DSG-31002.
  - 5. A reader who opens the link sees the page as any other, on the rule in DSG-31000.
  - 6. The app never counts a preview as a page view, on the rule in DSG-31004.
  - 7. A user who changes the cover sees the new one in the next preview, on the rule in DSG-31002.
- **Data:** the page's own cover picture.
- **API and events:** none.
- **UI:** the shared link's preview; states: cover shown.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-31000.
- **Acceptance:**
  - [ ] Cover in the preview.
  - [ ] No page text.
  - [ ] Same on a copied link.
  - [ ] Cover kept.
  - [ ] New cover in the next preview.
- **Test plan:** unit (preview path), manual script (paste a guest link into a chat app and look at the preview).
- **Sources:** our design.
- **Baseline:** no rule covers a cover on a shared link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-31003 A cover picture the user deletes

- **Parent / sub-features:** child of DSG-31000, children DSG-31003.1 (the delete), DSG-31003.2 (the reader), DSG-31003.3 (limits)
- **What it does:** Falls back to a plain card when the user deletes the cover picture, and never picks another picture for them.
- **Rules and edge cases:**
  - 1. A deleted cover leaves a plain card where the page is listed, on the rule in DSG-31000.
  - 2. The app never picks another picture from the page as a cover, on the rule in DSG-31004.
  - 3. A user who deletes the cover sees a plain note about the card, on the rule in DSG-31003.
  - 4. The app never blocks the delete to keep a cover, on the rule in DSG-31003.
  - 5. A reader who opens a link made before the delete sees the card, on the rule in DSG-31000.
  - 6. The app never counts a deleted cover as a deleted page, on the rule in DSG-31004.
  - 7. A user who marks another picture sees a cover again, on the rule in DSG-31003.
- **Data:** the page's own cover picture.
- **API and events:** none.
- **UI:** the block editor; states: cover deleted.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-31000.
- **Acceptance:**
  - [ ] Card shown.
  - [ ] Nothing picked for them.
  - [ ] Note shown.
  - [ ] Delete not blocked.
  - [ ] Cover again on a new mark.
- **Test plan:** unit (delete path), manual script (delete a cover picture and open an old link).
- **Sources:** our design.
- **Baseline:** no rule covers a cover picture the user deletes at commit 37105ab.
- **Arabic and RTL:** The note reads in the user's own direction.

### DSG-31004 What a cover never changes

- **Parent / sub-features:** child of DSG-31000, children DSG-31004.1 (the limits), DSG-31004.2 (the reader), DSG-31004.3 (limits)
- **What it does:** Keeps a cover a picture shown where the page is listed, and never a change to the picture, the page or a reader's own view.
- **Rules and edge cases:**
  - 1. A cover never changes the picture's own bytes, on the rule in DSG-31004.
  - 2. A cover never changes the picture's own words for a reader who cannot see it, on the rule in DSG-29000.
  - 3. A cover never changes the page's own blocks, on the rule in DSG-31004.
  - 4. A cover never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A cover never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A cover never changes the block's own position on the page, on the rule in DSG-31004.
  - 7. A cover never changes what the app stores about a reader, on the rule in DSG-31004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any cover.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-31000.
- **Acceptance:**
  - [ ] Bytes kept.
  - [ ] Words kept.
  - [ ] Blocks kept.
  - [ ] Search kept.
  - [ ] Position kept.
- **Test plan:** unit (no stored change), manual script (mark and unmark a cover and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a cover never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
