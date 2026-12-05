# 07.67 Design marketplace: an account deleted while items are installed

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the account code. Everything below is our design unless a Sources line says otherwise. Publisher account deletion is MKT-4703 and item withdrawal is MKT-5800s; this covers a reader's account.

### MKT-6700 What happens to installed items

- **Parent / sub-features:** child of MKT-4703, children MKT-6700.1 (kept), MKT-6700.2 (settings), MKT-6700.3 (limits)
- **What it does:** Keeps a reader's installed items working after their account goes, since an account is not what runs an item.
- **Rules and edge cases:**
  - 1. Installed items keep working on the device after the account is deleted, since the files are on the device.
  - 2. Their settings stay as they were, and the app does not reset them on account deletion.
  - 3. The download history is removed with the account, since it is account data (MKT-5600).
  - 4. Receipts are kept only as long as the terms require and are not deleted by the app on its own beyond that.
  - 5. A reinstall after deletion downloads the item again, and no copy says the app remembers the reader's installs.
  - 6. A test asserts installed items and their settings survive.
  - 7. A test asserts the history is removed with the account.
- **Data:** install state, account data.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path, account.
- **Dependencies:** MKT-4703.
- **Acceptance:**
  - [ ] Items keep working.
  - [ ] Settings kept.
  - [ ] History removed.
  - [ ] Reinstall downloads again.
- **Test plan:** integration (delete an account with items installed), unit (history removal).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a deleted account with installs.
- **Arabic and RTL:** Not applicable.

### MKT-6701 An item that needed the account

- **Parent / sub-features:** child of MKT-6700, children MKT-6701.1 (paid), MKT-6701.2 (state), MKT-6701.3 (limits)
- **What it does:** Handles a paid item after the account goes, since the purchase record lived with the account.
- **Rules and edge cases:**
  - 1. A paid item already installed keeps working after account deletion, since it was bought and installed.
  - 2. Reinstalling it after deletion is not possible, since the purchase record is gone, and the item page states that it needs a purchase.
  - 3. The app never lets a reader reinstall a paid item by remembering a device level purchase.
  - 4. No copy says a paid item is owned forever or can always be restored.
  - 5. A test asserts a paid item keeps working and that a reinstall needs a purchase.
  - 6. A test asserts no device level purchase memory exists.
  - 7. A test asserts no ownership promise string exists.
- **Data:** install state, purchase record.
- **API and events:** none.
- **UI:** the item page and the installed list.
- **Repo placement:** install path, account.
- **Dependencies:** MKT-6700.
- **Acceptance:**
  - [ ] Installed paid item works.
  - [ ] Reinstall needs a purchase.
  - [ ] No device level purchase memory.
  - [ ] No ownership promise.
- **Test plan:** integration (delete an account with a paid item), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a paid item.
- **Arabic and RTL:** Not applicable.

### MKT-6702 What the reader is told before deleting

- **Parent / sub-features:** child of MKT-6700, children MKT-6702.1 (warning), MKT-6702.2 (choices), MKT-6702.3 (limits)
- **What it does:** Tells a reader what will happen before they delete, since a deletion that takes history by surprise is not fair.
- **Rules and edge cases:**
  - 1. The deletion confirmation states that installed items keep working, that their history is removed and that a paid item cannot be reinstalled afterwards.
  - 2. It states the number of installed items that will stay on the device.
  - 3. It offers no option to keep the account's marketplace history separately.
  - 4. The confirmation never says the app keeps a copy of anything for the reader.
  - 5. A test asserts the three statements appear and that the count is given.
  - 6. A test asserts no partial keep option exists.
  - 7. A test asserts no copy claim appears.
- **Data:** install count.
- **API and events:** none.
- **UI:** the deletion confirmation.
- **Repo placement:** account.
- **Dependencies:** MKT-6700.
- **Acceptance:**
  - [ ] Three statements.
  - [ ] Count given.
  - [ ] No partial keep.
  - [ ] No copy claim.
- **Test plan:** unit (confirmation text), integration (delete flow).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the confirmation.
- **Arabic and RTL:** The confirmation is translated with locale digits.

### MKT-6703 A publisher account deleted with items published

- **Parent / sub-features:** child of MKT-6700, children MKT-6703.1 (withdrawn), MKT-6703.2 (installed), MKT-6703.3 (limits)
- **What it does:** Keeps a publisher's deletion from silently breaking the items people already have.
- **Rules and edge cases:**
  - 1. Published items move to withdrawn with the reason recorded as the publisher account being deleted (MKT-4400 rule 1).
  - 2. Installed copies keep working, and the installed list marks them as no longer available (MKT-5600 rule 5).
  - 3. The publisher's display name stays on the withdrawn item, so a reader can still see where it came from.
  - 4. The app never reassigns an item to another account.
  - 5. A test asserts items are withdrawn and installed copies keep working.
  - 6. A test asserts the display name stays.
  - 7. A test asserts no reassignment path exists.
- **Data:** item state, publisher name.
- **API and events:** none.
- **UI:** the item page and the installed list.
- **Repo placement:** publisher view, item page.
- **Dependencies:** MKT-6700, MKT-4400.
- **Acceptance:**
  - [ ] Withdrawn with a reason.
  - [ ] Installed copies work.
  - [ ] Name stays.
  - [ ] Never reassigned.
- **Test plan:** integration (delete a publisher account), unit (no reassignment).
- **Sources:** our design.
- **Baseline:** `[ ]` publisher side covered elsewhere, reader side not.
- **Arabic and RTL:** Names render in their own direction.

### MKT-6704 What account deletion does not promise

- **Parent / sub-features:** child of MKT-6700, children MKT-6704.1 (no restore), MKT-6704.2 (wording), MKT-6704.3 (limits)
- **What it does:** States that a deleted account is not recoverable and that the app does not hold a backup for the reader.
- **Rules and edge cases:**
  - 1. A deleted account is not restored, and there is no grace period in which the app keeps it recoverable.
  - 2. The app keeps no copy of the reader's history, installs or receipts for them.
  - 3. No copy offers to reactivate, recover or restore an account.
  - 4. No copy says a deletion is reversible.
  - 5. The help states that installed items stay on the device and the account's history does not, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no recovery or restore route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6700.
- **Acceptance:**
  - [ ] No restore.
  - [ ] No copy kept.
  - [ ] No reactivate offer.
  - [ ] Not called reversible.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
