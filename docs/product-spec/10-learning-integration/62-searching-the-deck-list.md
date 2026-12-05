# 10.62 Searching the deck list

Header: repo read at branch head `14c057e9` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns finding a deck by name from the deck list itself: a filter box over the list, not a search engine. The card browser's query syntax is `17-card-browser-and-search.md` (CBR-001's family), a different surface over cards, not decks; deck hierarchy is `06-decks-hierarchy-and-settings.md` (DKC-001's family).

Read in the tree before writing:

- CBR-001's search is a stated syntax over card fields; this file deliberately offers no syntax, only a name filter, because the deck list is a picking surface and the person standing in it wants their deck, not a query language.
- CBR-002's bounded-list discipline applies: the filtered list is bounded and the bound is visible.
- The deck list shows counts and due states (06's file); the filter never changes them, only which rows show.

### DLS-001 A filter box on the deck list narrows the visible decks by name, as typed, keeping the hierarchy readable

- **Parent / sub-features:** root of 10.62. Children DLS-002 (what the filter matches), DLS-003 (the honesty rules).
- **What it does:** Typing in the deck list's filter box narrows the visible decks to those whose names match, with matching subdecks shown inside their parent chain, so the tree stays legible.
- **Rules and edge cases:**
  - 1. The filter matches deck names case-folded and diacritic-insensitive, including Arabic normalization, because "Usul" and "usul" are the same deck and nobody should have to remember which they typed (the same courtesy CBR-001's text matching gives cards).
  - 2. A matching subdeck shows with its ancestor chain visible and the non-matching siblings folded, because a match without its path is a leaf without a tree, and two decks can share a name in different branches.
  - 3. The filter never hides counts or due badges on the rows it keeps, because a filtered list that drops the numbers is a list that hides the reason for filtering.
  - 4. The filter applies as typed, with no confirmation step, and clearing it restores the full tree exactly as it was, including which branches were open, because a filter that rearranges furniture it did not touch is a bug with good intentions.
  - 5. The filter is per-session view state only: it writes nothing, syncs nothing and survives nothing but the app staying open, because a saved filter on a picking surface is a preference nobody asked to keep (contrast CBR-004's saved searches, which are deliberate).
  - 6. A test filters and asserts the matches, the ancestor chains and the preserved badges.
  - 7. A test filters with mixed-case Arabic and asserts the match.
  - 8. A test clears and asserts the tree restores exactly.
- **Data:** no new tables; the filter is in-memory view state.
- **API and events:** none; the filter runs on the already-loaded deck list. No new events.
- **UI:** the filter box at the top of the deck list, with a clear control.
- **Repo placement:** `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** DKC-001, CBR-002.
- **Acceptance:**
  - [ ] Case- and diacritic-insensitive, Arabic included.
  - [ ] Ancestor chains stay visible.
  - [ ] Counts and badges are preserved.
  - [ ] Clearing restores the tree exactly.
- **Test plan:** a match test; a locale test; a restore test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deck-list filter exists; the list is scroll-only.
- **Arabic and RTL:** The box and the empty state are translated; the tree mirrors.

### DLS-002 The filter matches names only, and says so, with one tap to the card browser for everything else

- **Parent / sub-features:** DLS-001. Children DLS-002.1 (the names-only rule), DLS-002.2 (the handoff).
- **What it does:** The filter matches deck names and nothing else; a hint in the box says so, and a no-results state offers to run the same words as a card search in the browser (CBR-001's family).
- **Rules and edge cases:**
  - 1. The match field is the deck's name only: not card content, not tags, not notes, because a deck list that silently searches everything is a slow screen with an undefined contract, and the browser already owns that contract.
  - 2. The box's hint text states it searches deck names, per the honesty rule that a tool's scope should be visible at its mouth, because a learner typing a card's words here deserves to learn the boundary before blaming the app.
  - 3. When the filter finds nothing, the empty state offers to open the card browser with the same words as a card search, per the handoff discipline of RSC-002's separated actions, because "no deck by that name" is often "a card with those words lives somewhere."
  - 4. The handoff opens the browser as a fresh search, never a saved one (CBR-004's rules), because rescuing a failed filter is a convenience, not a commitment.
  - 5. A test asserts card content never matches in the deck filter.
  - 6. A test follows the handoff and asserts the browser runs the words unsaved.
- **Data:** none.
- **API and events:** none.
- **UI:** the hint text and the empty-state handoff.
- **Repo placement:** `apps/flutter` deck list and browser (`existing`), tests (`new`).
- **Dependencies:** DLS-001, CBR-001, CBR-004.
- **Acceptance:**
  - [ ] Names only, stated in the box.
  - [ ] No-results offers the browser handoff.
  - [ ] The handoff is never a saved search.
- **Test plan:** a scope test; a handoff test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scope statement or handoff exists.
- **Arabic and RTL:** The hint and the empty state are translated.

### DLS-003 The filtered list is bounded and the bound is visible, per the same discipline as every list

- **Parent / sub-features:** DLS-001. Children DLS-003.1 (the bound), DLS-003.2 (why the bound exists here).
- **What it does:** The filtered results are capped at a stated number of shown decks, with the cap visible and the rest reachable by narrowing the filter, following CBR-002's bounded-list rule.
- **Rules and edge cases:**
  - 1. The cap is stated and visible when hit, with the total match count beside it, because a truncated list that looks complete is a lie by omission (CBR-002's rule verbatim).
  - 2. Narrowing the filter is the stated way past the cap: there is no "show all," because a library large enough to hit the cap renders the full match set as a wall, and the filter exists precisely to avoid walls.
  - 3. The cap counts decks, not shown rows: an ancestor chain shown for one match does not consume the budget of another, because the cap governs matches, not the tree's scaffolding.
  - 4. The cap is a product constant, not a setting, per the same reasoning as SKC-002's skip bound: a picking surface's hygiene is not a preference.
  - 5. A test hits the cap and asserts the visible bound and the total.
  - 6. A test narrows the filter and asserts the full set appears under the cap.
- **Data:** none.
- **API and events:** none.
- **UI:** the cap notice under the filtered list.
- **Repo placement:** `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** DLS-001, CBR-002.
- **Acceptance:**
  - [ ] A stated cap with the total shown.
  - [ ] No "show all."
  - [ ] The cap counts matches, not scaffolding rows.
- **Test plan:** a cap test; a narrowing test.
- **Sources:** our design.
- **Baseline:** `[ ]` no cap exists on the deck list.
- **Arabic and RTL:** The notice is translated; numerals use the locale's digits.
