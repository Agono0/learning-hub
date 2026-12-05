# 06.49 Page designer: limits on boards and pages

Repo checked at commit 004f0399. Template: `../00-entry-template.md`. Baseline read from the board and page creation code plus `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. The per page block limit is DSG-4100; this covers counts of pages and boards.

### DSG-4900 How many pages a board holds

- **Parent / sub-features:** child of DSG-4100, children DSG-4900.1 (limit), DSG-4900.2 (message), DSG-4900.3 (limits)
- **What it does:** Sets a page count limit per board, so a board stays a workspace rather than an unbounded archive.
- **Rules and edge cases:**
  - 1. A board holds at most 200 pages, and the count is shown in the board settings.
  - 2. Creating page 201 is refused with one line naming the limit and the current count.
  - 3. Archiving a page frees its slot, so a full board can take a new page after an archive (DSG-3600).
  - 4. Duplicating a page at the limit is refused, and no partial page is created.
  - 5. The limit counts live pages and excludes archived ones, and the settings show both numbers.
  - 6. A board already over the limit, if one is ever imported, opens read only for page creation until pages are archived.
  - 7. A test asserts no path creates a 201st live page.
- **Data:** page counts per board.
- **API and events:** none.
- **UI:** a count line in board settings.
- **Repo placement:** board, page creation.
- **Dependencies:** DSG-4100, DSG-3600.
- **Acceptance:**
  - [ ] 200 live pages per board.
  - [ ] Refusal names limit and count.
  - [ ] Archiving frees a slot.
  - [ ] Live and archived counts both shown.
- **Test plan:** unit (limit paths), integration (archive then create).
- **Sources:** our design.
- **Baseline:** `[ ]` no page count limit.
- **Arabic and RTL:** Counts use locale digits; the line mirrors.

### DSG-4901 How many boards a user has

- **Parent / sub-features:** child of DSG-4900, children DSG-4901.1 (limit), DSG-4901.2 (message), DSG-4901.3 (limits)
- **What it does:** Caps the number of boards so the app's own data stays within what it can sync and back up on a phone.
- **Rules and edge cases:**
  - 1. An account holds at most 20 boards, and the count is shown on the board list.
  - 2. Creating board 21 is refused with one line naming the limit, and the refusal is the same on every platform.
  - 3. Deleting a board frees its slot after the 30 day window for deleted pages does not apply, since a board deletion is immediate with one confirmation.
  - 4. A board created from a shared page counts toward the limit (DSG-4904).
  - 5. The limit is per account, not per device, so a second device does not add headroom.
  - 6. No copy offers a higher limit or a way to buy one.
  - 7. A test asserts the limit applies on a second device.
- **Data:** board counts per account.
- **API and events:** none.
- **UI:** a count line on the board list.
- **Repo placement:** board, account.
- **Dependencies:** DSG-4900.
- **Acceptance:**
  - [ ] 20 boards per account.
  - [ ] Same refusal on every platform.
  - [ ] Deletion frees a slot.
  - [ ] Per account, not per device.
- **Test plan:** unit (limit), integration (two device fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no board limit.
- **Arabic and RTL:** The count line is translated.

### DSG-4902 What happens at the limit

- **Parent / sub-features:** child of DSG-4900, children DSG-4902.1 (state), DSG-4902.2 (actions), DSG-4902.3 (limits)
- **What it does:** Keeps a full board usable, since the only blocked action is making another page.
- **Rules and edge cases:**
  - 1. At the limit, every existing page opens, edits, shares and exports normally.
  - 2. The create action stays visible and explains the limit when used, rather than being hidden or disabled.
  - 3. The refusal offers one action: open the archived pages list.
  - 4. Nothing is deleted automatically to make room, at any limit.
  - 5. A full board's share and export actions are unaffected, and no copy warns about the limit there.
  - 6. The limit is stated once in board settings and not repeated as a banner.
  - 7. A test asserts editing and sharing work at the limit.
- **Data:** limit state.
- **API and events:** none.
- **UI:** a refusal with one action.
- **Repo placement:** board.
- **Dependencies:** DSG-4900.
- **Acceptance:**
  - [ ] Everything except creating works.
  - [ ] Create visible, explains the limit.
  - [ ] One action to archived pages.
  - [ ] Nothing auto deleted.
- **Test plan:** integration (full board fixture), unit (no deletion path).
- **Sources:** our design.
- **Baseline:** `[ ]` no limit state handling.
- **Arabic and RTL:** The refusal is translated.

### DSG-4903 Counting pages the user cannot see

- **Parent / sub-features:** child of DSG-4900, children DSG-4903.1 (hidden pages), DSG-4903.2 (reported), DSG-4903.3 (limits)
- **What it does:** Decides whether a page the user cannot reach counts toward the limit, since a hidden page taking a slot is a bad surprise.
- **Rules and edge cases:**
  - 1. A page the user can open counts, including one with no title and one never visited.
  - 2. An archived page does not count (DSG-4900 rule 3).
  - 3. A page in the deleted list does not count, since it is scheduled for removal (DSG-4303).
  - 4. A page created by an installed block or template counts once it exists, and the creation states the new count.
  - 5. The settings show the count broken into live, archived and deleted, so a mismatch is explainable.
  - 6. No page counts twice, and a duplicated page adds one to the live count.
  - 7. A test asserts the three counts add up to the total stored pages.
- **Data:** counts by state.
- **API and events:** none.
- **UI:** a three part count in board settings.
- **Repo placement:** board, page save.
- **Dependencies:** DSG-4900, DSG-4303.
- **Acceptance:**
  - [ ] Live counts, archived and deleted do not.
  - [ ] Counts broken into three parts.
  - [ ] No double counting.
  - [ ] Creation states the new count.
- **Test plan:** unit (count arithmetic), integration (delete and restore a page).
- **Sources:** our design.
- **Baseline:** `[ ]` no count breakdown.
- **Arabic and RTL:** Counts use locale digits.

### DSG-4904 A board made from a shared page

- **Parent / sub-features:** child of DSG-4900, children DSG-4904.1 (creation), DSG-4904.2 (contents), DSG-4904.3 (limits)
- **What it does:** Handles the case where someone opens a shared page and wants to keep it, which creates a board of their own.
- **Rules and edge cases:**
  - 1. A guest view offers one action to keep the page, which creates a new board holding a copy of that page.
  - 2. The copy holds the page's blocks and static values and never the owner's bound data (DSG-3804).
  - 3. The copy is private to the person who kept it, and the owner is not told who kept it.
  - 4. The new board counts toward that person's board limit, and the action is refused at the limit with the reason.
  - 5. The copy is a snapshot and never updates when the owner changes the page.
  - 6. The guest view states that keeping a copy makes a snapshot, in one line before the action.
  - 7. A test asserts the copy contains no bound values and no link to the original.
- **Data:** kept page copies.
- **API and events:** none.
- **UI:** a keep action in the guest view.
- **Repo placement:** sharing, board.
- **Dependencies:** DSG-4901, DSG-2900.
- **Acceptance:**
  - [ ] One action creates a board with a copy.
  - [ ] Static values only.
  - [ ] Owner not told who kept it.
  - [ ] Snapshot stated before the action.
- **Test plan:** integration (guest keeps a page), unit (copy payload).
- **Sources:** our design.
- **Baseline:** `[ ]` no keep a copy action.
- **Arabic and RTL:** The action and line are translated; the copy keeps the page's direction.

### DSG-4905 What the limits do not promise

- **Parent / sub-features:** child of DSG-4900, children DSG-4905.1 (no expansion), DSG-4905.2 (wording), DSG-4905.3 (limits)
- **What it does:** Keeps the limits from reading as temporary or negotiable, and keeps the numbers out of marketing.
- **Rules and edge cases:**
  - 1. No copy says the limits are temporary, generous, unlimited for now or likely to grow.
  - 2. No copy offers a way to request a higher limit.
  - 3. The limits are stated as numbers in the settings, with no adjective attached.
  - 4. No copy compares the limits to another product's.
  - 5. No copy promises that data beyond a limit is preserved, since it cannot be created.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no settings string contains an adjective about the limits.
- **Data:** statement text.
- **API and events:** none.
- **UI:** the settings count lines.
- **Repo placement:** strings.
- **Dependencies:** DSG-4900.
- **Acceptance:**
  - [ ] No temporary or generous wording.
  - [ ] No request route.
  - [ ] Numbers with no adjective.
  - [ ] No comparison to another product.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Numbers use locale digits; the text is translated.
