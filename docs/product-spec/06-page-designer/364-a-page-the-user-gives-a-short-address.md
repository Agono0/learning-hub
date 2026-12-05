# 06.364 Page designer: a page the user gives a short address

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page opened from a printed code is DSG-33500, a page shared for a fixed number of days is DSG-31300, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-36400 A page the user gives a short address

- **Parent / sub-features:** child of DSG-33500, children DSG-36400.1 (the address), DSG-36400.2 (the user), DSG-36400.3 (limits)
- **What it does:** Lets a user pick a short address a reader can type, and never lets two pages take the same one.
- **Rules and edge cases:**
  - 1. A user picks a short address for a page, on the rule in DSG-33500.
  - 2. The app never lets two pages take the same address, on the rule in DSG-36404.
  - 3. A user who picks one sees it written out, on the rule in DSG-36400.
  - 4. The app never changes the page's own words for an address, on the rule in DSG-36400.
  - 5. A reader who types it sees the page, on the rule in DSG-36402.
  - 6. The app never counts the address as a new page, on the rule in DSG-36404.
  - 7. A user who gives it up sees the page open by its own address again, on the rule in DSG-36401.
- **Data:** the page's own address.
- **API and events:** none.
- **UI:** the page; states: short address set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-33500.
- **Acceptance:**
  - [ ] Address set.
  - [ ] No two pages alike.
  - [ ] Address shown.
  - [ ] Words kept.
  - [ ] Giving it up works.
- **Test plan:** unit (address path), manual script (set a short address and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores pages at commit 37105ab and no rule covers a short address.
- **Arabic and RTL:** The address reads in the reader's own direction and never reverses.

### DSG-36401 A short address someone else already took

- **Parent / sub-features:** child of DSG-36400, children DSG-36401.1 (the clash), DSG-36401.2 (the user), DSG-36401.3 (limits)
- **What it does:** Says plainly when a short address is taken, and never shows whose page holds it.
- **Rules and edge cases:**
  - 1. A taken address says so in plain words, on the rule in DSG-33500.
  - 2. The app never shows whose page holds an address, on the rule in DSG-36404.
  - 3. A user who sees it can pick another, on the rule in DSG-36401.
  - 4. The app never changes the taken page's own address, on the rule in DSG-36401.
  - 5. A user who picks another sees it work at once, on the rule in DSG-36400.
  - 6. The app never counts a refused address as a taken one, on the rule in DSG-36404.
  - 7. A user who tries the same one again sees the same plain line, on the rule in DSG-36401.
- **Data:** the page's own address.
- **API and events:** none.
- **UI:** the page; states: address taken.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nobody named.
  - [ ] Another possible.
  - [ ] Their page kept.
  - [ ] Same line again.
- **Test plan:** unit (clash path), manual script (take an address a second page holds).
- **Sources:** our design.
- **Baseline:** no rule covers a short address already taken at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-36402 A short address a reader mistypes

- **Parent / sub-features:** child of DSG-36400, children DSG-36402.1 (the mistype), DSG-36402.2 (the reader), DSG-36402.3 (limits)
- **What it does:** Says plainly that the address leads nowhere, and never shows another page in its place.
- **Rules and edge cases:**
  - 1. An address that leads nowhere says so in plain words, on the rule in DSG-33500.
  - 2. The app never shows another page in its place, on the rule in DSG-36404.
  - 3. A reader who mistypes can try again, on the rule in DSG-36402.
  - 4. The app never keeps a reader's own typing after a mistype, on the rule in DSG-36402.
  - 5. A reader who types it right sees the page, on the rule in DSG-36400.
  - 6. The app never counts a mistype as a missing page, on the rule in DSG-36404.
  - 7. A reader who mistypes many times sees a pause and one plain line, on the rule in DSG-36402.
- **Data:** the page's own address.
- **API and events:** none.
- **UI:** the address screen; states: nowhere.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No other page shown.
  - [ ] Try again works.
  - [ ] Nothing kept.
  - [ ] Right address works.
- **Test plan:** unit (mistype path), manual script (type an address nobody holds).
- **Sources:** our design.
- **Baseline:** no rule covers a short address a reader mistypes at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-36403 A short address on a page shared for a few days

- **Parent / sub-features:** child of DSG-36400, children DSG-36403.1 (the days), DSG-36403.2 (the user), DSG-36403.3 (limits)
- **What it does:** Ends a short address when the sharing days end, and never leaves it pointing at a page nobody may open.
- **Rules and edge cases:**
  - 1. A short address ends with the sharing days, on the rule in DSG-31300.
  - 2. The app never leaves it pointing at a page nobody may open, on the rule in DSG-36404.
  - 3. A user who sets days sees the last day in plain words, on the rule in DSG-36403.
  - 4. The app never changes the page's own words for the days, on the rule in DSG-36403.
  - 5. A reader who types it after sees one plain line, on the rule in DSG-36400.
  - 6. The app never counts the ended address as a deleted page, on the rule in DSG-36404.
  - 7. A user who shares again sees a fresh address, on the rule in DSG-36403.
- **Data:** the page's own address.
- **API and events:** none.
- **UI:** the share screen; states: address ends.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36400.
- **Acceptance:**
  - [ ] Ends with the days.
  - [ ] Nothing points on.
  - [ ] Last day shown.
  - [ ] Words kept.
  - [ ] Fresh address next time.
- **Test plan:** unit (days path), manual script (share for a day and type the address after).
- **Sources:** our design.
- **Baseline:** no rule covers a short address on a page shared for a few days at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-36404 What a short address never changes

- **Parent / sub-features:** child of DSG-36400, children DSG-36404.1 (the limits), DSG-36404.2 (the user), DSG-36404.3 (limits)
- **What it does:** Keeps an address a way to reach a page, and never a change to the page, its sharing or another page.
- **Rules and edge cases:**
  - 1. An address never changes the page's own words, on the rule in DSG-36404.
  - 2. An address never changes the page's own blocks, on the rule in DSG-36404.
  - 3. An address never changes who can open the page, on the rule in DSG-36404.
  - 4. An address never changes another page's own address, on the rule in DSG-36404.
  - 5. An address never changes what a reader's own search finds, on the rule in DSG-36404.
  - 6. An address never changes the page's own colours, on the rule in DSG-28200.
  - 7. An address never changes the page's own name, on the rule in DSG-36404.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any address.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36400.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Blocks kept.
  - [ ] Access kept.
  - [ ] Other addresses kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (set an address and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a short address never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
