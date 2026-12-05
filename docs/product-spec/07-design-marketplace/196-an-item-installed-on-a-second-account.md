# 07.196 Design marketplace: an item installed on a second account

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An installed item is loaded by `packages/core/src/plugin-loader.ts`, the install call is `apps/web/src/lib/plugins.ts`, and what a publisher account holds is MKT-4700.

### MKT-19600 An item installed on a second account

- **Parent / sub-features:** child of MKT-6501, children MKT-19600.1 (the account), MKT-19600.2 (the item), MKT-19600.3 (limits)
- **What it does:** Keeps each account's installed items apart on one device, so an item installed by one account is not installed for another.
- **Rules and edge cases:**
  - 1. An item installed by one account does not appear in another account's installed list on the same device.
  - 2. The app never copies one account's items to another when a second account signs in.
  - 3. A reader who installs the same item on both accounts gets two install records and the app never merges them.
  - 4. Taking the item out on one account leaves it on the other and the app never takes it out twice.
  - 5. The app never shows one account's installed items while another account is signed in.
  - 6. A device with two accounts keeps each account's own settings for the item apart, on the rule in MKT-6600.
  - 7. The app never asks the reader which account to install for when only one is signed in.
- **Data:** each account's own install record.
- **API and events:** none.
- **UI:** the installed list; states: one account, two accounts.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the installed item; `apps/web/src/lib/plugins.ts` for the install call.
- **Dependencies:** MKT-6501.
- **Acceptance:**
  - [ ] Lists kept apart.
  - [ ] No copying.
  - [ ] Two records.
  - [ ] Removal on one only.
  - [ ] Nothing asked.
