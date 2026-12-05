# 07.81 Design marketplace: an item page for something already installed

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page. Everything below is our design unless a Sources line says otherwise. The installed list is MKT-5600 and install is MKT-5500s; this covers an item page a reader already owns.

### MKT-8100 What the page shows for an installed item

- **Parent / sub-features:** child of MKT-3500, children MKT-8100.1 (state), MKT-8100.2 (actions), MKT-8100.3 (limits)
- **What it does:** Tells a reader they already have the item, so they do not install it twice.
- **Rules and edge cases:**
  - 1. The page states that the item is installed, with the version installed and the version offered.
  - 2. The install action is replaced by open and remove, and there is no install action on the page.
  - 3. Where a newer version exists, the page offers update in place of install (MKT-7400).
  - 4. The page never asks a reader to buy an item they already own.
  - 5. A test asserts the installed state and both versions.
  - 6. A test asserts no install action.
  - 7. A test asserts no buy action for an owner.
- **Data:** install state, item version.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-3500.
- **Acceptance:**
  - [ ] Installed stated.
  - [ ] Both versions.
  - [ ] Open and remove.
  - [ ] No buy ask.
- **Test plan:** unit (state), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` installed state unstated.
- **Arabic and RTL:** Versions render left to right.

### MKT-8101 The page after a reader removes the item

- **Parent / sub-features:** child of MKT-8100, children MKT-8101.1 (state), MKT-8101.2 (settings), MKT-8101.3 (limits)
- **What it does:** Keeps the page honest after a removal, including for a paid item.
- **Rules and edge cases:**
  - 1. After a removal the page returns to its install state, with no mention of the removal.
  - 2. The item's settings are gone with it, and a new install starts at the defaults.
  - 3. A paid item shows as owned, and the page offers install without a second purchase.
  - 4. The page never states that a removal refunded a purchase.
  - 5. A test asserts the install state returns.
  - 6. A test asserts settings are gone.
  - 7. A test asserts no refund claim.
- **Data:** install state, settings.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-8100.
- **Acceptance:**
  - [ ] Install state returns.
  - [ ] Settings gone.
  - [ ] Paid item still owned.
  - [ ] No refund claim.
- **Test plan:** integration (remove), unit (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule after a removal.
- **Arabic and RTL:** Not applicable.

### MKT-8102 The page for an item installed on another device

- **Parent / sub-features:** child of MKT-8100, children MKT-8102.1 (account), MKT-8102.2 (no device), MKT-8102.3 (limits)
- **What it does:** Keeps the page from claiming an item is on this device when it is on another.
- **Rules and edge cases:**
  - 1. A paid item bought on the reader's account shows as owned on any device, with install offered.
  - 2. A free item installed on another device shows as not installed here, and the page never states where it is installed.
  - 3. The page never lists the reader's devices.
  - 4. The app never installs an item on a device the reader is not using.
  - 5. A test asserts owned on a second device for a paid item.
  - 6. A test asserts no device list.
  - 7. A test asserts no remote install path.
- **Data:** purchase record, install state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-8100.
- **Acceptance:**
  - [ ] Paid owned everywhere.
  - [ ] No device named.
  - [ ] No device list.
  - [ ] No remote install.
- **Test plan:** integration (two devices), unit (no list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for another device.
- **Arabic and RTL:** Not applicable.

### MKT-8103 Opening an installed item from its page

- **Parent / sub-features:** child of MKT-8100, children MKT-8103.1 (open), MKT-8103.2 (failure), MKT-8103.3 (limits)
- **What it does:** Keeps open working or saying why it cannot, since a dead button is worse than a message.
- **Rules and edge cases:**
  - 1. Open starts the item and leaves the marketplace.
  - 2. Where the item cannot start, one line states the reason: the app is too old, or the item's files are missing (MKT-6800).
  - 3. The page offers reinstall when the files are missing, and it never offers reinstall without saying why.
  - 4. The app never starts an item with missing files and leaves a blank screen.
  - 5. A test asserts open starts the item.
  - 6. A test asserts the two reasons.
  - 7. A test asserts no blank start.
- **Data:** install state, item version.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page, install path.
- **Dependencies:** MKT-8100.
- **Acceptance:**
  - [ ] Open works.
  - [ ] Reasons stated.
  - [ ] Reinstall offered with a reason.
  - [ ] Never a blank start.
- **Test plan:** integration (open), unit (failure reasons).
- **Sources:** our design.
- **Baseline:** `[ ]` open behaviour unstated.
- **Arabic and RTL:** The line is translated.

### MKT-8104 What the installed state does not promise

- **Parent / sub-features:** child of MKT-8100, children MKT-8104.1 (no sync), MKT-8104.2 (wording), MKT-8104.3 (limits)
- **What it does:** Keeps the page from promising a sync of installs it does not do.
- **Rules and edge cases:**
  - 1. Installs are not synced between devices, and the app never installs an item on a second device on its own.
  - 2. Only a purchase is known across devices, and only for a paid item.
  - 3. No copy says a reader's items follow them.
  - 4. The help states that an owned item can be installed on another device and that a free item cannot be moved, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no install sync path exists.
  - 7. A test asserts no follow you wording exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8100.
- **Acceptance:**
  - [ ] No install sync.
  - [ ] Purchase only.
  - [ ] No follow wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
