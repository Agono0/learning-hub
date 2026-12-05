# 06.196 Page designer: the name a guest sees

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's name is stored with the page in `packages/db/src/repos/canvas.ts`. The access states are DSG-4200 and the guest view is DSG-4800.

### DSG-19600 The page's name in a guest's view

- **Parent / sub-features:** child of DSG-4200, children DSG-19600.1 (the name), DSG-19600.2 (the guest), DSG-19600.3 (limits)
- **What it does:** Shows a guest the name the page's owner gave it, and never a name the app made up for the guest's visit.
- **Rules and edge cases:**
  - 1. A guest sees the page's own name exactly as its owner wrote it, including a name in another script.
  - 2. The app never adds the owner's name, the board's name or a date to the page's name for a guest.
  - 3. A page with no name shows the guest a plain label and the app never shows the guest an empty heading.
  - 4. The app keeps the name in the guest's own reading direction and never mirrors the characters themselves.
  - 5. A guest who is also signed in sees the same name as a guest who is not.
  - 6. The name a guest sees is never longer than the name the owner wrote, and the app never shortens it.
  - 7. The app never shows a guest the name of a page they may not open, on the rule in DSG-18100.
- **Data:** the page's name.
- **API and events:** none.
- **UI:** the guest view's heading; states: named, unnamed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page record.
- **Dependencies:** DSG-4200, DSG-4800.
- **Acceptance:**
  - [ ] Owner's name shown.
  - [ ] Nothing added.
  - [ ] Unnamed page labelled.
  - [ ] Direction kept.
  - [ ] No name for a closed page.
