# 10.32 Printing a deck

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns getting a deck onto paper: a print-ready sheet of questions and answers for studying away from a screen. The card browser is `17-card-browser-and-search.md` (CBR entries); exporting data is `21-review-history-export.md`; printing is not exporting, and this file states the difference where it matters.

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `content` JSON and `tags`; there is no print or layout row, so everything here is `[ ]` new, computed at print time from the same card data the browser shows.
- `17-card-browser-and-search.md` owns selecting cards by search and filter; a print sheet starts from that selection, and this file references the selection instead of re-owning it.
- Nothing in the tree prints; the browser's print path is the only rendering surface, and the sheet is ordinary HTML with a print stylesheet, not a separate document format.

### PRN-001 A print sheet is questions, answers, or both, from the current selection

- **Parent / sub-features:** root of 10.32. Children PRN-002 (the paper rules), PRN-003 (what a sheet never carries).
- **What it does:** From any card selection in the browser the owner can produce a print-ready sheet with questions only, answers only, or paired questions and answers, laid out for paper.
- **Rules and edge cases:**
  - 1. The sheet is built from the current browser selection (CBR-001), so whatever the search or filter found is what prints; the print screen states the card count before printing.
  - 2. Three layouts are offered and stated: questions only for self-testing, answers only as a key, and paired for reading; a paired sheet numbers questions and answers so they can be matched on paper.
  - 3. The sheet renders the card's text and images as the card does, with occlusion cards (CRD-005) printing both the covered and uncovered image side by side, labelled.
  - 4. Cards longer than a page break cleanly: a card never splits its question from its answer block across pages when a keep-together rule can prevent it, and a card too long for one page says so on the sheet.
  - 5. The sheet header names the deck or search, the date, and the card count, so a printed pile stays identifiable a week later.
  - 6. A test prints a selection and asserts the count on screen equals the cards on the sheet.
  - 7. A test prints an occlusion card and asserts both labelled images appear.
  - 8. A test prints a long card and asserts the keep-together rule and the too-long note work.
- **Data:** none new.
- **API and events:** `GET /api/decks/:id/print` with the selection (`new`). No events.
- **UI:** the print screen with layout choice and count.
- **Repo placement:** web route (`new`), print stylesheet (`new`), tests (`new`).
- **Dependencies:** CBR-001, CRD-005.
- **Acceptance:**
  - [ ] The sheet comes from the current selection with the count stated.
  - [ ] Three stated layouts, numbered for matching.
  - [ ] Occlusion cards print covered and uncovered, labelled.
  - [ ] Long cards break cleanly or say so.
  - [ ] The header names the deck, date and count.
- **Test plan:** a count test; an occlusion test; a long-card test; a header test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print path exists.
- **Arabic and RTL:** The sheet keeps each card's own direction; the header follows the workspace locale; page numbers sit where the direction puts them.

### PRN-002 Paper rules: no scheduling state, no other people's work, and a stated footer

- **Parent / sub-features:** PRN-001. Children PRN-002.1 (no state), PRN-002.2 (shared decks).
- **What it does:** A print sheet carries card content only: no due dates, no stability numbers, no other member's identity, and a footer stating where the sheet came from.
- **Rules and edge cases:**
  - 1. Scheduling state never prints: no `due`, no intervals, no retention figures, because a paper sheet that leaks the scheduler's model invites gaming it, and the numbers mean nothing off the device.
  - 2. A sheet from a shared deck prints card content only; author names and edit history stay in the app, so printing never becomes a way to lift a member list.
  - 3. The footer states the workspace, the deck or search, the date and a line that the sheet is a snapshot that will drift from the live cards; nothing stronger is claimed.
  - 4. Printing is a read action and is audited as one: no audit row per print, the same as any read of one's own cards.
  - 5. A member whose role cannot see an answer cannot print the answers layout; the layout choice follows the same capability the screen does (ADX-002).
  - 6. A test prints as a read-only member and asserts the answers layout is refused the same way the screen refuses it.
  - 7. A test prints a shared deck and asserts no author names or edit history appear.
  - 8. A test inspects the sheet and asserts no scheduling field appears anywhere.
- **Data:** none.
- **API and events:** part of PRN-001. No events.
- **UI:** the footer and the capability-gated layout choice.
- **Repo placement:** web route (`new`), tests (`new`).
- **Dependencies:** PRN-001, ADX-002.
- **Acceptance:**
  - [ ] No scheduling field prints.
  - [ ] No member identity prints from a shared deck.
  - [ ] The footer states source, date and the snapshot caveat.
  - [ ] The layout follows the member's capability.
- **Test plan:** a no-state test; a shared-deck test; a capability test; a footer test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print rules exist.
- **Arabic and RTL:** The footer is translated; the snapshot line is translated.

### PRN-003 A sheet for someone else is export territory, and the sheet says how to get one

- **Parent / sub-features:** PRN-001. Children PRN-003.1 (the boundary), PRN-003.2 (the pointer).
- **What it does:** Printing is for the owner's own paper use; giving cards to someone outside the workspace is the export path, and the print screen points there instead of pretending paper is sharing.
- **Rules and edge cases:**
  - 1. The print screen states in one line that the sheet is for personal study and that sharing cards with another person or app uses the export (21-review-history-export), with a link to it.
  - 2. A sheet carries no machine-readable payload, no QR code back into the workspace and no link, because a printed page must not become an access path.
  - 3. Printing a selection of zero cards is refused with the reason stated, rather than producing an empty page.
  - 4. A very large selection warns with the card count and the page estimate before printing, so a thousand-card deck is a chosen stack of paper.
  - 5. A test opens the print screen and asserts the export pointer is present with its link.
  - 6. A test asserts the sheet carries no link or code back into the workspace.
  - 7. A test prints a large selection and asserts the count and page estimate warn first.
- **Data:** none.
- **API and events:** part of PRN-001. No events.
- **UI:** the pointer line and the large-selection warning.
- **Repo placement:** web route (`new`), tests (`new`).
- **Dependencies:** PRN-001, RVX-001.
- **Acceptance:**
  - [ ] The export pointer is present with its link.
  - [ ] The sheet carries no path back into the workspace.
  - [ ] Zero-card prints are refused with a reason.
  - [ ] Large selections warn with count and page estimate.
- **Test plan:** a pointer test; a no-path-back test; a refusal test; a warning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no print boundary exists.
- **Arabic and RTL:** The pointer and warning are translated.
