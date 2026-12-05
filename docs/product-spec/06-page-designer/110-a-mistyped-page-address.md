# 06.110 Page designer: a mistyped page address

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/` and the share route. A page's address is DSG-10100; who a page opens for is DSG-10104.

### DSG-11100 An address that belongs to no page

- **Parent / sub-features:** child of DSG-10100, children DSG-11100.1 (the line), DSG-11100.2 (what is not shown), DSG-11100.3 (limits)
- **What it does:** Tells a user that an address opens nothing, without saying whether a page once held it.
- **Rules and edge cases:**
  - 1. An address that belongs to no page shows one line saying there is nothing at that address, and the app offers no search box on it.
  - 2. The app never says whether the address was ever a page's, since that would tell a stranger which pages exist.
  - 3. The line is the same for an address that never existed, one that was changed and one that was released.
  - 4. The app never suggests an address that is close to the one typed, and never corrects it.
  - 5. A user signed in sees the same line as a visitor, and the app never offers their own pages in place of the missing one.
  - 6. The line sits where the page's name would stand, and the app draws no empty page frame behind it.
  - 7. The app never counts a visit to a missing address and never reports one to an owner.
- **Data:** none.
- **API and events:** none.
- **UI:** the missing page screen.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10100.
- **Acceptance:**
  - [ ] One line.
  - [ ] Nothing about the address's history.
  - [ ] Same line for every case.
  - [ ] No suggestion.
  - [ ] No visit counted.
- **Test plan:** unit (three missing address cases), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no readable address exists, so no missing address screen exists.
- **Arabic and RTL:** The line is translated.

### DSG-11101 An address typed with a mistake

- **Parent / sub-features:** child of DSG-11100, children DSG-11101.1 (letters), DSG-11101.2 (case), DSG-11101.3 (limits)
- **What it does:** Keeps a small typing mistake from opening a different page than the one meant.
- **Rules and edge cases:**
  - 1. An address is compared by its letters exactly, so one wrong letter opens nothing rather than another page.
  - 2. Capitals are read as lower case, on the rule in DSG-10102, so a capital never changes which page opens.
  - 3. The app never matches an address loosely and never ignores a mark inside one.
  - 4. A trailing joining mark at the end of an address is ignored, and the app never strips one from the middle.
  - 5. The app never redirects a mistyped address to a page with a similar one.
  - 6. A user who mistypes an address sees the line from DSG-11100 and no hint about the page they meant.
  - 7. The app never reads an address out of a page's name to guess what was meant.
- **Data:** none.
- **API and events:** none.
- **UI:** the missing page screen.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11100.
- **Acceptance:**
  - [ ] Exact letters.
  - [ ] Capitals ignored.
  - [ ] No loose matching.
  - [ ] No redirect.
  - [ ] No hint.
- **Test plan:** unit (address pairs differing by one letter and by case), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no readable address exists.
- **Arabic and RTL:** Addresses are drawn left to right whatever the page's direction.

### DSG-11102 An address for a page the user cannot open

- **Parent / sub-features:** child of DSG-11100, children DSG-11102.1 (shared pages), DSG-11102.2 (the line), DSG-11102.3 (limits)
- **What it does:** Keeps a page that exists but is not shared with this person from being told apart from one that does not.
- **Rules and edge cases:**
  - 1. An address to a page the person cannot open shows the same line as an address that belongs to no page, on the rule in DSG-11100.
  - 2. The app never says a page exists but is not shared with the person, since that would confirm a page's existence.
  - 3. A person whose access ended sees the same line, on the rule in DSG-10801.
  - 4. The app never offers to ask the owner for access and never names an owner.
  - 5. A person signed in as the page's owner never sees this line, since they can open their own page.
  - 6. The line carries no control, and the app never shows a request for access on it.
  - 7. The app never records who tried an address and never tells an owner.
- **Data:** none.
- **API and events:** none.
- **UI:** the missing page screen.
- **Repo placement:** share route.
- **Dependencies:** DSG-11100.
- **Acceptance:**
  - [ ] Same line as a missing page.
  - [ ] Nothing said about sharing.
  - [ ] No access request.
  - [ ] Owner never sees it.
  - [ ] No record of attempts.
- **Test plan:** unit (open an unshared page's address), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** The line is translated.

### DSG-11103 A missing address on a phone

- **Parent / sub-features:** child of DSG-11100, children DSG-11103.1 (the screen), DSG-11103.2 (leaving it), DSG-11103.3 (limits)
- **What it does:** Keeps the missing address screen from trapping a user on a phone.
- **Rules and edge cases:**
  - 1. The screen shows the line and one control back to the user's page list, and the app offers nothing else.
  - 2. The control works for a visitor without an account, and the app takes them to the app's own first screen.
  - 3. The app never shows a retry control, since trying the same address again cannot help.
  - 4. The screen fits a small phone without scrolling and keeps the line readable at the largest text setting.
  - 5. The app never opens the keyboard on this screen.
  - 6. The device's back control returns the user to where they came from, and the app never traps them in a loop.
  - 7. The app never shows an address in the line itself, so a user cannot check what they typed there.
- **Data:** none.
- **API and events:** none.
- **UI:** the missing page screen on a phone.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11100.
- **Acceptance:**
  - [ ] One way out.
  - [ ] Works without an account.
  - [ ] No retry.
  - [ ] Fits a small phone.
  - [ ] No keyboard.
- **Test plan:** device check on a small phone, unit (the control's destination).
- **Sources:** our design.
- **Baseline:** `[ ]` no missing address screen exists.
- **Arabic and RTL:** The screen follows the device's direction.

### DSG-11104 What the missing address screen does not do

- **Parent / sub-features:** child of DSG-11100, children DSG-11104.1 (no listing), DSG-11104.2 (no search), DSG-11104.3 (limits)
- **What it does:** Keeps the screen from becoming a way to browse pages or find out what exists.
- **Rules and edge cases:**
  - 1. The screen lists no pages, no recent pages and no pages shared with the person.
  - 2. The screen holds no search box and never searches page names.
  - 3. The app never shows a count of pages and never shows the app's own pages as examples.
  - 4. The screen never carries the app's help, its settings or its marketplace.
  - 5. The app never turns the typed address into a new page and never offers to make one.
  - 6. No copy blames the user for a mistyped address and none says the page was deleted.
  - 7. The help states in one sentence that an address that opens nothing shows one line.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11100.
- **Acceptance:**
  - [ ] No page list.
  - [ ] No search.
  - [ ] Nothing of the app on it.
  - [ ] No page made from an address.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the screen's controls.
- **Sources:** our design.
- **Baseline:** `[ ]` no missing address screen exists.
- **Arabic and RTL:** The sentence is translated.
