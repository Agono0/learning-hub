# 07.384 Design marketplace: a listing a reader opens from a printed square code

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A shared link that still works after a rename is MKT-19400, opening an item from a shared link is MKT-7100, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-38400 A listing a reader opens from a printed square code

- **Parent / sub-features:** child of MKT-7100, children MKT-38400.1 (the code), MKT-38400.2 (the reader), MKT-38400.3 (limits)
- **What it does:** Opens the listing page when a reader scans a publisher's printed code, and never installs anything from the scan alone.
- **Rules and edge cases:**
  - 1. A reader who scans a printed code opens the listing page, on the rule in MKT-7100.
  - 2. The app never installs anything from the scan alone, on the rule in MKT-38404.
  - 3. A reader who arrives sees the publisher's name first, on the rule in MKT-38400.
  - 4. The app never adds the scan to the publisher's sales, on the rule in MKT-38400.
  - 5. A reader who has the app open sees the page inside it, on the rule in MKT-38402.
  - 6. The app never needs the reader to sign in to look, on the rule in MKT-38404.
  - 7. A reader who goes back lands where they started, on the rule in MKT-38401.
- **Data:** the code's own link.
- **API and events:** none.
- **UI:** the listing page; states: opened by scan.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-7100.
- **Acceptance:**
  - [ ] Page opens.
  - [ ] Nothing installs.
  - [ ] Publisher first.
  - [ ] Not a sale.
  - [ ] Back works.
- **Test plan:** unit (scan path), manual script (open a listing from a printed code).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing opened from a printed code.
- **Arabic and RTL:** Direction independent.

### MKT-38401 A code printed for a listing that was renamed

- **Parent / sub-features:** child of MKT-38400, children MKT-38401.1 (the rename), MKT-38401.2 (the reader), MKT-38401.3 (limits)
- **What it does:** Keeps an old printed code working after a rename, and never sends the reader to a different listing.
- **Rules and edge cases:**
  - 1. A printed code keeps working after the listing is renamed, on the rule in MKT-19400.
  - 2. The app never sends the reader to a different listing, on the rule in MKT-38404.
  - 3. A reader who scans an old code sees the current name, on the rule in MKT-38401.
  - 4. The app never shows the old name as a heading, on the rule in MKT-38401.
  - 5. A publisher who renames sees that printed codes still work, on the rule in MKT-38402.
  - 6. The app never needs the code reprinted, on the rule in MKT-38404.
  - 7. A reader who scans after a retire sees a notice, on the rule in MKT-38400.
- **Data:** the listing's own identity.
- **API and events:** none.
- **UI:** the listing page; states: opened by an old code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38400.
- **Acceptance:**
  - [ ] Still works.
  - [ ] Same listing.
  - [ ] Current name.
  - [ ] No reprint.
  - [ ] Retire notice.
- **Test plan:** unit (rename path), manual script (rename a listing and scan an old code).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an old printed code after a rename.
- **Arabic and RTL:** Direction independent.

### MKT-38402 A code scanned in poor light

- **Parent / sub-features:** child of MKT-38400, children MKT-38402.1 (the scan), MKT-38402.2 (the reader), MKT-38402.3 (limits)
- **What it does:** Tells the reader when a code could not be read, and never opens a page from a half-read link.
- **Rules and edge cases:**
  - 1. A reader whose scan fails is told the code was not read, on the rule in MKT-7100.
  - 2. The app never opens a page from a half-read link, on the rule in MKT-38404.
  - 3. A reader who tries again can switch on the torch, on the rule in MKT-38402.
  - 4. The app never guesses the missing part of a link, on the rule in MKT-38402.
  - 5. A reader who gives up can type the listing name, on the rule in MKT-38403.
  - 6. The app never stores the failed scan, on the rule in MKT-38404.
  - 7. A reader who succeeds sees the page at once, on the rule in MKT-38401.
- **Data:** the scan's own result.
- **API and events:** none.
- **UI:** the scan screen; states: not read.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38400.
- **Acceptance:**
  - [ ] Failure told.
  - [ ] No half link.
  - [ ] Torch offered.
  - [ ] No guessing.
  - [ ] Typing works.
- **Test plan:** unit (failed scan path), manual script (scan a smudged code).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a failed scan.
- **Arabic and RTL:** Direction independent.

### MKT-38403 A code that points outside the marketplace

- **Parent / sub-features:** child of MKT-38400, children MKT-38403.1 (the link), MKT-38403.2 (the reader), MKT-38403.3 (limits)
- **What it does:** Refuses to open a link that is not a listing, and never follows a scanned address off the marketplace.
- **Rules and edge cases:**
  - 1. A scanned address that is not a listing is refused, on the rule in MKT-7100.
  - 2. The app never follows a scanned address off the marketplace, on the rule in MKT-38404.
  - 3. A reader who scans one sees that it is not a listing, on the rule in MKT-38403.
  - 4. The app never shows the address as a button, on the rule in MKT-38403.
  - 5. A reader can copy the address as plain text, on the rule in MKT-38402.
  - 6. The app never opens it in the background, on the rule in MKT-38404.
  - 7. A reader who scans a listing code next opens it as usual, on the rule in MKT-38400.
- **Data:** the scan's own address.
- **API and events:** none.
- **UI:** the scan screen; states: refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38400.
- **Acceptance:**
  - [ ] Refused.
  - [ ] Not followed.
  - [ ] Reason shown.
  - [ ] No button.
  - [ ] Copy works.
- **Test plan:** unit (refusal path), manual script (scan a code for another site).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a scanned address outside the marketplace.
- **Arabic and RTL:** The address stays left to right.

### MKT-38404 Limits of a printed code

- **Parent / sub-features:** child of MKT-38400, children MKT-38404.1 (the limits), MKT-38404.2 (the publisher), MKT-38404.3 (checks)
- **What it does:** Holds the limits for printed codes, and never lets one case widen what a scan can do.
- **Rules and edge cases:**
  - 1. A printed code follows the limits here, on the rule in MKT-7100.
  - 2. The app never lets a scan do more than open a page, on the rule in MKT-38404.
  - 3. A publisher who reads the limits finds them in plain words, on the rule in MKT-38404.
  - 4. The app never changes a limit for one publisher, on the rule in MKT-38400.
  - 5. A publisher who hits a limit sees which one, on the rule in MKT-38401.
  - 6. The app never counts a limit hit as a fault, on the rule in MKT-38403.
  - 7. A publisher who reports a limit finds it logged, on the rule in MKT-38402.
- **Data:** the code's own limits.
- **API and events:** none.
- **UI:** the publisher's listing page; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38400.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Only opens a page.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (ask a code to install on scan).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers printed code limits.
- **Arabic and RTL:** Direction independent.
