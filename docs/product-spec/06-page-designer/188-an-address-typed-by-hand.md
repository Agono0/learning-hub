# 06.188 Page designer: an address typed by hand

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Opening a page from a link is DSG-1604 and an address that belongs to no page is DSG-11100. Addresses are read through `packages/db/src/repos/canvas.ts`.

### DSG-18800 An address typed by hand

- **Parent / sub-features:** child of DSG-1604, children DSG-18800.1 (the address), DSG-18800.2 (the page), DSG-18800.3 (limits)
- **What it does:** Opens the page a user typed the address for, with the same access a link gives.
- **Rules and edge cases:**
  - 1. An address typed by hand opens the same page a link to it opens and the app never shows a different page.
  - 2. The app keeps the same access rules for a typed address as for a link, on the rule in DSG-4200.
  - 3. The app never asks the user to sign in for an address that needs no account.
  - 4. The app keeps an address typed with capitals opening the same page.
  - 5. The app never corrects the address in the bar to a different page.
  - 6. The app never shows a line about a typed address.
  - 7. An address typed with a space at its end opens the page it names.
- **Data:** the page's own address.
- **API and events:** none.
- **UI:** the address bar; states: typed, opened.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-1604, DSG-11100, DSG-4200.
- **Acceptance:**
  - [ ] Same page as a link.
  - [ ] Same access rules.
  - [ ] Capitals open the same page.
  - [ ] No different page substituted.
  - [ ] Trailing space tolerated.
- **Test plan:** unit (address lookup), manual script (type a page's address into the bar).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads addresses at commit 37105ab and no rule covers an address typed by hand.
- **Arabic and RTL:** The address bar follows the reader's own direction and never reorders the address.

### DSG-18801 An address typed with one letter wrong

- **Parent / sub-features:** child of DSG-18800, children DSG-18801.1 (the mistake), DSG-18801.2 (the line), DSG-18801.3 (limits)
- **What it does:** Keeps a wrong address from opening a page the user did not mean.
- **Rules and edge cases:**
  - 1. An address with one letter wrong opens no page and the app never opens a page whose address is close, on the rule in DSG-11100.
  - 2. The app shows one line that the address belongs to no page and the app never suggests a page.
  - 3. The app keeps the typed address in the bar so the user can fix it.
  - 4. The app never redirects a wrong address to the app's own start page.
  - 5. The app never shows a list of pages that look close.
  - 6. The app never shows a line about spelling.
  - 7. A wrong address opened twice shows the same line both times.
- **Data:** none.
- **API and events:** none.
- **UI:** the address bar; states: no page.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18800, DSG-11100.
- **Acceptance:**
  - [ ] No page opened.
  - [ ] One line shown.
  - [ ] Address kept in the bar.
  - [ ] No suggestions.
  - [ ] Same line twice.
- **Test plan:** unit (unknown address), manual script (type a page's address with one letter changed).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an address with one letter wrong at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### DSG-18802 An address typed by a person with no access

- **Parent / sub-features:** child of DSG-18800, children DSG-18802.1 (the person), DSG-18802.2 (the page), DSG-18802.3 (limits)
- **What it does:** Keeps a typed address from showing a page the person may not read.
- **Rules and edge cases:**
  - 1. A typed address for a page the person may not read shows the same line as an address that belongs to no page, on the rule in DSG-11100.
  - 2. The app never shows the page's own name or its owner to that person.
  - 3. The app never offers to ask the owner for access from that line.
  - 4. The app never tells the owner that someone typed the page's address.
  - 5. The app keeps the typed address in the bar.
  - 6. The app never shows a line about access.
  - 7. A person given access later opens the same address and finds the page.
- **Data:** none.
- **API and events:** none.
- **UI:** the address bar; states: no access.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18800, DSG-11100.
- **Acceptance:**
  - [ ] Same line as an unknown address.
  - [ ] No name shown.
  - [ ] No access request.
  - [ ] Owner not told.
  - [ ] Works after access is given.
- **Test plan:** unit (address without access), manual script (type the address of a page you cannot read).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a typed address without access at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18803 An address typed for a page on another board

- **Parent / sub-features:** child of DSG-18800, children DSG-18803.1 (the board), DSG-18803.2 (the page), DSG-18803.3 (limits)
- **What it does:** Opens a page on a board the user does not have open.
- **Rules and edge cases:**
  - 1. An address for a page on another board opens that page and the app never opens the board's first page instead.
  - 2. The app keeps the page's own place in its board after opening it.
  - 3. The app never moves the page to the board the user was reading, on the rule in DSG-18400.
  - 4. The app keeps the user's own last place on the other board.
  - 5. The app never shows a line about a board.
  - 6. The app keeps the page's own access rules, on the rule in DSG-4200.
  - 7. A page moved to another board after the address was typed still opens from that address, on the rule in DSG-18203.
- **Data:** none.
- **API and events:** none.
- **UI:** the address bar; states: other board.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18800, DSG-18400, DSG-18203.
- **Acceptance:**
  - [ ] The page opens.
  - [ ] Its place kept.
  - [ ] No move.
  - [ ] Other board's place kept.
  - [ ] Address works after a move.
- **Test plan:** unit (address on another board), manual script (type the address of a page on a board you have not opened).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a typed address for a page on another board at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18804 What a typed address never does

- **Parent / sub-features:** child of DSG-18800, children DSG-18804.1 (no guess), DSG-18804.2 (no report), DSG-18804.3 (limits)
- **What it does:** Keeps a typed address from guessing a page, widening access or reporting the person.
- **Rules and edge cases:**
  - 1. A typed address never opens a page the user did not name, on the rule in DSG-18801.
  - 2. The app never treats a typed address as a guest link, on the rule in DSG-2900.
  - 3. The app never reports which addresses a person typed.
  - 4. The app never keeps a typed address in the app's own history for anyone else to see.
  - 5. The app never asks for an account to open a page that needs none.
  - 6. The app never shows a page's own blocks before its access is checked.
  - 7. The help states in one sentence that an address opens the page it names or nothing.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18800, DSG-18801, DSG-2900.
- **Acceptance:**
  - [ ] No guessed page.
  - [ ] No guest link treatment.
  - [ ] Nothing reported.
  - [ ] No account asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (type addresses and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a typed address may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
