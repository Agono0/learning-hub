# 07.268 Design marketplace: an item whose own publisher asks readers to try a new version

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An update available for an installed item is MKT-7400, a listing a publisher keeps as a draft is MKT-20900, and item files live in `packages/core/src/plugin.ts`.

### MKT-26800 An item whose own publisher asks readers to try a new version

- **Parent / sub-features:** child of MKT-7400, children MKT-26800.1 (the ask), MKT-26800.2 (the user), MKT-26800.3 (limits)
- **What it does:** Lets a publisher offer a new version to readers who choose to try it, and never moves anyone onto it without their word.
- **Rules and edge cases:**
  - 1. A trial version is offered beside the one a reader has, on the rule in MKT-7400.
  - 2. The app never installs a trial version without the reader choosing it, on the rule in MKT-26804.
  - 3. A reader who tries a version sees what changed before it installs, on the rule in MKT-26800.
  - 4. The app never counts a trial version as the item's own release, on the rule in MKT-26804.
  - 5. A reader who tries a version keeps their own settings for the item, on the rule in MKT-26800.
  - 6. The app never shows a trial version to a reader who turned the offers off, on the rule in MKT-26804.
  - 7. A publisher who ends the trial leaves every reader on a version that works, on the rule in MKT-26803.
- **Data:** the item's own versions and the reader's choice.
- **API and events:** none.
- **UI:** the item page; states: trial offered.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own versions.
- **Dependencies:** MKT-7400.
- **Acceptance:**
  - [ ] Trial offered, not pushed.
  - [ ] Changes shown first.
  - [ ] Settings kept.
  - [ ] Not counted as a release.
  - [ ] Offers off respected.
- **Test plan:** unit (trial path), manual script (offer a trial version and install it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own versions at commit 37105ab and no rule covers a version offered to readers to try.
- **Arabic and RTL:** Direction independent.

### MKT-26801 A reader who tries a version and goes back

- **Parent / sub-features:** child of MKT-26800, children MKT-26801.1 (the return), MKT-26801.2 (the user), MKT-26801.3 (limits)
- **What it does:** Puts a reader back on the version they had when they give up on a trial, and never leaves the pages they built in between broken.
- **Rules and edge cases:**
  - 1. A reader who goes back gets the version they had before the trial, on the rule in MKT-26800.
  - 2. The app never leaves a page built in the trial version unreadable after a return, on the rule in MKT-26804.
  - 3. A reader who goes back sees which pages used the trial version, on the rule in MKT-26801.
  - 4. The app never changes those pages without the reader's word, on the rule in MKT-26801.
  - 5. A reader who goes back keeps their own item settings, on the rule in MKT-26800.
  - 6. The app never counts a return as a removal of the item, on the rule in MKT-26804.
  - 7. A reader who tries again later starts from the version they returned to, on the rule in MKT-26801.
- **Data:** the item's own version and the reader's pages.
- **API and events:** none.
- **UI:** the item page; states: returned from a trial.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own versions.
- **Dependencies:** MKT-26800.
- **Acceptance:**
  - [ ] Old version back.
  - [ ] Pages listed.
  - [ ] Nothing changed alone.
  - [ ] Settings kept.
  - [ ] Not counted as removal.
- **Test plan:** unit (return path), manual script (try a version, build a page, then go back).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who tries a version and goes back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26802 A trial version that breaks a page

- **Parent / sub-features:** child of MKT-26800, children MKT-26802.1 (the break), MKT-26802.2 (the user), MKT-26802.3 (limits)
- **What it does:** Tells a reader which page a trial version broke and offers the way back, and never hides the break.
- **Rules and edge cases:**
  - 1. A page a trial version breaks is named plainly, on the rule in MKT-26801.
  - 2. The app never leaves a broken page looking fine, on the rule in MKT-26804.
  - 3. A reader who sees the break can go back to the old version in one step, on the rule in MKT-26801.
  - 4. The app never removes a broken page on its own, on the rule in MKT-26804.
  - 5. A reader who reports a broken trial version goes through the report path, on the rule in MKT-26802.
  - 6. The app never counts a break as the reader's own mistake, on the rule in MKT-26802.
  - 7. A publisher who fixes the trial version leaves the reader's own page as it was, on the rule in MKT-26800.
- **Data:** the item's own version and the reader's pages.
- **API and events:** none.
- **UI:** the page; states: broken by a trial version.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own versions.
- **Dependencies:** MKT-26800.
- **Acceptance:**
  - [ ] Broken page named.
  - [ ] Nothing hidden.
  - [ ] One step back.
  - [ ] Page not removed.
  - [ ] Page kept after a fix.
- **Test plan:** unit (break path), manual script (install a trial version that breaks a page and go back).
- **Sources:** our design.
- **Baseline:** no rule covers a trial version that breaks a page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26803 A publisher who ends the trial

- **Parent / sub-features:** child of MKT-26800, children MKT-26803.1 (the end), MKT-26803.2 (the user), MKT-26803.3 (limits)
- **What it does:** Moves readers off a trial version when the publisher ends it, and never leaves one on a version that will not be fixed.
- **Rules and edge cases:**
  - 1. Ending a trial moves its readers to the version the publisher keeps, on the rule in MKT-26800.
  - 2. The app never leaves a reader on an ended trial version, on the rule in MKT-26804.
  - 3. A reader moved off a trial sees that plainly and keeps their own settings, on the rule in MKT-26803.
  - 4. The app never changes the reader's own pages through the move, on the rule in MKT-26803.
  - 5. A reader whose trial version was their only copy sees the publisher's own kept version installed, on the rule in MKT-26800.
  - 6. The app never counts the move as a new install, on the rule in MKT-26804.
  - 7. A publisher who ends a trial with no kept version sees the item withdrawn, on the rule in MKT-20900.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the installed list; states: trial ended.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own versions.
- **Dependencies:** MKT-26800.
- **Acceptance:**
  - [ ] Readers moved.
  - [ ] Nothing left on a dead trial.
  - [ ] Settings kept.
  - [ ] Pages kept.
  - [ ] No new install counted.
- **Test plan:** unit (end path), manual script (end a trial and open the item as a reader who tried it).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who ends the trial at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26804 What a trial version never changes

- **Parent / sub-features:** child of MKT-26800, children MKT-26804.1 (the limits), MKT-26804.2 (the user), MKT-26804.3 (limits)
- **What it does:** Keeps a trial a version a reader chose, and never a change to the item's own release, the reader's licence, or another reader's install.
- **Rules and edge cases:**
  - 1. A trial version never changes the item's own release version, on the rule in MKT-26800.
  - 2. A trial version never changes the licence a reader accepted, on the rule in MKT-16200.
  - 3. A trial version never changes another reader's own installed version, on the rule in MKT-26804.
  - 4. A trial version never changes the item's own install count, on the rule in MKT-13200.
  - 5. A trial version never changes the item's own screenshots or description, on the rule in MKT-26804.
  - 6. A trial version never changes the reader's own pages beyond what the version does, on the rule in MKT-26802.
  - 7. A trial version never changes what a search finds for the item, on the rule in MKT-26804.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any trial.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own versions.
- **Dependencies:** MKT-26800.
- **Acceptance:**
  - [ ] Release kept.
  - [ ] Licence kept.
  - [ ] Others untouched.
  - [ ] Counts kept.
  - [ ] Listing kept.
- **Test plan:** unit (no stored change beyond the reader's own version), manual script (try a version and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a trial version never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
