# 06.75 Page designer: a page deleted while it is open

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the designer shell, the page route and the page history. Everything below is our design unless a Sources line says otherwise. Deleting a page is DSG-5700s and the history is DSG-4300; this covers an open page that someone else removes.

### DSG-7500 The page is gone on the next save

- **Parent / sub-features:** child of DSG-5700, children DSG-7500.1 (save), DSG-7500.2 (message), DSG-7500.3 (limits)
- **What it does:** Tells a user their page no longer exists instead of saving into nothing.
- **Rules and edge cases:**
  - 1. A save to a page deleted elsewhere fails and the app says the page was deleted, naming it.
  - 2. The user's unsaved work stays on screen after that message, and nothing is thrown away.
  - 3. The message offers one action: save as a new page. There is no second action and no dialog.
  - 4. The app never recreates the deleted page silently on save.
  - 5. A test asserts the save fails with the message.
  - 6. A test asserts unsaved work stays on screen.
  - 7. A test asserts the page is not recreated.
- **Data:** page existence.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** designer shell, page route.
- **Dependencies:** DSG-5700.
- **Acceptance:**
  - [ ] Save fails clearly.
  - [ ] Work kept on screen.
  - [ ] One action offered.
  - [ ] Never recreated silently.
- **Test plan:** integration (delete elsewhere then save), unit (no recreate).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a save to a deleted page.
- **Arabic and RTL:** The message is translated.

### DSG-7501 Saving the work as a new page

- **Parent / sub-features:** child of DSG-7500, children DSG-7501.1 (new page), DSG-7501.2 (name), DSG-7501.3 (limits)
- **What it does:** Gives the unsaved work somewhere to go, since it is the user's work and not the deleted page's.
- **Rules and edge cases:**
  - 1. Saving as a new page creates a page holding every block on screen with its settings.
  - 2. The new page takes the deleted page's name, since that name is free, and the user can rename it.
  - 3. The new page has an empty history with one entry saying it was saved from an open editor.
  - 4. The new page is not shared, even where the deleted page was.
  - 5. A test asserts the blocks and settings arrive on the new page.
  - 6. A test asserts the new page is unshared.
  - 7. A test asserts the history entry exists.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7500.
- **Acceptance:**
  - [ ] All blocks kept.
  - [ ] Name taken.
  - [ ] History entry.
  - [ ] Not shared.
- **Test plan:** integration (save as new), unit (share state).
- **Sources:** our design.
- **Baseline:** `[ ]` no save as new path.
- **Arabic and RTL:** Names render in their own direction.

### DSG-7502 Restoring the deleted page instead

- **Parent / sub-features:** child of DSG-7500, children DSG-7502.1 (window), DSG-7502.2 (conflict), DSG-7502.3 (limits)
- **What it does:** Uses the delete undo that already exists rather than adding a second way back.
- **Rules and edge cases:**
  - 1. Where the delete is still in its undo window, the message offers restore instead of save as new (DSG-5703).
  - 2. Restoring brings the page back as it was, and the editor's unsaved work then saves into it.
  - 3. Once the window has passed, restore is not offered and only save as new remains.
  - 4. The app never restores a page after the window without the user saving it as a new page.
  - 5. A test asserts restore is offered inside the window and gone after it.
  - 6. A test asserts unsaved work saves into the restored page.
  - 7. A test asserts no restore after the window.
- **Data:** delete time.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7500, DSG-5703.
- **Acceptance:**
  - [ ] Restore inside the window.
  - [ ] Work saves into it.
  - [ ] Gone after the window.
  - [ ] No late restore.
- **Test plan:** integration (both sides of the window), unit (offer logic).
- **Sources:** our design.
- **Baseline:** `[ ]` undo exists, no editor message.
- **Arabic and RTL:** The actions are translated.

### DSG-7503 The page's address after deletion

- **Parent / sub-features:** child of DSG-7500, children DSG-7503.1 (address), DSG-7503.2 (new page), DSG-7503.3 (limits)
- **What it does:** Keeps the deleted page's address from being reused by the new page, since a link to the old one should not open a different page.
- **Rules and edge cases:**
  - 1. The deleted page's address resolves to a not found page that says the page was deleted (DSG-7103 rule 3).
  - 2. A page saved as new gets a new address and never takes the deleted page's address.
  - 3. No address is reused for any other page.
  - 4. The not found page offers no way to reach the new page, since the app does not know who made it.
  - 5. A test asserts the old address does not open the new page.
  - 6. A test asserts the new page has a different address.
  - 7. A test asserts no address reuse.
- **Data:** page address.
- **API and events:** none.
- **UI:** the not found page.
- **Repo placement:** routes.
- **Dependencies:** DSG-7500.
- **Acceptance:**
  - [ ] Old address says deleted.
  - [ ] New address for the new page.
  - [ ] No reuse.
  - [ ] No redirect to the new page.
- **Test plan:** integration (address check), unit (no reuse).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for addresses after deletion.
- **Arabic and RTL:** Not applicable.

### DSG-7504 What a deleted page does not do

- **Parent / sub-features:** child of DSG-7500, children DSG-7504.1 (no draft), DSG-7504.2 (wording), DSG-7504.3 (limits)
- **What it does:** Keeps the app from holding a deleted page's content in a place the user cannot see.
- **Rules and edge cases:**
  - 1. A deleted page is not kept as a hidden draft, a trash item or a recoverable copy beyond the undo window.
  - 2. The app keeps no copy of the page's blocks anywhere after the window.
  - 3. No copy says a deleted page can be recovered later.
  - 4. No copy offers to ask for a page to be restored.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts nothing is kept after the window.
  - 7. A test asserts no recovery string exists.
- **Data:** none.
- **API and events:** none.
- **UI:** the not found page.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7500.
- **Acceptance:**
  - [ ] No hidden draft.
  - [ ] Nothing kept after the window.
  - [ ] No recovery claim.
  - [ ] No restore request path.
- **Test plan:** unit (no retention path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
