# 07.253 Design marketplace: a listing whose own preview the reader cannot load

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a listing must show is MKT-2700, a preview image that moves is MKT-21300, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25300 A listing whose own preview the reader cannot load

- **Parent / sub-features:** child of MKT-2700, children MKT-25300.1 (the preview), MKT-25300.2 (the reader), MKT-25300.3 (limits)
- **What it does:** Shows a listing with a plain line where its preview did not load, and never leaves a reader with a blank space and no words.
- **Rules and edge cases:**
  - 1. A preview that did not load shows a plain line in its place, on the rule in MKT-2700.
  - 2. The app never leaves the listing blank where the preview should be, on the rule in MKT-25304.
  - 3. A reader who sees the line can still read the item's own name and price, on the rule in MKT-6000.
  - 4. The app never hides the item because its preview did not load, on the rule in MKT-19900.
  - 5. A reader who loads the page again and the preview works sees it, on the rule in MKT-25300.
  - 6. The app never counts a preview that did not load as a broken item, on the rule in MKT-24300.
  - 7. A listing with several screenshots shows the ones that loaded, on the rule in MKT-11800.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: preview missing.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-2700.
- **Acceptance:**
  - [ ] Line in place.
  - [ ] No blank space.
  - [ ] Name and price shown.
  - [ ] Item still found.
  - [ ] Others shown.
- **Test plan:** unit (missing preview), manual script (open a listing with its preview blocked).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own record at commit 37105ab and no rule covers a preview that did not load.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-25301 A preview that loads slowly

- **Parent / sub-features:** child of MKT-25300, children MKT-25301.1 (the wait), MKT-25301.2 (the reader), MKT-25301.3 (limits)
- **What it does:** Keeps a reader's own place while a preview loads and never jumps the listing around under their hand.
- **Rules and edge cases:**
  - 1. A listing whose own preview loads slowly keeps room for it, on the rule in MKT-25300.
  - 2. The app never moves the item's own name and price when the preview arrives, on the rule in MKT-25304.
  - 3. A reader who taps the install control while a preview loads finds it where they tapped, on the rule in MKT-5700.
  - 4. The app never starts the install for the reader from a tap that landed on the preview, on the rule in MKT-5700.
  - 5. A preview that never loads shows the line after a wait, on the rule in MKT-25300.
  - 6. The app never blocks the listing on a preview, on the rule in MKT-2700.
  - 7. A reader who reads the item's own words while the preview loads finds them where they were, on the rule in MKT-25301.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: preview loading.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25300.
- **Acceptance:**
  - [ ] Room kept.
  - [ ] Nothing jumps.
  - [ ] Install where tapped.
  - [ ] No false install.
  - [ ] Listing not blocked.
- **Test plan:** unit (loading layout), manual script (open a listing on a slow connection).
- **Sources:** our design.
- **Baseline:** no rule covers a preview that loads slowly at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25302 A preview a guest cannot load

- **Parent / sub-features:** child of MKT-25300, children MKT-25302.1 (the guest), MKT-25302.2 (the reader), MKT-25302.3 (limits)
- **What it does:** Shows a guest the same plain line and never a listing that looks empty.
- **Rules and edge cases:**
  - 1. A guest sees the same plain line as a signed in reader, on the rule in MKT-25300.
  - 2. The app never shows a guest an empty listing when only the preview failed, on the rule in MKT-25304.
  - 3. A guest who follows a shared link to the listing sees its own name and price, on the rule in MKT-2700.
  - 4. The app never asks a guest to sign in to see a preview that did not load.
  - 5. A guest who loads the page again and the preview works sees it, on the rule in MKT-25300.
  - 6. The app never tells a guest that the item has no preview at all, on the rule in MKT-25301.
  - 7. A listing whose own screenshots a publisher removed shows the line as a guest would, on the rule in MKT-8700.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: guest, preview missing.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25300.
- **Acceptance:**
  - [ ] Same line.
  - [ ] Not an empty listing.
  - [ ] Name and price shown.
  - [ ] No sign in asked.
  - [ ] Retry works.
- **Test plan:** unit (guest path), manual script (open a shared listing with its preview blocked).
- **Sources:** our design.
- **Baseline:** no rule covers a preview a guest cannot load at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25303 A preview the publisher replaced

- **Parent / sub-features:** child of MKT-25300, children MKT-25303.1 (the replace), MKT-25303.2 (the reader), MKT-25303.3 (limits)
- **What it does:** Shows the new preview to a reader who had the old one cached, and never keeps the old one on their screen.
- **Rules and edge cases:**
  - 1. A reader who had the old preview cached sees the new one after the publisher replaces it, on the rule in MKT-21300.
  - 2. The app never keeps an old preview on a reader's screen after a replace, on the rule in MKT-25304.
  - 3. A reader whose own copy of the page was open sees the new preview when they load it again, on the rule in MKT-25300.
  - 4. The app never counts a replaced preview as a new version of the item, on the rule in MKT-6400.
  - 5. A publisher who replaces a preview and removes the old one leaves no trace of it on the listing, on the rule in MKT-8700.
  - 6. The app never shows a preview that no longer matches the item without a line, on the rule in MKT-19000.
  - 7. A reader who shares the listing shares the current preview, on the rule in MKT-2700.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: preview replaced.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25300.
- **Acceptance:**
  - [ ] New preview shown.
  - [ ] Nothing stale.
  - [ ] Not a new version.
  - [ ] Old one gone.
  - [ ] Share has the new one.
- **Test plan:** unit (replace path), manual script (replace a preview and reload a listing).
- **Sources:** our design.
- **Baseline:** no rule covers a preview the publisher replaced at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25304 What a preview that did not load never changes

- **Parent / sub-features:** child of MKT-25300, children MKT-25304.1 (the limits), MKT-25304.2 (the reader), MKT-25304.3 (limits)
- **What it does:** Keeps a preview a picture on a listing, and never a change to the item, its own record, or whether a reader can install it.
- **Rules and edge cases:**
  - 1. A preview that did not load never changes the item's own price or version, on the rule in MKT-11000.
  - 2. A preview that did not load never changes the licence line, on the rule in MKT-9100.
  - 3. A preview that did not load never stops a reader installing, on the rule in MKT-5700.
  - 4. A preview that did not load never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. A preview that did not load never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 6. A preview that did not load never changes what a search finds, on the rule in MKT-19900.
  - 7. A preview that did not load never changes the publisher's own record, on the rule in MKT-9000.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any missing preview.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25300.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Licence untouched.
  - [ ] Install works.
  - [ ] Count unchanged.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (block previews and read a listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a preview that did not load never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
