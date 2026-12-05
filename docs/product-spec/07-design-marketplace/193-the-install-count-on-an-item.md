# 07.193 Design marketplace: the install count on an item

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing is held in `packages/core/src/plugin.ts` and an install is recorded by `apps/web/src/lib/plugins.ts`. What is stored about a publisher is MKT-4700.

### MKT-19300 The install count on an item

- **Parent / sub-features:** child of MKT-800, children MKT-19300.1 (the count), MKT-19300.2 (the reader), MKT-19300.3 (limits)
- **What it does:** Shows how many people have an item installed, as a plain number, and never turns it into a claim about the item's quality.
- **Rules and edge cases:**
  - 1. The count is the number of accounts with the item installed and the app never counts one account twice.
  - 2. The number is drawn in the reader's own digits and the app never writes it as a word.
  - 3. The app never rounds the number up and never writes a figure it does not have.
  - 4. The count sits with the item's facts and the app never puts it in the description or in the item's name.
  - 5. The app never calls a count popular, trusted or recommended.
  - 6. A count of one is shown as one and the app never hides a small number.
  - 7. The app never shows the count on a listing that has none, on the rule in MKT-19302.
- **Data:** the number of accounts with the item installed.
- **API and events:** none.
- **UI:** the item page; states: count shown, no count.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's facts; `apps/web/src/lib/plugins.ts` for the install record.
- **Dependencies:** MKT-800.
- **Acceptance:**
  - [ ] Accounts counted once.
  - [ ] Reader's digits.
  - [ ] Nothing rounded.
  - [ ] Not in the description.
  - [ ] No quality claim.
- **Test plan:** unit (count from install records), manual script (open an item page with a small count).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the listing's facts at commit 37105ab and carries no install count.
- **Arabic and RTL:** The number follows the reader's own digits inside the reader's direction.

### MKT-19301 A count that includes updates

- **Parent / sub-features:** child of MKT-19300, children MKT-19301.1 (the update), MKT-19301.2 (the reader), MKT-19301.3 (limits)
- **What it does:** Keeps an update from adding to an item's install count, and keeps a reinstall from adding twice.
- **Rules and edge cases:**
  - 1. An account that updates an item it already has adds nothing to the count.
  - 2. An account that takes the item out and installs it again counts once and the app never counts the same account twice.
  - 3. The count drops when an account takes the item out and the app never keeps the old number.
  - 4. An account deleted with items installed drops out of the counts, on the rule in MKT-6700.
  - 5. The app never shows a count that moves while the reader is looking at the page, and it never animates the number.
  - 6. A count that changes after the page was drawn shows the new number on the next load and the app never edits the number in place.
  - 7. The app never shows a reader their own install in the count as a separate mark.
- **Data:** the accounts with the item installed.
- **API and events:** none.
- **UI:** the item page; states: count before, count after.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install record; `packages/core/src/plugin.ts` for the listing's facts.
- **Dependencies:** MKT-19300.
- **Acceptance:**
  - [ ] Updates add nothing.
  - [ ] Reinstall counts once.
  - [ ] Removal drops it.
  - [ ] Deleted account drops out.
  - [ ] No animation.
- **Test plan:** unit (count after an update and a reinstall), manual script (update an installed item and reload its page).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` records installs at commit 37105ab and no rule covers a count that includes updates.
- **Arabic and RTL:** Direction independent.

### MKT-19302 A count shown for a listing with no installs

- **Parent / sub-features:** child of MKT-19300, children MKT-19302.1 (the zero), MKT-19302.2 (the publisher), MKT-19302.3 (limits)
- **What it does:** Draws a listing with no installs as it is, and never shows a zero as a mark against the item.
- **Rules and edge cases:**
  - 1. A listing with no installs shows no count and the app never draws a zero beside it.
  - 2. The app never says the item is new because it has no installs.
  - 3. The app never puts a listing with no installs below one with installs, on the rule in MKT-9400.
  - 4. The publisher sees the same absence on their own listing and the app never shows them a zero either.
  - 5. The app never fills the place of a count with another number, such as a version or a size.
  - 6. The app never tells a reader that no one has installed the item.
  - 7. A listing that gains its first install shows a count of one from then on, on the rule in MKT-19300.
- **Data:** the number of accounts with the item installed.
- **API and events:** none.
- **UI:** the item page; states: no count, count.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's facts.
- **Dependencies:** MKT-19300, MKT-9400.
- **Acceptance:**
  - [ ] No zero drawn.
  - [ ] No new claim.
  - [ ] Ranking unchanged.
  - [ ] Publisher sees the same.
  - [ ] First install shows one.
- **Test plan:** unit (listing with no installs), manual script (open a freshly published listing).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a listing with no installs at commit 37105ab; the listing's facts are in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19303 A count a publisher asks to hide

- **Parent / sub-features:** child of MKT-19300, children MKT-19303.1 (the hiding), MKT-19303.2 (the reader), MKT-19303.3 (limits)
- **What it does:** Keeps a publisher's request to hide a count from changing what a reader can learn about the item.
- **Rules and edge cases:**
  - 1. A publisher who hides the count hides it for every reader and the app never shows it to some readers and not others.
  - 2. The app keeps counting installs while the count is hidden, so it can be shown again with a true number.
  - 3. The app never shows a hidden count through another number, such as a list position, on the rule in MKT-9400.
  - 4. The app never tells a reader that the publisher hid the count.
  - 5. The app never offers a reader a way to see a hidden count.
  - 6. The publisher can show the count again in one step and the app shows the true number from then on.
  - 7. The app never hides a count on its own and never hides it for a listing it considers unpopular.
- **Data:** the count and whether the publisher hides it.
- **API and events:** none.
- **UI:** the item page and the publisher's own view; states: shown, hidden.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's facts.
- **Dependencies:** MKT-19300, MKT-9400.
- **Acceptance:**
  - [ ] Hidden for all.
  - [ ] Still counted.
  - [ ] Not leaked by ranking.
  - [ ] Nothing said.
  - [ ] Shown again works.
- **Test plan:** unit (hidden count), manual script (hide a count and read the listing as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a hidden install count at commit 37105ab; the listing's facts are in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19304 A count and the reader's own installs

- **Parent / sub-features:** child of MKT-19300, children MKT-19304.1 (the reader), MKT-19304.2 (the number), MKT-19304.3 (limits)
- **What it does:** Keeps a reader from reading the count as a statement about their own installs, and never shows them a personal figure beside it.
- **Rules and edge cases:**
  - 1. The count belongs to the item and the app never shows the reader how many items they have installed beside it.
  - 2. The app never compares the reader's own installs with the item's count.
  - 3. The app never tells a reader they are one of the count.
  - 4. The app never shows a count per region, on the rule in MKT-19200.
  - 5. A reader who has the item sees the same count as a reader who does not.
  - 6. The app never shows the count in the installed list.
  - 7. The app never keeps a reader's own figure from an earlier page and shows it with a new item's count.
- **Data:** none beyond the item's count.
- **API and events:** none.
- **UI:** the item page; states: reader has the item, reader does not.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's facts.
- **Dependencies:** MKT-19300, MKT-19200.
- **Acceptance:**
  - [ ] No personal figure.
  - [ ] No comparison.
  - [ ] Same count for both readers.
  - [ ] Not in the installed list.
  - [ ] No stale figure.
- **Test plan:** unit (count for an owner and a non owner), manual script (open an installed item's page and its installed list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers the count against a reader's own installs at commit 37105ab.
- **Arabic and RTL:** Direction independent.
