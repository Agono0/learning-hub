# 06.228 Page designer: a page the user reads with its outline closed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page's outline is DSG-14500, an outline on a small screen is DSG-14502, and a block the user collapses is DSG-21100.

### DSG-22800 A page the user reads with its outline closed

- **Parent / sub-features:** child of DSG-14500, children DSG-22800.1 (the outline), DSG-22800.2 (the reader), DSG-22800.3 (limits)
- **What it does:** Lets a reader put the outline away and keep it away while they read, and never narrows the page's own text to do it.
- **Rules and edge cases:**
  - 1. A reader who closes the outline sees the page's own text at its full width and the app never keeps the empty space where the outline was.
  - 2. The outline stays closed while the reader reads and the app never opens it on its own, on the rule in DSG-22801.
  - 3. The app never changes the page's own blocks or their order through the outline's own state.
  - 4. A reader who opens it again finds their own place in the outline.
  - 5. The app never keeps the outline closed for a page the reader opens next, on the rule in DSG-22802.
  - 6. A page with no headings shows no outline control at all.
  - 7. The app never counts the outline's own state as a change to the page.
- **Data:** the reader's own outline state for this page.
- **API and events:** none.
- **UI:** the page; states: outline open, closed.
- **Repo placement:** the outline in `apps/web/src/components`; `apps/web/app/globals.css` for the page's width.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Text full width.
  - [ ] Stays closed.
  - [ ] Blocks untouched.
  - [ ] Place kept.
  - [ ] No control without headings.
- **Test plan:** unit (outline state), manual script (close the outline and read a long page).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's width at commit 37105ab and no rule covers a reader closing the outline.
- **Arabic and RTL:** The outline sits on the side the app's direction puts it.

### DSG-22801 An outline that opens on its own

- **Parent / sub-features:** child of DSG-22800, children DSG-22801.1 (the opening), DSG-22801.2 (the reader), DSG-22801.3 (limits)
- **What it does:** Keeps a closed outline closed when a reader moves through the page, and never opens it to show where they are.
- **Rules and edge cases:**
  - 1. A closed outline stays closed when the reader scrolls and the app never opens it to follow them, on the rule in DSG-22800.
  - 2. The app never opens the outline when the reader uses a search inside the page, on the rule in DSG-22803.
  - 3. A reader who picks a heading from a closed outline's own control opens it and the app never jumps without showing it.
  - 4. The app never opens the outline on a narrow screen where it would cover the text, on the rule in DSG-14502.
  - 5. The app never keeps the outline open after the reader closes it twice.
  - 6. A page the reader shares opens with the outline as the reader left it for themselves only.
  - 7. The app never shows the reader a line about the outline opening.
- **Data:** the reader's own outline state.
- **API and events:** none.
- **UI:** the page; states: closed, opened by a control.
- **Repo placement:** the outline in `apps/web/src/components`.
- **Dependencies:** DSG-22800.
- **Acceptance:**
  - [ ] Stays closed while scrolling.
  - [ ] Search does not open it.
  - [ ] A control opens it.
  - [ ] Nothing opens twice.
  - [ ] No line shown.
- **Test plan:** unit (no automatic opening), manual script (close the outline and scroll through a page).
- **Sources:** our design.
- **Baseline:** no rule covers an outline opening on its own at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22802 A reader's own outline on another device

- **Parent / sub-features:** child of DSG-22800, children DSG-22802.1 (the device), DSG-22802.2 (the reader), DSG-22802.3 (limits)
- **What it does:** Keeps a reader's own outline state on the device they set it on, and never carries it to another one.
- **Rules and edge cases:**
  - 1. A reader who closed the outline on a phone sees it open on a laptop and the app never carries the state across, on the rule in DSG-11304.
  - 2. The app never writes the reader's outline state into the page.
  - 3. The app never shows the page's other readers the state.
  - 4. A guest opens the page with the outline open, on the rule in DSG-21503.
  - 5. The app never keeps the state after the reader clears the app's own data.
  - 6. The app never counts the state as a reading of the page, on the rule in DSG-20304.
  - 7. The app never shows the reader a setting for it in the app's own settings.
- **Data:** the reader's own outline state for this device.
- **API and events:** none.
- **UI:** the page; states: per device.
- **Repo placement:** the outline in `apps/web/src/components`.
- **Dependencies:** DSG-22800.
- **Acceptance:**
  - [ ] Per device.
  - [ ] Nothing written.
  - [ ] Nothing shared.
  - [ ] Guest sees it open.
  - [ ] Nothing in settings.
- **Test plan:** unit (state not synced), manual script (close the outline on a phone and open the page on a laptop).
- **Sources:** our design.
- **Baseline:** no rule covers the outline state across devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22803 A closed outline and a search inside the page

- **Parent / sub-features:** child of DSG-22800, children DSG-22803.1 (the search), DSG-22803.2 (the reader), DSG-22803.3 (limits)
- **What it does:** Lets a reader search a page whose outline is closed, and never makes the outline a thing they need to open first.
- **Rules and edge cases:**
  - 1. A search inside the page finds every block whether the outline is open or closed, on the rule in DSG-21101.
  - 2. The app never opens the outline to show a match.
  - 3. A reader who moves between matches keeps the outline closed.
  - 4. The app never counts a match in a block the outline does not list.
  - 5. The app never shows the match's own heading in place of the match.
  - 6. A page whose outline is closed shows the same number of matches as one whose outline is open.
  - 7. The app never changes the outline's own state through a search.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: search with the outline closed.
- **Repo placement:** the outline in `apps/web/src/components`; `apps/web/src/lib/query-keys.ts` for the page's cache.
- **Dependencies:** DSG-22800.
- **Acceptance:**
  - [ ] All blocks searched.
  - [ ] Outline stays closed.
  - [ ] Same match count.
  - [ ] Match shown.
  - [ ] State unchanged.
- **Test plan:** unit (search with the outline closed), manual script (search a page with the outline closed).
- **Sources:** our design.
- **Baseline:** no rule covers a search with the outline closed at commit 37105ab.
- **Arabic and RTL:** The search follows the reader's own direction.

### DSG-22804 What a closed outline never changes

- **Parent / sub-features:** child of DSG-22800, children DSG-22804.1 (the limits), DSG-22804.2 (the reader), DSG-22804.3 (limits)
- **What it does:** Keeps the outline's own state a reader's way of reading, and never a change to the page or to anyone else's view.
- **Rules and edge cases:**
  - 1. A closed outline never changes a page's own blocks, their order, or their text.
  - 2. A closed outline never changes the page's own history, on the rule in DSG-4300.
  - 3. A closed outline never changes what a copy or a printout holds, on the rule in DSG-20104.
  - 4. A closed outline never changes the page's own count of words, on the rule in DSG-16104.
  - 5. A closed outline never reaches another reader, on the rule in DSG-22802.
  - 6. A closed outline never changes the page's own width for a guest, on the rule in DSG-21503.
  - 7. A closed outline never hides a block from the page's own text, on the rule in DSG-22800.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any outline state.
- **Repo placement:** the outline in `apps/web/src/components`.
- **Dependencies:** DSG-22800.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] History clean.
  - [ ] Print and copy unchanged.
  - [ ] Count unchanged.
  - [ ] Nothing hidden.
- **Test plan:** unit (no stored change), manual script (close the outline and print the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a closed outline never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
