# 07.57 Design marketplace: the install control and its states

Repo checked at commit 41e4bca9. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the install path. Everything below is our design unless a Sources line says otherwise. Installed item contents are MKT-3000s and pack updates are MKT-3600s; this covers the one control a reader acts on.

### MKT-5700 The six states

- **Parent / sub-features:** child of MKT-3200, children MKT-5700.1 (list), MKT-5700.2 (wording), MKT-5700.3 (limits)
- **What it does:** Gives the control one state at a time, named in words, so a reader always knows what pressing it does.
- **Rules and edge cases:**
  - 1. The control has six states: install, installing with a cancel, installed, update available, needs repair, and unavailable with a reason.
  - 2. Each state is stated in words on the control or directly under it, never by colour alone.
  - 3. Only one state applies at a time, and the states are checked in a fixed order: unavailable, needs repair, installing, update available, installed, install.
  - 4. The installed state offers removal as a separate action rather than making the control itself remove the item.
  - 5. The control never shows a percentage of an install, only that it is installing, since the files are local after download.
  - 6. A test asserts the state order for an item that is both installed and repairable.
  - 7. A test asserts each state is stated in words.
- **Data:** install state.
- **API and events:** none.
- **UI:** the control on the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-3200.
- **Acceptance:**
  - [ ] Six states.
  - [ ] Words, not colour alone.
  - [ ] Fixed precedence.
  - [ ] Removal separate from the control.
- **Test plan:** unit (state precedence), visual check of all six.
- **Sources:** our design.
- **Baseline:** `[ ]` install control exists without a specified state list.
- **Arabic and RTL:** State words are translated.

### MKT-5701 Installing and cancelling

- **Parent / sub-features:** child of MKT-5700, children MKT-5701.1 (cancel), MKT-5701.2 (effect), MKT-5701.3 (limits)
- **What it does:** Lets a reader stop an install they started by mistake without leaving anything behind.
- **Rules and edge cases:**
  - 1. An installing state offers a cancel action, and cancelling stops the download.
  - 2. A cancelled install leaves no installed entry and no partial files, and the control returns to the install state.
  - 3. Cancelling is not a removal and never appears in the removal record (MKT-5600).
  - 4. A cancel that arrives after the files are complete is treated as a removal, and the control states that the item was installed and then removed.
  - 5. The control never asks for confirmation to cancel, since nothing is lost.
  - 6. A test asserts a cancel leaves nothing behind and returns to install.
  - 7. A test asserts a late cancel is recorded as a removal.
- **Data:** install state.
- **API and events:** none.
- **UI:** a cancel action while installing.
- **Repo placement:** install path.
- **Dependencies:** MKT-5700.
- **Acceptance:**
  - [ ] Cancel offered.
  - [ ] Nothing left behind.
  - [ ] Not in the removal record.
  - [ ] Late cancel treated as removal.
- **Test plan:** unit (cancel path), integration (cancel a slow install).
- **Sources:** our design.
- **Baseline:** `[ ]` no cancel rule.
- **Arabic and RTL:** The action label is translated.

### MKT-5702 The needs repair state

- **Parent / sub-features:** child of MKT-5700, children MKT-5702.1 (when), MKT-5702.2 (action), MKT-5702.3 (limits)
- **What it does:** Tells a reader when an installed item's files are incomplete, and gives one action that fixes it.
- **Rules and edge cases:**
  - 1. The state appears when an installed item's files fail their check, and names the check that failed in one line.
  - 2. The only action is reinstall, which downloads the item's files again and keeps the item's settings where they can be kept (MKT-5300).
  - 3. The state never offers a partial fix, a file by file repair or a manual file choice.
  - 4. The state outranks update available, so a repair comes before an update.
  - 5. The line names no path, no file and no error code, since a reader cannot act on any of them.
  - 6. A test asserts the repair outranks an update and that only reinstall is offered.
  - 7. A test asserts no path or error code appears.
- **Data:** file check result.
- **API and events:** none.
- **UI:** the state with a reinstall action.
- **Repo placement:** item page, install path.
- **Dependencies:** MKT-5700, MKT-5300.
- **Acceptance:**
  - [ ] Named failing check.
  - [ ] Reinstall only.
  - [ ] Outranks update.
  - [ ] No path or error code.
- **Test plan:** unit (precedence), integration (damage a file).
- **Sources:** our design.
- **Baseline:** `[ ]` no repair state.
- **Arabic and RTL:** The line is translated.

### MKT-5703 The unavailable state

- **Parent / sub-features:** child of MKT-5700, children MKT-5703.1 (reasons), MKT-5703.2 (installed), MKT-5703.3 (limits)
- **What it does:** States why a reader cannot install, in one of four ways, instead of showing a control that does nothing.
- **Rules and edge cases:**
  - 1. The four reasons are: withdrawn by the publisher, not available in the reader's region, larger than the app will install, and not enough space on the device.
  - 2. The reason is stated in one line and the control is absent rather than disabled, except for the space case where the install state remains with the reason beside it.
  - 3. An already installed item whose listing is withdrawn keeps its installed state and shows the withdrawn line separately.
  - 4. The state never says the item is broken, removed by the app or unsafe.
  - 5. A region restriction never names the reader's country in the line, since the reader already knows where they are.
  - 6. A test asserts each reason produces its own line and that a withdrawn installed item keeps its state.
  - 7. A test asserts the region line names no country.
- **Data:** availability reasons.
- **API and events:** none.
- **UI:** the state with one line.
- **Repo placement:** item page.
- **Dependencies:** MKT-5700, MKT-5500.
- **Acceptance:**
  - [ ] Four reasons.
  - [ ] One line each.
  - [ ] Installed items keep their state.
  - [ ] No country named.
- **Test plan:** unit (reason mapping), integration (withdraw an installed item).
- **Sources:** our design.
- **Baseline:** `[ ]` no unavailable reasons.
- **Arabic and RTL:** Lines are translated.

### MKT-5704 What the control never does

- **Parent / sub-features:** child of MKT-5700, children MKT-5704.1 (no countdown), MKT-5704.2 (wording), MKT-5704.3 (limits)
- **What it does:** Keeps the control from creating pressure or promising things the install path does not do.
- **Rules and edge cases:**
  - 1. The control never shows a countdown, a limited time offer, a remaining number or a claim that an item is going away.
  - 2. It never offers a bundle, an add on or a second item at install time.
  - 3. No copy calls installing free, instant or one tap, since a download takes time and may need room.
  - 4. The control never animates to draw attention and never repeats a label.
  - 5. The help states that installing downloads the item's files, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no countdown, bundle offer or urgency string exists on the control.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-5700.
- **Acceptance:**
  - [ ] No countdown or urgency.
  - [ ] No bundle offer.
  - [ ] No instant or one tap claim.
  - [ ] Download stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
