# 07.340 Design marketplace: a listing a publisher retires

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, a paused listing is MKT-31300, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34000 A listing a publisher retires

- **Parent / sub-features:** child of MKT-26000, children MKT-34000.1 (the retirement), MKT-34000.2 (the publisher), MKT-34000.3 (limits)
- **What it does:** Lets a publisher take a listing off the marketplace for good after a notice period, and never takes it from a buyer who already has it.
- **Rules and edge cases:**
  - 1. A publisher retires a listing with a notice period they pick, on the rule in MKT-26000.
  - 2. The app never takes the listing from a buyer who already has it, on the rule in MKT-34004.
  - 3. A publisher who retires sees the last day in plain words, on the rule in MKT-34000.
  - 4. The app never changes the listing's own files for a retirement, on the rule in MKT-34000.
  - 5. A reader who opens the listing during notice sees the last day, on the rule in MKT-34002.
  - 6. The app never counts a retirement as a pause, on the rule in MKT-31300.
  - 7. A publisher who retires sees buyers keep their own copies after the last day, on the rule in MKT-34001.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: notice set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Notice set.
  - [ ] Copies kept.
  - [ ] Last day shown.
  - [ ] Files kept.
  - [ ] Readers told.
- **Test plan:** unit (retire path), manual script (retire a listing and open it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers retiring a listing.
- **Arabic and RTL:** The date reads in the reader's own direction.

### MKT-34001 A buyer who asks for help after the last day

- **Parent / sub-features:** child of MKT-34000, children MKT-34001.1 (the help), MKT-34001.2 (the buyer), MKT-34001.3 (limits)
- **What it does:** Keeps the publisher's own support period running after a listing retires, and never ends help early because the listing is gone.
- **Rules and edge cases:**
  - 1. A buyer asks for help after the last day, on the rule in MKT-28500.
  - 2. The app never ends the support period early for a retirement, on the rule in MKT-34004.
  - 3. A buyer who asks sees one plain line about the support period, on the rule in MKT-34001.
  - 4. The app never changes the listing's own support period for a retirement, on the rule in MKT-34001.
  - 5. A publisher who looks sees the asks that came after, on the rule in MKT-34000.
  - 6. The app never counts an ask after the last day as a new sale, on the rule in MKT-34004.
  - 7. A buyer who asks on the last day sees the same help as any other day, on the rule in MKT-34001.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the listing; states: retired, help asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34000.
- **Acceptance:**
  - [ ] Help still works.
  - [ ] Period kept.
  - [ ] Line shown.
  - [ ] Publisher sees asks.
  - [ ] Last day same as any.
- **Test plan:** unit (after last day path), manual script (ask for help after the last day).
- **Sources:** our design.
- **Baseline:** no rule covers help after a listing retires at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-34002 A reader who searches for a retired listing

- **Parent / sub-features:** child of MKT-34000, children MKT-34002.1 (the search), MKT-34002.2 (the reader), MKT-34002.3 (limits)
- **What it does:** Keeps a retired listing out of a reader's search after the last day, and never hides the item from a buyer who already has it.
- **Rules and edge cases:**
  - 1. A retired listing leaves a reader's search after the last day, on the rule in MKT-28900.
  - 2. The app never hides the item from a buyer who already has it, on the rule in MKT-34004.
  - 3. A reader who searches during notice sees the listing with its last day, on the rule in MKT-34002.
  - 4. The app never changes what a search finds for another listing, on the rule in MKT-34002.
  - 5. A buyer who opens their own library sees the item after the last day, on the rule in MKT-34000.
  - 6. The app never counts a retired listing as a new item, on the rule in MKT-34004.
  - 7. A reader who follows a saved search sees the listing drop out, on the rule in MKT-34002.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the search; states: retired out of results.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34000.
- **Acceptance:**
  - [ ] Out of search after.
  - [ ] Library kept.
  - [ ] Last day during notice.
  - [ ] Other results kept.
  - [ ] Saved search updated.
- **Test plan:** unit (search path), manual script (search for a retired listing after the last day).
- **Sources:** our design.
- **Baseline:** no rule covers searching for a retired listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-34003 A publisher who retires a listing by mistake

- **Parent / sub-features:** child of MKT-34000, children MKT-34003.1 (the mistake), MKT-34003.2 (the publisher), MKT-34003.3 (limits)
- **What it does:** Lets a publisher bring a listing back during the notice period, and never brings it back after the last day without a new listing.
- **Rules and edge cases:**
  - 1. A publisher brings a listing back during notice, on the rule in MKT-26000.
  - 2. The app never brings a listing back after the last day, on the rule in MKT-34004.
  - 3. A publisher who brings it back sees one plain line that it stands as before, on the rule in MKT-34003.
  - 4. The app never changes a buyer's own copy for a return, on the rule in MKT-34003.
  - 5. A reader who looks sees the listing back with no last day, on the rule in MKT-34002.
  - 6. The app never counts a return as a new listing, on the rule in MKT-34004.
  - 7. A publisher who retires again after a return sees a fresh notice period, on the rule in MKT-34003.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: returned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34000.
- **Acceptance:**
  - [ ] Return during notice.
  - [ ] Nothing after last day.
  - [ ] Line shown.
  - [ ] Copies kept.
  - [ ] Fresh notice next time.
- **Test plan:** unit (return path), manual script (retire and return a listing during notice).
- **Sources:** our design.
- **Baseline:** no rule covers bringing a retired listing back at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-34004 What a retirement never changes

- **Parent / sub-features:** child of MKT-34000, children MKT-34004.1 (the limits), MKT-34004.2 (the buyer), MKT-34004.3 (limits)
- **What it does:** Keeps a retirement a change to the listing's own state, and never a change to a price paid, a licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. A retirement never changes a price a buyer already paid, on the rule in MKT-25600.
  - 2. A retirement never changes the licence a buyer already has, on the rule in MKT-27800.
  - 3. A retirement never changes a buyer's own copy, on the rule in MKT-34004.
  - 4. A retirement never changes a buyer's own record of the purchase, on the rule in MKT-34004.
  - 5. A retirement never changes what the marketplace stores about a reader, on the rule in MKT-34004.
  - 6. A retirement never changes another publisher's own listing, on the rule in MKT-34004.
  - 7. A retirement never changes the review count a buyer sees on their own copy, on the rule in MKT-34004.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any retirement.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34000.
- **Acceptance:**
  - [ ] Paid price kept.
  - [ ] Licence kept.
  - [ ] Copies kept.
  - [ ] Purchase records kept.
  - [ ] Reviews kept.
- **Test plan:** unit (no stored change), manual script (retire a listing and compare a buyer's copy).
- **Sources:** our design.
- **Baseline:** no rule covers what a retirement never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
