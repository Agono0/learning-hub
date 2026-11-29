# 07.80 Design marketplace: cancelling an install

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the install path. Everything below is our design unless a Sources line says otherwise. Install is MKT-5500s and the installed list is MKT-5600; this covers a reader who changes their mind mid download.

### MKT-8000 Cancelling a download

- **Parent / sub-features:** child of MKT-5500, children MKT-8000.1 (cancel), MKT-8000.2 (when), MKT-8000.3 (limits)
- **What it does:** Lets a reader stop a download, since a download they started is theirs to stop.
- **Rules and edge cases:**
  - 1. The item page shows a cancel action while a download runs, and it stops the download at once.
  - 2. Cancel is offered until the download finishes, and it is gone once the item is installed.
  - 3. The app never cancels a download on its own.
  - 4. Cancel takes one action and asks no question first.
  - 5. A test asserts cancel stops the download.
  - 6. A test asserts no cancel after install.
  - 7. A test asserts no confirmation dialog.
- **Data:** download state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-5500.
- **Acceptance:**
  - [ ] Cancel while downloading.
  - [ ] Gone after install.
  - [ ] Never automatic.
  - [ ] No dialog.
- **Test plan:** unit (cancel), integration (download).
- **Sources:** our design.
- **Baseline:** `[ ]` no cancel action.
- **Arabic and RTL:** The action is translated.

### MKT-8001 What a cancelled download leaves behind

- **Parent / sub-features:** child of MKT-8000, children MKT-8001.1 (files), MKT-8001.2 (record), MKT-8001.3 (limits)
- **What it does:** Keeps half an item off the device after a cancel.
- **Rules and edge cases:**
  - 1. A cancelled download removes the part it wrote, and nothing is left on the device.
  - 2. No install record is written for a cancelled download.
  - 3. The item page returns to its state before the download, with the install action offered again.
  - 4. The app never keeps a partial download to resume later.
  - 5. A test asserts nothing is left on the device.
  - 6. A test asserts no record.
  - 7. A test asserts no resume path exists.
- **Data:** download state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-8000.
- **Acceptance:**
  - [ ] Files removed.
  - [ ] No record.
  - [ ] Install offered again.
  - [ ] No resume.
- **Test plan:** unit (cleanup), integration (cancel).
- **Sources:** our design.
- **Baseline:** `[ ]` cancel cleanup unstated.
- **Arabic and RTL:** Not applicable.

### MKT-8002 A cancel during a paid install

- **Parent / sub-features:** child of MKT-8000, children MKT-8002.1 (purchase), MKT-8002.2 (page), MKT-8002.3 (limits)
- **What it does:** Keeps a cancel from leaving a reader charged for something they do not have.
- **Rules and edge cases:**
  - 1. A paid install completes its purchase before the download starts, and cancelling the download does not undo the purchase.
  - 2. The item page states that the item is owned after a cancelled download, and the install action is offered again without a second purchase.
  - 3. The app never charges a second time when the reader installs again.
  - 4. The page never states that a cancelled download refunds the purchase.
  - 5. A test asserts one charge across a cancel and a reinstall.
  - 6. A test asserts the item shows as owned.
  - 7. A test asserts no refund is issued for a cancel.
- **Data:** purchase record, download state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-8000.
- **Acceptance:**
  - [ ] One charge only.
  - [ ] Owned after cancel.
  - [ ] Install again without paying.
  - [ ] No refund claim.
- **Test plan:** integration (paid cancel and reinstall), unit (charge count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a paid cancel.
- **Arabic and RTL:** Prices use locale digits.

### MKT-8003 A download that fails on its own

- **Parent / sub-features:** child of MKT-8000, children MKT-8003.1 (message), MKT-8003.2 (retry), MKT-8003.3 (limits)
- **What it does:** Handles a download that stops without the reader asking, and keeps it apart from a cancel.
- **Rules and edge cases:**
  - 1. A download that stops on its own states that it failed and offers to try again.
  - 2. The message never calls a failed download a cancel and never says the reader stopped it.
  - 3. A failed download leaves nothing on the device, the same as a cancel.
  - 4. The app never retries a failed download on its own.
  - 5. A test asserts the failure message and the retry.
  - 6. A test asserts the wording is not the cancel wording.
  - 7. A test asserts no automatic retry.
- **Data:** download state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-8000.
- **Acceptance:**
  - [ ] Failure stated.
  - [ ] Retry offered.
  - [ ] Not called a cancel.
  - [ ] Nothing left behind.
- **Test plan:** unit (failure), integration (drop connection).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure rule.
- **Arabic and RTL:** The message is translated.

### MKT-8004 What a cancel does not promise

- **Parent / sub-features:** child of MKT-8000, children MKT-8004.1 (no queue), MKT-8004.2 (wording), MKT-8004.3 (limits)
- **What it does:** Keeps a cancel from being turned into a pause or a queue.
- **Rules and edge cases:**
  - 1. There is no pause, no queue and no download that waits for a better connection.
  - 2. No copy says a download will finish later or in the background.
  - 3. No copy asks a reader to keep the app open to finish an install, since a cancel ends it.
  - 4. The help states that a cancel stops the download and leaves nothing behind, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no pause or queue exists.
  - 7. A test asserts no background download path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8000.
- **Acceptance:**
  - [ ] No pause.
  - [ ] No queue.
  - [ ] No background download.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
