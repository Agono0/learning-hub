# 07.316 Design marketplace: a publisher who adds a video to a listing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose own preview the reader plays is MKT-28200, a publisher who answers with a video is MKT-27700, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31600 A publisher who adds a video to a listing

- **Parent / sub-features:** child of MKT-28200, children MKT-31600.1 (the video), MKT-31600.2 (the publisher), MKT-31600.3 (limits)
- **What it does:** Lets a publisher add one short video to a listing, and never plays it for a reader who has not asked.
- **Rules and edge cases:**
  - 1. A publisher adds one short video to a listing, on the rule in MKT-28200.
  - 2. The app never plays a video for a reader who has not asked, on the rule in MKT-31604.
  - 3. A publisher who adds a video sees how long it runs, on the rule in MKT-31600.
  - 4. The app never changes a video's own sound or length, on the rule in MKT-31600.
  - 5. A reader who taps it sees it play once and can stop it, on the rule in MKT-31602.
  - 6. The app never counts a video as a screenshot, on the rule in MKT-31604.
  - 7. A publisher who removes the video sees the listing as before, on the rule in MKT-31601.
- **Data:** the listing's own video.
- **API and events:** none.
- **UI:** the publisher's own page; states: video added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28200.
- **Acceptance:**
  - [ ] One video.
  - [ ] Nothing plays unasked.
  - [ ] Length shown.
  - [ ] Video unchanged.
  - [ ] Removal works.
- **Test plan:** unit (video path), manual script (add a video and open the listing as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a video on a listing.
- **Arabic and RTL:** The video's own words read in the publisher's direction.

### MKT-31601 A video too long for a listing

- **Parent / sub-features:** child of MKT-31600, children MKT-31601.1 (the length), MKT-31601.2 (the publisher), MKT-31601.3 (limits)
- **What it does:** Refuses a video over the listing's own limit in one line, and never cuts it to fit.
- **Rules and edge cases:**
  - 1. A video over the limit is refused in one plain line, on the rule in MKT-31600.
  - 2. The app never cuts a video down to fit, on the rule in MKT-31604.
  - 3. A publisher who sees the line sees the limit in plain words, on the rule in MKT-31601.
  - 4. The app never stores part of a refused video, on the rule in MKT-31601.
  - 5. A reader sees no video for one that was refused, on the rule in MKT-31600.
  - 6. The app never counts a refused video as a broken listing, on the rule in MKT-31604.
  - 7. A publisher who adds a shorter video sees it accepted, on the rule in MKT-31601.
- **Data:** the listing's own video.
- **API and events:** none.
- **UI:** the publisher's own page; states: video too long.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31600.
- **Acceptance:**
  - [ ] Refusal stated.
  - [ ] Limit named.
  - [ ] Nothing cut.
  - [ ] Nothing stored.
  - [ ] Shorter video accepted.
- **Test plan:** unit (length path), manual script (add a video over the limit).
- **Sources:** our design.
- **Baseline:** no rule covers a video too long for a listing at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-31602 A reader who plays a listing's video

- **Parent / sub-features:** child of MKT-31600, children MKT-31602.1 (the play), MKT-31602.2 (the publisher), MKT-31602.3 (limits)
- **What it does:** Plays a listing's own video with sound only when the reader allows it, and never plays sound into a quiet room.
- **Rules and edge cases:**
  - 1. A reader who taps a video sees it play without sound first, on the rule in MKT-31600.
  - 2. The app never plays sound into a reader's own room without their yes, on the rule in MKT-31604.
  - 3. A reader who turns the sound on hears the video's own sound, on the rule in MKT-31602.
  - 4. The app never changes a video's own sound for a reader, on the rule in MKT-31602.
  - 5. A publisher who sees a play sees no reader's own details, on the rule in MKT-31600.
  - 6. The app never counts a play as a sale, on the rule in MKT-31604.
  - 7. A reader who stops it sees the listing where it was, on the rule in MKT-31602.
- **Data:** the listing's own video.
- **API and events:** none.
- **UI:** the listing; states: playing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31600.
- **Acceptance:**
  - [ ] Silent first.
  - [ ] Sound on ask.
  - [ ] Sound unchanged.
  - [ ] No reader details.
  - [ ] Listing kept.
- **Test plan:** unit (play path), manual script (play a video and turn sound on).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who plays a listing's video at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-31603 A video that no longer loads

- **Parent / sub-features:** child of MKT-31600, children MKT-31603.1 (the failure), MKT-31603.2 (the publisher), MKT-31603.3 (limits)
- **What it does:** Says plainly when a listing's own video does not load, and never hides the rest of the listing.
- **Rules and edge cases:**
  - 1. A video that does not load says so in one plain line, on the rule in MKT-31600.
  - 2. The app never hides the rest of the listing for a failed video, on the rule in MKT-31604.
  - 3. A reader who sees the line can still read the screenshots and words, on the rule in MKT-31603.
  - 4. The app never swaps in another video, on the rule in MKT-31603.
  - 5. A publisher who sees the line can add the video again, on the rule in MKT-31600.
  - 6. The app never counts a failed video as a withdrawn listing, on the rule in MKT-31604.
  - 7. A reader who reloads after a fix sees the video, on the rule in MKT-31603.
- **Data:** the listing's own video.
- **API and events:** none.
- **UI:** the listing; states: video failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Listing readable.
  - [ ] Nothing swapped.
  - [ ] Publisher can add again.
  - [ ] Video after a fix.
- **Test plan:** unit (failure path), manual script (break the video's own address and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a video that no longer loads at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-31604 What a listing's video never changes

- **Parent / sub-features:** child of MKT-31600, children MKT-31604.1 (the limits), MKT-31604.2 (the publisher), MKT-31604.3 (limits)
- **What it does:** Keeps a video a way to show the item, and never a change to the item, its price or a reader's own record.
- **Rules and edge cases:**
  - 1. A video never changes an item's own price, on the rule in MKT-25600.
  - 2. A video never changes an item's own licence, on the rule in MKT-27800.
  - 3. A video never changes a reader's own purchase, on the rule in MKT-31604.
  - 4. A video never changes the listing's own screenshots or words, on the rule in MKT-31604.
  - 5. A video never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A video never changes another publisher's own listing, on the rule in MKT-31604.
  - 7. A video never changes what the marketplace stores about a reader, on the rule in MKT-31604.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any video.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31600.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Listing words kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (add and remove a video and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a listing's video never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
