# 07.188 Design marketplace: a screenshot that shows another app

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Opening a screenshot is MKT-8400 and a design that looks like another is MKT-10500. Screenshots are declared in `packages/core/src/plugin.ts`.

### MKT-18800 A screenshot that shows another app

- **Parent / sub-features:** child of MKT-8400, children MKT-18800.1 (the picture), MKT-18800.2 (the reader), MKT-18800.3 (limits)
- **What it does:** Shows a screenshot as its publisher sent it and never claims it is the app's own screen.
- **Rules and edge cases:**
  - 1. A screenshot that shows another app's own screen shows as sent and the app never marks it as the app's own.
  - 2. The app never crops another app's name out of a screenshot.
  - 3. The app keeps the picture's own proportions, on the rule in MKT-8400.
  - 4. The app never writes a caption of its own for a picture.
  - 5. The app never shows a line about another app in a picture.
  - 6. The app keeps the listing's own text apart from the picture.
  - 7. A reader who opens the picture sees it whole and the app never cuts its edges.
- **Data:** the listing's own pictures.
- **API and events:** none.
- **UI:** the item page; states: picture opened.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-8400, MKT-10500.
- **Acceptance:**
  - [ ] Picture as sent.
  - [ ] Nothing cropped.
  - [ ] Proportions kept.
  - [ ] No caption written.
  - [ ] Whole in the viewer.
- **Test plan:** unit (picture render), manual script (open a listing whose picture shows another app).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's pictures at commit 37105ab and no rule covers a picture showing another app.
- **Arabic and RTL:** Direction independent.

### MKT-18801 A screenshot of the app's own screen

- **Parent / sub-features:** child of MKT-18800, children MKT-18801.1 (the frame), MKT-18801.2 (the reader), MKT-18801.3 (limits)
- **What it does:** Keeps a screenshot of the app from carrying a reader's own data into a listing.
- **Rules and edge cases:**
  - 1. A screenshot that shows a reader's own screen shows only what the publisher sent and the app never adds the reader's own data.
  - 2. The app never draws a reader's own name or pages into a picture.
  - 3. The app keeps the picture's own words as they were when it was sent.
  - 4. The app never shows a picture from the reader's own device in a listing.
  - 5. The app never shows a line about a picture's contents.
  - 6. The app keeps the picture inside its own frame on the page.
  - 7. A reader who shares the listing shares the publisher's picture and never their own screen.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: picture from the publisher.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18800.
- **Acceptance:**
  - [ ] No reader data added.
  - [ ] Picture words kept.
  - [ ] Nothing from the device shown.
  - [ ] Framed on the page.
  - [ ] Shared picture is the publisher's.
- **Test plan:** unit (picture content), manual script (open a listing with a screenshot of the app).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a screenshot of the app's own screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18802 A screenshot a publisher replaces

- **Parent / sub-features:** child of MKT-18800, children MKT-18802.1 (the change), MKT-18802.2 (the listing), MKT-18802.3 (limits)
- **What it does:** Keeps a replaced screenshot from leaving the old one anywhere.
- **Rules and edge cases:**
  - 1. A replaced screenshot leaves the listing and the app never shows the old one, on the rule in MKT-8700.
  - 2. The app keeps the picture's own place in the listing's own order.
  - 3. The app never keeps the old picture for a reader who had the page open, on the next load.
  - 4. The app never shows a line about a replaced picture.
  - 5. The app keeps the listing's own name and price where they were.
  - 6. The app never reorders the other pictures for a replacement.
  - 7. A reader who saved the old picture before the change keeps their own copy.
- **Data:** the listing's own pictures.
- **API and events:** none.
- **UI:** the item page; states: picture replaced.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18800, MKT-8700.
- **Acceptance:**
  - [ ] Old picture gone.
  - [ ] Place kept.
  - [ ] Other pictures in order.
  - [ ] No line shown.
  - [ ] Reader's own copy untouched.
- **Test plan:** unit (picture replacement), manual script (replace a listing's picture and reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a replaced screenshot at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18803 A screenshot a reader reports

- **Parent / sub-features:** child of MKT-18800, children MKT-18803.1 (the report), MKT-18803.2 (the picture), MKT-18803.3 (limits)
- **What it does:** Keeps a report about a picture from removing the picture or the listing on its own.
- **Rules and edge cases:**
  - 1. A report about a picture records the listing and the picture's own place and the app never removes either, on the rule in MKT-18100.
  - 2. The app keeps the picture readable while the report stands.
  - 3. The app never hides the picture from the listing.
  - 4. The app never tells the publisher who reported the picture.
  - 5. The app keeps a reader's own place on the page after a report.
  - 6. The app never shows a line about a picture being reported.
  - 7. A listing withdrawn by its publisher closes the report with it, on the rule in MKT-9900.
- **Data:** the report and the picture's own place.
- **API and events:** none.
- **UI:** the item page; states: picture reported.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18800, MKT-18100, MKT-9900.
- **Acceptance:**
  - [ ] Picture kept.
  - [ ] Listing kept.
  - [ ] Publisher not told.
  - [ ] No line shown.
  - [ ] Report closed on withdrawal.
- **Test plan:** unit (report on a picture), manual script (report a listing's picture).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a report about a screenshot at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18804 What a screenshot never does

- **Parent / sub-features:** child of MKT-18800, children MKT-18804.1 (no edit), MKT-18804.2 (no report), MKT-18804.3 (limits)
- **What it does:** Keeps a screenshot from being changed, used to track a reader or standing in for the listing's text.
- **Rules and edge cases:**
  - 1. A screenshot is never cropped, brightened or redrawn by the app.
  - 2. The app never reads a picture's own text to fill a listing's fields.
  - 3. The app never reports how long a reader looked at a picture.
  - 4. The app never shows a picture's own text as the listing's price or licence line, on the rule in MKT-9100.
  - 5. The app never plays a picture as if it were a demo, on the rule in MKT-18000.
  - 6. The app never shows a picture before a reader opens the listing, on the rule in MKT-17304.
  - 7. The help states in one sentence that a screenshot is the publisher's own picture.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18800, MKT-9100, MKT-17304.
- **Acceptance:**
  - [ ] Picture unchanged.
  - [ ] No text read into fields.
  - [ ] Nothing reported.
  - [ ] Not played as a demo.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a listing with screenshots and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a screenshot may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
