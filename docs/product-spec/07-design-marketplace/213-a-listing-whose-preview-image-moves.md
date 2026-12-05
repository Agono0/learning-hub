# 07.213 Design marketplace: a listing whose preview image moves

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing with more than one screenshot is MKT-11800, a screenshot that will not load is MKT-11802, and a listing's record is described in `packages/core/src/plugin.ts`.

### MKT-21300 A listing whose preview image moves

- **Parent / sub-features:** child of MKT-11800, children MKT-21300.1 (the preview), MKT-21300.2 (the reader), MKT-21300.3 (limits)
- **What it does:** Shows a listing's preview as a short moving picture when its publisher made one, and never starts it without the reader's own press.
- **Rules and edge cases:**
  - 1. A moving preview plays only after the reader presses it and the app never starts it on its own.
  - 2. The app never plays a moving preview with sound.
  - 3. A moving preview stops when the reader scrolls past it and the app never keeps it playing off screen.
  - 4. The app never shows a moving preview in place of the listing's own first screenshot, on the rule in MKT-11800.
  - 5. A moving preview takes no more room than the screenshot it replaces.
  - 6. The app never counts a moving preview as a video, on the rule in MKT-16500.
  - 7. The app never shows a moving preview on an item's own page after install.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: still, playing.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's preview.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] Plays on press.
  - [ ] No sound.
  - [ ] Stops off screen.
  - [ ] Room unchanged.
  - [ ] Not counted as a video.
- **Test plan:** unit (preview state), manual script (open a listing with a moving preview).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's preview at commit 37105ab and no rule covers a moving one.
- **Arabic and RTL:** The preview keeps its own framing in either direction.

### MKT-21301 A moving preview on a slow connection

- **Parent / sub-features:** child of MKT-21300, children MKT-21301.1 (the connection), MKT-21301.2 (the reader), MKT-21301.3 (limits)
- **What it does:** Shows the still picture while a moving one loads, and never leaves the reader with an empty frame.
- **Rules and edge cases:**
  - 1. A reader on a slow connection sees the still picture and the app never shows an empty frame, on the rule in MKT-11802.
  - 2. The app never starts the moving preview before it is whole.
  - 3. The app never shows the reader a spinner over the picture, on the rule in MKT-16502.
  - 4. A reader who presses before the preview is ready sees the still picture and the app never plays half of it.
  - 5. The app never loads the moving preview twice.
  - 6. The app never makes the listing's own words wait for the preview, on the rule in MKT-5000.
  - 7. The app never counts the wait as a preview the reader watched.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: still, ready.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's preview.
- **Dependencies:** MKT-21300.
- **Acceptance:**
  - [ ] Still picture shown.
  - [ ] No empty frame.
  - [ ] No spinner.
  - [ ] Loaded once.
  - [ ] Words not delayed.
- **Test plan:** unit (preview not ready), manual script (open a listing on a throttled connection).
- **Sources:** our design.
- **Baseline:** no rule covers a moving preview that is still loading at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21302 A moving preview a reader turns off

- **Parent / sub-features:** child of MKT-21300, children MKT-21302.1 (the reader), MKT-21302.2 (the listing), MKT-21302.3 (limits)
- **What it does:** Lets a reader keep every preview still, and never hides the listing because its preview does not move.
- **Rules and edge cases:**
  - 1. A reader who turns moving pictures off sees the listing's still picture and the app never plays the preview, on the rule in MKT-21300.
  - 2. The app never shows the reader a line about the choice on each listing.
  - 3. The app never writes the choice into the listing or the item.
  - 4. A moving preview that is the listing's only picture shows its first frame as a still.
  - 5. The app never counts the choice as a reason to hide the listing.
  - 6. The app never keeps the choice for one device on another, on the rule in MKT-21304.
  - 7. A publisher sees their own preview as any reader would.
- **Data:** the reader's own choice.
- **API and events:** none.
- **UI:** the listing; states: still only.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's preview; `packages/core/src/a11y.ts` for the reader's own choice.
- **Dependencies:** MKT-21300.
- **Acceptance:**
  - [ ] Still picture.
  - [ ] No line.
  - [ ] Nothing written.
  - [ ] First frame shown.
  - [ ] Listing still found.
- **Test plan:** unit (moving pictures off), manual script (turn them off and open a listing).
- **Sources:** our design.
- **Baseline:** no rule covers a reader turning moving previews off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21303 A moving preview in a search result

- **Parent / sub-features:** child of MKT-21300, children MKT-21303.1 (the result), MKT-21303.2 (the reader), MKT-21303.3 (limits)
- **What it does:** Keeps a search result still, and never starts a listing's preview inside a list of results.
- **Rules and edge cases:**
  - 1. A search result shows the listing's still picture and the app never plays a preview there, on the rule in MKT-19900.
  - 2. The app never shows a moving preview in a category's own list, on the rule in MKT-18400.
  - 3. The app never shows a moving preview on a publisher's own page.
  - 4. A reader who opens the listing from a result finds the preview where it belongs, on the rule in MKT-21300.
  - 5. The app never loads a preview for a result the reader has not opened.
  - 6. The app never shows a still frame from a preview as the listing's own picture in a result.
  - 7. The app never counts a result's own picture as a preview the reader watched.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** search results; states: still.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's preview.
- **Dependencies:** MKT-21300.
- **Acceptance:**
  - [ ] Results still.
  - [ ] Nothing loaded early.
  - [ ] Preview on the listing.
  - [ ] Publisher page still.
  - [ ] Not counted.
- **Test plan:** unit (result picture), manual script (search for a listing with a moving preview).
- **Sources:** our design.
- **Baseline:** no rule covers a moving preview in a search result at commit 37105ab.
- **Arabic and RTL:** The result follows the reader's direction.

### MKT-21304 What a moving preview never does

- **Parent / sub-features:** child of MKT-21300, children MKT-21304.1 (the limits), MKT-21304.2 (the reader), MKT-21304.3 (limits)
- **What it does:** Keeps a moving preview a picture of the item, and never a claim about what it does.
- **Rules and edge cases:**
  - 1. A moving preview never shows anything the item cannot do, on the rule in MKT-5000.
  - 2. A moving preview never plays a sound and never asks the reader for one.
  - 3. A moving preview never changes the listing's own words or its screenshots, on the rule in MKT-11800.
  - 4. A moving preview never changes an item's own version or its own price, on the rule in MKT-6000.
  - 5. A moving preview never plays for a reader who turned moving pictures off, on the rule in MKT-21302.
  - 6. A moving preview never survives the listing being withdrawn as a separate page, on the rule in MKT-9900.
  - 7. A moving preview never appears in a link's own preview, on the rule in MKT-21203.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: any preview.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's preview.
- **Dependencies:** MKT-21300.
- **Acceptance:**
  - [ ] Nothing claimed.
  - [ ] No sound.
  - [ ] Content untouched.
  - [ ] Not played when off.
  - [ ] Not in link previews.
- **Test plan:** unit (preview has no other effect), manual script (open a listing with a moving preview on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a moving preview never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