- **Test plan:** unit (install records per account), manual script (install an item, sign in as a second account, read its list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin-loader.ts` loads installed items at commit 37105ab and no rule covers two accounts on one device.
- **Arabic and RTL:** Direction independent.

### MKT-19601 An account that signs out with items installed

- **Parent / sub-features:** child of MKT-19600, children MKT-19601.1 (the sign out), MKT-19601.2 (the device), MKT-19601.3 (limits)
- **What it does:** Keeps an account's items installed on the device when it signs out, and keeps the next account from using them.
- **Rules and edge cases:**
  - 1. Items stay installed on the device after their account signs out and the app never removes them without the reader asking.
  - 2. The next account that signs in does not see those items and the app never shows them as installed for it.
  - 3. The app never keeps an item working for a device with no account signed in, and it never applies an item to a signed-out device.
  - 4. A reader who signs back in finds their items as they were, on the rule in MKT-19600.
  - 5. The app never asks the reader whether to keep the items at sign out.
  - 6. The app never tells the next account which items the earlier account had, on the rule in MKT-4700.
  - 7. A reader who signs out on a shared device keeps their own settings for the item until they sign in again.
- **Data:** each account's own install record on the device.
- **API and events:** none.
- **UI:** the sign out flow; states: signed in, signed out.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the installed item; `apps/web/src/lib/plugins.ts` for the install record.
- **Dependencies:** MKT-19600.
- **Acceptance:**
  - [ ] Items kept.
  - [ ] Hidden from the next account.
  - [ ] Nothing applied signed out.
  - [ ] Sign in restores.
  - [ ] Nothing disclosed.
- **Test plan:** unit (install record after a sign out), manual script (sign out and sign in as a second account).
- **Sources:** our design.
- **Baseline:** no rule covers a sign out with items installed at commit 37105ab; the loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19602 Two accounts on one device

- **Parent / sub-features:** child of MKT-19600, children MKT-19602.1 (the switch), MKT-19602.2 (the reader), MKT-19602.3 (limits)
- **What it does:** Switches between two signed-in accounts without mixing their installed items, their settings or their saved items.
- **Rules and edge cases:**
  - 1. Switching accounts changes the installed list at once and the app never shows the other account's items for a moment.
  - 2. Each account keeps its own saved items, on the rule in MKT-14400.
  - 3. The app never keeps one account's item settings for the other.
  - 4. A switch while an item's page is open shows the new account's own state for that item and the app never keeps the old state on screen.
  - 5. The app never asks the reader to confirm a switch that changes nothing on the device.
  - 6. The app never counts one account's installs against the other's limits, on the rule in MKT-4500.
  - 7. A device that holds two accounts keeps both signed in and the app never signs one out to make room.
- **Data:** each account's own records.
- **API and events:** none.
- **UI:** the account switch; states: first account, second account.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install records; `packages/core/src/plugin-loader.ts` for the loaded items.
- **Dependencies:** MKT-19600, MKT-14400.
- **Acceptance:**
  - [ ] List changes at once.
  - [ ] Saved items apart.
  - [ ] Settings apart.
  - [ ] Limits per account.
  - [ ] Both stay signed in.
- **Test plan:** unit (switch between accounts), manual script (switch accounts with an item page open).
- **Sources:** our design.
- **Baseline:** no rule covers switching accounts at commit 37105ab; the install records are in `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19603 The count of accounts an item is on

- **Parent / sub-features:** child of MKT-19600, children MKT-19603.1 (the count), MKT-19603.2 (the publisher), MKT-19603.3 (limits)
- **What it does:** Counts each account once in an item's install count, even when two accounts sit on one device.
- **Rules and edge cases:**
  - 1. Two accounts with the item on one device count twice and the app never counts the device once.
  - 2. The app never counts one account twice because it installed the item on two devices, on the rule in MKT-19301.
  - 3. An account that signs out keeps its place in the count until it takes the item out, on the rule in MKT-19601.
  - 4. The app never tells a publisher which devices an account used.
  - 5. The app never tells a publisher how many accounts share a device.
  - 6. A count that drops when an account is deleted follows the rule in MKT-6700.
  - 7. The app never shows the count to a reader per account, on the rule in MKT-19304.
- **Data:** the accounts with the item installed.
- **API and events:** none.
- **UI:** the publisher's own view; states: one account, two.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install records; `packages/core/src/plugin.ts` for the listing's facts.
- **Dependencies:** MKT-19600, MKT-19300.
- **Acceptance:**
  - [ ] Two accounts count twice.
  - [ ] One account counts once.
  - [ ] Sign out keeps the count.
  - [ ] No device detail.
  - [ ] Deleted account drops out.
- **Test plan:** unit (count from accounts), manual script (install on two accounts and read the count).
- **Sources:** our design.
- **Baseline:** no rule covers a count across two accounts at commit 37105ab; installs are recorded in `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** The number follows the reader's own digits.

### MKT-19604 A reader who installs an item they already have on another account

- **Parent / sub-features:** child of MKT-19600, children MKT-19604.1 (the reader), MKT-19604.2 (the item), MKT-19604.3 (limits)
- **What it does:** Lets a reader install an item they already have on another account, and keeps the two installs from sharing anything.
- **Rules and edge cases:**
  - 1. A reader who installs an item their other account already has gets a second install and the app never says they already have it.
  - 2. The app never reads the other account's settings for the item and never applies them to the new install.
  - 3. A paid item bought on one account is not available on the other and the app never carries the purchase across, on the rule in MKT-16200.
  - 4. The app never tells the reader their other account holds the item.
  - 5. Taking the item out on the new account leaves the other account's install as it was.
  - 6. The app never asks the reader to pick which account should keep the item.
  - 7. A reader who installs the same free item on both accounts sees the same item and the app never shows two versions.
- **Data:** each account's own install record.
- **API and events:** none.
- **UI:** the item page; states: installed here, installed elsewhere.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install call; `packages/core/src/plugin-loader.ts` for the loaded item.
- **Dependencies:** MKT-19600, MKT-16200.
- **Acceptance:**
  - [ ] Second install made.
  - [ ] Settings apart.
  - [ ] Purchase not carried.
  - [ ] Nothing disclosed.
  - [ ] Same item on both.
- **Test plan:** unit (second install), manual script (install an item on two accounts and open it on each).
- **Sources:** our design.
- **Baseline:** no rule covers installing an item a second account has at commit 37105ab.
- **Arabic and RTL:** Direction independent.
