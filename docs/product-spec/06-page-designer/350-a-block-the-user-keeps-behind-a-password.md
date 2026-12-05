# 06.350 Page designer: a block the user keeps behind a password

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block locked against a reader is DSG-32900, a page shared for a fixed number of days is DSG-31300, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35000 A block the user keeps behind a password

- **Parent / sub-features:** child of DSG-32900, children DSG-35000.1 (the password), DSG-35000.2 (the user), DSG-35000.3 (limits)
- **What it does:** Hides one block's own content until a reader types a password, and never shows the content to a reader who has not.
- **Rules and edge cases:**
  - 1. A block's content stays hidden until the password is typed, on the rule in DSG-32900.
  - 2. The app never shows the content to a reader who has not typed it, on the rule in DSG-35004.
  - 3. A user who sets it sees which block is hidden, on the rule in DSG-35000.
  - 4. The app never changes the block's own text for the password, on the rule in DSG-35000.
  - 5. A reader who types it sees the block in place, on the rule in DSG-35002.
  - 6. The app never counts the hidden block as a missing one, on the rule in DSG-35004.
  - 7. A user who takes the password off sees the block as any other, on the rule in DSG-35001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block menu; states: password set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-32900.
- **Acceptance:**
  - [ ] Content hidden.
  - [ ] Nothing leaks.
  - [ ] Block named to the user.
  - [ ] Text kept.
  - [ ] Password removable.
- **Test plan:** unit (password path), manual script (set a password and open the page as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block kept behind a password.
- **Arabic and RTL:** The password field reads in the reader's own direction.

### DSG-35001 A reader who types the wrong password

- **Parent / sub-features:** child of DSG-35000, children DSG-35001.1 (the wrong one), DSG-35001.2 (the reader), DSG-35001.3 (limits)
- **What it does:** Says plainly that the password does not fit and never hints at what it might be.
- **Rules and edge cases:**
  - 1. A wrong password says so in one plain line, on the rule in DSG-32900.
  - 2. The app never hints at the password's own letters or length, on the rule in DSG-35004.
  - 3. A reader who mistypes can try again at once, on the rule in DSG-35001.
  - 4. The app never keeps a reader's own typing after a wrong try, on the rule in DSG-35001.
  - 5. A reader who types it right sees the block, on the rule in DSG-35000.
  - 6. The app never counts a wrong try as a page error, on the rule in DSG-35004.
  - 7. A reader who tries many times sees a pause and one plain line, on the rule in DSG-35001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: password refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No hints.
  - [ ] Try again works.
  - [ ] Nothing kept.
  - [ ] Right password works.
- **Test plan:** unit (wrong path), manual script (type a wrong password twice).
- **Sources:** our design.
- **Baseline:** no rule covers a wrong password at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-35002 A reader who prints the page with a hidden block

- **Parent / sub-features:** child of DSG-35000, children DSG-35002.1 (the sheet), DSG-35002.2 (the reader), DSG-35002.3 (limits)
- **What it does:** Leaves a hidden block off a printed sheet, and never prints its content for a reader who has not typed the password.
- **Rules and edge cases:**
  - 1. A hidden block stays off a printed sheet, on the rule in DSG-32700.
  - 2. The app never prints hidden content for a reader without the password, on the rule in DSG-35004.
  - 3. A reader who prints sees the rest of the page as usual, on the rule in DSG-35002.
  - 4. The app never changes the page's own text for the print, on the rule in DSG-35002.
  - 5. A reader who typed the password sees the block on the sheet, on the rule in DSG-35000.
  - 6. The app never counts the hidden block as a page change, on the rule in DSG-35004.
  - 7. A user who prints their own page sees the block on the sheet, on the rule in DSG-35002.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: hidden block left off.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35000.
- **Acceptance:**
  - [ ] Off the sheet.
  - [ ] Nothing printed.
  - [ ] Rest of the page printed.
  - [ ] Text kept.
  - [ ] Owner's print includes it.
- **Test plan:** unit (print path), manual script (print a page with a hidden block).
- **Sources:** our design.
- **Baseline:** no rule covers printing a page with a hidden block at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own reading direction.

### DSG-35003 A user who forgets their own password

- **Parent / sub-features:** child of DSG-35000, children DSG-35003.1 (the forgetting), DSG-35003.2 (the user), DSG-35003.3 (limits)
- **What it does:** Lets the page's own owner see the block again without the password, and never gives anyone else that way in.
- **Rules and edge cases:**
  - 1. A page's own owner sees the block without typing, on the rule in DSG-32900.
  - 2. The app never gives anyone else that way in, on the rule in DSG-35004.
  - 3. A user who forgets sees a plain way to set a new password, on the rule in DSG-35003.
  - 4. The app never changes the block's own text for a new password, on the rule in DSG-35003.
  - 5. A reader who had the old password sees it refused after the change, on the rule in DSG-35000.
  - 6. The app never counts the owner's look as a reader's, on the rule in DSG-35004.
  - 7. A user who shares the new password sees readers in again, on the rule in DSG-35003.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block menu; states: password changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35000.
- **Acceptance:**
  - [ ] Owner sees it.
  - [ ] Nobody else does.
  - [ ] New password possible.
  - [ ] Text kept.
  - [ ] Old password refused.
- **Test plan:** unit (forget path), manual script (change a block's password).
- **Sources:** our design.
- **Baseline:** no rule covers a user who forgets their own password at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-35004 What a password never changes

- **Parent / sub-features:** child of DSG-35000, children DSG-35004.1 (the limits), DSG-35004.2 (the user), DSG-35004.3 (limits)
- **What it does:** Keeps a password a way in to one block, and never a change to the block's text, the page or another reader's own view.
- **Rules and edge cases:**
  - 1. A password never changes the block's own text, on the rule in DSG-35004.
  - 2. A password never changes the page's own order, on the rule in DSG-35004.
  - 3. A password never changes the page's own address, on the rule in DSG-35004.
  - 4. A password never changes another block's own content, on the rule in DSG-35004.
  - 5. A password never changes what a reader's own search finds, on the rule in DSG-35004.
  - 6. A password never changes the page's own tokens, on the rule in DSG-28200.
  - 7. A password never changes another page's own blocks, on the rule in DSG-35004.
- **Data:** none.
- **API and events:** none.
- **UI:** the block menu; states: any password.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35000.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Order kept.
  - [ ] Address kept.
  - [ ] Other blocks kept.
  - [ ] Tokens kept.
- **Test plan:** unit (no stored change), manual script (set a password and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a password never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
