# 06.335 Page designer: a page the user opens from a printed code

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that takes a reader somewhere is DSG-6600, a page the user takes back from readers is DSG-29900, and the page's own style lives in `packages/core/src/design-tokens/index.ts`.

### DSG-33500 A page the user opens from a printed code

- **Parent / sub-features:** child of DSG-6600, children DSG-33500.1 (the code), DSG-33500.2 (the reader), DSG-33500.3 (limits)
- **What it does:** Puts a code on a printed sheet that opens the page, and never puts a code that keeps working after the user takes the page back.
- **Rules and edge cases:**
  - 1. A user puts a code on a printed sheet that opens the page, on the rule in DSG-6600.
  - 2. The app never keeps a code working after the page is taken back, on the rule in DSG-33504.
  - 3. A user who makes a code sees it open the page before they print it, on the rule in DSG-33500.
  - 4. The app never changes the page's own words for a code, on the rule in DSG-33500.
  - 5. A reader who scans it sees the page as any reader, on the rule in DSG-33502.
  - 6. The app never counts a scan as a visit the user can see by name, on the rule in DSG-33504.
  - 7. A user who takes the page back sees the code open a plain line instead, on the rule in DSG-33501.
- **Data:** the page's own code.
- **API and events:** none.
- **UI:** the page menu; states: code made.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Code opens the page.
  - [ ] Nothing works after a take back.
  - [ ] Tried before printing.
  - [ ] Words kept.
  - [ ] Reader sees the page.
- **Test plan:** unit (code path), manual script (print a sheet and open the page from the code).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers a printed code.
- **Arabic and RTL:** The code's own sheet keeps the page's direction.

### DSG-33501 A code on a sheet the user printed last month

- **Parent / sub-features:** child of DSG-33500, children DSG-33501.1 (the old sheet), DSG-33501.2 (the reader), DSG-33501.3 (limits)
- **What it does:** Opens the page from an old sheet while the page still exists, and says plainly when it no longer does.
- **Rules and edge cases:**
  - 1. A code on an old sheet opens the page while it exists, on the rule in DSG-6600.
  - 2. The app never opens a page that no longer exists, on the rule in DSG-33504.
  - 3. A reader who scans a dead code sees one plain line, on the rule in DSG-33501.
  - 4. The app never sends a reader to another page instead, on the rule in DSG-33501.
  - 5. A user who still owns the page sees the code work, on the rule in DSG-33500.
  - 6. The app never counts a dead code as a broken sheet, on the rule in DSG-33504.
  - 7. A user who makes a new code sees it work at once, on the rule in DSG-33501.
- **Data:** the page's own code.
- **API and events:** none.
- **UI:** the page; states: old code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33500.
- **Acceptance:**
  - [ ] Live page opens.
  - [ ] Dead page refused.
  - [ ] Line shown.
  - [ ] Nothing substituted.
  - [ ] New code works.
- **Test plan:** unit (old code path), manual script (scan a code for a page the user deleted).
- **Sources:** our design.
- **Baseline:** no rule covers a code on a sheet printed earlier at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-33502 A code a reader scans on a phone with no camera

- **Parent / sub-features:** child of DSG-33500, children DSG-33502.1 (the typed address), DSG-33502.2 (the reader), DSG-33502.3 (limits)
- **What it does:** Lets a reader open the page by typing the short address printed beside the code, and never needs a camera.
- **Rules and edge cases:**
  - 1. A user prints a short address beside the code, on the rule in DSG-6600.
  - 2. The app never needs a reader's own camera to open the page, on the rule in DSG-33504.
  - 3. A reader who types it sees the page as any reader, on the rule in DSG-33502.
  - 4. The app never changes the page's own words for a typed address, on the rule in DSG-33502.
  - 5. A user who prints the sheet sees both the code and the address, on the rule in DSG-33500.
  - 6. The app never counts a typed address as a different page, on the rule in DSG-33504.
  - 7. A reader who mistypes it sees one plain line and the address again, on the rule in DSG-33502.
- **Data:** the page's own code.
- **API and events:** none.
- **UI:** the sheet; states: address printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33500.
- **Acceptance:**
  - [ ] Address printed.
  - [ ] No camera needed.
  - [ ] Typed address opens it.
  - [ ] Nothing else changes.
  - [ ] Mistype stated.
- **Test plan:** unit (address path), manual script (open the page by typing the printed address).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who types the address beside a code at commit 37105ab.
- **Arabic and RTL:** The address reads in the reader's own direction.

### DSG-33503 A code the user puts on a page for guests

- **Parent / sub-features:** child of DSG-33500, children DSG-33503.1 (the guest code), DSG-33503.2 (the reader), DSG-33503.3 (limits)
- **What it does:** Makes a code that opens a page only for a guest who was given it, and never opens the page for anyone else who finds the sheet.
- **Rules and edge cases:**
  - 1. A user makes a code that works only for guests they give it to, on the rule in DSG-6600.
  - 2. The app never opens the page for someone who found the sheet, on the rule in DSG-33504.
  - 3. A user who makes one sees the code's own limit in plain words, on the rule in DSG-33503.
  - 4. The app never changes the page's own words for a guest code, on the rule in DSG-33503.
  - 5. A guest who scans it sees the page, on the rule in DSG-33500.
  - 6. The app never counts a refused scan as a guest's own visit, on the rule in DSG-33504.
  - 7. A user who stops the guest code sees it refused at once, on the rule in DSG-33503.
- **Data:** the page's own code.
- **API and events:** none.
- **UI:** the page menu; states: guest code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33500.
- **Acceptance:**
  - [ ] Guests only.
  - [ ] Nothing for a finder.
  - [ ] Limit stated.
  - [ ] Guest opens it.
  - [ ] Stopping works.
- **Test plan:** unit (guest code path), manual script (scan a guest code without being a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a code for guests only at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-33504 What a printed code never changes

- **Parent / sub-features:** child of DSG-33500, children DSG-33504.1 (the limits), DSG-33504.2 (the reader), DSG-33504.3 (limits)
- **What it does:** Keeps a code a way to reach the page, and never a change to the page, its readers or their own record.
- **Rules and edge cases:**
  - 1. A code never changes the page's own blocks, on the rule in DSG-33504.
  - 2. A code never changes who can read the page, on the rule in DSG-29900.
  - 3. A code never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 4. A code never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A code never changes a reader's own notes or ticks, on the rule in DSG-33504.
  - 6. A code never changes another page the user owns, on the rule in DSG-33504.
  - 7. A code never changes what the app stores about a reader, on the rule in DSG-33504.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any code.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33500.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Readers kept.
  - [ ] Style kept.
  - [ ] Search kept.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (make a code and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a printed code never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
