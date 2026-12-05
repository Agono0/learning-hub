# 07.212 Design marketplace: a listing a publisher schedules to publish

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing the publisher keeps as a draft is MKT-20900, an item built for a later app version is MKT-11000, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-21200 A listing a publisher schedules to publish

- **Parent / sub-features:** child of MKT-20900, children MKT-21200.1 (the schedule), MKT-21200.2 (the publisher), MKT-21200.3 (limits)
- **What it does:** Lets a publisher set a time for a finished listing to go out, and never shows it before that time.
- **Rules and edge cases:**
  - 1. A scheduled listing stays a draft until its own time and the app never shows it to a reader before, on the rule in MKT-20900.
  - 2. The app never publishes a listing before its time because the publisher pressed publish.
  - 3. The schedule belongs to the publisher's own account and the app never shows it to a reader.
  - 4. The app never shows the scheduled time on the listing once it is out.
  - 5. A listing scheduled for a time that has passed publishes at the next check and the app never leaves it a draft.
  - 6. The app never counts a scheduled listing as published in the publisher's own count, on the rule in MKT-20903.
  - 7. The app never sends a reader a message when a listing goes out.
- **Data:** the listing's own publish time.
- **API and events:** none.
- **UI:** the publisher's own page; states: scheduled, published.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20900.
- **Acceptance:**
  - [ ] Hidden until its time.
  - [ ] Time not shown to readers.
  - [ ] Late time handled.
  - [ ] Not counted early.
  - [ ] Nothing sent.
- **Test plan:** unit (publish time respected), manual script (schedule a listing and open its link before the time).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's record at commit 37105ab and no rule covers a publish time.
- **Arabic and RTL:** The time follows the publisher's own direction.

### MKT-21201 A scheduled listing when the time comes

- **Parent / sub-features:** child of MKT-21200, children MKT-21201.1 (the moment), MKT-21201.2 (the reader), MKT-21201.3 (limits)
- **What it does:** Puts a scheduled listing in front of readers at its own time with everything it holds, and never publishes half of it.
- **Rules and edge cases:**
  - 1. A listing publishes with its own description, its own screenshots, and its own category at once, on the rule in MKT-18400.
  - 2. The app never publishes a listing with no category because its time came.
  - 3. The app never publishes a listing with no screenshots, on the rule in MKT-17800.
  - 4. The app never shows a reader a listing that is still being written.
  - 5. A listing whose own words the publisher changed a minute before its time publishes the changed words, on the rule in MKT-20702.
  - 6. The app never re-dates the listing to the day the publisher wrote it.
  - 7. The app never publishes two listings at once for one item, on the rule in MKT-19402.
- **Data:** the listing's own content and publish time.
- **API and events:** none.
- **UI:** the item page; states: published.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21200.
- **Acceptance:**
  - [ ] Whole listing at once.
  - [ ] Category present.
  - [ ] Screenshots present.
  - [ ] Last words used.
  - [ ] One listing.
- **Test plan:** unit (publish content), manual script (schedule a listing and open it at its time).
- **Sources:** our design.
- **Baseline:** no rule covers what a listing holds when its time comes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21202 A schedule the publisher changes

- **Parent / sub-features:** child of MKT-21200, children MKT-21202.1 (the change), MKT-21202.2 (the publisher), MKT-21202.3 (limits)
- **What it does:** Lets a publisher move or cancel a scheduled time, and never publishes a listing they meant to hold back.
- **Rules and edge cases:**
  - 1. A publisher can move the time and the app never publishes at the old one, on the rule in MKT-21200.
  - 2. A publisher can cancel the schedule and the listing returns to a draft, on the rule in MKT-20900.
  - 3. The app never asks the publisher to confirm a cancel.
  - 4. The app never tells a reader that a time moved or was cancelled.
  - 5. A listing the publisher publishes by hand after cancelling publishes once.
  - 6. The app never keeps two times for one listing.
  - 7. A change made a minute before the time takes effect and the app never publishes the old one.
- **Data:** the listing's own publish time.
- **API and events:** none.
- **UI:** the publisher's own page; states: moved, cancelled.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21200.
- **Acceptance:**
  - [ ] Time moves.
  - [ ] Cancel returns to draft.
  - [ ] One time.
  - [ ] Nothing told.
  - [ ] Published once.
- **Test plan:** unit (schedule changed), manual script (move a time to a minute later and watch it).
- **Sources:** our design.
- **Baseline:** no rule covers changing a publish time at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21203 A scheduled listing and a reader who has the link

- **Parent / sub-features:** child of MKT-21200, children MKT-21203.1 (the link), MKT-21203.2 (the reader), MKT-21203.3 (limits)
- **What it does:** Shows a reader nothing before a listing's time even with its link, and never shows the listing early.
- **Rules and edge cases:**
  - 1. A link to a scheduled listing shows one line that says the item is not available and the app never shows the listing, on the rule in MKT-20901.
  - 2. The app never shows the listing's own name on that line.
  - 3. The same link works once the listing is out.
  - 4. The app never counts the early attempt as a reading of the item.
  - 5. The app never shows the listing in a link's own preview before its time.
  - 6. The app never sends the reader to the publisher's page instead, on the rule in MKT-20502.
  - 7. The line follows the reader's own language.
- **Data:** the listing's own publish time.
- **API and events:** none.
- **UI:** the item page; states: not available, available.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21200.
- **Acceptance:**
  - [ ] Not available early.
  - [ ] No name shown.
  - [ ] Works after.
  - [ ] Nothing counted.
  - [ ] Nothing previewed.
- **Test plan:** unit (link before the time), manual script (open the link before and after the time).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a scheduled listing at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-21204 What a schedule never does

- **Parent / sub-features:** child of MKT-21200, children MKT-21204.1 (the limits), MKT-21204.2 (the publisher), MKT-21204.3 (limits)
- **What it does:** Keeps a schedule a time the publisher set, and never a change to the listing or to what readers see.
- **Rules and edge cases:**
  - 1. A schedule never changes the listing's own words, its screenshots, or its category, on the rule in MKT-21201.
  - 2. A schedule never changes the item's own version, on the rule in MKT-11000.
  - 3. A schedule never changes an item's own price, on the rule in MKT-6000.
  - 4. A schedule never appears on the listing once it is out, on the rule in MKT-21200.
  - 5. A schedule never reaches a reader who has not opened the listing.
  - 6. A schedule never survives the publisher's account closing as a pending change, on the rule in MKT-18901.
  - 7. A schedule never publishes a listing the publisher withdrew, on the rule in MKT-9900.
- **Data:** the listing's own publish time.
- **API and events:** none.
- **UI:** the publisher's own page; states: any schedule.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21200.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Version untouched.
  - [ ] Price untouched.
  - [ ] Not shown after.
  - [ ] Withdrawal respected.
- **Test plan:** unit (schedule has no other effect), manual script (schedule a listing, then withdraw the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a schedule never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
