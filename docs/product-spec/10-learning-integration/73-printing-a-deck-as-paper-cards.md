# 10.73 Printing a deck as paper cards

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the oldest study surface: paper. The deck's content rules are CRD-001's family; export shapes are DKC-007's family.

Read in the tree before writing:

- No print path exists in the learning lane today; the "print" strings in the tree belong to other words. A deck is content with fronts and backs, which is exactly what paper cards need.

### PCD-001 The learner can print a deck as paired fronts and backs, laid out for duplex cutting, with the source stated

- **Parent / sub-features:** root of 10.73. Children PCD-002 (layout rules), PCD-003 (scope and limits).
- **What it does:** The deck menu offers a print view that lays cards out as a grid of fronts with matching backs on the following sheet, aligned for duplex printing and cutting.
- **Rules and edge cases:**
  - 1. Fronts and backs pair by grid position across the duplex sheets, with the pairing order stated on the page, because a stack whose backs do not match its fronts is confetti, not flashcards.
  - 2. The print view renders the card's real content through the same renderer the app uses (CRD-001's family), including Arabic shaping and direction, because a print that reshapes the text teaches the wrong spelling.
  - 3. The deck's name and the print date sit in the page footer, because loose sheets migrate between folders and the footer is how a page answers "which deck, from when."
  - 4. Media prints as the stored image fitted to the cell, never stretched, because a distorted diagram is a wrong fact on paper.
  - 5. A test renders a mixed deck and asserts pairing, footer and image fitting.
  - 6. A test prints an Arabic deck and asserts direction and shaping survive.
- **Data:** reads `cards` and media; no new storage.
- **API and events:** the print read path. Event `deck.printed` with the count.
- **UI:** the print view and the browser's print path.
- **Repo placement:** a print stylesheet and view beside the deck views (`new`), tests (`new`).
- **Dependencies:** CRD-001, DKC-001.
- **Acceptance:**
  - [ ] Duplex pairing stated and correct.
  - [ ] Same renderer as the app.
  - [ ] Footer with deck and date.
- **Test plan:** a pairing test; an Arabic test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print path exists.
- **Arabic and RTL:** The grid mirrors for RTL decks, the footer is translated, and the reading order prints as the app renders it.

### PCD-002 The layout states its assumptions: paper size, margins, cut lines, and one honest cards-per-page number

- **Parent / sub-features:** PCD-001. Children PCD-002.1 (the page), PCD-002.2 (the fit).
- **What it does:** The print view offers the two common paper sizes, draws cut lines, and keeps one stated card size; content that does not fit is marked, never silently shrunk to unreadability.
- **Rules and edge cases:**
  - 1. Paper size is a stated choice (A4 and Letter) with margins and cut lines drawn, because a grid that ignores the physical page prints cards under the paper cutter's blind spot.
  - 2. One card size per print run, stated, with type sized to fit the cell down to a stated floor, because mixed sizes on one sheet cut badly, and type below the floor is a lie that looks like a feature.
  - 3. A card whose content cannot fit at the floor size is marked on the sheet as truncated with the app named as the full source, never clipped silently, because a half-sentence on paper teaches a half-fact.
  - 4. The count of cards and sheets is stated before printing, because paper is a real cost and "select a deck" should not mean "surprise, forty pages."
  - 5. A test asserts the fit floor, the truncation mark and the stated counts.
- **Data:** no new storage.
- **API and events:** the print read path.
- **UI:** the print setup lines and the sheet preview.
- **Repo placement:** the print view (`new`), tests (`new`).
- **Dependencies:** PCD-001.
- **Acceptance:**
  - [ ] Two paper sizes, cut lines.
  - [ ] Fit floor with honest truncation marks.
  - [ ] Counts before printing.
- **Test plan:** a fit test; a truncation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no layout rules exist.
- **Arabic and RTL:** The setup lines are translated; cut lines and grid mirror for RTL decks.

### PCD-003 Printing is content only, filtered like the browser, and never claims to replace study

- **Parent / sub-features:** PCD-001. Children PCD-003.1 (the scope), PCD-003.2 (the honest note).
- **What it does:** The print scope is the deck or the browser's current filter; the print view carries a one-line note that scheduling and stats live in the app.
- **Rules and edge cases:**
  - 1. The scope follows the card browser's filter when printed from there, with the filter stated in the footer, because "print the hard cards" is a real ask and the sheet should say what it is.
  - 2. No scheduling state, grades or history print, per the same content-only discipline as CXE-002, because paper is for the words, and the words' context lives in the app.
  - 3. The footer carries one line naming the app as the place study happens, not as an advertisement but as the sheet's provenance, because a printed stack found in a drawer should say where it came from.
  - 4. A test prints a filtered scope and asserts the footer's filter statement.
  - 5. A test asserts no scheduling data appears on any sheet.
- **Data:** no new storage.
- **API and events:** covered by PCD-001's event.
- **UI:** the footer lines.
- **Repo placement:** the print view (`new`), tests (`new`).
- **Dependencies:** PCD-001, CXE-002.
- **Acceptance:**
  - [ ] Filter-respecting scope, stated.
  - [ ] Content only on paper.
- **Test plan:** a scope test; a content-only test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print scope rules exist.
- **Arabic and RTL:** The footer is translated and mirrors.
