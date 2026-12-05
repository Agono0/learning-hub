# 06.165 Page designer: who last edited a page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two people in one page are DSG-10200 and page ownership is DSG-3100. Edits are recorded through `packages/db/src/repos/canvas.ts`.

### DSG-16500 Who last edited a page

- **Parent / sub-features:** child of DSG-10200, children DSG-16500.1 (the line), DSG-16500.2 (the page), DSG-16500.3 (limits)
- **What it does:** Shows the page's last editor and when they saved, so two people know who is working.
- **Rules and edge cases:**
  - 1. The page shows one name and one time for its last edit and the app never lists every editor.
  - 2. The app shows the name only to people who can already open the page and the app never shows it to a guest, on the rule in DSG-2900.
  - 3. The app updates the line when another person saves and the app never leaves an older name.
  - 4. The app never shows a name for an edit made by the page's owner alone before the page was shared.
  - 5. The app never counts edits or shows how many a person made.
  - 6. The app never shows a line about who is editing right now, on the rule in DSG-7000.
  - 7. The app keeps the line out of the page's print and export.
- **Data:** pages.lastEditor and pages.updated_at.
- **API and events:** every save writes the editor and the time.
- **UI:** the page's header line; states: never edited, edited.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page header (path unknown at 37105ab).
- **Dependencies:** DSG-10200, DSG-3100, DSG-2900.
- **Acceptance:**
  - [ ] One name and one time.
  - [ ] Shown only to people who can open it.
  - [ ] Updated on another person's save.
  - [ ] Nothing counted.
  - [ ] Not in exports.
- **Test plan:** unit (last editor), manual script (edit a shared page as two people).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page row at commit 37105ab with no editor field.
- **Arabic and RTL:** The name follows the page's direction and the app never reorders a name written in another script.

### DSG-16501 A page edited by someone who has since left

- **Parent / sub-features:** child of DSG-16500, children DSG-16501.1 (the name), DSG-16501.2 (the page), DSG-16501.3 (limits)
- **What it does:** Keeps the line readable when the last editor no longer has access.
- **Rules and edge cases:**
  - 1. A page whose last editor lost access keeps their name and the app never blanks the line.
  - 2. The app never shows the person as still able to edit.
  - 3. The app keeps the time of their last save and the app never changes it.
  - 4. The app never offers to remove their name from the page.
  - 5. The app never shows a line about a person who left.
  - 6. The app keeps the line for a person whose account was deleted and shows the name as it was.
  - 7. The app never counts a departed editor in the page's people, on the rule in DSG-10700.
- **Data:** pages.lastEditor kept as a name and an id.
- **API and events:** none.
- **UI:** the page's header line; states: editor with access, editor without.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16500, DSG-10700.
- **Acceptance:**
  - [ ] Name kept.
  - [ ] Not shown as able to edit.
  - [ ] Time kept.
  - [ ] No line shown.
  - [ ] Not counted as a person.
- **Test plan:** unit (editor without access), manual script (remove a person from a page they edited).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a departed editor at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16502 A page edited by two people at once

- **Parent / sub-features:** child of DSG-16500, children DSG-16502.1 (the line), DSG-16502.2 (the saves), DSG-16502.3 (limits)
- **What it does:** Keeps the last editor line right when two people save at the same moment.
- **Rules and edge cases:**
  - 1. Two saves at the same moment leave one name on the line and the app never shows both.
  - 2. The app shows the later save's name and the app never shows the earlier one after a reload.
  - 3. The app never shows a name beside an edit that person did not make.
  - 4. The app never updates the line while the user is typing in it.
  - 5. The app keeps both people's edits on the page and the app never loses one to the line, on the rule in DSG-7000.
  - 6. The app never tells either person who saved last.
  - 7. The app keeps the time of the later save and the app never shows two times.
- **Data:** pages.lastEditor written with pages.updated_at.
- **API and events:** each save writes its own editor and time.
- **UI:** the page's header line; states: one editor shown.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16500, DSG-7000.
- **Acceptance:**
  - [ ] One name shown.
  - [ ] Later save's name.
  - [ ] Edits kept.
  - [ ] One time.
  - [ ] No notice sent.
- **Test plan:** unit (two saves), manual script (save in two tabs at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two saves and the line at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16503 The line on a page with one editor

- **Parent / sub-features:** child of DSG-16500, children DSG-16503.1 (the words), DSG-16503.2 (the page), DSG-16503.3 (limits)
- **What it does:** Keeps the line out of the way on a page one person uses alone.
- **Rules and edge cases:**
  - 1. A page with one editor shows no line at all and the app never shows the owner's own name.
  - 2. The app shows the line only after a second person saves the page, on the rule in DSG-16500.
  - 3. The app never shows the owner's name beside their own edits.
  - 4. The app never shows the line in a page's print or export, on the rule in DSG-16500.
  - 5. The app never shows the line on a page that was shared and then made private again.
  - 6. The app never counts a page as shared for having an editor line.
  - 7. The app never shows a line about the page's own edits.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's header; states: no line, line shown.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16500, DSG-10700.
- **Acceptance:**
  - [ ] No line for one editor.
  - [ ] Line after a second save.
  - [ ] No name for own edits.
  - [ ] Not in exports.
  - [ ] Nothing counted.
- **Test plan:** unit (single editor), manual script (open a page used by one person).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a single editor page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16504 What the line never does

- **Parent / sub-features:** child of DSG-16500, children DSG-16504.1 (no history), DSG-16504.2 (no report), DSG-16504.3 (limits)
- **What it does:** Keeps the last editor line from becoming an edit history, a ranking or a message.
- **Rules and edge cases:**
  - 1. The line never lists earlier editors and the app never opens a list of them from it.
  - 2. The app never shows how long ago a person edited in a way that ranks people.
  - 3. The app never reports who edits which pages and never counts edits per person.
  - 4. The app never tells a person that someone else edited the page.
  - 5. The app never shows the line to a reader who cannot edit the page, on the rule in DSG-2900.
  - 6. The app never keeps the line for a page that was never shared.
  - 7. The help states in one sentence that the page shows its last editor.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16500, DSG-2200.
- **Acceptance:**
  - [ ] No list of editors.
  - [ ] No ranking.
  - [ ] Nothing reported.
  - [ ] No notice sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (edit a page and open it as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what the line may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
