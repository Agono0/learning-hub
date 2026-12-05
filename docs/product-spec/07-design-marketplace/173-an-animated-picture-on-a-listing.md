# 07.173 Design marketplace: an animated picture on a listing

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Opening a screenshot is MKT-8400 and removing one is MKT-8700. Item pages read through `packages/core/src/plugin.ts`.

### MKT-17300 An animated picture on a listing

- **Parent / sub-features:** child of MKT-8400, children MKT-17300.1 (the picture), MKT-17300.2 (the reader), MKT-17300.3 (limits)
- **What it does:** Keeps a moving picture from playing on its own where the reader did not ask for it.
- **Rules and edge cases:**
  - 1. An animated picture on a listing stays still until the reader opens it and the app never plays it in the list.
  - 2. The app shows one still frame of it in the list and the app never shows an empty place.
  - 3. The app plays it when the reader opens the viewer, on the rule in MKT-8400.
  - 4. The app stops the picture when the viewer closes and the app never leaves it running.
  - 5. The app never plays a picture's sound on its own.
  - 6. The app never shows a line about a moving picture.
  - 7. A device set to reduce motion shows the still frame in the viewer too.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: still frame, playing, reduced motion.
- **Repo placement:** `packages/core/src/plugin.ts`, viewer (path unknown at 37105ab).
- **Dependencies:** MKT-8400.
- **Acceptance:**
  - [ ] Still in the list.
  - [ ] Plays in the viewer.
  - [ ] Stops on close.
  - [ ] No sound alone.
  - [ ] Still frame under reduced motion.
- **Test plan:** unit (animation gate), manual script (open a listing with an animated picture and close the viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's pictures at commit 37105ab and no rule covers a moving picture.
- **Arabic and RTL:** Direction independent.

### MKT-17301 A picture the reader's device will not play

- **Parent / sub-features:** child of MKT-17300, children MKT-17301.1 (the device), MKT-17301.2 (the picture), MKT-17301.3 (limits)
- **What it does:** Keeps a listing readable when its picture cannot play on the reader's device.
- **Rules and edge cases:**
  - 1. A picture a device cannot play shows its still frame and the app never shows a broken box.
  - 2. The app never plays the picture through another app.
  - 3. The app keeps the listing's other pictures where they were.
  - 4. The app never shows a line about the device.
  - 5. The app keeps the picture's own caption, on the rule in MKT-8700.
  - 6. The app never removes the picture from the listing for one device.
  - 7. A picture that fails twice on one device shows as a still frame for that reader from then on.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: playing, still frame.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17300, MKT-8700.
- **Acceptance:**
  - [ ] Still frame shown.
  - [ ] No broken box.
  - [ ] Other pictures kept.
  - [ ] No line about the device.
  - [ ] Caption kept.
- **Test plan:** unit (unsupported picture), manual script (open the listing on a device without the codec).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a picture a device cannot play at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17302 An animated picture and a reader who cannot see it

- **Parent / sub-features:** child of MKT-17300, children MKT-17302.1 (the description), MKT-17302.2 (the reader), MKT-17302.3 (limits)
- **What it does:** Keeps a moving picture's meaning available in words to a reader who cannot watch it.
- **Rules and edge cases:**
  - 1. A picture the publisher described in words shows that description in the viewer and the app never leaves it out, on the rule in MKT-4500.
  - 2. The app keeps the description readable without opening the picture.
  - 3. The app never writes a description of its own.
  - 4. The app never reads a picture's description aloud on its own.
  - 5. The app keeps a picture with no description as a picture with no description and the app never fills one in.
  - 6. The app never shows a line about a missing description.
  - 7. A reader who uses a screen reader reaches the picture and its description in the page's own order.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: described, not described.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17300, MKT-4500.
- **Acceptance:**
  - [ ] Publisher's description shown.
  - [ ] Readable without the picture.
  - [ ] No invented description.
  - [ ] Order kept for a screen reader.
  - [ ] No line shown.
- **Test plan:** unit (description presence), manual script (open a described picture with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a described moving picture at commit 37105ab.
- **Arabic and RTL:** The description follows its own direction and never borrows the page's.

### MKT-17303 A listing whose picture file is too large

- **Parent / sub-features:** child of MKT-17300, children MKT-17303.1 (the size), MKT-17303.2 (the publisher), MKT-17303.3 (limits)
- **What it does:** Tells a publisher plainly that a picture is over the size the listing holds.
- **Rules and edge cases:**
  - 1. A picture over the size limit is refused when the publisher adds it and the app never keeps it on the listing.
  - 2. The app states the limit in one line and the app never states it as a number of steps.
  - 3. The app keeps the listing's other pictures as they were.
  - 4. The app never shrinks a picture on its own and the app never keeps a smaller copy without saying so.
  - 5. The app never shows a line about a file format.
  - 6. The app keeps the publisher's place in the form so they can choose another file.
  - 7. A listing whose only picture was refused still publishes with no pictures, on the rule in MKT-8700.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing form; states: accepted, refused.
- **Repo placement:** `packages/core/src/plugin.ts`, listing form (path unknown at 37105ab).
- **Dependencies:** MKT-17300, MKT-8700.
- **Acceptance:**
  - [ ] Over size refused.
  - [ ] Limit stated in one line.
  - [ ] Other pictures kept.
  - [ ] Place in the form kept.
  - [ ] Listing publishes without pictures.
- **Test plan:** unit (size check), manual script (add a picture over the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a picture over the size limit at commit 37105ab.
- **Arabic and RTL:** The limit line is translated and its number keeps the user's digits.

### MKT-17304 What an animated picture never does

- **Parent / sub-features:** child of MKT-17300, children MKT-17304.1 (no autoplay), MKT-17304.2 (no report), MKT-17304.3 (limits)
- **What it does:** Keeps a moving picture from playing in a list, looping forever or reporting a reader.
- **Rules and edge cases:**
  - 1. An animated picture never plays in a list or a search result, on the rule in MKT-9400.
  - 2. The app never loops a picture after the reader closes the viewer.
  - 3. The app never downloads a picture before the reader opens the listing.
  - 4. The app never reports how long a reader watched a picture.
  - 5. The app never shows one reader's picture choice to a publisher.
  - 6. The app never plays a picture that a listing's own preview does not hold.
  - 7. The help states in one sentence that a moving picture plays only when opened.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17300, MKT-9400.
- **Acceptance:**
  - [ ] No autoplay in lists.
  - [ ] No loop after close.
  - [ ] No early download.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (scroll a list with an animated picture and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a moving picture may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
