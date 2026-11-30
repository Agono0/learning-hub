# 06.28 Page designer: print and PDF output

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/globals.css` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-2800 One print layout rule per page

- **Parent / sub-features:** child of DSG-1100, children DSG-2800.1 (page size), DSG-2800.2 (margins), DSG-2800.3 (scaling)
- **What it does:** Gives every page a stated print layout: page size, margins and whether blocks scale to fit, so printed output does not depend on the browser dialog.
- **Rules and edge cases:**
  - 1. Page size options are A4, Letter and A5, with A4 the default for a workspace whose language is set to a metric region.
  - 2. Margins are one of three token values: narrow, normal, wide, and never a free number.
  - 3. The layout is a page property and appears in page properties and in page history when changed (DSG-2300, DSG-2200).
  - 4. Blocks do not scale; they reflow into the print width at their own minimum sizes, and a block that cannot fit is reported before printing.
  - 5. The print preview states the page size, margin and page count.
  - 6. A page with no print layout set uses the workspace default, and the preview says which default it used.
  - 7. Changing the print layout never changes the on screen layout.
- **Data:** page size, margin token per page.
- **API and events:** none.
- **UI:** print layout controls in page properties and a preview.
- **Repo placement:** page properties, print renderer.
- **Dependencies:** DSG-1100, DSG-2300.
- **Acceptance:**
  - [ ] Three page sizes, three margin tokens.
  - [ ] No block scaling.
  - [ ] Preview states size, margin and page count.
  - [ ] Screen layout untouched.
- **Test plan:** visual check of a printed preview per size, unit (default resolution).
- **Sources:** our design.
- **Baseline:** `[ ]` no print layout property.
- **Arabic and RTL:** Margins mirror in RTL; the preview labels are translated; page sizes keep their names.

### DSG-2801 Page breaks and what stays together

- **Parent / sub-features:** child of DSG-2800, children DSG-2801.1 (breaks), DSG-2801.2 (keep), DSG-2801.3 (orphans)
- **What it does:** Lets a designer set where a printed page breaks and which blocks must stay together, so a printed page does not split a table from its heading.
- **Rules and edge cases:**
  - 1. A block can be marked to start a new printed page, and the mark is visible on the canvas as a thin rule.
  - 2. A container can be marked keep together, so its children print on one page or move as a group to the next.
  - 3. A keep together group taller than one page prints split at the first block boundary that fits, and the preview warns once.
  - 4. A heading block followed by a table keeps with the table automatically, without the designer marking it.
  - 5. Orphan control keeps at least two lines of a text block together at a break, and widows keep at least two lines at the top of the next page.
  - 6. Breaks never apply on screen and never appear in the interactive view.
  - 7. A break set inside a collapsed section still applies when the section is printed expanded.
- **Data:** break flags per block, keep together flags per container.
- **API and events:** none.
- **UI:** break and keep together actions in the block menu.
- **Repo placement:** print renderer, block model.
- **Dependencies:** DSG-2800.
- **Acceptance:**
  - [ ] Manual page break per block.
  - [ ] Keep together per container.
  - [ ] Heading and table kept together automatically.
  - [ ] Widow and orphan control.
- **Test plan:** visual check of printed pages with breaks, unit (keep together overflow).
- **Sources:** our design.
- **Baseline:** `[ ]` no print break controls.
- **Arabic and RTL:** Break rules are direction neutral; labels translated; the canvas rule mirrors.

### DSG-2802 How interactive blocks print

- **Parent / sub-features:** child of DSG-2800, children DSG-2802.1 (fallbacks), DSG-2802.2 (data), DSG-2802.3 (limits)
- **What it does:** Decides what every interactive block shows on paper, so a printout never contains an empty frame or a control nobody can press.
- **Rules and edge cases:**
  - 1. Every block type declares a print representation: a table, a summary line, a chart still, or a note that it is not printable.
  - 2. A chart prints as a still image at print resolution, with its legend and axis labels kept.
  - 3. A list or table block prints all rows up to 500, then a line naming how many rows were not printed.
  - 4. A button, toggle or input prints as its label and current value, never as a control.
  - 5. A block that is not printable prints a single line naming the block type and its title.
  - 6. Print data comes from the same source as screen data, resolved at print time, so a printout is never stale by design.
  - 7. A block whose data fails to load prints the not printable line, never an error trace.
- **Data:** print representation per block type.
- **API and events:** none.
- **UI:** none; the preview shows the result.
- **Repo placement:** print renderer, widget registry.
- **Dependencies:** DSG-2800, DSG-500.
- **Acceptance:**
  - [ ] Every block type has a declared print form.
  - [ ] Charts print as stills with labels.
  - [ ] Row cap at 500 with a count.
  - [ ] No error traces on paper.
- **Test plan:** visual check of a page with one of every block type, unit (row cap), failure test (block data error).
- **Sources:** our design.
- **Baseline:** `[ ]` no print representations.
- **Arabic and RTL:** Printed charts keep their direction; the not printable line is translated.

### DSG-2803 Headers, footers and page numbers

- **Parent / sub-features:** child of DSG-2800, children DSG-2803.1 (content), DSG-2803.2 (numbers), DSG-2803.3 (limits)
- **What it does:** Puts the page title, the workspace name and page numbers on printed pages, in a way that survives RTL and long titles.
- **Rules and edge cases:**
  - 1. The header can show the page title and the workspace name, both optional and off by default except the title.
  - 2. The footer can show page numbers as "page n of m", the print date, or both, and page numbers are on by default.
  - 3. A long title is truncated at the header width with an ellipsis, and the full title still appears on page one.
  - 4. Numbers use the locale's digits and the direction of the page, so an Arabic page shows Arabic digits when the user chose them (DSG-1703).
  - 5. Headers and footers are suppressed on the first page when the page starts with its own title block, to avoid printing the title twice.
  - 6. The print date is the print time, stated as a date only, never a time that could look like a deadline.
  - 7. Header and footer settings are per page and appear in the preview.
- **Data:** header and footer settings per page.
- **API and events:** none.
- **UI:** header and footer controls in print settings.
- **Repo placement:** print renderer.
- **Dependencies:** DSG-2800, DSG-1703.
- **Acceptance:**
  - [ ] Title and workspace name optional.
  - [ ] Page numbers default on.
  - [ ] Long titles truncated with the full title on page one.
  - [ ] Locale digits respected.
- **Test plan:** visual check (long title, RTL page, first page suppression), unit (digit formatting).
- **Sources:** our design.
- **Baseline:** `[ ]` no header or footer.
- **Arabic and RTL:** Direction and digits follow the page language; the footer's two halves mirror.

### DSG-2804 Printing a page tree

- **Parent / sub-features:** child of DSG-2800, children DSG-2804.1 (scope), DSG-2804.2 (order), DSG-2804.3 (limits)
- **What it does:** Prints a page together with the pages under it as one document, in a predictable order, with a contents page.
- **Rules and edge cases:**
  - 1. Scope options are: this page, this page and its direct children, or the whole subtree up to 100 pages.
  - 2. Order is the navigation order of the tree, not alphabetical, and the preview shows the order as a list.
  - 3. A contents page is added when more than three pages are printed, listing titles and their first page number.
  - 4. Only pages the user can read are included; a child the user cannot read is skipped and named in the preview.
  - 5. Each included page starts on a new printed page.
  - 6. Page numbers run through the whole document, not per page.
  - 7. A subtree over 100 pages is refused with the count, and the user is told to print a smaller scope.
- **Data:** print job scope and order.
- **API and events:** none.
- **UI:** a scope picker and an order list in the print dialog.
- **Repo placement:** print renderer, page tree.
- **Dependencies:** DSG-2800, DSG-2803.
- **Acceptance:**
  - [ ] Three scopes with a 100 page cap.
  - [ ] Navigation order with a preview list.
  - [ ] Contents page above three pages.
  - [ ] Unreadable children skipped and named.
- **Test plan:** integration (print a subtree), visual check of contents page numbers, permission test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tree printing.
- **Arabic and RTL:** The contents page mirrors; titles keep their own direction; numbers locale formatted.

### DSG-2805 Printing without a network

- **Parent / sub-features:** child of DSG-2800, children DSG-2805.1 (offline), DSG-2805.2 (staleness), DSG-2805.3 (limits)
- **What it does:** Lets a page be printed from local state when the network is down, with a clear mark on the printout that it may be out of date.
- **Rules and edge cases:**
  - 1. Printing works offline for a page whose content is loaded, using the local copy.
  - 2. Offline printouts add a footer note with the local copy date, and the note cannot be turned off while offline.
  - 3. A block with no local data prints its not printable line with a reason.
  - 4. A page tree print offline is limited to pages already cached, and the preview lists which children were skipped.
  - 5. The print dialog never waits on a network request; it uses what is loaded and says so.
  - 6. Charts render offline from cached series; a series with no cache prints as a table of the points it has.
  - 7. Coming back online does not change an already printed document.
- **Data:** local copy date per page.
- **API and events:** none.
- **UI:** an offline note in the print dialog and footer.
- **Repo placement:** print renderer, offline cache.
- **Dependencies:** DSG-2800, DSG-2300.
- **Acceptance:**
  - [ ] Offline print from local state.
  - [ ] Footer note with the local copy date.
  - [ ] Cached only tree print with a skipped list.
  - [ ] Never waits on the network.
- **Test plan:** offline test (print a loaded page and a tree), visual check of the footer note.
- **Sources:** our design.
- **Baseline:** `[ ]` no offline print path.
- **Arabic and RTL:** The note is translated; dates locale formatted.

### DSG-2806 What a printout does not include

- **Parent / sub-features:** child of DSG-2800, children DSG-2806.1 (excluded), DSG-2806.2 (privacy), DSG-2806.3 (review)
- **What it does:** States what is deliberately left off a printout, so nobody assumes a printed page carries the whole record.
- **Rules and edge cases:**
  - 1. Printouts exclude comments, page history, embed source captions beyond the source title, preview blocks and drafts.
  - 2. A page with unprinted comments shows one line on the printout saying how many comments were not printed.
  - 3. No printout includes another person's name from a comment or an edit record.
  - 4. A page marked not printable at all can still be printed by its owner with a note, and not by anyone else.
  - 5. Anchors, block ids and internal identifiers never appear on paper (DSG-2403).
  - 6. The print dialog lists the exclusions in one short block before printing, once.
  - 7. A test asserts the print renderer has no path to comment or history data.
- **Data:** exclusion rules.
- **API and events:** none.
- **UI:** an exclusions note in the print dialog.
- **Repo placement:** print renderer.
- **Dependencies:** DSG-2800, DSG-2000.
- **Acceptance:**
  - [ ] Comments excluded with a count line.
  - [ ] No names from comments or history.
  - [ ] Owner only for a not printable page.
  - [ ] No identifiers on paper.
- **Test plan:** unit (renderer data access test), visual check of a page with comments, permission test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exclusion rules.
- **Arabic and RTL:** The exclusions note is translated; the count line uses locale digits.
