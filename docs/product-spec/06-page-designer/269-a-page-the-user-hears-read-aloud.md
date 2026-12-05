# 06.269 Page designer: a page the user hears read aloud

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The accessibility check panel is DSG-11600, reading order and the block list is DSG-6200, and the phone's own reading voice is outside the app.

### DSG-26900 A page the user hears read aloud

- **Parent / sub-features:** child of DSG-11600, children DSG-26900.1 (the reading), DSG-26900.2 (the user), DSG-26900.3 (limits)
- **What it does:** Has the phone read a page's blocks in the page's own reading order, and never reads text the user cannot see.
- **Rules and edge cases:**
  - 1. The phone reads the page's blocks in the order the page gives them, on the rule in DSG-6200.
  - 2. The app never reads a block the user hid from the page, on the rule in DSG-26904.
  - 3. A user who starts reading at a block hears the page from that block on, on the rule in DSG-26900.
  - 4. The app never reads a block's own settings or its labels aloud as if they were text, on the rule in DSG-26900.
  - 5. A block with no words is skipped with a short pause, on the rule in DSG-26900.
  - 6. The app never reads the page's own comments aloud, on the rule in DSG-26904.
  - 7. A user who stops the reading mid block hears the next block start at its first word when they start again, on the rule in DSG-26900.
- **Data:** the page's own blocks and their text.
- **API and events:** none.
- **UI:** the page; states: reading aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for the page's own reading order.
- **Dependencies:** DSG-11600.
- **Acceptance:**
  - [ ] Order followed.
  - [ ] Hidden blocks skipped.
  - [ ] Start at a block works.
  - [ ] No labels read.
  - [ ] Restart at the block's first word.
