# 07.224 Design marketplace: a listing whose screenshots a reader hides

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's figure is MKT-17600, a screenshot a publisher uploads is MKT-11800, and images are stored through `packages/db/src/repos/images.ts`.

### MKT-22400 A listing whose screenshots a reader hides

- **Parent / sub-features:** child of MKT-11800, children MKT-22400.1 (the screenshots), MKT-22400.2 (the reader), MKT-22400.3 (limits)
- **What it does:** Lets a reader put a listing's screenshots away and read the item's own facts, and never makes them hide them on every listing.
- **Rules and edge cases:**
  - 1. A reader who hides a listing's screenshots sees the item's own facts at their full width and the app never keeps the empty space, on the rule in MKT-11800.
  - 2. The app never hides the item's own figure for the item itself, on the rule in MKT-17600.
  - 3. The app never keeps the screenshots hidden on the next listing, on the rule in MKT-22402.
  - 4. A reader who shows them again finds the first one first.
  - 5. The app never loads a hidden screenshot's own bytes, on the rule in MKT-11803.
  - 6. The app never counts hiding as a report of the screenshots, on the rule in MKT-20700.
  - 7. The app never shows the publisher that a reader hid them.
- **Data:** the reader's own state for this listing.
- **API and events:** none.
- **UI:** the listing; states: shown, hidden.
- **Repo placement:** `packages/db/src/repos/images.ts` for the screenshots; the listing in `apps/web/src/components`.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] Facts full width.
  - [ ] Figure kept.
  - [ ] Next listing shows them.
  - [ ] First one first.
  - [ ] Nothing told.
