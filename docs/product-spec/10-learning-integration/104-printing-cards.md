# 10.104 Printing cards

Header: repo read at branch head `b3962423` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns ink on paper: a print view of a deck or a filtered card list, front and back, with nothing on the page that the screen needed. The browser is `17-card-browser-and-selection.md`'s family (FLS-001's list filters apply); export as data is `38-card-import-and-export.md`'s family, and printing is not an export format.

Read in the tree before writing:

- `17-card-browser-and-selection.md` (the filtered list a print starts from)

### PRK-001 A deck or a filtered list prints as a clean sheet of fronts and backs

- **Parent / sub-features:** 17's family.
- **What it does:** From the browser's current selection, a print action opens a print view: each card as front and back, in the list's order, laid out for the browser's own print dialog.
- **Rules and edge cases:**
  - 1. The sheet is the cards and nothing else: no navigation, account chrome, ads or tracking pixels, because paper has no use for any of them and a learner printing for a classroom should not ship our interface with it.
  - 2. The default layout pairs front and back side by side per card, and an option prints fronts and backs as matched pages for duplex cutting, because a paper deck is a real way people drill.
  - 3. Card content keeps its direction per card (CCS-001's stance): an Arabic card prints right to left even inside a left-to-right page, and bidi text follows the same rules as on screen.
  - 4. Media prints as its best still: an image as the image, audio as a small mark with its caption, because the paper cannot play and pretending otherwise wastes ink.
  - 5. The print view states what it is - deck name, filter, date, count - in a quiet header line, because a stack of unnamed sheets is a pile, not a study aid.
  - 6. A shared deck prints from the subscriber's copy under DKC-007's attribution rules; the original owner's name stays on the header line.
  - 7. A test covers the chrome-free render, the two layouts and the bidi direction.
- **Data:** none; the view reads the list.
- **API and events:** none; a client route.
- **UI:** the print action in the browser's menu and the print view itself.
- **Repo placement:** a print route under the browser (`apps/web`, `new`), a print stylesheet (`new`).
- **Dependencies:** 17's family; CCS-001's stance; DKC-007's family.
- **Acceptance:**
  - [ ] The sheet carries only the cards and the header line; both layouts hold; Arabic cards keep direction.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** [ ] no print view exists.
- **Arabic and RTL:** the whole view mirrors; card direction is per card, and the header line follows the page.

### PRK-002 Printing never becomes a back door around sharing rules

- **Parent / sub-features:** PRK-001.
- **What it does:** A card the learner cannot export (a shared deck whose channel forbids re-export) also cannot be printed into a redistributable stack, and the print view says so instead of the sheet.
- **Rules and edge cases:**
  - 1. The rule mirrors 38's export permissions exactly: if the data may not leave, the paper may not either, because a printed deck is a distribution channel the moment it reaches a photocopier.
  - 2. A personal, printable study sheet of one's own cards is always allowed; the restriction is on redistribution, and the copy distinguishes the two in one sentence.
  - 3. A test covers a restricted channel's refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** the refusal line in place of the print view.
- **Repo placement:** with PRK-001.
- **Dependencies:** PRK-001; 38's family; DKC-007's family.
- **Acceptance:**
  - [ ] Print permissions match export permissions.
- **Test plan:** the refusal test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the refusal localizes.
