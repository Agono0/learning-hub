# 07.232 Design marketplace: a trial the reader can pause

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A trial's own length is MKT-15300, a trial a reader already used is MKT-22501, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-23200 A trial the reader can pause

- **Parent / sub-features:** child of MKT-15300, children MKT-23200.1 (the pause), MKT-23200.2 (the reader), MKT-23200.3 (limits)
- **What it does:** Lets a reader stop a trial's own clock for a while, and never counts the paused days as trial days.
- **Rules and edge cases:**
  - 1. A paused trial keeps its own days left and the app never counts the pause as time used, on the rule in MKT-15300.
  - 2. The app never pauses a trial the publisher did not allow to be paused, on the rule in MKT-23204.
  - 3. A reader who pauses sees how many days are left, on the rule in MKT-22500.
  - 4. The app never keeps a trial paused past the item's own withdrawal, on the rule in MKT-9900.
  - 5. A trial paused on one device is paused for the reader everywhere, on the rule in MKT-11304.
  - 6. The app never charges the reader while a trial is paused, on the rule in MKT-20200.
  - 7. A paused trial the reader resumes starts again with the days it had, on the rule in MKT-23203.
- **Data:** the reader's own trial and its own pause.
- **API and events:** none.
- **UI:** the listing; states: paused, running.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial.
- **Dependencies:** MKT-15300.
- **Acceptance:**
  - [ ] Days kept.
  - [ ] Nothing counted.
  - [ ] Days left shown.
  - [ ] Paused everywhere.
  - [ ] Nothing charged.
- **Test plan:** unit (pause stored), manual script (pause a trial and read the listing the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's trial at commit 37105ab and no rule covers a pause.
- **Arabic and RTL:** Direction independent.

### MKT-23201 A paused trial and the item's own version

- **Parent / sub-features:** child of MKT-23200, children MKT-23201.1 (the version), MKT-23201.2 (the reader), MKT-23201.3 (limits)
- **What it does:** Keeps a paused trial paused when the item ships a new version, and never restarts it on the new one.
- **Rules and edge cases:**
  - 1. A new version during a pause leaves the trial paused, on the rule in MKT-11000.
  - 2. The app never restarts a paused trial on the new version, on the rule in MKT-23200.
  - 3. A reader who resumes after a version plays the version that is current, on the rule in MKT-23200.
  - 4. The app never counts the version change as a day of the trial.
  - 5. A publisher who removes the item ends a paused trial at the removal, on the rule in MKT-9900.
  - 6. The app never changes the trial's own days through a version, on the rule in MKT-22500.
  - 7. The app never tells the reader a version shipped while they were paused.
- **Data:** the reader's own trial and the item's own version.
- **API and events:** none.
- **UI:** the listing; states: version shipped while paused.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial.
- **Dependencies:** MKT-23200.
- **Acceptance:**
  - [ ] Still paused.
  - [ ] No restart.
  - [ ] Current version on resume.
  - [ ] Days unchanged.
  - [ ] Nothing told.
- **Test plan:** unit (pause across a version), manual script (ship a version during a paused trial).
- **Sources:** our design.
- **Baseline:** no rule covers a paused trial across a version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23202 A pause the reader forgets

- **Parent / sub-features:** child of MKT-23200, children MKT-23202.1 (the forgetting), MKT-23202.2 (the reader), MKT-23202.3 (limits)
- **What it does:** Keeps a forgotten pause from running forever without the reader knowing, and never resumes a trial for them.
- **Rules and edge cases:**
  - 1. A trial paused for a long time shows its own pause on the listing when the reader comes back, on the rule in MKT-23200.
  - 2. The app never resumes a paused trial on its own, on the rule in MKT-23200.
  - 3. The app never ends a paused trial for being paused too long, on the rule in MKT-23203.
  - 4. A reader who never comes back keeps the trial paused and the app never charges them.
  - 5. The app never sends a reader a message about a pause they set.
  - 6. A publisher who changes the trial's own days leaves a paused one as it was, on the rule in MKT-22500.
  - 7. The app never counts a forgotten pause in the reader's own record as use.
- **Data:** the reader's own trial.
- **API and events:** none.
- **UI:** the listing; states: long pause.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial.
- **Dependencies:** MKT-23200.
- **Acceptance:**
  - [ ] Pause shown.
  - [ ] Never resumed.
  - [ ] Never ended for time.
  - [ ] Nothing charged.
  - [ ] No message.
- **Test plan:** unit (long pause), manual script (pause a trial and return a month later).
- **Sources:** our design.
- **Baseline:** no rule covers a pause the reader forgets at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23203 A pause and the trial's own end

- **Parent / sub-features:** child of MKT-23200, children MKT-23203.1 (the end), MKT-23203.2 (the reader), MKT-23203.3 (limits)
- **What it does:** Keeps a trial's own end where it is when the reader pauses near it, and never extends the end to make up for the pause.
- **Rules and edge cases:**
  - 1. A trial paused with one day left has one day left when it resumes, on the rule in MKT-23200.
  - 2. The app never adds the paused days to the trial's own end, on the rule in MKT-15300.
  - 3. A reader who resumes on the trial's own last day keeps that day.
  - 4. The app never ends a trial during a pause, on the rule in MKT-23202.
  - 5. A trial whose end passes while paused ends when the reader resumes, on the rule in MKT-23200.
  - 6. The app never shows a reader a new end date after a pause.
  - 7. A reader who pauses after the trial ended cannot pause it, on the rule in MKT-22501.
- **Data:** the reader's own trial.
- **API and events:** none.
- **UI:** the listing; states: pause near the end.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial.
- **Dependencies:** MKT-23200.
- **Acceptance:**
  - [ ] Days kept.
  - [ ] End not extended.
  - [ ] Last day works.
  - [ ] No end during pause.
  - [ ] No new end date.
- **Test plan:** unit (days left across a pause), manual script (pause a trial with a day left).
- **Sources:** our design.
- **Baseline:** no rule covers a pause near the trial's end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23204 What a pause never changes

- **Parent / sub-features:** child of MKT-23200, children MKT-23204.1 (the limits), MKT-23204.2 (the reader), MKT-23204.3 (limits)
- **What it does:** Keeps a pause a stop in the reader's own trial, and never a change to the item, the publisher's own terms, or the price.
- **Rules and edge cases:**
  - 1. A pause never changes the item's own price, on the rule in MKT-6000.
  - 2. A pause never changes the licence line, on the rule in MKT-9100.
  - 3. A pause never changes the trial's own length on the listing for other readers, on the rule in MKT-22500.
  - 4. A pause never changes the item's own version, on the rule in MKT-11000.
  - 5. A pause never reaches another reader, on the rule in MKT-23200.
  - 6. A pause never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 7. A pause never changes what a search result shows, on the rule in MKT-19900.
- **Data:** the reader's own trial.
- **API and events:** none.
- **UI:** the listing; states: any pause.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's trial.
- **Dependencies:** MKT-23200.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Length untouched for others.
  - [ ] Nothing shared.
  - [ ] Search unchanged.
- **Test plan:** unit (pause has no other effect), manual script (pause a trial and read the listing as another reader).
- **Sources:** our design.
- **Baseline:** no rule covers what a pause never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
