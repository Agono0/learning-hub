# 06.104 Page designer: a page with no connection

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/` and `apps/worker/src/index.ts`. A page that got very long is DSG-9800; a page's archive state is DSG-9600.

### DSG-10500 Opening a page with no connection

- **Parent / sub-features:** child of DSG-6000, children DSG-10500.1 (what draws), DSG-10500.2 (what does not), DSG-10500.3 (limits)
- **What it does:** Opens a page a user has already opened on this device, with its words, when the device has no connection.
- **Rules and edge cases:**
  - 1. A page the user has opened on this device draws from the device's copy, with its blocks, their order and their words.
  - 2. The app draws one line at the top saying the page is the copy from this device, and the line goes when the connection returns.
  - 3. A page never opened on this device shows one line saying it cannot be opened now, and the app offers no retry loop.
  - 4. The app never draws a page from a partial copy and never fills a missing block with a placeholder.
  - 5. The page's header actions stay where they were, and the app leaves out the ones that would need a connection rather than showing them dead.
  - 6. The copy's blocks keep their surfaces and text pairs for the device's mode, on the rule in DSG-9302.
  - 7. The app never opens a page's copy for a person the page was shared with, since only the reader's own opened pages sit on the device.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Opened pages draw from the device.
  - [ ] One line says it is the device's copy.
  - [ ] Unopened page says it cannot open.
  - [ ] No placeholder blocks.
  - [ ] Actions needing a connection left out.
- **Test plan:** device check with the connection off, for an opened and an unopened page.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer draws a page from the app's own data and holds no copy for a device with no connection; `apps/worker/src/index.ts` serves the routes.
- **Arabic and RTL:** The line is translated and the page keeps its direction.

### DSG-10501 Editing with no connection

- **Parent / sub-features:** child of DSG-10500, children DSG-10501.1 (the edit), DSG-10501.2 (the wait), DSG-10501.3 (limits)
- **What it does:** Lets a user keep writing on a page when the connection drops, and says plainly that the work is waiting.
- **Rules and edge cases:**
  - 1. A user can edit a page's words with no connection, and the app keeps the edits on the device.
  - 2. The header shows one line that the page has changes waiting to be sent, and never a spinner that turns for ever.
  - 3. When the connection returns, the app sends the waiting changes once, in the order the user made them.
  - 4. The app never sends a change twice after a dropped connection and never reorders two changes.
  - 5. Where the page changed elsewhere while the device was away, the app keeps both sets on the rule in DSG-10300.
  - 6. The app never drops a waiting change because the page was closed, and the changes wait until the page is opened again.
  - 7. A change that cannot be sent at all is shown in one line with the block it belongs to, and the app keeps the words on the device.
- **Data:** blocks, edits.
- **API and events:** none.
- **UI:** the page grid, the page header.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10500.
- **Acceptance:**
  - [ ] Edits kept on the device.
  - [ ] One line, no spinner.
  - [ ] Sent once, in order.
  - [ ] No duplicate sends.
  - [ ] Waiting changes survive a close.
- **Test plan:** unit (edit with the connection off, then on), check the order of the changes sent.
- **Sources:** our design.
- **Baseline:** `[ ]` no device copy and no waiting queue exist.
- **Arabic and RTL:** The line is translated.

### DSG-10502 A page opened for the first time with no connection

- **Parent / sub-features:** child of DSG-10500, children DSG-10502.1 (the line), DSG-10502.2 (the page list), DSG-10502.3 (limits)
- **What it does:** Keeps a user from thinking a page is gone when the app has simply never had it.
- **Rules and edge cases:**
  - 1. A page never opened on this device shows one line saying it is not on this device yet, and the app does not call it missing.
  - 2. The page list still shows the page's name from the device's own list, so the user sees it was not lost.
  - 3. The app never opens a page it has never had from a guess at its blocks.
  - 4. A press on the page in the list with no connection says the same one line and leaves the list where it was.
  - 5. The app never asks the user to try again in a moment, since it cannot tell when the connection returns.
  - 6. A page whose name is in the list but whose copy is not shows its name and no word count.
  - 7. The app never removes a page from the list because it could not be opened.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list, the page grid.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10500.
- **Acceptance:**
  - [ ] One line, not called missing.
  - [ ] Name still in the list.
  - [ ] No guessed blocks.
  - [ ] No try again prompt.
  - [ ] Nothing removed from the list.
- **Test plan:** device check of a first open with no connection, check the list afterwards.
- **Sources:** our design.
- **Baseline:** `[ ]` no device copy exists.
- **Arabic and RTL:** The line is translated.

### DSG-10503 A page shared while the connection is away

- **Parent / sub-features:** child of DSG-10500, children DSG-10503.1 (sharing), DSG-10503.2 (a shared page opened), DSG-10503.3 (limits)
- **What it does:** Keeps sharing out of the offline path, since a share is a change to who may read a page.
- **Rules and edge cases:**
  - 1. A user cannot change who a page is shared with while the device has no connection, and the control is absent rather than refused.
  - 2. The app never queues a share change to send later, since a share is a change to access and not to words.
  - 3. A shared page the reader already opened draws from the device's copy, on the rule in DSG-10500.
  - 4. A shared page the reader never opened shows one line and no copy of the owner's words.
  - 5. The app never shows a reader the share's own state while the connection is away.
  - 6. A page whose share was taken away while the device was away stops drawing its copy once the connection returns.
  - 7. The app never keeps a shared page's copy after the share ends, and it removes the copy when it learns the share is over.
- **Data:** shares, page.
- **API and events:** none.
- **UI:** the page header, the shared page.
- **Repo placement:** designer routes, share route.
- **Dependencies:** DSG-10500.
- **Acceptance:**
  - [ ] No share change offline.
  - [ ] No queued share change.
  - [ ] Opened shared page draws.
  - [ ] Unopened shared page says so.
  - [ ] Copy removed when the share ends.
- **Test plan:** unit (share change offline, share ended while away), device check of a shared page with no connection.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route and no device copy exist.
- **Arabic and RTL:** The line is translated.

### DSG-10504 What the offline copy does not do

- **Parent / sub-features:** child of DSG-10500, children DSG-10504.1 (no download), DSG-10504.2 (no queue for blocks), DSG-10504.3 (limits)
- **What it does:** Keeps the offline path small, so the app is not carrying a copy of every page.
- **Rules and edge cases:**
  - 1. The app keeps no more than the last twenty pages the user opened, and it lets the oldest go as new ones open.
  - 2. A page's copy holds its blocks and their order, and never a comment, a history entry or a session's note.
  - 3. The app never offers a control to keep a page for offline use, since the copies are the app's own doing.
  - 4. A copy is kept per device and never follows the user to another device.
  - 5. The app never counts the copies and never shows their size.
  - 6. No copy says a page is available offline, since that depends on the page having been opened.
  - 7. The help states in one sentence that a page opened on a device can be read on it without a connection.
- **Data:** page copies.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10500.
- **Acceptance:**
  - [ ] Twenty page cap.
  - [ ] Blocks only in a copy.
  - [ ] No keep offline control.
  - [ ] Copies stay on one device.
  - [ ] Behaviour stated.
- **Test plan:** unit (copy cap), check a copy's contents.
- **Sources:** our design.
- **Baseline:** `[ ]` no device copy exists.
- **Arabic and RTL:** The sentence is translated.
