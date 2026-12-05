# 07.276 Design marketplace: an item a reader sets up for a family member

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader gifts to another person is MKT-22800, an item installed on a second account is MKT-19600, and installs live in `packages/db/src/repos/canvas.ts`.

### MKT-27600 An item a reader sets up for a family member

- **Parent / sub-features:** child of MKT-22800, children MKT-27600.1 (the set up), MKT-27600.2 (the user), MKT-27600.3 (limits)
- **What it does:** Lets a reader install an item on a family member's own device and account, and never installs it into their own by mistake.
- **Rules and edge cases:**
  - 1. A set up installs into the family member's own account, on the rule in MKT-22800.
  - 2. The app never installs into the reader's own account through a set up, on the rule in MKT-27604.
  - 3. A reader who sets up an item sees whose account it goes into, on the rule in MKT-27600.
  - 4. The app never counts a set up as a gift unless the reader paid for it, on the rule in MKT-27604.
  - 5. A reader who sets up a paid item sees who pays before anything is installed, on the rule in MKT-27600.
  - 6. The app never keeps the family member's own account signed in on the reader's device, on the rule in MKT-19600.
  - 7. A reader whose set up fails sees what the family member's device needs, on the rule in MKT-27601.
- **Data:** the install and the account it goes into.
- **API and events:** none.
- **UI:** the item page; states: set up for someone else.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-22800.
- **Acceptance:**
  - [ ] Right account.
  - [ ] Nothing into the reader's own.
  - [ ] Account named first.
  - [ ] Who pays shown.
  - [ ] Nothing left signed in.
- **Test plan:** unit (set up path), manual script (set up an item on a family member's phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds installs per account at commit 37105ab and no rule covers setting one up for someone else.
- **Arabic and RTL:** Direction independent.

### MKT-27601 A set up the family member does not finish

- **Parent / sub-features:** child of MKT-27600, children MKT-27601.1 (the unfinished), MKT-27601.2 (the user), MKT-27601.3 (limits)
- **What it does:** Keeps a set up the family member never finished from charging anyone, and never leaves the reader's own account marked as owning the item.
- **Rules and edge cases:**
  - 1. A set up nobody finished charges nothing, on the rule in MKT-27600.
  - 2. The app never marks the reader's own account as owning the item, on the rule in MKT-27604.
  - 3. A reader who sees an unfinished set up sees what is left to do, on the rule in MKT-27601.
  - 4. The app never keeps an unfinished set up in the reader's own installed list, on the rule in MKT-27601.
  - 5. A reader who finishes it later sees the item installed for the family member, on the rule in MKT-27600.
  - 6. The app never counts an unfinished set up as a sale, on the rule in MKT-27601.
  - 7. A reader who cancels an unfinished set up leaves the family member's device untouched, on the rule in MKT-27604.
- **Data:** the install and the account it goes into.
- **API and events:** none.
- **UI:** the item page; states: unfinished set up.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-27600.
- **Acceptance:**
  - [ ] Nothing charged.
  - [ ] Reader's account clean.
  - [ ] Steps left shown.
  - [ ] Not in the reader's list.
  - [ ] Cancel leaves the device.
- **Test plan:** unit (unfinished path), manual script (start a set up and stop before the last step).
- **Sources:** our design.
- **Baseline:** no rule covers a set up the family member does not finish at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27602 A set up for a family member with no account

- **Parent / sub-features:** child of MKT-27600, children MKT-27602.1 (the absence), MKT-27602.2 (the user), MKT-27602.3 (limits)
- **What it does:** Tells a reader when the family member has no account to install into, and never creates one for them.
- **Rules and edge cases:**
  - 1. A family member with no account sees a plain line and what they need, on the rule in MKT-27600.
  - 2. The app never creates an account for the family member, on the rule in MKT-27604.
  - 3. A reader who sees the line can pass the item on as a gift instead, on the rule in MKT-22800.
  - 4. The app never installs an item on a device with no account, on the rule in MKT-27602.
  - 5. A family member who makes an account later sees the set up go through, on the rule in MKT-27600.
  - 6. The app never counts a set up without an account as a failed payment, on the rule in MKT-27602.
  - 7. A reader who passes the item on as a gift sees the same price they saw, on the rule in MKT-6000.
- **Data:** the install and the account it goes into.
- **API and events:** none.
- **UI:** the item page; states: no account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-27600.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] No account created.
  - [ ] Gift path offered.
  - [ ] Nothing installed without an account.
  - [ ] Same price.
- **Test plan:** unit (absence path), manual script (set up an item for a phone with no account).
- **Sources:** our design.
- **Baseline:** no rule covers a set up for a family member with no account at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27603 A family member who removes what was set up

- **Parent / sub-features:** child of MKT-27600, children MKT-27603.1 (the removal), MKT-27603.2 (the user), MKT-27603.3 (limits)
- **What it does:** Keeps a set up item out of the reader's own hands when the family member removes it, and never tells the reader it is theirs to reinstall.
- **Rules and edge cases:**
  - 1. A removed item leaves the family member's own account, on the rule in MKT-27600.
  - 2. The app never offers the reader a reinstall of something that was not theirs, on the rule in MKT-27604.
  - 3. A reader who set up the item sees it gone from their own list, on the rule in MKT-27603.
  - 4. The app never tells the reader the family member removed it, on the rule in MKT-27603.
  - 5. A reader who paid for the item sees their own receipt unchanged, on the rule in MKT-27600.
  - 6. The app never moves the item into the reader's own account after a removal, on the rule in MKT-27604.
  - 7. A reader who sets the item up again sees a fresh install for the family member, on the rule in MKT-27603.
- **Data:** the install and the account it went into.
- **API and events:** none.
- **UI:** the installed list; states: removed by the family member.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-27600.
- **Acceptance:**
  - [ ] Gone from their account.
  - [ ] No reinstall offered.
  - [ ] Gone from the reader's list.
  - [ ] Receipt kept.
  - [ ] Fresh set up works.
- **Test plan:** unit (removal path), manual script (remove a set up item on the family member's phone).
- **Sources:** our design.
- **Baseline:** no rule covers a family member who removes what was set up at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27604 What a set up never changes

- **Parent / sub-features:** child of MKT-27600, children MKT-27604.1 (the limits), MKT-27604.2 (the user), MKT-27604.3 (limits)
- **What it does:** Keeps a set up an install in someone else's account, and never a change to the reader's own library, the item, or the family member's own pages.
- **Rules and edge cases:**
  - 1. A set up never changes the reader's own installed list, on the rule in MKT-27600.
  - 2. A set up never changes the family member's own pages or their settings, on the rule in MKT-27604.
  - 3. A set up never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 4. A set up never changes the item's own install count beyond one install, on the rule in MKT-13200.
  - 5. A set up never changes the reader's own saved items, on the rule in MKT-27601.
  - 6. A set up never changes the family member's own licence, on the rule in MKT-16200.
  - 7. A set up never changes what a search finds for the item, on the rule in MKT-27604.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any set up.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for installs per account.
- **Dependencies:** MKT-27600.
- **Acceptance:**
  - [ ] Reader's list kept.
  - [ ] Their pages kept.
  - [ ] Files kept.
  - [ ] One install counted.
  - [ ] Licence kept.
- **Test plan:** unit (no stored change beyond the install), manual script (set up an item and read both accounts).
- **Sources:** our design.
- **Baseline:** no rule covers what a set up never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
