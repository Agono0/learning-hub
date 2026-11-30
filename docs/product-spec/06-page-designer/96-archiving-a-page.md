# 06.96 Page designer: putting a page away

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. Deleting a page is DSG-6200; the page list is DSG-6000. This covers a page a user keeps but no longer works in.

### DSG-9600 Archiving a page

- **Parent / sub-features:** child of DSG-6000, children DSG-9600.1 (the action), DSG-9600.2 (where it goes), DSG-9600.3 (limits)
- **What it does:** Takes a page out of the list a user works from without deleting it or its blocks.
- **Rules and edge cases:**
  - 1. Archiving a page leaves every block, its words and its history as they were, and only changes where the page is listed.
  - 2. An archived page leaves the main page list and appears in one archived list, sorted by the day it was archived.
  - 3. A link to an archived page still opens it, and the page draws with one line saying it is archived.
  - 4. Archiving is one undo step and is never offered as a delete, so the two actions stand apart in the menu.
  - 5. The app never archives a page on its own for being unused, and it never asks whether to archive a page.
  - 6. An archived page stays searchable by name in the archived list and nowhere else.
  - 7. Where a page is archived while another person is reading it, their copy keeps drawing until they leave.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page menu, the page list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Blocks untouched.
  - [ ] Leaves the main list.
  - [ ] Links still open it.
  - [ ] Separate from delete.
  - [ ] One undo step.
- **Test plan:** unit (archive and read the blocks back), check the page list and the archived list.
- **Sources:** our design.
- **Baseline:** `[ ]` no archived state exists; the page menu holds open and delete only.
- **Arabic and RTL:** Both lists are translated.

### DSG-9601 An archived page inside a collection

- **Parent / sub-features:** child of DSG-9600, children DSG-9601.1 (collection), DSG-9601.2 (shared page), DSG-9601.3 (limits)
- **What it does:** Decides what happens to a page's place in a collection and to the people it was shared with.
- **Rules and edge cases:**
  - 1. Archiving a page leaves its place in a collection as it was, and the collection shows the page with a line saying it is archived.
  - 2. A person the page was shared with keeps their access, and the page shows them the archived line rather than an error.
  - 3. The app never unshares a page because it was archived, since a reader may still need it.
  - 4. A collection whose only page is archived stays in the list and shows that one page.
  - 5. Archiving a collection archives nothing inside it, and each page is archived on its own.
  - 6. Where a page is archived and then edited, the edit lands as any edit does and the page stays archived.
  - 7. The app never tells the people a page was shared with that it was archived.
- **Data:** pages, collections, shares.
- **API and events:** none.
- **UI:** the collection view, the shared page.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-9600.
- **Acceptance:**
  - [ ] Collection place kept.
  - [ ] Shares kept.
  - [ ] No unsharing.
  - [ ] Collection not cascaded.
  - [ ] No notice to readers.
- **Test plan:** unit (archive a shared page), check the reader's view.
- **Sources:** our design.
- **Baseline:** `[ ]` no archived state and no collection cascade rule.
- **Arabic and RTL:** Direction independent.

### DSG-9602 Bringing a page back

- **Parent / sub-features:** child of DSG-9600, children DSG-9602.1 (restore), DSG-9602.2 (position), DSG-9602.3 (limits)
- **What it does:** Puts an archived page back in the main list where it was, in one action.
- **Rules and edge cases:**
  - 1. Restoring a page returns it to the main list at the place it held before archiving, not at the top.
  - 2. A restored page keeps its blocks, its place in a collection and its shares, and the archived line goes away.
  - 3. Restoring is one undo step and puts the page back in the archived list if undone.
  - 4. The app never restores a page on the user's behalf, and it never suggests restoring a page the user archived.
  - 5. Where the place a page held is now taken, the page returns to the end of the list and the app says nothing about the move.
  - 6. A page archived and restored twice carries one archived day, the latest, in its record.
  - 7. Restoring a page that was deleted in the meantime is refused with one line.
- **Data:** pages.
- **API and events:** none.
- **UI:** the archived list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-9600.
- **Acceptance:**
  - [ ] Returns to its place.
  - [ ] Blocks, collection and shares kept.
  - [ ] One undo step.
  - [ ] No automatic restore.
  - [ ] Deleted page refused.
- **Test plan:** unit (archive, restore, compare order and blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` no archived state to restore from.
- **Arabic and RTL:** Direction independent.

### DSG-9603 Searching the archived list

- **Parent / sub-features:** child of DSG-9600, children DSG-9603.1 (search), DSG-9603.2 (empty), DSG-9603.3 (limits)
- **What it does:** Finds a page a user put away months ago without leaving the archived list.
- **Rules and edge cases:**
  - 1. The archived list searches page names as the main list does, and never searches the words inside archived pages.
  - 2. The list shows the day each page was archived beside its name, so a user can tell two pages of the same name apart.
  - 3. Where the search finds nothing, the list says so in one line and keeps the search box as it was.
  - 4. The app never includes archived pages in the main list's search, so a user does not meet a page they put away.
  - 5. The archived list is sorted by the archive day, newest first, and the app never re-sorts it by name.
  - 6. A page archived today shows today's day, and the app uses the device's day rather than a fixed zone.
  - 7. The list never shows a count of archived pages on the main screen.
- **Data:** pages.
- **API and events:** none.
- **UI:** the archived list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-9600.
- **Acceptance:**
  - [ ] Names only.
  - [ ] Archive day shown.
  - [ ] One line when empty.
  - [ ] Not in main search.
  - [ ] Newest first.
- **Test plan:** unit (search in the archived list), check the main search excludes archived pages.
- **Sources:** our design.
- **Baseline:** `[ ]` no archived list exists.
- **Arabic and RTL:** Days are written in the reader's locale and the list mirrors.

### DSG-9604 What archiving does not promise

- **Parent / sub-features:** child of DSG-9600, children DSG-9604.1 (no space saved), DSG-9604.2 (no deletion), DSG-9604.3 (limits)
- **What it does:** Keeps archiving from reading as a delete or as a way to free space.
- **Rules and edge cases:**
  - 1. No copy says archiving saves space, since an archived page and its blocks are kept whole.
  - 2. The menu never places archive and delete next to each other without a gap, so a user cannot pick the wrong one by a slip.
  - 3. The app never deletes an archived page on a timer and keeps no rule that removes pages after a period.
  - 4. A user cannot archive a page they can only read, and the action is absent rather than refused after a press.
  - 5. No copy calls an archived page hidden, since a link still opens it and the people it was shared with still read it.
  - 6. The app never archives a block inside a page, and archiving works on whole pages only.
  - 7. The help states in one sentence that archiving a page keeps everything and only moves it in the list.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9600.
- **Acceptance:**
  - [ ] No space claim.
  - [ ] Archive and delete kept apart.
  - [ ] No timed deletion.
  - [ ] No action on a read-only page.
  - [ ] Behaviour stated.
- **Test plan:** copy review, menu spacing check, check the action is absent on a read-only page.
- **Sources:** our design.
- **Baseline:** `[ ]` no archived state exists.
- **Arabic and RTL:** The sentence is translated.
