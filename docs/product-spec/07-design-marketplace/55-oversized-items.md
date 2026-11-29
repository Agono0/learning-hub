# 07.55 Design marketplace: an item larger than the device can hold

Repo checked at commit 0321fc87. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the install path. Everything below is our design unless a Sources line says otherwise. Pack sizes are MKT-3800s and storage limits are MKT-4000s; this covers an item that does not fit on the reader's device.

### MKT-5500 Before installing, the size is stated

- **Parent / sub-features:** child of MKT-3800, children MKT-5500.1 (size), MKT-5500.2 (comparison), MKT-5500.3 (limits)
- **What it does:** Tells a reader how big an item is before they commit to downloading it, since a failed install wastes their data.
- **Rules and edge cases:**
  - 1. An item page states the download size and the installed size, since they differ after unpacking.
  - 2. The sizes come from the published files and are never estimated from the item's kind.
  - 3. Where the item's size is not yet known because its files have not been fetched, the page states that it will be shown before the download starts rather than showing a guess.
  - 4. The install control shows the size next to it, so the choice is made with the number visible.
  - 5. The page never shows a size band, a rating or a word like large in place of a number.
  - 6. A test asserts both sizes come from the files and that no band replaces a number.
  - 7. A test asserts an unknown size is stated as unknown.
- **Data:** file sizes.
- **API and events:** none.
- **UI:** sizes on the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-3800.
- **Acceptance:**
  - [ ] Download and installed size.
  - [ ] From the files, never estimated.
  - [ ] Unknown stated as unknown.
  - [ ] Size next to the install control.
- **Test plan:** unit (size source), visual check on an item page.
- **Sources:** our design.
- **Baseline:** `[ ]` no size statement rule.
- **Arabic and RTL:** Sizes use locale digits.

### MKT-5501 When the device does not have room

- **Parent / sub-features:** child of MKT-5500, children MKT-5501.1 (check), MKT-5501.2 (refuse), MKT-5501.3 (limits)
- **What it does:** Refuses an install that cannot fit and says what is needed, instead of failing halfway.
- **Rules and edge cases:**
  - 1. Before downloading, the app compares the item's installed size against the space it can use and refuses when there is not enough.
  - 2. The refusal states the size needed and the space available, and names nothing about the device's other files.
  - 3. Nothing is downloaded when the check fails, so a refusal leaves no partial files.
  - 4. The app never deletes another item, a cache or a record to make room, and no copy offers to.
  - 5. The reader can free space themselves and retry, and the retry runs the same check.
  - 6. A test asserts a failed check downloads nothing and that no other item is removed.
  - 7. A test asserts the refusal gives both numbers.
- **Data:** available space.
- **API and events:** none.
- **UI:** a refusal with two numbers.
- **Repo placement:** install path.
- **Dependencies:** MKT-5500, MKT-4000.
- **Acceptance:**
  - [ ] Checked before download.
  - [ ] Needed and available stated.
  - [ ] No partial files.
  - [ ] Never deletes anything to make room.
- **Test plan:** unit (space check), integration (fill storage then install).
- **Sources:** our design.
- **Baseline:** `[ ]` no pre-download space check.
- **Arabic and RTL:** The refusal is translated with locale digits.

### MKT-5502 An install that runs out of room midway

- **Parent / sub-features:** child of MKT-5500, children MKT-5502.1 (failure), MKT-5502.2 (cleanup), MKT-5502.3 (limits)
- **What it does:** Handles the case where the estimate was right but the space disappeared during the download.
- **Rules and edge cases:**
  - 1. A download that fails for space stops, and the item shows as not installed with the reason stated.
  - 2. Partial files are removed on the next app open, so they do not sit on the device taking room.
  - 3. The item's installed entry is not created, so nothing half installed appears in the user's list.
  - 4. The failure is retryable, and a retry starts from the beginning rather than resuming a partial file.
  - 5. The record of the failed install is kept for the item's diagnostics only and never shown as an install.
  - 6. A test asserts a failed install leaves no entry and that partial files are removed.
  - 7. A test asserts a retry starts from the beginning.
- **Data:** install state, partial files.
- **API and events:** none.
- **UI:** a not installed state with a reason.
- **Repo placement:** install path.
- **Dependencies:** MKT-5500.
- **Acceptance:**
  - [ ] Failure stated.
  - [ ] Partial files removed.
  - [ ] No installed entry.
  - [ ] Retry from the beginning.
- **Test plan:** unit (failure path), integration (fill storage mid download).
- **Sources:** our design.
- **Baseline:** `[ ]` no partial install cleanup rule.
- **Arabic and RTL:** The reason is translated.

### MKT-5503 An item too large for this app version

- **Parent / sub-features:** child of MKT-5500, children MKT-5503.1 (limit), MKT-5503.2 (refuse), MKT-5503.3 (limits)
- **What it does:** Refuses an item whose size is beyond what the app will install, even where the device has room.
- **Rules and edge cases:**
  - 1. There is a maximum item size the app will install, and an item above it is refused with the limit stated.
  - 2. The limit is stated on the item page before the install control, so the reader is not led to a control that will refuse.
  - 3. The publisher sees the same limit in the editor before publishing (MKT-3800).
  - 4. The refusal names the limit and the item's size, and never says the device cannot handle it.
  - 5. The limit is not a device capability claim, and no copy says an item needs a particular phone.
  - 6. A test asserts an oversized item is refused with both numbers.
  - 7. A test asserts no device capability claim appears in the refusal.
- **Data:** item size, install limit.
- **API and events:** none.
- **UI:** a limit line on the item page.
- **Repo placement:** marketplace pages, install path.
- **Dependencies:** MKT-5500, MKT-3800.
- **Acceptance:**
  - [ ] Maximum size enforced.
  - [ ] Limit stated before the control.
  - [ ] Both numbers in the refusal.
  - [ ] No device claim.
- **Test plan:** unit (limit check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no install size limit rule.
- **Arabic and RTL:** Numbers use locale digits.

### MKT-5504 What size handling does not promise

- **Parent / sub-features:** child of MKT-5500, children MKT-5504.1 (no compression claim), MKT-5504.2 (no speed claim), MKT-5504.3 (limits)
- **What it does:** Keeps the app from claiming it shrinks items or downloads them faster than it does.
- **Rules and edge cases:**
  - 1. No copy claims an item is compressed, optimised or reduced on install beyond what the files already are.
  - 2. No copy promises a download time, since it depends on the reader's connection.
  - 3. There is no partial install, no streaming install and no play while downloading.
  - 4. The help states that the installed size can be larger than the download, in one sentence.
  - 5. No copy calls a large item heavy or warns that it may slow the phone.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string promises compression, speed or partial install.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-5500.
- **Acceptance:**
  - [ ] No compression claim.
  - [ ] No time promise.
  - [ ] No partial or streaming install.
  - [ ] Installed larger than download, stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
