# 07.282 Design marketplace: a listing whose own preview the reader plays before buying

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose preview the reader cannot load is MKT-25300, a listing's own screenshots are MKT-26400, and item records live in `packages/db/src/repos/canvas.ts`.

### MKT-28200 A listing whose own preview the reader plays before buying

- **Parent / sub-features:** child of MKT-25300, children MKT-28200.1 (the preview), MKT-28200.2 (the reader), MKT-28200.3 (limits)
- **What it does:** Lets a reader play a short preview of the item's own sound or motion before buying, and never gives away the item's own files.
- **Rules and edge cases:**
  - 1. A preview plays a short stretch the publisher marked, on the rule in MKT-25300.
  - 2. The app never lets a reader download the item's own files through a preview, on the rule in MKT-28204.
  - 3. A reader who plays the preview hears the same file the item ships, on the rule in MKT-28200.
  - 4. The app never counts a preview play as an install, on the rule in MKT-28204.
  - 5. A reader who plays it twice sees the same stretch, on the rule in MKT-28200.
  - 6. The app never plays a preview for a reader who has the sound off, on the rule in MKT-28202.
  - 7. A reader who buys the item sees the full item, not the preview, on the rule in MKT-28200.
- **Data:** the listing's own preview and the item's own files.
- **API and events:** none.
- **UI:** the item page; states: preview playing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own preview.
- **Dependencies:** MKT-25300.
- **Acceptance:**
  - [ ] Short stretch plays.
  - [ ] No files downloadable.
  - [ ] Same file as the item.
  - [ ] Not counted as an install.
  - [ ] Full item after buying.
- **Test plan:** unit (preview path), manual script (play a preview and try to save it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own preview at commit 37105ab and no rule covers playing it before buying.
- **Arabic and RTL:** The preview's own controls read in the reader's own direction.

### MKT-28201 A preview the publisher did not mark

- **Parent / sub-features:** child of MKT-28200, children MKT-28201.1 (no preview), MKT-28201.2 (the reader), MKT-28201.3 (limits)
- **What it does:** Says a listing has no preview, and never plays the item's own first seconds as a stand in.
- **Rules and edge cases:**
  - 1. A listing without a preview says so in one plain line, on the rule in MKT-28200.
  - 2. The app never plays the item's own first seconds as a preview, on the rule in MKT-28204.
  - 3. A reader who sees the line can read the listing's own screenshots, on the rule in MKT-26400.
  - 4. The app never makes up a preview from the item's own files, on the rule in MKT-28201.
  - 5. A reader who buys without a preview gets the item as described, on the rule in MKT-28200.
  - 6. The app never counts the missing preview against the item's own listing, on the rule in MKT-28204.
  - 7. A publisher who adds a preview later sees it on the listing at once, on the rule in MKT-28201.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the item page; states: no preview.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own preview.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing played in its place.
  - [ ] Screenshots offered.
  - [ ] No preview made up.
  - [ ] Added preview appears.
- **Test plan:** unit (no preview path), manual script (open a listing with no preview).
- **Sources:** our design.
- **Baseline:** no rule covers a preview the publisher did not mark at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-28202 A preview the reader plays with the sound off

- **Parent / sub-features:** child of MKT-28200, children MKT-28202.1 (the silent play), MKT-28202.2 (the reader), MKT-28202.3 (limits)
- **What it does:** Tells a reader their phone is set to silent when they play a sound preview, and never plays it silently as if it worked.
- **Rules and edge cases:**
  - 1. A sound preview played with the phone silent says so in one line, on the rule in MKT-28200.
  - 2. The app never plays a sound preview silently and calls it played, on the rule in MKT-28204.
  - 3. A reader who sees the line can turn the sound on and play again, on the rule in MKT-28202.
  - 4. The app never raises the phone's own volume for a preview, on the rule in MKT-28202.
  - 5. A reader who plays a motion preview with the sound off sees it play, on the rule in MKT-28200.
  - 6. The app never counts a silent play as a preview heard, on the rule in MKT-28204.
  - 7. A reader whose phone is on silent sees the line only once per visit, on the rule in MKT-28202.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the item page; states: phone silent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own preview.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] Silent play named.
  - [ ] Nothing called heard.
  - [ ] Sound on offered.
  - [ ] Volume untouched.
  - [ ] Line once per visit.
- **Test plan:** unit (silent path), manual script (play a preview with the phone on silent).
- **Sources:** our design.
- **Baseline:** no rule covers a preview the reader plays with the sound off at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-28203 A preview that is longer than the publisher meant

- **Parent / sub-features:** child of MKT-28200, children MKT-28203.1 (the long preview), MKT-28203.2 (the reader), MKT-28203.3 (limits)
- **What it does:** Stops a preview at the stretch the publisher marked, and never plays the rest of the item through a listing.
- **Rules and edge cases:**
  - 1. A preview stops where the publisher marked the end, on the rule in MKT-28200.
  - 2. The app never plays past the marked end of a preview, on the rule in MKT-28204.
  - 3. A reader who reaches the end sees how much of the item the preview holds, on the rule in MKT-28203.
  - 4. The app never loops a preview without the reader asking, on the rule in MKT-28203.
  - 5. A publisher who shortens a preview sees the shorter one at once, on the rule in MKT-28200.
  - 6. The app never counts a stopped preview as a broken one, on the rule in MKT-28204.
  - 7. A reader who buys the item hears the stretch the preview held as part of it, on the rule in MKT-28200.
- **Data:** the listing's own preview and the item's own files.
- **API and events:** none.
- **UI:** the item page; states: preview ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own preview.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] Stops at the mark.
  - [ ] Nothing past the end.
  - [ ] Share shown.
  - [ ] No loop.
  - [ ] Shorter preview appears.
- **Test plan:** unit (end path), manual script (play a preview to its end).
- **Sources:** our design.
- **Baseline:** no rule covers a preview that runs past what the publisher meant at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28204 What a preview never gives away

- **Parent / sub-features:** child of MKT-28200, children MKT-28204.1 (the limits), MKT-28204.2 (the reader), MKT-28204.3 (limits)
- **What it does:** Keeps a preview a taste of the item, and never a copy of it or a way round its licence.
- **Rules and edge cases:**
  - 1. A preview never gives a reader the item's own file, on the rule in MKT-16200.
  - 2. A preview never gives a reader the item's own settings or source, on the rule in `packages/core/src/plugin.ts`.
  - 3. A preview never plays longer than the publisher marked, on the rule in MKT-28203.
  - 4. A preview never counts as an install or a licence, on the rule in MKT-28204.
  - 5. A preview never changes the item's own install count, on the rule in MKT-13200.
  - 6. A preview never changes the reader's own saved items, on the rule in MKT-28204.
  - 7. A preview never changes what a search finds for the item, on the rule in MKT-28204.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any preview.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own preview.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] No file given.
  - [ ] No source given.
  - [ ] Marked length only.
  - [ ] Not an install.
  - [ ] Counts kept.
- **Test plan:** unit (no stored change), manual script (play a preview and check the reader's own records).
- **Sources:** our design.
- **Baseline:** no rule covers what a preview never gives away at commit 37105ab.
- **Arabic and RTL:** Direction independent.