- **Test plan:** unit (hidden state), manual script (hide screenshots and read the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a listing's screenshots at commit 37105ab and no rule covers a reader hiding them.
- **Arabic and RTL:** Direction independent.

### MKT-22401 A screenshot the reader opens large

- **Parent / sub-features:** child of MKT-22400, children MKT-22401.1 (the view), MKT-22401.2 (the reader), MKT-22401.3 (limits)
- **What it does:** Lets a reader open one screenshot large, and never makes them open the rest to see it.
- **Rules and edge cases:**
  - 1. A reader who opens one screenshot sees it large with its own caption, on the rule in MKT-11801.
  - 2. The app never loads the next screenshot before the reader moves to it, on the rule in MKT-11803.
  - 3. The app never crops a screenshot to fit the screen, on the rule in MKT-17600.
  - 4. A reader who moves to the next one keeps their own place in the listing for when they close it.
  - 5. The app never shows a screenshot's own caption over the screenshot's own content.
  - 6. A reader who closes the large view returns to the same place on the listing, on the rule in MKT-21900.
  - 7. The app never counts an opened screenshot as a download of the item, on the rule in MKT-13200.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: large view.
- **Repo placement:** `packages/db/src/repos/images.ts` for the screenshots.
- **Dependencies:** MKT-22400.
- **Acceptance:**
  - [ ] Large with caption.
  - [ ] Next not loaded early.
  - [ ] No crop.
  - [ ] Place kept on close.
  - [ ] Nothing counted.
- **Test plan:** unit (large view fields), manual script (open a screenshot large and close it).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot opened large at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22402 A reader's own choice for every listing

- **Parent / sub-features:** child of MKT-22400, children MKT-22402.1 (the setting), MKT-22402.2 (the reader), MKT-22402.3 (limits)
- **What it does:** Lets a reader keep screenshots hidden for every listing they open, and never hides them for another person.
- **Rules and edge cases:**
  - 1. A reader who sets the choice keeps it for every listing they open on this device and the app never applies it to another person, on the rule in MKT-22400.
  - 2. The app never hides the item's own figure through the setting, on the rule in MKT-17600.
  - 3. The app never keeps the setting across devices, on the rule in MKT-11304.
  - 4. A guest opens a listing with the screenshots shown, on the rule in MKT-21503.
  - 5. The app never writes the setting into any listing.
  - 6. A reader who turns the setting off sees screenshots on the next listing they open.
  - 7. The app never shows the reader a line about the setting on each listing.
- **Data:** the reader's own setting for this device.
- **API and events:** none.
- **UI:** the marketplace; states: setting on, off.
- **Repo placement:** `packages/db/src/repos/images.ts` for the screenshots; the setting in `apps/web/src/components`.
- **Dependencies:** MKT-22400.
- **Acceptance:**
  - [ ] Kept per device.
  - [ ] Figure still shown.
  - [ ] Not across devices.
  - [ ] Guest sees them.
  - [ ] Nothing written to listings.
- **Test plan:** unit (setting read), manual script (set the choice and open three listings).
- **Sources:** our design.
- **Baseline:** no rule covers a reader's choice for every listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22403 A listing whose screenshots do not load

- **Parent / sub-features:** child of MKT-22400, children MKT-22403.1 (the failure), MKT-22403.2 (the reader), MKT-22403.3 (limits)
- **What it does:** Keeps a listing readable when its screenshots fail, and never shows a reader an empty frame where one should be.
- **Rules and edge cases:**
  - 1. A screenshot that fails to load leaves the listing's own facts in place and the app never shows an empty frame, on the rule in MKT-11803.
  - 2. The app never retries a failed screenshot more than once on the reader's own connection.
  - 3. A reader who opens a failed screenshot sees a plain line and no broken image.
  - 4. The app never shows the failure to the publisher as a report, on the rule in MKT-20700.
  - 5. The app never counts a failed screenshot in the listing's own count of screenshots, on the rule in MKT-11800.
  - 6. A listing whose screenshots all fail still shows its own figure, on the rule in MKT-17600.
  - 7. The app never hides the install control while a screenshot loads, on the rule in MKT-5000.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: failed screenshot.
- **Repo placement:** `packages/db/src/repos/images.ts` for the screenshots; `apps/web/src/lib/use-api-error.ts` for the failure.
- **Dependencies:** MKT-22400.
- **Acceptance:**
  - [ ] Facts stay.
  - [ ] One retry.
  - [ ] Plain line.
  - [ ] Nothing reported.
  - [ ] Install control stays.
- **Test plan:** unit (failed image), manual script (open a listing with a broken screenshot).
- **Sources:** our design.
- **Baseline:** no rule covers a listing whose screenshots do not load at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22404 What hidden screenshots never change

- **Parent / sub-features:** child of MKT-22400, children MKT-22404.1 (the limits), MKT-22404.2 (the reader), MKT-22404.3 (limits)
- **What it does:** Keeps a reader's own view of the screenshots a view, and never a change to the listing or to what others see.
- **Rules and edge cases:**
  - 1. Hidden screenshots never change the listing's own facts, version, or price, on the rule in MKT-11000.
  - 2. Hidden screenshots never change the listing's own count of screenshots, on the rule in MKT-11800.
  - 3. Hidden screenshots never change the item's own figure, on the rule in MKT-17600.
  - 4. Hidden screenshots never reach the publisher, on the rule in MKT-22400.
  - 5. Hidden screenshots never change what a search result shows, on the rule in MKT-19900.
  - 6. Hidden screenshots never change another reader's own view, on the rule in MKT-22402.
  - 7. Hidden screenshots never change what a reader who copies the listing gets, on the rule in MKT-20102.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any view.
- **Repo placement:** `packages/db/src/repos/images.ts` for the screenshots.
- **Dependencies:** MKT-22400.
- **Acceptance:**
  - [ ] Facts untouched.
  - [ ] Counts untouched.
  - [ ] Publisher not told.
  - [ ] Search unchanged.
  - [ ] Copy unchanged.
- **Test plan:** unit (no stored change), manual script (hide screenshots and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what hidden screenshots never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
