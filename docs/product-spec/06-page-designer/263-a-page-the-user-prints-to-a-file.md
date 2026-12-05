# 06.263 Page designer: a page the user prints to a file

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. One print layout rule per page is DSG-2800, a printed page is DSG-20104, and pages are read through `packages/db/src/repos/canvas.ts`.

### DSG-26300 A page the user prints to a file

- **Parent / sub-features:** child of DSG-20104, children DSG-26300.1 (the file), DSG-26300.2 (the user), DSG-26300.3 (limits)
- **What it does:** Saves a page as a file on the user's own device, and never sends the page anywhere else to make it.
- **Rules and edge cases:**
  - 1. A printed file holds the page's own blocks in the page's own order, on the rule in DSG-20104.
  - 2. The app never sends the page off the device to make a file, on the rule in DSG-26304.
  - 3. A user who prints a page to a file sees it saved where they chose, on the rule in DSG-26301.
  - 4. The app never changes the page's own blocks through a print, on the rule in DSG-9200.
  - 5. A page printed to a file follows the page's own layout rule, on the rule in DSG-2800.
  - 6. The app never counts a print as a change to the page, on the rule in DSG-4300.
  - 7. A user who prints a page with a private note gets no note in the file, on the rule in DSG-25902.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: printed to a file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-20104.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Nothing sent away.
  - [ ] Saved where chosen.
  - [ ] Page untouched.
  - [ ] No notes in the file.
- **Test plan:** unit (print path), manual script (print a page to a file).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own blocks at commit 37105ab and no rule covers printing to a file.
- **Arabic and RTL:** The file follows the page's own direction.

### DSG-26301 A file whose name the user picks

- **Parent / sub-features:** child of DSG-26300, children DSG-26301.1 (the name), DSG-26301.2 (the user), DSG-26301.3 (limits)
- **What it does:** Saves a page under the name the user chooses and never under a name the app invents for them.
- **Rules and edge cases:**
  - 1. A user picks the file's own name before it is saved, on the rule in DSG-26300.
  - 2. The app never saves a file under a name the user did not see, on the rule in DSG-26304.
  - 3. A user who keeps the name the app offers gets that name, on the rule in DSG-26301.
  - 4. The app never changes the page's own title when a file is named, on the rule in DSG-25200.
  - 5. A user who saves two files with one name is asked before the second replaces the first, on the rule in DSG-26301.
  - 6. The app never puts the page's own link in the file's name, on the rule in DSG-26300.
  - 7. A saved file's own name stays on the user's device after the app closes, on the rule in DSG-26304.
- **Data:** the page's own blocks and the file's own name.
- **API and events:** none.
- **UI:** the page; states: naming the file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26300.
- **Acceptance:**
  - [ ] Name chosen.
  - [ ] Nothing hidden.
  - [ ] Offered name usable.
  - [ ] Title unchanged.
  - [ ] Replace asked.
- **Test plan:** unit (name path), manual script (print a page and name the file).
- **Sources:** our design.
- **Baseline:** no rule covers a file whose name the user picks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26302 A file a guest makes from a shared page

- **Parent / sub-features:** child of DSG-26300, children DSG-26302.1 (the guest), DSG-26302.2 (the user), DSG-26302.3 (limits)
- **What it does:** Lets a guest save a file from a page they may read, and never more than the page shows them.
- **Rules and edge cases:**
  - 1. A guest saves a file of the page they can read, on the rule in DSG-21503.
  - 2. The app never puts a block a guest cannot see in their file, on the rule in DSG-26304.
  - 3. A user who checks a guest view sees the file a guest would get, on the rule in DSG-21304.
  - 4. The app never counts a guest's own file as a share by the user, on the rule in DSG-26302.
  - 5. A guest who saves a file from a page with a note gets no note in it, on the rule in DSG-25902.
  - 6. The app never puts the page's own editor links in a guest's file.
  - 7. A guest link that expired makes no file at all, on the rule in DSG-18100.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: guest file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26300.
- **Acceptance:**
  - [ ] Guest's own view saved.
  - [ ] Hidden blocks left out.
  - [ ] Same as the preview.
  - [ ] No notes.
  - [ ] Expired makes nothing.
- **Test plan:** unit (guest path), manual script (save a file from a shared page).
- **Sources:** our design.
- **Baseline:** no rule covers a file a guest makes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26303 A file made while a block did not load

- **Parent / sub-features:** child of DSG-26300, children DSG-26303.1 (the missing), DSG-26303.2 (the user), DSG-26303.3 (limits)
- **What it does:** Tells a user when a block's own image did not load before a print, and never makes a file that hides the gap.
- **Rules and edge cases:**
  - 1. A block whose own image did not load shows a plain line in the file, on the rule in DSG-26203.
  - 2. The app never leaves the block out of the file without a line, on the rule in DSG-26304.
  - 3. A user who prints while an image loads is asked to wait or to print with the line, on the rule in DSG-26303.
  - 4. The app never makes a file with a blank space where an image should be, on the rule in DSG-26203.
  - 5. A page whose own blocks all loaded prints with no line, on the rule in DSG-20104.
  - 6. The app never retries a failed image after the file is made.
  - 7. A user who prints again after the image loaded gets it in the file, on the rule in DSG-26300.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: printing with a gap.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26300.
- **Acceptance:**
  - [ ] Line in the file.
  - [ ] Block not dropped.
  - [ ] Choice offered.
  - [ ] No blank space.
  - [ ] Retry gets the image.
- **Test plan:** unit (missing image path), manual script (print while an image is blocked).
- **Sources:** our design.
- **Baseline:** no rule covers a file made while a block did not load at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26304 What a file never changes

- **Parent / sub-features:** child of DSG-26300, children DSG-26304.1 (the limits), DSG-26304.2 (the user), DSG-26304.3 (limits)
- **What it does:** Keeps a printed file a copy on the user's own device, and never a change to the page, its share, or the user's own record.
- **Rules and edge cases:**
  - 1. A file never changes the page's own blocks, on the rule in DSG-9200.
  - 2. A file never changes the page's own share settings, on the rule in DSG-18100.
  - 3. A file never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A file never changes what a guest reads, on the rule in DSG-26302.
  - 5. A file never changes the page's own history, on the rule in DSG-4300.
  - 6. A file never changes another page of the user's, on the rule in DSG-26300.
  - 7. A file never changes a block's own image or note, on the rule in DSG-26200.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any print.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-26300.
- **Acceptance:**
  - [ ] Page untouched.
  - [ ] Share settings kept.
  - [ ] Count unchanged.
  - [ ] Guest view unchanged.
  - [ ] Other pages untouched.
- **Test plan:** unit (no stored change), manual script (print a page and read it after).
- **Sources:** our design.
- **Baseline:** no rule covers what a file never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
