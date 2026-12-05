# 06.187 Page designer: a person who may comment but not edit

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The three access states are DSG-4200 and comment threads on blocks are DSG-2100. Access is read through `packages/db/src/repos/canvas.ts`.

### DSG-18700 A person who may comment but not edit

- **Parent / sub-features:** child of DSG-4200, children DSG-18700.1 (the person), DSG-18700.2 (the page), DSG-18700.3 (limits)
- **What it does:** Keeps a commenter's own words in place while the page's text stays as its owner wrote it.
- **Rules and edge cases:**
  - 1. A person who may comment sees the page's text and a way to comment on a block and the app never shows them an editing control.
  - 2. The app keeps their comment on the block they chose, on the rule in DSG-2100.
  - 3. The app never changes the page's text for a comment.
  - 4. The app never shows a line saying they may not edit.
  - 5. The app keeps their own comments editable by them and by no one else.
  - 6. The app keeps the page's own history free of comments, on the rule in DSG-18002.
  - 7. A commenter whose access ends cannot comment again and the app keeps their earlier comments readable.
- **Data:** the page's own access list.
- **API and events:** none.
- **UI:** the page screen; states: comment only.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-4200, DSG-2100, DSG-18002.
- **Acceptance:**
  - [ ] No edit control.
  - [ ] Comment lands on its block.
  - [ ] Text unchanged.
  - [ ] Own comment editable.
  - [ ] Earlier comments kept after access ends.
- **Test plan:** unit (access state), manual script (open a page as a commenter and try to type in a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's access list at commit 37105ab and no rule covers comment only access.
- **Arabic and RTL:** The page keeps its own direction for a commenter too.

### DSG-18701 A commenter who tries to change the page's text

- **Parent / sub-features:** child of DSG-18700, children DSG-18701.1 (the attempt), DSG-18701.2 (the text), DSG-18701.3 (limits)
- **What it does:** Keeps a commenter's typed change from reaching the page at all.
- **Rules and edge cases:**
  - 1. A commenter who types in a block finds the page's text unchanged and the app never saves their change.
  - 2. The app never turns their typed text into a comment on its own.
  - 3. The app keeps their typed text nowhere and the app never shows it again.
  - 4. The app never shows a line about a refused change.
  - 5. The app keeps the page's own history free of the attempt.
  - 6. The app keeps the block's own text as the owner wrote it.
  - 7. A commenter who pastes text into a block finds nothing changed either.
- **Data:** none.
- **API and events:** none.
- **UI:** the page screen; states: attempt refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18700.
- **Acceptance:**
  - [ ] Text unchanged.
  - [ ] No comment made.
  - [ ] Typed text not kept.
  - [ ] No line shown.
  - [ ] Paste refused too.
- **Test plan:** unit (write refused), manual script (type into a block as a commenter).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a commenter typing in a block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18702 A commenter and a block that holds a table

- **Parent / sub-features:** child of DSG-18700, children DSG-18702.1 (the table), DSG-18702.2 (the comment), DSG-18702.3 (limits)
- **What it does:** Keeps a comment on a table's cell from changing the cell.
- **Rules and edge cases:**
  - 1. A commenter who comments on a cell leaves the cell's own text unchanged, on the rule in DSG-17603.
  - 2. The app keeps the comment on that cell and shows it where the cell is.
  - 3. The app never adds a row or a column for a comment.
  - 4. The app never shows a line about a table.
  - 5. The app keeps the table's own order for the commenter.
  - 6. The app keeps a comment on a cell readable after the cell's text changes.
  - 7. A commenter who comments on a whole table keeps the comment on the block's frame.
- **Data:** the comment and the cell.
- **API and events:** none.
- **UI:** the table block; states: comment on a cell.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18700, DSG-17603.
- **Acceptance:**
  - [ ] Cell text unchanged.
  - [ ] Comment on its cell.
  - [ ] No row added.
  - [ ] Comment readable after an edit.
  - [ ] Table order kept.
- **Test plan:** unit (comment on a cell), manual script (comment on a cell as a commenter).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a commenter on a table at commit 37105ab.
- **Arabic and RTL:** The comment follows the cell's direction.

### DSG-18703 A commenter whose access is raised to edit

- **Parent / sub-features:** child of DSG-18700, children DSG-18703.1 (the raise), DSG-18703.2 (the page), DSG-18703.3 (limits)
- **What it does:** Keeps a page's own text right when a commenter is given editing.
- **Rules and edge cases:**
  - 1. A commenter given editing sees the editing controls on the next load and the app never shows them partway through a comment.
  - 2. The app keeps their earlier comments as they were.
  - 3. The app keeps the page's own text as it stood.
  - 4. The app never raises access for anyone else at the same time.
  - 5. The app never shows a line about new access.
  - 6. The app records their first change in the page's history, on the rule in DSG-2200.
  - 7. Access raised and lowered again leaves their comments readable.
- **Data:** the page's own access list.
- **API and events:** none.
- **UI:** the page screen; states: raised.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18700, DSG-2200.
- **Acceptance:**
  - [ ] Controls on the next load.
  - [ ] Earlier comments kept.
  - [ ] Text unchanged.
  - [ ] Only that person raised.
  - [ ] First change in the history.
- **Test plan:** unit (access raise), manual script (raise a commenter to editor and reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a commenter raised to edit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18704 What a commenter never gets

- **Parent / sub-features:** child of DSG-18700, children DSG-18704.1 (no edit), DSG-18704.2 (no report), DSG-18704.3 (limits)
- **What it does:** Keeps a commenter from editing, exporting or seeing more of the page than their access allows.
- **Rules and edge cases:**
  - 1. A commenter never gets an editing control, a keyboard shortcut for editing or an undo of the page's text.
  - 2. The app never lets a commenter export the page, on the rule in DSG-17803.
  - 3. The app never shows a commenter a block their access does not cover.
  - 4. The app never reports to the owner which commenters opened the page.
  - 5. The app never raises a commenter's access on its own.
  - 6. The app never counts a commenter's comment as an edit of the page, on the rule in DSG-18002.
  - 7. The help states in one sentence that a commenter can comment and not change the text.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18700, DSG-17803, DSG-18002.
- **Acceptance:**
  - [ ] No edit control.
  - [ ] No export.
  - [ ] Only covered blocks shown.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a page as a commenter and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a commenter may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
