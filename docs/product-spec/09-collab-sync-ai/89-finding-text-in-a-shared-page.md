# 09.89 Finding text in a shared page

Repo facts checked at commit 37105ab against COL-430 to COL-435 (search actions) and COL-057 (translation and Arabic writing support). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Find within the open page while others edit it.

### COL-920 Find in page

- **Parent / sub-features:** parent COL-430, children COL-920.1 to COL-920.2
- **What it does:** Searches the open page text.
- **Rules and edge cases:**
  1. Search runs on the device over loaded content.
  2. Matches are highlighted and counted.
  3. Next and previous move between matches.
  4. Matching ignores case and, for Arabic, diacritics and tatweel.
  5. The query is at most 200 characters (proposal).
  6. A test asserts Arabic diacritic folding.
- **Data:** none.
- **API and events:** none.
- **UI:** a find bar.
- **Repo placement:** `packages/core/src/find/page.ts` (new).
- **Dependencies:** COL-430, COL-057
- **Acceptance:**
  - [ ] Local search.
  - [ ] Arabic folding.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No find in page exists.
- **Arabic and RTL:** The bar mirrors in RTL.

### COL-921 Find while content changes

- **Parent / sub-features:** parent COL-920, children COL-921.1 to COL-921.2
- **What it does:** States behavior under live edits.
- **Rules and edge cases:**
  1. Matches update within 1 second of a remote change.
  2. The current match stays selected if it still exists.
  3. If it is deleted the next match is selected.
  4. The match count never blocks typing.
  5. A page of 100,000 nodes returns the first 1,000 matches and says more exist (proposal).
  6. A test asserts the 1,000-match cap.
- **Data:** none.
- **API and events:** none.
- **UI:** a more matches note.
- **Repo placement:** `packages/core/src/find/live.ts` (new).
- **Dependencies:** COL-920
- **Acceptance:**
  - [ ] Live update.
  - [ ] Cap at 1,000.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No live find rule exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-922 Replace

- **Parent / sub-features:** parent COL-920, children COL-922.1 to COL-922.2
- **What it does:** States replace for editors.
- **Rules and edge cases:**
  1. Replace is available to editors only.
  2. Replace one and replace all are separate actions.
  3. Replace all needs a confirm with the count.
  4. Replace all is one undo step (HIS-011).
  5. A match inside a block another member is typing in is skipped and counted (COL-321).
  6. A test asserts the skip and the single undo.
- **Data:** none.
- **API and events:** none.
- **UI:** replace controls.
- **Repo placement:** `packages/core/src/find/replace.ts` (new).
- **Dependencies:** COL-920, HIS-011, COL-321
- **Acceptance:**
  - [ ] Editors only.
  - [ ] One undo.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No replace exists.
- **Arabic and RTL:** Replacement keeps the text direction of the block.

### COL-923 Find across cards of a deck

- **Parent / sub-features:** parent COL-920, children COL-923.1 to COL-923.2
- **What it does:** States deck-level find.
- **Rules and edge cases:**
  1. Deck find lists cards with a match in front or back.
  2. It respects read access and trash.
  3. Results page at 50 (proposal).
  4. Selecting a result opens the card.
  5. Search is local first, then server for cards not loaded (COL-430).
  6. A test asserts that trash is excluded.
- **Data:** none.
- **API and events:** none.
- **UI:** a results list.
- **Repo placement:** `packages/core/src/find/deck.ts` (new).
- **Dependencies:** COL-920, COL-430
- **Acceptance:**
  - [ ] Trash excluded.
  - [ ] Paged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deck find exists.
- **Arabic and RTL:** Results keep direction.

### COL-924 Whole word and phrase

- **Parent / sub-features:** parent COL-920, children COL-924.1 to COL-924.2
- **What it does:** States options.
- **Rules and edge cases:**
  1. Options are whole word, exact phrase and match case.
  2. Whole word uses Unicode word boundaries.
  3. Arabic letters joined to prefixes such as the article are not treated as separate words unless the member turns that on.
  4. The options are remembered per device.
  5. An invalid pattern shows a message, not an error code.
  6. A test asserts the Arabic prefix rule.
- **Data:** device preference.
- **API and events:** none.
- **UI:** option toggles.
- **Repo placement:** `packages/core/src/find/options.ts` (new).
- **Dependencies:** COL-920, COL-057
- **Acceptance:**
  - [ ] Three options.
  - [ ] Arabic prefix rule.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No find options exist.
- **Arabic and RTL:** Option labels are Arabic-ready.

### COL-925 Privacy of finding

- **Parent / sub-features:** parent COL-920, children COL-925.1 to COL-925.2
- **What it does:** States what is shared.
- **Rules and edge cases:**
  1. A query is never sent to others or shown in presence.
  2. Server search logs hold no query text beyond 24 hours (proposal).
  3. Highlights are local only.
  4. Shared links never carry a query.
  5. Search suggestions use the member's own recent queries only.
  6. A test asserts that presence carries no query.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/find/privacy.ts` (new).
- **Dependencies:** COL-920
- **Acceptance:**
  - [ ] Queries are private.
  - [ ] Highlights local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No find privacy rule exists.
- **Arabic and RTL:** None.
