# 07.259 Design marketplace: a marketplace item a reader moves to another device

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item installed twice on one device is MKT-17900, installing from a file is MKT-12200, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25900 A marketplace item a reader moves to another device

- **Parent / sub-features:** child of MKT-17900, children MKT-25900.1 (the move), MKT-25900.2 (the reader), MKT-25900.3 (limits)
- **What it does:** Lets a reader put an item they own on a second device, and never counts it as a second purchase.
- **Rules and edge cases:**
  - 1. A reader installs an item they own on a second device, on the rule in MKT-17900.
  - 2. The app never asks a reader to pay again for the same item, on the rule in MKT-25904.
  - 3. A reader who moves an item sees it on the new device at once, on the rule in MKT-5700.
  - 4. The app never changes the item's own count of installs through a move, on the rule in MKT-13200.
  - 5. A reader who moves an item keeps their own settings on the first device, on the rule in MKT-25900.
  - 6. The app never sends the reader's own settings to the second device, on the rule in MKT-25904.
  - 7. A reader who moves an item to a device with no room is told before the move, on the rule in MKT-25901.
- **Data:** the reader's own purchase and their devices.
- **API and events:** none.
- **UI:** the listing; states: moved.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-17900.
- **Acceptance:**
  - [ ] Installs on the second device.
  - [ ] No second payment.
  - [ ] Count unchanged.
  - [ ] First device kept.
  - [ ] Room checked first.
- **Test plan:** unit (move path), manual script (install an owned item on a second device).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a reader's own record at commit 37105ab and no rule covers a move to another device.
- **Arabic and RTL:** Direction independent.

### MKT-25901 A device with no room for the item

- **Parent / sub-features:** child of MKT-25900, children MKT-25901.1 (the room), MKT-25901.2 (the reader), MKT-25901.3 (limits)
- **What it does:** Tells a reader when a device has no room before an install, and never leaves them with a half installed item.
- **Rules and edge cases:**
  - 1. A device with no room refuses the install before it starts, on the rule in MKT-25900.
  - 2. The app never leaves a half installed item on a full device, on the rule in MKT-25904.
  - 3. A reader whose device is full sees how much room the item needs, on the rule in MKT-25901.
  - 4. The app never removes another item to make room, on the rule in MKT-17900.
  - 5. A reader who frees room installs the item the same way afterwards, on the rule in MKT-5700.
  - 6. The app never counts a refused install in the item's own count, on the rule in MKT-13200.
  - 7. A reader whose device is full keeps the item on their other device, on the rule in MKT-25900.
- **Data:** the reader's own purchase and devices.
- **API and events:** none.
- **UI:** the listing; states: no room.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25900.
- **Acceptance:**
  - [ ] Refused first.
  - [ ] Nothing half installed.
  - [ ] Room needed shown.
  - [ ] Nothing removed.
  - [ ] Count clean.
- **Test plan:** unit (full device), manual script (install on a device with no room).
- **Sources:** our design.
- **Baseline:** no rule covers a device with no room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25902 A device the reader signs out of

- **Parent / sub-features:** child of MKT-25900, children MKT-25902.1 (the sign out), MKT-25902.2 (the reader), MKT-25902.3 (limits)
- **What it does:** Takes the item off a device the reader signs out of, and never leaves it working for the next person.
- **Rules and edge cases:**
  - 1. Signing out of a device takes the item off it, on the rule in MKT-25900.
  - 2. The app never leaves an item working on a device after a sign out, on the rule in MKT-25904.
  - 3. A reader who signs out sees their own purchase still on their record, on the rule in MKT-9300.
  - 4. The app never counts a sign out as a refund, on the rule in MKT-9300.
  - 5. A reader who signs back in installs the item again without paying, on the rule in MKT-25900.
  - 6. The app never tells the publisher which device a reader signed out of, on the rule in MKT-2100.
  - 7. A reader who signs out of one device leaves their other device's own item working, on the rule in MKT-25902.
- **Data:** the reader's own purchase and devices.
- **API and events:** none.
- **UI:** the listing; states: signed out.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25900.
- **Acceptance:**
  - [ ] Item off the device.
  - [ ] Nothing left working.
  - [ ] Purchase kept.
  - [ ] Reinstall free.
  - [ ] Other device kept.
- **Test plan:** unit (sign out path), manual script (sign out of a device with an item).
- **Sources:** our design.
- **Baseline:** no rule covers a device the reader signs out of at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25903 An item that needs a download on the new device

- **Parent / sub-features:** child of MKT-25900, children MKT-25903.1 (the download), MKT-25903.2 (the reader), MKT-25903.3 (limits)
- **What it does:** Shows a reader plainly that an item needs a download on a new device and never starts one they did not ask for.
- **Rules and edge cases:**
  - 1. An item that needs a download says so before it is put on a new device, on the rule in MKT-25900.
  - 2. The app never downloads an item on a device the reader did not ask for, on the rule in MKT-25904.
  - 3. A reader who asks for the download sees it start and finish, on the rule in MKT-5700.
  - 4. The app never counts a download as a new install, on the rule in MKT-13200.
  - 5. A reader on a device with no network sees the line and no download, on the rule in MKT-25903.
  - 6. The app never charges for a download of an item the reader owns, on the rule in MKT-9300.
  - 7. A reader who cancels a download finds the item not installed and their purchase kept, on the rule in MKT-25900.
- **Data:** the reader's own purchase and the item's own file.
- **API and events:** none.
- **UI:** the listing; states: needs a download.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-25900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing downloaded unasked.
  - [ ] Count clean.
  - [ ] Offline shows the line.
  - [ ] Cancel keeps the purchase.
- **Test plan:** unit (download path), manual script (move an item that needs a download).
- **Sources:** our design.
- **Baseline:** no rule covers an item that needs a download on a new device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25904 What a move never changes

- **Parent / sub-features:** child of MKT-25900, children MKT-25904.1 (the limits), MKT-25904.2 (the reader), MKT-25904.3 (limits)
- **What it does:** Keeps a move a copy of what a reader owns onto another device, and never a change to the purchase, the item, or another reader.
- **Rules and edge cases:**
  - 1. A move never changes what the reader paid, on the rule in MKT-9300.
  - 2. A move never changes the licence the reader accepted, on the rule in MKT-9100.
  - 3. A move never changes the item's own price or version, on the rule in MKT-11000.
  - 4. A move never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. A move never changes another reader's own devices, on the rule in MKT-25900.
  - 6. A move never changes the publisher's own record, on the rule in MKT-9000.
  - 7. A move never changes what a search finds, on the rule in MKT-19900.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any move.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-25900.
- **Acceptance:**
  - [ ] Payment kept.
  - [ ] Licence kept.
  - [ ] Item untouched.
  - [ ] Count unchanged.
  - [ ] Others unaffected.
- **Test plan:** unit (no stored change beyond the device), manual script (move an item and read the purchase).
- **Sources:** our design.
- **Baseline:** no rule covers what a move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
