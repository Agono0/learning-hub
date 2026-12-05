# 07.177 Design marketplace: an installed item on a device signed out

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Removing an installed design is MKT-11100 and an item on a wider screen is MKT-12400. Installs are read through `packages/core/src/plugin.ts`.

### MKT-17700 An installed item on a device signed out

- **Parent / sub-features:** child of MKT-11100, children MKT-17700.1 (the device), MKT-17700.2 (the item), MKT-17700.3 (limits)
- **What it does:** Keeps a signed out device from running an item it can no longer check against the reader's account.
- **Rules and edge cases:**
  - 1. A device signed out of a reader's account keeps the items it installed and the app never removes them on its own.
  - 2. The app never starts an item's own update while the device is signed out.
  - 3. The app keeps each item's own settings on the device.
  - 4. The app never shows a line about being signed out on the item's own page.
  - 5. The app never asks the reader to sign in to keep an item working.
  - 6. The app keeps a paid item running on the device until the reader signs out of the app itself.
  - 7. A reader who signs in again finds the same items with their settings, on the rule in MKT-14400.
- **Data:** the device's own install list.
- **API and events:** none.
- **UI:** the installed list; states: signed in, signed out.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-11100, MKT-14400.
- **Acceptance:**
  - [ ] Items kept.
  - [ ] No update started.
  - [ ] Settings kept.
  - [ ] No sign in asked.
  - [ ] Same items after signing in.
- **Test plan:** unit (install read while signed out), manual script (sign out of the account and open the installed list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds installs at commit 37105ab and no rule covers a device signed out of the account.
- **Arabic and RTL:** Direction independent.

### MKT-17701 A second reader on the same device

- **Parent / sub-features:** child of MKT-17700, children MKT-17701.1 (the second reader), MKT-17701.2 (the items), MKT-17701.3 (limits)
- **What it does:** Keeps one reader's items and settings apart from another's on one device.
- **Rules and edge cases:**
  - 1. A second reader on one device sees only their own installed items and the app never shows the first reader's list.
  - 2. The app keeps each reader's own settings for an item apart.
  - 3. The app never moves an item from one reader's list to another's.
  - 4. The app never shows the first reader's saved items to the second, on the rule in MKT-9500.
  - 5. The app never shows a line about another reader on the device.
  - 6. A reader who signs out leaves their own items for their own account.
  - 7. An item both readers installed shows each of them their own settings.
- **Data:** each reader's own install list.
- **API and events:** none.
- **UI:** the installed list; states: two readers.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17700, MKT-9500.
- **Acceptance:**
  - [ ] Only own items shown.
  - [ ] Settings apart.
  - [ ] No item moved.
  - [ ] Saved items apart.
  - [ ] Signing out keeps own items.
- **Test plan:** unit (install list per account), manual script (sign in as two readers on one device).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two readers on one device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17702 An item that needs the reader's account to run

- **Parent / sub-features:** child of MKT-17700, children MKT-17702.1 (the need), MKT-17702.2 (the item), MKT-17702.3 (limits)
- **What it does:** Keeps an item from failing silently when it cannot reach the reader's account.
- **Rules and edge cases:**
  - 1. An item that needs the reader's account shows one line saying so and the app never starts it half way.
  - 2. The app keeps the item's own settings on the device.
  - 3. The app never sends the reader's account details to the item's publisher.
  - 4. The app never asks the reader to sign in from inside the item.
  - 5. The app keeps the item's page readable with its licence line, on the rule in MKT-9100.
  - 6. The app never shows a line about a network.
  - 7. A reader who signs in sees the item work with its settings kept.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: runs, needs the account.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17700, MKT-9100.
- **Acceptance:**
  - [ ] One line about the account.
  - [ ] Not started half way.
  - [ ] Settings kept.
  - [ ] No details sent to a publisher.
  - [ ] Works after signing in.
- **Test plan:** unit (item needing the account), manual script (open such an item while signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an item that needs the reader's account at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-17703 An item removed on another device

- **Parent / sub-features:** child of MKT-17700, children MKT-17703.1 (the removal), MKT-17703.2 (this device), MKT-17703.3 (limits)
- **What it does:** Keeps a removal on one device from leaving an item on another without the reader knowing.
- **Rules and edge cases:**
  - 1. An item removed on one device leaves the reader's other devices on their next look and the app never keeps it there.
  - 2. The app keeps each item's own settings until the removal reaches the device.
  - 3. The app never removes an item the reader still uses on the device they are on.
  - 4. The app never shows a line about a removal from another device.
  - 5. The app keeps the reader's saved item saved, on the rule in MKT-9500.
  - 6. The app never asks the reader to confirm a removal made elsewhere.
  - 7. A device that is offline applies the removal when it comes back and the app never keeps the item running after that.
- **Data:** the reader's own install list.
- **API and events:** none.
- **UI:** the installed list; states: removed elsewhere.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17700, MKT-9500.
- **Acceptance:**
  - [ ] Removal reaches other devices.
  - [ ] Settings kept until then.
  - [ ] No line shown.
  - [ ] Saved item kept.
  - [ ] Offline device applies it later.
- **Test plan:** unit (install list sync), manual script (remove an item on a phone and open the desktop list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removal reaching a second device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17704 What a signed out device never does

- **Parent / sub-features:** child of MKT-17700, children MKT-17704.1 (no removal), MKT-17704.2 (no report), MKT-17704.3 (limits)
- **What it does:** Keeps a signed out device from deleting items, sharing its list or reporting the reader.
- **Rules and edge cases:**
  - 1. A signed out device never removes an item for being unable to check it.
  - 2. The app never sends the device's install list to a publisher.
  - 3. The app never reports which items a device runs.
  - 4. The app never shows the first reader's list to a second one, on the rule in MKT-17701.
  - 5. The app never starts an update on a signed out device, on the rule in MKT-17700.
  - 6. The app never asks for a password on the installed list.
  - 7. The help states in one sentence that installed items stay on a device until the reader removes them.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17700, MKT-17701.
- **Acceptance:**
  - [ ] No removal.
  - [ ] Nothing sent.
  - [ ] Nothing reported.
  - [ ] No password asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (sign out and read the help on the installed list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a signed out device may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