- **Test plan:** unit (guest heading text), manual script (open a guest link to a page with an Arabic name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page record at commit 37105ab and no rule covers the name a guest sees.
- **Arabic and RTL:** The heading follows the guest's own direction and the name keeps its characters.

### DSG-19601 A page renamed while a guest holds the link

- **Parent / sub-features:** child of DSG-19600, children DSG-19601.1 (the rename), DSG-19601.2 (the link), DSG-19601.3 (limits)
- **What it does:** Keeps a guest's link working after the owner renames the page, and shows the guest the new name on their next load.
- **Rules and edge cases:**
  - 1. Renaming a page never breaks a guest link that was shared before the rename.
  - 2. A guest who reloads after the rename sees the new name and the app never keeps the old name on their screen.
  - 3. The app never tells the guest that the page was renamed, and never shows the old name beside the new one.
  - 4. A guest who copied the page's name before the rename keeps what they copied and the app never edits their copy.
  - 5. The rename is one step the owner can undo, and the app restores the old name for the guest too.
  - 6. A page renamed twice before a guest reloads shows only the last name.
  - 7. The app keeps the page's own history of names, on the rule in DSG-2200, and never shows that history to a guest.
- **Data:** the page's name and the name it had before.
- **API and events:** none.
- **UI:** the guest view; states: before the rename, after.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page record; guest link handling in `apps/web/src/lib/query-keys.ts`.
- **Dependencies:** DSG-19600, DSG-2200.
- **Acceptance:**
  - [ ] Link still works.
  - [ ] New name on reload.
  - [ ] No notice.
  - [ ] Undo restores.
  - [ ] History hidden.
- **Test plan:** unit (guest link after a rename), manual script (rename a page and reload a guest link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename behind a guest link at commit 37105ab; the page record is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The new name draws in the guest's own direction like the old one.

### DSG-19602 The name a page's own link carries

- **Parent / sub-features:** child of DSG-19600, children DSG-19602.1 (the link), DSG-19602.2 (the reader), DSG-19602.3 (limits)
- **What it does:** Builds a page's link from a short form of its name, and keeps that link stable when the name changes.
- **Rules and edge cases:**
  - 1. The link's short form is made once, when the page is first shared, and the app never rebuilds it on a rename.
  - 2. A name in a script the link cannot carry gives the page a plain link and the app never drops the page's name from the page itself.
  - 3. Two pages whose names make the same short form get different links and the app never hands one page's link to another.
  - 4. The app never puts the page's full name in the link when the name holds a person's name or an address.
  - 5. A page that was never shared has no link and the app never builds one in the background.
  - 6. The link a reader copies carries the page's name as a label and the app never puts the owner's account in it.
  - 7. A page moved to another board keeps its link, on the rule in DSG-18400.
- **Data:** the page's link short form.
- **API and events:** none.
- **UI:** the share control; states: no link yet, link made.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page record.
- **Dependencies:** DSG-19600, DSG-18400.
- **Acceptance:**
  - [ ] Short form made once.
  - [ ] Unusual script handled.
  - [ ] No two pages share a link.
  - [ ] No full name in a link.
  - [ ] Move keeps the link.
- **Test plan:** unit (short form from two names), manual script (share a page, rename it, open the old link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page's link short form at commit 37105ab; the page record is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** A Latin link sits inside a right to left line without moving the text around it.

### DSG-19603 A page whose name a guest searches for

- **Parent / sub-features:** child of DSG-19600, children DSG-19603.1 (the search), DSG-19603.2 (the guest), DSG-19603.3 (limits)
- **What it does:** Lets a guest who holds more than one page link find a page by the name they were told, and never by a name they were not.
- **Rules and edge cases:**
  - 1. A guest who searches a name finds only pages their links open and the app never lists a page they cannot open.
  - 2. The search matches the name the owner wrote and the app never matches the link's short form.
  - 3. A guest who types part of a name sees the pages whose names hold it and the app never shows a page for a near miss.
  - 4. The app never shows a guest how many pages exist that they cannot open.
  - 5. A name in another script is found by the characters the guest types and the app never needs a Latin spelling.
  - 6. The search shows the page's name and the app never shows the board or the owner beside it.
  - 7. When the owner renames a page, the guest's next search finds it by the new name and the app never finds it by the old one.
- **Data:** none kept.
- **API and events:** none.
- **UI:** the guest's search field; states: match, no match.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for page names.
- **Dependencies:** DSG-19600, DSG-19601.
- **Acceptance:**
  - [ ] Only open pages found.
  - [ ] Name matched.
  - [ ] Partial match works.
  - [ ] No count leaked.
  - [ ] Rename found.
- **Test plan:** unit (guest search filter), manual script (search a page name as a guest with two links).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest searching page names at commit 37105ab.
- **Arabic and RTL:** The search field follows the guest's own direction and matches the name as written.

### DSG-19604 The name a page has before its owner gives it one

- **Parent / sub-features:** child of DSG-19600, children DSG-19604.1 (the label), DSG-19604.2 (the guest), DSG-19604.3 (limits)
- **What it does:** Gives an unnamed page a plain label in the owner's editor and a plain heading for a guest, without inventing a name that looks like the owner's.
- **Rules and edge cases:**
  - 1. A page with no name shows the label the app already uses for an untitled page and the app never writes that label into the page's record.
  - 2. A guest sees a plain heading for an unnamed page and the app never shows the editor's label to a guest.
  - 3. The app never uses a date, a block's text or the owner's name as a stand-in for the page's name.
  - 4. A page whose owner clears its name goes back to the plain label and the app never keeps the old name in the link's label.
  - 5. The plain label is drawn in the reader's own language and the app never shows it in another.
  - 6. A page with a name that is only spaces counts as unnamed and the app never shows a blank heading.
  - 7. A guest who prints an unnamed page prints the plain heading, on the rule in DSG-19503.
- **Data:** none.
- **API and events:** none.
- **UI:** the editor's heading and the guest's heading; states: named, unnamed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the page record.
- **Dependencies:** DSG-19600.
- **Acceptance:**
  - [ ] Plain label in the editor.
  - [ ] Plain heading for a guest.
  - [ ] Nothing invented.
  - [ ] Cleared name reverts.
  - [ ] Spaces count as unnamed.
- **Test plan:** unit (unnamed page label), manual script (clear a page's name and open a guest link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an unnamed page's label at commit 37105ab; the page record is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The plain label is drawn in the reader's own direction and language.
