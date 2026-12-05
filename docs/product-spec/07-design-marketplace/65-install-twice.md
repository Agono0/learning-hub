# 07.65 Design marketplace: installing twice, or from two devices at once

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the install path. Everything below is our design unless a Sources line says otherwise. Install states are MKT-5700s and the download record is MKT-5600s; this covers repeated install requests.

### MKT-6500 Two taps in a row

- **Parent / sub-features:** child of MKT-5700, children MKT-6500.1 (second tap), MKT-6500.2 (result), MKT-6500.3 (limits)
- **What it does:** Keeps an impatient second tap from starting a second download or a second installed entry.
- **Rules and edge cases:**
  - 1. The first tap moves the control to installing, and a second tap on it is ignored rather than queued.
  - 2. One item produces one installed entry however many times the control is pressed.
  - 3. The second tap never cancels the first, since cancel is a separate action (MKT-5701).
  - 4. The installed entry records one install date and one install event, so the download history does not show the item twice.
  - 5. A test asserts a double tap produces one entry and one install event.
  - 6. A test asserts the second tap does not cancel.
  - 7. A test asserts the history shows the item once.
- **Data:** install state.
- **API and events:** none.
- **UI:** the install control.
- **Repo placement:** install path.
- **Dependencies:** MKT-5700.
- **Acceptance:**
  - [ ] Second tap ignored.
  - [ ] One entry.
  - [ ] Not treated as a cancel.
  - [ ] One history row.
- **Test plan:** unit (idempotency), integration (double tap).
- **Sources:** our design.
- **Baseline:** `[ ]` no repeat tap rule.
- **Arabic and RTL:** Not applicable.

### MKT-6501 Installing the same item on two devices

- **Parent / sub-features:** child of MKT-6500, children MKT-6501.1 (allowed), MKT-6501.2 (history), MKT-6501.3 (limits)
- **What it does:** Handles the ordinary case of a reader installing an item on a phone and then a tablet.
- **Rules and edge cases:**
  - 1. Both devices can install the item, and each keeps its own copy and its own settings.
  - 2. The download history shows one row for the item with the earliest install date and the latest install date, rather than a row per device.
  - 3. The history row never names a device, since a device name is not needed to find an item.
  - 4. Removing the item on one device never removes it on the other.
  - 5. A paid item is not charged twice, and the receipt stays one receipt.
  - 6. A test asserts one history row with both dates and no device name.
  - 7. A test asserts removing on one device leaves the other installed.
- **Data:** install records.
- **API and events:** none.
- **UI:** the download history.
- **Repo placement:** install path, history.
- **Dependencies:** MKT-6500, MKT-5600.
- **Acceptance:**
  - [ ] Both devices install.
  - [ ] One row with both dates.
  - [ ] No device named.
  - [ ] Independent removal.
- **Test plan:** unit (history merge), integration (two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no two device rule.
- **Arabic and RTL:** Dates use locale digits.

### MKT-6502 An install request while the item is being updated

- **Parent / sub-features:** child of MKT-6500, children MKT-6502.1 (state), MKT-6502.2 (result), MKT-6502.3 (limits)
- **What it does:** Keeps an install that lands during a publisher's update from installing a version the page did not describe.
- **Rules and edge cases:**
  - 1. An install requested while a new version is being published installs the version the page described, or the new one, but never a mixture.
  - 2. Where the version changed between the page load and the install, the page states both versions before installing (MKT-6401 rule 2).
  - 3. A half published version is never installable, and the install waits or refuses with a reason.
  - 4. The installed entry records the version that was installed, so the history and the item page agree.
  - 5. A test asserts no mixed version can be installed.
  - 6. A test asserts the installed version is recorded.
  - 7. A test asserts a half published version is refused with a reason.
- **Data:** item version, install state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-6500, MKT-6401.
- **Acceptance:**
  - [ ] One version, never mixed.
  - [ ] Change stated before install.
  - [ ] Half published refused.
  - [ ] Installed version recorded.
- **Test plan:** unit (version pinning), integration (publish during an install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a concurrent update.
- **Arabic and RTL:** Version numbers stay left to right.

### MKT-6503 Installing after the item was withdrawn

- **Parent / sub-features:** child of MKT-6500, children MKT-6503.1 (refused), MKT-6503.2 (repeat), MKT-6503.3 (limits)
- **What it does:** Keeps a repeat install from succeeding where a fresh one would not.
- **Rules and edge cases:**
  - 1. An install of a withdrawn item is refused, and the page shows the withdrawn state (MKT-5801 rule 1).
  - 2. An item already installed before withdrawal is not reinstalled, and the control offers no install.
  - 3. A removal followed by an install attempt on a withdrawn item is refused with the same line.
  - 4. Nothing is downloaded and no history row is added for a refused install.
  - 5. A test asserts a refused install adds no history row.
  - 6. A test asserts an installed withdrawn item has no install control.
  - 7. A test asserts the same refusal line in both cases.
- **Data:** item state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-6500, MKT-5801.
- **Acceptance:**
  - [ ] Refused when withdrawn.
  - [ ] No install control for an installed withdrawn item.
  - [ ] No history row.
  - [ ] One refusal line.
- **Test plan:** unit (refusal), integration (withdraw then install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a repeat install after withdrawal.
- **Arabic and RTL:** The line is translated.

### MKT-6504 What repeated installs never do

- **Parent / sub-features:** child of MKT-6500, children MKT-6504.1 (no queue), MKT-6504.2 (wording), MKT-6504.3 (limits)
- **What it does:** States that installs are not queued and that the app does not try again on its own.
- **Rules and edge cases:**
  - 1. There is no install queue, no batch install and no install all action.
  - 2. A failed install is not retried automatically, and the reader retries it (MKT-5502 rule 4).
  - 3. There is no scheduling of an install for later.
  - 4. No copy says an install is queued, pending or in progress when it is not.
  - 5. The help states that an install starts when the control is pressed, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no queue and no automatic retry.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6500.
- **Acceptance:**
  - [ ] No queue.
  - [ ] No automatic retry.
  - [ ] No scheduled install.
  - [ ] Immediate start stated.
- **Test plan:** copy review, unit (no queue path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
