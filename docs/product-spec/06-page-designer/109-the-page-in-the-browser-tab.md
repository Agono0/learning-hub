# 06.109 Page designer: the page in the browser's tab

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. A page's name is DSG-10600; a page's address is DSG-10100.

### DSG-11000 The title a page gives the browser's tab

- **Parent / sub-features:** child of DSG-6000, children DSG-11000.1 (the words), DSG-11000.2 (changes), DSG-11000.3 (limits)
- **What it does:** Puts the page's name in the browser's tab, so a user can tell two tabs apart.
- **Rules and edge cases:**
  - 1. A page's tab shows the page's name and the app's name after it, separated by a joining mark.
  - 2. The tab's words follow the page's name as it changes, and the app updates them without reloading the page.
  - 3. An unnamed page's tab shows the app's name alone, with no joining mark left behind.
  - 4. The app never puts a block's words in the tab and never shortens a long name into the tab.
  - 5. A page's tab shows no count of changes, no dot and no mark for a waiting save, on the rule in DSG-10900.
  - 6. The tab's words follow the device's language for the app's own name and the page's own words for its name.
  - 7. The app never writes the page's address into the tab in place of its name.
- **Data:** page.
- **API and events:** none.
- **UI:** the browser's tab.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10600.
- **Acceptance:**
  - [ ] Name then the app's name.
  - [ ] Updates as the name changes.
  - [ ] Unnamed page shows the app alone.
  - [ ] No marks in the tab.
  - [ ] No address in place of the name.
- **Test plan:** unit (tab words for a named and an unnamed page), visual check of two tabs.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer draws a page's name in the page header and nothing sets the tab's words.
- **Arabic and RTL:** The tab's words follow the device's language and read in its direction.

### DSG-11001 A tab for a page that is still loading

- **Parent / sub-features:** child of DSG-11000, children DSG-11001.1 (before the name), DSG-11001.2 (a failure), DSG-11001.3 (limits)
- **What it does:** Keeps the tab sensible before a page's name is known, and when it cannot be known.
- **Rules and edge cases:**
  - 1. A page that has not yet drawn shows the app's name in the tab and no placeholder words.
  - 2. A page that fails to open shows the app's name and no error text, and the page itself carries the line, on the rule in DSG-10502.
  - 3. The app never shows a spinner in the tab and never changes the tab's words as it loads.
  - 4. A page opened from a link shows the app's name until its name is known, then the name.
  - 5. The app never shows the address in the tab while the page loads.
  - 6. A tab for a page the user cannot open shows the app's name alone.
  - 7. The app never flashes one page's name in another page's tab.
- **Data:** page.
- **API and events:** none.
- **UI:** the browser's tab.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11000.
- **Acceptance:**
  - [ ] App's name before the page draws.
  - [ ] No error text in the tab.
  - [ ] No spinner.
  - [ ] Address never in the tab.
  - [ ] No other page's name.
- **Test plan:** unit (tab words at each stage), device check on a slow load.
- **Sources:** our design.
- **Baseline:** `[ ]` no tab words are set today.
- **Arabic and RTL:** Direction follows the device.

### DSG-11002 Two tabs of the same page

- **Parent / sub-features:** child of DSG-11000, children DSG-11002.1 (the names), DSG-11002.2 (the edits), DSG-11002.3 (limits)
- **What it does:** Keeps two tabs of one page from showing the same tab words and from fighting over the page.
- **Rules and edge cases:**
  - 1. Two tabs of one page carry the same tab words, since the page has one name, and the app never numbers them.
  - 2. An edit in one tab reaches the other as an edit from another device does, on the rule in DSG-10300.
  - 3. A tab that is not in front keeps its words and does not draw the other tab's edit until the user returns to it.
  - 4. The app never closes another tab of the page and never asks a user to keep one tab.
  - 5. A change made in a background tab is sent as it is made, and the app never holds it until the tab comes forward.
  - 6. Two tabs of one page keep one history, and the app never writes two entries for one change.
  - 7. The app never marks a tab as the first or the main one.
- **Data:** page, edits.
- **API and events:** none.
- **UI:** the browser's tabs.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-11000.
- **Acceptance:**
  - [ ] Same words in both tabs.
  - [ ] No numbering.
  - [ ] Edits cross as another device's would.
  - [ ] No tab closed or asked about.
  - [ ] One history entry per change.
- **Test plan:** two tab check on one device, unit (history after edits in both).
- **Sources:** our design.
- **Baseline:** `[ ]` no second editor handling exists for one device's tabs.
- **Arabic and RTL:** Direction follows the device.

### DSG-11003 A tab opened from a shared page

- **Parent / sub-features:** child of DSG-11000, children DSG-11003.1 (the reader), DSG-11003.2 (the words), DSG-11003.3 (limits)
- **What it does:** Gives a reader's tab the page's name without the owner's marks.
- **Rules and edge cases:**
  - 1. A reader's tab shows the page's name and the app's name, as the owner's tab does.
  - 2. The app never adds a word such as shared, guest or view to a reader's tab.
  - 3. A reader's tab carries no mark for a page that changed while they read, on the rule in DSG-10301.
  - 4. A reader's tab follows the reader's device language for the app's name.
  - 5. A page that stops being shared shows the app's name in the tab when the reader's next action fails.
  - 6. The app never shows the owner's name in a reader's tab.
  - 7. A reader's tab and an owner's tab of one page carry the same page name, since a page has one name.
- **Data:** page, shares.
- **API and events:** none.
- **UI:** the browser's tab.
- **Repo placement:** share route.
- **Dependencies:** DSG-11000.
- **Acceptance:**
  - [ ] Name then the app's name.
  - [ ] No shared or guest word.
  - [ ] No change mark.
  - [ ] Device's language for the app's name.
  - [ ] No owner name.
- **Test plan:** visual check of an owner's tab and a reader's tab, unit (tab words).
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** Direction follows the reader's device.

### DSG-11004 What the tab does not carry

- **Parent / sub-features:** child of DSG-11000, children DSG-11004.1 (no counts), DSG-11004.2 (no address), DSG-11004.3 (limits)
- **What it does:** Keeps the tab to the page's name and nothing that would need updating as the page changes.
- **Rules and edge cases:**
  - 1. The tab carries no count of blocks, words or changes and never a dot for an unsent change.
  - 2. The tab carries no address and no part of one, on the rule in DSG-10104.
  - 3. The app never animates the tab's words and never changes them on a timer.
  - 4. The tab's words are the page's own name and never a sentence about the page's state.
  - 5. The app never puts a session's time in the tab, even where a session runs from the page, on the rule in AMB-10200.
  - 6. The app never shows the page's archive state in the tab, on the rule in DSG-9600.
  - 7. The help states in one sentence that a page's tab shows the page's name and the app's name.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-11000.
- **Acceptance:**
  - [ ] No counts or dots.
  - [ ] No address.
  - [ ] No animation.
  - [ ] No session time.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (tab words during a save and a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no tab words are set today.
- **Arabic and RTL:** The sentence is translated.
