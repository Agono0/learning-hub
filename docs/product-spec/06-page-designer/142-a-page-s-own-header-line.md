# 06.142 Page designer: a page's own header line

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's name is DSG-10500 and its name in the browser tab is DSG-10900. Page rows are read and written in `packages/db/src/repos/canvas.ts` and printing is DSG-9500.

### DSG-14200 A page's header line at the top

- **Parent / sub-features:** child of DSG-10500, children DSG-14200.1 (the line), DSG-14200.2 (the page), DSG-14200.3 (limits)
- **What it does:** Shows the page's name in a line at the top so a reader knows what the page is without scrolling to a heading.
- **Rules and edge cases:**
  - 1. A page's header line shows the page's name and the app never shows a second name beside it.
  - 2. The app keeps the header line at the top of the page's own column and never over a block.
  - 3. A page whose name is empty shows a plain empty line and the app never writes a name for it.
  - 4. The app never repeats the header line when the user scrolls and never pins it to the window.
  - 5. The header line changes as the user types a new name and the app never waits for a save.
  - 6. The app never shows the header line on a page opened in a small window, on the rule in DSG-12500.
  - 7. The app never shows a line about the header.
- **Data:** pages.name read for the line; no new column.
- **API and events:** none.
- **UI:** the page body; states: named, empty name, small window.
- **Repo placement:** core page module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-10500, DSG-12500.
- **Acceptance:**
  - [ ] Name shown once.
  - [ ] Line at the top of the column.
  - [ ] Empty name gives an empty line.
  - [ ] Not pinned on scroll.
  - [ ] Follows typing at once.
- **Test plan:** unit (header from the page name), UI (rename while watching), visual check in a small window.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores a page's name at commit 37105ab and carries no header line rule.
- **Arabic and RTL:** The header line follows the page's direction and an Arabic name keeps its own letters and diacritics.

### DSG-14201 A header line with a date under it

- **Parent / sub-features:** child of DSG-14200, children DSG-14201.1 (the date), DSG-14201.2 (the words), DSG-14201.3 (limits)
- **What it does:** Lets the user put the day under the page's name, so a page written for a day says which day.
- **Rules and edge cases:**
  - 1. A header line with a date shows the day the user picked and the app never shows today's day on its own.
  - 2. The app never changes the date when the page is opened on a later day.
  - 3. The date is stored with the page and the app never derives it from the page's last edit.
  - 4. A user who clears the date sees the header line without it and the app never puts today's date back.
  - 5. The app writes the date in the form the page's language uses and the app never writes a number the reader could misread.
  - 6. The app never adds a time beside the date.
  - 7. The app never shows a line after a date is set.
- **Data:** pages.header_date (date, nullable), migration 040.
- **API and events:** PATCH `/api/pages/:id` with `header_date`.
- **UI:** the page menu; states: date set, date cleared.
- **Repo placement:** core page module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-14200, DSG-10500.
- **Acceptance:**
  - [ ] Picked day shown.
  - [ ] No change on a later day.
  - [ ] Stored with the page.
  - [ ] Cleared date stays cleared.
  - [ ] Written in the page's form.
- **Test plan:** unit (date round trip), manual script (set a date, open the page the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` no header date exists at commit 37105ab.
- **Arabic and RTL:** The date uses the page's own calendar and numerals under the numbers research file, and a Latin date inside an Arabic page keeps its own direction.

### DSG-14202 A header line in a printout

- **Parent / sub-features:** child of DSG-14200, children DSG-14202.1 (the print), DSG-14202.2 (the page), DSG-14202.3 (limits)
- **What it does:** Puts the header line on the first printed page so a printed page still says what it is.
- **Rules and edge cases:**
  - 1. A printed page shows its header line at the top of the first sheet and the app never prints it on every sheet.
  - 2. The app never prints the header line larger than the page's own text.
  - 3. A header line with a date prints the date under the name and the app never prints the date alone.
  - 4. The app never prints the control that changes a page's name.
  - 5. A page with an empty name prints no header line and the app never prints a placeholder.
  - 6. The app never moves the header line into a page's footer, on the rule in DSG-9500.
  - 7. The app never shows a line about a printed header.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: named, empty name, with a date.
- **Repo placement:** core page module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14200, DSG-14201, DSG-9500.
- **Acceptance:**
  - [ ] Header on the first sheet.
  - [ ] Size not larger than body text.
  - [ ] Date under the name.
  - [ ] No placeholder for an empty name.
  - [ ] Not in the footer.
- **Test plan:** unit (print lines), manual script (print a two sheet page).
- **Sources:** our design.
- **Baseline:** `[ ]` no header line rule exists at commit 37105ab.
- **Arabic and RTL:** A printed Arabic name keeps its direction and the page's margins follow it.

### DSG-14203 A header line and a page shared as a file

- **Parent / sub-features:** child of DSG-14200, children DSG-14203.1 (the file), DSG-14203.2 (the words), DSG-14203.3 (limits)
- **What it does:** Keeps the header line with a page taken out as a file, so the file still says what it holds.
- **Rules and edge cases:**
  - 1. A page taken out as a file keeps its header line as the file's own first line and the app never drops it.
  - 2. The app never adds the app's own name to the file's header.
  - 3. A file whose page has a date keeps the date under the name.
  - 4. The app never writes the header into a block the user can edit on the page.
  - 5. A page with an empty name gives a file with no header line and the app never writes a name into it.
  - 6. The app never changes the header line when the file is opened in another app.
  - 7. The app never shows a line about a file's header.
- **Data:** none.
- **API and events:** the page export path writes the header line first.
- **UI:** the exported file; states: named page, empty name.
- **Repo placement:** core page module (new), export path for a page (path unknown).
- **Dependencies:** DSG-14200, DSG-14201.
- **Acceptance:**
  - [ ] Header first in the file.
  - [ ] No app name added.
  - [ ] Date kept.
  - [ ] Not a block on the page.
  - [ ] Empty name gives no header.
- **Test plan:** unit (export lines), manual script (export a page, open the file elsewhere).
- **Sources:** our design.
- **Baseline:** `[ ]` no header line rule exists at commit 37105ab.
- **Arabic and RTL:** The file's header keeps the page's direction and its own numerals.

### DSG-14204 What a header line never does

- **Parent / sub-features:** child of DSG-14200, children DSG-14204.1 (no rename), DSG-14204.2 (no report), DSG-14204.3 (limits)
- **What it does:** Keeps the header line a copy of the page's name and not a second name the user has to keep in step.
- **Rules and edge cases:**
  - 1. The header line never holds a name of its own and the app never lets the user type into it.
  - 2. The app never renames a page from the header line.
  - 3. The app never shows a heading from a block's text in place of the page's name, on the rule in DSG-10500.
  - 4. The app never reports a page's name or its date to a service.
  - 5. The app never shows a page's name to another person because of the header.
  - 6. The app never counts pages by their header dates.
  - 7. The help states in one sentence that the header line shows the page's name and its date.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14200, DSG-10500.
- **Acceptance:**
  - [ ] No second name.
  - [ ] No rename from the header.
  - [ ] Nothing reported.
  - [ ] No count by date.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (try to type into the header).
- **Sources:** our design.
- **Baseline:** `[ ]` no header line rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
