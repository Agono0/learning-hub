# 06.50 Page designer: finding text inside a page

Repo checked at commit 321ebd0a. Template: `../00-entry-template.md`. Baseline read from the board rendering code and the text block code plus `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Searching across pages and the workspace is DSG-1900s; this covers a find within one page.

### DSG-5000 Finding text on the page

- **Parent / sub-features:** child of DSG-3300, children DSG-5000.1 (find), DSG-5000.2 (matches), DSG-5000.3 (limits)
- **What it does:** Lets a designer find a word on the page they are editing, without leaving it or opening the workspace search.
- **Rules and edge cases:**
  - 1. One shortcut opens a find bar at the bottom of the page, and Escape closes it and returns focus to the block that was focused before.
  - 2. Matches are counted and shown as a count with the current position, such as third of eight.
  - 3. Enter moves to the next match and Shift Enter to the previous one, wrapping at the ends with the wrap stated once.
  - 4. Matches are found in text blocks and in block settings values, and never in a note (DSG-4400 rule 5).
  - 5. A match in a block outside the viewport scrolls the page to it, keeping the find bar open.
  - 6. The find bar is not a search across pages and never shows results from other pages.
  - 7. A test asserts the count matches the highlighted matches.
- **Data:** find state.
- **API and events:** none.
- **UI:** a find bar on the page.
- **Repo placement:** board, block text.
- **Dependencies:** DSG-3300.
- **Acceptance:**
  - [ ] One shortcut, Escape restores focus.
  - [ ] Count with position.
  - [ ] Enter and Shift Enter with stated wrap.
  - [ ] No notes searched.
- **Test plan:** keyboard pass, unit (count).
- **Sources:** our design.
- **Baseline:** `[ ]` no in page find.
- **Arabic and RTL:** The bar mirrors; matches highlight in the text's own direction.

### DSG-5001 Matching rules for Arabic and Latin text

- **Parent / sub-features:** child of DSG-5000, children DSG-5001.1 (normalisation), DSG-5001.2 (mixed), DSG-5001.3 (limits)
- **What it does:** Makes find work for Arabic text, where the same word can be typed with different letter forms or with diacritics.
- **Rules and edge cases:**
  - 1. Arabic matching ignores diacritics and normalises alef forms, yeh forms and teh marbuta, matching the marketplace search rules (MKT-3602 rule 2).
  - 2. Latin matching ignores case and, where the user's keyboard produces them, accents.
  - 3. A mixed query matches both scripts in one pass and never splits into two searches.
  - 4. Matching is substring based, not word based, and the find bar says so in one line.
  - 5. A match that differs only by normalisation is highlighted at its own length, so the highlight covers the text as typed.
  - 6. No regular expressions and no wildcards are supported, and none are hinted at.
  - 7. A test asserts an alef variant query finds a match typed with a different alef.
- **Data:** normalisation rules.
- **API and events:** none.
- **UI:** the find bar with a note.
- **Repo placement:** board, search.
- **Dependencies:** DSG-5000.
- **Acceptance:**
  - [ ] Arabic normalisation applied.
  - [ ] Latin case and accents ignored.
  - [ ] One pass for mixed queries.
  - [ ] No regex or wildcards.
- **Test plan:** unit (normalisation table), manual pass in Arabic.
- **Sources:** our design.
- **Baseline:** `[ ]` no Arabic aware find.
- **Arabic and RTL:** This entry is the Arabic rule set; highlights follow the text.

### DSG-5002 Find and editing

- **Parent / sub-features:** child of DSG-5000, children DSG-5002.1 (editing), DSG-5002.2 (replace), DSG-5002.3 (limits)
- **What it does:** Keeps find usable while editing and keeps it from changing text on its own.
- **Rules and edge cases:**
  - 1. Find works while a block is being edited, and typing in the find bar does not change the block's text.
  - 2. There is no replace and no replace all, so find never edits text.
  - 3. Selecting a match and typing replaces the match as an ordinary edit, undoable in one step (DSG-4302).
  - 4. A match in a block that is read only, such as a failed block, is highlighted but cannot be edited from the find bar.
  - 5. Closing the find bar keeps the current match selected in its block, so the designer can act on it.
  - 6. Find never moves focus into a block without the designer pressing a key to do so.
  - 7. A test asserts typing in the find bar leaves block text unchanged.
- **Data:** find state.
- **API and events:** none.
- **UI:** no replace controls.
- **Repo placement:** board, block text.
- **Dependencies:** DSG-5000.
- **Acceptance:**
  - [ ] Works while editing.
  - [ ] No replace.
  - [ ] Typing over a match is one undoable edit.
  - [ ] No focus jumps into blocks.
- **Test plan:** unit (text unchanged), keyboard pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no find while editing rules.
- **Arabic and RTL:** Not applicable beyond text direction.

### DSG-5003 Find on a shared page

- **Parent / sub-features:** child of DSG-5000, children DSG-5003.1 (states), DSG-5003.2 (guest), DSG-5003.3 (limits)
- **What it does:** Decides who can find text on a page, since find reads the page's content.
- **Rules and edge cases:**
  - 1. An owner and an editor with edit access can find on the page.
  - 2. A viewer in shared view only can find, since find only reads what they can already see.
  - 3. A guest cannot find, and the guest view has no find bar, because the browser's own find is not the app's and the app does not add one.
  - 4. Find never searches another author's notes (DSG-4401 rule 2).
  - 5. Find on a shared page never triggers a source read for a bound block.
  - 6. No find state is shared with another person, and no one sees what another searched for.
  - 7. A test asserts a guest view renders no find bar and an editor's find reads only their own notes.
- **Data:** find permissions.
- **API and events:** none.
- **UI:** the find bar per access state.
- **Repo placement:** board, sharing.
- **Dependencies:** DSG-5000, DSG-4200.
- **Acceptance:**
  - [ ] Owner, editor and viewer can find.
  - [ ] No find in a guest view.
  - [ ] No other author's notes searched.
  - [ ] No source read from find.
- **Test plan:** integration (each access state), unit (note scope).
- **Sources:** our design.
- **Baseline:** `[ ]` no find permission rules.
- **Arabic and RTL:** The bar mirrors; nothing else changes.

### DSG-5004 What find does not do

- **Parent / sub-features:** child of DSG-5000, children DSG-5004.1 (scope), DSG-5004.2 (wording), DSG-5004.3 (limits)
- **What it does:** Keeps find from being mistaken for the workspace search or for a filter.
- **Rules and edge cases:**
  - 1. Find never searches other pages, other boards, archived pages or the deleted list.
  - 2. Find never filters the page or hides blocks that do not match.
  - 3. No copy calls find a search, since search is the workspace feature (DSG-1900).
  - 4. The find bar states that it searches this page only, in one line.
  - 5. Find keeps no history of queries and offers no suggestions.
  - 6. No copy says find can search images, block names or settings keys, since it searches text values only.
  - 7. A test asserts find makes no query outside the open page.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the find bar.
- **Repo placement:** strings.
- **Dependencies:** DSG-5000.
- **Acceptance:**
  - [ ] This page only, stated.
  - [ ] No filtering.
  - [ ] Not called search.
  - [ ] No history or suggestions.
- **Test plan:** unit (no external query), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
