# 06.108 Page designer: a page that will not save

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/` and `apps/worker/src/index.ts`. A page with no connection is DSG-10500; a page's history is DSG-10302.

### DSG-10900 An edit the app cannot save

- **Parent / sub-features:** child of DSG-6000, children DSG-10900.1 (the line), DSG-10900.2 (the words), DSG-10900.3 (limits)
- **What it does:** Tells a user plainly that an edit did not reach the page, and keeps the words on the device.
- **Rules and edge cases:**
  - 1. An edit that cannot be saved shows one line at the top of the page saying the change is not saved, and the words stay in the block.
  - 2. The app never clears a block's words because a save failed and never redraws the page from the last saved copy.
  - 3. The line names the block that did not save, so a user knows which words are at risk.
  - 4. The app never shows a save spinner that turns without end, and it never says saving for ever.
  - 5. A user may copy the words out of the block while the line stands, and the app never blocks the block.
  - 6. The app never asks the user to try again in a moment, since it cannot tell when a save will work.
  - 7. Where the page's own copy cannot be written on the device, the line says so and the words stay on screen until the page closes.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid, the page header.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] One line when a save fails.
  - [ ] Words never cleared.
  - [ ] Block named.
  - [ ] No endless spinner.
  - [ ] Words can be copied out.
- **Test plan:** unit (a failed save), device check with the store refusing a write.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer saves a page as it is edited and has no failure state of its own; `apps/worker/src/index.ts` serves the routes.
- **Arabic and RTL:** The line is translated.

### DSG-10901 A page that fails to save twice

- **Parent / sub-features:** child of DSG-10900, children DSG-10901.1 (the second failure), DSG-10901.2 (the queue), DSG-10901.3 (limits)
- **What it does:** Keeps a user's work when several saves fail one after another.
- **Rules and edge cases:**
  - 1. A second failed save keeps the first line and does not stack a second one, and the app shows one line however many saves fail.
  - 2. The app keeps every change that failed in the order the user made them, and sends them once saving works.
  - 3. The app never drops an earlier failed change when a later one fails.
  - 4. A change that fails three times is kept on the device and shown in one line that names how many changes wait.
  - 5. The app never asks the user to choose between two waiting changes.
  - 6. A user who closes the page with changes waiting finds them when the page opens again, on the rule in DSG-10501.
  - 7. The app never reorders waiting changes and never merges two into one.
- **Data:** blocks, edits.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10900.
- **Acceptance:**
  - [ ] One line however many fail.
  - [ ] Changes kept in order.
  - [ ] Nothing dropped.
  - [ ] Waiting count stated.
  - [ ] Changes survive a close.
- **Test plan:** unit (three failed saves), check the page after reopening.
- **Sources:** our design.
- **Baseline:** `[ ]` no failure state and no waiting queue exist.
- **Arabic and RTL:** The line is translated.

### DSG-10902 A block the app refuses to save

- **Parent / sub-features:** child of DSG-10900, children DSG-10902.1 (refusal), DSG-10902.2 (the reason), DSG-10902.3 (limits)
- **What it does:** Tells a user when the app itself refuses a block's words, rather than a failure in the connection.
- **Rules and edge cases:**
  - 1. A block past its character limit, a table past its column limit and a checklist past its item limit are refused at the block, with one line naming the limit.
  - 2. A refused block keeps the words the user had before the change, and the app never cuts the words to fit.
  - 3. The app never refuses a whole page's save because one block was refused, and the other blocks save.
  - 4. The line stands at the block, and the page's own line about a failed save is not used for a refusal.
  - 5. The app never retries a refused block on its own.
  - 6. A user who shortens the block's words clears the line, and the app saves on the next change.
  - 7. The app never counts refusals and never reports them.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-10900.
- **Acceptance:**
  - [ ] Refusal at the block.
  - [ ] Limit named.
  - [ ] Earlier words kept.
  - [ ] Other blocks still save.
  - [ ] No retry.
- **Test plan:** unit (each limit refused), check the other blocks on the page.
- **Sources:** our design.
- **Baseline:** `[ ]` no block limits and no refusal path exist.
- **Arabic and RTL:** The line is translated.

### DSG-10903 What a user is told when saving fails

- **Parent / sub-features:** child of DSG-10900, children DSG-10903.1 (the words), DSG-10903.2 (what is not said), DSG-10903.3 (limits)
- **What it does:** Keeps the message about a failed save plain, and free of blame or a promise.
- **Rules and edge cases:**
  - 1. The line says the change is not saved and that the words are still on this device, in that order.
  - 2. The line never blames the user, never names a browser or a network and never says the app is broken.
  - 3. The app never promises that a change will be saved later, since it cannot know.
  - 4. The line never uses a technical word such as sync, server or timeout.
  - 5. The app never shows an error number, a code or a stack of detail.
  - 6. A line for a refused block names the limit in the app's words, as in two hundred characters, and never a number alone.
  - 7. The app never shows two lines at once for one failure, and one line is the whole message.
- **Data:** strings.
- **API and events:** none.
- **UI:** the page header, the page grid.
- **Repo placement:** strings.
- **Dependencies:** DSG-10900.
- **Acceptance:**
  - [ ] Two facts in order.
  - [ ] No blame.
  - [ ] No promise.
  - [ ] No technical words.
  - [ ] One line only.
- **Test plan:** copy review of every line in the failure path.
- **Sources:** our design.
- **Baseline:** `[ ]` no failure line exists.
- **Arabic and RTL:** Both lines are translated.

### DSG-10904 What a failed save does not cost

- **Parent / sub-features:** child of DSG-10900, children DSG-10904.1 (no data loss), DSG-10904.2 (no block change), DSG-10904.3 (limits)
- **What it does:** Keeps a failed save from changing a page's structure or its history.
- **Rules and edge cases:**
  - 1. A failed save never changes a block's order, its surface or its kind, and the page stands as the user left it.
  - 2. A failed save writes no history entry, and the page's history names only changes that reached the page.
  - 3. The app never marks a page as edited when nothing was saved.
  - 4. A failed save never ends a session or a share, and the app keeps the page open.
  - 5. The app never deletes a page or a block because its save failed.
  - 6. A failed save never changes who a page is shared with, on the rule in DSG-10503.
  - 7. The help states in one sentence that a change that cannot be saved stays on the device and is sent when it can.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10900.
- **Acceptance:**
  - [ ] Structure unchanged.
  - [ ] No history entry.
  - [ ] Page not marked edited.
  - [ ] Nothing deleted.
  - [ ] Behaviour stated.
- **Test plan:** unit (a failed save with a history read), check the page's structure.
- **Sources:** our design.
- **Baseline:** `[ ]` no failure path exists.
- **Arabic and RTL:** The sentence is translated.