- **Test plan:** unit (reading order), manual script (read a page aloud and follow the block list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds the page's own reading order at commit 37105ab and no rule covers reading a page aloud.
- **Arabic and RTL:** A block in either direction is read in its own direction, and the phone's own voice switches with the block's language.

### DSG-26901 A block the phone cannot read aloud

- **Parent / sub-features:** child of DSG-26900, children DSG-26901.1 (the unreadable), DSG-26901.2 (the user), DSG-26901.3 (limits)
- **What it does:** Says plainly which blocks the phone's own voice cannot read, and never reads a substitute the user did not write.
- **Rules and edge cases:**
  - 1. A block whose text the phone cannot read is named in a short list, on the rule in DSG-26900.
  - 2. The app never reads a substitute sentence the user did not write, on the rule in DSG-26904.
  - 3. A user who hears the list can jump to each block in turn, on the rule in DSG-26901.
  - 4. The app never counts an unreadable block as read, on the rule in DSG-26901.
  - 5. A block that holds a picture only is named as a picture with no words, on the rule in DSG-26901.
  - 6. The app never reads a picture's own file name aloud, on the rule in DSG-26904.
  - 7. A user who writes a description for the picture hears it on the next read, on the rule in DSG-26900.
- **Data:** the page's own blocks and their text.
- **API and events:** none.
- **UI:** the page; states: unreadable blocks.
- **Repo placement:** `packages/core/src/a11y.ts` for the page's own reading order.
- **Dependencies:** DSG-26900.
- **Acceptance:**
  - [ ] List of blocks.
  - [ ] Nothing substituted.
  - [ ] Jump works.
  - [ ] Picture named as a picture.
  - [ ] Description read next time.
- **Test plan:** unit (unreadable path), manual script (read a page with a picture block and a formula block aloud).
- **Sources:** our design.
- **Baseline:** no rule covers a block the phone cannot read aloud at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26902 Reading a page aloud while another app plays sound

- **Parent / sub-features:** child of DSG-26900, children DSG-26902.1 (the overlap), DSG-26902.2 (the user), DSG-26902.3 (limits)
- **What it does:** Keeps the reading audible when another app starts playing, and never stops that app on its own.
- **Rules and edge cases:**
  - 1. A reading that overlaps another app's sound stays the louder of the two, on the rule in DSG-26900.
  - 2. The app never pauses another app's own sound to be heard, on the rule in DSG-26904.
  - 3. A user who starts reading during a call hears nothing until the call ends, on the rule in DSG-26902.
  - 4. The app never reads over a call the phone is on, on the rule in DSG-26902.
  - 5. A user whose reading is interrupted by a call finds it stopped at the block it reached, on the rule in DSG-26900.
  - 6. The app never restarts the reading after a call on its own, on the rule in DSG-26904.
  - 7. A user who resumes after a call hears the page from the block it stopped at, on the rule in DSG-26902.
- **Data:** the page's own blocks and the reading position.
- **API and events:** none.
- **UI:** the page; states: another app playing, call.
- **Repo placement:** `packages/core/src/a11y.ts` for the page's own reading order.
- **Dependencies:** DSG-26900.
- **Acceptance:**
  - [ ] Reading audible.
  - [ ] Other app not stopped.
  - [ ] No reading over a call.
  - [ ] Position kept.
  - [ ] Resume from the block.
- **Test plan:** unit (overlap path), manual script (start reading and take a call).
- **Sources:** our design.
- **Baseline:** no rule covers reading a page aloud while another app plays sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26903 Reading a page aloud in the guest view

- **Parent / sub-features:** child of DSG-26900, children DSG-26903.1 (the guest), DSG-26903.2 (the user), DSG-26903.3 (limits)
- **What it does:** Reads a page aloud in the guest view with the same order the owner sees, and never reads what the guest view hides.
- **Rules and edge cases:**
  - 1. A guest reads a page aloud in the page's own order, on the rule in DSG-6200.
  - 2. The app never reads a block the guest view hides, on the rule in DSG-26904.
  - 3. A guest who reads a page with a picture and no description hears the picture named, on the rule in DSG-26901.
  - 4. The app never reads the owner's own notes aloud to a guest, on the rule in DSG-26903.
  - 5. A guest who reads a page whose text mixes two directions hears each block in its own direction, on the rule in DSG-26903.
  - 6. The app never reads a page aloud for a guest who cannot open it, on the rule in DSG-26904.
  - 7. A guest who reads a page and then signs in hears the same order, on the rule in DSG-26900.
- **Data:** the page's own blocks as the guest sees them.
- **API and events:** none.
- **UI:** the guest view; states: reading aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for the page's own reading order.
- **Dependencies:** DSG-26900.
- **Acceptance:**
  - [ ] Same order.
  - [ ] Hidden blocks skipped.
  - [ ] Picture named.
  - [ ] Notes not read.
  - [ ] Same order after signing in.
- **Test plan:** unit (guest path), manual script (read a shared page aloud as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers reading a page aloud in the guest view at commit 37105ab.
- **Arabic and RTL:** This entry is the mixed direction case itself: each block is read in its own direction for a guest too.

### DSG-26904 What reading aloud never changes

- **Parent / sub-features:** child of DSG-26900, children DSG-26904.1 (the limits), DSG-26904.2 (the user), DSG-26904.3 (limits)
- **What it does:** Keeps reading aloud a way to hear a page, and never a change to the page, the phone's own voice settings, or the user's own record.
- **Rules and edge cases:**
  - 1. Reading aloud never changes the page's own blocks or their order, on the rule in DSG-6200.
  - 2. Reading aloud never changes the phone's own voice or speed settings, on the rule in DSG-26900.
  - 3. Reading aloud never changes a block's own text or its description, on the rule in DSG-26904.
  - 4. Reading aloud never changes the page's own history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. Reading aloud never changes another app's own sound, on the rule in DSG-26902.
  - 6. Reading aloud never changes what a guest can open, on the rule in DSG-26903.
  - 7. Reading aloud never changes the accessibility check's own result, on the rule in DSG-11600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any reading.
- **Repo placement:** `packages/core/src/a11y.ts` for the page's own reading order.
- **Dependencies:** DSG-26900.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Voice settings kept.
  - [ ] Text kept.
  - [ ] History kept.
  - [ ] Check result kept.
- **Test plan:** unit (no stored change), manual script (read a page aloud and compare the page and the check panel).
- **Sources:** our design.
- **Baseline:** no rule covers what reading aloud never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
