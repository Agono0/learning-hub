# 06.167 Page designer: find in page with a hidden block

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Finding text inside a page is DSG-5000 and a block the user hides is DSG-14100. Block text is read through `packages/db/src/repos/canvas.ts`.

### DSG-16700 Find in page with a hidden block

- **Parent / sub-features:** child of DSG-5000, children DSG-16700.1 (the search), DSG-16700.2 (the hidden block), DSG-16700.3 (limits)
- **What it does:** Keeps a search from jumping to text in a block the reader cannot see.
- **Rules and edge cases:**
  - 1. A search skips a hidden block's text and the app never counts its matches.
  - 2. The app never jumps to a hidden block's place on the page.
  - 3. The app never shows the hidden block's text in the match count.
  - 4. The app says in one line that no match was found rather than showing a count it cannot point to.
  - 5. The app never unhides a block to show a match.
  - 6. The app keeps the search's own place when a block is hidden mid-search and the app never jumps to the top.
  - 7. The app keeps matches in a block the user hides after the search and the app never renumbers the rest.
- **Data:** none.
- **API and events:** none.
- **UI:** the find bar and the page; states: matches visible, matches only in hidden blocks.
- **Repo placement:** web find bar (path unknown at 37105ab), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-5000, DSG-14100.
- **Acceptance:**
  - [ ] Hidden text skipped.
  - [ ] No jump to it.
  - [ ] Count excludes it.
  - [ ] One line when nothing is found.
  - [ ] Block not unhidden.
- **Test plan:** unit (find over hidden blocks), manual script (hide a block, then search for its text).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block text and a hidden flag at commit 37105ab with no rule about find.
- **Arabic and RTL:** A search in a right to left page finds the same words and the app never reverses the match's range.

### DSG-16701 A match inside a block the user is editing

- **Parent / sub-features:** child of DSG-16700, children DSG-16701.1 (the match), DSG-16701.2 (the edit), DSG-16701.3 (limits)
- **What it does:** Keeps a search from moving the cursor while the user types in the block it matched.
- **Rules and edge cases:**
  - 1. A search whose match is in the block being edited shows the match without moving the cursor and the app never puts the cursor at the match.
  - 2. The app never replaces text in the block the user is typing in.
  - 3. The app keeps the user's own selection and the app never clears it for a search.
  - 4. The app never saves the block to show a match.
  - 5. The app keeps the match's place in the count when the user edits before it and the app never recounts while typing.
  - 6. The app never shows a line about a match in the block being edited.
  - 7. The app keeps the find bar's own text and the app never clears it on a save.
- **Data:** none.
- **API and events:** none.
- **UI:** the find bar and the text block; states: match shown, cursor unmoved.
- **Repo placement:** web find bar (path unknown).
- **Dependencies:** DSG-16700, DSG-3400.
- **Acceptance:**
  - [ ] Cursor not moved.
  - [ ] Text not replaced.
  - [ ] Selection kept.
  - [ ] No save made.
  - [ ] Find text kept.
- **Test plan:** unit (find during an edit), manual script (type in a block, search for a word in it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a match in the block being edited at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16702 A search on a page a guest reads

- **Parent / sub-features:** child of DSG-16700, children DSG-16702.1 (the guest), DSG-16702.2 (the words), DSG-16702.3 (limits)
- **What it does:** Keeps a guest's search inside what the guest can see.
- **Rules and edge cases:**
  - 1. A guest's search covers only the text the guest can see and the app never matches a hidden block, on the rule in DSG-16700.
  - 2. The app never shows a guest the number of matches behind a restriction, on the rule in DSG-2000.
  - 3. The app never tells a guest that more text exists on the page.
  - 4. The app keeps the guest's search text in their own browser and the app never sends it anywhere.
  - 5. The app never shows a line about restricted text.
  - 6. The app keeps the guest's place on the page through a search and the app never scrolls past their block.
  - 7. The app never counts a guest's search.
- **Data:** none.
- **API and events:** none.
- **UI:** the shared page; states: matches visible to a guest.
- **Repo placement:** web find bar (path unknown).
- **Dependencies:** DSG-16700, DSG-2900, DSG-2000.
- **Acceptance:**
  - [ ] Only visible text matched.
  - [ ] No count behind a restriction.
  - [ ] Nothing sent.
  - [ ] Place kept.
  - [ ] Nothing counted.
- **Test plan:** unit (guest find), manual script (search on a shared page as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest's search at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16703 A search that finds nothing

- **Parent / sub-features:** child of DSG-16700, children DSG-16703.1 (the words), DSG-16703.2 (the page), DSG-16703.3 (limits)
- **What it does:** Keeps an empty search result from reading like an error or a broken page.
- **Rules and edge cases:**
  - 1. A search that finds nothing says so in the find bar and the app never shows an error on the page.
  - 2. The app keeps the page as it was and the app never scrolls it.
  - 3. The app never clears the search text so the user can change it.
  - 4. The app never suggests a different word.
  - 5. The app never shows a zero as a match count beside the page.
  - 6. The app keeps the find bar open until the user closes it.
  - 7. The app never counts a search that found nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** the find bar; states: matches, no matches.
- **Repo placement:** web find bar (path unknown).
- **Dependencies:** DSG-16700, DSG-5000.
- **Acceptance:**
  - [ ] One line in the find bar.
  - [ ] Page not scrolled.
  - [ ] Text kept.
  - [ ] No suggestion.
  - [ ] Bar stays open.
- **Test plan:** unit (no match), manual script (search for a word the page does not have).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an empty find at commit 37105ab.
- **Arabic and RTL:** The line is translated and follows the find bar's direction.

### DSG-16704 What find in page never does

- **Parent / sub-features:** child of DSG-16700, children DSG-16704.1 (no edit), DSG-16704.2 (no report), DSG-16704.3 (limits)
- **What it does:** Keeps a search from editing, saving or reporting what the user looked for.
- **Rules and edge cases:**
  - 1. Find never edits the page and never replaces text, on the rule in DSG-3400.
  - 2. The app never saves a page because of a search.
  - 3. The app never sends the search text anywhere, on the rule in DSG-3800.
  - 4. The app never reports what a user searched for inside a page.
  - 5. The app never keeps a history of finds.
  - 6. The app never shows the search text to another person on a shared page.
  - 7. The help states in one sentence that find covers the text a reader can see.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16700, DSG-3400.
- **Acceptance:**
  - [ ] No edit.
  - [ ] No save.
  - [ ] Nothing sent.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (search a page and check its save state).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what find may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
